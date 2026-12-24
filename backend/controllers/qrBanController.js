// ======================================================
// 1. IMPORT MODEL
// ======================================================

const qrBanModel = require("../models/qrBanModel");

// ======================================================
// 2. LẤY THÔNG TIN BÀN TỪ MÃ QR
// ======================================================
// GET /api/qr-ban/:token
// ======================================================

async function getQrInfo(req, res) {
  try {
    // --------------------------------------------------
    // 2.1. Kiểm tra token và lấy thông tin bàn
    // --------------------------------------------------

    const data = await qrBanModel.getQrInfo(req.params.token);

    // --------------------------------------------------
    // 2.2. Trả về thông tin bàn
    // --------------------------------------------------

    return res.json({
      success: true,
      data,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
}

// ======================================================
// 3. LẤY THỰC ĐƠN THEO MÃ QR
// ======================================================
// GET /api/qr-ban/:token/thuc-don
// ======================================================

async function getMenu(req, res) {
  try {
    // --------------------------------------------------
    // 3.1. Kiểm tra token và lấy thông tin bàn
    // --------------------------------------------------

    const ban = await qrBanModel.getQrInfo(req.params.token);

    // --------------------------------------------------
    // 3.2. Lấy danh sách món ăn trong thực đơn
    // --------------------------------------------------

    const menu = await qrBanModel.getMenu();

    // --------------------------------------------------
    // 3.3. Trả về thông tin bàn và thực đơn
    // --------------------------------------------------

    return res.json({
      success: true,
      ban: ban.ban,
      co_don_dang_mo: ban.co_don_dang_mo,
      data: menu,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
}

// ======================================================
// 4. GỌI MÓN BẰNG MÃ QR
// ======================================================
// POST /api/qr-ban/:token/goi-mon
// ======================================================

async function addItems(req, res) {
  try {
    // --------------------------------------------------
    // 4.1. Tiếp nhận thông tin món ăn khách hàng gọi
    // --------------------------------------------------

    const data = await qrBanModel.addQrItems(
      req.params.token,
      req.body
    );

    // --------------------------------------------------
    // 4.2. Trả về kết quả gọi món
    // --------------------------------------------------

    return res.json({
      success: true,
      message: data.message,
      data,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
}

// ======================================================
// 5. TẠO TOKEN QR CHO BÀN ĂN
// ======================================================
// POST /api/qr-ban/ban/:banId/tao-token
// ======================================================

async function createToken(req, res) {
  try {
    // --------------------------------------------------
    // 5.1. Tạo token QR cho bàn ăn
    // --------------------------------------------------

    const token = await qrBanModel.taoTokenChoBan(
      req.params.banId
    );

    // --------------------------------------------------
    // 5.2. Xác định địa chỉ website frontend
    // --------------------------------------------------

    const frontendUrl = (
      process.env.FRONTEND_URL || "http://localhost:5173"
    ).replace(/\/$/, "");

    // --------------------------------------------------
    // 5.3. Tạo đường dẫn truy cập thực đơn bằng QR
    // --------------------------------------------------

    return res.json({
      success: true,
      data: {
        token,
        url: `${frontendUrl}/qr/${token}`,
      },
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
}

// ======================================================
// 6. LẤY ĐƠN HÀNG THEO MÃ QR
// ======================================================
// GET /api/qr-ban/:token/don-hang
// ======================================================

async function getOrder(req, res) {
  try {
    // --------------------------------------------------
    // 6.1. Lấy thông tin đơn hàng của bàn
    // --------------------------------------------------

    const data = await qrBanModel.getQrOrder(
      req.params.token
    );

    // --------------------------------------------------
    // 6.2. Trả về thông tin đơn hàng
    // --------------------------------------------------

    return res.json({
      success: true,
      data,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
}

// ======================================================
// 7. EXPORT CÁC HÀM CONTROLLER
// ======================================================

module.exports = {
  getQrInfo,
  getMenu,
  addItems,
  createToken,
  getOrder,
};