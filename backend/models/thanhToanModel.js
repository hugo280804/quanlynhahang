
const db = require("../config/database");

const BOOKING_ACTIVE = ["cho_xac_nhan", "da_xac_nhan"];

const round2 = (value) =>
  Math.round(Number(value) * 100) / 100;

// =====================================================
// THANH TOÁN HÓA ĐƠN TẠI QUẦY
// =====================================================

async function pay(invoiceId, data = {}) {
  const {
    so_tien,
    phuong_thuc,
    nguoi_thu_id,
    ma_giao_dich = null,
    dat_ban_id = null,
    ten_khach = null,
    so_dien_thoai = null,
  } = data;

  const methods = [
    "tien_mat",
    "the",
    "chuyen_khoan",
    "vi_dien_tu",
  ];

  const amount = Number(so_tien);

  const bookingId =
    dat_ban_id === null ||
    dat_ban_id === undefined ||
    dat_ban_id === ""
      ? null
      : Number(dat_ban_id);

  if (!Number.isInteger(Number(invoiceId)) || Number(invoiceId) <= 0) {
    throw new Error("Mã hóa đơn không hợp lệ.");
  }

  if (!methods.includes(phuong_thuc)) {
    throw new Error("Phương thức thanh toán không hợp lệ.");
  }

  if (!Number.isFinite(amount) || amount < 0) {
    throw new Error("Số tiền thanh toán không hợp lệ.");
  }

  if (
    bookingId !== null &&
    (!Number.isInteger(bookingId) || bookingId <= 0)
  ) {
    throw new Error("Mã đơn đặt bàn không hợp lệ.");
  }

  if (bookingId === null && amount <= 0) {
    throw new Error("Số tiền thanh toán không hợp lệ.");
  }

  if (!nguoi_thu_id) {
    throw new Error("Thiếu mã nhân viên thu ngân.");
  }

  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    // =====================================================
    // KHÓA VÀ LẤY HÓA ĐƠN
    // Không truy vấn ten_khach, so_dien_thoai
    // vì hai cột này không tồn tại trong hoa_don.
    // =====================================================

    const [invoices] = await connection.query(
      `SELECT
          id,
          ma_hoa_don,
          don_goi_mon_id,
          tong_tien,
          trang_thai,
          dat_ban_id,
          khach_hang_id,
          tien_coc_da_tru
       FROM hoa_don
       WHERE id = ?
       FOR UPDATE`,
      [invoiceId]
    );

    if (!invoices.length) {
      throw new Error("Không tìm thấy hóa đơn.");
    }

    const invoice = invoices[0];

    if (invoice.trang_thai !== "chua_thanh_toan") {
      throw new Error("Hóa đơn đã thanh toán hoặc đã bị hủy.");
    }

    // =====================================================
    // KIỂM TRA CHI TIẾT HÓA ĐƠN
    // =====================================================

    const [details] = await connection.query(
      `SELECT id
       FROM hoa_don_chi_tiet
       WHERE hoa_don_id = ?
       LIMIT 1`,
      [invoiceId]
    );

    if (!details.length) {
      throw new Error("Hóa đơn chưa có chi tiết món.");
    }

    const total = Number(invoice.tong_tien || 0);

    if (total <= 0) {
      throw new Error("Tổng tiền hóa đơn không hợp lệ.");
    }

    // =====================================================
    // TỔNG TIỀN ĐÃ THANH TOÁN
    // =====================================================

    const [payments] = await connection.query(
      `SELECT COALESCE(SUM(so_tien), 0) AS da_thu
       FROM thanh_toan
       WHERE hoa_don_id = ?`,
      [invoiceId]
    );

    const alreadyPaid = Number(payments[0]?.da_thu || 0);

    const remaining = round2(
      Math.max(0, total - alreadyPaid)
    );

    // =====================================================
    // LẤY BÀN VÀ ĐƠN GỌI MÓN
    // =====================================================

    const [orders] = await connection.query(
      `SELECT ban_id, dat_ban_id
       FROM don_goi_mon
       WHERE id = ?
       LIMIT 1
       FOR UPDATE`,
      [invoice.don_goi_mon_id]
    );

    if (!orders.length) {
      throw new Error("Không tìm thấy đơn gọi món của hóa đơn.");
    }

    const tableId = orders[0].ban_id;

    const linkedBookingId = orders[0].dat_ban_id
      ? Number(orders[0].dat_ban_id)
      : null;

    const linked = linkedBookingId !== null;

    if (
      linked &&
      bookingId !== null &&
      bookingId !== linkedBookingId
    ) {
      throw new Error(
        "Đơn đặt bàn không khớp với đơn gọi món của hóa đơn này."
      );
    }

    const idToLoad = linked ? linkedBookingId : bookingId;

    let booking = null;
    let depositUsed = 0;

    // =====================================================
    // LẤY ĐƠN ĐẶT BÀN
    // =====================================================

    if (idToLoad !== null) {
      const [bookings] = await connection.query(
        `SELECT
            id,
            ma_dat_ban,
            ban_id,
            khach_hang_id,
            trang_thai,
            trang_thai_coc,
            tien_coc,
            ten_khach,
            so_dien_thoai
         FROM dat_ban
         WHERE id = ?
         LIMIT 1
         FOR UPDATE`,
        [idToLoad]
      );

      booking = bookings[0] || null;

      if (!booking && bookingId !== null) {
        throw new Error(
          "Không tìm thấy đơn đặt bàn để thanh toán."
        );
      }
    }

    // =====================================================
    // KIỂM TRA VÀ TRỪ TIỀN CỌC
    // =====================================================

    if (booking) {
      const allowedStatuses = linked
        ? [...BOOKING_ACTIVE, "hoan_thanh"]
        : BOOKING_ACTIVE;

      const depositPaid =
        booking.trang_thai_coc === "da_thanh_toan" &&
        Number(booking.tien_coc || 0) > 0;

      const [usedElsewhere] = await connection.query(
        `SELECT id
         FROM hoa_don
         WHERE dat_ban_id = ?
           AND id <> ?
         LIMIT 1`,
        [booking.id, invoiceId]
      );

      if (bookingId !== null) {
        if (!allowedStatuses.includes(booking.trang_thai)) {
          throw new Error(
            "Đơn đặt bàn đã hoàn thành hoặc đã hủy, không thể thanh toán."
          );
        }

        if (
          !linked &&
          (!tableId || Number(booking.ban_id) !== Number(tableId))
        ) {
          throw new Error(
            "Đơn đặt bàn không thuộc bàn của hóa đơn này."
          );
        }

        // Chỉ kiểm tra và trừ cọc khi tiền cọc > 0
        if (Number(booking.tien_coc || 0) > 0) {
          if (booking.trang_thai_coc !== "da_thanh_toan") {
            throw new Error(
              "Đơn đặt bàn chưa thanh toán tiền cọc."
            );
          }

          if (usedElsewhere.length) {
            throw new Error(
              "Tiền cọc của đơn đặt bàn này đã được trừ vào hóa đơn khác."
            );
          }

          depositUsed = round2(
            Math.min(
              Number(booking.tien_coc || 0),
              remaining
            )
          );
        }
      } else if (
        linked &&
        depositPaid &&
        allowedStatuses.includes(booking.trang_thai) &&
        !usedElsewhere.length
      ) {
        throw new Error(
          `Hóa đơn thuộc đơn đặt bàn ${booking.ma_dat_ban} đã đặt cọc. ` +
            "Vui lòng tải lại trang rồi thanh toán lại để trừ tiền cọc."
        );
      }
    }

    // =====================================================
    // LẤY THÔNG TIN KHÁCH HÀNG
    // Nguồn:
    // 1. Thông tin gửi từ frontend
    // 2. Bảng dat_ban
    // 3. Bảng khach_hang
    // =====================================================

    let khachHangId =
      booking?.khach_hang_id ||
      invoice.khach_hang_id ||
      null;

    let khachHang = null;

    // Lấy thông tin khách hàng theo ID
    if (khachHangId) {
      const [customerRows] = await connection.query(
        `SELECT
            id,
            ho_ten,
            so_dien_thoai
         FROM khach_hang
         WHERE id = ?
         LIMIT 1
         FOR UPDATE`,
        [khachHangId]
      );

      khachHang = customerRows[0] || null;
    }

    const tenKhach =
      String(ten_khach || "").trim() ||
      String(booking?.ten_khach || "").trim() ||
      String(khachHang?.ho_ten || "").trim() ||
      null;

    const soDienThoai =
      String(so_dien_thoai || "").trim() ||
      String(booking?.so_dien_thoai || "").trim() ||
      String(khachHang?.so_dien_thoai || "").trim() ||
      null;

    // =====================================================
    // TÌM HOẶC TẠO KHÁCH HÀNG
    // =====================================================

    if (soDienThoai) {
      const [khachHangRows] = await connection.query(
        `SELECT id
         FROM khach_hang
         WHERE so_dien_thoai = ?
         LIMIT 1
         FOR UPDATE`,
        [soDienThoai]
      );

      if (khachHangRows.length > 0) {
        khachHangId = khachHangRows[0].id;

        if (tenKhach) {
          await connection.query(
            `UPDATE khach_hang
             SET ho_ten = ?
             WHERE id = ?`,
            [tenKhach, khachHangId]
          );
        }
      } else if (khachHangId) {
        await connection.query(
          `UPDATE khach_hang
           SET ho_ten = COALESCE(NULLIF(?, ''), ho_ten),
               so_dien_thoai = ?
           WHERE id = ?`,
          [tenKhach || "", soDienThoai, khachHangId]
        );
      } else {
        if (!tenKhach) {
          throw new Error(
            "Vui lòng nhập tên khách hàng để tạo hồ sơ khách hàng."
          );
        }

        const [result] = await connection.query(
          `INSERT INTO khach_hang (
              ho_ten,
              so_dien_thoai
           )
           VALUES (?, ?)`,
          [tenKhach, soDienThoai]
        );

        khachHangId = result.insertId;
      }
    } else if (khachHangId && tenKhach) {
      await connection.query(
        `UPDATE khach_hang
         SET ho_ten = ?
         WHERE id = ?`,
        [tenKhach, khachHangId]
      );
    }

    // =====================================================
    // TÍNH SỐ TIỀN CÒN PHẢI THU
    // =====================================================

    const remainingAtCounter = round2(
      Math.max(0, remaining - depositUsed)
    );

    if (amount < remainingAtCounter) {
      throw new Error(
        "Số tiền khách đưa chưa đủ thanh toán hóa đơn."
      );
    }

    const collected = round2(
      Math.min(amount, remainingAtCounter)
    );

    // =====================================================
    // GHI NHẬN TIỀN CỌC
    // =====================================================

    if (depositUsed > 0) {
      await connection.query(
        `INSERT INTO thanh_toan
          (
            hoa_don_id,
            phuong_thuc,
            so_tien,
            ma_giao_dich,
            nguoi_thu_id,
            ngay_thanh_toan
          )
         VALUES (?, 'chuyen_khoan', ?, ?, ?, NOW())`,
        [
          invoiceId,
          depositUsed,
          `COC-${booking.ma_dat_ban}`,
          nguoi_thu_id,
        ]
      );
    }

    // =====================================================
    // GHI NHẬN TIỀN THU TẠI QUẦY
    // =====================================================

    if (collected > 0 || depositUsed === 0) {
      await connection.query(
        `INSERT INTO thanh_toan
          (
            hoa_don_id,
            phuong_thuc,
            so_tien,
            ma_giao_dich,
            nguoi_thu_id,
            ngay_thanh_toan
          )
         VALUES (?, ?, ?, ?, ?, NOW())`,
        [
          invoiceId,
          phuong_thuc,
          collected,
          ma_giao_dich,
          nguoi_thu_id,
        ]
      );
    }

    // =====================================================
    // CẬP NHẬT HÓA ĐƠN
    // Không cập nhật ten_khach, so_dien_thoai
    // vì hai cột này không tồn tại trong hoa_don.
    // =====================================================

    await connection.query(
      `UPDATE hoa_don
       SET trang_thai = 'da_thanh_toan',
           dat_ban_id = COALESCE(?, dat_ban_id),
           khach_hang_id = ?,
           tien_coc_da_tru =
             COALESCE(tien_coc_da_tru, 0) + ?
       WHERE id = ?`,
      [
        booking?.id || null,
        khachHangId,
        depositUsed,
        invoiceId,
      ]
    );

    // =====================================================
    // ĐÓNG ĐƠN ĐẶT BÀN
    // =====================================================

    if (booking && BOOKING_ACTIVE.includes(booking.trang_thai)) {
      await connection.query(
        `UPDATE dat_ban
         SET trang_thai = 'hoan_thanh'
         WHERE id = ?
           AND trang_thai IN ('cho_xac_nhan', 'da_xac_nhan')`,
        [booking.id]
      );
    }

    // =====================================================
    // ĐÓNG ĐƠN GỌI MÓN
    // =====================================================

    await connection.query(
      `UPDATE don_goi_mon
       SET trang_thai = 'da_thanh_toan',
           gio_dong = NOW()
       WHERE id = ?`,
      [invoice.don_goi_mon_id]
    );

    // =====================================================
    // GIẢI PHÓNG BÀN
    // =====================================================

    if (tableId) {
      const [openOrders] = await connection.query(
        `SELECT id
         FROM don_goi_mon
         WHERE ban_id = ?
           AND id <> ?
           AND trang_thai = 'dang_mo'
         LIMIT 1`,
        [tableId, invoice.don_goi_mon_id]
      );

      if (!openOrders.length) {
        await connection.query(
          `UPDATE ban_an
           SET trang_thai = 'trong'
           WHERE id = ?`,
          [tableId]
        );
      }
    }

    // =====================================================
    // HOÀN TẤT GIAO DỊCH
    // =====================================================

    await connection.commit();

    return {
      message: "Thanh toán thành công.",
      hoa_don_id: Number(invoiceId),
      ma_hoa_don: invoice.ma_hoa_don,
      tong_tien: total,
      tien_coc_da_tru: depositUsed,
      tien_thu: amount,
      tien_thua: Math.max(
        0,
        round2(amount - remainingAtCounter)
      ),
      phuong_thuc,
      khach_hang_id: khachHangId,
      ten_khach: tenKhach,
      so_dien_thoai: soDienThoai,
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

// =====================================================
// THANH TOÁN HÓA ĐƠN TỰ ĐỘNG QUA SEPAY
// =====================================================

async function ghiNhanThanhToanSepay(giaoDich = {}) {
  const sepayId = Number(giaoDich.id);
  const soTien = Number(giaoDich.transferAmount);

  const noiDung = String(
    giaoDich.content || giaoDich.code || ""
  ).toUpperCase();

  const khopMa = noiDung.match(/HD\d+/);
  const maHoaDon = khopMa ? khopMa[0] : null;

  if (!Number.isSafeInteger(sepayId) || sepayId <= 0) {
    throw new Error("Mã giao dịch SePay không hợp lệ.");
  }

  if (!Number.isFinite(soTien) || soTien <= 0) {
    throw new Error("Số tiền chuyển khoản không hợp lệ.");
  }

  if (!maHoaDon) {
    throw new Error(
      "Không tìm thấy mã hóa đơn HD trong nội dung chuyển khoản."
    );
  }

  const nguoiThuId = Number(
    process.env.SEPAY_NGUOI_THU_ID || 1
  );

  if (!Number.isInteger(nguoiThuId) || nguoiThuId <= 0) {
    throw new Error(
      "Mã nhân viên ghi nhận giao dịch SePay không hợp lệ."
    );
  }

  const maGiaoDich = `SEPAY-${sepayId}`;
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    // =====================================================
    // KIỂM TRA GIAO DỊCH ĐÃ GHI NHẬN
    // =====================================================

    const [giaoDichCu] = await connection.query(
      `SELECT id, hoa_don_id
       FROM thanh_toan
       WHERE ma_giao_dich = ?
       LIMIT 1
       FOR UPDATE`,
      [maGiaoDich]
    );

    // =====================================================
    // KHÓA VÀ TÌM HÓA ĐƠN
    // =====================================================

    const [invoices] = await connection.query(
      `SELECT
          id,
          ma_hoa_don,
          don_goi_mon_id,
          tong_tien,
          trang_thai,
          dat_ban_id,
          khach_hang_id,
          tien_coc_da_tru
       FROM hoa_don
       WHERE ma_hoa_don = ?
       LIMIT 1
       FOR UPDATE`,
      [maHoaDon]
    );

    if (!invoices.length) {
      throw new Error(`Không tìm thấy hóa đơn ${maHoaDon}.`);
    }

    const invoice = invoices[0];
    const invoiceId = Number(invoice.id);

    // =====================================================
    // CHỐNG GHI NHẬN TRÙNG GIAO DỊCH
    // =====================================================

    if (giaoDichCu.length) {
      if (
        Number(giaoDichCu[0].hoa_don_id) !== invoiceId
      ) {
        throw new Error(
          "Mã giao dịch SePay đã được sử dụng cho hóa đơn khác."
        );
      }

      await connection.commit();

      return {
        trung: true,
        maHoaDon,
        sepayId,
      };
    }

    if (invoice.trang_thai !== "chua_thanh_toan") {
      throw new Error(
        "Hóa đơn không còn ở trạng thái chờ thanh toán."
      );
    }

    const total = round2(invoice.tong_tien);

    if (total <= 0) {
      throw new Error("Tổng tiền hóa đơn không hợp lệ.");
    }

    // =====================================================
    // KIỂM TRA NHÂN VIÊN GHI NHẬN
    // =====================================================

    const [employees] = await connection.query(
      `SELECT id
       FROM nhan_vien
       WHERE id = ?
         AND trang_thai = 'hoat_dong'
       LIMIT 1`,
      [nguoiThuId]
    );

    if (!employees.length) {
      throw new Error(
        "Không tìm thấy nhân viên ghi nhận giao dịch đang hoạt động."
      );
    }

    // =====================================================
    // LẤY ĐƠN GỌI MÓN
    // =====================================================

    const [orders] = await connection.query(
      `SELECT id, ban_id, dat_ban_id
       FROM don_goi_mon
       WHERE id = ?
       LIMIT 1
       FOR UPDATE`,
      [invoice.don_goi_mon_id]
    );

    if (!orders.length) {
      throw new Error(
        "Không tìm thấy đơn gọi món của hóa đơn."
      );
    }

    const order = orders[0];
    const tableId = order.ban_id;

    const bookingId = order.dat_ban_id
      ? Number(order.dat_ban_id)
      : null;

    // =====================================================
    // TỔNG TIỀN ĐÃ THANH TOÁN
    // =====================================================

    const [payments] = await connection.query(
      `SELECT COALESCE(SUM(so_tien), 0) AS da_thu
       FROM thanh_toan
       WHERE hoa_don_id = ?`,
      [invoiceId]
    );

    const alreadyPaid = round2(
      payments[0]?.da_thu || 0
    );

    const remaining = round2(
      Math.max(0, total - alreadyPaid)
    );

    if (remaining <= 0) {
      throw new Error(
        "Hóa đơn đã được thanh toán đủ nhưng trạng thái chưa cập nhật. Cần đối soát."
      );
    }

    // =====================================================
    // LẤY VÀ KIỂM TRA ĐƠN ĐẶT BÀN
    // =====================================================

    let booking = null;
    let depositUsed = 0;

    if (bookingId !== null) {
      const [bookings] = await connection.query(
        `SELECT
            id,
            ma_dat_ban,
            ban_id,
            trang_thai,
            trang_thai_coc,
            tien_coc
         FROM dat_ban
         WHERE id = ?
         LIMIT 1
         FOR UPDATE`,
        [bookingId]
      );

      booking = bookings[0] || null;

      if (!booking) {
        throw new Error(
          "Không tìm thấy đơn đặt bàn liên kết với hóa đơn."
        );
      }

      if (
        ![
          "cho_xac_nhan",
          "da_xac_nhan",
          "hoan_thanh",
        ].includes(booking.trang_thai)
      ) {
        throw new Error(
          "Đơn đặt bàn đã bị hủy hoặc không còn hợp lệ."
        );
      }

      // =====================================================
      // KIỂM TRA TIỀN CỌC ĐÃ ĐƯỢC SỬ DỤNG CHƯA
      // =====================================================

      if (
        booking.trang_thai_coc === "da_thanh_toan" &&
        Number(booking.tien_coc || 0) > 0
      ) {
        const [usedElsewhere] = await connection.query(
          `SELECT id
           FROM hoa_don
           WHERE dat_ban_id = ?
             AND id <> ?
           LIMIT 1
           FOR UPDATE`,
          [booking.id, invoiceId]
        );

        if (usedElsewhere.length) {
          throw new Error(
            "Tiền cọc của đơn đặt bàn đã được sử dụng ở hóa đơn khác."
          );
        }

        const maCoc = `COC-${booking.ma_dat_ban}`;

        const [depositPayments] = await connection.query(
          `SELECT id
           FROM thanh_toan
           WHERE hoa_don_id = ?
             AND ma_giao_dich = ?
           LIMIT 1
           FOR UPDATE`,
          [invoiceId, maCoc]
        );

        if (!depositPayments.length) {
          depositUsed = round2(
            Math.min(
              Number(booking.tien_coc || 0),
              remaining
            )
          );
        }
      }
    }

    // =====================================================
    // KIỂM TRA SỐ TIỀN SEPAY
    // =====================================================

    const expectedTransfer = round2(
      Math.max(0, remaining - depositUsed)
    );

    if (round2(soTien) !== expectedTransfer) {
      throw new Error(
        `Số tiền SePay không khớp. Nhận ${soTien}, cần ${expectedTransfer}.`
      );
    }

    // =====================================================
    // GHI NHẬN TIỀN CỌC ĐÃ THANH TOÁN TRƯỚC ĐÓ
    // =====================================================

    if (depositUsed > 0 && booking) {
      await connection.query(
        `INSERT INTO thanh_toan
          (
            hoa_don_id,
            phuong_thuc,
            so_tien,
            ma_giao_dich,
            nguoi_thu_id,
            ngay_thanh_toan
          )
         VALUES (?, 'chuyen_khoan', ?, ?, ?, NOW())`,
        [
          invoiceId,
          depositUsed,
          `COC-${booking.ma_dat_ban}`,
          nguoiThuId,
        ]
      );
    }

    // =====================================================
    // GHI NHẬN CHUYỂN KHOẢN SEPAY
    // =====================================================

    await connection.query(
      `INSERT INTO thanh_toan
        (
          hoa_don_id,
          phuong_thuc,
          so_tien,
          ma_giao_dich,
          nguoi_thu_id,
          ngay_thanh_toan
        )
       VALUES (?, 'chuyen_khoan', ?, ?, ?, NOW())`,
      [
        invoiceId,
        soTien,
        maGiaoDich,
        nguoiThuId,
      ]
    );

    // =====================================================
    // CẬP NHẬT HÓA ĐƠN
    // =====================================================

    await connection.query(
      `UPDATE hoa_don
       SET trang_thai = 'da_thanh_toan',
           dat_ban_id = ?,
           tien_coc_da_tru = ?
       WHERE id = ?`,
      [
        booking ? booking.id : invoice.dat_ban_id,
        depositUsed > 0
          ? round2(
              Number(invoice.tien_coc_da_tru || 0) +
                depositUsed
            )
          : Number(invoice.tien_coc_da_tru || 0),
        invoiceId,
      ]
    );

    // =====================================================
    // ĐÓNG ĐƠN ĐẶT BÀN
    // =====================================================

    if (booking && BOOKING_ACTIVE.includes(booking.trang_thai)) {
      await connection.query(
        `UPDATE dat_ban
         SET trang_thai = 'hoan_thanh'
         WHERE id = ?
           AND trang_thai IN ('cho_xac_nhan', 'da_xac_nhan')`,
        [booking.id]
      );
    }

    // =====================================================
    // ĐÓNG ĐƠN GỌI MÓN
    // =====================================================

    await connection.query(
      `UPDATE don_goi_mon
       SET trang_thai = 'da_thanh_toan',
           gio_dong = NOW()
       WHERE id = ?`,
      [invoice.don_goi_mon_id]
    );

    // =====================================================
    // GIẢI PHÓNG BÀN NẾU KHÔNG CÒN ĐƠN MỞ
    // =====================================================

    if (tableId) {
      const [openOrders] = await connection.query(
        `SELECT id
         FROM don_goi_mon
         WHERE ban_id = ?
           AND id <> ?
           AND trang_thai = 'dang_mo'
         LIMIT 1`,
        [tableId, invoice.don_goi_mon_id]
      );

      if (!openOrders.length) {
        await connection.query(
          `UPDATE ban_an
           SET trang_thai = 'trong'
           WHERE id = ?`,
          [tableId]
        );
      }
    }

    // =====================================================
    // HOÀN TẤT GIAO DỊCH
    // =====================================================

    await connection.commit();

    return {
      trung: false,
      ketQua: "khop_hoa_don",
      sepayId,
      hoaDonId: invoiceId,
      maHoaDon,
      bookingId,
      soTien,
      tienCocDaTru: depositUsed,
      tongTien: total,
    };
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
  pay,
  ghiNhanThanhToanSepay,
};
