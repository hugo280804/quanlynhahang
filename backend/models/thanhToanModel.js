const db = require("../config/database");

const BOOKING_ACTIVE = ["cho_xac_nhan", "da_xac_nhan"];

const round2 = (value) => Math.round(Number(value) * 100) / 100;

// so_tien: số tiền thu TẠI QUẦY (không gồm tiền cọc đặt bàn).
// dat_ban_id: đơn đặt bàn có cọc cần trừ vào hóa đơn (không bắt buộc).
// Số tiền cọc luôn lấy từ database, không nhận từ frontend.
async function pay(invoiceId, data = {}) {
  const {
    so_tien,
    phuong_thuc,
    nguoi_thu_id,
    ma_giao_dich = null,
    dat_ban_id = null,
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

  // Không dùng cọc thì phải có số tiền thu (giữ nguyên hành vi cũ).
  if (bookingId === null && amount <= 0) {
    throw new Error("Số tiền thanh toán không hợp lệ.");
  }

  if (!nguoi_thu_id) {
    throw new Error("Thiếu mã nhân viên thu ngân.");
  }

  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    // Khóa hóa đơn để ngăn hai yêu cầu thanh toán đồng thời.
    const [invoices] = await connection.query(
      `SELECT id, ma_hoa_don, don_goi_mon_id, tong_tien, trang_thai
       FROM hoa_don
       WHERE id = ?
       FOR UPDATE`,
      [invoiceId]
    );

    if (!invoices.length) {
      throw new Error("Không tìm thấy hóa đơn.");
    }

    const invoice = invoices[0];

    // Trạng thái đúng theo hoaDonModel.js hiện tại.
    if (invoice.trang_thai !== "chua_thanh_toan") {
      throw new Error("Hóa đơn đã thanh toán hoặc đã bị hủy.");
    }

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

    // tong_tien đã gồm khuyến mãi và VAT (do hoaDonModel.syncInvoice tính).
    const total = Number(invoice.tong_tien || 0);

    if (total <= 0) {
      throw new Error("Tổng tiền hóa đơn không hợp lệ.");
    }

    // Lấy giao dịch đã ghi nhận để kiểm tra số tiền đã thu.
    const [payments] = await connection.query(
      `SELECT COALESCE(SUM(so_tien), 0) AS da_thu
       FROM thanh_toan
       WHERE hoa_don_id = ?`,
      [invoiceId]
    );

    const alreadyPaid = Number(payments[0]?.da_thu || 0);
    const remaining = round2(Math.max(0, total - alreadyPaid));

    // Bàn và đơn đặt bàn (nếu có) của đơn gọi món.
    const [orders] = await connection.query(
      `SELECT ban_id, dat_ban_id
       FROM don_goi_mon
       WHERE id = ?
       LIMIT 1`,
      [invoice.don_goi_mon_id]
    );

    const tableId = orders[0]?.ban_id;

    const linkedBookingId = orders[0]?.dat_ban_id
      ? Number(orders[0].dat_ban_id)
      : null;

    // ===== Trừ tiền cọc đặt bàn =====
    // Đơn gọi món đã gắn dat_ban_id: server tự xác định đơn đặt bàn.
    // Chưa gắn: chỉ nhận dat_ban_id mà thu ngân chọn, và kiểm tra đúng bàn.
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

    if (idToLoad !== null) {
      const [bookings] = await connection.query(
        `SELECT id, ma_dat_ban, ban_id, trang_thai,
                trang_thai_coc, tien_coc
         FROM dat_ban
         WHERE id = ?
         LIMIT 1
         FOR UPDATE`,
        [idToLoad]
      );

      booking = bookings[0] || null;

      if (!booking && bookingId !== null) {
        throw new Error("Không tìm thấy đơn đặt bàn để trừ cọc.");
      }
    }

    if (booking) {
      // Đơn đã gắn thì chấp nhận cả đơn đã hoàn thành (nhân viên có thể
      // đã đóng sớm); chưa gắn thì chỉ nhận đơn còn hiệu lực.
      const allowedStatuses = linked
        ? [...BOOKING_ACTIVE, "hoan_thanh"]
        : BOOKING_ACTIVE;

      const depositPaid =
        booking.trang_thai_coc === "da_thanh_toan" &&
        Number(booking.tien_coc || 0) > 0;

      // Mỗi khoản cọc chỉ được trừ vào một hóa đơn.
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
            "Đơn đặt bàn đã hoàn thành hoặc đã hủy, không thể trừ cọc."
          );
        }

        if (booking.trang_thai_coc !== "da_thanh_toan") {
          throw new Error("Đơn đặt bàn này chưa nhận được tiền cọc.");
        }

        if (
          !linked &&
          (!tableId || Number(booking.ban_id) !== Number(tableId))
        ) {
          throw new Error(
            "Đơn đặt bàn không thuộc bàn của hóa đơn này."
          );
        }

        if (usedElsewhere.length) {
          throw new Error(
            "Tiền cọc của đơn đặt bàn này đã được trừ vào hóa đơn khác."
          );
        }

        depositUsed = round2(
          Math.min(Number(booking.tien_coc || 0), remaining)
        );
      } else if (
        linked &&
        depositPaid &&
        allowedStatuses.includes(booking.trang_thai) &&
        !usedElsewhere.length
      ) {
        // Hóa đơn có cọc nhưng yêu cầu không báo trừ: tránh thu dư.
        throw new Error(
          `Hóa đơn thuộc đơn đặt bàn ${booking.ma_dat_ban} đã đặt cọc. ` +
            "Vui lòng tải lại trang rồi thanh toán lại để trừ tiền cọc."
        );
      }
    }

    // Số tiền còn phải thu tại quầy sau khi trừ cọc.
    const remainingAtCounter = round2(
      Math.max(0, remaining - depositUsed)
    );

    if (amount < remainingAtCounter) {
      throw new Error("Số tiền khách đưa chưa đủ thanh toán hóa đơn.");
    }

    // Chỉ ghi nhận số tiền thực thu (không gồm tiền thối) để doanh thu không bị cộng dư.
    const collected = round2(Math.min(amount, remainingAtCounter));

    // Khoản 1: tiền cọc đã nhận trước đó (chuyển khoản qua ngân hàng).
    if (depositUsed > 0) {
      await connection.query(
        `INSERT INTO thanh_toan
          (hoa_don_id, phuong_thuc, so_tien, ma_giao_dich,
           nguoi_thu_id, ngay_thanh_toan)
         VALUES (?, 'chuyen_khoan', ?, ?, ?, NOW())`,
        [
          invoiceId,
          depositUsed,
          `COC-${booking.ma_dat_ban}`,
          nguoi_thu_id,
        ]
      );
    }

    // Khoản 2: tiền thu tại quầy.
    if (collected > 0 || depositUsed === 0) {
      await connection.query(
        `INSERT INTO thanh_toan
          (hoa_don_id, phuong_thuc, so_tien, ma_giao_dich,
           nguoi_thu_id, ngay_thanh_toan)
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

    if (depositUsed > 0) {
      await connection.query(
        `UPDATE hoa_don
         SET trang_thai = 'da_thanh_toan',
             dat_ban_id = ?,
             tien_coc_da_tru = ?
         WHERE id = ?`,
        [booking.id, depositUsed, invoiceId]
      );

    } else {
      await connection.query(
        `UPDATE hoa_don
         SET trang_thai = 'da_thanh_toan'
         WHERE id = ?`,
        [invoiceId]
      );
    }

    // Đóng đơn đặt bàn đã gắn/đã chọn (nếu còn hiệu lực).
    if (booking && BOOKING_ACTIVE.includes(booking.trang_thai)) {
      await connection.query(
        `UPDATE dat_ban
         SET trang_thai = 'hoan_thanh'
         WHERE id = ?
           AND trang_thai IN ('cho_xac_nhan', 'da_xac_nhan')`,
        [booking.id]
      );
    }

    // Đóng đơn gọi món sau khi thanh toán thành công.
    await connection.query(
      `UPDATE don_goi_mon
       SET trang_thai = 'da_thanh_toan',
           gio_dong = NOW()
       WHERE id = ?`,
      [invoice.don_goi_mon_id]
    );

    // Chỉ giải phóng bàn nếu không còn đơn nào đang mở tại bàn đó.
    if (tableId) {
      // Đơn đang mở có trạng thái 'dang_mo' (xem hoaDonModel.createForOrder).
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

    await connection.commit();

    return {
      message: "Thanh toán thành công.",
      hoa_don_id: Number(invoiceId),
      ma_hoa_don: invoice.ma_hoa_don,
      tong_tien: total,
      tien_coc_da_tru: depositUsed,
      tien_thu: amount,
      tien_thua: Math.max(0, round2(amount - remainingAtCounter)),
      phuong_thuc,
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}
// =============================================
// THANH TOÁN HÓA ĐƠN TỰ ĐỘNG QUA SEPAY
// ma_giao_dich được tạo từ ID giao dịch SePay.
// =============================================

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
    throw new Error("Không tìm thấy mã hóa đơn HD trong nội dung chuyển khoản.");
  }

  // Tài khoản nhân viên dùng để ghi nhận giao dịch tự động.
  const nguoiThuId = Number(process.env.SEPAY_NGUOI_THU_ID || 1);

  if (!Number.isInteger(nguoiThuId) || nguoiThuId <= 0) {
    throw new Error("Mã nhân viên ghi nhận giao dịch SePay không hợp lệ.");
  }

  const maGiaoDich = `SEPAY-${sepayId}`;
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    // Kiểm tra mã giao dịch đã được ghi nhận hay chưa.
    const [giaoDichCu] = await connection.query(
  `SELECT id, hoa_don_id
   FROM thanh_toan
   WHERE ma_giao_dich = ?
   LIMIT 1
   FOR UPDATE`,
  [maGiaoDich]
);

if (giaoDichCu.length) {
  if (Number(giaoDichCu[0].hoa_don_id) !== Number(
    (await connection.query(
      `SELECT id FROM hoa_don WHERE ma_hoa_don = ? LIMIT 1`,
      [maHoaDon]
    ))[0][0]?.id
  )) {
    throw new Error("Mã giao dịch SePay đã được sử dụng cho hóa đơn khác.");
  }

  await connection.commit();

  return {
    trung: true,
    maHoaDon,
    sepayId,
  };
}

    if (giaoDichCu.length) {
      await connection.commit();

      if (Number(giaoDichCu[0].hoa_don_id) !== 0) {
        return {
          trung: true,
          maHoaDon,
          sepayId,
        };
      }
    }

    // Khóa hóa đơn để tránh hai webhook cùng thanh toán một hóa đơn.
    const [invoices] = await connection.query(
      `SELECT id, ma_hoa_don, don_goi_mon_id,
              tong_tien, trang_thai, dat_ban_id,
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

    if (invoice.trang_thai !== "chua_thanh_toan") {
      throw new Error("Hóa đơn không còn ở trạng thái chờ thanh toán.");
    }

    const total = round2(invoice.tong_tien);

    if (total <= 0) {
      throw new Error("Tổng tiền hóa đơn không hợp lệ.");
    }

    // Kiểm tra nhân viên ghi nhận giao dịch còn hoạt động.
    const [employees] = await connection.query(
      `SELECT id
       FROM nhan_vien
       WHERE id = ?
         AND trang_thai = 'hoat_dong'
       LIMIT 1`,
      [nguoiThuId]
    );

    if (!employees.length) {
      throw new Error("Không tìm thấy nhân viên ghi nhận giao dịch đang hoạt động.");
    }

    // Lấy đơn gọi món và đặt bàn liên kết.
    const [orders] = await connection.query(
      `SELECT id, ban_id, dat_ban_id
       FROM don_goi_mon
       WHERE id = ?
       LIMIT 1
       FOR UPDATE`,
      [invoice.don_goi_mon_id]
    );

    if (!orders.length) {
      throw new Error("Không tìm thấy đơn gọi món của hóa đơn.");
    }

    const order = orders[0];
    const tableId = order.ban_id;
    const bookingId = order.dat_ban_id
      ? Number(order.dat_ban_id)
      : null;

    // Tính các khoản đã thanh toán trước đó.
    const [payments] = await connection.query(
      `SELECT COALESCE(SUM(so_tien), 0) AS da_thu
       FROM thanh_toan
       WHERE hoa_don_id = ?`,
      [invoiceId]
    );

    const alreadyPaid = round2(payments[0]?.da_thu || 0);
    const remaining = round2(Math.max(0, total - alreadyPaid));

    if (remaining <= 0) {
      throw new Error("Hóa đơn đã được thanh toán đủ nhưng trạng thái chưa cập nhật. Cần đối soát.");
    }

    let booking = null;
    let depositUsed = 0;

    if (bookingId !== null) {
      const [bookings] = await connection.query(
        `SELECT id, ma_dat_ban, ban_id, trang_thai,
                trang_thai_coc, tien_coc
         FROM dat_ban
         WHERE id = ?
         LIMIT 1
         FOR UPDATE`,
        [bookingId]
      );

      booking = bookings[0] || null;

      if (!booking) {
        throw new Error("Không tìm thấy đơn đặt bàn liên kết với hóa đơn.");
      }

      if (
        !["cho_xac_nhan", "da_xac_nhan", "hoan_thanh"].includes(
          booking.trang_thai
        )
      ) {
        throw new Error("Đơn đặt bàn đã bị hủy hoặc không còn hợp lệ.");
      }

      // Chỉ sử dụng tiền cọc đã được xác nhận thanh toán.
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
          throw new Error("Tiền cọc của đơn đặt bàn đã được sử dụng ở hóa đơn khác.");
        }

        // Nếu tiền cọc đã có trong thanh_toan thì không ghi lần nữa.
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
            Math.min(Number(booking.tien_coc || 0), remaining)
          );
        }
      }
    }

    const expectedTransfer = round2(
      Math.max(0, remaining - depositUsed)
    );

    // Chỉ tự động khớp khi chuyển đúng số tiền còn phải thanh toán.
    if (round2(soTien) !== expectedTransfer) {
      throw new Error(
        `Số tiền SePay không khớp. Nhận ${soTien}, cần ${expectedTransfer}.`
      );
    }

    // Ghi nhận tiền cọc đã thanh toán trước đó.
    if (depositUsed > 0 && booking) {
      await connection.query(
        `INSERT INTO thanh_toan
          (hoa_don_id, phuong_thuc, so_tien, ma_giao_dich,
           nguoi_thu_id, ngay_thanh_toan)
         VALUES (?, 'chuyen_khoan', ?, ?, ?, NOW())`,
        [
          invoiceId,
          depositUsed,
          `COC-${booking.ma_dat_ban}`,
          nguoiThuId,
        ]
      );
    }

    // Ghi nhận khoản chuyển khoản SePay.
    await connection.query(
      `INSERT INTO thanh_toan
        (hoa_don_id, phuong_thuc, so_tien, ma_giao_dich,
         nguoi_thu_id, ngay_thanh_toan)
       VALUES (?, 'chuyen_khoan', ?, ?, ?, NOW())`,
      [
        invoiceId,
        soTien,
        maGiaoDich,
        nguoiThuId,
      ]
    );

    // Cập nhật hóa đơn và đánh dấu đã sử dụng tiền cọc.
    await connection.query(
      `UPDATE hoa_don
       SET trang_thai = 'da_thanh_toan',
           dat_ban_id = ?,
           tien_coc_da_tru = ?
       WHERE id = ?`,
      [
        booking ? booking.id : invoice.dat_ban_id,
        depositUsed > 0
          ? round2(Number(invoice.tien_coc_da_tru || 0) + depositUsed)
          : Number(invoice.tien_coc_da_tru || 0),
        invoiceId,
      ]
    );

    // Đóng đơn đặt bàn nếu vẫn đang hoạt động.
    if (booking && BOOKING_ACTIVE.includes(booking.trang_thai)) {
      await connection.query(
        `UPDATE dat_ban
         SET trang_thai = 'hoan_thanh'
         WHERE id = ?
           AND trang_thai IN ('cho_xac_nhan', 'da_xac_nhan')`,
        [booking.id]
      );
    }

    // Đóng đơn gọi món.
    await connection.query(
      `UPDATE don_goi_mon
       SET trang_thai = 'da_thanh_toan',
           gio_dong = NOW()
       WHERE id = ?`,
      [invoice.don_goi_mon_id]
    );

    // Chỉ trả bàn khi không còn đơn gọi món đang mở.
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

module.exports = {
  pay,
  ghiNhanThanhToanSepay,
};