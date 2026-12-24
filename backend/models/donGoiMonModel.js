// =====================================================
// 1. KHAI BÁO THƯ VIỆN
// =====================================================

const db = require("../config/database");

const hoaDonModel = require("./hoaDonModel");
// =====================================================
// 2. HÀM HỖ TRỢ
// =====================================================

// Tạo mã đơn gọi món dựa trên thời gian và số ngẫu nhiên.
function taoMaDon() {
  return `DON${Date.now()}${Math.floor(Math.random() * 1000)}`;
}

// Tính tổng tiền từ danh sách món ăn.
function tinhThanhTien(items = []) {
  return items.reduce(
    (sum, item) =>
      sum +
      Number(item.so_luong || 0) *
        Number(item.don_gia || 0),
    0
  );
}

// Kiểm tra món ăn chưa bị hủy.
function laMonChuaHuy(item) {
  return item.trang_thai !== "da_huy";
}


// =====================================================
// 3. LẤY DANH SÁCH ĐƠN GỌI MÓN
// Bao gồm thông tin bàn, khách hàng, nhân viên,
// số lượng món, tạm tính và tình trạng thanh toán.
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

      -- Ưu tiên thông tin khách hàng trên hóa đơn mới nhất.
      COALESCE(
        (
          SELECT hd2.khach_hang_id
          FROM hoa_don hd2
          WHERE hd2.don_goi_mon_id = d.id
          ORDER BY hd2.id DESC
          LIMIT 1
        ),
        db.khach_hang_id
      ) AS khach_hang_id,

      -- Lấy tên khách hàng từ hóa đơn hoặc phiếu đặt bàn.
      COALESCE(
        (
          SELECT kh2.ho_ten
          FROM hoa_don hd2
          LEFT JOIN khach_hang kh2
            ON kh2.id = hd2.khach_hang_id
          WHERE hd2.don_goi_mon_id = d.id
          ORDER BY hd2.id DESC
          LIMIT 1
        ),
        kh.ho_ten,
        db.ten_khach,
        'Khách tại bàn'
      ) AS ten_khach,

      -- Lấy số điện thoại khách hàng.
      COALESCE(
        (
          SELECT kh2.so_dien_thoai
          FROM hoa_don hd2
          LEFT JOIN khach_hang kh2
            ON kh2.id = hd2.khach_hang_id
          WHERE hd2.don_goi_mon_id = d.id
          ORDER BY hd2.id DESC
          LIMIT 1
        ),
        kh.so_dien_thoai,
        db.so_dien_thoai,
        ''
      ) AS so_dien_thoai,

      nv.ho_ten AS ten_nhan_vien,

      -- Đếm số loại món gọi thêm và món đặt trước chưa chuyển đơn.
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

      -- Tính tạm tính từ món gọi thêm và món đặt trước.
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

      -- Tổng tiền thực tế trên hóa đơn mới nhất.
      (
        SELECT hd.tong_tien
        FROM hoa_don hd
        WHERE hd.don_goi_mon_id = d.id
        ORDER BY hd.id DESC
        LIMIT 1
      ) AS tong_tien,

      -- Tổng tiền món trên hóa đơn mới nhất.
      (
        SELECT hd.tam_tinh
        FROM hoa_don hd
        WHERE hd.don_goi_mon_id = d.id
        ORDER BY hd.id DESC
        LIMIT 1
      ) AS tong_tien_mon,

      -- Tổng số tiền khách đã thanh toán.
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
// 4. LẤY CHI TIẾT ĐƠN GỌI MÓN
// Bao gồm thông tin đơn, hóa đơn, món gọi thêm
// và món khách đã đặt trước.
// =====================================================

