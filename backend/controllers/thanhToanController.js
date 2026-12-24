// ======================================================
// 1. IMPORT MODEL
// ======================================================

const hoaDonModel = require("../models/hoaDonModel");
const thanhToanModel = require("../models/thanhToanModel");
const thongBaoModel = require("../models/thongBaoModel");

// ======================================================
// 2. LẤY DANH SÁCH HÓA ĐƠN CHỜ THANH TOÁN
// ======================================================

exports.getPendingInvoices = async (req, res) => {
  try {
    // 2.1. Lấy danh sách hóa đơn đang chờ thanh toán.
    const data = await hoaDonModel.getPending();

    // 2.2. Trả về kết quả.
    return res.json({
      success: true,
      data,
    });
  } catch (error) {
    console.error("Lỗi lấy hóa đơn chờ thanh toán:", error);

    return res.status(500).json({
      success: false,
      message: "Không thể tải danh sách hóa đơn chờ thanh toán.",
    });
  }
};

// ======================================================
// 3. LẤY LỊCH SỬ HÓA ĐƠN ĐÃ THANH TOÁN
// ======================================================

exports.getPaidInvoices = async (req, res) => {
  try {
    // 3.1. Lấy danh sách hóa đơn đã thanh toán.
    const data = await hoaDonModel.getPaid();

    // 3.2. Trả về kết quả.
    return res.json({
      success: true,
      data,
    });
  } catch (error) {
    console.error("Lỗi lấy lịch sử thanh toán:", error);

    return res.status(500).json({
      success: false,
      message: "Không thể tải lịch sử thanh toán.",
    });
  }
};

// ======================================================
// 4. LẤY CHI TIẾT HÓA ĐƠN
// ======================================================

exports.getInvoiceById = async (req, res) => {
  try {
    // 4.1. Tìm hóa đơn theo ID.
    const data = await hoaDonModel.getById(req.params.id);

    // 4.2. Kiểm tra hóa đơn tồn tại.
    if (!data) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy hóa đơn.",
      });
    }

    // 4.3. Trả về thông tin hóa đơn.
    return res.json({
      success: true,
      data,
    });
  } catch (error) {
    console.error("Lỗi lấy chi tiết hóa đơn:", error);

    return res.status(500).json({
      success: false,
      message: "Không thể lấy chi tiết hóa đơn.",
    });
  }
};

// ======================================================
// 5. THANH TOÁN HÓA ĐƠN
// ======================================================

