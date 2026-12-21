
const chatModel = require("../models/chatModel");

// Lấy lịch sử chat
exports.getTinNhan = async (req, res) => {
  try {
    const { beforeId } = req.query;
    const limit = req.query.limit || 50;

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

// Gửi tin nhắn qua API
exports.guiTinNhan = async (req, res) => {
  try {
    const nhanVienId = Number(req.user?.nhan_vien_id);
    const { noi_dung } = req.body;

    if (!nhanVienId) {
      return res.status(401).json({
        success: false,
        message: "Phiên đăng nhập không hợp lệ.",
      });
    }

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

// Đánh dấu đã đọc
exports.danhDauDaDoc = async (req, res) => {
  try {
    const nhanVienId = Number(req.user?.nhan_vien_id);

    if (!nhanVienId) {
      return res.status(401).json({
        success: false,
        message: "Phiên đăng nhập không hợp lệ.",
      });
    }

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
// Lấy số tin nhắn chưa đọc
exports.demTinNhanChuaDoc = async (req, res) => {
  try {
    const nhanVienId = Number(req.user?.nhan_vien_id);

    if (!nhanVienId) {
      return res.status(401).json({
        success: false,
        message: "Phiên đăng nhập không hợp lệ.",
      });
    }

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