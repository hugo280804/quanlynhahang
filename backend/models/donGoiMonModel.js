
const db = require("../config/database");

function taoMaDon() {
  return `DON${Date.now()}${Math.floor(Math.random() * 1000)}`;
}

// =====================================================
// HÀM HỖ TRỢ
// =====================================================

function tinhThanhTien(items = []) {
  return items.reduce(
    (sum, item) =>
      sum +
      Number(item.so_luong || 0) *
        Number(item.don_gia || 0),
    0
  );
}

function laMonChuaHuy(item) {
  return item.trang_thai !== "da_huy";
}

// =====================================================
// LẤY DANH SÁCH ĐƠN GỌI MÓN
// Có thông tin khách hàng và nhân viên phục vụ.
// =====================================================


async function getAll() {
  const [rows] = await db.query(`
    SELECT
      d.id,
      d.ma_don,
      d.ban_id,
      d.dat_ban_id,
      d.nhan_vien_id,
      d.so_khach,
      d.trang_thai,
      d.ghi_chu,
      d.gio_mo,
      d.gio_dong,

      b.ma_ban,
      kv.ten AS ten_khu_vuc,

      db.khach_hang_id,

      COALESCE(
        kh.ho_ten,
        db.ten_khach,
        'Khách tại bàn'
      ) AS ten_khach,

      COALESCE(
        kh.so_dien_thoai,
        db.so_dien_thoai,
        ''
      ) AS so_dien_thoai,

      nv.ho_ten AS ten_nhan_vien,

      (
        SELECT COUNT(*)
        FROM chi_tiet_goi_mon ct
        WHERE ct.don_goi_mon_id = d.id
          AND ct.trang_thai <> 'da_huy'
      )
      +
      (
        SELECT COUNT(*)
        FROM chi_tiet_dat_ban ctdb
        WHERE ctdb.dat_ban_id = d.dat_ban_id
          AND d.dat_ban_id IS NOT NULL
          AND ctdb.trang_thai NOT IN ('da_huy', 'da_chuyen_don')
          AND NOT EXISTS (
            SELECT 1
            FROM chi_tiet_goi_mon ct2
            WHERE ct2.don_goi_mon_id = d.id
              AND ct2.chi_tiet_dat_ban_id = ctdb.id
              AND ct2.trang_thai <> 'da_huy'
          )
      ) AS so_loai_mon,

      (
        SELECT COALESCE(SUM(ct.so_luong * ct.don_gia), 0)
        FROM chi_tiet_goi_mon ct
        WHERE ct.don_goi_mon_id = d.id
          AND ct.trang_thai <> 'da_huy'
      )
      +
      (
        SELECT COALESCE(SUM(ctdb.so_luong * ctdb.don_gia), 0)
        FROM chi_tiet_dat_ban ctdb
        WHERE ctdb.dat_ban_id = d.dat_ban_id
          AND d.dat_ban_id IS NOT NULL
          AND ctdb.trang_thai NOT IN ('da_huy', 'da_chuyen_don')
          AND NOT EXISTS (
            SELECT 1
            FROM chi_tiet_goi_mon ct2
            WHERE ct2.don_goi_mon_id = d.id
              AND ct2.chi_tiet_dat_ban_id = ctdb.id
              AND ct2.trang_thai <> 'da_huy'
          )
      ) AS tam_tinh,

      -- Tổng tiền thực tế trên hóa đơn
      (
        SELECT hd.tong_tien
        FROM hoa_don hd
        WHERE hd.don_goi_mon_id = d.id
        ORDER BY hd.id DESC
        LIMIT 1
      ) AS tong_tien,

      -- Tổng tiền món trên hóa đơn
      (
        SELECT hd.tam_tinh
        FROM hoa_don hd
        WHERE hd.don_goi_mon_id = d.id
        ORDER BY hd.id DESC
        LIMIT 1
      ) AS tong_tien_mon,

      -- Tổng số tiền khách đã thanh toán
      (
        SELECT COALESCE(SUM(tt.so_tien), 0)
        FROM hoa_don hd
        LEFT JOIN thanh_toan tt
          ON tt.hoa_don_id = hd.id
        WHERE hd.don_goi_mon_id = d.id
      ) AS da_thanh_toan

    FROM don_goi_mon d

    LEFT JOIN ban_an b
      ON b.id = d.ban_id

    LEFT JOIN khu_vuc kv
      ON kv.id = b.khu_vuc_id

    LEFT JOIN dat_ban db
      ON db.id = d.dat_ban_id

    LEFT JOIN khach_hang kh
      ON kh.id = db.khach_hang_id

    LEFT JOIN nhan_vien nv
      ON nv.id = d.nhan_vien_id

    ORDER BY d.id DESC
  `);

  return rows;
}

