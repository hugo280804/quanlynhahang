
const hoaDonModel = require("../models/hoaDonModel");
const thanhToanModel = require("../models/thanhToanModel");
const thongBaoModel = require("../models/thongBaoModel");

// =============================================
// LẤY DANH SÁCH HÓA ĐƠN CHỜ THANH TOÁN
// =============================================

exports.getPendingInvoices = async (req, res) => {
  try {
    const data = await hoaDonModel.getPending();

    return res.json({
      success: true,
      data,
    });
  } catch (error) {
    console.error("Lỗi lấy hóa đơn chờ thanh toán:", error);

    return res.status(500).json({
      success: false,
      message: "Không thể tải danh sách hóa đơn.",
    });
  }
};

// =============================================
// LẤY CHI TIẾT HÓA ĐƠN
// =============================================

exports.getInvoiceById = async (req, res) => {
  try {
    const data = await hoaDonModel.getById(req.params.id);

    if (!data) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy hóa đơn.",
      });
    }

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

// =============================================
// THANH TOÁN HÓA ĐƠN
// =============================================

exports.pay = async (req, res) => {
  try {
    const invoiceId = Number(req.params.id);

    const {
      so_tien,
      phuong_thuc,
      ma_giao_dich = null,
      dat_ban_id = null,
      ten_khach = null,
      so_dien_thoai = null,
    } = req.body || {};

    // Lấy nhân viên thu ngân từ token.
    const nguoiThuId =
      req.user?.nhan_vien_id ??
      req.user?.id ??
      req.user?.nguoi_dung_id ??
      req.body?.nguoi_thu_id;

    // Kiểm tra ID hóa đơn.
    if (!Number.isInteger(invoiceId) || invoiceId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Mã hóa đơn không hợp lệ.",
      });
    }

    // Kiểm tra nhân viên thu ngân.
    if (!nguoiThuId) {
      return res.status(400).json({
        success: false,
        message: "Không xác định được nhân viên thu ngân.",
      });
    }

    // Lấy hóa đơn trước khi thanh toán.
    const hoaDon = await hoaDonModel.getById(invoiceId);

    if (!hoaDon) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy hóa đơn.",
      });
    }

    // Lấy đúng ID đơn gọi món liên kết với hóa đơn.
    // Theo cấu trúc database của bạn:
    // hoa_don.don_goi_mon_id
    const donHangId = hoaDon.don_goi_mon_id;

    // Thực hiện thanh toán.
    const data = await thanhToanModel.pay(invoiceId, {
  so_tien,
  phuong_thuc,
  nguoi_thu_id: nguoiThuId,
  ma_giao_dich,
  dat_ban_id,
  ten_khach,
  so_dien_thoai,
});

    // =========================================
    // TẠO THÔNG BÁO ĐƠN HÀNG HOÀN THÀNH
    // =========================================

    try {
      if (donHangId) {
        await thongBaoModel.createIfEnabled({
          tieu_de: "Đơn hàng hoàn thành",
          noi_dung: `Đơn hàng #${donHangId} đã được thanh toán thành công.`,
          loai: "don_hang_hoan_thanh",
          tham_chieu_id: donHangId,
        });

        console.log(
          `Đã xử lý thông báo hoàn thành đơn hàng #${donHangId}`
        );
      } else {
        console.warn(
          `Hóa đơn #${invoiceId} không có don_goi_mon_id. Không thể tạo thông báo.`
        );
      }
    } catch (notificationError) {
      // Lỗi thông báo không làm ảnh hưởng kết quả thanh toán.
      console.error(
        "Lỗi tạo thông báo đơn hàng hoàn thành:",
        notificationError
      );
    }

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
