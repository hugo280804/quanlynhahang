
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { useLocation, useNavigate } from "react-router-dom";

import {
  FiSearch,
  FiRefreshCw,
  FiShoppingBag,
  FiClock,
  FiCheckCircle,
  FiChevronRight,
  FiMapPin,
  FiUsers,
  FiClipboard,
  FiCoffee,
  FiAlertCircle,
  FiX,
  FiEye,
  FiActivity,
  FiArrowDown,
  FiArrowUp,
  FiRotateCcw,
  FiCalendar,
} from "react-icons/fi";

import staffApi from "../../services/staffApi";

/* ======================================================
   HELPERS
====================================================== */

const money = (value) =>
  Number(value || 0).toLocaleString("vi-VN") + " ₫";

const STATUSES = [
  { value: "all", label: "Tất cả đơn" },
  { value: "cho_che_bien", label: "Chờ chế biến" },
  { value: "dang_che_bien", label: "Đang chế biến" },
  { value: "hoan_thanh", label: "Hoàn thành" },
  { value: "da_phuc_vu", label: "Đã phục vụ" },
];

const DEFAULT_PRESET = "today";

const DATE_PRESETS = [
  { value: "today", label: "Hôm nay" },
  { value: "yesterday", label: "Hôm qua" },
  { value: "7days", label: "7 ngày qua" },
  { value: "all", label: "Tất cả" },
  { value: "custom", label: "Chọn ngày" },
];

const ITEM_STATUSES = [
  {
    value: "cho_che_bien",
    label: "Chờ chế biến",
    className: "bg-amber-50 text-amber-700 ring-amber-200",
    dot: "bg-amber-500",
  },
  {
    value: "dang_che_bien",
    label: "Đang chế biến",
    className: "bg-blue-50 text-blue-700 ring-blue-200",
    dot: "bg-blue-500",
  },
  {
    value: "hoan_thanh",
    label: "Hoàn thành",
    className: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    dot: "bg-emerald-500",
  },
  {
    value: "da_phuc_vu",
    label: "Đã phục vụ",
    className: "bg-stone-100 text-stone-600 ring-stone-200",
    dot: "bg-stone-400",
  },
  {
    value: "da_huy",
    label: "Đã hủy",
    className: "bg-red-50 text-red-700 ring-red-200",
    dot: "bg-red-500",
  },
];

const getItemStatus = (status) =>
  ITEM_STATUSES.find((item) => item.value === status) || {
    value: "khong_xac_dinh",
    label: "Chưa xác định",
    className: "bg-stone-100 text-stone-600 ring-stone-200",
    dot: "bg-stone-400",
  };

/* ======================================================
   LẤY DANH SÁCH MÓN CỦA ĐƠN
====================================================== */

const getOrderItems = (order) => [
  ...(Array.isArray(order?.chi_tiet)
    ? order.chi_tiet.map((item) => ({
        ...item,
        loai_chi_tiet: "goi_mon",
      }))
    : []),

  ...(Array.isArray(order?.mon_dat_truoc)
    ? order.mon_dat_truoc.map((item) => ({
        ...item,
        loai_chi_tiet: "dat_truoc",
      }))
    : []),
];

const getOrderProgress = (order) => {
  const items = getOrderItems(order).filter(
    (item) => item.trang_thai !== "da_huy"
  );

  if (!items.length) return 0;

  const completed = items.filter((item) =>
    ["hoan_thanh", "da_phuc_vu"].includes(item.trang_thai)
  ).length;

  return Math.round((completed / items.length) * 100);
};

/* ======================================================
   NGÀY GIỜ
====================================================== */

const DATE_KEYS = [
  "gio_mo",
  "ngay_tao",
  "created_at",
  "thoi_gian_tao",
  "thoi_gian_goi",
  "ngay_dat",
  "thoi_gian",
  "ngay",
];

const getOrderDate = (order) => {
  if (!order) return null;

  for (const key of DATE_KEYS) {
    if (order[key]) return order[key];
  }

  const sent = getOrderItems(order)
    .map((item) => item.gio_chuyen_bep)
    .filter(Boolean)
    .sort();

  if (sent.length) return sent[0];

  const found = Object.keys(order).find(
    (key) =>
      /ngay|date|time|thoi_gian|created/i.test(key) &&
      order[key] &&
      !Number.isNaN(
        new Date(
          String(order[key]).replace(" ", "T")
        ).getTime()
      )
  );

  return found ? order[found] : null;
};

const parseDate = (value) => {
  if (!value) return null;

  const date = new Date(
    String(value).replace(" ", "T")
  );

  return Number.isNaN(date.getTime()) ? null : date;
};

const addDays = (date, number) =>
  new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate() + number
  );

const startOfDay = (date) =>
  new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate()
  );

