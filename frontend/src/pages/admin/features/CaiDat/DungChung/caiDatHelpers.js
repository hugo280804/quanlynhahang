
import { API_URL } from "./caiDatApi";

export const layDuLieu = (response) =>
  response?.settings || response?.data || response?.result || response || {};

export const layDanhSach = (...values) =>
  values.find(Array.isArray) || [];

export const layLoi = (error) =>
  error?.message || "Đã xảy ra lỗi. Vui lòng thử lại.";

export const dinhDangNgay = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleString("vi-VN");
};

export const dinhDangTien = (value) =>
  Number(value || 0).toLocaleString("vi-VN") + " ₫";

export const layLogoUrl = (logo) => {
  if (!logo) return "";

  if (/^(https?:\/\/|blob:|data:)/i.test(logo)) {
    return logo;
  }

  const baseUrl = API_URL.replace(/\/api\/cai-dat$/, "");

  return `${baseUrl}${logo.startsWith("/") ? "" : "/"}${logo}`;
};

export const tenThongBao = (item) => {
  const names = {
    don_hang_moi: "Đơn hàng mới",
    dat_ban_moi: "Đặt bàn mới",
    don_hang_hoan_thanh: "Đơn hàng hoàn thành",
    nguyen_lieu_sap_het: "Nguyên liệu sắp hết",
  };

  return (
    item.ten ||
    item.tieu_de ||
    names[item.ma_thong_bao] ||
    item.ma_thong_bao ||
    "Thông báo hệ thống"
  );
};

export const moTaThongBao = (item) => {
  const descriptions = {
    don_hang_moi: "Thông báo khi nhà hàng nhận được đơn hàng mới.",
    dat_ban_moi: "Thông báo khi có khách hàng đặt bàn mới.",
    don_hang_hoan_thanh: "Thông báo khi đơn hàng hoàn thành.",
    nguyen_lieu_sap_het: "Thông báo khi nguyên liệu trong kho sắp hết.",
  };

  return (
    item.mo_ta ||
    descriptions[item.ma_thong_bao] ||
    "Cấu hình nhận thông báo hệ thống."
  );
};
