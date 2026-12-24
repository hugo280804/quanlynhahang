// ======================================================
// 1. IMPORT THƯ VIỆN VÀ COMPONENT
// ======================================================

// React Hooks
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

// React Router
import {
  NavLink,
  Outlet,
  useNavigate,
  useLocation,
} from "react-router-dom";

// Icons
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

// Components, services và hooks
import { logout } from "../utils/auth";
import StaffProfile from "../components/StaffProfile";
import staffApi from "../services/staffApi";
import ChatNoiBo from "../pages/chat/ChatNoiBo";
import useChatUnread from "../hooks/useChatUnread";

// Assets
import logo from "../assets/images.jpg";

// ======================================================
// 2. MENU ĐIỀU HƯỚNG NHÂN VIÊN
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
// 3. CẤU HÌNH NÚT CHAT NỔI
// ======================================================

const CHAT_BUTTON_SIZE = 64;
const CHAT_POSITION_KEY = "staff_chat_button_position";

// ======================================================
// 4. XỬ LÝ VÀ TRÍCH XUẤT DỮ LIỆU ĐƠN HÀNG
// ======================================================

// 4.1. Chuẩn hóa dữ liệu đơn hàng từ nhiều dạng response API.
const extractOrders = (response) => {
  const body = response?.data;

  if (Array.isArray(body?.data)) return body.data;
  if (Array.isArray(body?.data?.rows)) return body.data.rows;
  if (Array.isArray(body?.rows)) return body.rows;
  if (Array.isArray(body)) return body;
  if (Array.isArray(response)) return response;

  return [];
};

// 4.2. Lấy danh sách món ăn trong đơn hàng.
const getOrderItems = (order) => [
  ...(Array.isArray(order?.chi_tiet) ? order.chi_tiet : []),
  ...(Array.isArray(order?.mon_dat_truoc)
    ? order.mon_dat_truoc
    : []),
];

// 4.3. Kiểm tra toàn bộ món trong đơn đã hoàn thành hay chưa.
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
// 5. ĐỊNH DẠNG THỜI GIAN THÔNG BÁO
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
// 6. COMPONENT STAFF LAYOUT
// ======================================================

