const BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

const API_URL = BASE_URL.endsWith("/api") ? BASE_URL : `${BASE_URL}/api`;

// Backend gắn route kho tại /api/khonguyenlieu (khai báo SAU API_URL)
const KHO_URL = `${API_URL}/khonguyenlieu`;


async function request(path, { method = "GET", body } = {}) {
  const url = `${KHO_URL}${path.startsWith("/") ? path : `/${path}`}`;

  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (res.status === 204) return null;

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    console.error("API KHO ERROR:", {
      url,
      method,
      status: res.status,
      response: data,
      requestBody: body,
    });

    throw new Error(
      data.message || data.error || `Lỗi API: ${res.status}`
    );
  }

  if (
    data &&
    !Array.isArray(data) &&
    typeof data === "object" &&
    "data" in data
  ) {
    return data.data;
  }

  return data;
}

export const api = {
  get: (p) => request(p),
  post: (p, body) => request(p, { method: "POST", body }),
  put: (p, body) => request(p, { method: "PUT", body }),
  del: (p) => request(p, { method: "DELETE" }),
};

export const fmt = (n) => Number(n ?? 0).toLocaleString("vi-VN");

export const LY_DO = {
  che_bien: "Chế biến",
  hu_hong: "Hư hỏng",
  het_han: "Hết hạn",
  dieu_chinh: "Điều chỉnh",
  khac: "Khác",
};
