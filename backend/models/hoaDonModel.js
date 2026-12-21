const db = require("../config/database");
const KhuyenMai = require("./khuyenMaiModel");

const HD_CHUA_THANH_TOAN = "chua_thanh_toan";
const HD_DA_THANH_TOAN = "da_thanh_toan";

function taoMaHoaDon() {
  return `HD${Date.now()}${Math.floor(Math.random() * 10000)
    .toString()
    .padStart(4, "0")}`;
}

function lamTronTien(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

// ======================================================
// CẤU HÌNH THUẾ VÀ PHỤ THU
// ======================================================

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

  return { gia_tri: giaTri, loai };
}

function tinhTienPhuThu(tienSauGiam, cauHinh) {
  const giaTri = Number(cauHinh.gia_tri || 0);

  if (cauHinh.loai === "phan_tram") {
    return lamTronTien((tienSauGiam * giaTri) / 100);
  }

  return lamTronTien(giaTri);
}

// ======================================================
// LẤY MÓN TỪ ĐƠN GỌI MÓN
// ======================================================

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

// ======================================================
// CHI TIẾT HÓA ĐƠN
// ======================================================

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

// ======================================================
// TÍNH LẠI HÓA ĐƠN
// ======================================================

async function tinhLaiHoaDon(
  connection,
  invoiceId,
  orderId,
  options = {}
) {
  const items = await getOrderItems(connection, orderId);

  if (!items.length) {
    throw new Error("Đơn chưa có món hợp lệ để tạo hóa đơn.");
  }

  const [invoices] = await connection.query(
    `SELECT *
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
    throw new Error("Hóa đơn không còn ở trạng thái chưa thanh toán.");
  }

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
      throw new Error(`Dữ liệu món ID ${item.source_id} không hợp lệ.`);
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

  const tyLeThue = Number(invoice.ty_le_thue);

  if (!Number.isFinite(tyLeThue) || tyLeThue < 0 || tyLeThue > 100) {
    throw new Error("Tỷ lệ VAT trên hóa đơn không hợp lệ.");
  }

  const khuyenMaiId =
    options.khuyenMaiId !== undefined
      ? options.khuyenMaiId
      : invoice.khuyen_mai_id;

  let tienGiam = 0;

  if (khuyenMaiId) {
    const [kmRows] = await connection.query(
      `SELECT
         id,
         loai_giam,
         gia_tri_giam,
         giam_toi_da,
         don_toi_thieu
       FROM khuyen_mai
       WHERE id = ?
       LIMIT 1`,
      [khuyenMaiId]
    );

    if (!kmRows.length) {
      throw new Error("Không tìm thấy chương trình khuyến mãi.");
    }

    const km = kmRows[0];

    if (tamTinh < Number(km.don_toi_thieu || 0)) {
      throw new Error("Hóa đơn chưa đạt giá trị tối thiểu của khuyến mãi.");
    }

    tienGiam = KhuyenMai.tinhTienGiam(km, tamTinh);
  }

  tienGiam = lamTronTien(
    Math.min(Math.max(0, Number(tienGiam) || 0), tamTinh)
  );

  const tienChiuThue = Math.max(
    0,
    lamTronTien(tamTinh - tienGiam)
  );

  const tienThue = lamTronTien(
    (tienChiuThue * tyLeThue) / 100
  );

  let tienPhuThu = Number(invoice.tien_phu_thu || 0);
  let tyLePhuThu = Number(invoice.ty_le_phu_thu || 0);
  let loaiPhuThu = invoice.loai_phu_thu || "phan_tram";

  if (options.apDungCauHinhPhuThu) {
    const cauHinhPhuThu = await getPhuThuCaiDat(connection);

    loaiPhuThu = cauHinhPhuThu.loai;
    tyLePhuThu =
      loaiPhuThu === "phan_tram"
        ? Number(cauHinhPhuThu.gia_tri)
        : 0;

    tienPhuThu = tinhTienPhuThu(tienChiuThue, cauHinhPhuThu);
  } else if (options.giuPhuThu !== true) {
    const cauHinhPhuThu = await getPhuThuCaiDat(connection);

    loaiPhuThu = cauHinhPhuThu.loai;
    tyLePhuThu =
      loaiPhuThu === "phan_tram"
        ? Number(cauHinhPhuThu.gia_tri)
        : 0;

    tienPhuThu = tinhTienPhuThu(tienChiuThue, cauHinhPhuThu);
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

  const tongTien = lamTronTien(
    tienChiuThue + tienThue + tienPhuThu
  );

  const [result] = await connection.query(
    `UPDATE hoa_don
     SET khuyen_mai_id = ?,
         tam_tinh = ?,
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
      khuyenMaiId || null,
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
    throw new Error("Không thể cập nhật tổng tiền hóa đơn.");
  }

  return {
    id: invoiceId,
    don_goi_mon_id: orderId,
    khuyen_mai_id: khuyenMaiId || null,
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

async function syncInvoice(
  connection,
  invoiceId,
  orderId,
  apDungCauHinhPhuThu = false
) {
  return tinhLaiHoaDon(connection, invoiceId, orderId, {
    apDungCauHinhPhuThu,
  });
}

// ======================================================
// TẠO HOẶC ĐỒNG BỘ HÓA ĐƠN
// ======================================================

async function createForOrder(
  orderId,
  nguoiLapId = null,
  _tyLeThue = undefined,
  existingConnection = null,
  khuyenMaiId = null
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
         khach_hang_id,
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

      const orderItems = await getOrderItems(connection, orderId);

      if (!orderItems.length) {
        throw new Error("Đơn chưa có món hợp lệ để tạo hóa đơn.");
      }

      const vat = await getVatCaiDat(connection);

      const nguoiLap =
        Number(nguoiLapId) ||
        Number(orders[0].nhan_vien_id) ||
        null;

      if (!nguoiLap) {
        throw new Error("Không xác định được người lập hóa đơn.");
      }

      const maHoaDon = taoMaHoaDon();

      let kmId = null;

      if (
        khuyenMaiId !== undefined &&
        khuyenMaiId !== null &&
        khuyenMaiId !== ""
      ) {
        const kmInput = Number(khuyenMaiId);

        if (!Number.isInteger(kmInput) || kmInput <= 0) {
          throw new Error("Mã khuyến mãi không hợp lệ.");
        }

        const [kmRows] = await connection.query(
          `SELECT id, loai_dieu_kien
           FROM khuyen_mai
           WHERE id = ?
           LIMIT 1`,
          [kmInput]
        );

        if (!kmRows.length) {
          throw new Error("Không tìm thấy chương trình khuyến mãi.");
        }

        if (kmRows[0].loai_dieu_kien !== "chi_tieu_tich_luy") {
          kmId = kmInput;
        }
      }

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

    await syncInvoice(
      connection,
      invoice.id,
      orderId,
      taoMoi
    );

    const data = await getById(invoice.id, connection);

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

// ======================================================
// ÁP DỤNG KHUYẾN MÃI THEO SỐ ĐIỆN THOẠI
// ======================================================

async function apDungKhuyenMaiTheoSoDienThoai(
  invoiceId,
  tenKhach,
  soDienThoai,
  khuyenMaiId = undefined
) {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const [invoices] = await connection.query(
      `SELECT
         id,
         don_goi_mon_id,
         trang_thai,
         khuyen_mai_id,
         khach_hang_id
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
      throw new Error("Hóa đơn không còn chờ thanh toán.");
    }

    const phone = String(soDienThoai || "").trim();
    const name = String(tenKhach || "").trim();

    if (!phone) {
      throw new Error("Vui lòng nhập số điện thoại khách hàng.");
    }

    if (!/^[0-9+\s().-]{8,15}$/.test(phone)) {
      throw new Error("Số điện thoại không hợp lệ.");
    }

    // Tìm khách hàng theo số điện thoại.
    const [customers] = await connection.query(
      `SELECT id, ho_ten, so_dien_thoai
       FROM khach_hang
       WHERE so_dien_thoai = ?
       LIMIT 1
       FOR UPDATE`,
      [phone]
    );

    let khachHangId = customers.length
      ? Number(customers[0].id)
      : null;

    if (khachHangId) {
      if (name && name !== customers[0].ho_ten) {
        await connection.query(
          `UPDATE khach_hang
           SET ho_ten = ?
           WHERE id = ?`,
          [name, khachHangId]
        );
      }
    } else {
      if (!name) {
        throw new Error("Vui lòng nhập tên khách hàng.");
      }

      const [insertCustomer] = await connection.query(
        `INSERT INTO khach_hang
          (ho_ten, so_dien_thoai)
         VALUES (?, ?)`,
        [name, phone]
      );

      khachHangId = Number(insertCustomer.insertId);
    }

    await connection.query(
      `UPDATE hoa_don
       SET khach_hang_id = ?
       WHERE id = ?`,
      [khachHangId, invoiceId]
    );

    // Lấy đúng ID đơn gọi món từ hóa đơn.
    const orderId = Number(invoice.don_goi_mon_id);

    if (!Number.isInteger(orderId) || orderId <= 0) {
      throw new Error("Không xác định được đơn gọi món của hóa đơn.");
    }

    // Tính lại tạm tính trực tiếp từ các món hiện tại.
    const orderItems = await getOrderItems(connection, orderId);

    if (!orderItems.length) {
      throw new Error("Đơn chưa có món hợp lệ để áp dụng khuyến mãi.");
    }

    const tamTinhHienTai = lamTronTien(
      orderItems.reduce(
        (sum, item) =>
          sum + Number(item.so_luong) * Number(item.don_gia),
        0
      )
    );

    // Ưu tiên mã khuyến mãi được truyền vào.
    // Nếu không truyền, sử dụng mã đang có trên hóa đơn.
    let selectedPromoId =
      khuyenMaiId !== undefined
        ? khuyenMaiId
        : invoice.khuyen_mai_id;

    // Nếu chưa có khuyến mãi thì tự tìm chương trình tốt nhất.
    if (
      selectedPromoId === undefined ||
      selectedPromoId === null ||
      selectedPromoId === ""
    ) {
      const bestPromo = await KhuyenMai.timTotNhat(
        tamTinhHienTai,
        connection,
        khachHangId
      );

      selectedPromoId = bestPromo?.id || null;
    }

    // Kiểm tra lại điều kiện khuyến mãi trước khi áp dụng.
    if (
      selectedPromoId !== undefined &&
      selectedPromoId !== null &&
      selectedPromoId !== ""
    ) {
      const validated = await KhuyenMai.kiemTraVaTinh(
        Number(selectedPromoId),
        tamTinhHienTai,
        connection,
        khachHangId
      );

      selectedPromoId = validated.id;
    } else {
      selectedPromoId = null;
    }

    await tinhLaiHoaDon(connection, invoiceId, orderId, {
      khuyenMaiId: selectedPromoId,
    });

    const data = await getById(invoiceId, connection);

    await connection.commit();

    return {
      ...data,
      thong_bao: selectedPromoId
        ? "Đã kiểm tra và cập nhật khuyến mãi cho khách hàng."
        : "Khách hàng chưa có khuyến mãi phù hợp.",
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

// ======================================================
// LẤY DANH SÁCH HÓA ĐƠN CHỜ THANH TOÁN
// ======================================================

async function getPending() {
  const [rows] = await db.query(
    `SELECT
       hd.id,
       hd.ma_hoa_don,
       hd.don_goi_mon_id,
       hd.khach_hang_id,
       kh.ho_ten AS ten_khach,
       kh.so_dien_thoai AS so_dien_thoai,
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
     LEFT JOIN khach_hang kh
       ON kh.id = hd.khach_hang_id
     LEFT JOIN khuyen_mai km
       ON km.id = hd.khuyen_mai_id
     LEFT JOIN don_goi_mon d
       ON d.id = hd.don_goi_mon_id
     LEFT JOIN ban_an b
       ON b.id = d.ban_id
     LEFT JOIN khu_vuc kv
       ON kv.id = b.khu_vuc_id
     WHERE hd.trang_thai = ?
     ORDER BY hd.ngay_lap DESC, hd.id DESC`,
    [HD_CHUA_THANH_TOAN]
  );

  return Promise.all(
    rows.map(async (invoice) => ({
      ...invoice,
      chi_tiet: await getInvoiceItems(invoice.id),
    }))
  );
}

// ======================================================
// LẤY CHI TIẾT HÓA ĐƠN
// ======================================================

async function getById(id, connection = db) {
  const [rows] = await connection.query(
    `SELECT
       hd.*,
       kh.ho_ten AS ten_khach,
       kh.so_dien_thoai AS so_dien_thoai,
       km.ma AS ma_khuyen_mai,
       km.ten AS ten_khuyen_mai,
       km.mo_ta AS mo_ta_khuyen_mai,
       km.loai_giam AS loai_giam_khuyen_mai,
       km.gia_tri_giam AS gia_tri_khuyen_mai,
       km.giam_toi_da AS giam_toi_da_khuyen_mai,
       km.don_toi_thieu AS don_toi_thieu_khuyen_mai
     FROM hoa_don hd
     LEFT JOIN khach_hang kh
       ON kh.id = hd.khach_hang_id
     LEFT JOIN khuyen_mai km
       ON km.id = hd.khuyen_mai_id
     WHERE hd.id = ?
     LIMIT 1`,
    [id]
  );

  if (!rows.length) return null;

  return {
    ...rows[0],
    chi_tiet: await getInvoiceItems(id, connection),
  };
}

// ======================================================
// THANH TOÁN HÓA ĐƠN
// ======================================================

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
      throw new Error("Hóa đơn đã thanh toán hoặc đã bị hủy.");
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
      [HD_DA_THANH_TOAN, id, HD_CHUA_THANH_TOAN]
    );

    if (result.affectedRows !== 1) {
      throw new Error("Không thể cập nhật trạng thái hóa đơn.");
    }

    // Ghi nhận lượt sử dụng khuyến mãi trong cùng transaction.
    if (typeof KhuyenMai.ghiNhanSuDung === "function") {
      await KhuyenMai.ghiNhanSuDung(connection, id);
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

// ======================================================
// LẤY DANH SÁCH HÓA ĐƠN ĐÃ THANH TOÁN
// ======================================================

async function getPaid() {
  const [rows] = await db.query(
    `SELECT
       hd.id,
       hd.ma_hoa_don,
       hd.don_goi_mon_id,
       hd.khach_hang_id,
       kh.ho_ten AS ten_khach,
       kh.so_dien_thoai AS so_dien_thoai,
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
     LEFT JOIN khach_hang kh
       ON kh.id = hd.khach_hang_id
     LEFT JOIN khuyen_mai km
       ON km.id = hd.khuyen_mai_id
     LEFT JOIN don_goi_mon d
       ON d.id = hd.don_goi_mon_id
     LEFT JOIN ban_an b
       ON b.id = d.ban_id
     LEFT JOIN khu_vuc kv
       ON kv.id = b.khu_vuc_id
     WHERE hd.trang_thai = ?
     ORDER BY hd.ngay_lap DESC, hd.id DESC`,
    [HD_DA_THANH_TOAN]
  );

  return Promise.all(
    rows.map(async (invoice) => ({
      ...invoice,
      chi_tiet: await getInvoiceItems(invoice.id),
    }))
  );
}

// ======================================================
// EXPORT
// ======================================================

module.exports = {
  getPending,
  getPaid,
  getById,
  pay,
  createForOrder,
  apDungKhuyenMaiTheoSoDienThoai,
  tinhLaiHoaDon,
};