// =====================================================
// LẤY CHI TIẾT ĐƠN GỌI MÓN
// Có thông tin khách hàng và nhân viên phục vụ.
// =====================================================


async function getById(id) {
  // =====================================================
  // 1. LẤY THÔNG TIN ĐƠN HÀNG
  // =====================================================

  const [orders] = await db.query(
    `SELECT
       d.*,

       b.ma_ban,
       kv.ten AS ten_khu_vuc,

       db.khach_hang_id,

       COALESCE(
         kh.ho_ten,
         db.ten_khach,
         'Khách tại bàn'
       ) AS ten_khach,

       COALESCE(
         kh.so_dien_thoai,
         db.so_dien_thoai,
         ''
       ) AS so_dien_thoai,

       nv.ho_ten AS ten_nhan_vien

     FROM don_goi_mon d

     LEFT JOIN ban_an b
       ON b.id = d.ban_id

     LEFT JOIN khu_vuc kv
       ON kv.id = b.khu_vuc_id

     LEFT JOIN dat_ban db
       ON db.id = d.dat_ban_id

     LEFT JOIN khach_hang kh
       ON kh.id = db.khach_hang_id

     LEFT JOIN nhan_vien nv
       ON nv.id = d.nhan_vien_id

     WHERE d.id = ?
     LIMIT 1`,
    [id]
  );

  if (!orders.length) {
    return null;
  }

  const order = orders[0];

  // =====================================================
  // 2. LẤY THÔNG TIN HÓA ĐƠN VÀ THANH TOÁN
  // =====================================================

  const [hoaDonRows] = await db.query(
    `
    SELECT
      hd.id AS hoa_don_id,
      hd.ma_hoa_don,
      hd.don_goi_mon_id,
      hd.khuyen_mai_id,
      hd.tam_tinh,
      hd.tien_giam,
      hd.tien_phu_thu,
      hd.ty_le_phu_thu,
      hd.loai_phu_thu,
      hd.ty_le_thue,
      hd.tien_thue,
      hd.tien_coc_da_tru,
      hd.tong_tien,
      hd.trang_thai,
      hd.ngay_lap,

      COALESCE((
        SELECT SUM(tt.so_tien)
        FROM thanh_toan tt
        WHERE tt.hoa_don_id = hd.id
      ), 0) AS da_thanh_toan

    FROM hoa_don hd

    WHERE hd.don_goi_mon_id = ?

    ORDER BY hd.id DESC

    LIMIT 1
    `,
    [id]
  );

  const hoaDon = hoaDonRows[0] || null;

  // =====================================================
  // 3. LẤY MÓN GỌI THÊM TẠI BÀN
  // =====================================================

  const [details] = await db.query(
    `SELECT
       ct.*,
       m.ten AS ten_mon,
       m.hinh_anh,
       m.don_vi_tinh

     FROM chi_tiet_goi_mon ct

     LEFT JOIN mon_an m
       ON m.id = ct.mon_an_id

     WHERE ct.don_goi_mon_id = ?

     ORDER BY ct.id`,
    [id]
  );

  // =====================================================
  // 4. LẤY MÓN ĐẶT TRƯỚC
  // =====================================================

  let preorderItems = [];

  if (order.dat_ban_id) {
    const [rows] = await db.query(
      `SELECT
         ctdb.*,
         ctdb.ten_mon AS ten_hien_thi,
         'dat_ban' AS nguon_mon

       FROM chi_tiet_dat_ban ctdb

       WHERE ctdb.dat_ban_id = ?

         AND ctdb.trang_thai NOT IN (
           'da_huy',
           'da_chuyen_don'
         )

         AND NOT EXISTS (
           SELECT 1

           FROM chi_tiet_goi_mon ct

           WHERE ct.don_goi_mon_id = ?
             AND ct.chi_tiet_dat_ban_id = ctdb.id
             AND ct.trang_thai <> 'da_huy'
         )

       ORDER BY ctdb.id`,
      [order.dat_ban_id, id]
    );

    preorderItems = rows;
  }

  // =====================================================
  // 5. TÍNH TIỀN MÓN
  // =====================================================

  const monGoiThem = details.filter(laMonChuaHuy);

  const monDatTruoc = preorderItems;

  const tamTinhGoiThem = tinhThanhTien(monGoiThem);

  const tamTinhDatTruoc = tinhThanhTien(monDatTruoc);

  const tongTienMon = tamTinhGoiThem + tamTinhDatTruoc;

  // =====================================================
  // 6. TÍNH SỐ TIỀN CÒN PHẢI THANH TOÁN
  // =====================================================

  const tongHoaDon = Number(hoaDon?.tong_tien || 0);

  const daThanhToan = Number(hoaDon?.da_thanh_toan || 0);

  const conPhaiTra = Math.max(
    0,
    tongHoaDon - daThanhToan
  );

  // =====================================================
  // 7. TRẢ VỀ DỮ LIỆU
  // =====================================================

  return {
    ...order,

    // Chi tiết món
    chi_tiet: details,

    mon_dat_truoc: monDatTruoc,

    // Tiền món
    tam_tinh_goi_them: tamTinhGoiThem,

    tam_tinh_dat_truoc: tamTinhDatTruoc,

    tam_tinh: tongTienMon,

    // Hóa đơn
    hoa_don: hoaDon
      ? {
          ...hoaDon,

          tam_tinh: Number(hoaDon.tam_tinh || 0),
          tien_giam: Number(hoaDon.tien_giam || 0),
          tien_phu_thu: Number(hoaDon.tien_phu_thu || 0),
          ty_le_phu_thu: Number(hoaDon.ty_le_phu_thu || 0),
          ty_le_thue: Number(hoaDon.ty_le_thue || 0),
          tien_thue: Number(hoaDon.tien_thue || 0),
          tien_coc_da_tru: Number(hoaDon.tien_coc_da_tru || 0),
          tong_tien: tongHoaDon,
          da_thanh_toan: daThanhToan,
          con_phai_tra: conPhaiTra,
        }
      : null,
  };
}

