// Hằng số, hàm xử lý và component phụ dùng cho màn hình Gọi món

export const formatMoney = (value) => Number(value || 0).toLocaleString("vi-VN") + " ₫";

const API_IMAGE_URL = "http://localhost:5000/uploads/";
export const getImageUrl = (image) => {
  if (!image) return "";
  return image.startsWith("http") ? image : `${API_IMAGE_URL}${image}`;
};

export const getOrderItems = (order) => (Array.isArray(order?.chi_tiet) ? order.chi_tiet : []);

// Tổng hợp tình trạng món của một đơn gọi món để hiện trên bàn.
// Combo thì tính theo món thành phần (nếu có).
export const getTableOrderInfo = (order) => {
  if (!order) return null;
  const all = getOrderItems(order).filter((i) => i.trang_thai !== "da_huy");
  const leaf = all.filter((i) => !all.some((c) => Number(c.combo_cha_id) === Number(i.id)));
  const count = (st) =>
    leaf.filter((i) => i.trang_thai === st).reduce((sum, i) => sum + Number(i.so_luong || 0), 0);

  return {
    unsent: count("chua_gui"),
    waiting: count("cho_che_bien"),
    cooking: count("dang_che_bien"),
    ready: count("hoan_thanh"), // bếp đã xong, chờ mang ra
    served: count("da_phuc_vu"),
  };
};

// ===== ĐƠN ĐẶT BÀN =====
export const BOOKING_ACTIVE = [ "da_xac_nhan"];
export const SEATED_KEY = "dat_ban_da_nhan_ban";
export const BOOKING_LINK_KEY = "dat_ban_theo_don"; // { [idDonGoiMon]: idDonDatBan }

// Món khách đặt trước nằm trong chi tiết đơn đặt bàn
export const getBookingItems = (detail) => {
  const d = detail?.data || detail;
  const list = d?.chi_tiet || d?.chiTiet || d?.danh_sach_mon || [];
  return Array.isArray(list) ? list : [];
};
export const getItemName = (i) => i.ten_mon || i.ten_combo || i.ten || "Món ăn";

export const parseTime = (v) => {
  if (!v) return null;
  const d = new Date(String(v).replace(" ", "T"));
  return Number.isNaN(d.getTime()) ? null : d;
};

export const formatHM = (d) => d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });

export const formatElapsedTime = (startTime, currentTime = Date.now()) => {
  const start = parseTime(startTime);

  if (!start) return "";

  const elapsedMinutes = Math.max(
    0,
    Math.floor((currentTime - start.getTime()) / 60000)
  );

  const hours = Math.floor(elapsedMinutes / 60);
  const minutes = elapsedMinutes % 60;

  if (hours > 0) {
    return `${hours} giờ ${minutes} phút`;
  }

  return `${minutes} phút`;
};

// Lấy đơn đặt gần nhất chưa quá 60 phút so với giờ hẹn
export const pickNextBooking = (list = []) => {
  const now = Date.now();
  return list.find((b) => (b._t.getTime() - now) / 60000 >= -60) || null;
};

// Màu / nhãn của đơn đặt trên bàn
export const getBookingTone = (b) => {
  const diff = Math.round((b._t.getTime() - Date.now()) / 60000);
  if (diff < -15)
    return { key: "late", text: `Trễ ${-diff} phút`, box: "border-red-300 bg-red-50 text-red-800" };
  if (diff <= 60)
    return {
      key: "soon",
      text: diff <= 0 ? "Đến giờ" : `Còn ${diff} phút`,
      box: "border-orange-300 bg-orange-50 text-orange-900",
    };
  return { key: "normal", text: "", box: "border-blue-200 bg-blue-50 text-blue-900" };
};

export const getTableStatus = (table) => {
  if (table.trang_thai === "bao_tri")
    return { key: "bao_tri", label: "Bảo trì", dot: "bg-gray-400", box: "border-gray-200 bg-gray-50 text-gray-400" };
  if (table.don_id || table.trang_thai === "dang_phuc_vu")
    return { key: "dang_phuc_vu", label: "Đang phục vụ", dot: "bg-amber-500", box: "border-amber-300 bg-amber-50 text-amber-900" };
  if (table.trang_thai === "da_dat")
    return { key: "da_dat", label: "Đã đặt", dot: "bg-blue-500", box: "border-blue-200 bg-blue-50 text-blue-800" };
  return { key: "trong", label: "Trống", dot: "bg-emerald-500", box: "border-emerald-200 bg-emerald-50 text-emerald-800" };
};

export const ITEM_STATUS = {
  chua_gui: ["Chưa gửi bếp", "bg-amber-50 text-amber-700"],
  cho_che_bien: ["Chờ chế biến", "bg-sky-50 text-sky-700"],
  dang_che_bien: ["Đang chế biến", "bg-blue-50 text-blue-700"],
  hoan_thanh: ["Đã hoàn thành", "bg-emerald-50 text-emerald-700"],
  da_phuc_vu: ["Đã phục vụ", "bg-emerald-50 text-emerald-700"],
  da_huy: ["Đã hủy", "bg-red-50 text-red-600"],
};

export const btnPrimary =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-[#5c4033] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#493126] disabled:cursor-not-allowed disabled:opacity-50";
export const btnGhost =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-[#e5d8c7] bg-white px-3 py-2 text-sm font-semibold text-[#654b3a] transition hover:bg-[#f8f1e7] disabled:cursor-not-allowed disabled:opacity-50";
export const inputStyle =
  "w-full rounded-xl border border-[#e7dccd] bg-white px-3.5 py-2.5 text-sm text-[#46352b] outline-none transition placeholder:text-[#b1a08f] focus:border-[#a67c52] focus:ring-4 focus:ring-[#c8a97e]/15";

export function PanelHeader({ title, hint, right }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-[#eee5da] px-4 py-3">
      <div className="min-w-0">
        <h2 className="text-sm font-bold text-[#5c4033]">{title}</h2>
        {hint && <p className="truncate text-[11px] text-[#a18b77]">{hint}</p>}
      </div>
      {right}
    </div>
  );
}

export function Thumb({ src, alt, fallback }) {
  return (
    <div className="relative aspect-[4/3] overflow-hidden bg-[#f4ebdf]">
      <div className="absolute inset-0 flex items-center justify-center text-3xl">{fallback}</div>
      {src && (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          onError={(e) => (e.currentTarget.style.display = "none")}
          className="relative z-10 h-full w-full object-cover"
        />
      )}
    </div>
  );
}

export const panel = "overflow-hidden rounded-2xl border border-[#e8dfd3] bg-[#fffdf9] shadow-sm";

export const chip = (active) =>
  `shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
    active
      ? "bg-[#5c4033] text-white"
      : "border border-[#e8dfd3] bg-white text-[#806c59] hover:bg-[#f8f1e7]"
  }`;