async function getById(id) {

  // ---------------------------------------------------
  // 4.1. Lấy thông tin đơn hàng
  // ---------------------------------------------------

  const [orders] = await db.query(
    `SELECT
       d.*,

       b.ma_ban,
       kv.ten AS ten_khu_vuc,

       -- Ưu tiên mã khách hàng trên hóa đơn mới nhất.
       COALESCE(
         (
           SELECT hd2.khach_hang_id
           FROM hoa_don hd2
           WHERE hd2.don_goi_mon_id = d.id
           ORDER BY hd2.id DESC
           LIMIT 1
         ),
         db.khach_hang_id
       ) AS khach_hang_id,

       -- Lấy tên khách hàng theo thứ tự ưu tiên.
       COALESCE(
         (
           SELECT kh2.ho_ten
           FROM hoa_don hd2
           LEFT JOIN khach_hang kh2
             ON kh2.id = hd2.khach_hang_id
           WHERE hd2.don_goi_mon_id = d.id
           ORDER BY hd2.id DESC
           LIMIT 1
         ),
         kh.ho_ten,
         db.ten_khach,
         'Khách tại bàn'
       ) AS ten_khach,

       -- Lấy số điện thoại khách hàng.
       COALESCE(
         (
           SELECT kh2.so_dien_thoai
           FROM hoa_don hd2
           LEFT JOIN khach_hang kh2
             ON kh2.id = hd2.khach_hang_id
           WHERE hd2.don_goi_mon_id = d.id
           ORDER BY hd2.id DESC
           LIMIT 1
         ),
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

  // Không tìm thấy đơn hàng.
  if (!orders.length) {
    return null;
  }

  const order = orders[0];


  // ---------------------------------------------------
  // 4.2. Lấy thông tin hóa đơn và thanh toán
  // ---------------------------------------------------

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

      -- Tổng số tiền đã thanh toán cho hóa đơn.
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


  // ---------------------------------------------------
  // 4.3. Lấy danh sách món gọi thêm tại bàn
  // ---------------------------------------------------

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


  // ---------------------------------------------------
  // 4.4. Lấy danh sách món khách đã đặt trước
  // Chỉ lấy món chưa hủy, chưa chuyển vào đơn gọi món.
  // ---------------------------------------------------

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


  // ---------------------------------------------------
  // 4.5. Tính tiền món gọi thêm và món đặt trước
  // ---------------------------------------------------

  const monGoiThem = details.filter(laMonChuaHuy);

  const monDatTruoc = preorderItems;

  const tamTinhGoiThem = tinhThanhTien(monGoiThem);

  const tamTinhDatTruoc = tinhThanhTien(monDatTruoc);

  const tongTienMon = tamTinhGoiThem + tamTinhDatTruoc;


  // ---------------------------------------------------
  // 4.6. Tính số tiền còn phải thanh toán
  // ---------------------------------------------------

  const tongHoaDon = Number(hoaDon?.tong_tien || 0);

  const daThanhToan = Number(hoaDon?.da_thanh_toan || 0);

  const conPhaiTra = Math.max(
    0,
    tongHoaDon - daThanhToan
  );


  // ---------------------------------------------------
  // 4.7. Trả về thông tin đơn hàng
  // ---------------------------------------------------

  return {
    ...order,

    // Danh sách món gọi thêm và món đặt trước.
    chi_tiet: details,
    mon_dat_truoc: monDatTruoc,

    // Thông tin tiền món.
    tam_tinh_goi_them: tamTinhGoiThem,
    tam_tinh_dat_truoc: tamTinhDatTruoc,
    tam_tinh: tongTienMon,

    // Thông tin hóa đơn và thanh toán.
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
// 5. TẠO ĐƠN GỌI MÓN
// Tạo đơn mới cho bàn và có thể liên kết với phiếu đặt bàn.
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

  // Kiểm tra thông tin bắt buộc.
  if (!ban_id || !nhan_vien_id) {
    throw new Error(
      "Vui lòng chọn bàn và cung cấp mã nhân viên."
    );
  }

  const banId = Number(ban_id);
  const nhanVienId = Number(nhan_vien_id);
  const soKhach = Number(so_khach);

  // Kiểm tra mã bàn và mã nhân viên.
  if (
    !Number.isInteger(banId) ||
    banId < 1 ||
    !Number.isInteger(nhanVienId) ||
    nhanVienId < 1
  ) {
    throw new Error("Thông tin bàn hoặc nhân viên không hợp lệ.");
  }

  // Kiểm tra số lượng khách.
  if (!Number.isInteger(soKhach) || soKhach < 1) {
    throw new Error("Số khách không hợp lệ.");
  }

  // Chuẩn hóa mã phiếu đặt bàn.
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


    // ---------------------------------------------------
    // 5.1. Kiểm tra và khóa bàn
    // ---------------------------------------------------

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


    // ---------------------------------------------------
    // 5.2. Kiểm tra bàn đã có đơn đang mở hay chưa
    // ---------------------------------------------------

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


    // ---------------------------------------------------
    // 5.3. Kiểm tra phiếu đặt bàn nếu có
    // ---------------------------------------------------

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

      // Không cho phép một phiếu đặt bàn có nhiều đơn đang mở.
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


    // ---------------------------------------------------
    // 5.4. Tạo đơn gọi món mới
    // ---------------------------------------------------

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


    // ---------------------------------------------------
    // 5.5. Cập nhật trạng thái bàn
    // ---------------------------------------------------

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
// 6. CHUYỂN BÀN
// Chuyển đơn đang mở từ bàn hiện tại sang bàn khác.
// =====================================================

async function transferTable(id, ban_id_moi) {
  const orderId = Number(id);
  const newTableId = Number(ban_id_moi);

  // Kiểm tra mã đơn và mã bàn đích.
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


    // ---------------------------------------------------
    // 6.1. Kiểm tra đơn hàng
    // ---------------------------------------------------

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


    // ---------------------------------------------------
    // 6.2. Khóa bàn cũ và bàn mới theo thứ tự ID
    // ---------------------------------------------------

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


    // ---------------------------------------------------
    // 6.3. Kiểm tra bàn đích có đơn đang mở hay không
    // ---------------------------------------------------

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


    // ---------------------------------------------------
    // 6.4. Cập nhật bàn và đơn gọi món
    // ---------------------------------------------------

    // Giải phóng bàn cũ.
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

    // Cập nhật trạng thái bàn mới.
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
// 7. GỘP HAI ĐƠN GỌI MÓN
// Chuyển món từ đơn nguồn sang đơn đích.
// Chỉ hỗ trợ hai đơn không liên kết phiếu đặt bàn.
// =====================================================


async function mergeOrders(idNguon, idDich) {
  const sourceId = Number(idNguon);
  const targetId = Number(idDich);

  // 1. Kiểm tra mã đơn hợp lệ.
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

    // ---------------------------------------------------
    // 2. Lấy và khóa hai đơn gọi món
    // ---------------------------------------------------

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

    const sourceBookingId = source.dat_ban_id
      ? Number(source.dat_ban_id)
      : null;

    const targetBookingId = target.dat_ban_id
      ? Number(target.dat_ban_id)
      : null;

    // Không gộp hai đơn thuộc hai lượt đặt bàn khác nhau.
    if (
      sourceBookingId &&
      targetBookingId &&
      sourceBookingId !== targetBookingId
    ) {
      throw new Error(
        "Không thể gộp hai đơn thuộc hai lượt đặt bàn khác nhau."
      );
    }

    // Đơn đích giữ liên kết đặt bàn nếu có.
    const bookingId = targetBookingId || sourceBookingId;

    // ---------------------------------------------------
    // 3. Khóa hai bàn liên quan
    // ---------------------------------------------------

    const sourceTableId = Number(source.ban_id);
    const targetTableId = Number(target.ban_id);

    const tableIds = [
      ...new Set([sourceTableId, targetTableId]),
    ].sort((a, b) => a - b);

    const [tables] = await connection.query(
      `SELECT id
       FROM ban_an
       WHERE id IN (${tableIds.map(() => "?").join(", ")})
       ORDER BY id
       FOR UPDATE`,
      tableIds
    );

    if (tables.length !== tableIds.length) {
      throw new Error("Không tìm thấy đủ các bàn liên quan.");
    }

    // ---------------------------------------------------
    // 4. Cập nhật liên kết đặt bàn sang bàn đích
    // ---------------------------------------------------

    if (bookingId) {
      const [bookings] = await connection.query(
        `SELECT id
         FROM dat_ban
         WHERE id = ?
         FOR UPDATE`,
        [bookingId]
      );

      if (!bookings.length) {
        throw new Error("Không tìm thấy thông tin đặt bàn.");
      }

      // Bàn của lượt đặt bàn chuyển sang bàn đích.
      await connection.query(
        `UPDATE dat_ban
         SET ban_id = ?
         WHERE id = ?`,
        [targetTableId, bookingId]
      );

      // Đơn đích giữ liên kết đặt bàn.
      await connection.query(
        `UPDATE don_goi_mon
         SET dat_ban_id = ?
         WHERE id = ?`,
        [bookingId, targetId]
      );
    }

    // ---------------------------------------------------
    // 5. Chuyển món từ đơn nguồn sang đơn đích
    // ---------------------------------------------------

    // Giữ nguyên chi_tiet_dat_ban_id,
    // trạng thái món và thông tin chế biến.
    await connection.query(
      `UPDATE chi_tiet_goi_mon
       SET don_goi_mon_id = ?
       WHERE don_goi_mon_id = ?`,
      [targetId, sourceId]
    );

    // ---------------------------------------------------
    // 6. Xử lý hóa đơn sau khi chuyển món
    // ---------------------------------------------------

    await hoaDonModel.xuLyHoaDonKhiGopDon(
      connection,
      sourceId,
      targetId,
      bookingId
    );

    // ---------------------------------------------------
    // 7. Đóng đơn nguồn sau khi gộp
    // ---------------------------------------------------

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

    // ---------------------------------------------------
    // 8. Cập nhật trạng thái bàn nguồn
    // ---------------------------------------------------

    if (sourceTableId !== targetTableId) {
      // Kiểm tra bàn nguồn còn đơn nào đang mở không.
      const [otherOrders] = await connection.query(
        `SELECT id
         FROM don_goi_mon
         WHERE ban_id = ?
           AND id <> ?
           AND trang_thai = 'dang_mo'
         LIMIT 1
         FOR UPDATE`,
        [sourceTableId, sourceId]
      );

      // Chỉ giải phóng bàn nếu không còn đơn đang mở.
      if (!otherOrders.length) {
        await connection.query(
          `UPDATE ban_an
           SET trang_thai = 'trong'
           WHERE id = ?`,
          [sourceTableId]
        );
      }
    }

    // ---------------------------------------------------
    // 9. Cập nhật trạng thái bàn đích
    // ---------------------------------------------------

    await connection.query(
      `UPDATE ban_an
       SET trang_thai = 'dang_phuc_vu'
       WHERE id = ?`,
      [targetTableId]
    );

    // ---------------------------------------------------
    // 10. Hoàn tất giao dịch
    // ---------------------------------------------------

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
// 8. XÓA NHIỀU ĐƠN GỌI MÓN
// Chỉ xóa đơn đã hủy hoặc đã thanh toán và không còn
// dữ liệu tham chiếu trực tiếp đến đơn.
// Không xóa dây chuyền hóa đơn, thanh toán hoặc kho.
// =====================================================

async function deleteMany(ids = []) {

  // ---------------------------------------------------
  // 8.1. Kiểm tra danh sách ID
  // ---------------------------------------------------

  if (!Array.isArray(ids) || ids.length === 0) {
    throw new Error("Vui lòng chọn ít nhất một đơn hàng.");
  }

  // Loại bỏ ID trùng lặp.
  const danhSachId = [...new Set(ids.map(Number))];

  if (
    danhSachId.length > 100 ||
    danhSachId.some(
      (id) => !Number.isSafeInteger(id) || id <= 0
    )
  ) {
    throw new Error("Danh sách ID đơn hàng không hợp lệ.");
  }

  const connection = await db.getConnection();

  const ketQua = [];
  let daXoa = 0;

  try {

    // ---------------------------------------------------
    // 8.2. Xác định database hiện tại
    // ---------------------------------------------------

    const [dbNameRows] = await connection.query(
      "SELECT DATABASE() AS db_name"
    );

    const dbName = dbNameRows[0]?.db_name;

    if (!dbName) {
      throw new Error("Không xác định được database.");
    }


    // ---------------------------------------------------
    // 8.3. Lấy danh sách khóa ngoại tham chiếu đến đơn
    // ---------------------------------------------------

    const [foreignKeys] = await connection.query(
      `SELECT
         TABLE_NAME,
         COLUMN_NAME,
         CONSTRAINT_NAME
       FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
       WHERE REFERENCED_TABLE_SCHEMA = ?
         AND REFERENCED_TABLE_NAME = 'don_goi_mon'
         AND REFERENCED_COLUMN_NAME = 'id'`,
      [dbName]
    );


    // ---------------------------------------------------
    // 8.4. Xử lý xóa từng đơn hàng
    // ---------------------------------------------------

    for (const id of danhSachId) {
      try {
        await connection.beginTransaction();


        // -----------------------------------------------
        // 8.4.1. Kiểm tra đơn hàng
        // -----------------------------------------------

        const [orders] = await connection.query(
          `SELECT id, ma_don, ban_id, dat_ban_id, trang_thai
           FROM don_goi_mon
           WHERE id = ?
           LIMIT 1
           FOR UPDATE`,
          [id]
        );

        if (!orders.length) {
          throw new Error("Đơn hàng không tồn tại.");
        }

        const order = orders[0];


        // -----------------------------------------------
        // 8.4.2. Kiểm tra trạng thái được phép xóa
        // -----------------------------------------------

        const trangThaiDuocXoa = [
          "da_huy",
          "da_thanh_toan",
        ];

        if (!trangThaiDuocXoa.includes(order.trang_thai)) {
          throw new Error(
            "Chỉ được xóa đơn đã hủy hoặc đã thanh toán."
          );
        }


        // -----------------------------------------------
        // 8.4.3. Kiểm tra dữ liệu liên quan đến đặt bàn
        // Không xóa phiếu xuất kho hoặc dữ liệu đặt bàn.
        // -----------------------------------------------

        if (order.dat_ban_id) {
          const [phieuXuat] = await connection.query(
            `SELECT px.id
             FROM phieu_xuat_kho px
             INNER JOIN chi_tiet_dat_ban ctdb
               ON ctdb.id = px.chi_tiet_dat_ban_id
             WHERE ctdb.dat_ban_id = ?
             LIMIT 1`,
            [order.dat_ban_id]
          );

          // Không chặn xóa đơn chỉ vì có phiếu xuất kho.
          // Phiếu xuất kho không được xóa theo.
        }


        // -----------------------------------------------
        // 8.4.4. Kiểm tra các bảng tham chiếu trực tiếp
        // -----------------------------------------------

        for (const fk of foreignKeys) {
          const tableName = String(fk.TABLE_NAME);
          const columnName = String(fk.COLUMN_NAME);

          // Kiểm tra tên bảng và tên cột hợp lệ.
          if (
            !/^[a-zA-Z0-9_]+$/.test(tableName) ||
            !/^[a-zA-Z0-9_]+$/.test(columnName)
          ) {
            throw new Error("Tên bảng hoặc cột khóa ngoại không hợp lệ.");
          }

          const [references] = await connection.query(
            `SELECT 1
             FROM \`${tableName}\`
             WHERE \`${columnName}\` = ?
             LIMIT 1`,
            [id]
          );

          if (references.length) {
            throw new Error(
              `Đơn hàng còn được tham chiếu tại bảng ${tableName}. ` +
              "Cần bảo toàn liên kết lịch sử trước khi xóa."
            );
          }
        }


        // -----------------------------------------------
        // 8.4.5. Xóa bản ghi đơn gọi món
        // Không xóa chi tiết món, hóa đơn hoặc thanh toán.
        // -----------------------------------------------

        const [deleteResult] = await connection.query(
          `DELETE FROM don_goi_mon
           WHERE id = ?`,
          [id]
        );

        if (deleteResult.affectedRows !== 1) {
          throw new Error("Không thể xóa đơn hàng.");
        }

        await connection.commit();

        daXoa++;

        ketQua.push({
          id,
          ma_don: order.ma_don,
          success: true,
          message: "Xóa thành công.",
        });

      } catch (error) {
        await connection.rollback();

        ketQua.push({
          id,
          success: false,
          message:
            error.errno === 1451
              ? "Đơn hàng còn dữ liệu khóa ngoại, không thể xóa."
              : error.message || "Không thể xóa đơn hàng.",
        });
      }
    }


    // ---------------------------------------------------
    // 8.5. Trả về kết quả xóa nhiều đơn
    // ---------------------------------------------------

    return {
      tongSo: danhSachId.length,
      daXoa,
      thatBai: danhSachId.length - daXoa,
      ketQua,
    };

  } finally {
    connection.release();
  }
}


// =====================================================
// 9. EXPORT CÁC HÀM MODEL
// =====================================================

module.exports = {
  getAll,
  getById,
  create,
  transferTable,
  mergeOrders,
  deleteMany,
};