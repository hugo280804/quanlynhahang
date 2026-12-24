// ======================================================
// 1. IMPORT THƯ VIỆN VÀ MODEL
// ======================================================

const crypto = require("crypto");

const datBanModel = require("../models/datBanModel");
const thongBaoModel = require("../models/thongBaoModel");
const thanhToanModel = require("../models/thanhToanModel");

// ======================================================
// 2. XÁC THỰC API KEY TỪ SEPAY
// ======================================================

const apiKeyHopLe = (req) => {
  // --------------------------------------------------
  // 2.1. Lấy API Key được cấu hình trong môi trường
  // --------------------------------------------------

  const apiKey = process.env.SEPAY_API_KEY || "";

  if (!apiKey) return false;

  // --------------------------------------------------
  // 2.2. Lấy API Key từ Authorization Header
  // --------------------------------------------------

  const header = String(req.headers.authorization || "");
  const tienTo = "Apikey ";

  if (!header.startsWith(tienTo)) return false;

  const nhanDuoc = Buffer.from(header.slice(tienTo.length));
  const mongDoi = Buffer.from(apiKey);

  // --------------------------------------------------
  // 2.3. So sánh API Key an toàn
  // --------------------------------------------------

  return (
    nhanDuoc.length === mongDoi.length &&
    crypto.timingSafeEqual(nhanDuoc, mongDoi)
  );
};

// ======================================================
// 3. GỬI THÔNG BÁO KẾT QUẢ THANH TOÁN TIỀN CỌC
// ======================================================

const guiThongBao = async (ketQua) => {
  // --------------------------------------------------
  // 3.1. Định dạng số tiền giao dịch
  // --------------------------------------------------

  const tien = Number(ketQua.soTien).toLocaleString("vi-VN");

  // --------------------------------------------------
  // 3.2. Xây dựng nội dung theo kết quả đối soát
  // --------------------------------------------------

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

  // Không gửi thông báo nếu không có nội dung tương ứng.
  if (!noiDung) return;

  // --------------------------------------------------
  // 3.3. Tạo thông báo trong hệ thống
  // --------------------------------------------------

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

// ======================================================
// 4. PHÂN LOẠI GIAO DỊCH THEO NỘI DUNG CHUYỂN KHOẢN
// ======================================================

const phanLoaiGiaoDich = (giaoDich) => {
  // --------------------------------------------------
  // 4.1. Chuẩn hóa nội dung và mã giao dịch
  // --------------------------------------------------

  const noiDung = `${giaoDich.code || ""} ${
    giaoDich.content || ""
  }`
    .toUpperCase()
    .replace(/\s+/g, "");

  // --------------------------------------------------
  // 4.2. Tìm mã đặt bàn và mã hóa đơn
  // --------------------------------------------------

  const maDatBan = noiDung.match(/DB\d{13}/);
  const maHoaDon = noiDung.match(/HD\d+/);

  // --------------------------------------------------
  // 4.3. Xác định loại giao dịch
  // --------------------------------------------------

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

  // Không tìm thấy mã đặt bàn hoặc mã hóa đơn.
  return {
    loai: "khong_xac_dinh",
    ma: null,
  };
};

// ======================================================
// 5. TIẾP NHẬN VÀ XỬ LÝ WEBHOOK TỪ SEPAY
// ======================================================

const nhanWebhookSepay = async (req, res) => {
  // --------------------------------------------------
  // 5.1. Ghi nhận thông tin cơ bản của webhook
  // --------------------------------------------------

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

  // --------------------------------------------------
  // 5.2. Kiểm tra cấu hình API Key
  // --------------------------------------------------

  if (!process.env.SEPAY_API_KEY) {
    console.error("Thiếu SEPAY_API_KEY trong .env.");

    return res.status(500).json({
      success: false,
      message: "Máy chủ chưa cấu hình webhook.",
    });
  }

  // --------------------------------------------------
  // 5.3. Xác thực request từ SePay
  // --------------------------------------------------

  if (!apiKeyHopLe(req)) {
    console.error("[SePay webhook] API Key không hợp lệ.");

    return res.status(401).json({
      success: false,
      message: "Unauthorized",
    });
  }

  // --------------------------------------------------
  // 5.4. Lấy dữ liệu giao dịch
  // --------------------------------------------------

  const giaoDich = req.body || {};

  // Chỉ xử lý giao dịch tiền vào.
  if (giaoDich.transferType !== "in") {
    return res.status(200).json({
      success: true,
      message: "Bỏ qua giao dịch không phải tiền vào.",
    });
  }

  // --------------------------------------------------
  // 5.5. Kiểm tra ID và số tiền giao dịch
  // --------------------------------------------------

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
    // --------------------------------------------------
    // 5.6. Phân loại giao dịch theo mã chuyển khoản
    // --------------------------------------------------

    const phanLoai = phanLoaiGiaoDich(giaoDich);

    console.log(
      "[SePay webhook] Phân loại:",
      phanLoai.loai,
      phanLoai.ma || ""
    );

    // ==================================================
    // 6. XỬ LÝ THANH TOÁN TIỀN CỌC ĐẶT BÀN
    // ==================================================

    if (phanLoai.loai === "dat_ban") {
      // 6.1. Ghi nhận và đối soát giao dịch tiền cọc.

      const ketQua =
        await datBanModel.ghiNhanThanhToanCoc(giaoDich);

      // 6.2. Ghi log kết quả xử lý.

      console.log(
        "[SePay webhook] Kết quả đặt cọc:",
        ketQua.trung
          ? "Giao dịch đã xử lý trước đó"
          : ketQua.ketQua,
        ketQua.maDatBan || ""
      );

      // 6.3. Gửi thông báo nếu giao dịch chưa được xử lý trước đó.

      if (!ketQua.trung) {
        await guiThongBao(ketQua);
      }

      // 6.4. Phản hồi SePay.

      return res.status(200).json({
        success: true,
        message: "Đã tiếp nhận giao dịch đặt cọc.",
      });
    }

    // ==================================================
    // 7. XỬ LÝ THANH TOÁN HÓA ĐƠN
    // ==================================================

    if (phanLoai.loai === "hoa_don") {
      // 7.1. Ghi nhận giao dịch thanh toán hóa đơn.

      const ketQua =
        await thanhToanModel.ghiNhanThanhToanSepay(
          giaoDich
        );

      // 7.2. Ghi log kết quả xử lý.

      console.log(
        "[SePay webhook] Kết quả thanh toán hóa đơn:",
        ketQua.trung
          ? "Giao dịch đã xử lý trước đó"
          : "Thành công",
        ketQua.maHoaDon || phanLoai.ma,
        ketQua.sepayId || id
      );

      // 7.3. Phản hồi SePay.

      return res.status(200).json({
        success: true,
        message: ketQua.trung
          ? "Giao dịch đã được xử lý trước đó."
          : "Thanh toán hóa đơn thành công.",
      });
    }

    // ==================================================
    // 8. XỬ LÝ GIAO DỊCH KHÔNG XÁC ĐỊNH
    // ==================================================

    // Không tìm thấy mã đặt bàn hoặc mã hóa đơn.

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
    // ==================================================
    // 9. XỬ LÝ LỖI TRONG QUÁ TRÌNH TIẾP NHẬN WEBHOOK
    // ==================================================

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

// ======================================================
// 10. EXPORT CONTROLLER
// ======================================================

module.exports = {
  nhanWebhookSepay,
};