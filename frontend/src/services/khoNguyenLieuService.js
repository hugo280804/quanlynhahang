
const BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

const API_URL = BASE_URL.endsWith("/api")
  ? BASE_URL
  : `${BASE_URL}/api`;

// Đường dẫn phải khớp với server.js
const KHO_URL = `${API_URL}/khonguyenlieu`;

async function request(path, { method = "GET", body } = {}) {
  const url = `${KHO_URL}${path.startsWith("/") ? path : `/${path}`}`;

  const res = await fetch(url, {
    method,
    headers: {
      "Content-Type": "application/json",
    },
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
  get: (path) => request(path),
  post: (path, body) => request(path, { method: "POST", body }),
  put: (path, body) => request(path, { method: "PUT", body }),
  del: (path) => request(path, { method: "DELETE" }),
};

export const fmt = (n) =>
  Number(n ?? 0).toLocaleString("vi-VN");

export const LY_DO = {
  che_bien: "Chế biến",
  hu_hong: "Hư hỏng",
  het_han: "Hết hạn",
  dieu_chinh: "Điều chỉnh",
  khac: "Khác",
};
