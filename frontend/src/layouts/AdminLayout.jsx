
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

const API_BASE = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/$/, "");

const getAuthHeaders = () => {
  const token = sessionStorage.getItem("token");

  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

/* ---------- Icon SVG ---------- */
const paths = {
  bell: "M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9zM13.7 21a2 2 0 0 1-3.4 0",
  menuBtn: "M4 6h16M4 12h16M4 18h16",
  panel:
    "M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM9 5v14",
  check: "M5 12l5 5 9-10",
  close: "M6 6l12 12M18 6L6 18",
};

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

/* ---------- Tiêu đề trang ---------- */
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

/* ---------- Đồng hồ ---------- */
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

/* ---------- Ca phục vụ ---------- */
function getShift(hour) {
  if (hour >= 6 && hour < 10) return "Ca sáng";
  if (hour >= 10 && hour < 14) return "Ca trưa";
  if (hour >= 14 && hour < 17) return "Ca chiều";
  if (hour >= 17 && hour < 22) return "Ca tối";

  return "Ngoài giờ phục vụ";
}

function getGreeting(hour) {
  if (hour < 11) return "Chào buổi sáng";
  if (hour < 14) return "Chào buổi trưa";
  if (hour < 18) return "Chào buổi chiều";

  return "Chào buổi tối";
}

/* ---------- Thời gian thông báo ---------- */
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

/* ---------- Trạng thái Sidebar ---------- */
function readCollapsed() {
  try {
    return localStorage.getItem("al-collapsed") === "1";
  } catch {
    return false;
  }
}

/* ---------- Layout quản trị ---------- */
export default function AdminLayout({
  restaurantName = "Cơm Việt",
  user = { name: "Admin", role: "Quản trị viên" },
  onLogout = () => {},
}) {
  const safeUser = {
    name: user?.name || "Admin",
    role: user?.role || "Quản trị viên",
  };

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const [isOpenForBusiness, setIsOpenForBusiness] =
    useState(true);
  const [noticeOpen, setNoticeOpen] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [notices, setNotices] = useState([]);

  // Trạng thái cửa sổ chat
  const [chatOpen, setChatOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);

  const { soTinChuaDoc, taiSoTinChuaDoc } = useChatUnread();
  const { pathname } = useLocation();
  const now = useNow();

  const noticeRef = useRef(null);
  const nextId = useRef(100);
  const toastTimers = useRef(new Map());

  // Lưu ID thông báo đã tải để nhận biết thông báo mới
  const seenNoticeIds = useRef(null);

  // Ngăn nhiều request tải thông báo chạy cùng lúc
  const pollingRef = useRef(false);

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

  /* ---------- Đóng toast ---------- */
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

  /* ---------- Hiển thị Toast ---------- */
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

  /* ---------- Tải thông báo thật từ database ---------- */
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

      // Chỉ hiện Toast khi phát hiện ID thông báo mới
      if (seenNoticeIds.current !== null) {
        const previousIds = seenNoticeIds.current;

        const newNotices = data.filter(
          (item) =>
            !previousIds.has(Number(item.id)) &&
            Number(item.da_doc) === 0
        );

        // Đảo thứ tự để Toast cũ hiện trước
        newNotices.reverse().forEach((item) => {
          pushNotice({
            title: item.tieu_de,
            body: item.noi_dung,
          });
        });
      }

      // Cập nhật danh sách ID đã nhận
      seenNoticeIds.current = new Set(
        data.map((item) => Number(item.id))
      );

      // Chuyển dữ liệu API sang cấu trúc giao diện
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

  /* ---------- Tự động kiểm tra thông báo mỗi 10 giây ---------- */
  useEffect(() => {
    fetchNotices();

    const timer = setInterval(() => {
      fetchNotices();
    }, 10000);

    return () => clearInterval(timer);
  }, [fetchNotices]);

  /* ---------- Tiêu đề trình duyệt ---------- */
  useEffect(() => {
    document.title = `${title} - ${restaurantName}`;
  }, [title, restaurantName]);

  /* ---------- Đóng menu khi chuyển trang ---------- */
  useEffect(() => {
    setDrawerOpen(false);
    setNoticeOpen(false);
  }, [pathname]);

  /* ---------- Lưu trạng thái Sidebar ---------- */
  useEffect(() => {
    try {
      localStorage.setItem(
        "al-collapsed",
        collapsed ? "1" : "0"
      );
    } catch {
      // Không ảnh hưởng giao diện nếu không lưu được.
    }
  }, [collapsed]);

  /* ---------- Đóng popup khi nhấn Escape ---------- */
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

  /* ---------- Dọn timer ---------- */
  useEffect(() => {
    return () => {
      toastTimers.current.forEach((timer) => {
        clearTimeout(timer);
      });

      toastTimers.current.clear();
    };
  }, []);

  /* ---------- Đánh dấu tất cả đã đọc trong database ---------- */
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

  return (
    <div className="min-h-screen bg-[#f5f1ea] font-sans text-[#403329]">
      <a
        href="#admin-content"
        className="fixed left-[-9999px] top-2 z-[100] rounded-lg bg-[#493326] px-4 py-2 text-white focus:left-2"
      >
        Bỏ qua đến nội dung
      </a>

      {/* Sidebar */}
      <Sidebar
        restaurantName={restaurantName}
        user={safeUser}
        onLogout={onLogout}
        collapsed={collapsed}
        drawerOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
      />

      {/* Nội dung chính */}
      <div
        className={[
          "flex min-h-screen min-w-0 flex-col transition-[margin] duration-300",
          collapsed ? "lg:ml-[84px]" : "lg:ml-[268px]",
        ].join(" ")}
      >
        {/* Header */}
        <header className="sticky top-0 z-20 flex min-h-[76px] items-center gap-3 border-b border-[#e3d9ca] bg-[#f5f1ea]/95 px-4 py-3 backdrop-blur-md sm:px-6 xl:px-8">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Mở menu"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-[#493326] transition hover:bg-[#e8d3ad]/50 lg:hidden"
          >
            <Icon name="menuBtn" />
          </button>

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

          <div className="mr-auto min-w-0">
            <p className="hidden truncate text-xs text-[#7a6b5e] sm:block">
              {getGreeting(now.getHours())}, {safeUser.name}
            </p>

            <h1 className="truncate font-serif text-xl font-semibold text-[#3a281d] sm:text-2xl">
              {title}
            </h1>
          </div>

          {/* Đồng hồ */}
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

          {/* Trạng thái nhà hàng */}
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

          {/* Thông báo */}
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

        {/* Nội dung trang con */}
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

      {/* Toast */}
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

      {/* Nút mở Trợ lý AI và Chat nội bộ */}
      {!chatOpen && !aiOpen && (
        <div className="fixed bottom-6 right-6 z-[90] flex flex-col items-end gap-3">
          {/* Trợ lý AI */}
          <button
            type="button"
            onClick={() => {
              setChatOpen(false);
              setAiOpen(true);
            }}
            title="Mở trợ lý AI"
            aria-label="Mở trợ lý AI"
            className="flex items-center gap-2.5 rounded-full border border-[#c8a97e] bg-[#fffaf3] px-5 py-3.5 text-[#5c4033] shadow-[0_8px_25px_rgba(92,64,51,0.16)] transition hover:-translate-y-1 hover:bg-[#f0e5d5] hover:shadow-xl focus:outline-none focus:ring-4 focus:ring-[#c8a97e]/40"
          >
            <FiCpu size={20} />
            <span className="text-sm font-semibold">
              Trợ lý AI
            </span>
          </button>

          {/* Chat nội bộ */}
          <button
            type="button"
            onClick={() => {
              setAiOpen(false);
              setChatOpen(true);
            }}
            title="Mở chat nội bộ"
            aria-label={
              soTinChuaDoc > 0
                ? `Mở chat nội bộ, ${soTinChuaDoc} tin chưa đọc`
                : "Mở chat nội bộ"
            }
            className="flex items-center gap-2.5 rounded-full bg-[#5c4033] px-5 py-3.5 text-white shadow-[0_8px_25px_rgba(92,64,51,0.3)] transition hover:-translate-y-1 hover:bg-[#76543f] hover:shadow-2xl focus:outline-none focus:ring-4 focus:ring-[#c8a97e]/50"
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
        </div>
      )}

      {/* Cửa sổ Trợ lý AI */}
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

      {/* Cửa sổ Chat nội bộ */}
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
            {/* Nút đóng chat */}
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