const getDateRange = (preset, from, to) => {
  const today = startOfDay(new Date());

  if (preset === "today") {
    return {
      start: today,
      end: addDays(today, 1),
    };
  }

  if (preset === "yesterday") {
    return {
      start: addDays(today, -1),
      end: today,
    };
  }

  if (preset === "7days") {
    return {
      start: addDays(today, -6),
      end: addDays(today, 1),
    };
  }

  if (preset === "custom") {
    const a = from
      ? parseDate(`${from}T00:00:00`)
      : null;

    const b = to
      ? parseDate(`${to}T00:00:00`)
      : a;

    if (!a && !b) return null;

    const first = a || b;
    const last = b || a;

    const [low, high] =
      first <= last
        ? [first, last]
        : [last, first];

    return {
      start: startOfDay(low),
      end: addDays(startOfDay(high), 1),
    };
  }

  return null;
};

const inDateRange = (value, range) => {
  if (!range) return true;

  const date = parseDate(value);

  if (!date) return false;

  return (
    date >= range.start &&
    date < range.end
  );
};

const formatTime = (value) => {
  const date = parseDate(value);

  return date
    ? date.toLocaleTimeString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";
};

const formatDay = (value) => {
  const date = parseDate(value);

  return date
    ? date.toLocaleDateString("vi-VN", {
        weekday: "long",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      })
    : "Chưa có ngày";
};

const formatDateTime = (value) => {
  const date = parseDate(value);

  return date
    ? `${formatTime(value)} · ${date.toLocaleDateString("vi-VN")}`
    : "";
};

/* ======================================================
   COMPONENT NHỎ
====================================================== */

function StatCard({
  icon: Icon,
  label,
  value,
  description,
  iconClass,
}) {
  return (
    <div className="rounded-2xl border border-[#e9dfd2] bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-stone-500">
            {label}
          </p>

          <p className="mt-2 text-3xl font-bold tracking-tight text-[#5c4033]">
            {value}
          </p>

          <p className="mt-2 text-xs text-stone-500">
            {description}
          </p>
        </div>

        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${iconClass}`}
        >
          <Icon size={21} />
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status }) {
  const config = getItemStatus(status);

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${config.className}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${config.dot}`}
      />
      {config.label}
    </span>
  );
}

const chipClass = (active) =>
  `shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
    active
      ? "border-[#5c4033] bg-[#5c4033] text-white"
      : "border-[#e3d6c6] bg-white text-[#79563d] hover:bg-[#f8f1e7]"
  }`;

/* ======================================================
   TRANG QUẢN LÝ ĐƠN HÀNG
====================================================== */

