// ======================================================
// 1. KHAI BÁO THƯ VIỆN VÀ HẰNG SỐ
// ======================================================

const db = require("../config/database");
const KhuyenMai = require("./khuyenMaiModel");

// Các trạng thái hóa đơn.
const HD_CHUA_THANH_TOAN = "chua_thanh_toan";
const HD_DA_THANH_TOAN = "da_thanh_toan";


// ======================================================
// 2. HÀM HỖ TRỢ
// ======================================================

// Tạo mã hóa đơn dựa trên thời gian và số ngẫu nhiên.
function taoMaHoaDon() {
  return `HD${Date.now()}${Math.floor(Math.random() * 10000)
    .toString()
    .padStart(4, "0")}`;
}

// Làm tròn số tiền đến hai chữ số thập phân.
function lamTronTien(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}


// ======================================================
// 3. CẤU HÌNH THUẾ VÀ PHỤ THU
// Lấy cấu hình VAT và phụ thu từ hệ thống.
// ======================================================

// ------------------------------------------------------
// 3.1. Lấy tỷ lệ VAT đang được áp dụng
// ------------------------------------------------------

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


// ------------------------------------------------------
// 3.2. Lấy cấu hình phụ thu
// ------------------------------------------------------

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


// ------------------------------------------------------
// 3.3. Tính tiền phụ thu
// ------------------------------------------------------

function tinhTienPhuThu(tienSauGiam, cauHinh) {
  const giaTri = Number(cauHinh.gia_tri || 0);

  if (cauHinh.loai === "phan_tram") {
    return lamTronTien((tienSauGiam * giaTri) / 100);
  }

  return lamTronTien(giaTri);
}


// ======================================================
// 4. LẤY DỮ LIỆU MÓN ĂN
// Truy xuất món gọi thêm và món đặt trước của đơn.
// ======================================================

// ------------------------------------------------------
// 4.1. Lấy danh sách món từ đơn gọi món
// ------------------------------------------------------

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


// ------------------------------------------------------
// 4.2. Lấy chi tiết món trong hóa đơn
// ------------------------------------------------------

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

       -- Xác định nguồn gốc món ăn.
       CASE
         WHEN hct.chi_tiet_dat_ban_id IS NOT NULL
           THEN 'dat_ban'
         ELSE 'goi_mon'
       END AS nguon_mon,

       -- Lấy tên món từ chi tiết đặt bàn hoặc món ăn.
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
// 5. TÍNH LẠI HÓA ĐƠN
// Đồng bộ chi tiết món, khuyến mãi, VAT, phụ thu
// và tổng tiền của hóa đơn.
// ======================================================

