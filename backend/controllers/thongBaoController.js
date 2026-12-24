// ======================================================
// 1. IMPORT MODEL
// ======================================================

const thongBaoModel = require("../models/thongBaoModel");

// ======================================================
// 2. LẤY DANH SÁCH THÔNG BÁO
// ======================================================

exports.getAll = async (req, res) => {
  try {
    // 2.1. Lấy toàn bộ danh sách thông báo.
    const data = await thongBaoModel.getAll();

    // 2.2. Trả về kết quả.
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

// ======================================================
// 3. ĐÁNH DẤU MỘT THÔNG BÁO ĐÃ ĐỌC
// ======================================================

exports.markRead = async (req, res) => {
  try {
    // 3.1. Lấy và kiểm tra ID thông báo.
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "ID thông báo không hợp lệ.",
      });
    }

    // 3.2. Cập nhật trạng thái đã đọc.
    const updated = await thongBaoModel.markRead(id);

    // 3.3. Kiểm tra thông báo có tồn tại hay không.
    if (!updated) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy thông báo.",
      });
    }

    // 3.4. Trả về kết quả cập nhật.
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

// ======================================================
// 4. ĐÁNH DẤU TẤT CẢ THÔNG BÁO ĐÃ ĐỌC
// ======================================================

exports.markAllRead = async (req, res) => {
  try {
    // 4.1. Cập nhật trạng thái tất cả thông báo.
    await thongBaoModel.markAllRead();

    // 4.2. Trả về kết quả.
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