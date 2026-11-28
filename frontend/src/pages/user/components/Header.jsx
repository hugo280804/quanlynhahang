
import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import defaultLogo from "../../../assets/images.jpg";

import {
  FiMenu,
  FiX,
  FiUser,
  FiCalendar,
  FiChevronDown,
  FiTag,
  FiGift,
  FiLogIn,
  FiUserPlus,
  FiClock,
  FiLogOut,
  FiSettings,
  FiClipboard,
} from "react-icons/fi";

import { dangXuatKhachHang } from "../../../services/khachHangApi";

// ==========================================
// CẤU HÌNH API
// ==========================================
const SERVER_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

const API_URL = SERVER_URL.endsWith("/api")
  ? `${SERVER_URL}/cai-dat/cong-khai`
  : `${SERVER_URL}/api/cai-dat/cong-khai`;

// ==========================================
// THÔNG TIN MẶC ĐỊNH
// ==========================================
const DEFAULT_RESTAURANT = {
  ten_nha_hang: "Cơm Việt",
  logo: "",
};

// ==========================================
// XỬ LÝ ĐƯỜNG DẪN LOGO
// ==========================================
const getLogoUrl = (path) => {
  if (!path) return defaultLogo;

  if (/^(https?:\/\/|data:|blob:)/i.test(path)) {
    return path;
  }

  const baseUrl = SERVER_URL.replace(/\/api\/?$/, "");

  return `${baseUrl}${path.startsWith("/") ? "" : "/"}${path}`;
};

// ==========================================
// MENU ĐIỀU HƯỚNG
// ==========================================
const navItems = [
  { label: "Trang chủ", to: "/" },
  { label: "Thực đơn", to: "/thuc-don" },
  { label: "Khuyến mãi", to: "/khuyen-mai", icon: FiTag },
  { label: "Giới thiệu", to: "/gioi-thieu" },
  { label: "Liên hệ", to: "/lien-he" },
  {
    label: "Tra cứu đặt bàn",
    to: "/tra-cuu-dat-ban",
    icon: FiClipboard,
  },
];

const memberPerks = [
  { icon: FiGift, text: "Ưu đãi riêng cho thành viên" },
  { icon: FiClock, text: "Xem lại lịch sử đặt bàn" },
];

