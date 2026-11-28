
import axios from "axios";

// ======================================
// CẤU HÌNH API
// ======================================
const SERVER_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

const API_URL = SERVER_URL.endsWith("/api")
  ? SERVER_URL
  : `${SERVER_URL}/api`;

const DAT_BAN_URL = `${API_URL}/dat-ban`;

// ======================================
// LẤY LỊCH SỬ ĐẶT BÀN CỦA KHÁCH HÀNG
// ======================================
export const layLichSuDatBan = async () => {
  const token = sessionStorage.getItem("token_khach_hang");

  if (!token) {
    const error = new Error(
      "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại."
    );
    error.code = "NO_TOKEN";
    throw error;
  }

  try {
    const response = await axios.get(`${DAT_BAN_URL}/lich-su`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const body = response.data;

    if (body?.success === false) {
      throw new Error(
        body.message || "Không thể tải lịch sử đặt bàn."
      );
    }

    const raw = body?.data ?? body;

    if (Array.isArray(raw)) {
      return raw;
    }

    if (Array.isArray(raw?.data)) {
      return raw.data;
    }

    return [];
  } catch (error) {
    console.error(
      "Lỗi tải lịch sử đặt bàn:",
      error.response?.data || error
    );
    throw error;
  }
};

// ======================================
// TRA CỨU ĐẶT BÀN BẰNG SỐ ĐIỆN THOẠI
// ======================================
export const traCuuDatBanTheoSoDienThoai = async (soDienThoai) => {
  const sdt = String(soDienThoai || "").replace(/\D/g, "");

  if (!/^\d{9,11}$/.test(sdt)) {
    throw new Error("Số điện thoại không hợp lệ.");
  }

  try {
    const response = await axios.post(
      `${DAT_BAN_URL}/tra-cuu`,
      {
        so_dien_thoai: sdt,
      },
      {
        headers: {
          "Content-Type": "application/json",
        },
      }
    );

    const body = response.data;

    if (body?.success === false) {
      throw new Error(
        body.message || "Không thể tra cứu đơn đặt bàn."
      );
    }

    console.log("Kết quả tra cứu đặt bàn:", body);

    return Array.isArray(body?.data) ? body.data : [];
  } catch (error) {
    console.error(
      "Lỗi tra cứu đặt bàn:",
      error.response?.data || error
    );

    throw new Error(
      error.response?.data?.message ||
        error.message ||
        "Không thể tra cứu đơn đặt bàn."
    );
  }
};

// ======================================
// EXPORT MẶC ĐỊNH
// ======================================
const lichSuDatBanService = {
  layLichSuDatBan,
  traCuuDatBanTheoSoDienThoai,
};

export default lichSuDatBanService;
