// ======================================================
// 1. IMPORT THƯ VIỆN VÀ COMPONENT
// ======================================================

import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { useCallback, useEffect, useState } from "react";

import {
  FiHome,
  FiGrid,
  FiCoffee,
  FiLayers,
  FiTag,
  FiPackage,
  FiDownload,
  FiUpload,
  FiShoppingBag,
  FiUsers,
  FiCalendar,
  FiBarChart2,
  FiSettings,
  FiChevronDown,
  FiX,
  FiLogOut,
} from "react-icons/fi";

import logo from "../assets/images.jpg";
import staffApi from "../services/staffApi";
import { layDanhSachDatBan } from "../services/datBanService";

// ======================================================
// 2. KHAI BÁO DANH SÁCH MENU SIDEBAR
// ======================================================

export const NAV_ITEMS = [
  {
    label: "Tổng quan",
    to: "/admin/features/Dashboard",
    icon: FiHome,
    end: true,
  },
  {
    label: "Đơn hàng",
    to: "/admin/features/donhang",
    icon: FiShoppingBag,
    badge: true,
  },
  {
    label: "Đặt bàn",
    to: "/admin/features/datban",
    icon: FiCalendar,
    bookingBadge: true,
  },
  {
    label: "Quản lý bàn ăn",
    to: "/admin/features/banan",
    icon: FiGrid,
  },
  {
    label: "Quản lý món ăn",
    to: "/admin/features/monan",
    icon: FiCoffee,
  },
  {
    label: "Quản lý combo",
    to: "/admin/features/combo",
    icon: FiLayers,
  },
  {
    label: "Khuyến mãi",
    to: "/admin/features/khuyenmai",
    icon: FiTag,
  },
  {
    label: "Quản lý kho",
    icon: FiPackage,
    children: [
      {
        label: "Nguyên liệu",
        to: "/admin/features/khonguyenlieu",
        icon: FiPackage,
      },
      {
        label: "Nhập kho",
        to: "/admin/features/nhapkho",
        icon: FiDownload,
      },
      {
        label: "Xuất kho",
        to: "/admin/features/xuatkho",
        icon: FiUpload,
      },
    ],
  },
  {
    label: "Khách hàng",
    to: "/admin/features/khachhang",
    icon: FiUsers,
  },
  {
    label: "Nhân viên",
    to: "/admin/features/nhanvien",
    icon: FiUsers,
  },
  {
    label: "Thống kê",
    to: "/admin/features/thongke",
    icon: FiBarChart2,
  },
  {
    label: "Cài đặt",
    to: "/admin/features/caidat",
    icon: FiSettings,
  },
];

// ======================================================
// 3. HÀM KIỂM TRA NGÀY HIỆN TẠI
// ======================================================

const isToday = (value) => {
  if (!value) return false;

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return false;

  const today = new Date();

  return (
    date.getDate() === today.getDate() &&
    date.getMonth() === today.getMonth() &&
    date.getFullYear() === today.getFullYear()
  );
};

// ======================================================
// 4. COMPONENT SIDEBAR
// ======================================================

