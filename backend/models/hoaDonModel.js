
const db = require("../config/database");
const KhuyenMai = require("./khuyenMaiModel");

const HD_CHUA_THANH_TOAN = "chua_thanh_toan";
const HD_DA_THANH_TOAN = "da_thanh_toan";
const HD_DA_HUY = "da_huy";

// Tạo mã hóa đơn
function taoMaHoaDon() {
  return `HD${Date.now()}${Math.floor(Math.random() * 10000)
    .toString()
    .padStart(4, "0")}`;
}

// Làm tròn tiền
function lamTronTien(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

// Lấy VAT đang được Admin kích hoạt
async function getVatCaiDat(connection = db) {
  const [rows] = await connection.query(
    `SELECT id, ten, ty_le
     FROM cau_hinh_thue
     WHERE dang_ap_dung = 1
     ORDER BY id DESC
     LIMIT 1`
  );

  if (!rows.length) {
    throw new Error(
      "Chưa có cấu hình VAT nào được kích hoạt trong Cài đặt Admin."
    );
  }

  const vat = Number(rows[0].ty_le);

  if (!Number.isFinite(vat) || vat < 0 || vat > 100) {
    throw new Error("Tỷ lệ VAT trong cài đặt không hợp lệ.");
  }

  return vat;
}

// Lấy cấu hình phụ thu từ Cài đặt Admin
async function getPhuThuCaiDat(connection = db) {
  const [rows] = await connection.query(
    `SELECT ma_cai_dat, gia_tri
     FROM cai_dat_he_thong
     WHERE nhom_cai_dat = 'thanh_toan'
       AND ma_cai_dat IN ('phu_thu', 'loai_phu_thu')`
  );

  const settings = {};

  rows.forEach((item) => {
    settings[item.ma_cai_dat] = item.gia_tri;
  });

  const giaTri = Number(settings.phu_thu || 0);
  const loai = settings.loai_phu_thu || "phan_tram";

  if (!Number.isFinite(giaTri) || giaTri < 0) {
    throw new Error("Mức phụ thu trong cài đặt không hợp lệ.");
  }

  if (!["phan_tram", "co_dinh"].includes(loai)) {
    throw new Error("Loại phụ thu trong cài đặt không hợp lệ.");
  }

  if (loai === "phan_tram" && giaTri > 100) {
    throw new Error("Tỷ lệ phụ thu không được vượt quá 100%.");
  }

  return {
    gia_tri: giaTri,
    loai,
  };
}

// Tính tiền phụ thu
function tinhTienPhuThu(tienSauGiam, cauHinh) {
  const giaTri = Number(cauHinh.gia_tri || 0);

  if (cauHinh.loai === "phan_tram") {
    return lamTronTien((tienSauGiam * giaTri) / 100);
  }

  return lamTronTien(giaTri);
}

/**
 * Lấy toàn bộ món thuộc một đơn gọi món.
 *
 * Nguồn 1: chi_tiet_goi_mon
 * Nguồn 2: chi_tiet_dat_ban thông qua don_goi_mon.dat_ban_id
 *
 * Không lấy lại món đặt trước đã được chuyển sang chi_tiet_goi_mon.
 */
async function getOrderItems(connection, orderId) {
  const [items] = await connection.query(
    `SELECT
       ct.id AS source_id,
       'goi_mon' AS nguon,
       ct.so_luong,
       ct.don_gia
     FROM chi_tiet_goi_mon ct
     WHERE ct.don_goi_mon_id = ?
       AND ct.trang_thai <> 'da_huy'

     UNION ALL

     SELECT
       ctdb.id AS source_id,
       'dat_ban' AS nguon,
       ctdb.so_luong,
       ctdb.don_gia
     FROM don_goi_mon d
     INNER JOIN chi_tiet_dat_ban ctdb
       ON ctdb.dat_ban_id = d.dat_ban_id
     WHERE d.id = ?
       AND d.dat_ban_id IS NOT NULL
       AND ctdb.trang_thai NOT IN ('da_huy', 'da_chuyen_don')

       AND NOT EXISTS (
         SELECT 1
         FROM chi_tiet_goi_mon ct2
         WHERE ct2.don_goi_mon_id = d.id
           AND ct2.chi_tiet_dat_ban_id = ctdb.id
           AND ct2.trang_thai <> 'da_huy'
       )

     ORDER BY source_id`,
    [orderId, orderId]
  );

  return items;
}

// Lấy chi tiết hiển thị của hóa đơn
async function getInvoiceItems(invoiceId, connection = db) {
  const [items] = await connection.query(
    `SELECT
       hct.id,
       hct.hoa_don_id,
       hct.chi_tiet_goi_mon_id,
       hct.chi_tiet_dat_ban_id,
       hct.so_luong,
       hct.don_gia,
       hct.thanh_tien,

       CASE
         WHEN hct.chi_tiet_dat_ban_id IS NOT NULL
           THEN 'dat_ban'
         ELSE 'goi_mon'
       END AS nguon_mon,

       COALESCE(
         ctdb.ten_mon,
         ma.ten,
         CONCAT('Món #', ctgm.mon_an_id),
         CONCAT('Chi tiết #', hct.id)
       ) AS ten_hien_thi

     FROM hoa_don_chi_tiet hct

     LEFT JOIN chi_tiet_goi_mon ctgm
       ON ctgm.id = hct.chi_tiet_goi_mon_id

     LEFT JOIN chi_tiet_dat_ban ctdb
       ON ctdb.id = hct.chi_tiet_dat_ban_id

     LEFT JOIN mon_an ma
       ON ma.id = ctgm.mon_an_id

     WHERE hct.hoa_don_id = ?

     ORDER BY hct.id`,
    [invoiceId]
  );

  return items;
}

// Đồng bộ chi tiết món và tổng tiền hóa đơn chưa thanh toán
async function syncInvoice(
  connection,
  invoiceId,
  orderId,
  apDungCauHinhPhuThu = false
) {
  const items = await getOrderItems(connection, orderId);

  if (!items.length) {
    throw new Error("Đơn chưa có món hợp lệ để tạo hóa đơn.");
  }

  const [invoices] = await connection.query(
    `SELECT
       id,
       trang_thai,
       ty_le_thue,
       tien_giam,
       tien_phu_thu,
       ty_le_phu_thu,
       loai_phu_thu,
       khuyen_mai_id
     FROM hoa_don
     WHERE id = ?
     FOR UPDATE`,
    [invoiceId]
  );

  if (!invoices.length) {
    throw new Error("Không tìm thấy hóa đơn.");
  }

  const invoice = invoices[0];

  if (invoice.trang_thai !== HD_CHUA_THANH_TOAN) {
    throw new Error(
      "Hóa đơn không còn ở trạng thái chưa thanh toán."
    );
  }

  // Xóa chi tiết cũ để đồng bộ lại
  await connection.query(
    `DELETE FROM hoa_don_chi_tiet
     WHERE hoa_don_id = ?`,
    [invoiceId]
  );

  let tamTinh = 0;

  for (const item of items) {
    const soLuong = Number(item.so_luong);
    const donGia = Number(item.don_gia);
    const sourceId = Number(item.source_id);

    if (
      !Number.isInteger(sourceId) ||
      sourceId < 1 ||
      !Number.isInteger(soLuong) ||
      soLuong < 1 ||
      !Number.isFinite(donGia) ||
      donGia < 0
    ) {
      throw new Error(
        `Dữ liệu món ID ${item.source_id} không hợp lệ.`
      );
    }

    tamTinh += soLuong * donGia;

    if (item.nguon === "dat_ban") {
      await connection.query(
        `INSERT INTO hoa_don_chi_tiet
          (
            hoa_don_id,
            chi_tiet_goi_mon_id,
            chi_tiet_dat_ban_id,
            so_luong,
            don_gia
          )
         VALUES (?, NULL, ?, ?, ?)`,
        [invoiceId, sourceId, soLuong, donGia]
      );
    } else {
      await connection.query(
        `INSERT INTO hoa_don_chi_tiet
          (
            hoa_don_id,
            chi_tiet_goi_mon_id,
            chi_tiet_dat_ban_id,
            so_luong,
            don_gia
          )
         VALUES (?, ?, NULL, ?, ?)`,
        [invoiceId, sourceId, soLuong, donGia]
      );
    }
  }

  tamTinh = lamTronTien(tamTinh);

  // Giữ VAT đã lưu trên hóa đơn
  const tyLeThue = Number(invoice.ty_le_thue);

  if (
    !Number.isFinite(tyLeThue) ||
    tyLeThue < 0 ||
    tyLeThue > 100
  ) {
    throw new Error("Tỷ lệ VAT trên hóa đơn không hợp lệ.");
  }

  // Tính tiền giảm
  let tienGiam;

  if (invoice.khuyen_mai_id) {
    const [kmRows] = await connection.query(
      `SELECT
         loai_giam,
         gia_tri_giam,
         giam_toi_da,
         don_toi_thieu
       FROM khuyen_mai
       WHERE id = ?
       LIMIT 1`,
      [invoice.khuyen_mai_id]
    );

    const km = kmRows[0];

    tienGiam =
      km && tamTinh >= Number(km.don_toi_thieu || 0)
        ? KhuyenMai.tinhTienGiam(km, tamTinh)
        : 0;
  } else {
    tienGiam = Number(invoice.tien_giam || 0);
  }

  tienGiam = Math.min(
    Math.max(0, Number(tienGiam) || 0),
    tamTinh
  );

  tienGiam = lamTronTien(tienGiam);

  // Tiền sau khi giảm giá
  const tienChiuThue = Math.max(
    0,
    lamTronTien(tamTinh - tienGiam)
  );

  // Tính VAT
  const tienThue = lamTronTien(
    (tienChiuThue * tyLeThue) / 100
  );

  // Phụ thu
  let tienPhuThu = Number(invoice.tien_phu_thu || 0);
  let tyLePhuThu = Number(invoice.ty_le_phu_thu || 0);
  let loaiPhuThu = invoice.loai_phu_thu || "phan_tram";

  if (apDungCauHinhPhuThu) {
    const cauHinhPhuThu = await getPhuThuCaiDat(connection);

    loaiPhuThu = cauHinhPhuThu.loai;

    tyLePhuThu =
      loaiPhuThu === "phan_tram"
        ? Number(cauHinhPhuThu.gia_tri)
        : 0;

    tienPhuThu = tinhTienPhuThu(
      tienChiuThue,
      cauHinhPhuThu
    );
  }

  if (
    !Number.isFinite(tienPhuThu) ||
    tienPhuThu < 0 ||
    !Number.isFinite(tyLePhuThu) ||
    tyLePhuThu < 0 ||
    tyLePhuThu > 100
  ) {
    throw new Error("Thông tin phụ thu trên hóa đơn không hợp lệ.");
  }

  tienPhuThu = lamTronTien(tienPhuThu);

  // Tổng tiền = tiền sau giảm + VAT + phụ thu
  const tongTien = lamTronTien(
    tienChiuThue + tienThue + tienPhuThu
  );

  const [result] = await connection.query(
    `UPDATE hoa_don
     SET tam_tinh = ?,
         tien_giam = ?,
         ty_le_thue = ?,
         tien_thue = ?,
         tien_phu_thu = ?,
         ty_le_phu_thu = ?,
         loai_phu_thu = ?,
         tong_tien = ?
     WHERE id = ?
       AND trang_thai = ?`,
    [
      tamTinh,
      tienGiam,
      tyLeThue,
      tienThue,
      tienPhuThu,
      tyLePhuThu,
      loaiPhuThu,
      tongTien,
      invoiceId,
      HD_CHUA_THANH_TOAN,
    ]
  );

  if (result.affectedRows !== 1) {
    throw new Error(
      "Không thể cập nhật tổng tiền hóa đơn."
    );
  }

  return {
    id: invoiceId,
    don_goi_mon_id: orderId,
    tam_tinh: tamTinh,
    tien_giam: tienGiam,
    ty_le_thue: tyLeThue,
    tien_thue: tienThue,
    tien_phu_thu: tienPhuThu,
    ty_le_phu_thu: tyLePhuThu,
    loai_phu_thu: loaiPhuThu,
    tong_tien: tongTien,
  };
}

// Tạo hóa đơn mới hoặc đồng bộ hóa đơn chưa thanh toán
async function createForOrder(
  orderId,
  nguoiLapId = null,
  _tyLeThue = undefined,
  existingConnection = null,
  khuyenMaiId = undefined
) {
  const connection =
    existingConnection || (await db.getConnection());

  const ownTransaction = !existingConnection;

  try {
    if (ownTransaction) {
      await connection.beginTransaction();
    }

    const [orders] = await connection.query(
      `SELECT
         id,
         nhan_vien_id,
         dat_ban_id,
         trang_thai
       FROM don_goi_mon
       WHERE id = ?
       FOR UPDATE`,
      [orderId]
    );

    if (!orders.length) {
      throw new Error("Không tìm thấy đơn gọi món.");
    }

    if (orders[0].trang_thai !== "dang_mo") {
      throw new Error("Đơn gọi món đã đóng.");
    }

    // Tìm hóa đơn đã tồn tại
    const [existingInvoices] = await connection.query(
      `SELECT id, trang_thai
       FROM hoa_don
       WHERE don_goi_mon_id = ?
       ORDER BY id DESC
       FOR UPDATE`,
      [orderId]
    );

    let invoice = existingInvoices.find(
      (item) => item.trang_thai === HD_CHUA_THANH_TOAN
    );

    const taoMoi = !invoice;

    if (!invoice) {
      const hasPaidInvoice = existingInvoices.some(
        (item) => item.trang_thai === HD_DA_THANH_TOAN
      );

      if (hasPaidInvoice) {
        throw new Error(
          "Đơn này đã có hóa đơn thanh toán. Không thể tạo hóa đơn mới cho cùng đơn."
        );
      }

      // Tính tạm tính từ cả hai nguồn món
      const orderItems = await getOrderItems(
        connection,
        orderId
      );

      if (!orderItems.length) {
        throw new Error(
          "Đơn chưa có món hợp lệ để tạo hóa đơn."
        );
      }

      const tamTinhDon = lamTronTien(
        orderItems.reduce((sum, item) => {
          return (
            sum +
            Number(item.so_luong) * Number(item.don_gia)
          );
        }, 0)
      );

      // Lấy VAT từ cấu hình Admin
      const vat = await getVatCaiDat(connection);

      const maHoaDon = taoMaHoaDon();

      const nguoiLap =
        Number(nguoiLapId) ||
        Number(orders[0].nhan_vien_id) ||
        null;

      if (!nguoiLap) {
        throw new Error(
          "Không xác định được người lập hóa đơn."
        );
      }

      // Xử lý khuyến mãi
      let kmId = null;
      const kmInput = Number(khuyenMaiId);

      if (
        Number.isInteger(kmInput) &&
        kmInput > 0
      ) {
        const used = await KhuyenMai.consume(
          kmInput,
          tamTinhDon,
          connection
        );

        kmId = used.id;
      } else if (khuyenMaiId === undefined) {
        try {
          const best = await KhuyenMai.timTotNhat(
            tamTinhDon,
            connection
          );

          if (best) {
            const used = await KhuyenMai.consume(
              best.id,
              tamTinhDon,
              connection
            );

            kmId = used.id;
          }
        } catch (err) {
          console.warn(
            "Không tự áp được khuyến mãi:",
            err.message
          );
        }
      }

      // Tạo hóa đơn mới
      const [result] = await connection.query(
        `INSERT INTO hoa_don
          (
            ma_hoa_don,
            don_goi_mon_id,
            khuyen_mai_id,
            tam_tinh,
            tien_giam,
            tien_phu_thu,
            ty_le_phu_thu,
            loai_phu_thu,
            ty_le_thue,
            tien_thue,
            tong_tien,
            trang_thai,
            nguoi_lap_id,
            ngay_lap
          )
         VALUES (?, ?, ?, 0, 0, 0, 0, 'phan_tram', ?, 0, 0, ?, ?, NOW())`,
        [
          maHoaDon,
          orderId,
          kmId,
          vat,
          HD_CHUA_THANH_TOAN,
          nguoiLap,
        ]
      );

      invoice = {
        id: result.insertId,
        trang_thai: HD_CHUA_THANH_TOAN,
      };
    }

    // Đồng bộ chi tiết món và tính lại tổng tiền
    await syncInvoice(
      connection,
      invoice.id,
      orderId,
      taoMoi
    );

    const data = await getById(
      invoice.id,
      connection
    );

    if (ownTransaction) {
      await connection.commit();
    }

    return data;
  } catch (error) {
    if (ownTransaction) {
      await connection.rollback();
    }

    throw error;
  } finally {
    if (ownTransaction) {
      connection.release();
    }
  }
}

// Lấy danh sách hóa đơn chưa thanh toán
async function getPending() {
  const [rows] = await db.query(
    `SELECT
       hd.id,
       hd.ma_hoa_don,
       hd.don_goi_mon_id,
       hd.khuyen_mai_id,

       km.ma AS ma_khuyen_mai,
       km.ten AS ten_khuyen_mai,
       km.mo_ta AS mo_ta_khuyen_mai,
       km.loai_giam AS loai_giam_khuyen_mai,
       km.gia_tri_giam AS gia_tri_khuyen_mai,
       km.giam_toi_da AS giam_toi_da_khuyen_mai,
       km.don_toi_thieu AS don_toi_thieu_khuyen_mai,

       hd.tam_tinh,
       hd.tien_giam,
       hd.tien_phu_thu,
       hd.ty_le_phu_thu,
       hd.loai_phu_thu,
       hd.ty_le_thue,
       hd.tien_thue,
       hd.tong_tien,

       hd.trang_thai,
       hd.nguoi_lap_id,
       hd.ngay_lap,

       d.ma_don,
       d.ban_id,
       d.dat_ban_id,
       b.ma_ban,
       kv.ten AS ten_khu_vuc

     FROM hoa_don hd

     LEFT JOIN khuyen_mai km
       ON km.id = hd.khuyen_mai_id

     LEFT JOIN don_goi_mon d
       ON d.id = hd.don_goi_mon_id

     LEFT JOIN ban_an b
       ON b.id = d.ban_id

     LEFT JOIN khu_vuc kv
       ON kv.id = b.khu_vuc_id

     WHERE hd.trang_thai = ?

     ORDER BY
       hd.ngay_lap DESC,
       hd.id DESC`,
    [HD_CHUA_THANH_TOAN]
  );

  return Promise.all(
    rows.map(async (invoice) => {
      const items = await getInvoiceItems(invoice.id);

      return {
        ...invoice,
        chi_tiet: items,
      };
    })
  );
}

// Lấy thông tin một hóa đơn và chi tiết món
async function getById(id, connection = db) {
  const [rows] = await connection.query(
    `SELECT
       hd.*,

       km.ma AS ma_khuyen_mai,
       km.ten AS ten_khuyen_mai,
       km.mo_ta AS mo_ta_khuyen_mai,
       km.loai_giam AS loai_giam_khuyen_mai,
       km.gia_tri_giam AS gia_tri_khuyen_mai,
       km.giam_toi_da AS giam_toi_da_khuyen_mai,
       km.don_toi_thieu AS don_toi_thieu_khuyen_mai

     FROM hoa_don hd

     LEFT JOIN khuyen_mai km
       ON km.id = hd.khuyen_mai_id

     WHERE hd.id = ?
     LIMIT 1`,
    [id]
  );

  if (!rows.length) {
    return null;
  }

  const invoice = rows[0];
  const items = await getInvoiceItems(id, connection);

  return {
    ...invoice,
    chi_tiet: items,
  };
}

// Thanh toán hóa đơn
async function pay(id) {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const [rows] = await connection.query(
      `SELECT id, don_goi_mon_id, trang_thai
       FROM hoa_don
       WHERE id = ?
       LIMIT 1
       FOR UPDATE`,
      [id]
    );

    if (!rows.length) {
      throw new Error("Không tìm thấy hóa đơn.");
    }

    if (rows[0].trang_thai !== HD_CHUA_THANH_TOAN) {
      throw new Error(
        "Hóa đơn đã thanh toán hoặc đã bị hủy."
      );
    }

    const [items] = await connection.query(
      `SELECT id
       FROM hoa_don_chi_tiet
       WHERE hoa_don_id = ?
       LIMIT 1`,
      [id]
    );

    if (!items.length) {
      throw new Error(
        "Hóa đơn chưa có chi tiết món, không thể thanh toán."
      );
    }

    const [result] = await connection.query(
      `UPDATE hoa_don
       SET trang_thai = ?
       WHERE id = ?
         AND trang_thai = ?`,
      [
        HD_DA_THANH_TOAN,
        id,
        HD_CHUA_THANH_TOAN,
      ]
    );

    if (result.affectedRows !== 1) {
      throw new Error(
        "Không thể cập nhật trạng thái hóa đơn."
      );
    }

    await connection.commit();

    return await getById(id);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

module.exports = {
  getPending,
  getById,
  pay,
  createForOrder,
};