// =====================================================
// TẠO ĐƠN GỌI MÓN
// Có thể liên kết với phiếu đặt bàn bằng dat_ban_id.
// Không sao chép món đặt trước sang chi_tiet_goi_mon.
// =====================================================

async function create(data) {
  const {
    ban_id,
    dat_ban_id = null,
    nhan_vien_id,
    so_khach = 1,
    ghi_chu = "",
  } = data;

  if (!ban_id || !nhan_vien_id) {
    throw new Error(
      "Vui lòng chọn bàn và cung cấp mã nhân viên."
    );
  }

  const banId = Number(ban_id);
  const nhanVienId = Number(nhan_vien_id);
  const soKhach = Number(so_khach);

  if (
    !Number.isInteger(banId) ||
    banId < 1 ||
    !Number.isInteger(nhanVienId) ||
    nhanVienId < 1
  ) {
    throw new Error("Thông tin bàn hoặc nhân viên không hợp lệ.");
  }

  if (!Number.isInteger(soKhach) || soKhach < 1) {
    throw new Error("Số khách không hợp lệ.");
  }

  const bookingId =
    dat_ban_id === null || dat_ban_id === ""
      ? null
      : Number(dat_ban_id);

  if (
    bookingId !== null &&
    (!Number.isInteger(bookingId) || bookingId < 1)
  ) {
    throw new Error("Mã phiếu đặt bàn không hợp lệ.");
  }

  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    // Khóa bàn để tránh tạo hai đơn cùng lúc.
    const [tables] = await connection.query(
      `SELECT id, trang_thai
       FROM ban_an
       WHERE id = ?
       FOR UPDATE`,
      [banId]
    );

    if (!tables.length) {
      throw new Error("Bàn không tồn tại.");
    }

    if (tables[0].trang_thai === "bao_tri") {
      throw new Error(
        "Bàn đang bảo trì, không thể tạo đơn."
      );
    }

    // Kiểm tra bàn đã có đơn đang mở.
    const [existing] = await connection.query(
      `SELECT id
       FROM don_goi_mon
       WHERE ban_id = ?
         AND trang_thai = 'dang_mo'
       LIMIT 1
       FOR UPDATE`,
      [banId]
    );

    if (existing.length) {
      throw new Error("Bàn đã có đơn đang mở.");
    }

    // Kiểm tra phiếu đặt bàn nếu có.
    if (bookingId !== null) {
      const [bookings] = await connection.query(
        `SELECT id, trang_thai
         FROM dat_ban
         WHERE id = ?
         LIMIT 1
         FOR UPDATE`,
        [bookingId]
      );

      if (!bookings.length) {
        throw new Error("Không tìm thấy phiếu đặt bàn.");
      }

      if (
        !["da_xac_nhan", "hoan_thanh"].includes(
          bookings[0].trang_thai
        )
      ) {
        throw new Error(
          "Phiếu đặt bàn chưa được xác nhận hoặc không còn hợp lệ."
        );
      }

      // Không cho một phiếu đặt bàn có nhiều đơn đang mở.
      const [linkedOrders] = await connection.query(
        `SELECT id
         FROM don_goi_mon
         WHERE dat_ban_id = ?
           AND trang_thai = 'dang_mo'
         LIMIT 1
         FOR UPDATE`,
        [bookingId]
      );

      if (linkedOrders.length) {
        throw new Error(
          "Phiếu đặt bàn này đã có đơn gọi món đang mở."
        );
      }
    }

    const maDon = taoMaDon();

    const [result] = await connection.query(
      `INSERT INTO don_goi_mon
        (
          ma_don,
          ban_id,
          dat_ban_id,
          nhan_vien_id,
          so_khach,
          trang_thai,
          ghi_chu,
          gio_mo
        )
       VALUES (?, ?, ?, ?, ?, 'dang_mo', ?, NOW())`,
      [
        maDon,
        banId,
        bookingId,
        nhanVienId,
        soKhach,
        ghi_chu,
      ]
    );

    await connection.query(
      `UPDATE ban_an
       SET trang_thai = 'dang_phuc_vu'
       WHERE id = ?`,
      [banId]
    );

    await connection.commit();

    return await getById(result.insertId);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

// =====================================================
// CHUYỂN BÀN
// =====================================================

async function transferTable(id, ban_id_moi) {
  const orderId = Number(id);
  const newTableId = Number(ban_id_moi);

  if (
    !Number.isInteger(orderId) ||
    orderId < 1 ||
    !Number.isInteger(newTableId) ||
    newTableId < 1
  ) {
    throw new Error("Thông tin chuyển bàn không hợp lệ.");
  }

  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const [orders] = await connection.query(
      `SELECT *
       FROM don_goi_mon
       WHERE id = ?
       FOR UPDATE`,
      [orderId]
    );

    if (
      !orders.length ||
      orders[0].trang_thai !== "dang_mo"
    ) {
      throw new Error("Đơn không tồn tại hoặc đã đóng.");
    }

    const order = orders[0];

    if (Number(order.ban_id) === newTableId) {
      throw new Error("Đây là bàn hiện tại.");
    }

    // Khóa cả bàn cũ và bàn mới theo thứ tự ID.
    const tableIds = [
      Number(order.ban_id),
      newTableId,
    ].sort((a, b) => a - b);

    const [tables] = await connection.query(
      `SELECT id, trang_thai
       FROM ban_an
       WHERE id IN (?, ?)
       ORDER BY id
       FOR UPDATE`,
      tableIds
    );

    const oldTable = tables.find(
      (item) => Number(item.id) === Number(order.ban_id)
    );

    const newTable = tables.find(
      (item) => Number(item.id) === newTableId
    );

    if (!newTable) {
      throw new Error("Bàn đích không tồn tại.");
    }

    if (newTable.trang_thai === "bao_tri") {
      throw new Error("Bàn đích đang bảo trì.");
    }

    const [existing] = await connection.query(
      `SELECT id
       FROM don_goi_mon
       WHERE ban_id = ?
         AND trang_thai = 'dang_mo'
         AND id <> ?
       LIMIT 1`,
      [newTableId, orderId]
    );

    if (existing.length) {
      throw new Error(
        "Bàn đích đã có đơn. Hãy dùng chức năng gộp bàn."
      );
    }

    // Cập nhật bàn cũ.
    if (oldTable) {
      await connection.query(
        `UPDATE ban_an
         SET trang_thai = 'trong'
         WHERE id = ?`,
        [order.ban_id]
      );
    }

    // Chuyển đơn sang bàn mới.
    await connection.query(
      `UPDATE don_goi_mon
       SET ban_id = ?
       WHERE id = ?`,
      [newTableId, orderId]
    );

    await connection.query(
      `UPDATE ban_an
       SET trang_thai = 'dang_phuc_vu'
       WHERE id = ?`,
      [newTableId]
    );

    await connection.commit();

    return await getById(orderId);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

// =====================================================
// GỘP HAI ĐƠN
// Chỉ gộp đơn không có liên kết đặt bàn.
// =====================================================

async function mergeOrders(idNguon, idDich) {
  const sourceId = Number(idNguon);
  const targetId = Number(idDich);

  if (
    !Number.isInteger(sourceId) ||
    !Number.isInteger(targetId) ||
    sourceId < 1 ||
    targetId < 1
  ) {
    throw new Error("Mã đơn không hợp lệ.");
  }

  if (sourceId === targetId) {
    throw new Error("Không thể gộp một đơn vào chính nó.");
  }

  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const [orders] = await connection.query(
      `SELECT *
       FROM don_goi_mon
       WHERE id IN (?, ?)
       ORDER BY id
       FOR UPDATE`,
      [sourceId, targetId]
    );

    const source = orders.find(
      (item) => Number(item.id) === sourceId
    );

    const target = orders.find(
      (item) => Number(item.id) === targetId
    );

    if (!source || !target) {
      throw new Error("Không tìm thấy đơn.");
    }

    if (
      source.trang_thai !== "dang_mo" ||
      target.trang_thai !== "dang_mo"
    ) {
      throw new Error("Chỉ được gộp hai đơn đang mở.");
    }

    if (source.dat_ban_id || target.dat_ban_id) {
      throw new Error(
        "Không thể gộp đơn có liên kết đặt bàn. Vui lòng xử lý riêng để tránh mất liên kết món đặt trước."
      );
    }

    // Khóa hai bàn trước khi thay đổi trạng thái.
    const tableIds = [
      Number(source.ban_id),
      Number(target.ban_id),
    ].sort((a, b) => a - b);

    const [tables] = await connection.query(
      `SELECT id
       FROM ban_an
       WHERE id IN (?, ?)
       ORDER BY id
       FOR UPDATE`,
      tableIds
    );

    if (tables.length !== 2) {
      throw new Error("Không tìm thấy đủ hai bàn.");
    }

    // Chuyển món gọi thêm từ đơn nguồn sang đơn đích.
    await connection.query(
      `UPDATE chi_tiet_goi_mon
       SET don_goi_mon_id = ?
       WHERE don_goi_mon_id = ?`,
      [targetId, sourceId]
    );

    // Đóng đơn nguồn.
    await connection.query(
      `UPDATE don_goi_mon
       SET trang_thai = 'da_huy',
           gio_dong = NOW(),
           ghi_chu = CONCAT(
             COALESCE(ghi_chu, ''),
             ' [Đã gộp vào ',
             ?,
             ']'
           )
       WHERE id = ?`,
      [target.ma_don, sourceId]
    );

    // Giải phóng bàn nguồn.
    await connection.query(
      `UPDATE ban_an
       SET trang_thai = 'trong'
       WHERE id = ?`,
      [source.ban_id]
    );

    // Giữ bàn đích đang phục vụ.
    await connection.query(
      `UPDATE ban_an
       SET trang_thai = 'dang_phuc_vu'
       WHERE id = ?`,
      [target.ban_id]
    );

    await connection.commit();

    return await getById(targetId);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

// =====================================================
// EXPORT
// =====================================================

module.exports = {
  getAll,
  getById,
  create,
  transferTable,
  mergeOrders,
};
