
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  NavLink,
  Outlet,
  useNavigate,
  useLocation,
} from "react-router-dom";

import {
  FiLogOut,
  FiBell,
  FiCheckCircle,
  FiCheck,
  FiX,
  FiClock,
  FiArrowRight,
  FiClipboard,
  FiInbox,
  FiVolume2,
  FiVolumeX,
  FiMessageCircle,
} from "react-icons/fi";

import { logout } from "../utils/auth";
import StaffProfile from "../components/StaffProfile";
import staffApi from "../services/staffApi";
import logo from "../assets/images.jpg";
import ChatNoiBo from "../pages/chat/ChatNoiBo";
import useChatUnread from "../hooks/useChatUnread";

// ======================================================
// MENU NHÂN VIÊN
// ======================================================
const menuItems = [
  {
    to: "/staff/goimon",
    label: "Gọi món",
    description: "Chọn bàn và thêm món",
    icon: "🍽️",
  },
  {
    to: "/staff/donhang",
    label: "Quản lý đơn hàng",
    description: "Theo dõi đơn gọi món",
    icon: "📋",
  },
  {
    to: "/staff/tachgopban",
    label: "Tách / gộp bàn",
    description: "Điều chỉnh bàn phục vụ",
    icon: "🪑",
  },
  {
    to: "/staff/thanhtoan",
    label: "Thanh toán",
    description: "Hóa đơn và thanh toán",
    icon: "💳",
  },
];

// ======================================================
// LẤY DỮ LIỆU ĐƠN HÀNG
// ======================================================
const extractOrders = (response) => {
  const body = response?.data;

  if (Array.isArray(body?.data)) return body.data;
  if (Array.isArray(body?.data?.rows)) return body.data.rows;
  if (Array.isArray(body?.rows)) return body.rows;
  if (Array.isArray(body)) return body;
  if (Array.isArray(response)) return response;

  return [];
};

// ======================================================
// LẤY DANH SÁCH MÓN CỦA ĐƠN
// ======================================================
const getOrderItems = (order) => [
  ...(Array.isArray(order?.chi_tiet) ? order.chi_tiet : []),
  ...(Array.isArray(order?.mon_dat_truoc)
    ? order.mon_dat_truoc
    : []),
];

// ======================================================
// KIỂM TRA ĐƠN ĐÃ HOÀN THÀNH
// ======================================================
const isOrderCompleted = (order) => {
  const items = getOrderItems(order).filter(
    (item) => item.trang_thai !== "da_huy"
  );

  return (
    items.length > 0 &&
    items.every((item) =>
      ["hoan_thanh", "da_phuc_vu"].includes(item.trang_thai)
    )
  );
};

// ======================================================
// ĐỊNH DẠNG THỜI GIAN
// ======================================================
const formatNotificationTime = (date) => {
  if (!date) return "";

  const value = new Date(date);

  if (Number.isNaN(value.getTime())) return "";

  return value.toLocaleTimeString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
  });
};

