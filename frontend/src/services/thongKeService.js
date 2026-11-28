
const SERVER_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

const API_URL = SERVER_URL.endsWith("/api")
  ? SERVER_URL
  : `${SERVER_URL}/api`;

// ==============================
// LẤY DỮ LIỆU THỐNG KÊ
// ==============================
export const getThongKe = async (tuNgay, denNgay) => {
  const token = sessionStorage.getItem("token");

  if (!token) {
    throw new Error("Vui lòng đăng nhập tài khoản nhân viên.");
  }

  const params = new URLSearchParams({
    tu_ngay: tuNgay,
    den_ngay: denNgay,
  });

  const response = await fetch(
    `${API_URL}/thong-ke?${params.toString()}`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    }
  );

  const result = await response.json().catch(() => ({}));

  if (!response.ok || result.success === false) {
    throw new Error(
      result.message || "Không thể tải dữ liệu thống kê."
    );
  }

  return result.data;
};

export default {
  getThongKe,
};
