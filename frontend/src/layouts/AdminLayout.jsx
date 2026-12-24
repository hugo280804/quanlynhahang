
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import { Outlet, useLocation } from "react-router-dom";

import {
  FiMessageCircle,
  FiX,
  FiCpu,
} from "react-icons/fi";

import Sidebar, { NAV_ITEMS } from "./Sidebar";
import ChatNoiBo from "../pages/chat/ChatNoiBo";
import useChatUnread from "../hooks/useChatUnread";
import TroLyAI from "../pages/admin/features/TroLyAI";

// ======================================================
// 1. CẤU HÌNH API VÀ HEADER XÁC THỰC
// ======================================================

const API_BASE = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/$/, "");

// Lấy token nhân viên và tạo header gửi API
const getAuthHeaders = () => {
  const token = sessionStorage.getItem("token");

  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

// ======================================================
// 2. CẤU HÌNH ĐƯỜNG DẪN ICON SVG
// ======================================================

const paths = {
  bell: "M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9zM13.7 21a2 2 0 0 1-3.4 0",
  menuBtn: "M4 6h16M4 12h16M4 18h16",
  panel:
    "M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM9 5v14",
  check: "M5 12l5 5 9-10",
  close: "M6 6l12 12M18 6L6 18",
};

// ======================================================
// 3. COMPONENT ICON SVG
// ======================================================

function Icon({ name, size = 20 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="shrink-0"
    >
      <path d={paths[name] || paths.close} />
    </svg>
  );
}

// ======================================================
// 4. XÁC ĐỊNH TIÊU ĐỀ TRANG HIỆN TẠI
// ======================================================

const getPageTitle = (pathname) => {
  const allItems = NAV_ITEMS.flatMap((item) =>
    item.children ? item.children : [item]
  );

  const validItems = allItems
    .filter((item) => item.to)
    .sort((a, b) => b.to.length - a.to.length);

  const currentItem = validItems.find(
    (item) =>
      pathname === item.to ||
      pathname.startsWith(item.to + "/")
  );

  return currentItem?.label || "Tổng quan";
};

// ======================================================
// 5. HOOK ĐỒNG HỒ THỜI GIAN THỰC
// ======================================================

function useNow() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 30000);

    return () => clearInterval(timer);
  }, []);

  return now;
}

// ======================================================
// 6. XÁC ĐỊNH CA PHỤC VỤ
// ======================================================

function getShift(hour) {
  if (hour >= 6 && hour < 10) return "Ca sáng";
  if (hour >= 10 && hour < 14) return "Ca trưa";
  if (hour >= 14 && hour < 17) return "Ca chiều";
  if (hour >= 17 && hour < 22) return "Ca tối";

  return "Ngoài giờ phục vụ";
}

// ======================================================
// 7. XÁC ĐỊNH LỜI CHÀO THEO THỜI GIAN
// ======================================================

function getGreeting(hour) {
  if (hour < 11) return "Chào buổi sáng";
  if (hour < 14) return "Chào buổi trưa";
  if (hour < 18) return "Chào buổi chiều";

  return "Chào buổi tối";
}

// ======================================================
// 8. TÍNH THỜI GIAN ĐÃ TRÔI QUA CỦA THÔNG BÁO
// ======================================================

function timeAgo(date, now) {
  const minutes = Math.max(
    0,
    Math.floor((now - date) / 60000)
  );

  if (minutes < 1) return "Vừa xong";
  if (minutes < 60) return `${minutes} phút trước`;

  const hours = Math.floor(minutes / 60);

  if (hours < 24) return `${hours} giờ trước`;

  return `${Math.floor(hours / 24)} ngày trước`;
}

// ======================================================
// 9. ĐỌC TRẠNG THÁI THU GỌN SIDEBAR
// ======================================================

function readCollapsed() {
  try {
    return localStorage.getItem("al-collapsed") === "1";
  } catch {
    return false;
  }
}

// ======================================================
// 10. CẤU HÌNH NÚT CHAT VÀ AI
// ======================================================

const CHAT_POSITION_KEY = "admin_chat_button_position";
const AI_POSITION_KEY = "admin_ai_button_position";

const FLOAT_BUTTON_SIZE = 64;
const FLOAT_BUTTON_GAP = 24;

