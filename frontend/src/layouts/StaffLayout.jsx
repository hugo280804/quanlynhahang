
import { NavLink, Outlet, useNavigate, useLocation } from "react-router-dom";
import { FiLogOut, FiArrowLeft } from "react-icons/fi";
import { logout } from "../utils/auth";
import StaffProfile from "../components/StaffProfile";
import logo from "../assets/images.jpg";

const menuItems = [
  {
    to: "/staff/goimon",
    label: "Gọi món",
    description: "Chọn bàn và thêm món",
    icon: "🍽️",
  },
  // {
  //   to: "/staff/dondat",
  //   label: "Quản lý đơn đặt hàng",
  //   description: "Theo dõi đơn gọi món",
  //   icon: "📋",
  // },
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

export default function StaffLayout() {
  const navigate = useNavigate();
  const location = useLocation();

  const currentItem =
    menuItems.find((item) => location.pathname.startsWith(item.to)) ||
    menuItems[0];

  const handleLogout = () => {
    const confirmed = window.confirm(
      "Bạn có chắc chắn muốn đăng xuất khỏi tài khoản nhân viên?"
    );

    if (!confirmed) return;

    logout();
    navigate("/login", { replace: true });
  };

  const handleBackAdmin = () => {
    const confirmed = window.confirm(
      "Bạn muốn quay về trang quản trị Admin?"
    );

    if (confirmed) {
      navigate("/admin");
    }
  };

  return (
    <div className="min-h-screen bg-[#f5f1ea] text-[#46352b]">
      <div className="flex min-h-screen flex-col md:flex-row">
        {/* SIDEBAR */}
        <aside className="z-20 flex w-full shrink-0 flex-col border-b border-[#e7dccd] bg-[#fffaf3] md:sticky md:top-0 md:h-screen md:w-[270px] md:border-b-0 md:border-r">
          {/* BRAND */}
          <div className="border-b border-[#eee4d7] px-5 py-5 md:px-5 md:py-6">
            <div className="flex items-center gap-3">
              {/* LOGO NHÀ HÀNG */}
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

              {/* TÊN NHÀ HÀNG */}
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

            {/* WORKSPACE LABEL */}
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

          {/* NAVIGATION */}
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

            {/* TIP */}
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

          {/* EMPLOYEE PROFILE + LOGOUT */}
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

          {/* SIDEBAR FOOTER */}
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

        {/* MAIN CONTENT */}
        <div className="flex min-h-screen min-w-0 flex-1 flex-col">
          {/* HEADER */}
          <header className="sticky top-0 z-10 border-b border-[#e7dccd] bg-[#fffaf3]/95 backdrop-blur-md">
            <div className="flex min-h-[76px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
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

              <div className="flex shrink-0 items-center gap-2 sm:gap-3">
                <div className="hidden items-center gap-2 rounded-full border border-[#e5d8c6] bg-white px-3 py-2 sm:flex">
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-50" />
                    <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
                  </span>

                  <span className="text-xs font-medium text-[#6d594b]">
                    Đang hoạt động
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleBackAdmin}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#dfd0bd] bg-white px-3 py-2.5 text-xs font-semibold text-[#5c4033] shadow-sm transition hover:border-[#5c4033] hover:bg-[#5c4033] hover:text-white sm:px-4 sm:text-sm"
                >
                  <FiArrowLeft size={16} />
                  <span>Về Admin</span>
                </button>
              </div>
            </div>
          </header>

          {/* PAGE CONTENT */}
          <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
            <div className="mx-auto w-full max-w-[1600px]">
              <Outlet />
            </div>
          </main>

          {/* FOOTER */}
          <footer className="border-t border-[#e7dccd] bg-[#fffaf3]/70 px-5 py-4 sm:px-8">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#a18b77]">
              <p>
                © {new Date().getFullYear()} Cơm Việt. Hệ thống quản lý nhà
                hàng.
              </p>

              <p className="flex items-center gap-1.5">
                <span>Được vận hành với</span>
                <span className="text-[#b58b52]">♥</span>
              </p>
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
}
