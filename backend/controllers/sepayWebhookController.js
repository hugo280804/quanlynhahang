
const crypto = require("crypto");

const datBanModel = require("../models/datBanModel");
const thongBaoModel = require("../models/thongBaoModel");
const thanhToanModel = require("../models/thanhToanModel");

// =============================================
// XÁC THỰC API KEY
// =============================================

const apiKeyHopLe = (req) => {
  const apiKey = process.env.SEPAY_API_KEY || "";

  if (!apiKey) return false;

  const header = String(req.headers.authorization || "");
  const tienTo = "Apikey ";

  if (!header.startsWith(tienTo)) return false;

  const nhanDuoc = Buffer.from(header.slice(tienTo.length));
  const mongDoi = Buffer.from(apiKey);

  return (
    nhanDuoc.length === mongDoi.length &&
    crypto.timingSafeEqual(nhanDuoc, mongDoi)
  );
};

// =============================================
// THÔNG BÁO TIỀN CỌC
// =============================================

const guiThongBao = async (ketQua) => {
  const tien = Number(ketQua.soTien).toLocaleString("vi-VN");

  const noiDungTheoKetQua = {
    khop: `Đã nhận cọc ${tien} ₫ cho đơn ${ketQua.maDatBan}. Có thể xác nhận đặt bàn.`,

    thieu_tien: `Đơn ${ketQua.maDatBan} chuyển thiếu cọc: nhận ${tien} ₫, cần ${Number(
      ketQua.tienCoc
    ).toLocaleString("vi-VN")} ₫. Cần xử lý thủ công.`,

    don_het_han: `Nhận ${tien} ₫ cho đơn ${ketQua.maDatBan} nhưng đơn đã hết hạn hoặc bị hủy. Cần hoàn tiền cho khách.`,

    da_xu_ly: `Đơn ${ketQua.maDatBan} đã cọc trước đó nhưng nhận thêm ${tien} ₫. Cần hoàn tiền cho khách.`,

    khong_khop_ma: `Nhận ${tien} ₫ nhưng không tìm thấy mã đặt bàn trong nội dung chuyển khoản. Xem bảng giao_dich_coc để đối soát.`,
  };

  const noiDung = noiDungTheoKetQua[ketQua.ketQua];

  if (!noiDung) return;

  try {
    await thongBaoModel.createIfEnabled({
      tieu_de:
        ketQua.ketQua === "khop"
          ? "Đã nhận tiền cọc"
          : "Giao dịch cọc cần xử lý",

      noi_dung: noiDung,

      loai:
        ketQua.ketQua === "khop"
          ? "dat_coc_thanh_cong"
          : "dat_coc_can_xu_ly",

      tham_chieu_id: ketQua.datBanId,
    });
  } catch (error) {
    console.error("Lỗi tạo thông báo đặt cọc:", error);
  }
};

// =============================================
// PHÂN LOẠI MÃ CHUYỂN KHOẢN
// =============================================

const phanLoaiGiaoDich = (giaoDich) => {
  const noiDung = `${giaoDich.code || ""} ${
    giaoDich.content || ""
  }`
    .toUpperCase()
    .replace(/\s+/g, "");

  const maDatBan = noiDung.match(/DB\d{13}/);
  const maHoaDon = noiDung.match(/HD\d+/);

  if (maDatBan) {
    return {
      loai: "dat_ban",
      ma: maDatBan[0],
    };
  }

  if (maHoaDon) {
    return {
      loai: "hoa_don",
      ma: maHoaDon[0],
    };
  }

  return {
    loai: "khong_xac_dinh",
    ma: null,
  };
};

// =============================================
// NHẬN WEBHOOK TỪ SEPAY
// =============================================