// ======================================================
// 11. COMPONENT LAYOUT QUẢN TRỊ
// ======================================================

export default function AdminLayout({
  restaurantName = "Cơm Việt",
  user = { name: "Admin", role: "Quản trị viên" },
  onLogout = () => {},
}) {
  // ----------------------------------------------------
  // 11.1. CHUẨN HÓA THÔNG TIN NGƯỜI DÙNG
  // ----------------------------------------------------

  const safeUser = {
    name: user?.name || "Admin",
    role: user?.role || "Quản trị viên",
  };

  // ----------------------------------------------------
  // 11.2. KHỞI TẠO TRẠNG THÁI GIAO DIỆN
  // ----------------------------------------------------

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(readCollapsed);

  const [isOpenForBusiness, setIsOpenForBusiness] =
    useState(true);

  const [noticeOpen, setNoticeOpen] = useState(false);

  const [toasts, setToasts] = useState([]);
  const [notices, setNotices] = useState([]);

  // Trạng thái cửa sổ chat và trợ lý AI
  const [chatOpen, setChatOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);

  // ----------------------------------------------------
  // 11.3. KHỞI TẠO HOOK VÀ THAM CHIẾU
  // ----------------------------------------------------

  const { soTinChuaDoc, taiSoTinChuaDoc } = useChatUnread();

  const { pathname } = useLocation();

  const now = useNow();

  const noticeRef = useRef(null);

  const nextId = useRef(100);

  const toastTimers = useRef(new Map());

  const seenNoticeIds = useRef(null);

  const pollingRef = useRef(false);

  // ----------------------------------------------------
  // 11.4. DỮ LIỆU HIỂN THỊ TRÊN HEADER
  // ----------------------------------------------------

  const title = getPageTitle(pathname);

  const unread = notices.filter((notice) => !notice.read).length;

  const time = now.toLocaleTimeString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  const date = now.toLocaleDateString("vi-VN", {
    weekday: "long",
    day: "numeric",
    month: "numeric",
  });

  // ====================================================
  // 12. QUẢN LÝ VỊ TRÍ HAI NÚT NỔI
  // ====================================================

  const [chatPosition, setChatPosition] = useState({
    x: 0,
    y: 0,
  });

  const [aiPosition, setAiPosition] = useState({
    x: 0,
    y: 0,
  });

  const [chatPositionReady, setChatPositionReady] =
    useState(false);

  const [aiPositionReady, setAiPositionReady] =
    useState(false);

  // Quản lý thao tác kéo nút Chat
  const chatDragRef = useRef({
    dragging: false,
    moved: false,
    startX: 0,
    startY: 0,
    initialX: 0,
    initialY: 0,
  });

  // Quản lý thao tác kéo nút AI
  const aiDragRef = useRef({
    dragging: false,
    moved: false,
    startX: 0,
    startY: 0,
    initialX: 0,
    initialY: 0,
  });

  const chatMovedRef = useRef(false);
  const aiMovedRef = useRef(false);

  // ----------------------------------------------------
  // 12.1. HÀM GIỚI HẠN VỊ TRÍ TRONG MÀN HÌNH
  // ----------------------------------------------------

  const clampPosition = (x, y) => ({
    x: Math.max(
      0,
      Math.min(
        x,
        window.innerWidth - FLOAT_BUTTON_SIZE
      )
    ),
    y: Math.max(
      0,
      Math.min(
        y,
        window.innerHeight - FLOAT_BUTTON_SIZE
      )
    ),
  });

  // ----------------------------------------------------
  // 12.2. VỊ TRÍ MẶC ĐỊNH CỦA NÚT CHAT
  // ----------------------------------------------------

  const getDefaultChatPosition = () => ({
    x: Math.max(
      0,
      window.innerWidth - FLOAT_BUTTON_SIZE - FLOAT_BUTTON_GAP
    ),
    y: Math.max(
      0,
      window.innerHeight - FLOAT_BUTTON_SIZE - FLOAT_BUTTON_GAP
    ),
  });

  // ----------------------------------------------------
  // 12.3. VỊ TRÍ MẶC ĐỊNH CỦA NÚT AI
  // ----------------------------------------------------

  const getDefaultAiPosition = () => ({
    x: Math.max(
      0,
      window.innerWidth - FLOAT_BUTTON_SIZE - FLOAT_BUTTON_GAP
    ),
    y: Math.max(
      0,
      window.innerHeight -
        FLOAT_BUTTON_SIZE -
        FLOAT_BUTTON_GAP -
        FLOAT_BUTTON_SIZE -
        20
    ),
  });

  // ----------------------------------------------------
  // 12.4. KHÔI PHỤC VỊ TRÍ NÚT CHAT VÀ AI
  // ----------------------------------------------------

  useEffect(() => {
    const defaultChat = getDefaultChatPosition();
    const defaultAI = getDefaultAiPosition();

    try {
      const savedChat = localStorage.getItem(
        CHAT_POSITION_KEY
      );

      if (savedChat) {
        const position = JSON.parse(savedChat);

        setChatPosition(
          clampPosition(
            Number.isFinite(position.x)
              ? position.x
              : defaultChat.x,
            Number.isFinite(position.y)
              ? position.y
              : defaultChat.y
          )
        );
      } else {
        setChatPosition(defaultChat);
      }
    } catch {
      setChatPosition(defaultChat);
    }

    try {
      const savedAI = localStorage.getItem(AI_POSITION_KEY);

      if (savedAI) {
        const position = JSON.parse(savedAI);

        setAiPosition(
          clampPosition(
            Number.isFinite(position.x)
              ? position.x
              : defaultAI.x,
            Number.isFinite(position.y)
              ? position.y
              : defaultAI.y
          )
        );
      } else {
        setAiPosition(defaultAI);
      }
    } catch {
      setAiPosition(defaultAI);
    }

    setChatPositionReady(true);
    setAiPositionReady(true);
  }, []);

  // ----------------------------------------------------
  // 12.5. LƯU VỊ TRÍ NÚT CHAT
  // ----------------------------------------------------

  useEffect(() => {
    if (!chatPositionReady) return;

    try {
      localStorage.setItem(
        CHAT_POSITION_KEY,
        JSON.stringify(chatPosition)
      );
    } catch {
      // Không ảnh hưởng hoạt động nếu không lưu được.
    }
  }, [chatPosition, chatPositionReady]);

  // ----------------------------------------------------
  // 12.6. LƯU VỊ TRÍ NÚT AI
  // ----------------------------------------------------

  useEffect(() => {
    if (!aiPositionReady) return;

    try {
      localStorage.setItem(
        AI_POSITION_KEY,
        JSON.stringify(aiPosition)
      );
    } catch {
      // Không ảnh hưởng hoạt động nếu không lưu được.
    }
  }, [aiPosition, aiPositionReady]);

  // ----------------------------------------------------
  // 12.7. CẬP NHẬT VỊ TRÍ KHI THAY ĐỔI KÍCH THƯỚC MÀN HÌNH
  // ----------------------------------------------------

  useEffect(() => {
    const handleResize = () => {
      setChatPosition((previous) =>
        clampPosition(previous.x, previous.y)
      );

      setAiPosition((previous) =>
        clampPosition(previous.x, previous.y)
      );
    };

    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  // ====================================================
  // 13. KÉO THẢ NÚT CHAT MESSENGER
  // ====================================================

  // ----------------------------------------------------
  // 13.1. BẮT ĐẦU KÉO NÚT CHAT
  // ----------------------------------------------------

  const handleChatPointerDown = (event) => {
    if (event.button !== 0) return;

    event.preventDefault();

    chatDragRef.current = {
      dragging: true,
      moved: false,
      startX: event.clientX,
      startY: event.clientY,
      initialX: chatPosition.x,
      initialY: chatPosition.y,
    };

    chatMovedRef.current = false;

    event.currentTarget.setPointerCapture(event.pointerId);
  };

  // ----------------------------------------------------
  // 13.2. DI CHUYỂN NÚT CHAT
  // ----------------------------------------------------

  const handleChatPointerMove = (event) => {
    const drag = chatDragRef.current;

    if (!drag.dragging) return;

    const deltaX = event.clientX - drag.startX;
    const deltaY = event.clientY - drag.startY;

    if (
      Math.abs(deltaX) > 4 ||
      Math.abs(deltaY) > 4
    ) {
      drag.moved = true;
      chatMovedRef.current = true;
    }

    if (!drag.moved) return;

    setChatPosition(
      clampPosition(
        drag.initialX + deltaX,
        drag.initialY + deltaY
      )
    );
  };

  // ----------------------------------------------------
  // 13.3. KẾT THÚC KÉO NÚT CHAT
  // ----------------------------------------------------

  const handleChatPointerUp = (event) => {
    chatDragRef.current.dragging = false;

    if (
      event.currentTarget.hasPointerCapture(event.pointerId)
    ) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  // ----------------------------------------------------
  // 13.4. MỞ CỬA SỔ CHAT
  // ----------------------------------------------------

  const handleOpenChat = () => {
    if (chatMovedRef.current) {
      chatMovedRef.current = false;
      return;
    }

    setAiOpen(false);
    setChatOpen(true);
  };

  // ====================================================
  // 14. KÉO THẢ NÚT TRỢ LÝ AI
  // ====================================================

  // ----------------------------------------------------
  // 14.1. BẮT ĐẦU KÉO NÚT AI
  // ----------------------------------------------------

  const handleAiPointerDown = (event) => {
    if (event.button !== 0) return;

    event.preventDefault();

    aiDragRef.current = {
      dragging: true,
      moved: false,
      startX: event.clientX,
      startY: event.clientY,
      initialX: aiPosition.x,
      initialY: aiPosition.y,
    };

    aiMovedRef.current = false;

    event.currentTarget.setPointerCapture(event.pointerId);
  };

  // ----------------------------------------------------
  // 14.2. DI CHUYỂN NÚT AI
  // ----------------------------------------------------

  const handleAiPointerMove = (event) => {
    const drag = aiDragRef.current;

    if (!drag.dragging) return;

    const deltaX = event.clientX - drag.startX;
    const deltaY = event.clientY - drag.startY;

    if (
      Math.abs(deltaX) > 4 ||
      Math.abs(deltaY) > 4
    ) {
      drag.moved = true;
      aiMovedRef.current = true;
    }

    if (!drag.moved) return;

    setAiPosition(
      clampPosition(
        drag.initialX + deltaX,
        drag.initialY + deltaY
      )
    );
  };

  // ----------------------------------------------------
  // 14.3. KẾT THÚC KÉO NÚT AI
  // ----------------------------------------------------

  const handleAiPointerUp = (event) => {
    aiDragRef.current.dragging = false;

    if (
      event.currentTarget.hasPointerCapture(event.pointerId)
    ) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  // ----------------------------------------------------
  // 14.4. MỞ CỬA SỔ TRỢ LÝ AI
  // ----------------------------------------------------

  const handleOpenAI = () => {
    if (aiMovedRef.current) {
      aiMovedRef.current = false;
      return;
    }

    setChatOpen(false);
    setAiOpen(true);
  };

  // ====================================================
  // 15. QUẢN LÝ TOAST THÔNG BÁO
  // ====================================================

  // ----------------------------------------------------
  // 15.1. ĐÓNG TOAST
  // ----------------------------------------------------

  const dismissToast = useCallback((id) => {
    const timer = toastTimers.current.get(id);

    if (timer) {
      clearTimeout(timer);
      toastTimers.current.delete(id);
    }

    setToasts((previous) =>
      previous.filter((toast) => toast.id !== id)
    );
  }, []);

  // ----------------------------------------------------
  // 15.2. HIỂN THỊ TOAST MỚI
  // ----------------------------------------------------

  const pushNotice = useCallback(
    ({ title: noticeTitle, body = "" }) => {
      const id = nextId.current++;

      const newToast = {
        id,
        title: noticeTitle || "Thông báo mới",
        body,
      };

      setToasts((previous) => [...previous, newToast]);

      const timer = setTimeout(() => {
        dismissToast(id);
      }, 5500);

      toastTimers.current.set(id, timer);
    },
    [dismissToast]
  );

  // ====================================================
  // 16. TẢI THÔNG BÁO TỪ DATABASE
  // ====================================================

  const fetchNotices = useCallback(async () => {
    if (pollingRef.current) return;

    pollingRef.current = true;

    try {
      const response = await fetch(`${API_BASE}/thong-bao`, {
        method: "GET",
        headers: getAuthHeaders(),
      });

      if (!response.ok) {
        throw new Error("Không thể tải danh sách thông báo.");
      }

      const result = await response.json();

      if (!result.success || !Array.isArray(result.data)) {
        return;
      }

      const data = result.data;

      // Phát hiện thông báo mới
      if (seenNoticeIds.current !== null) {
        const previousIds = seenNoticeIds.current;

        const newNotices = data.filter(
          (item) =>
            !previousIds.has(Number(item.id)) &&
            Number(item.da_doc) === 0
        );

        newNotices.reverse().forEach((item) => {
          pushNotice({
            title: item.tieu_de,
            body: item.noi_dung,
          });
        });
      }

      // Cập nhật danh sách ID thông báo
      seenNoticeIds.current = new Set(
        data.map((item) => Number(item.id))
      );

      // Chuyển dữ liệu API sang giao diện
      setNotices(
        data.map((item) => ({
          id: Number(item.id),
          title: item.tieu_de || "Thông báo",
          body: item.noi_dung || "",
          at: item.ngay_tao
            ? new Date(item.ngay_tao)
            : new Date(),
          read: Number(item.da_doc) === 1,
        }))
      );
    } catch (error) {
      console.error("Lỗi tải thông báo:", error);
    } finally {
      pollingRef.current = false;
    }
  }, [pushNotice]);

  // ====================================================
  // 17. QUẢN LÝ CÁC USEEFFECT
  // ====================================================

  // Tự động kiểm tra thông báo mỗi 10 giây
  useEffect(() => {
    fetchNotices();

    const timer = setInterval(() => {
      fetchNotices();
    }, 10000);

    return () => clearInterval(timer);
  }, [fetchNotices]);

  // Cập nhật tiêu đề trình duyệt
  useEffect(() => {
    document.title = `${title} - ${restaurantName}`;
  }, [title, restaurantName]);

  // Đóng menu và thông báo khi chuyển trang
  useEffect(() => {
    setDrawerOpen(false);
    setNoticeOpen(false);
  }, [pathname]);

  // Lưu trạng thái Sidebar
  useEffect(() => {
    try {
      localStorage.setItem(
        "al-collapsed",
        collapsed ? "1" : "0"
      );
    } catch {
      // Không ảnh hưởng giao diện.
    }
  }, [collapsed]);

  // Đóng popup khi nhấn Escape hoặc bên ngoài
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setDrawerOpen(false);
        setNoticeOpen(false);
        setChatOpen(false);
        setAiOpen(false);
      }
    };

    const handleOutsideClick = (event) => {
      if (
        noticeRef.current &&
        !noticeRef.current.contains(event.target)
      ) {
        setNoticeOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    document.addEventListener("mousedown", handleOutsideClick);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);

      document.removeEventListener(
        "mousedown",
        handleOutsideClick
      );
    };
  }, []);

  // Dọn các timer Toast khi component bị hủy
  useEffect(() => {
    return () => {
      toastTimers.current.forEach((timer) => {
        clearTimeout(timer);
      });

      toastTimers.current.clear();
    };
  }, []);

  // ====================================================
  // 18. ĐÁNH DẤU TẤT CẢ THÔNG BÁO ĐÃ ĐỌC
  // ====================================================

  const markAllRead = async () => {
    if (unread === 0) return;

    try {
      const response = await fetch(
        `${API_BASE}/thong-bao/doc-tat-ca`,
        {
          method: "PUT",
          headers: getAuthHeaders(),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Không thể đánh dấu thông báo đã đọc."
        );
      }

      setNotices((previous) =>
        previous.map((notice) => ({
          ...notice,
          read: true,
        }))
      );
    } catch (error) {
      console.error("Lỗi đánh dấu thông báo:", error);
    }
  };

  // ====================================================
  // 19. GIAO DIỆN CHÍNH ADMIN LAYOUT
  // ====================================================

  return (
    <div className="min-h-screen bg-[#f5f1ea] font-sans text-[#403329]">

      {/* Liên kết hỗ trợ truy cập nhanh */}
      <a
        href="#admin-content"
        className="fixed left-[-9999px] top-2 z-[100] rounded-lg bg-[#493326] px-4 py-2 text-white focus:left-2"
      >
        Bỏ qua đến nội dung
      </a>

      {/* ==================================================
          19.1. SIDEBAR QUẢN TRỊ
      ================================================== */}

      <Sidebar
        restaurantName={restaurantName}
        user={safeUser}
        onLogout={onLogout}
        collapsed={collapsed}
        drawerOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
      />

      {/* ==================================================
          19.2. KHU VỰC NỘI DUNG CHÍNH
      ================================================== */}

      <div
        className={[
          "flex min-h-screen min-w-0 flex-col transition-[margin] duration-300",
          collapsed ? "lg:ml-[84px]" : "lg:ml-[268px]",
        ].join(" ")}
      >
        {/* HEADER */}
        <header className="sticky top-0 z-20 flex min-h-[76px] items-center gap-3 border-b border-[#e3d9ca] bg-[#f5f1ea]/95 px-4 py-3 backdrop-blur-md sm:px-6 xl:px-8">

          {/* Mở Sidebar trên thiết bị di động */}
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Mở menu"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-[#493326] transition hover:bg-[#e8d3ad]/50 lg:hidden"
          >
            <Icon name="menuBtn" />
          </button>

          {/* Thu gọn hoặc mở rộng Sidebar */}
          <button
            type="button"
            onClick={() => setCollapsed((value) => !value)}
            aria-label={
              collapsed ? "Mở rộng menu" : "Thu gọn menu"
            }
            aria-pressed={collapsed}
            title={collapsed ? "Mở rộng menu" : "Thu gọn menu"}
            className="hidden h-10 w-10 shrink-0 place-items-center rounded-xl text-[#493326] transition hover:bg-[#e8d3ad]/50 lg:grid"
          >
            <Icon name="panel" />
          </button>

          {/* Tiêu đề và lời chào */}
          <div className="mr-auto min-w-0">
            <p className="hidden truncate text-xs text-[#7a6b5e] sm:block">
              {getGreeting(now.getHours())}, {safeUser.name}
            </p>

            <h1 className="truncate font-serif text-xl font-semibold text-[#3a281d] sm:text-2xl">
              {title}
            </h1>
          </div>

          {/* Đồng hồ và ca phục vụ */}
          <div className="hidden items-center gap-3 rounded-xl border border-[#e3d9ca] bg-white px-3 py-2 md:flex">
            <strong className="font-serif text-xl tabular-nums text-[#493326]">
              {time}
            </strong>

            <div className="border-l border-[#e3d9ca] pl-3">
              <p className="text-xs font-semibold text-[#3a281d]">
                {getShift(now.getHours())}
              </p>

              <p className="text-[11px] capitalize text-[#7a6b5e]">
                {date}
              </p>
            </div>
          </div>

          {/* Trạng thái hoạt động nhà hàng */}
          <button
            type="button"
            onClick={() =>
              setIsOpenForBusiness((value) => !value)
            }
            aria-pressed={isOpenForBusiness}
            className={[
              "hidden shrink-0 items-center gap-2 rounded-full border px-3 py-2 text-xs font-semibold transition sm:inline-flex",
              isOpenForBusiness
                ? "border-[#bfe0cd] bg-[#eef8f2] text-[#2e8b57]"
                : "border-[#e3d9ca] bg-white text-[#7a6b5e]",
            ].join(" ")}
          >
            <span
              className={[
                "h-2 w-2 rounded-full",
                isOpenForBusiness
                  ? "bg-[#2e8b57] shadow-[0_0_0_3px_rgba(46,139,87,0.15)]"
                  : "bg-[#7a6b5e]",
              ].join(" ")}
            />

            {isOpenForBusiness ? "Đang mở cửa" : "Đã đóng cửa"}
          </button>

          {/* Khu vực thông báo */}
          <div className="relative shrink-0" ref={noticeRef}>
            <button
              type="button"
              onClick={() => setNoticeOpen((value) => !value)}
              aria-label={
                unread
                  ? `Thông báo, ${unread} chưa đọc`
                  : "Thông báo"
              }
              aria-expanded={noticeOpen}
              className="relative grid h-10 w-10 place-items-center rounded-xl border border-[#e3d9ca] bg-white text-[#493326] transition hover:bg-[#fffaf3]"
            >
              <Icon name="bell" />

              {unread > 0 && (
                <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full border-2 border-[#f5f1ea] bg-[#b8392b] px-1 text-[10px] font-bold text-white">
                  {unread > 9 ? "9+" : unread}
                </span>
              )}
            </button>

            {/* Danh sách thông báo */}
            {noticeOpen && (
              <div
                role="dialog"
                aria-label="Thông báo"
                className="absolute right-0 top-[calc(100%+10px)] z-50 w-[min(360px,calc(100vw-24px))] overflow-hidden rounded-2xl border border-[#e3d9ca] bg-white shadow-2xl"
              >
                <div className="flex items-center justify-between gap-2 border-b border-[#e3d9ca] px-4 py-3">
                  <div>
                    <h2 className="font-serif text-lg font-semibold text-[#3a281d]">
                      Thông báo
                    </h2>

                    <p className="text-xs text-[#7a6b5e]">
                      {unread} thông báo chưa đọc
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={markAllRead}
                    disabled={unread === 0}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-2 text-xs font-semibold text-[#a67c52] transition hover:bg-[#f5f1ea] disabled:cursor-default disabled:opacity-40"
                  >
                    <Icon name="check" size={15} />
                    Đánh dấu đã đọc
                  </button>
                </div>

                <ul className="max-h-[340px] overflow-y-auto">
                  {notices.length === 0 && (
                    <li className="px-5 py-8 text-center text-sm text-[#7a6b5e]">
                      Chưa có thông báo.
                    </li>
                  )}

                  {notices.map((notice) => (
                    <li
                      key={notice.id}
                      className={[
                        "flex gap-3 border-b border-[#f0e9de] px-4 py-3 last:border-0",
                        notice.read ? "" : "bg-[#fbf7f0]",
                      ].join(" ")}
                    >
                      <span
                        className={[
                          "mt-1.5 h-2 w-2 shrink-0 rounded-full",
                          notice.read
                            ? "bg-transparent"
                            : "bg-[#b8392b]",
                        ].join(" ")}
                      />

                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-[#3a281d]">
                          {notice.title}
                        </p>

                        {notice.body && (
                          <p className="mt-0.5 text-xs text-[#7a6b5e]">
                            {notice.body}
                          </p>
                        )}

                        <p className="mt-1 text-[11px] text-[#7a6b5e]">
                          {timeAgo(notice.at, now)}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </header>

        {/* Nội dung các trang con */}
        <main
          id="admin-content"
          className="min-w-0 flex-1 p-4 sm:p-6 xl:p-8"
        >
          <Outlet context={{ pushNotice }} />
        </main>

        {/* Footer */}
        <footer className="px-4 pb-5 text-center text-xs text-[#7a6b5e] sm:px-6">
          © 2026 {restaurantName} - Website quản lý nhà hàng
        </footer>
      </div>

      {/* ==================================================
          20. DANH SÁCH TOAST THÔNG BÁO
      ================================================== */}

      <div
        aria-live="polite"
        className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-[min(360px,calc(100vw-32px))] flex-col gap-2"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role="status"
            className="pointer-events-auto flex items-start justify-between gap-3 rounded-xl border border-[#e3d9ca] border-l-4 border-l-[#c8a97e] bg-white p-4 shadow-xl"
          >
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#3a281d]">
                {toast.title}
              </p>

              {toast.body && (
                <p className="mt-1 text-xs text-[#7a6b5e]">
                  {toast.body}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Đóng thông báo"
              className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-[#7a6b5e] transition hover:bg-[#f5f1ea]"
            >
              <Icon name="close" size={16} />
            </button>
          </div>
        ))}
      </div>

      {/* ==================================================
          21. NÚT TRỢ LÝ AI HÌNH TRÒN, KÉO THẢ
      ================================================== */}

      {!chatOpen && !aiOpen && aiPositionReady && (
        <button
          type="button"
          onClick={handleOpenAI}
          onPointerDown={handleAiPointerDown}
          onPointerMove={handleAiPointerMove}
          onPointerUp={handleAiPointerUp}
          onPointerCancel={handleAiPointerUp}
          title="Kéo để di chuyển hoặc nhấn để mở trợ lý AI"
          aria-label="Mở trợ lý AI"
          style={{
            position: "fixed",
            left: `${aiPosition.x}px`,
            top: `${aiPosition.y}px`,
            touchAction: "none",
            cursor: "grab",
          }}
          className="
            z-[90]
            group
            flex h-16 w-16
            select-none
            items-center justify-center
            rounded-full
            border-[3px] border-white
            bg-gradient-to-br
            from-[#d6b77d]
            via-[#a67c52]
            to-[#65452f]
            text-white
            shadow-[0_8px_25px_rgba(92,64,51,0.35)]
            transition-shadow duration-200
            hover:shadow-[0_12px_30px_rgba(92,64,51,0.5)]
            focus:outline-none
            focus:ring-4
            focus:ring-[#c8a97e]/50
            active:scale-95
          "
        >
          <FiCpu
            size={29}
            strokeWidth={2.2}
            className="transition-transform duration-300 group-hover:scale-110"
          />

          <span className="absolute bottom-0.5 right-0.5 h-4 w-4 rounded-full border-[3px] border-white bg-emerald-500" />

          <span className="pointer-events-none absolute inset-0 rounded-full border border-white/30" />
        </button>
      )}

      {/* ==================================================
          22. NÚT CHAT MESSENGER HÌNH TRÒN, KÉO THẢ
      ================================================== */}

      {!chatOpen && !aiOpen && chatPositionReady && (
        <button
          type="button"
          onClick={handleOpenChat}
          onPointerDown={handleChatPointerDown}
          onPointerMove={handleChatPointerMove}
          onPointerUp={handleChatPointerUp}
          onPointerCancel={handleChatPointerUp}
          title="Kéo để di chuyển hoặc nhấn để mở chat"
          aria-label={
            soTinChuaDoc > 0
              ? `Mở chat nội bộ, ${soTinChuaDoc} tin chưa đọc`
              : "Mở chat nội bộ"
          }
          style={{
            position: "fixed",
            left: `${chatPosition.x}px`,
            top: `${chatPosition.y}px`,
            touchAction: "none",
            cursor: "grab",
          }}
          className="
            z-[95]
            flex h-16 w-16
            select-none
            items-center justify-center
            rounded-full
            border-[3px] border-white
            bg-gradient-to-br
            from-[#60A5FA]
            via-[#2563EB]
            to-[#0866FF]
            text-white
            shadow-[0_8px_25px_rgba(37,99,235,0.4)]
            transition-shadow duration-200
            hover:shadow-[0_12px_30px_rgba(37,99,235,0.55)]
            focus:outline-none
            focus:ring-4
            focus:ring-blue-300/60
            active:scale-95
          "
        >
          <FiMessageCircle
            size={29}
            strokeWidth={2.3}
          />

          {/* Chấm xanh báo trạng thái */}
          <span className="absolute bottom-0.5 right-0.5 h-4 w-4 rounded-full border-[3px] border-white bg-[#22C55E]" />

          {/* Số tin nhắn chưa đọc */}
          {soTinChuaDoc > 0 && (
            <span className="absolute -right-1 -top-1 grid h-6 min-w-6 place-items-center rounded-full border-2 border-white bg-red-500 px-1 text-[10px] font-bold text-white shadow-md">
              {soTinChuaDoc > 99 ? "99+" : soTinChuaDoc}
            </span>
          )}
        </button>
      )}

      {/* ==================================================
          23. CỬA SỔ TRỢ LÝ AI
      ================================================== */}

      {aiOpen && (
        <div
          className="fixed inset-0 z-[120] flex items-end justify-end bg-black/30 p-3 backdrop-blur-[2px] sm:p-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setAiOpen(false);
            }
          }}
        >
          <div className="h-[min(760px,calc(100vh-48px))] w-full max-w-[460px] overflow-hidden rounded-2xl border border-[#e3d9ca] bg-[#fffaf3] shadow-2xl">
            <TroLyAI onClose={() => setAiOpen(false)} />
          </div>
        </div>
      )}

      {/* ==================================================
          24. CỬA SỔ CHAT NỘI BỘ
      ================================================== */}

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

            {/* Nút đóng cửa sổ chat */}
            <button
              type="button"
              onClick={() => setChatOpen(false)}
              aria-label="Đóng chat"
              title="Đóng chat"
              className="absolute right-3 top-3 z-20 grid h-9 w-9 place-items-center rounded-full bg-white/90 text-[#5c4033] shadow-md transition hover:bg-[#eee5d8] focus:outline-none focus:ring-2 focus:ring-[#c8a97e]"
            >
              <FiX size={22} />
            </button>

            {/* Nội dung Chat nội bộ */}
            <div className="min-h-0 flex-1 overflow-hidden bg-white">
              <ChatNoiBo onDaDoc={taiSoTinChuaDoc} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
