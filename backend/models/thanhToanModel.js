const db = require("../config/database");

async function pay(invoiceId, data = {}) {
  const {
    so_tien,
    phuong_thuc,
    nguoi_thu_id,
    ma_giao_dich = null,
  } = data;

  const methods = [
    "tien_mat",
    "the",
    "chuyen_khoan",
    "vi_dien_tu",
  ];

  const amount = Number(so_tien);

  if (!Number.isInteger(Number(invoiceId)) || Number(invoiceId) <= 0) {
    throw new Error("Mã hóa đơn không hợp lệ.");
  }

  if (!methods.includes(phuong_thuc)) {
    throw new Error("Phương thức thanh toán không hợp lệ.");
  }

  if (!Number.isFinite(amount) || amount <= 0) {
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
    const remaining =
      Math.round(Math.max(0, total - alreadyPaid) * 100) / 100;

    if (amount < remaining) {
      throw new Error("Số tiền khách đưa chưa đủ thanh toán hóa đơn.");
    }

    // Chỉ ghi nhận số tiền thực thu (không gồm tiền thối) để doanh thu không bị cộng dư.
    const collected = Math.min(amount, remaining);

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

    await connection.query(
      `UPDATE hoa_don
       SET trang_thai = 'da_thanh_toan'
       WHERE id = ?`,
      [invoiceId]
    );

    // Đóng đơn gọi món sau khi thanh toán thành công.
    await connection.query(
      `UPDATE don_goi_mon
       SET trang_thai = 'da_thanh_toan',
           gio_dong = NOW()
       WHERE id = ?`,
      [invoice.don_goi_mon_id]
    );

    // Chỉ giải phóng bàn nếu không còn đơn nào đang mở tại bàn đó.
    const [orders] = await connection.query(
      `SELECT ban_id
       FROM don_goi_mon
       WHERE id = ?
       LIMIT 1`,
      [invoice.don_goi_mon_id]
    );

    const tableId = orders[0]?.ban_id;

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
      tien_thu: amount,
      tien_thua: Math.max(0, Math.round((amount - remaining) * 100) / 100),
      phuong_thuc,
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

module.exports = { pay };