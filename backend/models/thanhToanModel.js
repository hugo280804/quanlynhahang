const db = require("../config/database");

// ==========================================
// 1. CẤU HÌNH VÀ HÀM HỖ TRỢ
// ==========================================

// Các trạng thái đặt bàn được xem là còn hiệu lực.
const BOOKING_ACTIVE = ["cho_xac_nhan", "da_xac_nhan"];

// Làm tròn số tiền đến 2 chữ số thập phân.
const round2 = (value) =>
  Math.round(Number(value) * 100) / 100;

// ==========================================
// 2. THANH TOÁN HÓA ĐƠN TẠI QUẦY
// ==========================================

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

  // 2.1. Khai báo phương thức thanh toán hợp lệ.
  const methods = [
    "tien_mat",
    "the",
    "chuyen_khoan",
    "vi_dien_tu",
  ];

  const amount = Number(so_tien);

  // Chuẩn hóa mã đặt bàn được truyền vào.
  const bookingId =
    dat_ban_id === null ||
    dat_ban_id === undefined ||
    dat_ban_id === ""
      ? null
      : Number(dat_ban_id);

  // 2.2. Kiểm tra dữ liệu thanh toán đầu vào.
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

    // ------------------------------------------
    // 2.3. KHÓA VÀ LẤY HÓA ĐƠN
    // ------------------------------------------

    const [invoices] = await connection.query(
      `SELECT
          id,
          ma_hoa_don,
          don_goi_mon_id,
          tong_tien,
          trang_thai,
          dat_ban_id,
          khach_hang_id,
          tien_coc_da_tru,
          khuyen_mai_id,
          khuyen_mai_da_tinh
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

    // ------------------------------------------
    // 2.4. KIỂM TRA CHI TIẾT HÓA ĐƠN
    // ------------------------------------------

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

    // ------------------------------------------
    // 2.5. TÍNH TỔNG TIỀN ĐÃ THANH TOÁN
    // ------------------------------------------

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

    // ------------------------------------------
    // 2.6. LẤY BÀN VÀ ĐƠN GỌI MÓN
    // ------------------------------------------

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

    // ------------------------------------------
    // 2.7. LẤY ĐƠN ĐẶT BÀN
    // ------------------------------------------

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

    // ------------------------------------------
    // 2.8. KIỂM TRA VÀ TRỪ TIỀN CỌC
    // ------------------------------------------

    if (booking) {
      const allowedStatuses = linked
        ? [...BOOKING_ACTIVE, "hoan_thanh"]
        : BOOKING_ACTIVE;

      if (!allowedStatuses.includes(booking.trang_thai)) {
        throw new Error(
          "Đơn đặt bàn đã hoàn thành hoặc đã hủy, không thể thanh toán."
        );
      }

      if (
        bookingId !== null &&
        !linked &&
        (!tableId || Number(booking.ban_id) !== Number(tableId))
      ) {
        throw new Error(
          "Đơn đặt bàn không thuộc bàn của hóa đơn này."
        );
      }

      const depositPaid =
        booking.trang_thai_coc === "da_thanh_toan" &&
        Number(booking.tien_coc || 0) > 0;

      if (depositPaid) {
            const [usedElsewhere] = await connection.query(
              `SELECT hd.id
              FROM hoa_don hd
              WHERE hd.dat_ban_id = ?
                AND hd.id <> ?
                AND hd.trang_thai = 'da_thanh_toan'
                AND (
                  COALESCE(hd.tien_coc_da_tru, 0) > 0
                  OR EXISTS (
                    SELECT 1
                    FROM thanh_toan tt
                    WHERE tt.hoa_don_id = hd.id
                      AND tt.ma_giao_dich = ?
                  )
                )
              LIMIT 1`,
              [
                booking.id,
                invoiceId,
                `COC-${booking.ma_dat_ban}`,
              ]
            );

            if (usedElsewhere.length) {
              throw new Error(
                "Tiền cọc của đơn đặt bàn này đã được trừ vào hóa đơn khác."
              );
            }
        // Kiểm tra tiền cọc đã được ghi nhận vào hóa đơn chưa.
        const [depositPayments] = await connection.query(
          `SELECT id
          FROM thanh_toan
          WHERE hoa_don_id = ?
            AND ma_giao_dich = ?
          LIMIT 1
          FOR UPDATE`,
          [invoiceId, `COC-${booking.ma_dat_ban}`]
        );

        const alreadyDeducted = Number(
          invoice.tien_coc_da_tru || 0
        );

        if (!depositPayments.length && alreadyDeducted <= 0) {
          depositUsed = round2(
            Math.min(
              Number(booking.tien_coc || 0),
              remaining
            )
          );
        }
      }
    }

    // ------------------------------------------
    // 2.9. LẤY THÔNG TIN KHÁCH HÀNG
    // ------------------------------------------

    let khachHangId =
      booking?.khach_hang_id ||
      invoice.khach_hang_id ||
      null;

    let khachHang = null;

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

    // ------------------------------------------
    // 2.10. TÌM HOẶC TẠO HỒ SƠ KHÁCH HÀNG
    // ------------------------------------------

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

    // ------------------------------------------
    // 2.11. TÍNH SỐ TIỀN CÒN PHẢI THU
    // ------------------------------------------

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

    // ------------------------------------------
    // 2.12. GHI NHẬN TIỀN CỌC
    // ------------------------------------------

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

    // ------------------------------------------
    // 2.13. GHI NHẬN TIỀN THU TẠI QUẦY
    // ------------------------------------------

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

    // ------------------------------------------
    // 2.14. CẬP NHẬT THÔNG TIN HÓA ĐƠN
    // ------------------------------------------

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

    // ------------------------------------------
    // 2.15. GHI NHẬN LƯỢT SỬ DỤNG KHUYẾN MÃI
    // Chỉ ghi nhận sau khi hóa đơn đã thanh toán.
    // ------------------------------------------

    await ghiNhanLuotKhuyenMai(connection, {
      ...invoice,
      id: Number(invoiceId),
    });

    // ------------------------------------------
    // 2.16. ĐÓNG ĐƠN ĐẶT BÀN
    // ------------------------------------------

    if (booking && BOOKING_ACTIVE.includes(booking.trang_thai)) {
      await connection.query(
        `UPDATE dat_ban
         SET trang_thai = 'hoan_thanh'
         WHERE id = ?
           AND trang_thai IN ('cho_xac_nhan', 'da_xac_nhan')`,
        [booking.id]
      );
    }

    // ------------------------------------------
    // 2.17. ĐÓNG ĐƠN GỌI MÓN
    // ------------------------------------------

    await connection.query(
      `UPDATE don_goi_mon
       SET trang_thai = 'da_thanh_toan',
           gio_dong = NOW()
       WHERE id = ?`,
      [invoice.don_goi_mon_id]
    );

    // ------------------------------------------
    // 2.18. GIẢI PHÓNG BÀN ĂN
    // ------------------------------------------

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

    // ------------------------------------------
    // 2.19. HOÀN TẤT GIAO DỊCH THANH TOÁN
    // ------------------------------------------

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

// ==========================================
// 3. THANH TOÁN HÓA ĐƠN TỰ ĐỘNG QUA SEPAY
// ==========================================

async function ghiNhanThanhToanSepay(giaoDich = {}) {
  // 3.1. Lấy và chuẩn hóa dữ liệu giao dịch từ SePay.
  const sepayId = Number(giaoDich.id);
  const soTien = Number(giaoDich.transferAmount);

  const noiDung = String(
    giaoDich.content || giaoDich.code || ""
  ).toUpperCase();

  // Trích xuất mã hóa đơn theo định dạng HD...
  const khopMa = noiDung.match(/HD\d+/);
  const maHoaDon = khopMa ? khopMa[0] : null;

  // 3.2. Kiểm tra dữ liệu giao dịch.
  if (!Number.isSafeInteger(sepayId) || sepayId <= 0) {
    throw new Error("Mã giao dịch SePay không hợp lệ.");
  }

  if (!Number.isFinite(soTien) || soTien <= 0) {
    throw new Error("Số tiền chuyển khoản không hợp lệ.");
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

    // ------------------------------------------
    // 3.3. KIỂM TRA GIAO DỊCH SEPAY ĐÃ TỒN TẠI
    // ------------------------------------------

    const [giaoDichCu] = await connection.query(
      `SELECT
          id,
          hoa_don_id,
          ket_qua
       FROM giao_dich_coc
       WHERE sepay_id = ?
       LIMIT 1
       FOR UPDATE`,
      [sepayId]
    );

    if (giaoDichCu.length) {
      await connection.commit();

      return {
        trung: true,
        sepayId,
        hoaDonId: giaoDichCu[0].hoa_don_id,
        ketQua: giaoDichCu[0].ket_qua,
        message: "Giao dịch SePay đã được ghi nhận trước đó.",
      };
    }

    // ------------------------------------------
    // 3.4. LƯU GIAO DỊCH SEPAY VÀO CƠ SỞ DỮ LIỆU
    // ------------------------------------------

    const ngayGiaoDichRaw =
      giaoDich.transactionDate ||
      giaoDich.transaction_date ||
      null;

    const ngayGiaoDich = ngayGiaoDichRaw
      ? new Date(ngayGiaoDichRaw)
      : null;

    const ngayGiaoDichHopLe =
      ngayGiaoDich && !Number.isNaN(ngayGiaoDich.getTime())
        ? ngayGiaoDich
        : null;

    const duLieuGoc = JSON.stringify(giaoDich);

    const [insertGiaoDich] = await connection.query(
      `INSERT IGNORE INTO giao_dich_coc (
          sepay_id,
          hoa_don_id,
          dat_ban_id,
          ma_dat_ban,
          so_tien,
          noi_dung,
          ngay_giao_dich,
          ket_qua,
          du_lieu_goc
       )
       VALUES (?, NULL, NULL, NULL, ?, ?, ?, 'dang_xu_ly', ?)`,
      [
        sepayId,
        soTien,
        noiDung,
        ngayGiaoDichHopLe,
        duLieuGoc,
      ]
    );

    // Xử lý trường hợp webhook khác đã ghi giao dịch đồng thời.
    if (insertGiaoDich.affectedRows === 0) {
      const [duplicateRows] = await connection.query(
        `SELECT id, hoa_don_id, ket_qua
         FROM giao_dich_coc
         WHERE sepay_id = ?
         LIMIT 1`,
        [sepayId]
      );

      await connection.commit();

      return {
        trung: true,
        sepayId,
        hoaDonId: duplicateRows[0]?.hoa_don_id || null,
        ketQua: duplicateRows[0]?.ket_qua || "dang_xu_ly",
        message: "Giao dịch đã được ghi nhận.",
      };
    }

    const giaoDichCocId = insertGiaoDich.insertId;

    // ------------------------------------------
    // 3.5. HÀM CẬP NHẬT TRẠNG THÁI GIAO DỊCH
    // ------------------------------------------

    const capNhatGiaoDich = async (
      ketQua,
      hoaDonId = null,
      datBanId = null,
      maDatBan = null
    ) => {
      await connection.query(
        `UPDATE giao_dich_coc
         SET ket_qua = ?,
             hoa_don_id = ?,
             dat_ban_id = ?,
             ma_dat_ban = ?
         WHERE id = ?`,
        [
          ketQua,
          hoaDonId,
          datBanId,
          maDatBan,
          giaoDichCocId,
        ]
      );
    };

    // ------------------------------------------
    // 3.6. KIỂM TRA MÃ HÓA ĐƠN TRONG NỘI DUNG
    // ------------------------------------------

    if (!maHoaDon) {
      await capNhatGiaoDich("khong_khop_ma");

      await connection.commit();

      return {
        trung: false,
        thanhToanThanhCong: false,
        sepayId,
        ketQua: "khong_khop_ma",
        message: "Không tìm thấy mã hóa đơn HD trong nội dung chuyển khoản.",
      };
    }

    // ------------------------------------------
    // 3.7. TÌM VÀ KHÓA HÓA ĐƠN
    // ------------------------------------------

    const [invoices] = await connection.query(
      `SELECT
          id,
          ma_hoa_don,
          don_goi_mon_id,
          tong_tien,
          trang_thai,
          dat_ban_id,
          khach_hang_id,
          tien_coc_da_tru,
          khuyen_mai_id,
          khuyen_mai_da_tinh
       FROM hoa_don
       WHERE ma_hoa_don = ?
       LIMIT 1
       FOR UPDATE`,
      [maHoaDon]
    );

    if (!invoices.length) {
      await capNhatGiaoDich("khong_khop_ma");

      await connection.commit();

      return {
        trung: false,
        thanhToanThanhCong: false,
        sepayId,
        maHoaDon,
        ketQua: "khong_khop_ma",
        message: `Không tìm thấy hóa đơn ${maHoaDon}.`,
      };
    }

    const invoice = invoices[0];
    const invoiceId = Number(invoice.id);

    await capNhatGiaoDich("dang_xu_ly", invoiceId);

    // ------------------------------------------
    // 3.8. KIỂM TRA GIAO DỊCH ĐÃ GHI NHẬN THANH TOÁN
    // ------------------------------------------

    const [giaoDichThanhToanCu] = await connection.query(
      `SELECT id, hoa_don_id
       FROM thanh_toan
       WHERE ma_giao_dich = ?
       LIMIT 1
       FOR UPDATE`,
      [maGiaoDich]
    );

    if (giaoDichThanhToanCu.length) {
      await capNhatGiaoDich(
        "da_xu_ly",
        invoiceId
      );

      await connection.commit();

      return {
        trung: true,
        sepayId,
        hoaDonId: invoiceId,
        ketQua: "da_xu_ly",
        message: "Giao dịch thanh toán đã được xử lý trước đó.",
      };
    }

    // ------------------------------------------
    // 3.9. KIỂM TRA TRẠNG THÁI HÓA ĐƠN
    // ------------------------------------------

    if (invoice.trang_thai !== "chua_thanh_toan") {
      await capNhatGiaoDich(
        "don_het_han",
        invoiceId
      );

      await connection.commit();

      return {
        trung: false,
        thanhToanThanhCong: false,
        sepayId,
        hoaDonId: invoiceId,
        ketQua: "don_het_han",
        message: "Hóa đơn không còn ở trạng thái chờ thanh toán.",
      };
    }

    const total = round2(invoice.tong_tien);

    if (total <= 0) {
      throw new Error("Tổng tiền hóa đơn không hợp lệ.");
    }

    // ------------------------------------------
    // 3.10. KIỂM TRA NHÂN VIÊN GHI NHẬN GIAO DỊCH
    // ------------------------------------------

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

    // ------------------------------------------
    // 3.11. LẤY ĐƠN GỌI MÓN
    // ------------------------------------------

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

    // ------------------------------------------
    // 3.12. TÍNH TỔNG TIỀN ĐÃ THANH TOÁN
    // ------------------------------------------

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
      await capNhatGiaoDich(
        "da_xu_ly",
        invoiceId
      );

      await connection.commit();

      return {
        trung: false,
        thanhToanThanhCong: false,
        sepayId,
        hoaDonId: invoiceId,
        ketQua: "da_xu_ly",
        message: "Hóa đơn đã được thanh toán đủ. Cần đối soát giao dịch.",
      };
    }

    // ------------------------------------------
    // 3.13. LẤY VÀ KIỂM TRA ĐƠN ĐẶT BÀN
    // ------------------------------------------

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
        await capNhatGiaoDich(
          "don_het_han",
          invoiceId
        );

        await connection.commit();

        return {
          trung: false,
          thanhToanThanhCong: false,
          sepayId,
          hoaDonId: invoiceId,
          ketQua: "don_het_han",
          message: "Không tìm thấy đơn đặt bàn liên kết với hóa đơn.",
        };
      }

      if (
        ![
          "cho_xac_nhan",
          "da_xac_nhan",
          "hoan_thanh",
        ].includes(booking.trang_thai)
      ) {
        await capNhatGiaoDich(
          "don_het_han",
          invoiceId,
          booking.id,
          booking.ma_dat_ban
        );

        await connection.commit();

        return {
          trung: false,
          thanhToanThanhCong: false,
          sepayId,
          hoaDonId: invoiceId,
          ketQua: "don_het_han",
          message: "Đơn đặt bàn đã bị hủy hoặc không còn hợp lệ.",
        };
      }

      // ------------------------------------------
      // 3.14. KIỂM TRA TIỀN CỌC ĐÃ ĐƯỢC SỬ DỤNG
      // ------------------------------------------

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
          await capNhatGiaoDich(
            "don_het_han",
            invoiceId,
            booking.id,
            booking.ma_dat_ban
          );

          await connection.commit();

          return {
            trung: false,
            thanhToanThanhCong: false,
            sepayId,
            hoaDonId: invoiceId,
            ketQua: "don_het_han",
            message: "Tiền cọc của đơn đặt bàn đã được sử dụng ở hóa đơn khác.",
          };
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

    // ------------------------------------------
    // 3.15. KIỂM TRA SỐ TIỀN CHUYỂN KHOẢN
    // ------------------------------------------

    const expectedTransfer = round2(
      Math.max(0, remaining - depositUsed)
    );

    if (round2(soTien) !== expectedTransfer) {
      const ketQua =
        round2(soTien) < expectedTransfer
          ? "thieu_tien"
          : "dang_xu_ly";

      await capNhatGiaoDich(
        ketQua,
        invoiceId,
        booking?.id || null,
        booking?.ma_dat_ban || null
      );

      await connection.commit();

      return {
        trung: false,
        thanhToanThanhCong: false,
        sepayId,
        hoaDonId: invoiceId,
        maHoaDon,
        ketQua,
        soTienNhan: soTien,
        soTienCan: expectedTransfer,
        message:
          round2(soTien) < expectedTransfer
            ? `Số tiền chuyển khoản chưa đủ. Nhận ${soTien}, cần ${expectedTransfer}.`
            : `Số tiền chuyển khoản cao hơn số tiền cần thanh toán. Nhận ${soTien}, cần ${expectedTransfer}. Giao dịch cần đối soát.`,
      };
    }

    // ------------------------------------------
    // 3.16. GHI NHẬN TIỀN CỌC ĐÃ THANH TOÁN
    // ------------------------------------------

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

    // ------------------------------------------
    // 3.17. GHI NHẬN THANH TOÁN QUA SEPAY
    // ------------------------------------------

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

    // ------------------------------------------
    // 3.18. CẬP NHẬT HÓA ĐƠN
    // ------------------------------------------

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

    // ------------------------------------------
    // 3.19. GHI NHẬN LƯỢT SỬ DỤNG KHUYẾN MÃI
    // Chỉ ghi nhận sau khi hóa đơn đã thanh toán.
    // ------------------------------------------

    await ghiNhanLuotKhuyenMai(connection, {
      ...invoice,
      id: invoiceId,
    });

    // ------------------------------------------
    // 3.20. ĐÓNG ĐƠN ĐẶT BÀN
    // ------------------------------------------

    if (
      booking &&
      BOOKING_ACTIVE.includes(booking.trang_thai)
    ) {
      await connection.query(
        `UPDATE dat_ban
         SET trang_thai = 'hoan_thanh'
         WHERE id = ?
           AND trang_thai IN ('cho_xac_nhan', 'da_xac_nhan')`,
        [booking.id]
      );
    }

    // ------------------------------------------
    // 3.21. ĐÓNG ĐƠN GỌI MÓN
    // ------------------------------------------

    await connection.query(
      `UPDATE don_goi_mon
       SET trang_thai = 'da_thanh_toan',
           gio_dong = NOW()
       WHERE id = ?`,
      [invoice.don_goi_mon_id]
    );

    // ------------------------------------------
    // 3.22. GIẢI PHÓNG BÀN ĂN
    // ------------------------------------------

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

    // ------------------------------------------
    // 3.23. ĐÁNH DẤU GIAO DỊCH ĐÃ KHỚP
    // ------------------------------------------

    await capNhatGiaoDich(
      "khop",
      invoiceId,
      booking?.id || null,
      booking?.ma_dat_ban || null
    );

    await connection.commit();

    return {
      trung: false,
      thanhToanThanhCong: true,
      ketQua: "khop",
      sepayId,
      hoaDonId: invoiceId,
      maHoaDon,
      bookingId,
      soTien,
      tienCocDaTru: depositUsed,
      tongTien: total,
      message: "Thanh toán hóa đơn qua SePay thành công.",
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

// ==========================================
// 4. GHI NHẬN LƯỢT SỬ DỤNG KHUYẾN MÃI
// Chỉ gọi sau khi hóa đơn đã thanh toán thành công.
// Phải chạy trong cùng transaction thanh toán.
// ==========================================

async function ghiNhanLuotKhuyenMai(connection, invoice) {
  const hoaDonId = Number(invoice?.id);
  const khuyenMaiId = Number(invoice?.khuyen_mai_id);

  // 4.1. Kiểm tra mã hóa đơn và mã khuyến mãi.
  if (!Number.isInteger(hoaDonId) || hoaDonId <= 0) {
    throw new Error(
      "Mã hóa đơn không hợp lệ khi ghi nhận khuyến mãi."
    );
  }

  if (!khuyenMaiId) {
    return false;
  }

  // ------------------------------------------
  // 4.2. KHÓA HÓA ĐƠN VÀ KIỂM TRA TRẠNG THÁI
  // ------------------------------------------

  const [invoiceRows] = await connection.query(
    `SELECT
        id,
        khuyen_mai_id,
        khuyen_mai_da_tinh,
        trang_thai
     FROM hoa_don
     WHERE id = ?
     LIMIT 1
     FOR UPDATE`,
    [hoaDonId]
  );

  if (!invoiceRows.length) {
    throw new Error(
      "Không tìm thấy hóa đơn khi ghi nhận khuyến mãi."
    );
  }

  const currentInvoice = invoiceRows[0];

  if (currentInvoice.trang_thai !== "da_thanh_toan") {
    throw new Error(
      "Chỉ được ghi nhận khuyến mãi cho hóa đơn đã thanh toán."
    );
  }

  if (Number(currentInvoice.khuyen_mai_id) !== khuyenMaiId) {
    throw new Error("Khuyến mãi trên hóa đơn không khớp.");
  }

  // ------------------------------------------
  // 4.3. KIỂM TRA HÓA ĐƠN ĐÃ ĐƯỢC TÍNH LƯỢT CHƯA
  // ------------------------------------------

  if (Number(currentInvoice.khuyen_mai_da_tinh || 0) === 1) {
    return false;
  }

  // ------------------------------------------
  // 4.4. KHÓA VÀ KIỂM TRA CHƯƠNG TRÌNH KHUYẾN MÃI
  // ------------------------------------------

  const [promoRows] = await connection.query(
    `SELECT id
     FROM khuyen_mai
     WHERE id = ?
     LIMIT 1
     FOR UPDATE`,
    [khuyenMaiId]
  );

  if (!promoRows.length) {
    throw new Error("Không tìm thấy chương trình khuyến mãi.");
  }

  // ------------------------------------------
  // 4.5. ĐÁNH DẤU HÓA ĐƠN ĐÃ TÍNH LƯỢT SỬ DỤNG
  // ------------------------------------------

  // COALESCE xử lý cả giá trị NULL.
  const [updateInvoice] = await connection.query(
    `UPDATE hoa_don
     SET khuyen_mai_da_tinh = 1
     WHERE id = ?
       AND COALESCE(khuyen_mai_da_tinh, 0) = 0
       AND trang_thai = 'da_thanh_toan'`,
    [hoaDonId]
  );

  if (updateInvoice.affectedRows !== 1) {
    return false;
  }

  // ------------------------------------------
  // 4.6. TĂNG LƯỢT SỬ DỤNG KHUYẾN MÃI
  // ------------------------------------------

  await connection.query(
    `UPDATE khuyen_mai
     SET da_su_dung = COALESCE(da_su_dung, 0) + 1
     WHERE id = ?`,
    [khuyenMaiId]
  );

  return true;
}

// ==========================================
// 5. XUẤT CÁC HÀM MODEL
// ==========================================

module.exports = {
  pay,
  ghiNhanThanhToanSepay,
};