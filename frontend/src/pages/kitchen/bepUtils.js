import { FiClock, FiZap, FiCheckCircle } from "react-icons/fi";

export const BOOKING_ACTIVE = ["da_xac_nhan", "hoan_thanh"];

export const TRANG_THAI = {
  CHO: "cho_che_bien",
  DANG_LAM: "dang_che_bien",
  HOAN_THANH: "hoan_thanh",
};

export const TRANG_THAI_HOP_LE = [
  TRANG_THAI.CHO,
  TRANG_THAI.DANG_LAM,
  TRANG_THAI.HOAN_THANH,
];

export const API_COLUMNS = [
  { key: TRANG_THAI.CHO, title: "Chờ chế biến", description: "Món mới chuyển xuống bếp", icon: FiClock, color: "amber" },
  { key: TRANG_THAI.DANG_LAM, title: "Đang chế biến", description: "Các món đang được thực hiện", icon: FiZap, color: "blue" },
  { key: TRANG_THAI.HOAN_THANH, title: "Hoàn thành", description: "Món đã sẵn sàng phục vụ", icon: FiCheckCircle, color: "emerald" },
];

export const STATUS_CHIPS = [
  { key: "all", label: "Tất cả" },
  { key: TRANG_THAI.CHO, label: "Chờ chế biến", dot: "bg-amber-500" },
  { key: TRANG_THAI.DANG_LAM, label: "Đang chế biến", dot: "bg-blue-500" },
  { key: TRANG_THAI.HOAN_THANH, label: "Hoàn thành", dot: "bg-emerald-500" },
];

export const DATE_PRESETS = [
  { key: "today", label: "Hôm nay" },
  { key: "yesterday", label: "Hôm qua" },
  { key: "7days", label: "7 ngày qua" },
  { key: "all", label: "Tất cả" },
  { key: "custom", label: "Chọn ngày" },
];

/* ---------- API response helpers ---------- */
export const unwrapArray = (response) => {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.data?.data)) return response.data.data;
  if (Array.isArray(response?.data?.rows)) return response.data.rows;
  if (Array.isArray(response?.rows)) return response.rows;
  return [];
};

export const getValue = (object, keys, fallback = "") => {
  for (const key of keys) {
    if (object?.[key] !== undefined && object?.[key] !== null) return object[key];
  }
  return fallback;
};

/* ---------- Date helpers ---------- */
export const parseDate = (value) => {
  if (!value) return null;
  const date = new Date(String(value).replace(" ", "T"));
  return Number.isNaN(date.getTime()) ? null : date;
};

export const startOfDay = (date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate());