const nhanWebhookSepay = async (req, res) => {
  console.log(
    "[SePay webhook] Nhận request:",
    JSON.stringify({
      id: req.body?.id,
      loai: req.body?.transferType,
      so_tien: req.body?.transferAmount,
      noi_dung: req.body?.content,
      code: req.body?.code,
      co_header_xac_thuc: Boolean(req.headers.authorization),
    })
  );

  // Kiểm tra cấu hình API Key.
  if (!process.env.SEPAY_API_KEY) {
    console.error("Thiếu SEPAY_API_KEY trong .env.");

    return res.status(500).json({
      success: false,
      message: "Máy chủ chưa cấu hình webhook.",
    });
  }

  // Xác thực request.
  if (!apiKeyHopLe(req)) {
    console.error("[SePay webhook] API Key không hợp lệ.");

    return res.status(401).json({
      success: false,
      message: "Unauthorized",
    });
  }

  const giaoDich = req.body || {};

  // Chỉ xử lý giao dịch tiền vào.
  if (giaoDich.transferType !== "in") {
    return res.status(200).json({
      success: true,
      message: "Bỏ qua giao dịch không phải tiền vào.",
    });
  }

  const id = Number(giaoDich.id);
  const soTien = Number(giaoDich.transferAmount);

  if (
    !Number.isSafeInteger(id) ||
    id <= 0 ||
    !Number.isFinite(soTien) ||
    !Number.isInteger(soTien) ||
    soTien <= 0
  ) {
    return res.status(400).json({
      success: false,
      message: "Dữ liệu giao dịch không hợp lệ.",
    });
  }

  try {
    const phanLoai = phanLoaiGiaoDich(giaoDich);

    console.log(
      "[SePay webhook] Phân loại:",
      phanLoai.loai,
      phanLoai.ma || ""
    );

    // =========================================
    // 1. THANH TOÁN TIỀN CỌC ĐẶT BÀN: DB...
    // =========================================

    if (phanLoai.loai === "dat_ban") {
      const ketQua =
        await datBanModel.ghiNhanThanhToanCoc(giaoDich);

      console.log(
        "[SePay webhook] Kết quả đặt cọc:",
        ketQua.trung
          ? "Giao dịch đã xử lý trước đó"
          : ketQua.ketQua,
        ketQua.maDatBan || ""
      );

      if (!ketQua.trung) {
        await guiThongBao(ketQua);
      }

      return res.status(200).json({
        success: true,
        message: "Đã tiếp nhận giao dịch đặt cọc.",
      });
    }

    // =========================================
    // 2. THANH TOÁN HÓA ĐƠN: HD...
    // =========================================

    if (phanLoai.loai === "hoa_don") {
      const ketQua =
        await thanhToanModel.ghiNhanThanhToanSepay(
          giaoDich
        );

      console.log(
        "[SePay webhook] Kết quả thanh toán hóa đơn:",
        ketQua.trung
          ? "Giao dịch đã xử lý trước đó"
          : "Thành công",
        ketQua.maHoaDon || phanLoai.ma,
        ketQua.sepayId || id
      );

      return res.status(200).json({
        success: true,
        message: ketQua.trung
          ? "Giao dịch đã được xử lý trước đó."
          : "Thanh toán hóa đơn thành công.",
      });
    }

    // =========================================
    // 3. KHÔNG CÓ MÃ ĐẶT BÀN / HÓA ĐƠN
    // =========================================

    console.warn(
      "[SePay webhook] Không tìm thấy mã DB hoặc HD.",
      {
        id,
        soTien,
        noiDung: giaoDich.content,
      }
    );

    // Không đưa giao dịch không xác định vào hàm xử lý cọc.
    // Trả 200 để tránh SePay gửi lại vô hạn.
    // Giao dịch này cần được kiểm tra thủ công.
    return res.status(200).json({
      success: true,
      message: "Giao dịch chưa xác định được hóa đơn hoặc đặt bàn.",
    });
  } catch (error) {
    console.error(
      "[SePay webhook] Lỗi xử lý giao dịch:",
      error
    );

    // Trả 500 để SePay có thể gửi lại webhook.
    return res.status(500).json({
      success: false,
      message: "Lỗi xử lý giao dịch.",
    });
  }
};

module.exports = {
  nhanWebhookSepay,
};
