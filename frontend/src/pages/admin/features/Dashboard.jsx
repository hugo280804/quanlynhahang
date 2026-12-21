
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  FiActivity,
  FiAlertCircle,
  FiArrowRight,
  FiCalendar,
  FiCheckCircle,
  FiClock,
  FiDollarSign,
  FiFileText,
  FiRefreshCw,
  FiShoppingBag,
  FiTrendingUp,
  FiUsers,
} from "react-icons/fi";
import { Link } from "react-router-dom";

import staffApi from "../../../services/staffApi";
import { layDanhSachDatBan } from "../../../services/datBanService";
import { getThongKe } from "../../../services/thongKeService";

// ======================================================
// CẤU HÌNH GIAO DIỆN
// ======================================================

const COLORS = {
  brown: "#5c4033",
  brownLight: "#806b5a",
  gold: "#a67c52",
  beige: "#f5f1ea",
  border: "#eadfce",
};

// ======================================================
// HÀM TIỆN ÍCH
// ======================================================

const getLocalDateString = (date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const getDateBefore = (days) => {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return getLocalDateString(date);
};

// Parse ngày giờ theo múi giờ local của trình duyệt (Việt Nam),
// tránh trường hợp chuỗi DATE của MySQL bị JavaScript hiểu thành UTC.
const toDate = (value) => {
  if (!value) return null;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }

  if (typeof value === "string") {
    const text = value.trim();
    if (!text) return null;

    // DATE hoặc DATETIME MySQL: YYYY-MM-DD hoặc YYYY-MM-DD HH:mm:ss
    // Tạo Date theo giờ local thay vì new Date("YYYY-MM-DD") (UTC).
    const match = text.match(
      /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?$/
    );
    if (match) {
      const [, year, month, day, hour = "0", minute = "0", second = "0"] = match;
      const date = new Date(
        Number(year), Number(month) - 1, Number(day),
        Number(hour), Number(minute), Number(second)
      );
      return Number.isNaN(date.getTime()) ? null : date;
    }
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const firstValidDate = (...values) => {
  for (const value of values) {
    const date = toDate(value);
    if (date) return date;
  }
  return null;
};

const getOrderDate = (order = {}) =>
  firstValidDate(
    order.gio_mo,
    order.ngay_tao,
    order.thoi_gian_tao,
    order.created_at,
    order.createdAt,
    order.ngay_mo,
    order.ngay
  );

const getBookingDate = (booking = {}) => {
  // Ngày/giờ đặt bàn là ngày diễn ra lịch đặt, không phải ngày tạo bản ghi.
  if (booking.ngay_dat && booking.gio_dat) {
    const date = toDate(`${String(booking.ngay_dat).slice(0, 10)} ${booking.gio_dat}`);
    if (date) return date;
  }

  return firstValidDate(
    booking.thoi_gian_dat,
    booking.ngay_dat,
    booking.datetime_dat,
    booking.ngay_gio_dat
  );
};

const unwrapArray = (response) => {
  const candidates = [
    response,
    response?.data,
    response?.data?.data,
    response?.data?.rows,
    response?.data?.results,
    response?.rows,
    response?.results,
  ];
  return candidates.find(Array.isArray) || [];
};

const isSameDay = (a, b) => {
  return (
    a &&
    b &&
    a.getDate() === b.getDate() &&
    a.getMonth() === b.getMonth() &&
    a.getFullYear() === b.getFullYear()
  );
};

const toNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
};

const formatCurrency = (value) =>
  new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(toNumber(value));

const formatDateTime = (value) => {
  const date = toDate(value);

  if (!date) return "Chưa có thời gian";

  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
};

const formatFullDate = (date) =>
  new Intl.DateTimeFormat("vi-VN", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(date);

const getStatusLabel = (status) => {
  const value = String(status || "").toLowerCase();

  if (value === "da_thanh_toan" || value === "paid") {
    return "Đã thanh toán";
  }

  if (value.includes("huy") || value.includes("cancel")) {
    return "Đã hủy";
  }

  if (value.includes("cho_xac_nhan") || value === "pending") {
    return "Chờ xác nhận";
  }

  if (value.includes("xac_nhan") || value === "confirmed") {
    return "Đã xác nhận";
  }

  if (
    value.includes("hoan_thanh") ||
    value === "completed" ||
    value === "done"
  ) {
    return "Hoàn thành";
  }

  if (
    value.includes("dang_phuc_vu") ||
    value.includes("dang_xu_ly") ||
    value === "processing"
  ) {
    return "Đang xử lý";
  }

  return status || "Chưa cập nhật";
};

const statusClass = (status) => {
  const value = String(status || "").toLowerCase();

  if (value.includes("huy") || value.includes("cancel")) {
    return "bg-red-50 text-red-700";
  }

  if (value.includes("cho_xac_nhan") || value === "pending") {
    return "bg-amber-50 text-amber-700";
  }

  if (
    value.includes("xac_nhan") ||
    value.includes("hoan_thanh") ||
    value.includes("thanh_toan") ||
    value === "paid" ||
    value === "completed"
  ) {
    return "bg-green-50 text-green-700";
  }

  return "bg-blue-50 text-blue-700";
};

const isCancelled = (status) => {
  const value = String(status || "").toLowerCase();

  return (
    value.includes("huy") ||
    value.includes("cancel")
  );
};

const isPendingBooking = (status) => {
  const value = String(status || "").toLowerCase();

  return (
    value === "cho_xac_nhan" ||
    value === "cho_xác_nhận" ||
    value === "pending"
  );
};

const isPaid = (status) => {
  const value = String(status || "").toLowerCase();

  return (
    value === "da_thanh_toan" ||
    value === "paid"
  );
};

// ======================================================
// THẺ THỐNG KÊ
// ======================================================

function StatCard({
  title,
  value,
  note,
  icon: Icon,
  tone = "brown",
}) {
  const tones = {
    brown: "bg-[#f5f1ea] text-[#5c4033]",
    gold: "bg-[#f7efe3] text-[#a67c52]",
    green: "bg-green-50 text-green-700",
    blue: "bg-blue-50 text-blue-700",
  };

  return (
    <div className="rounded-2xl border border-[#eadfce] bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-[#806b5a]">
            {title}
          </p>

          <p className="mt-2 break-words text-2xl font-bold tracking-tight text-[#5c4033] sm:text-3xl">
            {value}
          </p>

          <p className="mt-2 text-xs text-[#a18b77]">
            {note}
          </p>
        </div>

        <div className={`rounded-xl p-3 ${tones[tone] || tones.brown}`}>
          <Icon size={21} />
        </div>
      </div>
    </div>
  );
}

// ======================================================
// BIỂU ĐỒ DOANH THU
// ======================================================

function RevenueChart({ data, loading }) {
  const max = Math.max(
    ...data.map((item) => item.amount),
    1
  );

  if (loading) {
    return (
      <div className="flex h-56 items-center justify-center text-sm text-[#9b8876]">
        Đang tải biểu đồ...
      </div>
    );
  }

  if (!data.length) {
    return (
      <div className="flex h-56 items-center justify-center text-sm text-[#9b8876]">
        Chưa có dữ liệu doanh thu.
      </div>
    );
  }

  return (
    <div className="mt-5">
      <div className="flex h-48 items-end gap-2 sm:gap-4">
        {data.map((item) => {
          const height = Math.max(
            (item.amount / max) * 100,
            item.amount > 0 ? 3 : 0
          );

          return (
            <div
              key={item.key}
              className="group flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2"
              title={`${item.label}: ${formatCurrency(item.amount)}`}
            >
              <div className="flex h-full w-full items-end justify-center">
                <div
                  className="w-full max-w-10 rounded-t-lg bg-gradient-to-t from-[#80604a] to-[#c8a97e] transition-all duration-300 group-hover:brightness-110"
                  style={{ height: `${height}%` }}
                />
              </div>

              <span className="text-[11px] font-medium text-[#8d7968]">
                {item.label}
              </span>
            </div>
          );
        })}
      </div>

      <div className="mt-3 flex items-center gap-2 text-xs text-[#9b8876]">
        <span className="h-2 w-2 rounded-full bg-[#a67c52]" />
        Doanh thu theo ngày
      </div>
    </div>
  );
}

// ======================================================
// LIÊN KẾT CHỨC NĂNG NHANH
// ======================================================

function QuickAction({
  to,
  icon: Icon,
  title,
  description,
  tone = "brown",
  right,
}) {
  const tones = {
    brown: "bg-[#f5f1ea] text-[#5c4033]",
    gold: "bg-[#fff8ec] text-[#a67c52]",
    green: "bg-[#f4f8f2] text-green-700",
    blue: "bg-[#f5f8fb] text-blue-700",
  };

  return (
    <Link
      to={to}
      className="flex items-center justify-between gap-3 rounded-xl p-3 transition hover:brightness-95"
      style={{
        backgroundColor:
          tone === "gold"
            ? "#fff8ec"
            : tone === "green"
              ? "#f4f8f2"
              : tone === "blue"
                ? "#f5f8fb"
                : "#f5f1ea",
      }}
    >
      <div className="flex min-w-0 items-center gap-3">
        <span className={`rounded-lg p-2 ${tones[tone]}`}>
          <Icon size={18} />
        </span>

        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-[#5c4033]">
            {title}
          </p>

          <p className="mt-0.5 text-xs text-[#9b8876]">
            {description}
          </p>
        </div>
      </div>

      {right || (
        <FiArrowRight className="shrink-0 text-[#806b5a]" />
      )}
    </Link>
  );
}

// ======================================================
// DASHBOARD
// ======================================================

export default function Dashboard() {
  const [orders, setOrders] = useState([]);
  const [bookings, setBookings] = useState([]);

  const [todayRevenue, setTodayRevenue] = useState(0);
  const [invoiceCount, setInvoiceCount] = useState(0);
  const [revenueByDay, setRevenueByDay] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [statisticsError, setStatisticsError] = useState("");

  const [lastUpdated, setLastUpdated] = useState(null);

  // ====================================================
  // TẢI DỮ LIỆU TỔNG QUAN
  // ====================================================

  const loadDashboard = useCallback(async (isManual = false) => {
    if (isManual) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");
    setStatisticsError("");

    const today = getLocalDateString();
    const firstDay = getDateBefore(6);

    // Tải dữ liệu độc lập để một API lỗi
    // không làm mất dữ liệu từ API còn lại.
    const results = await Promise.allSettled([
      staffApi.getOrders(),
      layDanhSachDatBan(),
      getThongKe(firstDay, today),
    ]);

    // -----------------------------
    // 1. ĐƠN HÀNG
    // -----------------------------

    if (results[0].status === "fulfilled") {
      const response = results[0].value;
      const orderData = unwrapArray(response);
      setOrders(orderData);
    } else {
      console.error(
        "Lỗi tải đơn hàng:",
        results[0].reason
      );

      setError(
        "Không thể tải danh sách đơn hàng. Vui lòng kiểm tra quyền truy cập."
      );
    }

    // -----------------------------
    // 2. ĐẶT BÀN
    // -----------------------------

    if (results[1].status === "fulfilled") {
      const response = results[1].value;
      const bookingData = unwrapArray(response);
      setBookings(bookingData);
    } else {
      console.error(
        "Lỗi tải đặt bàn:",
        results[1].reason
      );

      setError(
        "Không thể tải dữ liệu đặt bàn. Vui lòng kiểm tra kết nối."
      );
    }

   
// -----------------------------
// 3. THỐNG KÊ DOANH THU
// -----------------------------

if (results[2].status === "fulfilled") {
  const rawStatistics = results[2].value;

  // Hỗ trợ cả AxiosResponse và JSON trả trực tiếp.
  const payload = rawStatistics?.data ?? rawStatistics;

  const statistics =
    payload?.data?.tong_quan
      ? payload.data
      : payload;

  // Dữ liệu doanh thu theo ngày.
  const dailyData = Array.isArray(statistics?.doanh_thu_ngay)
    ? statistics.doanh_thu_ngay
    : [];

  // Chuyển ngày UTC về ngày giờ Việt Nam trước khi so sánh.
  const todayRow = dailyData.find((item) => {
    const date = toDate(item.ngay);

    return date && getLocalDateString(date) === today;
  });

  // Doanh thu đúng của hôm nay.
  setTodayRevenue(
    toNumber(todayRow?.doanh_thu)
  );

  // Số hóa đơn riêng của hôm nay, không lấy tổng cả tuần.
  setInvoiceCount(
    toNumber(todayRow?.so_hoa_don)
  );

  // Biểu đồ doanh thu 7 ngày gần nhất.
  const mappedData = Array.from(
    { length: 7 },
    (_, index) => {
      const date = new Date();
      date.setDate(date.getDate() - (6 - index));

      const key = getLocalDateString(date);

      const row = dailyData.find((item) => {
        const itemDate = toDate(item.ngay);

        return (
          itemDate &&
          getLocalDateString(itemDate) === key
        );
      });

      return {
        key,
        label: new Intl.DateTimeFormat("vi-VN", {
          weekday: "short",
        }).format(date),
        amount: toNumber(row?.doanh_thu),
      };
    }
  );

  setRevenueByDay(mappedData);
} else {
  console.error(
    "Lỗi tải thống kê:",
    results[2].reason
  );

  setStatisticsError(
    "Không thể tải doanh thu từ API Thống kê. Vui lòng kiểm tra API /thong-ke."
  );

  setTodayRevenue(0);
  setInvoiceCount(0);
  setRevenueByDay([]);
}

    setLastUpdated(new Date());
    setLoading(false);
    setRefreshing(false);
  }, []);

  // ====================================================
  // TỰ ĐỘNG CẬP NHẬT MỖI 60 GIÂY
  // ====================================================

  useEffect(() => {
    loadDashboard();

    const timer = setInterval(() => {
      loadDashboard();
    }, 60000);

    return () => clearInterval(timer);
  }, [loadDashboard]);

  // ====================================================
  // DỮ LIỆU TÍNH TOÁN
  // ====================================================

  const today = new Date();

  const todayOrders = useMemo(() => {
    return orders.filter((order) =>
      isSameDay(getOrderDate(order), today)
    );
  }, [orders]);

  const todayBookings = useMemo(() => {
    return bookings.filter((booking) =>
      isSameDay(getBookingDate(booking), today)
    );
  }, [bookings]);

  const pendingBookings = useMemo(() => {
    return todayBookings.filter((booking) =>
      isPendingBooking(booking.trang_thai)
    );
  }, [todayBookings]);

  const paidOrders = useMemo(() => {
    return todayOrders.filter((order) =>
      isPaid(order.trang_thai)
    );
  }, [todayOrders]);

  const activeOrders = useMemo(() => {
    return todayOrders.filter(
      (order) => !isCancelled(order.trang_thai)
    );
  }, [todayOrders]);

  const averageInvoice = invoiceCount > 0
    ? todayRevenue / invoiceCount
    : 0;

  // ====================================================
  // DANH SÁCH GẦN ĐÂY
  // ====================================================

  const recentBookings = useMemo(() => {
    return [...todayBookings]
      .sort(
        (a, b) =>
          (getBookingDate(b)?.getTime() || 0) -
          (getBookingDate(a)?.getTime() || 0)
      )
      .slice(0, 5);
  }, [todayBookings]);

  const recentOrders = useMemo(() => {
    return [...todayOrders]
      .sort(
        (a, b) =>
          (getOrderDate(b)?.getTime() || 0) -
          (getOrderDate(a)?.getTime() || 0)
      )
      .slice(0, 5);
  }, [todayOrders]);

  // ====================================================
  // THÔNG TIN NGÀY
  // ====================================================

  const dateText = formatFullDate(today);

  // ====================================================
  // GIAO DIỆN
  // ====================================================

  return (
    <div className="min-h-full bg-[#faf8f4] p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-[1600px] space-y-6">

        {/* =========================================
            TIÊU ĐỀ
        ========================================= */}

        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-medium capitalize text-[#a67c52]">
              {dateText}
            </p>

            <h1 className="mt-1 text-2xl font-bold text-[#5c4033] sm:text-3xl">
              Tổng quan
            </h1>

            <p className="mt-1 text-sm text-[#8d7968]">
              Theo dõi nhanh tình hình hoạt động nhà hàng Cơm Việt.
            </p>
          </div>

          <button
            type="button"
            onClick={() => loadDashboard(true)}
            disabled={loading || refreshing}
            className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-[#dfcfbb] bg-white px-4 py-2.5 text-sm font-semibold text-[#5c4033] shadow-sm transition hover:bg-[#f5f1ea] disabled:cursor-not-allowed disabled:opacity-60 sm:self-auto"
          >
            <FiRefreshCw
              className={
                loading || refreshing ? "animate-spin" : ""
              }
            />

            {refreshing ? "Đang cập nhật..." : "Làm mới dữ liệu"}
          </button>
        </div>

        {/* =========================================
            THÔNG BÁO LỖI
        ========================================= */}

        {error && (
          <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
            <FiAlertCircle className="mt-0.5 shrink-0" />
            <p>{error}</p>
          </div>
        )}

        {statisticsError && (
          <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <FiAlertCircle className="mt-0.5 shrink-0" />

            <div>
              <p className="font-semibold">
                Chưa tải được dữ liệu doanh thu
              </p>

              <p className="mt-1">
                {statisticsError}
              </p>
            </div>
          </div>
        )}

        {/* =========================================
            THẺ THỐNG KÊ CHÍNH
        ========================================= */}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

          <StatCard
            title="Doanh thu hôm nay"
            value={
              loading
                ? "..."
                : formatCurrency(todayRevenue)
            }
            note=""
            icon={FiDollarSign}
            tone="gold"
          />

          <StatCard
            title="Đơn hàng hôm nay"
            value={loading ? "..." : todayOrders.length}
            note={`${activeOrders.length} đơn không bị hủy`}
            icon={FiShoppingBag}
            tone="blue"
          />

          <StatCard
            title="Đặt bàn hôm nay"
            value={loading ? "..." : todayBookings.length}
            note={`${pendingBookings.length} lượt đang chờ xác nhận`}
            icon={FiCalendar}
            tone="green"
          />

          <StatCard
            title="Đặt bàn chờ xác nhận"
            value={loading ? "..." : pendingBookings.length}
            note="Cần nhân viên kiểm tra và xử lý"
            icon={FiClock}
            tone="brown"
          />
        </div>

        {/* =========================================
            THỐNG KÊ BỔ SUNG
        ========================================= */}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">

          <StatCard
            title="Số hóa đơn"
            value={loading ? "..." : invoiceCount}
            note=""
            icon={FiFileText}
            tone="brown"
          />

          <StatCard
            title="Đơn đã thanh toán"
            value={loading ? "..." : paidOrders.length}
            note="Theo trạng thái đơn hàng"
            icon={FiCheckCircle}
            tone="green"
          />

          <StatCard
            title="Doanh thu trung bình / hóa đơn"
            value={
              loading
                ? "..."
                : formatCurrency(averageInvoice)
            }
            note="Doanh thu chia cho số hóa đơn"
            icon={FiTrendingUp}
            tone="gold"
          />
        </div>

        {/* =========================================
            BIỂU ĐỒ VÀ CÔNG VIỆC
        ========================================= */}

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">

          {/* BIỂU ĐỒ DOANH THU */}

          <section className="rounded-2xl border border-[#eadfce] bg-white p-5 shadow-sm xl:col-span-2">

            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-[#5c4033]">
                  Doanh thu 7 ngày gần nhất
                </h2>

                <p className="mt-1 text-sm text-[#9b8876]">
                  Dữ liệu được lấy từ hệ thống Thống kê.
                </p>
              </div>

              <Link
                to="/admin/features/thongke"
                className="rounded-lg bg-[#f5f1ea] px-3 py-1.5 text-xs font-semibold text-[#80604a] transition hover:bg-[#eee4d6]"
              >
                Xem thống kê
              </Link>
            </div>

            <RevenueChart
              data={revenueByDay}
              loading={loading}
            />

          </section>

          {/* CÔNG VIỆC CẦN XỬ LÝ */}

          <section className="rounded-2xl border border-[#eadfce] bg-white p-5 shadow-sm">

            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-[#5c4033]">
                  Cần xử lý
                </h2>

                <p className="mt-1 text-sm text-[#9b8876]">
                  Những công việc cần chú ý hôm nay.
                </p>
              </div>

              <FiActivity className="text-xl text-[#a67c52]" />
            </div>

            <div className="mt-5 space-y-3">

              <QuickAction
                to="/admin/features/datban"
                icon={FiCalendar}
                title="Đặt bàn chờ xác nhận"
                description="Kiểm tra yêu cầu mới"
                tone="gold"
                right={
                  <span className="text-lg font-bold text-[#a67c52]">
                    {loading ? "..." : pendingBookings.length}
                  </span>
                }
              />

              <QuickAction
                to="/admin/features/donhang"
                icon={FiShoppingBag}
                title="Đơn hàng hôm nay"
                description="Xem danh sách đơn hàng"
                tone="blue"
              />

              <QuickAction
                to="/admin/features/khonguyenlieu"
                icon={FiCheckCircle}
                title="Kiểm tra tồn kho"
                description="Mở quản lý nguyên liệu"
                tone="green"
              />

              <QuickAction
                to="/admin/features/thongke"
                icon={FiTrendingUp}
                title="Báo cáo kinh doanh"
                description="Theo dõi doanh thu và lợi nhuận"
                tone="brown"
              />

            </div>
          </section>
        </div>

        {/* =========================================
            THÔNG TIN HOẠT ĐỘNG
        ========================================= */}

        <section className="rounded-2xl border border-[#eadfce] bg-white p-5 shadow-sm">

          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-[#5c4033]">
                Tình hình hoạt động hôm nay
              </h2>

              <p className="mt-1 text-sm text-[#9b8876]">
                Tổng hợp nhanh tình trạng kinh doanh.
              </p>
            </div>

            <FiUsers className="text-xl text-[#a67c52]" />
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">

            <div className="rounded-xl bg-[#f5f1ea] p-4">
              <p className="text-sm text-[#806b5a]">
                Đơn hàng không bị hủy
              </p>

              <p className="mt-2 text-2xl font-bold text-[#5c4033]">
                {loading ? "..." : activeOrders.length}
              </p>
            </div>

            <div className="rounded-xl bg-[#f4f8f2] p-4">
              <p className="text-sm text-[#806b5a]">
                Lượt đặt bàn
              </p>

              <p className="mt-2 text-2xl font-bold text-green-700">
                {loading ? "..." : todayBookings.length}
              </p>
            </div>

            <div className="rounded-xl bg-[#fff8ec] p-4">
              <p className="text-sm text-[#806b5a]">
                Hóa đơn đã ghi nhận
              </p>

              <p className="mt-2 text-2xl font-bold text-[#a67c52]">
                {loading ? "..." : invoiceCount}
              </p>
            </div>

          </div>
        </section>

        {/* =========================================
            DANH SÁCH ĐẶT BÀN VÀ ĐƠN HÀNG
        ========================================= */}

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">

          {/* ĐẶT BÀN HÔM NAY */}

          <section className="overflow-hidden rounded-2xl border border-[#eadfce] bg-white shadow-sm">

            <div className="flex items-center justify-between gap-3 border-b border-[#f0e8dd] px-5 py-4">

              <div>
                <h2 className="font-bold text-[#5c4033]">
                  Đặt bàn hôm nay
                </h2>

                <p className="mt-1 text-xs text-[#9b8876]">
                  Các lượt đặt bàn mới nhất
                </p>
              </div>

              <Link
                to="/admin/features/datban"
                className="text-sm font-semibold text-[#a67c52] hover:underline"
              >
                Xem tất cả
              </Link>

            </div>

            {loading ? (
              <p className="p-5 text-sm text-[#9b8876]">
                Đang tải dữ liệu...
              </p>
            ) : recentBookings.length === 0 ? (
              <div className="p-8 text-center text-sm text-[#9b8876]">
                Chưa có lượt đặt bàn hôm nay.
              </div>
            ) : (
              <div className="divide-y divide-[#f3ede5]">

                {recentBookings.map((booking, index) => (
                  <div
                    key={
                      booking.id ||
                      booking.ma_dat_ban ||
                      index
                    }
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
                  >

                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#5c4033]">
                        {booking.ten_khach ||
                          booking.ho_ten ||
                          "Khách hàng"}
                      </p>

                      <p className="mt-1 text-xs text-[#9b8876]">
                        {booking.ma_dat_ban || "Đặt bàn"}
                        {" · "}
                        {booking.so_nguoi || 0} khách
                        {" · "}
                        {formatDateTime(
                          booking.thoi_gian_dat ||
                            booking.ngay_dat ||
                            booking.created_at
                        )}
                      </p>
                    </div>

                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusClass(
                        booking.trang_thai
                      )}`}
                    >
                      {getStatusLabel(booking.trang_thai)}
                    </span>

                  </div>
                ))}

              </div>
            )}
          </section>

          {/* ĐƠN HÀNG HÔM NAY */}

          <section className="overflow-hidden rounded-2xl border border-[#eadfce] bg-white shadow-sm">

            <div className="flex items-center justify-between gap-3 border-b border-[#f0e8dd] px-5 py-4">

              <div>
                <h2 className="font-bold text-[#5c4033]">
                  Đơn hàng hôm nay
                </h2>

                <p className="mt-1 text-xs text-[#9b8876]">
                  Các đơn hàng được ghi nhận gần đây
                </p>
              </div>

              <Link
                to="/admin/features/donhang"
                className="text-sm font-semibold text-[#a67c52] hover:underline"
              >
                Xem tất cả
              </Link>

            </div>

            {loading ? (
              <p className="p-5 text-sm text-[#9b8876]">
                Đang tải dữ liệu...
              </p>
            ) : recentOrders.length === 0 ? (
              <div className="p-8 text-center text-sm text-[#9b8876]">
                Chưa có đơn hàng hôm nay.
              </div>
            ) : (
              <div className="divide-y divide-[#f3ede5]">

                {recentOrders.map((order, index) => (
                  <div
                    key={
                      order.id ||
                      order.ma_don_hang ||
                      index
                    }
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
                  >

                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#5c4033]">
                        {order.ma_don_hang ||
                          order.ma_hoa_don ||
                          `Đơn hàng #${order.id || index + 1}`}
                      </p>

                      <p className="mt-1 text-xs text-[#9b8876]">
                        {formatDateTime(
                          order.gio_mo ||
                            order.ngay_tao ||
                            order.created_at
                        )}
                      </p>
                    </div>

                    <div className="text-right">
                      <span
                        className={`inline-block rounded-full px-2.5 py-1 text-xs font-semibold ${statusClass(
                          order.trang_thai
                        )}`}
                      >
                        {getStatusLabel(order.trang_thai)}
                      </span>
                    </div>

                  </div>
                ))}

              </div>
            )}
          </section>

        </div>

        {/* =========================================
            CHÂN TRANG / CẬP NHẬT
        ========================================= */}

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#a18b77]">

          <span>
            Dữ liệu tổng quan được làm mới tự động mỗi 60 giây.
          </span>

          <span>
            {lastUpdated
              ? `Cập nhật lúc ${lastUpdated.toLocaleTimeString("vi-VN")}`
              : "Chưa cập nhật"}
          </span>

        </div>

      </div>
    </div>
  );
}
