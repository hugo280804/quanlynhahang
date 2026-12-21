const SERVER_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

const API_URL = SERVER_URL.endsWith("/api")
  ? SERVER_URL
  : `${SERVER_URL}/api`;
export const layLichSuDatBan = async () => {
  const token = sessionStorage.getItem("token_khach_hang");
  const khachHangRaw = sessionStorage.getItem("khach_hang");

  if (!token || !khachHangRaw) {
    throw new Error("Vui lòng đăng nhập để xem lịch sử đặt bàn.");
  }

  let khachHang;

  try {
    khachHang = JSON.parse(khachHangRaw);
  } catch {
    throw new Error(
      "Thông tin khách hàng không hợp lệ. Vui lòng đăng nhập lại."
    );
  }

  const khachHangId =
    khachHang.id ??
    khachHang.khach_hang_id ??
    khachHang.khachHangId;

  if (
    !khachHangId ||
    !Number.isInteger(Number(khachHangId)) ||
    Number(khachHangId) < 1
  ) {
    throw new Error(
      "Không tìm thấy ID khách hàng. Vui lòng đăng nhập lại."
    );
  }

  let response;

  try {
    response = await fetch(
  `${API_URL}/dat-ban/khach-hang/${Number(khachHangId)}`,
  {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
  }
);
  } catch {
    throw new Error("Không thể kết nối máy chủ. Vui lòng thử lại.");
  }

  const result = await response.json().catch(() => ({}));

  if (!response.ok || result.success === false) {
    throw new Error(
      result.message || "Không thể tải lịch sử đặt bàn."
    );
  }

  const data = result.data;

  return Array.isArray(data)
    ? data
    : Array.isArray(data?.datBan)
      ? data.datBan
      : Array.isArray(data?.lichSu)
        ? data.lichSu
        : [];
};
// Lấy danh sách đặt bàn dành cho nhân viên
export const layDanhSachDatBan = async () => {
  const token = sessionStorage.getItem("token");

  if (!token) {
    throw new Error("Vui lòng đăng nhập tài khoản nhân viên.");
  }

  const response = await fetch(`${API_URL}/dat-ban`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
  });

  const result = await response.json().catch(() => ({}));

  if (!response.ok || result.success === false) {
    throw new Error(result.message || "Không thể tải danh sách đặt bàn.");
  }

  const data = result.data;

  return Array.isArray(data)
    ? data
    : Array.isArray(data?.datBan)
      ? data.datBan
      : [];
};

// Lấy chi tiết đặt bàn
export const layChiTietDatBan = async (id) => {
  const token = sessionStorage.getItem("token");

  const response = await fetch(`${API_URL}/dat-ban/${id}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
  });

  const result = await response.json().catch(() => ({}));

  if (!response.ok || result.success === false) {
    throw new Error(result.message || "Không thể tải chi tiết đặt bàn.");
  }

  return result.data;
};

// Cập nhật trạng thái đặt bàn
export const capNhatTrangThaiDatBan = async (id, trangThai) => {
  const token = sessionStorage.getItem("token");

  const response = await fetch(`${API_URL}/dat-ban/${id}/trang-thai`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      trang_thai: trangThai,
    }),
  });

  const result = await response.json().catch(() => ({}));

  if (!response.ok || result.success === false) {
    throw new Error(result.message || "Không thể cập nhật trạng thái.");
  }

  return result;
};
// Tra cứu đơn đặt bàn bằng số điện thoại
// Xóa nhiều đặt bàn đã chọn
export const xoaNhieuDatBan = async (ids) => {
  const token = sessionStorage.getItem("token");

  if (!token) {
    throw new Error("Vui lòng đăng nhập tài khoản nhân viên.");
  }

  if (!Array.isArray(ids) || ids.length === 0) {
    throw new Error("Vui lòng chọn ít nhất một đặt bàn.");
  }

  const response = await fetch(`${API_URL}/dat-ban/xoa-nhieu`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ ids }),
  });

  const result = await response.json().catch(() => ({}));

  if (!response.ok || result.success === false) {
    throw new Error(result.message || "Không thể xóa đặt bàn.");
  }

  return result;
};
export default {
  layLichSuDatBan,
  layDanhSachDatBan,
  layChiTietDatBan,
  capNhatTrangThaiDatBan,
  xoaNhieuDatBan,

};