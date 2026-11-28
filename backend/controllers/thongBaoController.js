const thongBaoModel = require("../models/thongBaoModel");

exports.getAll = async (req, res) => {
  try {
    const data = await thongBaoModel.getAll();

    res.json({
      success: true,
      data,
    });
  } catch (error) {
    console.error("Lỗi lấy thông báo:", error);

    res.status(500).json({
      success: false,
      message: "Không thể lấy thông báo.",
    });
  }
};

exports.markRead = async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "ID thông báo không hợp lệ.",
      });
    }

    const updated = await thongBaoModel.markRead(id);

    if (!updated) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy thông báo.",
      });
    }

    res.json({
      success: true,
      message: "Đã đánh dấu đã đọc.",
    });
  } catch (error) {
    console.error("Lỗi cập nhật thông báo:", error);

    res.status(500).json({
      success: false,
      message: "Không thể cập nhật thông báo.",
    });
  }
};

exports.markAllRead = async (req, res) => {
  try {
    await thongBaoModel.markAllRead();

    res.json({
      success: true,
      message: "Đã đánh dấu tất cả thông báo đã đọc.",
    });
  } catch (error) {
    console.error("Lỗi cập nhật thông báo:", error);

    res.status(500).json({
      success: false,
      message: "Không thể cập nhật thông báo.",
    });
  }
};