export const toInputDate = (date) => {
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${mm}-${dd}`;
};

// Trả về { start, end } (end không bao gồm) hoặc null nếu không lọc ngày
export const getDateRange = (preset, from, to) => {
  const today = startOfDay(new Date());
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

  if (preset === "today") return { start: today, end: addDays(today, 1) };
  if (preset === "yesterday") return { start: addDays(today, -1), end: today };
  if (preset === "7days") return { start: addDays(today, -6), end: addDays(today, 1) };

  if (preset === "custom") {
    const start = from ? parseDate(`${from}T00:00:00`) : null;
    const endBase = to ? parseDate(`${to}T00:00:00`) : start;
    if (!start && !endBase) return null;
    const s = start || endBase;
    const e = endBase || start;
    const [a, b] = s <= e ? [s, e] : [e, s];
    return { start: startOfDay(a), end: addDays(startOfDay(b), 1) };
  }

  return null;
};

// Món/đơn không có thời gian vẫn được giữ lại để bếp không bỏ sót
export const inDateRange = (value, range) => {
  if (!range) return true;
  const date = parseDate(value);
  if (!date) return true;
  return date >= range.start && date < range.end;
};

export const formatTime = (value) => {
  if (!value) return "--:--";
  const date = parseDate(value);
  if (!date) return String(value);
  return date.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
};

export const formatDate = () =>
  new Date().toLocaleDateString("vi-VN", {
    weekday: "long", day: "2-digit", month: "2-digit", year: "numeric",
  });

export const formatBookingDate = (value) => {
  const date = parseDate(value);
  return date
    ? date.toLocaleDateString("vi-VN", { weekday: "long", day: "2-digit", month: "2-digit", year: "numeric" })
    : "Chưa có ngày";
};

export const formatBookingDateTime = (value) => {
  const date = parseDate(value);
  return date
    ? `${date.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })} · ${date.toLocaleDateString("vi-VN")}`
    : "Chưa có thời gian";
};

export const formatElapsed = (value) => {
  const date = parseDate(value);
  if (!date) return "";
  const minutes = Math.max(0, Math.floor((Date.now() - date.getTime()) / 60000));
  if (minutes < 1) return "Vừa gọi";
  if (minutes < 60) return `${minutes} phút`;
  return `${Math.floor(minutes / 60)} giờ ${minutes % 60} phút`;
};

/* ---------- Đơn gọi món tại bàn ---------- */
export const normalizeStatus = (status) => {
  const value = String(status || "").toLowerCase().trim();
  if (["dang_che_bien", "dang_nau", "processing"].includes(value)) return TRANG_THAI.DANG_LAM;
  if (["hoan_thanh", "da_hoan_thanh", "completed", "done"].includes(value)) return TRANG_THAI.HOAN_THANH;
  if (["cho_che_bien", "cho_nau", "pending", "waiting"].includes(value)) return TRANG_THAI.CHO;
  return value;
};

const normalizeDish = (item, order = {}) => {
  const id = getValue(item, ["chi_tiet_id", "id_chi_tiet", "chi_tiet_goi_mon_id", "mon_goi_id", "ct_id", "id"]);
  const status = normalizeStatus(
    getValue(item, ["trang_thai", "trang_thai_mon", "trang_thai_che_bien", "trang_thai_bep"])
  );

  return {
    ...item,
    _idMon: id,
    _idDon: getValue(item, ["don_id", "id_don", "don_goi_mon_id", "id_don_hang"],
      getValue(order, ["don_id", "id_don", "id_don_hang", "id"])),
    _maDon: getValue(item, ["ma_don", "ma_don_hang", "ma_phieu"],
      getValue(order, ["ma_don", "ma_don_hang", "ma_phieu"], "")),
    _tenMon: getValue(item, ["ten_mon", "ten_mon_an", "ten", "ten_san_pham"], "Món ăn"),
    _soLuong: Number(getValue(item, ["so_luong", "sl", "quantity"], 1)),
    _ghiChu: getValue(item, ["ghi_chu", "ghi_chu_mon", "yeu_cau", "note"]),
    _trangThai: status,
    _ban: getValue(item, ["ten_ban", "so_ban", "ma_ban", "ban"],
      getValue(order, ["ten_ban", "so_ban", "ma_ban"], "Chưa rõ bàn")),
    _khuVuc: getValue(item, ["ten_khu_vuc", "khu_vuc", "ten_khu"],
      getValue(order, ["ten_khu_vuc", "khu_vuc"], "")),
    _soKhach: getValue(item, ["so_khach", "so_nguoi"], getValue(order, ["so_khach", "so_nguoi"], "")),
    _thoiGian: getValue(item, ["gio_chuyen_bep", "ngay_tao", "thoi_gian_goi", "created_at", "ngay_dat", "gio_mo"],
      getValue(order, ["gio_chuyen_bep", "gio_mo", "ngay_tao", "created_at", "ngay_dat"], "")),
  };
};

export const normalizeResponse = (response) => {
  const raw = unwrapArray(response);
  const result = [];

  raw.forEach((item) => {
    const nested = getValue(item, ["chi_tiet", "chi_tiet_goi_mon", "mon_an", "danh_sach_mon", "items"]);
    if (Array.isArray(nested)) {
      nested.forEach((dish) => {
        const normalized = normalizeDish(dish, item);
        if (normalized._trangThai) result.push(normalized);
      });
    } else {
      const normalized = normalizeDish(item);
      if (normalized._trangThai) result.push(normalized);
    }
  });

  return result;
};

export const getOrderKey = (dish) =>
  String(dish._idDon || dish._maDon || `${dish._ban}-${dish._thoiGian || "unknown"}`);

export const groupOrders = (dishes, direction = "asc") => {
  const groups = new Map();

  dishes.forEach((dish) => {
    const key = getOrderKey(dish);
    if (!groups.has(key)) {
      groups.set(key, {
        key,
        idDon: dish._idDon,
        maDon: dish._maDon,
        ban: dish._ban,
        khuVuc: dish._khuVuc,
        soKhach: dish._soKhach,
        thoiGian: dish._thoiGian,
        items: [],
      });
    }
    groups.get(key).items.push(dish);
  });

  const sign = direction === "desc" ? -1 : 1;
  return Array.from(groups.values()).sort(
    (a, b) => sign * ((parseDate(a.thoiGian)?.getTime() || 0) - (parseDate(b.thoiGian)?.getTime() || 0))
  );
};

/* ---------- Đơn đặt bàn có món đặt trước ---------- */
export const getBookingItems = (booking) => {
  const items = booking?.chi_tiet || booking?.chiTiet || booking?.danh_sach_mon || [];
  return Array.isArray(items) ? items : [];
};

export const getBookingItemName = (item) =>
  item?.ten_mon || item?.ten_combo || item?.ten || "Món đặt trước";

export const getBookingItemId = (item) => item?.id ?? item?.chi_tiet_dat_ban_id;

// Trạng thái bếp của cả đơn đặt bàn, suy ra từ các món
export const getBookingKitchenStatus = (booking) => {
  const statuses = getBookingItems(booking)
    .map((item) => item.trang_thai || TRANG_THAI.CHO)
    .filter((s) => TRANG_THAI_HOP_LE.includes(s));

  if (statuses.length === 0) return TRANG_THAI.HOAN_THANH;
  if (statuses.every((s) => s === TRANG_THAI.HOAN_THANH)) return TRANG_THAI.HOAN_THANH;
  if (statuses.some((s) => s === TRANG_THAI.DANG_LAM || s === TRANG_THAI.HOAN_THANH)) return TRANG_THAI.DANG_LAM;
  return TRANG_THAI.CHO;
};