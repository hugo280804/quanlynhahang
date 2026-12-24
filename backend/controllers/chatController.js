// ======================================================
// 1. IMPORT MODEL
// ======================================================

const chatModel = require("../models/chatModel");

// ======================================================
// 2. QUẢN LÝ TIN NHẮN CHAT NỘI BỘ
// ======================================================

// ------------------------------------------------------
// 2.1. LẤY LỊCH SỬ TIN NHẮN
// ------------------------------------------------------

exports.getTinNhan = async (req, res) => {
  try {
    const { beforeId } = req.query;
    const limit = req.query.limit || 50;

    // Lấy danh sách tin nhắn theo giới hạn và ID phân trang
    const tinNhan = await chatModel.getTinNhan(
      limit,
      beforeId || null
    );

    return res.json({
      success: true,
      data: tinNhan,
    });
  } catch (error) {
    console.error("Lỗi lấy tin nhắn:", error);

    return res.status(500).json({
      success: false,
      message: "Không thể tải lịch sử chat.",
    });
  }
};

// ------------------------------------------------------
// 2.2. GỬI TIN NHẮN
// ------------------------------------------------------

exports.guiTinNhan = async (req, res) => {
  try {
    // Lấy ID nhân viên đang đăng nhập
    const nhanVienId = Number(req.user?.nhan_vien_id);
    const { noi_dung } = req.body;

    // Kiểm tra phiên đăng nhập
    if (!nhanVienId) {
      return res.status(401).json({
        success: false,
        message: "Phiên đăng nhập không hợp lệ.",
      });
    }

    // Lưu tin nhắn vào cơ sở dữ liệu
    const tinNhan = await chatModel.guiTinNhan(
      nhanVienId,
      noi_dung
    );

    return res.status(201).json({
      success: true,
      message: "Gửi tin nhắn thành công.",
      data: tinNhan,
    });
  } catch (error) {
    console.error("Lỗi gửi tin nhắn:", error);

    return res.status(400).json({
      success: false,
      message: error.message || "Không thể gửi tin nhắn.",
    });
  }
};

// ======================================================
// 3. QUẢN LÝ TRẠNG THÁI ĐỌC TIN NHẮN
// ======================================================

// ------------------------------------------------------
// 3.1. ĐÁNH DẤU TIN NHẮN ĐÃ ĐỌC
// ------------------------------------------------------

exports.danhDauDaDoc = async (req, res) => {
  try {
    // Lấy ID nhân viên đang đăng nhập
    const nhanVienId = Number(req.user?.nhan_vien_id);

    // Kiểm tra phiên đăng nhập
    if (!nhanVienId) {
      return res.status(401).json({
        success: false,
        message: "Phiên đăng nhập không hợp lệ.",
      });
    }

    // Cập nhật trạng thái đã đọc
    await chatModel.danhDauDaDoc(nhanVienId);

    return res.json({
      success: true,
      message: "Đã cập nhật trạng thái đọc.",
    });
  } catch (error) {
    console.error("Lỗi đánh dấu đã đọc:", error);

    return res.status(500).json({
      success: false,
      message: "Không thể cập nhật trạng thái đọc.",
    });
  }
};

// ------------------------------------------------------
// 3.2. ĐẾM SỐ TIN NHẮN CHƯA ĐỌC
// ------------------------------------------------------

exports.demTinNhanChuaDoc = async (req, res) => {
  try {
    // Lấy ID nhân viên đang đăng nhập
    const nhanVienId = Number(req.user?.nhan_vien_id);

    // Kiểm tra phiên đăng nhập
    if (!nhanVienId) {
      return res.status(401).json({
        success: false,
        message: "Phiên đăng nhập không hợp lệ.",
      });
    }

    // Đếm số lượng tin nhắn chưa đọc
    const soLuong =
      await chatModel.demTinNhanChuaDoc(nhanVienId);

    return res.json({
      success: true,
      data: {
        so_luong: soLuong,
      },
    });
  } catch (error) {
    console.error("Lỗi đếm tin nhắn chưa đọc:", error);

    return res.status(500).json({
      success: false,
      message: "Không thể lấy số tin nhắn chưa đọc.",
    });
  }
};