async function tinhLaiHoaDon(
  connection,
  invoiceId,
  orderId,
  options = {}
) {

  // ----------------------------------------------------
  // 5.1. Lấy danh sách món hợp lệ của đơn
  // ----------------------------------------------------

  const items = await getOrderItems(connection, orderId);

  if (!items.length) {
    throw new Error("Đơn chưa có món hợp lệ để tạo hóa đơn.");
  }


  // ----------------------------------------------------
  // 5.2. Kiểm tra và khóa hóa đơn
  // ----------------------------------------------------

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


  // ----------------------------------------------------
  // 5.3. Xóa chi tiết cũ để đồng bộ lại món
  // ----------------------------------------------------

  await connection.query(
    `DELETE FROM hoa_don_chi_tiet
     WHERE hoa_don_id = ?`,
    [invoiceId]
  );


  // ----------------------------------------------------
  // 5.4. Kiểm tra dữ liệu và thêm chi tiết hóa đơn
  // ----------------------------------------------------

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

    // Thêm món có nguồn từ phiếu đặt bàn.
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
      // Thêm món gọi trực tiếp tại bàn.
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


  // ----------------------------------------------------
  // 5.5. Kiểm tra tỷ lệ VAT trên hóa đơn
  // ----------------------------------------------------

  const tyLeThue = Number(invoice.ty_le_thue);

  if (!Number.isFinite(tyLeThue) || tyLeThue < 0 || tyLeThue > 100) {
    throw new Error("Tỷ lệ VAT trên hóa đơn không hợp lệ.");
  }


  // ----------------------------------------------------
  // 5.6. Xác định và tính tiền khuyến mãi
  // ----------------------------------------------------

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

  // Giới hạn tiền giảm trong khoảng từ 0 đến tạm tính.
  tienGiam = lamTronTien(
    Math.min(Math.max(0, Number(tienGiam) || 0), tamTinh)
  );


  // ----------------------------------------------------
  // 5.7. Tính số tiền chịu thuế và tiền VAT
  // ----------------------------------------------------

  const tienChiuThue = Math.max(
    0,
    lamTronTien(tamTinh - tienGiam)
  );

  const tienThue = lamTronTien(
    (tienChiuThue * tyLeThue) / 100
  );


  // ----------------------------------------------------
  // 5.8. Tính phụ thu theo cấu hình hoặc giữ giá trị cũ
  // ----------------------------------------------------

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


  // ----------------------------------------------------
  // 5.9. Kiểm tra dữ liệu phụ thu
  // ----------------------------------------------------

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


  // ----------------------------------------------------
  // 5.10. Tính tổng tiền hóa đơn
  // ----------------------------------------------------

  const tongTien = lamTronTien(
    tienChiuThue + tienThue + tienPhuThu
  );


  // ----------------------------------------------------
  // 5.11. Cập nhật thông tin và tổng tiền hóa đơn
  // ----------------------------------------------------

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


  // ----------------------------------------------------
  // 5.12. Trả về thông tin hóa đơn sau khi tính lại
  // ----------------------------------------------------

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


// ======================================================
// 6. ĐỒNG BỘ HÓA ĐƠN
// Gọi hàm tính lại hóa đơn với các tùy chọn phụ thu.
// ======================================================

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
// 7. TẠO HOẶC ĐỒNG BỘ HÓA ĐƠN TỪ ĐƠN GỌI MÓN
// Nếu đã có hóa đơn chưa thanh toán thì đồng bộ lại.
// Nếu chưa có thì tạo hóa đơn mới.
// ======================================================

async function createForOrder(
  orderId,
  nguoiLapId = null,
  _tyLeThue = undefined,
  existingConnection = null,
  khuyenMaiId = null
) {
  // Sử dụng connection có sẵn hoặc tạo connection mới.
  const connection =
    existingConnection || (await db.getConnection());

  const ownTransaction = !existingConnection;

  try {
    if (ownTransaction) {
      await connection.beginTransaction();
    }


    // ----------------------------------------------------
    // 7.1. Kiểm tra và khóa đơn gọi món
    // ----------------------------------------------------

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


    // ----------------------------------------------------
    // 7.2. Kiểm tra các hóa đơn đã tồn tại
    // ----------------------------------------------------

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
      // Không tạo hóa đơn mới nếu đơn đã có hóa đơn thanh toán.
      const hasPaidInvoice = existingInvoices.some(
        (item) => item.trang_thai === HD_DA_THANH_TOAN
      );

      if (hasPaidInvoice) {
        throw new Error(
          "Đơn này đã có hóa đơn thanh toán. Không thể tạo hóa đơn mới cho cùng đơn."
        );
      }


      // --------------------------------------------------
      // 7.3. Lấy món và kiểm tra dữ liệu trước khi tạo
      // --------------------------------------------------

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


      // --------------------------------------------------
      // 7.4. Tạo mã hóa đơn và xác định khuyến mãi
      // --------------------------------------------------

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


      // --------------------------------------------------
      // 7.5. Tạo bản ghi hóa đơn
      // --------------------------------------------------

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


    // ----------------------------------------------------
    // 7.6. Đồng bộ chi tiết và tính lại tổng tiền
    // ----------------------------------------------------

    await syncInvoice(
      connection,
      invoice.id,
      orderId,
      taoMoi
    );


    // ----------------------------------------------------
    // 7.7. Lấy dữ liệu hóa đơn sau khi đồng bộ
    // ----------------------------------------------------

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
// 8. ÁP DỤNG KHUYẾN MÃI THEO SỐ ĐIỆN THOẠI
// Tìm hoặc tạo khách hàng, kiểm tra và áp dụng
// chương trình khuyến mãi phù hợp cho hóa đơn.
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


    // ----------------------------------------------------
    // 8.1. Kiểm tra và khóa hóa đơn
    // ----------------------------------------------------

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


    // ----------------------------------------------------
    // 8.2. Kiểm tra tên và số điện thoại khách hàng
    // ----------------------------------------------------

    const phone = String(soDienThoai || "").trim();
    const name = String(tenKhach || "").trim();

    if (!phone) {
      throw new Error("Vui lòng nhập số điện thoại khách hàng.");
    }

    if (!/^[0-9+\s().-]{8,15}$/.test(phone)) {
      throw new Error("Số điện thoại không hợp lệ.");
    }


    // ----------------------------------------------------
    // 8.3. Tìm khách hàng theo số điện thoại
    // ----------------------------------------------------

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

    // Cập nhật tên nếu khách hàng đã tồn tại.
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
      // Tạo khách hàng mới nếu chưa tồn tại.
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


    // ----------------------------------------------------
    // 8.4. Cập nhật khách hàng cho hóa đơn
    // ----------------------------------------------------

    await connection.query(
      `UPDATE hoa_don
       SET khach_hang_id = ?
       WHERE id = ?`,
      [khachHangId, invoiceId]
    );


    // ----------------------------------------------------
    // 8.5. Xác định đơn gọi món và tính tạm tính
    // ----------------------------------------------------

    const orderId = Number(invoice.don_goi_mon_id);

    if (!Number.isInteger(orderId) || orderId <= 0) {
      throw new Error("Không xác định được đơn gọi món của hóa đơn.");
    }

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


    // ----------------------------------------------------
    // 8.6. Xác định chương trình khuyến mãi
    // Ưu tiên mã được truyền vào, sau đó dùng mã trên hóa đơn.
    // Nếu không có mã thì tìm chương trình tốt nhất.
    // ----------------------------------------------------

    let selectedPromoId =
      khuyenMaiId !== undefined
        ? khuyenMaiId
        : invoice.khuyen_mai_id;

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


    // ----------------------------------------------------
    // 8.7. Kiểm tra điều kiện khuyến mãi
    // ----------------------------------------------------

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


    // ----------------------------------------------------
    // 8.8. Tính lại hóa đơn theo khuyến mãi đã chọn
    // ----------------------------------------------------

    await tinhLaiHoaDon(connection, invoiceId, orderId, {
      khuyenMaiId: selectedPromoId,
    });


    // ----------------------------------------------------
    // 8.9. Lấy hóa đơn và trả về thông báo
    // ----------------------------------------------------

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
// 9. LẤY DANH SÁCH HÓA ĐƠN CHỜ THANH TOÁN
// Kèm thông tin khách hàng, khuyến mãi, bàn và chi tiết món.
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

  // Bổ sung danh sách chi tiết món cho từng hóa đơn.
  return Promise.all(
    rows.map(async (invoice) => ({
      ...invoice,
      chi_tiet: await getInvoiceItems(invoice.id),
    }))
  );
}


// ======================================================
// 10. LẤY CHI TIẾT HÓA ĐƠN
// Trả về thông tin hóa đơn, khách hàng, khuyến mãi
// và danh sách món trong hóa đơn.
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
// KIỂM TRA HÓA ĐƠN TRƯỚC KHI GỘP ĐƠN
// ======================================================

async function kiemTraHoaDonTruocKhiGop(
  connection,
  sourceOrderId,
  targetOrderId
) {
  // Lấy và khóa hóa đơn của hai đơn.
  const [invoices] = await connection.query(
    `SELECT
       id,
       don_goi_mon_id,
       trang_thai,
       dat_ban_id,
       tien_coc_da_tru
     FROM hoa_don
     WHERE don_goi_mon_id IN (?, ?)
     ORDER BY id
     FOR UPDATE`,
    [sourceOrderId, targetOrderId]
  );

  const sourceInvoices = invoices.filter(
    (item) => Number(item.don_goi_mon_id) === Number(sourceOrderId)
  );

  const targetInvoices = invoices.filter(
    (item) => Number(item.don_goi_mon_id) === Number(targetOrderId)
  );

  // Chỉ chấp nhận hóa đơn đang chờ hoặc đã hủy.
  const hasInvalidInvoice = invoices.some(
    (item) =>
      ![
        HD_CHUA_THANH_TOAN,
        "da_huy",
      ].includes(item.trang_thai)
  );

  if (hasInvalidInvoice) {
    throw new Error(
      "Không thể gộp đơn vì có hóa đơn đã thanh toán hoặc trạng thái không hợp lệ."
    );
  }

  // Kiểm tra lịch sử thanh toán của tất cả hóa đơn.
  if (invoices.length) {
    const invoiceIds = invoices.map((item) => Number(item.id));

    const [payments] = await connection.query(
      `SELECT hoa_don_id, SUM(so_tien) AS tong_da_thanh_toan
       FROM thanh_toan
       WHERE hoa_don_id IN (${invoiceIds.map(() => "?").join(", ")})
       GROUP BY hoa_don_id`,
      invoiceIds
    );

    const paymentMap = new Map(
      payments.map((item) => [
        Number(item.hoa_don_id),
        Number(item.tong_da_thanh_toan || 0),
      ])
    );

    const hasPaymentHistory = invoices.some(
      (item) =>
        paymentMap.get(Number(item.id)) > 0 ||
        Number(item.tien_coc_da_tru || 0) > 0
    );

    if (hasPaymentHistory) {
      throw new Error(
        "Không thể gộp đơn vì hóa đơn đã có lịch sử thanh toán hoặc đã trừ tiền cọc."
      );
    }
  }

  const sourcePending = sourceInvoices.filter(
    (item) => item.trang_thai === HD_CHUA_THANH_TOAN
  );

  const targetPending = targetInvoices.filter(
    (item) => item.trang_thai === HD_CHUA_THANH_TOAN
  );

  if (sourcePending.length > 1 || targetPending.length > 1) {
    throw new Error(
      "Một trong hai đơn đang có nhiều hóa đơn chờ thanh toán. Vui lòng kiểm tra dữ liệu."
    );
  }

  return {
    sourceInvoice: sourcePending[0] || null,
    targetInvoice: targetPending[0] || null,
  };
}

// ======================================================
// 10.2. XỬ LÝ HÓA ĐƠN KHI GỘP ĐƠN
// ======================================================

// ======================================================
// XỬ LÝ HÓA ĐƠN KHI GỘP ĐƠN
// ======================================================

async function xuLyHoaDonKhiGopDon(
  connection,
  sourceOrderId,
  targetOrderId,
  bookingId = null
) {
  const {
    sourceInvoice,
    targetInvoice,
  } = await kiemTraHoaDonTruocKhiGop(
    connection,
    sourceOrderId,
    targetOrderId
  );

  // Không có hóa đơn ở cả hai đơn.
  if (!sourceInvoice && !targetInvoice) {
    return null;
  }

  let invoiceId;

  // Trường hợp chỉ đơn nguồn có hóa đơn.
  if (sourceInvoice && !targetInvoice) {
    invoiceId = Number(sourceInvoice.id);

    const [result] = await connection.query(
      `UPDATE hoa_don
       SET don_goi_mon_id = ?,
           dat_ban_id = COALESCE(?, dat_ban_id)
       WHERE id = ?
         AND trang_thai = ?`,
      [
        targetOrderId,
        bookingId,
        invoiceId,
        HD_CHUA_THANH_TOAN,
      ]
    );

    if (result.affectedRows !== 1) {
      throw new Error("Không thể chuyển hóa đơn sang đơn đích.");
    }
  }

  // Trường hợp cả hai đơn đều có hóa đơn.
  else if (sourceInvoice && targetInvoice) {
    invoiceId = Number(targetInvoice.id);

    // Hủy hóa đơn nguồn sau khi đã kiểm tra
    // không có thanh toán và không có tiền cọc.
    const [result] = await connection.query(
      `UPDATE hoa_don
       SET trang_thai = 'da_huy'
       WHERE id = ?
         AND trang_thai = ?`,
      [
        sourceInvoice.id,
        HD_CHUA_THANH_TOAN,
      ]
    );

    if (result.affectedRows !== 1) {
      throw new Error("Không thể hủy hóa đơn nguồn khi gộp đơn.");
    }
  }

  // Trường hợp chỉ đơn đích có hóa đơn.
  else {
    invoiceId = Number(targetInvoice.id);
  }

  // Cập nhật liên kết đặt bàn cho hóa đơn được giữ lại.
  const [updateInvoice] = await connection.query(
    `UPDATE hoa_don
     SET dat_ban_id = COALESCE(?, dat_ban_id)
     WHERE id = ?
       AND trang_thai = ?`,
    [
      bookingId,
      invoiceId,
      HD_CHUA_THANH_TOAN,
    ]
  );

  if (updateInvoice.affectedRows !== 1) {
    throw new Error("Không thể cập nhật liên kết đặt bàn cho hóa đơn.");
  }

  // Tính lại hóa đơn theo toàn bộ món của đơn đích.
  await tinhLaiHoaDon(
    connection,
    invoiceId,
    targetOrderId
  );

  return invoiceId;
}

// ======================================================
// 11. THANH TOÁN HÓA ĐƠN
// Cập nhật trạng thái hóa đơn và ghi nhận sử dụng
// khuyến mãi trong cùng transaction.
// ======================================================

async function pay(id) {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();


    // ----------------------------------------------------
    // 11.1. Kiểm tra và khóa hóa đơn
    // ----------------------------------------------------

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


    // ----------------------------------------------------
    // 11.2. Kiểm tra hóa đơn đã có chi tiết món
    // ----------------------------------------------------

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


    // ----------------------------------------------------
    // 11.3. Cập nhật trạng thái thanh toán
    // ----------------------------------------------------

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


    // ----------------------------------------------------
    // 11.4. Ghi nhận lượt sử dụng khuyến mãi
    // ----------------------------------------------------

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
// 12. LẤY DANH SÁCH HÓA ĐƠN ĐÃ THANH TOÁN
// Kèm thông tin khách hàng, khuyến mãi, bàn và chi tiết món.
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

  // Bổ sung danh sách chi tiết món cho từng hóa đơn.
  return Promise.all(
    rows.map(async (invoice) => ({
      ...invoice,
      chi_tiet: await getInvoiceItems(invoice.id),
    }))
  );
}


// ======================================================
// 13. EXPORT CÁC HÀM MODEL
// ======================================================

module.exports = {
  getPending,
  getPaid,
  getById,
  pay,
  createForOrder,
  apDungKhuyenMaiTheoSoDienThoai,
  tinhLaiHoaDon,

  // Xử lý hóa đơn khi gộp đơn.
  kiemTraHoaDonTruocKhiGop,
  xuLyHoaDonKhiGopDon,
};