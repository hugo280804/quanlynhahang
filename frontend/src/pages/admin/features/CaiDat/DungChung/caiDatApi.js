
const SERVER_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

export const API_URL = SERVER_URL.endsWith("/api")
  ? `${SERVER_URL}/cai-dat`
  : `${SERVER_URL}/api/cai-dat`;

export const getToken = () => sessionStorage.getItem("token");

export async function apiRequest(path = "", options = {}) {
  const token = getToken();

  const headers = {
    ...(options.body instanceof FormData
      ? {}
      : { "Content-Type": "application/json" }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });

  const contentType = response.headers.get("content-type") || "";
  let data = null;

  if (contentType.includes("application/json")) {
    data = await response.json();
  } else {
    data = await response.text();
  }

  if (!response.ok || data?.success === false) {
  console.error("API ERROR:", {
    status: response.status,
    response: data,
  });

  throw new Error(
    data?.message ||
    data?.error ||
    (typeof data === "string" ? data : "") ||
    `Yêu cầu thất bại (${response.status})`
  );
}

  return data;
}
