const crypto = require("crypto");
const datBanModel = require("../models/datBanModel");
const thongBaoModel = require("../models/thongBaoModel");

// =============================================
// XÁC THỰC API KEY
// =============================================
// SePay gửi header: Authorization: Apikey <API_KEY>
// Đặt cùng giá trị này trong .env (SEPAY_API_KEY) và trên SePay.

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
// THÔNG BÁO CHO NHÀ HÀNG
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
    // Lưu ý: nếu cột "loai" của bảng thông báo là ENUM thì cần
    // thêm 2 giá trị 'dat_coc_thanh_cong' và 'dat_coc_can_xu_ly'.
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
// NHẬN WEBHOOK TỪ SEPAY
// =============================================
// SePay chỉ coi là thành công khi nhận HTTP 200/201 kèm
// đúng body {"success": true} trong 30 giây.

const nhanWebhookSepay = async (req, res) => {
  // Ghi log mỗi lần SePay gọi tới (không in API Key) để dễ kiểm tra.
  console.log(
    "[SePay webhook] Nhận request:",
    JSON.stringify({
      id: req.body?.id,
      loai: req.body?.transferType,
      so_tien: req.body?.transferAmount,
      noi_dung: req.body?.content,
      co_header_xac_thuc: Boolean(req.headers.authorization),
    })
  );

  if (!process.env.SEPAY_API_KEY) {
    console.error("Thiếu SEPAY_API_KEY trong .env, từ chối webhook.");

    return res.status(500).json({
      success: false,
      message: "Máy chủ chưa cấu hình webhook.",
    });
  }

  if (!apiKeyHopLe(req)) {
    console.error(
      "[SePay webhook] Sai API Key: SEPAY_API_KEY trong .env khác với key nhập trên SePay."
    );

    return res.status(401).json({
      success: false,
      message: "Unauthorized",
    });
  }

  const giaoDich = req.body || {};

  // Chỉ quan tâm giao dịch tiền vào.
  if (giaoDich.transferType !== "in") {
    return res.status(200).json({ success: true });
  }

  const id = Number(giaoDich.id);
  const soTien = Number(giaoDich.transferAmount);

  if (
    !Number.isInteger(id) ||
    !Number.isInteger(soTien) ||
    soTien <= 0
  ) {
    return res.status(400).json({
      success: false,
      message: "Dữ liệu giao dịch không hợp lệ.",
    });
  }

  try {
    const ketQua = await datBanModel.ghiNhanThanhToanCoc(giaoDich);

    // Giao dịch đã xử lý trước đó: vẫn trả OK để SePay không gọi lại.
    console.log(
      "[SePay webhook] Kết quả:",
      ketQua.trung ? "giao dịch đã xử lý trước đó" : ketQua.ketQua,
      ketQua.maDatBan || ""
    );

    if (!ketQua.trung) {
      await guiThongBao(ketQua);
    }

    return res.status(200).json({ success: true });
  } catch (error) {
    // Trả lỗi để SePay tự động gọi lại sau.
    console.error("Lỗi xử lý webhook SePay:", error);

    return res.status(500).json({
      success: false,
      message: "Lỗi xử lý giao dịch.",
    });
  }
};

module.exports = {
  nhanWebhookSepay,
};