// ==========================================
// HEADER
// ==========================================
export default function Header() {
  const navigate = useNavigate();

  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);

  const [thongTinNhaHang, setThongTinNhaHang] = useState(
    DEFAULT_RESTAURANT
  );

  // ==========================================
  // LẤY THÔNG TIN NHÀ HÀNG
  // ==========================================
  useEffect(() => {
    let isMounted = true;

    const layThongTinNhaHang = async () => {
      try {
        const response = await fetch(API_URL);

        if (!response.ok) {
          throw new Error(
            `Không thể lấy thông tin nhà hàng: ${response.status}`
          );
        }

        const result = await response.json();

        const data = result?.data || result || {};

        const settings =
          data.settings ||
          data.cai_dat ||
          data.caiDat ||
          data;

        const nhaHang =
          settings.nha_hang ||
          settings.nhaHang ||
          settings;

        const thongTinMoi = {
          ten_nha_hang:
            nhaHang.ten_nha_hang ||
            nhaHang.tenNhaHang ||
            DEFAULT_RESTAURANT.ten_nha_hang,

          logo:
            nhaHang.logo ||
            settings.logo ||
            "",
        };

        if (isMounted) {
          setThongTinNhaHang(thongTinMoi);
        }
      } catch (error) {
        console.error(
          "Lỗi lấy thông tin nhà hàng cho Header:",
          error
        );
      }
    };

    layThongTinNhaHang();

    return () => {
      isMounted = false;
    };
  }, []);

  const tenNhaHang = thongTinNhaHang.ten_nha_hang;
  const logoNhaHang = getLogoUrl(thongTinNhaHang.logo);

  // ==========================================
  // THÔNG TIN KHÁCH HÀNG
  // ==========================================
  const [khachHang, setKhachHang] = useState(() => {
    try {
      return JSON.parse(
        sessionStorage.getItem("khach_hang") || "null"
      );
    } catch {
      return null;
    }
  });

  const [coPhien, setCoPhien] = useState(() =>
    Boolean(sessionStorage.getItem("token_khach_hang"))
  );

  const daDangNhap = Boolean(coPhien && khachHang);

  // ==========================================
  // ĐỒNG BỘ TÀI KHOẢN
  // ==========================================
  useEffect(() => {
    const capNhatTaiKhoan = () => {
      try {
        setKhachHang(
          JSON.parse(
            sessionStorage.getItem("khach_hang") || "null"
          )
        );
      } catch {
        setKhachHang(null);
      }

      setCoPhien(
        Boolean(sessionStorage.getItem("token_khach_hang"))
      );
    };

    window.addEventListener("storage", capNhatTaiKhoan);

    window.addEventListener(
      "khach-hang-cap-nhat",
      capNhatTaiKhoan
    );

    return () => {
      window.removeEventListener("storage", capNhatTaiKhoan);

      window.removeEventListener(
        "khach-hang-cap-nhat",
        capNhatTaiKhoan
      );
    };
  }, []);

  // ==========================================
  // ĐÓNG MENU BẰNG PHÍM ESCAPE
  // ==========================================
  useEffect(() => {
    if (!accountOpen) return;

    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        setAccountOpen(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [accountOpen]);

  // ==========================================
  // ĐÓNG MENU
  // ==========================================
  const closeMenus = () => {
    setMenuOpen(false);
    setAccountOpen(false);
  };

  // ==========================================
  // ĐĂNG XUẤT
  // ==========================================
  const handleDangXuat = () => {
    dangXuatKhachHang();

    setKhachHang(null);
    setCoPhien(false);

    closeMenus();

    navigate("/dang-nhap");
  };

  // ==========================================
  // THÔNG TIN KHÁCH HÀNG
  // ==========================================
  const tenKhachHang =
    khachHang?.ho_ten ||
    khachHang?.ten ||
    "Tài khoản";

  const thongTinKhachHang =
    khachHang?.email ||
    khachHang?.so_dien_thoai ||
    "Thành viên Cơm Việt";

  // ==========================================
  // GIAO DIỆN
  // ==========================================
  return (
    <header className="sticky top-0 z-50 border-b border-[#e9dfd1] bg-[#fffdf9]/95 shadow-[0_5px_25px_rgba(73,52,38,0.05)] backdrop-blur-xl">
      <div className="mx-auto flex h-[76px] max-w-[1440px] items-center justify-between gap-3 px-4 sm:h-[84px] sm:gap-5 sm:px-8 lg:px-12">

        {/* LOGO NHÀ HÀNG */}
        <Link
          to="/"
          onClick={closeMenus}
          className="group flex min-w-0 shrink-0 items-center gap-2.5 sm:gap-3"
        >
          <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full border-2 border-[#c8a97e] bg-[#fffaf3] p-0.5 shadow-sm transition duration-300 group-hover:scale-105 group-hover:shadow-md sm:h-16 sm:w-16">
            <img
              src={logoNhaHang}
              alt={`Logo ${tenNhaHang}`}
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = defaultLogo;
              }}
              className="h-full w-full rounded-full object-contain"
            />

            <span className="pointer-events-none absolute inset-0 rounded-full ring-1 ring-inset ring-[#c8a97e]/20" />
          </div>

          <div className="min-w-0">
            <p className="whitespace-nowrap font-serif text-[18px] font-bold leading-none tracking-[0.04em] text-[#493426] transition-colors group-hover:text-[#a17c4d] sm:text-2xl sm:tracking-[0.07em]">
              {tenNhaHang.toLocaleUpperCase("vi-VN")}
            </p>

            <div className="mt-1.5 flex items-center gap-1.5 sm:mt-2 sm:gap-2">
              <span className="h-px w-3 shrink-0 bg-[#c8a97e] sm:w-5" />

              <p className="whitespace-nowrap text-[7px] font-semibold uppercase tracking-[0.12em] text-[#a17c4d] sm:text-[9px] sm:tracking-[0.2em]">
                Tinh hoa ẩm thực Việt
              </p>

              <span className="h-px w-3 shrink-0 bg-[#c8a97e] sm:w-5" />
            </div>
          </div>
        </Link>

        {/* MENU DESKTOP */}
        <nav className="hidden items-center gap-5 xl:flex 2xl:gap-8">
          {navItems.map((item) => {
            const ItemIcon = item.icon;

            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                onClick={closeMenus}
                className={({ isActive }) =>
                  `group relative flex items-center gap-1.5 whitespace-nowrap py-3 text-[13px] font-semibold transition after:absolute after:bottom-0 after:left-0 after:h-[2px] after:bg-[#bd965d] after:transition-all ${
                    isActive
                      ? "text-[#a17c4d] after:w-full"
                      : "text-[#695548] after:w-0 hover:text-[#a17c4d] hover:after:w-full"
                  }`
                }
              >
                {ItemIcon && (
                  <ItemIcon size={14} strokeWidth={1.8} />
                )}

                {item.label}
              </NavLink>
            );
          })}
        </nav>

        {/* NHÓM NÚT DESKTOP */}
        <div className="hidden shrink-0 items-center gap-3 lg:flex">

          {/* MENU TÀI KHOẢN */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setAccountOpen((prev) => !prev)}
              aria-expanded={accountOpen}
              aria-haspopup="menu"
              className={`group flex h-11 items-center gap-2.5 rounded-full border py-1 pl-1 pr-3.5 transition duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#c8a97e]/60 ${
                accountOpen
                  ? "border-[#c8a97e] bg-[#f6efe4] shadow-[0_6px_18px_rgba(161,124,77,0.18)]"
                  : "border-[#e3d4bd] bg-[#fffaf3] hover:border-[#c8a97e] hover:shadow-[0_6px_18px_rgba(161,124,77,0.14)]"
              }`}
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#6b4a35] to-[#493426] text-[#f0dcb8] shadow-inner">
                <FiUser size={16} />
              </span>

              <span className="max-w-[130px] truncate text-[13px] font-semibold text-[#5c4033]">
                {daDangNhap ? tenKhachHang : "Tài khoản"}
              </span>

              <FiChevronDown
                size={14}
                className={`shrink-0 text-[#9b7543] transition-transform duration-300 ${
                  accountOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {/* NỀN CLICK NGOÀI */}
            {accountOpen && (
              <button
                type="button"
                aria-label="Đóng menu tài khoản"
                className="fixed inset-0 z-40 cursor-default"
                onClick={() => setAccountOpen(false)}
              />
            )}

            {/* DROPDOWN TÀI KHOẢN */}
            <div
              role="menu"
              aria-hidden={!accountOpen}
              className={`absolute right-0 top-full z-50 mt-3 w-[310px] max-w-[calc(100vw-24px)] origin-top-right overflow-hidden rounded-2xl border border-[#eadfce] bg-[#fffdf9] shadow-[0_24px_60px_rgba(60,40,25,0.18)] transition duration-200 ${
                accountOpen
                  ? "visible translate-y-0 scale-100 opacity-100"
                  : "invisible -translate-y-2 scale-95 opacity-0"
              }`}
            >
              <div className="h-[3px] bg-gradient-to-r from-transparent via-[#c8a97e] to-transparent" />

              <div className="bg-gradient-to-b from-[#f8f0e3] to-[#fffdf9] px-6 py-5">
                <div className="flex items-center gap-4">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[#c8a97e]/60 bg-[#fffaf3] text-[#8b6842] shadow-sm">
                    <FiUser size={20} />
                  </span>

                  <div className="min-w-0">
                    <p className="truncate font-serif text-lg font-semibold leading-tight text-[#493426]">
                      {daDangNhap
                        ? `Xin chào, ${tenKhachHang}`
                        : "Chào mừng bạn"}
                    </p>

                    <p className="mt-1 break-words text-xs leading-5 text-[#85786a]">
                      {daDangNhap
                        ? thongTinKhachHang
                        : "Đăng nhập để đặt bàn nhanh hơn và nhận ưu đãi."}
                    </p>
                  </div>
                </div>
              </div>

              {daDangNhap ? (
                <div className="space-y-2 border-t border-[#eee4d7] bg-[#fcf8f1] p-5">
                  <Link
                    to="/tai-khoan"
                    onClick={closeMenus}
                    role="menuitem"
                    className="flex h-11 items-center gap-3 rounded-xl px-4 text-sm font-medium text-[#5c4033] transition hover:bg-[#f1e5d3]"
                  >
                    <FiSettings size={17} className="text-[#9b7543]" />
                    Tài khoản của tôi
                  </Link>

                  <Link
                    to="/lich-su-dat-ban"
                    onClick={closeMenus}
                    role="menuitem"
                    className="flex h-11 items-center gap-3 rounded-xl px-4 text-sm font-medium text-[#5c4033] transition hover:bg-[#f1e5d3]"
                  >
                    <FiClipboard size={17} className="text-[#9b7543]" />
                    Lịch sử đặt bàn
                  </Link>

                  <button
                    type="button"
                    onClick={handleDangXuat}
                    role="menuitem"
                    className="flex h-11 w-full items-center gap-3 rounded-xl px-4 text-sm font-semibold text-red-700 transition hover:bg-red-50"
                  >
                    <FiLogOut size={17} />
                    Đăng xuất
                  </button>
                </div>
              ) : (
                <>
                  <ul className="space-y-2.5 px-6 pb-5">
                    {memberPerks.map(({ icon: PerkIcon, text }) => (
                      <li
                        key={text}
                        className="flex items-center gap-3 text-[13px] text-[#6a5748]"
                      >
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#f3e8d8] text-[#9b7543]">
                          <PerkIcon size={13} />
                        </span>
                        {text}
                      </li>
                    ))}
                  </ul>

                  <div className="space-y-2.5 border-t border-[#eee4d7] bg-[#fcf8f1] p-5">
                    <Link
                      to="/dang-nhap"
                      onClick={closeMenus}
                      role="menuitem"
                      className="flex h-11 items-center justify-center gap-2 rounded-full border border-[#c8a97e] bg-white text-sm font-semibold text-[#5c4033] transition hover:bg-[#f5eee3]"
                    >
                      <FiLogIn size={16} />
                      Đăng nhập
                    </Link>

                    <Link
                      to="/dang-ky"
                      onClick={closeMenus}
                      role="menuitem"
                      className="flex h-11 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#5c4033] to-[#493426] text-sm font-semibold text-[#f6e7c9] shadow-[0_8px_18px_rgba(73,52,38,0.25)] transition hover:from-[#6b4a35] hover:to-[#5c4033]"
                    >
                      <FiUserPlus size={16} />
                      Tạo tài khoản mới
                    </Link>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* NÚT ĐẶT BÀN DESKTOP */}
          <Link
            to="/dat-ban"
            onClick={closeMenus}
            className="group relative flex h-11 items-center gap-3 overflow-hidden rounded-full bg-gradient-to-r from-[#d9bd8e] via-[#c8a97e] to-[#b58e57] py-1 pl-1 pr-5 text-[#38271d] shadow-[0_8px_20px_rgba(181,142,87,0.35)] ring-1 ring-inset ring-white/40 transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_12px_26px_rgba(181,142,87,0.45)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#493426]"
          >
            <span className="pointer-events-none absolute inset-y-0 -left-full w-1/2 -skew-x-12 bg-white/30 blur-sm transition-all duration-700 group-hover:left-[130%]" />

            <span className="relative z-10 flex h-9 w-9 items-center justify-center rounded-full bg-[#493426] text-[#f0dcb8] transition-transform duration-300 group-hover:rotate-[-8deg]">
              <FiCalendar size={16} strokeWidth={1.9} />
            </span>

            <span className="relative z-10 whitespace-nowrap text-[13px] font-bold tracking-wide">
              Đặt bàn
            </span>
          </Link>
        </div>

        {/* NÚT MENU MOBILE */}
        <button
          type="button"
          onClick={() => {
            setMenuOpen((prev) => !prev);
            setAccountOpen(false);
          }}
          aria-label={menuOpen ? "Đóng menu" : "Mở menu"}
          aria-expanded={menuOpen}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#e3d4bd] bg-[#fffaf3] text-[#5c4033] transition hover:border-[#c8a97e] hover:bg-[#f5eee3] xl:hidden"
        >
          {menuOpen ? <FiX size={22} /> : <FiMenu size={22} />}
        </button>
      </div>

      {/* MENU MOBILE */}
      {menuOpen && (
        <div className="border-t border-[#eadfce] bg-[#fffdf9] px-5 pb-6 pt-3 shadow-lg xl:hidden">
          <nav className="flex flex-col">
            {navItems.map((item) => {
              const ItemIcon = item.icon;

              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === "/"}
                  onClick={closeMenus}
                  className={({ isActive }) =>
                    `flex items-center gap-3 border-b border-[#f0e7dc] py-3.5 text-sm font-semibold transition ${
                      isActive
                        ? "text-[#a17c4d]"
                        : "text-[#5c4033] hover:text-[#a17c4d]"
                    }`
                  }
                >
                  {ItemIcon && <ItemIcon size={17} />}
                  {item.label}
                </NavLink>
              );
            })}
          </nav>

          {/* ĐẶT BÀN MOBILE */}
          <Link
            to="/dat-ban"
            onClick={closeMenus}
            className="group relative mt-5 flex h-[52px] items-center justify-center gap-3 overflow-hidden rounded-full bg-gradient-to-r from-[#d9bd8e] via-[#c8a97e] to-[#b58e57] px-5 text-sm font-bold text-[#38271d] shadow-[0_8px_20px_rgba(181,142,87,0.35)] ring-1 ring-inset ring-white/40 transition active:scale-[0.98]"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#493426] text-[#f0dcb8]">
              <FiCalendar size={15} />
            </span>
            Đặt bàn trực tuyến
          </Link>

          {/* TÀI KHOẢN MOBILE */}
          <div className="mt-4 rounded-2xl border border-[#eadfce] bg-[#fcf8f1] p-4">
            <div className="mb-3 flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#c8a97e]/60 bg-[#fffaf3] text-[#8b6842]">
                <FiUser size={18} />
              </span>

              <div className="min-w-0">
                <p className="truncate font-serif text-base font-semibold leading-tight text-[#493426]">
                  {daDangNhap
                    ? `Xin chào, ${tenKhachHang}`
                    : "Chào mừng bạn"}
                </p>

                <p className="truncate text-xs text-[#85786a]">
                  {daDangNhap
                    ? thongTinKhachHang
                    : "Đăng nhập để nhận ưu đãi thành viên."}
                </p>
              </div>
            </div>

            {daDangNhap ? (
              <div className="space-y-2">
                <Link
                  to="/tai-khoan"
                  onClick={closeMenus}
                  className="flex h-11 items-center justify-center gap-2 rounded-full border border-[#c8a97e] bg-white text-sm font-semibold text-[#5c4033] transition hover:bg-[#f5eee3]"
                >
                  <FiSettings size={16} />
                  Tài khoản của tôi
                </Link>

                <Link
                  to="/lich-su-dat-ban"
                  onClick={closeMenus}
                  className="flex h-11 items-center justify-center gap-2 rounded-full border border-[#e5d8c8] bg-white text-sm font-semibold text-[#5c4033] transition hover:bg-[#f5eee3]"
                >
                  <FiClipboard size={16} />
                  Lịch sử đặt bàn
                </Link>

                <button
                  type="button"
                  onClick={handleDangXuat}
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-full border border-red-200 bg-white text-sm font-semibold text-red-700 transition hover:bg-red-50"
                >
                  <FiLogOut size={16} />
                  Đăng xuất
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <Link
                  to="/dang-nhap"
                  onClick={closeMenus}
                  className="flex h-11 items-center justify-center gap-2 rounded-full border border-[#c8a97e] bg-white text-sm font-semibold text-[#5c4033] transition hover:bg-[#f5eee3]"
                >
                  <FiLogIn size={16} />
                  Đăng nhập
                </Link>

                <Link
                  to="/dang-ky"
                  onClick={closeMenus}
                  className="flex h-11 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#5c4033] to-[#493426] text-sm font-semibold text-[#f6e7c9] shadow-[0_6px_14px_rgba(73,52,38,0.22)] transition hover:from-[#6b4a35] hover:to-[#5c4033]"
                >
                  <FiUserPlus size={16} />
                  Đăng ký
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