// ======================================================
// STAFF LAYOUT
// ======================================================
export default function StaffLayout() {
  const navigate = useNavigate();
  const location = useLocation();

  const currentItem =
    menuItems.find((item) =>
      location.pathname.startsWith(item.to)
    ) || menuItems[0];

  // ====================================================
  // STATE CHAT NỘI BỘ
  // ====================================================
  const [chatOpen, setChatOpen] = useState(false);
const {
  soTinChuaDoc,
  taiSoTinChuaDoc,
} = useChatUnread();
  // ====================================================
  // STATE THÔNG BÁO
  // ====================================================
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [hasNewNotification, setHasNewNotification] = useState(false);

  const previousOrders = useRef(null);
  const notifiedOrders = useRef(new Set());

  const unreadCount = notifications.filter(
    (item) => !item.read
  ).length;

  // ====================================================
  // CẤU HÌNH ÂM THANH
  // ====================================================
  const [soundEnabled, setSoundEnabled] = useState(
    () => localStorage.getItem("staff_notification_sound") === "true"
  );

  const soundEnabledRef = useRef(
    localStorage.getItem("staff_notification_sound") === "true"
  );

  const audioContextRef = useRef(null);

  // ====================================================
  // PHÍM ESCAPE ĐÓNG CHAT
  // ====================================================
  useEffect(() => {
    if (!chatOpen) return;

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setChatOpen(false);
      }
    };

    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("keydown", handleEscape);
    };
  }, [chatOpen]);

  // ====================================================
  // PHÁT ÂM THANH THÔNG BÁO
  // ====================================================
  const playNotificationSound = useCallback(() => {
    if (!soundEnabledRef.current) return;

    const audioContext = audioContextRef.current;

    if (!audioContext || audioContext.state !== "running") return;

    try {
      const now = audioContext.currentTime;

      const notes = [
        { frequency: 740, start: 0 },
        { frequency: 587, start: 0.22 },
        { frequency: 740, start: 0.65 },
        { frequency: 587, start: 0.87 },
      ];

      notes.forEach(({ frequency, start }) => {
        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();

        oscillator.type = "triangle";
        oscillator.frequency.setValueAtTime(
          frequency,
          now + start
        );

        gain.gain.setValueAtTime(0.0001, now + start);
        gain.gain.exponentialRampToValueAtTime(
          0.5,
          now + start + 0.02
        );
        gain.gain.exponentialRampToValueAtTime(
          0.0001,
          now + start + 0.28
        );

        oscillator.connect(gain);
        gain.connect(audioContext.destination);

        oscillator.start(now + start);
        oscillator.stop(now + start + 0.3);
      });
    } catch (error) {
      console.error("Lỗi phát âm thanh thông báo:", error);
    }
  }, []);

  // ====================================================
  // BẬT / TẮT ÂM THANH
  // ====================================================
  const toggleSound = async () => {
    const nextValue = !soundEnabledRef.current;

    soundEnabledRef.current = nextValue;
    setSoundEnabled(nextValue);

    localStorage.setItem(
      "staff_notification_sound",
      String(nextValue)
    );

    if (!nextValue) return;

    try {
      const AudioContextClass =
        window.AudioContext || window.webkitAudioContext;

      if (!AudioContextClass) {
        console.warn("Trình duyệt không hỗ trợ âm thanh.");
        return;
      }

      if (!audioContextRef.current) {
        audioContextRef.current = new AudioContextClass();
      }

      if (audioContextRef.current.state === "suspended") {
        await audioContextRef.current.resume();
      }

      playNotificationSound();
    } catch (error) {
      console.error("Không thể bật âm thanh:", error);
    }
  };

  // ====================================================
  // KIỂM TRA ĐƠN HÀNG
  // ====================================================
  const loadOrderNotifications = useCallback(async () => {
    try {
      const response = await staffApi.getOrders();
      const orders = extractOrders(response);

      // Lần đầu tải dữ liệu: không thông báo đơn cũ.
      if (previousOrders.current === null) {
        previousOrders.current = new Map(
          orders.map((order) => [
            String(order.id),
            isOrderCompleted(order),
          ])
        );

        return;
      }

      const previous = previousOrders.current;
      const newNotifications = [];

      orders.forEach((order) => {
        const id = String(order.id);

        const completed = isOrderCompleted(order);
        const wasCompleted = previous.get(id);

        // Đơn vừa chuyển từ chưa hoàn thành sang hoàn thành.
        if (
          completed &&
          wasCompleted === false &&
          !notifiedOrders.current.has(id)
        ) {
          notifiedOrders.current.add(id);

          newNotifications.push({
            id: `order-${id}`,
            orderId: order.id,
            maDon: order.ma_don || `Đơn #${order.id}`,
            maBan: order.ma_ban || "Chưa xác định",
            tenKhuVuc: order.ten_khu_vuc || "",
            createdAt: new Date().toISOString(),
            read: false,
          });
        }
      });

      // Cập nhật trạng thái mới nhất.
      previousOrders.current = new Map(
        orders.map((order) => [
          String(order.id),
          isOrderCompleted(order),
        ])
      );

      // Thêm thông báo mới và phát âm thanh.
      if (newNotifications.length > 0) {
        setNotifications((current) => [
          ...newNotifications.reverse(),
          ...current,
        ]);

        setHasNewNotification(true);
        playNotificationSound();
      }
    } catch (error) {
      console.error(
        "Không thể tải thông báo đơn hàng:",
        error
      );
    }
  }, [playNotificationSound]);

  // ====================================================
  // TỰ ĐỘNG KIỂM TRA MỖI 5 GIÂY
  // ====================================================
  useEffect(() => {
    loadOrderNotifications();

    const interval = setInterval(() => {
      loadOrderNotifications();
    }, 5000);

    return () => clearInterval(interval);
  }, [loadOrderNotifications]);

  // ====================================================
  // GIẢI PHÓNG AUDIO KHI RỜI TRANG
  // ====================================================
  useEffect(() => {
    return () => {
      if (audioContextRef.current) {
        audioContextRef.current.close().catch(() => {});
        audioContextRef.current = null;
      }
    };
  }, []);

  // ====================================================
  // ĐÁNH DẤU MỘT THÔNG BÁO ĐÃ ĐỌC
  // ====================================================
  const markAsRead = (id) => {
    setNotifications((current) =>
      current.map((item) =>
        item.id === id
          ? { ...item, read: true }
          : item
      )
    );
  };

  // ====================================================
  // ĐÁNH DẤU TẤT CẢ ĐÃ ĐỌC
  // ====================================================
  const markAllAsRead = () => {
    setNotifications((current) =>
      current.map((item) => ({
        ...item,
        read: true,
      }))
    );

    setHasNewNotification(false);
  };

  // ====================================================
  // MỞ / ĐÓNG THÔNG BÁO
  // ====================================================
  const toggleNotifications = () => {
    setShowNotifications((current) => !current);
    setHasNewNotification(false);
  };

  // ====================================================
  // NHẤN VÀO THÔNG BÁO
  // ====================================================
  const handleOpenNotification = (item) => {
    markAsRead(item.id);
    setShowNotifications(false);

    navigate("/staff/donhang", {
      state: {
        orderId: item.orderId,
      },
    });
  };

  // ====================================================
  // ĐĂNG XUẤT
  // ====================================================
  const handleLogout = () => {
    const confirmed = window.confirm(
      "Bạn có chắc chắn muốn đăng xuất khỏi tài khoản nhân viên?"
    );

    if (!confirmed) return;

    logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#f5f1ea] text-[#46352b]">
      <div className="flex min-h-screen flex-col md:flex-row">

        {/* =================================================
            SIDEBAR
        ================================================= */}
        <aside className="z-20 flex w-full shrink-0 flex-col border-b border-[#e7dccd] bg-[#fffaf3] md:sticky md:top-0 md:h-screen md:w-[270px] md:border-b-0 md:border-r">

          {/* LOGO */}
          <div className="border-b border-[#eee4d7] px-5 py-5 md:px-5 md:py-6">
            <div className="flex items-center gap-3">
              <div className="relative h-14 w-14 shrink-0 rounded-full border-2 border-[#c8a97e] bg-[#fffaf3] p-1 shadow-[0_3px_10px_rgba(92,64,51,0.12)] transition duration-300 hover:scale-105 sm:h-16 sm:w-16">
                <div className="h-full w-full overflow-hidden rounded-full border border-[#e8d7ba] bg-white">
                  <img
                    src={logo}
                    alt="Logo nhà hàng Cơm Việt"
                    className="h-full w-full rounded-full object-cover"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />
                </div>
              </div>

              <div className="min-w-0">
                <h1 className="whitespace-nowrap font-serif text-xl font-bold leading-none tracking-[0.04em] text-[#493426] sm:text-2xl sm:tracking-[0.07em]">
                  CƠM VIỆT
                </h1>

                <div className="mt-2 flex items-center gap-1.5">
                  <span className="h-px w-4 shrink-0 bg-[#c8a97e]" />

                  <p className="whitespace-nowrap text-[9px] font-semibold uppercase tracking-[0.15em] text-[#a17c4d]">
                    Restaurant System
                  </p>

                  <span className="h-px w-4 shrink-0 bg-[#c8a97e]" />
                </div>
              </div>
            </div>

            {/* TÀI KHOẢN */}
            <div className="mt-5 flex items-center gap-3 rounded-xl border border-[#eee2d2] bg-[#f8f1e7] p-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-xl shadow-sm">
                👨🏻‍🍳
              </div>

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-[#5c4033]">
                  Khu vực nhân viên
                </p>

                <p className="mt-1 flex items-center gap-1.5 text-xs text-[#8d7968]">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  Không gian làm việc
                </p>
              </div>
            </div>
          </div>

          {/* MENU */}
          <nav className="flex-1 overflow-y-auto px-3 py-4 md:px-4 md:py-5">
            <p className="mb-3 hidden px-3 text-[10px] font-bold uppercase tracking-[1.8px] text-[#b09a84] md:block">
              Không gian làm việc
            </p>

            <div className="flex gap-2 overflow-x-auto pb-1 md:flex-col md:overflow-visible">
              {menuItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    [
                      "group relative flex shrink-0 items-center gap-3 rounded-xl px-3 py-3 transition-all duration-200 md:w-full md:px-3.5",
                      isActive
                        ? "bg-[#5c4033] text-white shadow-lg shadow-[#5c4033]/15"
                        : "text-[#796657] hover:bg-[#f3eadd] hover:text-[#5c4033]",
                    ].join(" ")
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span
                        className={[
                          "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xl transition-colors",
                          isActive
                            ? "bg-white/10"
                            : "bg-[#f4ebdf] group-hover:bg-white",
                        ].join(" ")}
                      >
                        {item.icon}
                      </span>

                      <span className="min-w-0 flex-1">
                        <span className="block whitespace-nowrap text-sm font-semibold">
                          {item.label}
                        </span>

                        <span
                          className={[
                            "mt-1 hidden text-[11px] md:block",
                            isActive
                              ? "text-[#ead9c4]"
                              : "text-[#a18b77]",
                          ].join(" ")}
                        >
                          {item.description}
                        </span>
                      </span>

                      {isActive && (
                        <span className="hidden h-2 w-2 shrink-0 rounded-full bg-[#d9b477] md:block" />
                      )}
                    </>
                  )}
                </NavLink>
              ))}
            </div>

            {/* GỢI Ý */}
            <div className="mt-6 hidden rounded-2xl border border-[#eadcc8] bg-gradient-to-br from-[#f7eddf] to-[#fffaf3] p-4 md:block">
              <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-white text-lg shadow-sm">
                ✨
              </div>

              <p className="text-sm font-bold text-[#5c4033]">
                Phục vụ tận tâm
              </p>

              <p className="mt-1.5 text-xs leading-5 text-[#8d7968]">
                Thao tác nhanh chóng, phục vụ chu đáo và mang đến trải nghiệm
                tốt nhất cho khách hàng.
              </p>
            </div>
          </nav>

          {/* TÀI KHOẢN VÀ ĐĂNG XUẤT */}
          <div className="border-t border-[#eee4d7] p-3 md:p-4">
            <p className="mb-3 px-1 text-[10px] font-bold uppercase tracking-[1.5px] text-[#b09a84]">
              Tài khoản của tôi
            </p>

            <StaffProfile />

            <button
              type="button"
              onClick={handleLogout}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-[#ead8d2] bg-white px-4 py-2.5 text-sm font-semibold text-[#a34c3c] transition hover:border-[#a34c3c] hover:bg-[#fff2ef]"
            >
              <FiLogOut size={16} />
              Đăng xuất
            </button>
          </div>

          {/* FOOTER SIDEBAR */}
          <div className="hidden border-t border-[#eee4d7] p-4 md:block">
            <div className="flex items-center justify-between rounded-xl bg-[#f8f3eb] px-3 py-3">
              <div>
                <p className="text-xs font-semibold text-[#5c4033]">
                  Cơm Việt
                </p>

                <p className="mt-1 text-[10px] text-[#a18b77]">
                  Hệ thống quản lý nhà hàng
                </p>
              </div>

              <span className="text-xl">🌾</span>
            </div>
          </div>
        </aside>

        {/* =================================================
            MAIN
        ================================================= */}
        <div className="flex min-h-screen min-w-0 flex-1 flex-col">

          {/* HEADER */}
          <header className="sticky top-0 z-20 border-b border-[#e7dccd] bg-[#fffaf3]/95 backdrop-blur-md">
            <div className="flex min-h-[76px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">

              {/* TIÊU ĐỀ */}
              <div className="min-w-0">
                <div className="mb-1.5 flex items-center gap-2 text-xs text-[#a18b77]">
                  <span>🏠</span>
                  <span>Nhân viên</span>
                  <span>/</span>
                  <span className="font-medium text-[#8a6248]">
                    {currentItem.label}
                  </span>
                </div>

                <h2 className="truncate text-lg font-bold text-[#5c4033] sm:text-xl">
                  {currentItem.label}
                </h2>
              </div>

              {/* HEADER ACTIONS */}
              <div className="flex shrink-0 items-center gap-3">

                {/* TRẠNG THÁI */}
                <div className="hidden items-center gap-2 rounded-full border border-[#e5d8c6] bg-white px-3 py-2 sm:flex">
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-50" />
                    <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
                  </span>

                  <span className="text-xs font-medium text-[#6d594b]">
                    Đang hoạt động
                  </span>
                </div>

                {/* NÚT ÂM THANH */}
                <button
                  type="button"
                  onClick={toggleSound}
                  title={
                    soundEnabled
                      ? "Tắt âm thanh thông báo"
                      : "Bật âm thanh thông báo"
                  }
                  aria-label="Bật hoặc tắt âm thanh thông báo"
                  aria-pressed={soundEnabled}
                  className={`flex h-11 w-11 items-center justify-center rounded-xl border shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${
                    soundEnabled
                      ? "border-[#c8a97e] bg-[#f8f1e7] text-[#8a6248]"
                      : "border-[#e5d8c6] bg-white text-[#9a846f] hover:bg-[#fbf5eb]"
                  }`}
                >
                  {soundEnabled ? (
                    <FiVolume2 size={20} />
                  ) : (
                    <FiVolumeX size={20} />
                  )}
                </button>

                {/* THÔNG BÁO */}
                <div className="relative">

                  {/* NÚT CHUÔNG */}
                  <button
                    type="button"
                    onClick={toggleNotifications}
                    aria-label="Thông báo"
                    aria-expanded={showNotifications}
                    className={`group relative flex h-11 w-11 items-center justify-center rounded-xl border bg-white text-[#5c4033] shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-[#c8a97e] hover:bg-[#fbf5eb] hover:shadow-md ${
                      showNotifications
                        ? "border-[#c8a97e] bg-[#f8f1e7]"
                        : "border-[#e5d8c6]"
                    }`}
                  >
                    <FiBell
                      size={21}
                      className={`transition-transform duration-300 ${
                        hasNewNotification
                          ? "animate-bounce"
                          : "group-hover:rotate-12"
                      }`}
                    />

                    {unreadCount > 0 && (
                      <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-[#fffaf3] bg-[#b94b3b] px-1 text-[10px] font-bold text-white shadow-sm">
                        {unreadCount > 99 ? "99+" : unreadCount}
                      </span>
                    )}

                    {unreadCount > 0 && (
                      <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-[#d7a34b] ring-2 ring-white" />
                    )}
                  </button>

                  {/* DROPDOWN */}
                  {showNotifications && (
                    <>
                      <button
                        type="button"
                        aria-label="Đóng bảng thông báo"
                        className="fixed inset-0 z-30 cursor-default"
                        onClick={() => setShowNotifications(false)}
                      />

                      <div className="absolute right-0 top-[58px] z-40 w-[min(390px,calc(100vw-28px))] overflow-hidden rounded-2xl border border-[#e8ddce] bg-[#fffdf9] shadow-[0_16px_50px_rgba(67,48,34,0.18)] animate-in fade-in slide-in-from-top-2 duration-200">

                        {/* HEADER DROPDOWN */}
                        <div className="relative overflow-hidden bg-gradient-to-r from-[#5c4033] to-[#79583f] px-5 py-5 text-white">
                          <div className="absolute -right-5 -top-10 h-32 w-32 rounded-full border border-white/10" />
                          <div className="absolute -right-1 -top-4 h-20 w-20 rounded-full border border-white/10" />

                          <div className="relative flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3">
                              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-white/10">
                                <FiBell size={21} />
                              </div>

                              <div>
                                <h3 className="text-base font-bold tracking-wide">
                                  Thông báo
                                </h3>

                                <p className="mt-1 text-xs text-[#ead9c4]">
                                  Cập nhật hoạt động nhà hàng
                                </p>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => setShowNotifications(false)}
                              className="rounded-lg p-2 text-white/80 transition hover:bg-white/10 hover:text-white"
                              aria-label="Đóng thông báo"
                            >
                              <FiX size={19} />
                            </button>
                          </div>

                          <div className="relative mt-4 flex items-center justify-between">
                            <div className="flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5">
                              <span className="h-2 w-2 rounded-full bg-[#e7bd73]" />

                              <span className="text-xs font-medium text-white">
                                {unreadCount} chưa đọc
                              </span>
                            </div>

                            {notifications.length > 0 && (
                              <button
                                type="button"
                                onClick={markAllAsRead}
                                className="flex items-center gap-1.5 text-xs font-semibold text-[#f0d7aa] transition hover:text-white"
                              >
                                <FiCheck size={14} />
                                Đọc tất cả
                              </button>
                            )}
                          </div>
                        </div>

                        {/* DANH SÁCH */}
                        <div className="max-h-[390px] overflow-y-auto">
                          {notifications.length === 0 ? (
                            <div className="px-6 py-12 text-center">
                              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-[#eee2d2] bg-[#f8f1e7] text-[#a67c52]">
                                <FiInbox size={29} />
                              </div>

                              <h4 className="mt-4 text-sm font-bold text-[#5c4033]">
                                Bạn chưa có thông báo
                              </h4>

                              <p className="mx-auto mt-2 max-w-[230px] text-xs leading-5 text-[#a18b77]">
                                Khi nhà bếp hoàn thành món ăn, thông báo sẽ
                                được hiển thị tại đây.
                              </p>
                            </div>
                          ) : (
                            <div className="p-2">
                              {notifications.map((item) => (
                                <button
                                  key={item.id}
                                  type="button"
                                  onClick={() =>
                                    handleOpenNotification(item)
                                  }
                                  className={`group mb-1 flex w-full gap-3 rounded-xl border p-3.5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm ${
                                    !item.read
                                      ? "border-[#eddfc9] bg-[#fbf5eb] hover:bg-[#f8efdf]"
                                      : "border-transparent bg-white hover:border-[#eee2d2] hover:bg-[#fffaf3]"
                                  }`}
                                >
                                  {/* ICON */}
                                  <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-emerald-100 bg-emerald-50 text-emerald-600">
                                    <FiCheckCircle size={22} />

                                    {!item.read && (
                                      <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full border-2 border-white bg-[#b94b3b]" />
                                    )}
                                  </div>

                                  {/* NỘI DUNG */}
                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-start justify-between gap-2">
                                      <p className="text-[13px] font-bold leading-5 text-[#5c4033]">
                                        Bếp đã hoàn thành đơn hàng
                                      </p>

                                      <FiArrowRight
                                        size={15}
                                        className="mt-0.5 shrink-0 text-[#b49a7d] transition group-hover:translate-x-1 group-hover:text-[#8a6248]"
                                      />
                                    </div>

                                    <p className="mt-1.5 text-xs text-[#806b58]">
                                      Đơn hàng{" "}
                                      <span className="font-bold text-[#8a6248]">
                                        {item.maDon}
                                      </span>
                                    </p>

                                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                                      <span className="flex items-center gap-1 text-[11px] text-[#9a846f]">
                                        <FiClipboard size={12} />
                                        Bàn {item.maBan}
                                      </span>

                                      {item.tenKhuVuc && (
                                        <span className="text-[11px] text-[#9a846f]">
                                          {item.tenKhuVuc}
                                        </span>
                                      )}
                                    </div>

                                    <div className="mt-2.5 flex items-center justify-between">
                                      <span className="flex items-center gap-1 text-[10px] text-[#ad9b87]">
                                        <FiClock size={11} />
                                        {formatNotificationTime(item.createdAt)}
                                      </span>

                                      <span className="text-[10px] font-semibold text-[#a67c52] opacity-0 transition group-hover:opacity-100">
                                        Xem đơn hàng
                                      </span>
                                    </div>
                                  </div>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* FOOTER DROPDOWN */}
                        <div className="border-t border-[#eee4d7] bg-[#fbf7f0] p-3">
                          <button
                            type="button"
                            onClick={() => {
                              setShowNotifications(false);
                              navigate("/staff/donhang");
                            }}
                            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#5c4033] px-4 py-3 text-xs font-bold text-white shadow-sm transition hover:bg-[#76543f] hover:shadow-md"
                          >
                            <FiClipboard size={15} />
                            Xem quản lý đơn hàng
                            <FiArrowRight size={14} />
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          </header>

          {/* NỘI DUNG TRANG */}
          <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
            <div className="mx-auto w-full max-w-[1600px]">
              <Outlet />
            </div>
          </main>

          {/* FOOTER */}
          <footer className="border-t border-[#e7dccd] bg-[#fffaf3]/70 px-5 py-4 sm:px-8">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#a18b77]">
              <p>
                © {new Date().getFullYear()} Cơm Việt. Hệ thống quản lý nhà hàng.
              </p>

              <p className="flex items-center gap-1.5">
                <span>Được vận hành với</span>
                <span className="text-[#b58b52]">♥</span>
              </p>
            </div>
          </footer>
        </div>
      </div>

      {/* =================================================
          NÚT CHAT NỘI BỘ
      ================================================= */}
      <button
        type="button"
        onClick={() => setChatOpen((prev) => !prev)}
        aria-label={chatOpen ? "Đóng chat nội bộ" : "Mở chat nội bộ"}
        aria-expanded={chatOpen}
        className="fixed bottom-5 right-5 z-[90] flex items-center gap-2 rounded-full bg-[#5c4033] px-5 py-3.5 text-sm font-bold text-white shadow-[0_8px_25px_rgba(92,64,51,0.3)] transition hover:-translate-y-1 hover:bg-[#76543f] hover:shadow-lg"
      >
        {chatOpen ? (
          <FiX size={19} />
        ) : (
          <FiMessageCircle size={19} />
        )}

        {chatOpen ? "Đóng chat" : "Chat nội bộ"}
      </button>

    
      {/* =================================================
          NÚT CHAT NỘI BỘ
      ================================================= */}
      {!chatOpen && (
        <button
          type="button"
          onClick={() => setChatOpen(true)}
          title="Mở chat nội bộ"
          aria-label="Mở chat nội bộ"
          className="fixed bottom-6 right-6 z-[90] flex items-center gap-2.5 rounded-full bg-[#5c4033] px-5 py-3 text-white shadow-xl transition-all duration-300 hover:-translate-y-1 hover:bg-[#76543f] hover:shadow-2xl"
        >
          <FiMessageCircle size={20} />

          <span className="text-sm font-semibold">
            Chat nội bộ
          </span>
        </button>
      )}

      {/* =================================================
          CỬA SỔ CHAT GIỐNG ADMIN VÀ BẾP
      ================================================= */}

      {/* =================================================
          NÚT CHAT NỘI BỘ
      ================================================= */}
      {!chatOpen && (
        <button
          type="button"
          onClick={() => setChatOpen(true)}
          title="Mở chat nội bộ"
          aria-label={
            soTinChuaDoc > 0
              ? `Mở chat nội bộ, ${soTinChuaDoc} tin chưa đọc`
              : "Mở chat nội bộ"
          }
          className="fixed bottom-6 right-6 z-[90] flex items-center gap-2.5 rounded-full bg-[#5c4033] px-5 py-3.5 text-white shadow-[0_8px_25px_rgba(92,64,51,0.3)] transition-all duration-300 hover:-translate-y-1 hover:bg-[#76543f] hover:shadow-2xl focus:outline-none focus:ring-4 focus:ring-[#c8a97e]/50"
        >
          <span className="relative">
            <FiMessageCircle size={20} />

            {soTinChuaDoc > 0 && (
              <span className="absolute -right-3 -top-3 grid h-5 min-w-5 place-items-center rounded-full border-2 border-[#5c4033] bg-[#c0392b] px-1 text-[10px] font-bold text-white">
                {soTinChuaDoc > 99 ? "99+" : soTinChuaDoc}
              </span>
            )}
          </span>

          <span className="text-sm font-semibold">
            Chat nội bộ
          </span>
        </button>
      )}

      {/* =================================================
          CỬA SỔ CHAT NỘI BỘ
      ================================================= */}
    {chatOpen && (
  <div
    className="fixed inset-0 z-[120] flex items-end justify-end bg-black/30 p-3 backdrop-blur-[2px] sm:p-6"
    onMouseDown={(event) => {
      if (event.target === event.currentTarget) {
        setChatOpen(false);
      }
    }}
  >
    <div className="relative flex h-[min(720px,calc(100vh-48px))] w-full max-w-[440px] flex-col overflow-hidden rounded-2xl border border-[#e3d9ca] bg-[#f5f1ea] shadow-2xl">

      {/* NÚT ĐÓNG CHAT */}
      <button
        type="button"
        onClick={() => setChatOpen(false)}
        aria-label="Đóng chat"
        title="Đóng chat"
        className="absolute right-3 top-3 z-20 grid h-9 w-9 place-items-center rounded-full bg-white/90 text-[#5c4033] shadow-md transition hover:bg-[#eee5d8] focus:outline-none focus:ring-2 focus:ring-[#c8a97e]"
      >
        <FiX size={22} />
      </button>

      {/* NỘI DUNG CHAT */}
      <div className="min-h-0 flex-1 overflow-hidden bg-white">
        <ChatNoiBo onDaDoc={taiSoTinChuaDoc} />
      </div>
    </div>
  </div>
)}

    </div>
  );
}


  

