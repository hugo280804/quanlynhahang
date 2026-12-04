const qrBanModel = require("../models/qrBanModel");

// GET /api/qr-ban/:token
async function getQrInfo(req, res) {
  try {
    const data = await qrBanModel.getQrInfo(req.params.token);

    res.json({
      success: true,
      data,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
}

// GET /api/qr-ban/:token/thuc-don
async function getMenu(req, res) {
  try {
    const ban = await qrBanModel.getQrInfo(req.params.token);

    const menu = await qrBanModel.getMenu();

    res.json({
      success: true,
      ban: ban.ban,
      co_don_dang_mo: ban.co_don_dang_mo,
      data: menu,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
}

// POST /api/qr-ban/:token/goi-mon
async function addItems(req, res) {
  try {
    const data = await qrBanModel.addQrItems(
      req.params.token,
      req.body
    );

    res.json({
      success: true,
      message: data.message,
      data,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
}

// POST /api/qr-ban/ban/:banId/tao-token
async function createToken(req, res) {
  try {
    const token = await qrBanModel.taoTokenChoBan(
      req.params.banId
    );

    const frontendUrl = (
      process.env.FRONTEND_URL || "http://localhost:5173"
    ).replace(/\/$/, "");

    res.json({
      success: true,
      data: {
        token,
        url: `${frontendUrl}/qr/${token}`,
      },
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
}
// GET /api/qr-ban/:token/don-hang
async function getOrder(req, res) {
  try {
    const data = await qrBanModel.getQrOrder(
      req.params.token
    );

    res.json({
      success: true,
      data,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
}
module.exports = {
  getQrInfo,
  getMenu,
  addItems,
  createToken,
  getOrder,
};