export default function QuanLyDonHang() {
  const location = useLocation();
  const navigate = useNavigate();

  // Dùng để cuộn đến phần chi tiết đơn hàng
  const detailRef = useRef(null);

  const [orders, setOrders] = useState([]);
  const [selected, setSelected] = useState(null);

  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [servingItemId, setServingItemId] = useState(null);

  /* ==================================================
     BỘ LỌC
  ================================================== */

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  // Mặc định luôn là hôm nay khi vào trang bình thường
  const [datePreset, setDatePreset] = useState(
    DEFAULT_PRESET
  );

  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const [sortDir, setSortDir] = useState("desc");

  /* ==================================================
     TẢI DANH SÁCH ĐƠN
  ================================================== */

  const load = useCallback(async (silent = false) => {
    try {
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const response = await staffApi.getOrders();
      const body = response?.data;

      const data = Array.isArray(body?.data)
        ? body.data
        : Array.isArray(body?.data?.rows)
        ? body.data.rows
        : Array.isArray(body?.rows)
        ? body.rows
        : Array.isArray(body)
        ? body
        : Array.isArray(response)
        ? response
        : [];

      console.log(
        "[QuanLyDonHang] số đơn:",
        data.length,
        "| các trường:",
        data[0] && Object.keys(data[0]),
        "| ngày dò được:",
        data[0] && getOrderDate(data[0])
      );

      setOrders(data);

      setSelected((current) =>
        current
          ? data.find(
              (order) =>
                String(order.id) === String(current.id)
            ) || current
          : null
      );
    } catch (error) {
      console.error(
        "Lỗi tải danh sách đơn:",
        error
      );

      setMessage(
        error.response?.data?.message ||
          "Không tải được danh sách đơn hàng."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  /* ==================================================
     TẢI CHI TIẾT ĐƠN
  ================================================== */

  const openOrder = async (id) => {
    try {
      setMessage("");

      const response = await staffApi.getOrder(id);

      const detail =
        response?.data?.data ||
        response?.data ||
        null;

      if (detail) {
        setSelected(detail);
      } else {
        setMessage("Không tìm thấy thông tin đơn hàng.");
      }
    } catch (error) {
      console.error(
        "Lỗi tải chi tiết đơn:",
        error
      );

      setMessage(
        error.response?.data?.message ||
          "Không tải được chi tiết đơn hàng."
      );
    }
  };

  /* ==================================================
     TỰ ĐỘNG MỞ ĐƠN TỪ THÔNG BÁO
  ================================================== */

  useEffect(() => {
    const orderId = location.state?.orderId;

    if (!orderId) return;

    let cancelled = false;

    const openNotificationOrder = async () => {
      try {
        // Bỏ toàn bộ bộ lọc để tìm thấy đơn được thông báo
        setSearch("");
        setFilter("all");
        setDatePreset("all");
        setDateFrom("");
        setDateTo("");
        setMessage("");

        // Tải trực tiếp chi tiết đơn theo ID
        const response = await staffApi.getOrder(orderId);

        const detail =
          response?.data?.data ||
          response?.data ||
          null;

        if (cancelled) return;

        if (!detail) {
          setMessage(
            "Không tìm thấy thông tin đơn hàng được thông báo."
          );
          return;
        }

        // Mở đúng chi tiết đơn hàng
        setSelected(detail);

        // Cập nhật lại danh sách đơn
        await load(true);

        if (cancelled) return;

        // Cuộn đến khu vực chi tiết
        requestAnimationFrame(() => {
          if (!cancelled) {
            detailRef.current?.scrollIntoView({
              behavior: "smooth",
              block: "start",
            });
          }
        });
      } catch (error) {
        console.error(
          "Lỗi tự động mở đơn từ thông báo:",
          error
        );

        if (!cancelled) {
          setMessage(
            error.response?.data?.message ||
              "Không thể mở đơn hàng từ thông báo."
          );
        }
      } finally {
        // Xóa state để tránh mở lại khi tải lại trang
        if (!cancelled) {
          navigate(location.pathname, {
            replace: true,
            state: null,
          });
        }
      }
    };

    openNotificationOrder();

    return () => {
      cancelled = true;
    };
  }, [
    location.key,
    location.pathname,
    location.state?.orderId,
    load,
    navigate,
  ]);

  /* ==================================================
     XÁC NHẬN ĐÃ MANG MÓN RA PHỤC VỤ
  ================================================== */

  const confirmServed = async (item) => {
    if (
      !item?.id ||
      item.trang_thai !== "hoan_thanh" ||
      servingItemId !== null
    ) {
      return;
    }

    try {
      setServingItemId(item.id);
      setMessage("");

      if (item.loai_chi_tiet === "dat_truoc") {
        if (
          typeof staffApi.updateBookingKitchenStatus !==
          "function"
        ) {
          throw new Error(
            "staffApi chưa khai báo updateBookingKitchenStatus."
          );
        }

        await staffApi.updateBookingKitchenStatus(
          item.id,
          "da_phuc_vu"
        );
      } else {
        await staffApi.updateKitchenStatus(
          item.id,
          "da_phuc_vu"
        );
      }

      // Tải lại danh sách
      await load(true);

      // Tải lại chi tiết đơn đang xem
      if (selected?.id) {
        const response = await staffApi.getOrder(
          selected.id
        );

        const detail =
          response?.data?.data ||
          response?.data ||
          null;

        if (detail) {
          setSelected(detail);
        }
      }

      setMessage(
        `Đã xác nhận mang món "${item.ten_mon || "Món ăn"}" ra phục vụ.`
      );
    } catch (error) {
      console.error(
        "Lỗi xác nhận món đã phục vụ:",
        error
      );

      setMessage(
        error.response?.data?.message ||
          error.message ||
          "Không thể xác nhận món đã phục vụ. Vui lòng thử lại."
      );
    } finally {
      setServingItemId(null);
    }
  };

  /* ==================================================
     TẢI DỮ LIỆU LẦN ĐẦU
  ================================================== */

  useEffect(() => {
    load();
  }, [load]);

  /* ==================================================
     BỘ LỌC NGÀY
  ================================================== */

  const range = useMemo(
    () =>
      getDateRange(
        datePreset,
        dateFrom,
        dateTo
      ),
    [datePreset, dateFrom, dateTo]
  );

  const ordersInRange = useMemo(
    () =>
      orders.filter((order) =>
        inDateRange(
          getOrderDate(order),
          range
        )
      ),
    [orders, range]
  );

  /* ==================================================
     TÌM KIẾM
  ================================================== */

  const ordersSearched = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    if (!keyword) return ordersInRange;

    return ordersInRange.filter((order) =>
      [
        order.ma_don,
        order.ma_ban,
        order.ten_khu_vuc,
        ...getOrderItems(order).map(
          (item) => item.ten_mon
        ),
      ]
        .join(" ")
        .toLowerCase()
        .includes(keyword)
    );
  }, [ordersInRange, search]);

  /* ==================================================
     ĐẾM TRẠNG THÁI
  ================================================== */

  const statusCounts = useMemo(() => {
    const counts = {
      all: ordersSearched.length,
    };

    STATUSES.slice(1).forEach((status) => {
      counts[status.value] = ordersSearched.filter(
        (order) =>
          getOrderItems(order).some(
            (item) =>
              item.trang_thai === status.value
          )
      ).length;
    });

    return counts;
  }, [ordersSearched]);

  /* ==================================================
     LỌC VÀ SẮP XẾP ĐƠN
  ================================================== */

  const filteredOrders = useMemo(() => {
    const sign = sortDir === "desc" ? -1 : 1;

    return ordersSearched
      .filter(
        (order) =>
          filter === "all" ||
          getOrderItems(order).some(
            (item) =>
              item.trang_thai === filter
          )
      )
      .sort(
        (a, b) =>
          sign *
          (
            (parseDate(getOrderDate(a))?.getTime() || 0) -
            (parseDate(getOrderDate(b))?.getTime() || 0)
          )
      );
  }, [ordersSearched, filter, sortDir]);

  /* ==================================================
     GOM ĐƠN THEO NGÀY
  ================================================== */

  const groups = useMemo(() => {
    const result = [];

    filteredOrders.forEach((order) => {
      const label = formatDay(
        getOrderDate(order)
      );

      const last = result[result.length - 1];

      if (last && last.label === label) {
        last.orders.push(order);
      } else {
        result.push({
          label,
          orders: [order],
        });
      }
    });

    return result;
  }, [filteredOrders]);

  /* ==================================================
     THỐNG KÊ
  ================================================== */

  const stats = useMemo(() => {
    const allItems = ordersInRange.flatMap(
      getOrderItems
    );

    const count = (list) =>
      allItems.filter((item) =>
        list.includes(item.trang_thai)
      ).length;

    return {
      total: ordersInRange.length,
      waiting: count(["cho_che_bien"]),
      cooking: count(["dang_che_bien"]),
      completed: count([
        "hoan_thanh",
        "da_phuc_vu",
      ]),
    };
  }, [ordersInRange]);

  /* ==================================================
     DỮ LIỆU CHI TIẾT
  ================================================== */

  const selectedItems = getOrderItems(selected);

  const activeItems = selectedItems.filter(
    (item) => item.trang_thai !== "da_huy"
  );

  const completedItems = activeItems.filter(
    (item) =>
      ["hoan_thanh", "da_phuc_vu"].includes(
        item.trang_thai
      )
  );

  const dangLoc =
    Boolean(search) ||
    filter !== "all" ||
    datePreset !== DEFAULT_PRESET;

  const resetLoc = () => {
    setSearch("");
    setFilter("all");
    setDatePreset(DEFAULT_PRESET);
    setDateFrom("");
    setDateTo("");
  };

  const moTaNgay =
    DATE_PRESETS.find(
      (preset) => preset.value === datePreset
    )?.label.toLowerCase() || "";

  /* ==================================================
     GIAO DIỆN
  ================================================== */

  return (
    <main className="min-h-screen bg-[#f5f1ea] px-4 py-6 text-[#5c4033] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1600px] space-y-6">

        {/* HEADER */}

        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Quản lý đơn hàng
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-stone-500">
              Theo dõi đơn gọi món, kiểm tra tiến độ chế biến
              và nắm bắt những món đã hoàn thành để phục vụ
              khách hàng.
            </p>
          </div>

          <button
            type="button"
            onClick={() => load(true)}
            disabled={refreshing}
            className="inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-xl border border-[#dfd2c1] bg-white px-4 py-2.5 text-sm font-semibold text-[#5c4033] shadow-sm transition hover:bg-[#fffaf3] disabled:cursor-not-allowed disabled:opacity-60 sm:self-auto"
          >
            <FiRefreshCw
              size={16}
              className={
                refreshing ? "animate-spin" : ""
              }
            />
            Làm mới
          </button>
        </header>

        {/* THÔNG BÁO */}

        {message && (
          <div
            role="alert"
            className={`flex items-start gap-3 rounded-xl border px-4 py-3 ${
              message.startsWith("Đã xác nhận")
                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                : "border-red-200 bg-red-50 text-red-700"
            }`}
          >
            {message.startsWith("Đã xác nhận") ? (
              <FiCheckCircle
                className="mt-0.5 shrink-0"
                size={18}
              />
            ) : (
              <FiAlertCircle
                className="mt-0.5 shrink-0"
                size={18}
              />
            )}

            <p className="flex-1 text-sm font-medium">
              {message}
            </p>

            <button
              type="button"
              onClick={() => setMessage("")}
              aria-label="Đóng thông báo"
              className="rounded-md p-1 hover:bg-black/5"
            >
              <FiX size={16} />
            </button>
          </div>
        )}

        {/* THANH LỌC */}

        <section className="space-y-4 rounded-2xl border border-[#e9dfd2] bg-white p-4 shadow-sm">
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <div className="relative flex-1">
              <FiSearch
                size={18}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400"
              />

              <input
                type="text"
                value={search}
                onChange={(e) =>
                  setSearch(e.target.value)
                }
                placeholder="Tìm mã đơn, bàn, khu vực, tên món..."
                className="h-11 w-full rounded-xl border border-[#e7ded1] bg-[#fffdf9] pl-10 pr-10 text-sm outline-none transition placeholder:text-stone-400 focus:border-[#b9956a] focus:ring-4 focus:ring-[#c8a97e]/15"
              />

              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Xóa tìm kiếm"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700"
                >
                  <FiX />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() =>
                setSortDir(
                  sortDir === "desc" ? "asc" : "desc"
                )
              }
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[#e3d6c6] bg-white px-4 text-sm font-semibold text-[#79563d] transition hover:bg-[#f8f1e7]"
            >
              {sortDir === "desc" ? (
                <FiArrowDown size={15} />
              ) : (
                <FiArrowUp size={15} />
              )}

              {sortDir === "desc"
                ? "Mới nhất trước"
                : "Cũ nhất trước"}
            </button>
          </div>

          {/* LỌC NGÀY */}

          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <span className="flex items-center gap-1.5 text-sm font-semibold lg:w-24">
              <FiCalendar size={15} />
              Ngày
            </span>

            <div className="flex flex-wrap gap-2">
              {DATE_PRESETS.map((preset) => (
                <button
                  key={preset.value}
                  type="button"
                  aria-pressed={
                    datePreset === preset.value
                  }
                  onClick={() =>
                    setDatePreset(preset.value)
                  }
                  className={chipClass(
                    datePreset === preset.value
                  )}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            {datePreset === "custom" && (
              <div className="flex flex-wrap items-center gap-2 text-sm text-stone-600">
                <label className="flex items-center gap-2">
                  Từ

                  <input
                    type="date"
                    value={dateFrom}
                    max={dateTo || undefined}
                    onChange={(e) =>
                      setDateFrom(e.target.value)
                    }
                    className="h-10 rounded-xl border border-[#e7ded1] bg-[#fffdf9] px-3 outline-none focus:border-[#b9956a]"
                  />
                </label>

                <label className="flex items-center gap-2">
                  đến

                  <input
                    type="date"
                    value={dateTo}
                    min={dateFrom || undefined}
                    onChange={(e) =>
                      setDateTo(e.target.value)
                    }
                    className="h-10 rounded-xl border border-[#e7ded1] bg-[#fffdf9] px-3 outline-none focus:border-[#b9956a]"
                  />
                </label>
              </div>
            )}
          </div>

          {/* LỌC TRẠNG THÁI */}

          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <span className="text-sm font-semibold lg:w-24">
              Trạng thái
            </span>

            <div className="flex flex-wrap gap-2">
              {STATUSES.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  aria-pressed={
                    filter === item.value
                  }
                  onClick={() =>
                    setFilter(item.value)
                  }
                  className={`${chipClass(
                    filter === item.value
                  )} inline-flex items-center gap-2`}
                >
                  {item.label}

                  <span
                    className={`rounded-full px-1.5 text-[11px] font-bold ${
                      filter === item.value
                        ? "bg-white/20"
                        : "bg-[#f1e5d5] text-[#8b6345]"
                    }`}
                  >
                    {statusCounts[item.value]}
                  </span>
                </button>
              ))}
            </div>

            {dangLoc && (
              <button
                type="button"
                onClick={resetLoc}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#a34c3c] hover:underline lg:ml-auto"
              >
                <FiRotateCcw size={14} />
                Xóa bộ lọc
              </button>
            )}
          </div>
        </section>

        {/* CẢNH BÁO LỌC NGÀY */}

        {!loading &&
          orders.length > 0 &&
          ordersInRange.length === 0 && (
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              <FiAlertCircle size={18} />

              <p className="flex-1">
                Có {orders.length} đơn nhưng không có đơn nào
                trong khoảng ngày đang chọn.
              </p>

              <button
                type="button"
                onClick={() => setDatePreset("all")}
                className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 font-semibold hover:bg-amber-100"
              >
                Xem tất cả ngày
              </button>
            </div>
          )}

        {!loading &&
          datePreset !== "all" &&
          orders.some(
            (order) => !getOrderDate(order)
          ) && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              {
                orders.filter(
                  (order) => !getOrderDate(order)
                ).length
              }{" "}
              đơn không có thông tin ngày nên bị ẩn khi lọc
              theo ngày. API danh sách đơn cần trả thêm trường
              ngày tạo hoặc giờ chuyển bếp.
            </div>
          )}

        {!loading &&
          orders.length === 0 &&
          !message && (
            <div className="rounded-xl border border-stone-200 bg-white px-4 py-3 text-sm text-stone-600">
              API không trả về đơn nào. Mở F12 → Console để kiểm
              tra dữ liệu API.
            </div>
          )}

        {/* THỐNG KÊ */}

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            icon={FiShoppingBag}
            label="Tổng đơn hàng"
            value={stats.total}
            description={`Đơn trong khoảng: ${moTaNgay}`}
            iconClass="bg-[#f4eadb] text-[#8b6345]"
          />

          <StatCard
            icon={FiClock}
            label="Chờ chế biến"
            value={stats.waiting}
            description="Món đang chờ nhà bếp"
            iconClass="bg-amber-50 text-amber-600"
          />

          <StatCard
            icon={FiCoffee}
            label="Đang chế biến"
            value={stats.cooking}
            description="Món đang được chuẩn bị"
            iconClass="bg-blue-50 text-blue-600"
          />

          <StatCard
            icon={FiCheckCircle}
            label="Đã hoàn thành"
            value={stats.completed}
            description="Món hoàn thành hoặc đã phục vụ"
            iconClass="bg-emerald-50 text-emerald-600"
          />
        </section>

        {/* NỘI DUNG CHÍNH */}

        <section className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(320px,0.85fr)_minmax(0,1.45fr)]">

          {/* DANH SÁCH ĐƠN */}

          <div className="min-w-0 overflow-hidden rounded-2xl border border-[#e9dfd2] bg-white shadow-sm">
            <div className="flex items-center justify-between gap-3 border-b border-[#eee5da] p-5">
              <div>
                <h2 className="text-lg font-bold">
                  Danh sách đơn
                </h2>

                <p className="mt-1 text-xs text-stone-500">
                  Chọn đơn để xem chi tiết
                </p>
              </div>

              <span className="rounded-lg bg-[#f5f1ea] px-3 py-1.5 text-xs font-bold text-[#8b6345]">
                {filteredOrders.length} đơn
              </span>
            </div>

            <div className="max-h-[760px] overflow-y-auto p-3">
              {loading ? (
                <div className="space-y-3 p-2">
                  {[1, 2, 3].map((number) => (
                    <div
                      key={number}
                      className="h-28 animate-pulse rounded-xl bg-[#f5f1ea]"
                    />
                  ))}
                </div>
              ) : filteredOrders.length === 0 ? (
                <div className="px-5 py-14 text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#f5f1ea] text-[#a67c52]">
                    <FiClipboard size={25} />
                  </div>

                  <h3 className="mt-4 font-semibold">
                    Không có đơn trong bộ lọc này
                  </h3>

                  <p className="mt-1 text-sm text-stone-500">
                    Thử chọn ngày khác hoặc xóa bộ lọc.
                  </p>

                  {dangLoc && (
                    <button
                      type="button"
                      onClick={resetLoc}
                      className="mt-4 rounded-lg border border-[#e3d6c6] px-3 py-2 text-sm font-semibold text-[#79563d] hover:bg-[#f8f1e7]"
                    >
                      Xóa bộ lọc
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  {groups.map((group) => (
                    <div
                      key={group.label}
                      className="space-y-2"
                    >
                      {groups.length > 1 && (
                        <h3 className="sticky top-0 z-[1] flex items-center gap-2 bg-white/95 px-1 py-1.5 text-xs font-bold capitalize text-[#8b6345] backdrop-blur">
                          <FiCalendar size={13} />
                          {group.label}

                          <span className="rounded-full bg-[#f1e5d5] px-2 py-0.5 text-[10px]">
                            {group.orders.length} đơn
                          </span>
                        </h3>
                      )}

                      {group.orders.map((order) => {
                        const isSelected =
                          String(selected?.id) ===
                          String(order.id);

                        const progress =
                          getOrderProgress(order);

                        const items =
                          getOrderItems(order);

                        const count = (status) =>
                          items.filter(
                            (item) =>
                              item.trang_thai === status
                          ).length;

                        const waitingCount =
                          count("cho_che_bien");

                        const cookingCount =
                          count("dang_che_bien");

                        const readyCount =
                          count("hoan_thanh");

                        const time = formatDateTime(
                          getOrderDate(order)
                        );

                        return (
                          <button
                            key={order.id}
                            type="button"
                            onClick={() =>
                              openOrder(order.id)
                            }
                            className={`w-full rounded-xl border p-4 text-left transition ${
                              isSelected
                                ? "border-[#b9956a] bg-[#fbf5eb] shadow-sm ring-1 ring-[#c8a97e]/30"
                                : "border-transparent bg-white hover:border-[#e8d9c5] hover:bg-[#fffdf9]"
                            }`}
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex min-w-0 items-center gap-3">
                                <div
                                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                                    isSelected
                                      ? "bg-[#5c4033] text-white"
                                      : "bg-[#f2e9dd] text-[#8b6345]"
                                  }`}
                                >
                                  <FiShoppingBag size={19} />
                                </div>

                                <div className="min-w-0">
                                  <p className="truncate font-bold text-[#5c4033]">
                                    {order.ma_don ||
                                      `Đơn #${order.id}`}
                                  </p>

                                  <p className="mt-1 text-xs text-stone-500">
                                    {items.length} món trong đơn
                                  </p>
                                </div>
                              </div>

                              <FiChevronRight
                                size={18}
                                className={`mt-1 shrink-0 ${
                                  isSelected
                                    ? "text-[#8b6345]"
                                    : "text-stone-300"
                                }`}
                              />
                            </div>

                            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-stone-500">
                              <span className="inline-flex items-center gap-1.5">
                                <FiMapPin size={14} />
                                Bàn {order.ma_ban || "—"}
                              </span>

                              <span className="inline-flex items-center gap-1.5">
                                <FiUsers size={14} />
                                {order.ten_khu_vuc ||
                                  "Chưa phân khu"}
                              </span>

                              {time && (
                                <span className="inline-flex items-center gap-1.5">
                                  <FiClock size={14} />
                                  {time}
                                </span>
                              )}
                            </div>

                            <div className="mt-4 flex items-center justify-between gap-3">
                              <span className="text-sm font-bold text-[#8b6345]">
                                {money(order.tam_tinh)}
                              </span>

                              <div className="flex flex-wrap justify-end gap-1.5">
                                {waitingCount > 0 && (
                                  <span className="rounded-md bg-amber-50 px-2 py-1 text-[10px] font-semibold text-amber-700">
                                    {waitingCount} chờ
                                  </span>
                                )}

                                {cookingCount > 0 && (
                                  <span className="rounded-md bg-blue-50 px-2 py-1 text-[10px] font-semibold text-blue-700">
                                    {cookingCount} đang làm
                                  </span>
                                )}

                                {readyCount > 0 && (
                                  <span className="rounded-md bg-emerald-50 px-2 py-1 text-[10px] font-semibold text-emerald-700">
                                    {readyCount} đã xong
                                  </span>
                                )}

                                {items.length > 0 &&
                                  items.every((item) =>
                                    [
                                      "hoan_thanh",
                                      "da_phuc_vu",
                                      "da_huy",
                                    ].includes(item.trang_thai)
                                  ) && (
                                    <span className="rounded-md bg-stone-100 px-2 py-1 text-[10px] font-semibold text-stone-600">
                                      Hoàn tất chế biến
                                    </span>
                                  )}
                              </div>
                            </div>

                            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#eee7de]">
                              <div
                                className="h-full rounded-full bg-[#b9956a] transition-all duration-300"
                                style={{
                                  width: `${progress}%`,
                                }}
                              />
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* CHI TIẾT ĐƠN */}

          <div
            ref={detailRef}
            className="min-w-0 scroll-mt-24 overflow-hidden rounded-2xl border border-[#e9dfd2] bg-white shadow-sm"
          >
            {!selected ? (
              <div className="flex min-h-[460px] flex-col items-center justify-center px-6 py-14 text-center">
                <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-[#f5f1ea] text-[#a67c52]">
                  <FiEye size={34} />
                </div>

                <h2 className="mt-5 text-lg font-bold">
                  Chi tiết đơn hàng
                </h2>

                <p className="mt-2 max-w-sm text-sm leading-6 text-stone-500">
                  Chọn một đơn hàng ở danh sách bên trái để xem
                  thông tin món và theo dõi tiến độ chế biến.
                </p>
              </div>
            ) : (
              <>
                {/* THÔNG TIN ĐƠN */}

                <div className="border-b border-[#eee5da] bg-gradient-to-r from-[#fffaf3] to-white p-5 sm:p-6">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div>
                      <p className="text-xs font-semibold text-[#a67c52]">
                        Thông tin đơn hàng
                      </p>

                      <h2 className="mt-2 text-xl font-bold">
                        {selected.ma_don ||
                          `Đơn #${selected.id}`}
                      </h2>

                      <div className="mt-3 flex flex-wrap gap-3 text-sm text-stone-500">
                        <span className="inline-flex items-center gap-1.5">
                          <FiMapPin size={15} />
                          Bàn {selected.ma_ban || "—"}
                        </span>

                        <span className="inline-flex items-center gap-1.5">
                          <FiUsers size={15} />
                          {selected.ten_khu_vuc ||
                            "Chưa phân khu"}
                        </span>

                        {formatDateTime(
                          getOrderDate(selected)
                        ) && (
                          <span className="inline-flex items-center gap-1.5">
                            <FiClock size={15} />
                            {formatDateTime(
                              getOrderDate(selected)
                            )}
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        openOrder(selected.id)
                      }
                      className="inline-flex h-10 items-center justify-center gap-2 self-start rounded-lg border border-[#e3d6c6] bg-white px-3 text-xs font-semibold text-[#79563d] transition hover:bg-[#f8f1e7]"
                    >
                      <FiRefreshCw size={14} />
                      Tải chi tiết
                    </button>
                  </div>

                  <div className="mt-5 grid grid-cols-2 gap-3">
                    <div className="rounded-xl border border-[#eee3d6] bg-white p-3">
                      <p className="text-xs text-stone-500">
                        Số món
                      </p>

                      <p className="mt-1 text-xl font-bold">
                        {selectedItems.length}
                      </p>
                    </div>

                    <div className="rounded-xl border border-[#eee3d6] bg-white p-3">
                      <p className="text-xs text-stone-500">
                        Tiến độ hoàn tất
                      </p>

                      <p className="mt-1 text-xl font-bold text-emerald-700">
                        {getOrderProgress(selected)}%
                      </p>
                    </div>
                  </div>

                  <div className="mt-4">
                    <div className="mb-2 flex justify-between text-xs text-stone-500">
                      <span>Tiến độ chế biến</span>

                      <span>
                        {getOrderProgress(selected)}%
                      </span>
                    </div>

                    <div className="h-2 overflow-hidden rounded-full bg-[#eee7de]">
                      <div
                        className="h-full rounded-full bg-emerald-600 transition-all duration-300"
                        style={{
                          width: `${getOrderProgress(selected)}%`,
                        }}
                      />
                    </div>

                    <p className="mt-2 text-xs text-stone-500">
                      <FiActivity
                        className="mr-1 inline"
                        size={13}
                      />
                      Tiến độ được hiển thị theo trạng thái món
                      do bếp cập nhật.
                    </p>
                  </div>
                </div>

                {/* DANH SÁCH MÓN */}

                <div className="p-5 sm:p-6">
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <div>
                      <h3 className="font-bold">
                        Danh sách món ăn
                      </h3>

                      <p className="mt-1 text-xs text-stone-500">
                        Theo dõi tình trạng món trong đơn
                      </p>
                    </div>

                    <span className="rounded-lg bg-[#f5f1ea] px-3 py-1.5 text-xs font-bold text-[#8b6345]">
                      {selectedItems.length} món
                    </span>
                  </div>

                  {selectedItems.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-[#e4d8c8] px-5 py-10 text-center text-sm text-stone-500">
                      Đơn hàng chưa có món ăn.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {selectedItems.map((item, index) => (
                        <article
                          key={`${item.id}-${index}`}
                          className="rounded-xl border border-[#eee5da] bg-[#fffdf9] p-4"
                        >
                          <div className="flex items-start gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f1e5d5] text-sm font-bold text-[#8b6345]">
                              {item.so_luong}x
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-start justify-between gap-2">
                                <h4 className="font-bold leading-6 text-[#5c4033]">
                                  {item.ten_mon || "Món ăn"}
                                </h4>

                                <StatusBadge
                                  status={item.trang_thai}
                                />
                              </div>

                              {item.ghi_chu && (
                                <p className="mt-3 break-words rounded-lg bg-[#f7f2eb] px-3 py-2.5 text-sm text-stone-700">
                                  <span className="font-semibold">
                                    Ghi chú:
                                  </span>{" "}
                                  {item.ghi_chu}
                                </p>
                              )}

                              {/* MÓN HOÀN THÀNH */}

                              {item.trang_thai ===
                                "hoan_thanh" && (
                                <div className="mt-3 space-y-3">
                                  <div className="flex items-center gap-2 rounded-lg border border-emerald-100 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
                                    <FiCheckCircle size={15} />
                                    Món đã hoàn thành, có thể
                                    mang ra phục vụ.
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      confirmServed(item)
                                    }
                                    disabled={
                                      servingItemId !== null
                                    }
                                    className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                                  >
                                    {servingItemId ===
                                    item.id ? (
                                      <>
                                        <FiRefreshCw
                                          size={16}
                                          className="animate-spin"
                                        />
                                        Đang cập nhật...
                                      </>
                                    ) : (
                                      <>
                                        <FiCheckCircle
                                          size={16}
                                        />
                                        Xác nhận đã mang ra
                                        phục vụ
                                      </>
                                    )}
                                  </button>
                                </div>
                              )}

                              {/* MÓN ĐÃ PHỤC VỤ */}

                              {item.trang_thai ===
                                "da_phuc_vu" && (
                                <div className="mt-3 flex items-center gap-2 rounded-lg border border-stone-200 bg-stone-100 px-3 py-2 text-xs font-medium text-stone-600">
                                  <FiCheckCircle size={15} />
                                  Nhân viên đã xác nhận mang
                                  món ra phục vụ.
                                </div>
                              )}

                              {/* MÓN ĐANG CHẾ BIẾN */}

                              {item.trang_thai ===
                                "dang_che_bien" && (
                                <div className="mt-3 flex items-center gap-2 rounded-lg border border-blue-100 bg-blue-50 px-3 py-2 text-xs font-medium text-blue-800">
                                  <FiCoffee size={15} />
                                  Nhà bếp đang chế biến món này.
                                </div>
                              )}

                              {/* MÓN ĐANG CHỜ */}

                              {item.trang_thai ===
                                "cho_che_bien" && (
                                <div className="mt-3 flex items-center gap-2 rounded-lg border border-amber-100 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
                                  <FiClock size={15} />
                                  Món đang chờ nhà bếp tiếp nhận.
                                </div>
                              )}
                            </div>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </div>

                {/* TỔNG TIỀN */}

                <div className="border-t border-[#eee5da] bg-[#fffaf3] p-5 sm:p-6">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm text-stone-500">
                        Tổng tạm tính
                      </p>

                      <p className="mt-1 text-2xl font-bold text-[#5c4033]">
                        {money(selected.tam_tinh)}
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="text-xs text-stone-500">
                        Món hoàn tất
                      </p>

                      <p className="mt-1 text-lg font-bold text-emerald-700">
                        {completedItems.length}/
                        {activeItems.length}
                      </p>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