export default function Sidebar({
  restaurantName = "Cơm Việt",
  user,
  collapsed = false,
  drawerOpen = false,
  onClose,
}) {
  // ----------------------------------------------------
  // 4.1. Khởi tạo điều hướng
  // ----------------------------------------------------

  const location = useLocation();
  const navigate = useNavigate();

  // ====================================================
  // 5. QUẢN LÝ SỐ ĐƠN HÀNG CHƯA XEM
  // ====================================================

  // Số đơn hàng được tạo trong ngày nhưng chưa xem
  const [todayOrderCount, setTodayOrderCount] = useState(0);

  // ID đơn hàng cuối cùng đã xem
  const [lastSeenOrderId, setLastSeenOrderId] = useState(() => {
    return Number(localStorage.getItem("lastSeenOrderId") || 0);
  });

  // ID đơn hàng mới nhất trong ngày
  const [latestTodayOrderId, setLatestTodayOrderId] = useState(0);

  // ====================================================
  // 6. QUẢN LÝ SỐ LƯỢNG ĐẶT BÀN CHƯA XEM
  // ====================================================

  // Số lượt đặt bàn trong ngày nhưng chưa xem
  const [todayBookingCount, setTodayBookingCount] = useState(0);

  // ID đặt bàn cuối cùng đã xem
  const [lastSeenBookingId, setLastSeenBookingId] = useState(() => {
    return Number(localStorage.getItem("lastSeenBookingId") || 0);
  });

  // ID đặt bàn mới nhất trong ngày
  const [latestTodayBookingId, setLatestTodayBookingId] = useState(0);

  // ====================================================
  // 7. QUẢN LÝ TRẠNG THÁI NHÓM MENU KHO
  // ====================================================

  // Tự động mở nhóm kho nếu đang ở một trong các trang con
  const [openKho, setOpenKho] = useState(() =>
    location.pathname.startsWith("/admin/features/khonguyenlieu") ||
    location.pathname.startsWith("/admin/features/nhapkho") ||
    location.pathname.startsWith("/admin/features/xuatkho")
  );

  // ====================================================
  // 8. TẢI DANH SÁCH ĐƠN HÀNG HÔM NAY
  // ====================================================

  const loadTodayOrders = useCallback(async () => {
    try {
      // Lấy danh sách đơn hàng từ API nhân viên
      const response = await staffApi.getOrders();

      const orders = Array.isArray(response.data?.data)
        ? response.data.data
        : [];

      // Lọc các đơn hàng được tạo trong ngày
      const todayOrders = orders.filter((order) =>
        isToday(order.gio_mo)
      );

      // Xác định ID đơn hàng mới nhất trong ngày
      const latestId = todayOrders.reduce(
        (max, order) => Math.max(max, Number(order.id) || 0),
        0
      );

      setLatestTodayOrderId(latestId);

      // Lọc các đơn hàng có ID lớn hơn ID đã xem
      const unseenOrders = todayOrders.filter(
        (order) => Number(order.id) > lastSeenOrderId
      );

      setTodayOrderCount(unseenOrders.length);
    } catch (error) {
      console.error(
        "Không thể lấy số lượng đơn hàng hôm nay:",
        error.response?.data || error.message
      );
    }
  }, [lastSeenOrderId]);

  // ====================================================
  // 9. TẢI DANH SÁCH ĐẶT BÀN HÔM NAY
  // ====================================================

  const loadTodayBookings = useCallback(async () => {
    try {
      // Lấy danh sách đặt bàn từ API
      const bookings = await layDanhSachDatBan();

      // Lọc các lượt đặt bàn được tạo trong ngày
      const todayBookings = bookings.filter((booking) =>
        isToday(
          booking.ngay_dat ||
          booking.thoi_gian_dat ||
          booking.created_at
        )
      );

      // Xác định ID đặt bàn mới nhất trong ngày
      const latestId = todayBookings.reduce(
        (max, booking) =>
          Math.max(max, Number(booking.id) || 0),
        0
      );

      setLatestTodayBookingId(latestId);

      // Lọc các lượt đặt bàn chưa được xem
      const unseenBookings = todayBookings.filter(
        (booking) => Number(booking.id) > lastSeenBookingId
      );

      setTodayBookingCount(unseenBookings.length);
    } catch (error) {
      console.error(
        "Không thể lấy số lượng đặt bàn hôm nay:",
        error.response?.data || error.message
      );
    }
  }, [lastSeenBookingId]);

  // ====================================================
  // 10. ĐÁNH DẤU ĐƠN HÀNG ĐÃ XEM
  // ====================================================

  const markOrdersAsSeen = () => {
    if (latestTodayOrderId > 0) {
      // Lấy ID lớn nhất giữa đơn hàng đã xem và đơn mới nhất
      const newLastSeenId = Math.max(
        lastSeenOrderId,
        latestTodayOrderId
      );

      // Lưu ID đơn hàng đã xem vào localStorage
      localStorage.setItem(
        "lastSeenOrderId",
        String(newLastSeenId)
      );

      setLastSeenOrderId(newLastSeenId);
      setTodayOrderCount(0);
    }
  };

  // ====================================================
  // 11. ĐÁNH DẤU ĐẶT BÀN ĐÃ XEM
  // ====================================================

  const markBookingsAsSeen = () => {
    if (latestTodayBookingId > 0) {
      // Lấy ID lớn nhất giữa đặt bàn đã xem và đặt bàn mới nhất
      const newLastSeenId = Math.max(
        lastSeenBookingId,
        latestTodayBookingId
      );

      // Lưu ID đặt bàn đã xem vào localStorage
      localStorage.setItem(
        "lastSeenBookingId",
        String(newLastSeenId)
      );

      setLastSeenBookingId(newLastSeenId);
      setTodayBookingCount(0);
    }
  };

  // ====================================================
  // 12. TỰ ĐỘNG CẬP NHẬT SỐ LƯỢNG MỖI 30 GIÂY
  // ====================================================

  useEffect(() => {
    // Tải dữ liệu ngay khi Sidebar được khởi tạo
    loadTodayOrders();
    loadTodayBookings();

    // Tự động tải lại dữ liệu sau mỗi 30 giây
    const interval = setInterval(() => {
      loadTodayOrders();
      loadTodayBookings();
    }, 30000);

    return () => clearInterval(interval);
  }, [loadTodayOrders, loadTodayBookings]);

  // ====================================================
  // 13. TỰ ĐỘNG ĐÁNH DẤU ĐƠN HÀNG ĐÃ XEM
  // ====================================================

  useEffect(() => {
    if (location.pathname.startsWith("/admin/features/donhang")) {
      markOrdersAsSeen();
    }
  }, [location.pathname, latestTodayOrderId]);

  // ====================================================
  // 14. TỰ ĐỘNG ĐÁNH DẤU ĐẶT BÀN ĐÃ XEM
  // ====================================================

  useEffect(() => {
    if (location.pathname.startsWith("/admin/features/datban")) {
      markBookingsAsSeen();
    }
  }, [location.pathname, latestTodayBookingId]);

  // ====================================================
  // 15. TỰ ĐỘNG MỞ NHÓM KHO KHI VÀO TRANG CON
  // ====================================================

  useEffect(() => {
    const isKhoPage =
      location.pathname.startsWith("/admin/features/khonguyenlieu") ||
      location.pathname.startsWith("/admin/features/nhapkho") ||
      location.pathname.startsWith("/admin/features/xuatkho");

    if (isKhoPage) {
      setOpenKho(true);
    }
  }, [location.pathname]);

  // ====================================================
  // 16. XỬ LÝ ĐĂNG XUẤT
  // ====================================================

  const handleLogout = () => {
    // Xác nhận trước khi đăng xuất
    const confirmed = window.confirm(
      "Bạn có chắc chắn muốn đăng xuất khỏi hệ thống?"
    );

    if (!confirmed) return;

    // Xóa phiên đăng nhập nhân viên
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("nhan_vien_id");
    sessionStorage.removeItem("nhan_vien");

    // Xóa token nếu có lưu trong localStorage
    localStorage.removeItem("token");

    // Chuyển về trang đăng nhập nhân viên
    navigate("/login-nhan-vien", {
      replace: true,
    });
  };

  // ====================================================
  // 17. CẤU HÌNH CLASS CHO MENU
  // ====================================================

  const getLinkClass = ({ isActive }) => `
    group flex items-center gap-3
    px-4 py-3 mx-2 rounded-xl
    transition-all duration-200
    ${
      isActive
        ? "bg-[#5c4033] text-white shadow-md"
        : "text-[#6b5547] hover:bg-[#f1e6d7] hover:text-[#5c4033]"
    }
  `;

  // ====================================================
  // 18. GIAO DIỆN SIDEBAR
  // ====================================================

  return (
    <>
      {/* ==================================================
          18.1. LỚP NỀN MOBILE
      ================================================== */}

      {drawerOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* ==================================================
          18.2. KHUNG SIDEBAR
      ================================================== */}

      <aside
        className={`
          fixed left-0 top-0 z-50
          flex h-screen flex-col
          border-r border-[#e8dccb]
          bg-[#fffaf3]
          shadow-lg
          transition-all duration-300
          ${collapsed ? "w-[82px]" : "w-[260px]"}
          ${
            drawerOpen
              ? "translate-x-0"
              : "-translate-x-full lg:translate-x-0"
          }
        `}
      >
        {/* ==================================================
            18.2.1. LOGO VÀ TÊN NHÀ HÀNG
        ================================================== */}

        <div className="flex h-[82px] items-center justify-between border-b border-[#eadfce] px-4">
          <div className="flex min-w-0 items-center gap-3">
            <img
              src={logo}
              alt="Logo Cơm Việt"
              className="h-11 w-11 shrink-0 rounded-xl object-cover"
            />

            {!collapsed && (
              <div className="min-w-0">
                <h2 className="truncate text-lg font-bold text-[#5c4033]">
                  {restaurantName}
                </h2>

                <p className="text-xs text-[#a67c52]">
                  Hệ thống quản lý
                </p>
              </div>
            )}
          </div>

          {/* Nút đóng Sidebar trên thiết bị di động */}
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-[#7b6252] hover:bg-[#f1e6d7] lg:hidden"
            aria-label="Đóng menu"
          >
            <FiX size={20} />
          </button>
        </div>

        {/* ==================================================
            18.2.2. THÔNG TIN TÀI KHOẢN QUẢN TRỊ
        ================================================== */}

        {!collapsed && (
          <div className="mx-3 mt-4 rounded-xl border border-[#eadfce] bg-[#f8f1e7] p-3">
            <div className="flex items-center gap-3">
              {/* Chữ cái đầu của tên nhân viên */}
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#5c4033] font-bold text-white">
                {(
                  user?.ho_ten ||
                  user?.ten_nhan_vien ||
                  "A"
                )
                  .charAt(0)
                  .toUpperCase()}
              </div>

              {/* Tên và vai trò */}
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[#5c4033]">
                  {user?.ho_ten ||
                    user?.ten_nhan_vien ||
                    "Admin"}
                </p>

                <p className="text-xs text-[#a67c52]">
                  Quản trị viên
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ==================================================
            18.2.3. DANH SÁCH MENU ĐIỀU HƯỚNG
        ================================================== */}

        <nav className="mt-4 flex-1 space-y-1 overflow-y-auto pb-4">
          {!collapsed && (
            <p className="px-6 pb-2 pt-1 text-[11px] font-bold uppercase tracking-wider text-[#b49a80]">
              Menu quản lý
            </p>
          )}

          {/* Duyệt danh sách menu */}
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;

            // ==================================================
            // 18.2.3.1. NHÓM MENU QUẢN LÝ KHO
            // ==================================================

            if (item.children) {
              // Kiểm tra trang con thuộc nhóm kho đang hoạt động
              const isKhoActive = item.children.some(
                (child) =>
                  location.pathname === child.to ||
                  location.pathname.startsWith(child.to + "/")
              );

              return (
                <div key={item.label}>
                  {/* Nút mở hoặc đóng nhóm kho */}
                  <button
                    type="button"
                    onClick={() => {
                      if (collapsed) {
                        setOpenKho(true);
                      } else {
                        setOpenKho((prev) => !prev);
                      }
                    }}
                    title={collapsed ? item.label : ""}
                    className={`
                      mx-2 flex w-[calc(100%-16px)] items-center gap-3
                      rounded-xl px-4 py-3
                      transition-all duration-200
                      ${
                        isKhoActive
                          ? "bg-[#f1e6d7] text-[#5c4033]"
                          : "text-[#6b5547] hover:bg-[#f1e6d7] hover:text-[#5c4033]"
                      }
                    `}
                  >
                    <Icon size={19} className="shrink-0" />

                    {!collapsed && (
                      <>
                        <span className="flex-1 text-left text-sm font-medium">
                          {item.label}
                        </span>

                        {/* Biểu tượng trạng thái mở rộng */}
                        <FiChevronDown
                          size={16}
                          className={`transition-transform duration-200 ${
                            openKho ? "rotate-180" : ""
                          }`}
                        />
                      </>
                    )}
                  </button>

                  {/* Danh sách menu con của nhóm kho */}
                  {!collapsed && openKho && (
                    <div className="ml-7 mt-1 space-y-1 border-l-2 border-[#e8dccb] pl-3">
                      {item.children.map((child) => {
                        const ChildIcon = child.icon;

                        return (
                          <NavLink
                            key={child.to}
                            to={child.to}
                            onClick={onClose}
                            className={({ isActive }) => `
                              flex items-center gap-3
                              rounded-lg px-3 py-2.5
                              text-sm transition-all
                              ${
                                isActive
                                  ? "bg-[#5c4033] text-white shadow-sm"
                                  : "text-[#806b5a] hover:bg-[#f1e6d7] hover:text-[#5c4033]"
                              }
                            `}
                          >
                            <ChildIcon size={16} />

                            <span>{child.label}</span>
                          </NavLink>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            }

            // ==================================================
            // 18.2.3.2. XÁC ĐỊNH SỐ LƯỢNG CHƯA XEM
            // ==================================================

            const badgeCount = item.badge
              ? todayOrderCount
              : item.bookingBadge
                ? todayBookingCount
                : 0;

            // Xác định hàm đánh dấu đã xem tương ứng
            const markAsSeen = item.badge
              ? markOrdersAsSeen
              : item.bookingBadge
                ? markBookingsAsSeen
                : null;

            // ==================================================
            // 18.2.3.3. MENU ĐIỀU HƯỚNG THÔNG THƯỜNG
            // ==================================================

            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end || false}
                onClick={() => {
                  // Đánh dấu đã xem khi truy cập trang
                  markAsSeen?.();

                  // Đóng Sidebar trên thiết bị di động
                  if (drawerOpen) {
                    onClose?.();
                  }
                }}
                className={getLinkClass}
                title={collapsed ? item.label : ""}
              >
                {/* Icon và badge khi Sidebar thu gọn */}
                <span className="relative shrink-0">
                  <Icon size={19} />

                  {collapsed && badgeCount > 0 && (
                    <span className="absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full border-2 border-[#fffaf3] bg-red-500 px-1 text-[9px] font-bold text-white">
                      {badgeCount > 99 ? "99+" : badgeCount}
                    </span>
                  )}
                </span>

                {/* Tên menu và badge khi Sidebar mở rộng */}
                {!collapsed && (
                  <>
                    <span className="flex-1 truncate text-sm font-medium">
                      {item.label}
                    </span>

                    {badgeCount > 0 && (
                      <span
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          markAsSeen?.();
                        }}
                        title="Đánh dấu đã xem"
                        className="ml-auto min-w-[22px] cursor-pointer rounded-full bg-red-500 px-2 py-0.5 text-center text-xs font-bold text-white hover:bg-red-600"
                      >
                        {badgeCount > 99 ? "99+" : badgeCount}
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* ==================================================
            18.2.4. NÚT ĐĂNG XUẤT
        ================================================== */}

        <div className="border-t border-[#eadfce] p-3">
          <button
            type="button"
            onClick={handleLogout}
            title="Đăng xuất"
            className={`
              flex w-full items-center gap-3 rounded-xl
              px-4 py-3 text-sm font-semibold
              text-red-600 transition-all duration-200
              hover:bg-red-50 hover:text-red-700
              active:scale-[0.98]
              ${collapsed ? "justify-center" : ""}
            `}
          >
            <FiLogOut size={19} className="shrink-0" />

            {!collapsed && <span>Đăng xuất</span>}
          </button>
        </div>
      </aside>
    </>
  );
}