export default function StaffLayout() {
  // ----------------------------------------------------
  // 6.1. Khởi tạo điều hướng
  // ----------------------------------------------------

  const navigate = useNavigate();
  const location = useLocation();

  const currentItem =
    menuItems.find((item) =>
      location.pathname.startsWith(item.to)
    ) || menuItems[0];

  // ----------------------------------------------------
  // 6.2. Trạng thái chat nội bộ
  // ----------------------------------------------------

  const [chatOpen, setChatOpen] = useState(false);

  const {
    soTinChuaDoc,
    taiSoTinChuaDoc,
  } = useChatUnread();

  // ----------------------------------------------------
  // 6.3. Vị trí và trạng thái kéo thả nút chat
  // ----------------------------------------------------

  const [chatPosition, setChatPosition] = useState({
    x: 0,
    y: 0,
  });

  // Chỉ hiển thị nút sau khi đã đọc vị trí lưu trước đó.
  const [chatPositionReady, setChatPositionReady] = useState(false);

  // Lưu thông tin lần kéo hiện tại.
  const dragRef = useRef(null);

  // Ngăn sự kiện click sau khi vừa kéo nút.
  const suppressClickRef = useRef(false);

  // ----------------------------------------------------
  // 6.4. Giới hạn vị trí nút chat trong màn hình
  // ----------------------------------------------------

  const clampChatPosition = useCallback((x, y) => {
    const maxX = Math.max(
      8,
      window.innerWidth - CHAT_BUTTON_SIZE - 8
    );

    const maxY = Math.max(
      8,
      window.innerHeight - CHAT_BUTTON_SIZE - 8
    );

    return {
      x: Math.max(8, Math.min(x, maxX)),
      y: Math.max(8, Math.min(y, maxY)),
    };
  }, []);

  // ----------------------------------------------------
  // 6.5. Khôi phục vị trí nút chat đã lưu
  // ----------------------------------------------------

  useEffect(() => {
    let initialPosition = null;

    try {
      const savedPosition = localStorage.getItem(
        CHAT_POSITION_KEY
      );

      if (savedPosition) {
        const parsed = JSON.parse(savedPosition);

        if (
          Number.isFinite(parsed.x) &&
          Number.isFinite(parsed.y)
        ) {
          initialPosition = clampChatPosition(
            parsed.x,
            parsed.y
          );
        }
      }
    } catch (error) {
      console.error(
        "Không thể khôi phục vị trí nút chat:",
        error
      );
    }

    // Nếu chưa có vị trí đã lưu, đặt nút ở góc dưới bên phải.
    if (!initialPosition) {
      initialPosition = clampChatPosition(
        window.innerWidth - CHAT_BUTTON_SIZE - 24,
        window.innerHeight - CHAT_BUTTON_SIZE - 24
      );
    }

    setChatPosition(initialPosition);
    setChatPositionReady(true);
  }, [clampChatPosition]);

  // ----------------------------------------------------
  // 6.6. Lưu vị trí nút chat sau khi di chuyển
  // ----------------------------------------------------

  useEffect(() => {
    // Tránh lưu vị trí mặc định trước khi đọc localStorage.
    if (!chatPositionReady) return;

    try {
      localStorage.setItem(
        CHAT_POSITION_KEY,
        JSON.stringify(chatPosition)
      );
    } catch (error) {
      console.error(
        "Không thể lưu vị trí nút chat:",
        error
      );
    }
  }, [chatPosition, chatPositionReady]);

  // ----------------------------------------------------
  // 6.7. Điều chỉnh vị trí khi thay đổi kích thước màn hình
  // ----------------------------------------------------

  useEffect(() => {
    const handleResize = () => {
      setChatPosition((current) =>
        clampChatPosition(current.x, current.y)
      );
    };

    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
    };
  }, [clampChatPosition]);

  // ----------------------------------------------------
  // 6.8. Bắt đầu kéo nút chat
  // ----------------------------------------------------

  const handleChatPointerDown = (event) => {
    // Chỉ xử lý nút chuột chính.
    if (event.button !== 0) return;

    const rect = event.currentTarget.getBoundingClientRect();

    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: rect.left,
      originY: rect.top,
      moved: false,
    };

    suppressClickRef.current = false;

    // Giữ pointer để tiếp tục nhận sự kiện khi kéo ra ngoài nút.
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  // ----------------------------------------------------
  // 6.9. Di chuyển nút chat
  // ----------------------------------------------------

  const handleChatPointerMove = (event) => {
    const drag = dragRef.current;

    if (!drag || drag.pointerId !== event.pointerId) {
      return;
    }

    const deltaX = event.clientX - drag.startX;
    const deltaY = event.clientY - drag.startY;

    // Bỏ qua chuyển động nhỏ để tránh nhầm với thao tác nhấn.
    if (
      !drag.moved &&
      Math.abs(deltaX) + Math.abs(deltaY) < 6
    ) {
      return;
    }

    drag.moved = true;

    setChatPosition(
      clampChatPosition(
        drag.originX + deltaX,
        drag.originY + deltaY
      )
    );
  };

  // ----------------------------------------------------
  // 6.10. Kết thúc kéo nút chat
  // ----------------------------------------------------

  const handleChatPointerUp = (event) => {
    const drag = dragRef.current;

    if (!drag || drag.pointerId !== event.pointerId) {
      return;
    }

    suppressClickRef.current = drag.moved;
    dragRef.current = null;
  };

  // ----------------------------------------------------
  // 6.11. Mở chat và phân biệt thao tác kéo
  // ----------------------------------------------------

  const handleOpenChat = () => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }

    setChatOpen(true);
  };

  // ----------------------------------------------------
  // 6.12. Trạng thái thông báo đơn hàng
  // ----------------------------------------------------

  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [hasNewNotification, setHasNewNotification] = useState(false);

  const previousOrders = useRef(null);
  const notifiedOrders = useRef(new Set());

  const unreadCount = notifications.filter(
    (item) => !item.read
  ).length;

  // ----------------------------------------------------
  // 6.13. Cấu hình âm thanh thông báo
  // ----------------------------------------------------

  const [soundEnabled, setSoundEnabled] = useState(
    () =>
      localStorage.getItem("staff_notification_sound") === "true"
  );

  const soundEnabledRef = useRef(
    localStorage.getItem("staff_notification_sound") === "true"
  );

  const audioContextRef = useRef(null);

  // ====================================================
  // 7. XỬ LÝ PHÍM ESCAPE ĐÓNG CHAT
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
  // 8. PHÁT ÂM THANH THÔNG BÁO
  // ====================================================

  const playNotificationSound = useCallback(() => {
    if (!soundEnabledRef.current) return;

    const audioContext = audioContextRef.current;

    if (!audioContext || audioContext.state !== "running") {
      return;
    }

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

        gain.gain.setValueAtTime(
          0.0001,
          now + start
        );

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
      console.error(
        "Lỗi phát âm thanh thông báo:",
        error
      );
    }
  }, []);

  // ====================================================
  // 9. BẬT / TẮT ÂM THANH THÔNG BÁO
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
        console.warn(
          "Trình duyệt không hỗ trợ âm thanh."
        );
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
      console.error(
        "Không thể bật âm thanh:",
        error
      );
    }
  };

  // ====================================================
  // 10. TẢI VÀ KIỂM TRA THÔNG BÁO ĐƠN HÀNG
  // ====================================================

  const loadOrderNotifications = useCallback(async () => {
    try {
      const response = await staffApi.getOrders();
      const orders = extractOrders(response);

      // Lần đầu tải dữ liệu: ghi nhận trạng thái hiện tại.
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

      previousOrders.current = new Map(
        orders.map((order) => [
          String(order.id),
          isOrderCompleted(order),
        ])
      );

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
  // 11. TỰ ĐỘNG KIỂM TRA ĐƠN HÀNG MỖI 5 GIÂY
  // ====================================================

  useEffect(() => {
    loadOrderNotifications();

    const interval = setInterval(() => {
      loadOrderNotifications();
    }, 5000);

    return () => clearInterval(interval);
  }, [loadOrderNotifications]);

  // ====================================================
  // 12. GIẢI PHÓNG AUDIO KHI RỜI TRANG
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
  // 13. QUẢN LÝ TRẠNG THÁI ĐỌC THÔNG BÁO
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
  // 14. ĐIỀU KHIỂN BẢNG THÔNG BÁO
  // ====================================================

  const toggleNotifications = () => {
    setShowNotifications((current) => !current);
    setHasNewNotification(false);
  };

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
  // 15. XỬ LÝ ĐĂNG XUẤT
  // ====================================================

  const handleLogout = () => {
    const confirmed = window.confirm(
      "Bạn có chắc chắn muốn đăng xuất khỏi tài khoản nhân viên?"
    );

    if (!confirmed) return;

    logout();
    navigate("/login", { replace: true });
  };

  // ====================================================
  // 16. GIAO DIỆN CHÍNH STAFF LAYOUT
  // ====================================================

  return (
    <div className="min-h-screen bg-[#f5f1ea] text-[#46352b]">
      <div className="flex min-h-screen flex-col md:flex-row">

        {/* =================================================
            16.1. SIDEBAR - THANH ĐIỀU HƯỚNG
        ================================================= */}

        <aside className="z-20 flex w-full shrink-0 flex-col border-b border-[#e7dccd] bg-[#fffaf3] md:sticky md:top-0 md:h-screen md:w-[270px] md:border-b-0 md:border-r">

          {/* LOGO NHÀ HÀNG */}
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

            {/* THÔNG TIN KHU VỰC NHÂN VIÊN */}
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

          {/* MENU ĐIỀU HƯỚNG */}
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

            {/* THÔNG ĐIỆP GỢI Ý */}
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

          {/* THÔNG TIN TÀI KHOẢN VÀ ĐĂNG XUẤT */}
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
            16.2. KHU VỰC NỘI DUNG CHÍNH
        ================================================= */}

        <div className="flex min-h-screen min-w-0 flex-1 flex-col">

          {/* HEADER */}
          <header className="sticky top-0 z-20 border-b border-[#e7dccd] bg-[#fffaf3]/95 backdrop-blur-md">
            <div className="flex min-h-[76px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">

              {/* TIÊU ĐỀ VÀ ĐƯỜNG DẪN */}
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

              {/* CÁC NÚT CHỨC NĂNG HEADER */}
              <div className="flex shrink-0 items-center gap-3">

                {/* TRẠNG THÁI HOẠT ĐỘNG */}
                <div className="hidden items-center gap-2 rounded-full border border-[#e5d8c6] bg-white px-3 py-2 sm:flex">
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-50" />
                    <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
                  </span>

                  <span className="text-xs font-medium text-[#6d594b]">
                    Đang hoạt động
                  </span>
                </div>

                {/* NÚT BẬT / TẮT ÂM THANH */}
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

                {/* =================================================
                    16.2.1. KHU VỰC THÔNG BÁO
                ================================================= */}

                <div className="relative">

                  {/* NÚT CHUÔNG THÔNG BÁO */}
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

                  {/* DROPDOWN DANH SÁCH THÔNG BÁO */}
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

                        {/* DANH SÁCH THÔNG BÁO */}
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
                                  <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-emerald-100 bg-emerald-50 text-emerald-600">
                                    <FiCheckCircle size={22} />

                                    {!item.read && (
                                      <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full border-2 border-white bg-[#b94b3b]" />
                                    )}
                                  </div>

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

          {/* =================================================
              16.2.2. NỘI DUNG TRANG CON
          ================================================= */}

          <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
            <div className="mx-auto w-full max-w-[1600px]">
              <Outlet />
            </div>
          </main>

          {/* =================================================
              16.2.3. FOOTER
          ================================================= */}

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
          17. NÚT CHAT NỘI BỘ - XANH MESSENGER
      ================================================= */}

      {!chatOpen && chatPositionReady && (
        <button
          type="button"
          onClick={handleOpenChat}
          onPointerDown={handleChatPointerDown}
          onPointerMove={handleChatPointerMove}
          onPointerUp={handleChatPointerUp}
          onPointerCancel={handleChatPointerUp}
          title="Kéo để di chuyển • Nhấn để mở chat"
          aria-label={
            soTinChuaDoc > 0
              ? `Mở chat nội bộ, ${soTinChuaDoc} tin chưa đọc`
              : "Mở chat nội bộ"
          }
          aria-expanded={chatOpen}
          style={{
            left: `${chatPosition.x}px`,
            top: `${chatPosition.y}px`,
            touchAction: "none",
          }}
          className="group fixed z-[90] flex h-16 w-16 select-none items-center justify-center rounded-full border-[3px] border-white/80 bg-gradient-to-br from-[#60A5FA] via-[#2563EB] to-[#1D4ED8] text-white shadow-[0_8px_28px_rgba(37,99,235,0.38)] transition-[box-shadow,transform] duration-200 hover:scale-110 hover:shadow-[0_12px_35px_rgba(37,99,235,0.5)] active:scale-95 cursor-grab active:cursor-grabbing focus:outline-none focus:ring-4 focus:ring-blue-300/40"
        >
          {/* VIỀN TRANG TRÍ */}
          <span className="pointer-events-none absolute inset-[-6px] rounded-full border border-blue-300/60 opacity-0 transition duration-300 group-hover:scale-110 group-hover:opacity-100" />

          {/* ICON CHAT */}
          <span className="relative flex h-12 w-12 items-center justify-center rounded-full border border-white/20 bg-white/10 shadow-inner">
            <FiMessageCircle
              size={27}
              strokeWidth={2.2}
              className="transition-transform duration-300 group-hover:scale-110"
            />

            {/* CHẤM TRẠNG THÁI */}
            <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-[#2563EB] bg-emerald-400" />
          </span>

          {/* SỐ TIN NHẮN CHƯA ĐỌC */}
          {soTinChuaDoc > 0 && (
            <span className="absolute -right-1 -top-1 flex h-6 min-w-6 items-center justify-center rounded-full border-[2px] border-white bg-[#E53935] px-1.5 text-[10px] font-extrabold text-white shadow-md">
              {soTinChuaDoc > 99 ? "99+" : soTinChuaDoc}
            </span>
          )}

          {/* CHỮ GỢI Ý KHI DI CHUỘT */}
          <span className="pointer-events-none absolute right-[72px] top-1/2 hidden -translate-y-1/2 whitespace-nowrap rounded-lg bg-[#2563EB] px-3 py-2 text-xs font-semibold text-white opacity-0 shadow-lg transition duration-200 group-hover:opacity-100 sm:block">
            Chat nội bộ
          </span>
        </button>
      )}

      {/* =================================================
          18. CỬA SỔ CHAT NỘI BỘ
      ================================================= */}

      {chatOpen && (
        <div
          className="fixed inset-0 z-[120] flex items-end justify-end bg-black/30 p-3 backdrop-blur-[2px] sm:p-6"
          onMouseDown={(event) => {
            // Nhấn vùng nền bên ngoài để đóng chat.
            if (event.target === event.currentTarget) {
              setChatOpen(false);
            }
          }}
        >
          <div className="relative flex h-[min(720px,calc(100vh-48px))] w-full max-w-[440px] flex-col overflow-hidden rounded-2xl border border-[#e3d9ca] bg-[#f5f1ea] shadow-2xl">

            {/* NÚT ĐÓNG CỬA SỔ CHAT */}
            <button
              type="button"
              onClick={() => setChatOpen(false)}
              aria-label="Đóng chat"
              title="Đóng chat"
              className="absolute right-3 top-3 z-20 grid h-9 w-9 place-items-center rounded-full bg-white/90 text-[#5c4033] shadow-md transition hover:bg-[#eee5d8] focus:outline-none focus:ring-2 focus:ring-[#c8a97e]"
            >
              <FiX size={22} />
            </button>

            {/* COMPONENT CHAT NỘI BỘ */}
            <div className="min-h-0 flex-1 overflow-hidden bg-white">
              <ChatNoiBo onDaDoc={taiSoTinChuaDoc} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