exports.pay = async (req, res) => {
  try {
    // --------------------------------------------------
    // 5.1. Lấy ID hóa đơn và thông tin thanh toán
    // --------------------------------------------------

    const invoiceId = Number(req.params.id);

    const {
      so_tien,
      phuong_thuc,
      ma_giao_dich = null,
      dat_ban_id = null,
      ten_khach = null,
      so_dien_thoai = null,
      ngan_hang = null,
      so_tai_khoan = null,
      chu_tai_khoan = null,
      noi_dung_chuyen_khoan = null,
    } = req.body || {};

    // Xác định nhân viên thực hiện thu tiền.
    const nguoiThuId =
      req.user?.nhan_vien_id ??
      req.user?.id ??
      req.user?.nguoi_dung_id ??
      req.body?.nguoi_thu_id;

    // --------------------------------------------------
    // 5.2. Kiểm tra ID hóa đơn
    // --------------------------------------------------

    if (!Number.isInteger(invoiceId) || invoiceId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Mã hóa đơn không hợp lệ.",
      });
    }

    // --------------------------------------------------
    // 5.3. Kiểm tra nhân viên thu ngân
    // --------------------------------------------------

    if (!nguoiThuId) {
      return res.status(400).json({
        success: false,
        message: "Không xác định được nhân viên thu ngân.",
      });
    }

    // --------------------------------------------------
    // 5.4. Kiểm tra phương thức thanh toán
    // --------------------------------------------------

    if (!["tien_mat", "chuyen_khoan"].includes(phuong_thuc)) {
      return res.status(400).json({
        success: false,
        message: "Phương thức thanh toán không hợp lệ.",
      });
    }

    // --------------------------------------------------
    // 5.5. Kiểm tra số tiền thanh toán
    // --------------------------------------------------

    if (!Number.isFinite(Number(so_tien)) || Number(so_tien) < 0) {
      return res.status(400).json({
        success: false,
        message: "Số tiền thanh toán không hợp lệ.",
      });
    }

    // --------------------------------------------------
    // 5.6. Kiểm tra thông tin chuyển khoản
    // --------------------------------------------------

    if (phuong_thuc === "chuyen_khoan") {
      if (!ngan_hang || !so_tai_khoan || !noi_dung_chuyen_khoan) {
        return res.status(400).json({
          success: false,
          message: "Thiếu thông tin chuyển khoản.",
        });
      }
    }

    // --------------------------------------------------
    // 5.7. Kiểm tra hóa đơn tồn tại
    // --------------------------------------------------

    const hoaDon = await hoaDonModel.getById(invoiceId);

    if (!hoaDon) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy hóa đơn.",
      });
    }

    // Lấy ID đơn gọi món liên quan đến hóa đơn.
    const donHangId = hoaDon.don_goi_mon_id;

    // --------------------------------------------------
    // 5.8. Thực hiện thanh toán
    // --------------------------------------------------

    const data = await thanhToanModel.pay(invoiceId, {
      so_tien: Number(so_tien),
      phuong_thuc,
      nguoi_thu_id: nguoiThuId,
      ma_giao_dich,
      dat_ban_id,
      ten_khach,
      so_dien_thoai,

      // Chỉ lưu thông tin ngân hàng khi chuyển khoản.
      ngan_hang:
        phuong_thuc === "chuyen_khoan" ? ngan_hang : null,

      so_tai_khoan:
        phuong_thuc === "chuyen_khoan" ? so_tai_khoan : null,

      chu_tai_khoan:
        phuong_thuc === "chuyen_khoan" ? chu_tai_khoan : null,

      noi_dung_chuyen_khoan:
        phuong_thuc === "chuyen_khoan"
          ? noi_dung_chuyen_khoan
          : null,
    });

    // --------------------------------------------------
    // 5.9. Gửi thông báo khi đơn hàng hoàn thành
    // --------------------------------------------------

    try {
      if (donHangId) {
        await thongBaoModel.createIfEnabled({
          tieu_de: "Đơn hàng hoàn thành",
          noi_dung: `Đơn hàng #${donHangId} đã được thanh toán thành công.`,
          loai: "don_hang_hoan_thanh",
          tham_chieu_id: donHangId,
        });
      }
    } catch (notificationError) {
      // Lỗi thông báo không làm ảnh hưởng kết quả thanh toán.
      console.error(
        "Lỗi tạo thông báo đơn hàng hoàn thành:",
        notificationError
      );
    }

    // --------------------------------------------------
    // 5.10. Trả về kết quả thanh toán
    // --------------------------------------------------

    return res.json({
      success: true,
      message: "Thanh toán hóa đơn thành công.",
      data,
    });
  } catch (error) {
    console.error("Lỗi thanh toán:", error);

    const message = error.message || "Thanh toán thất bại.";

    const status =
      message === "Không tìm thấy hóa đơn." ? 404 : 400;

    return res.status(status).json({
      success: false,
      message,
    });
  }
};

// ======================================================
// 6. KIỂM TRA VÀ ÁP DỤNG KHUYẾN MÃI THEO SỐ ĐIỆN THOẠI
// ======================================================

exports.checkCustomerPromotion = async (req, res) => {
  try {
    // --------------------------------------------------
    // 6.1. Lấy thông tin hóa đơn và khách hàng
    // --------------------------------------------------

    const invoiceId = Number(req.params.id);

    const {
      ten_khach,
      so_dien_thoai,
      khuyen_mai_id,
    } = req.body || {};

    // --------------------------------------------------
    // 6.2. Kiểm tra ID hóa đơn
    // --------------------------------------------------

    if (!Number.isInteger(invoiceId) || invoiceId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Mã hóa đơn không hợp lệ.",
      });
    }

    // --------------------------------------------------
    // 6.3. Kiểm tra số điện thoại khách hàng
    // --------------------------------------------------

    if (!so_dien_thoai || !String(so_dien_thoai).trim()) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng nhập số điện thoại khách hàng.",
      });
    }

    // --------------------------------------------------
    // 6.4. Kiểm tra và áp dụng khuyến mãi
    // --------------------------------------------------

    const result =
      await hoaDonModel.apDungKhuyenMaiTheoSoDienThoai(
        invoiceId,
        ten_khach,
        so_dien_thoai,
        khuyen_mai_id
      );

    // --------------------------------------------------
    // 6.5. Trả về kết quả kiểm tra khuyến mãi
    // --------------------------------------------------

    return res.json({
      success: true,
      message: result.thong_bao || "Đã kiểm tra khuyến mãi.",
      data: result,
    });
  } catch (error) {
    console.error("Lỗi kiểm tra khuyến mãi:", error);

    return res.status(400).json({
      success: false,
      message: error.message || "Không thể kiểm tra khuyến mãi.",
    });
  }
};