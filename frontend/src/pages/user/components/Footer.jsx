
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import defaultLogo from "../../../assets/images.jpg";

import {
  FiMapPin,
  FiPhone,
  FiClock,
  FiFacebook,
  FiInstagram,
  FiMail,
  FiCalendar,
  FiArrowRight,
} from "react-icons/fi";

// =====================================
// CẤU HÌNH API
// =====================================
const SERVER_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

const API_URL = SERVER_URL.endsWith("/api")
  ? `${SERVER_URL}/cai-dat/cong-khai`
  : `${SERVER_URL}/api/cai-dat/cong-khai`;

// =====================================
// THÔNG TIN MẶC ĐỊNH
// =====================================
const DEFAULT_INFO = {
  ten_nha_hang: "Cơm Việt",
  dia_chi: "Địa chỉ nhà hàng sẽ được cập nhật",
  so_dien_thoai: "0900 000 000",
  email: "contact@comviet.vn",
  gio_mo_cua: "09:00",
  gio_dong_cua: "22:00",
  logo: "",
};

// =====================================
// XỬ LÝ ĐƯỜNG DẪN LOGO
// =====================================
const getLogoUrl = (logo) => {
  if (!logo) return defaultLogo;

  if (/^(https?:\/\/|data:|blob:)/i.test(logo)) {
    return logo;
  }

  const baseUrl = SERVER_URL.replace(/\/api\/?$/, "");

  return `${baseUrl}${logo.startsWith("/") ? "" : "/"}${logo}`;
};

// =====================================
// ĐƯỜNG KẺ TRANG TRÍ
// =====================================
const GoldRule = ({ className = "" }) => (
  <div
    className={`flex items-center gap-3 ${className}`}
    aria-hidden="true"
  >
    <span className="h-px w-12 bg-gradient-to-r from-transparent to-[#c8a97e]" />
    <span className="h-1.5 w-1.5 rotate-45 bg-[#c8a97e]" />
    <span className="h-px w-12 bg-gradient-to-l from-transparent to-[#c8a97e]" />
  </div>
);

// =====================================
// FOOTER
// =====================================
const Footer = () => {
  const namHienTai = new Date().getFullYear();

  const [thongTin, setThongTin] = useState(DEFAULT_INFO);

  // =====================================
  // LẤY THÔNG TIN NHÀ HÀNG
  // =====================================
  useEffect(() => {
    let mounted = true;

    const layThongTinNhaHang = async () => {
      try {
        const response = await fetch(API_URL);

        if (!response.ok) {
          throw new Error("Không thể tải thông tin nhà hàng");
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

        if (!mounted) return;

        setThongTin((prev) => ({
          ...prev,

          ten_nha_hang:
            nhaHang.ten_nha_hang ||
            nhaHang.tenNhaHang ||
            prev.ten_nha_hang,

          dia_chi:
            nhaHang.dia_chi ||
            nhaHang.diaChi ||
            prev.dia_chi,

          so_dien_thoai:
            nhaHang.so_dien_thoai ||
            nhaHang.soDienThoai ||
            prev.so_dien_thoai,

          email:
            nhaHang.email ||
            prev.email,

          gio_mo_cua:
            nhaHang.gio_mo_cua ||
            nhaHang.gioMoCua ||
            prev.gio_mo_cua,

          gio_dong_cua:
            nhaHang.gio_dong_cua ||
            nhaHang.gioDongCua ||
            prev.gio_dong_cua,

          logo:
            nhaHang.logo ||
            settings.logo ||
            prev.logo,
        }));
      } catch (error) {
        console.error("Lỗi lấy thông tin Footer:", error);
      }
    };

    layThongTinNhaHang();

    return () => {
      mounted = false;
    };
  }, []);

  // =====================================
  // LIÊN KẾT
  // =====================================
  const lienKet = [
    { ten: "Trang chủ", duongDan: "/" },
    { ten: "Thực đơn", duongDan: "/thuc-don" },
    { ten: "Khuyến mãi", duongDan: "/khuyen-mai" },
    { ten: "Giới thiệu", duongDan: "/gioi-thieu" },
    { ten: "Đặt bàn trực tuyến", duongDan: "/dat-ban" },
    { ten: "Liên hệ", duongDan: "/lien-he" },
  ];

  // =====================================
  // THÔNG TIN LIÊN HỆ
  // =====================================
  const thongTinLienHe = [
    {
      icon: FiMapPin,
      tieuDe: "Địa chỉ",
      noiDung: thongTin.dia_chi,
    },
    {
      icon: FiPhone,
      tieuDe: "Điện thoại",
      noiDung: thongTin.so_dien_thoai,
      href: thongTin.so_dien_thoai
        ? `tel:${thongTin.so_dien_thoai.replace(/\s/g, "")}`
        : undefined,
    },
    {
      icon: FiMail,
      tieuDe: "Email",
      noiDung: thongTin.email,
      href: thongTin.email
        ? `mailto:${thongTin.email}`
        : undefined,
    },
  ];

  const mangXaHoi = [
    {
      ten: "Facebook",
      icon: FiFacebook,
      href: "https://www.facebook.com/",
    },
    {
      ten: "Instagram",
      icon: FiInstagram,
      href: "https://www.instagram.com/",
    },
  ];

  const logoUrl = getLogoUrl(thongTin.logo);

  return (
    <footer className="relative isolate overflow-hidden bg-[#2e1f17] text-[#f5f1ea]">
      {/* NỀN */}
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,#4a3225_0%,#2e1f17_60%)]" />

      <div className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-transparent via-[#c8a97e] to-transparent" />

      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
        {/* LỜI MỜI ĐẶT BÀN */}
        <div className="flex flex-col items-center border-b border-[#c8a97e]/20 py-14 text-center md:py-16">
          <GoldRule />

          <p className="mt-6 font-serif text-3xl font-semibold leading-snug text-[#fbf1de] sm:text-4xl">
            Bữa cơm ngon, trọn vẹn yêu thương
          </p>

          <p className="mt-4 max-w-xl text-[15px] leading-7 text-[#e7d7c1]/80">
            {thongTin.ten_nha_hang} trân trọng từng khoảnh khắc sum vầy
            và mong được đồng hành cùng những bữa ăn ấm áp của gia đình bạn.
          </p>

          <Link
            to="/dat-ban"
            className="group mt-8 inline-flex h-12 items-center gap-3 rounded-full bg-gradient-to-r from-[#d9bd8e] via-[#c8a97e] to-[#b58e57] py-1 pl-1 pr-7 text-sm font-bold text-[#2e1f17] shadow-[0_10px_28px_rgba(200,169,126,0.3)] transition duration-300 hover:-translate-y-0.5"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#493426] text-[#f0dcb8]">
              <FiCalendar size={17} />
            </span>
            Đặt bàn
          </Link>
        </div>

        {/* NỘI DUNG CHÍNH */}
        <div className="grid grid-cols-1 gap-12 py-14 sm:grid-cols-2 lg:grid-cols-[1.4fr_0.8fr_1.1fr_1fr] lg:gap-14 lg:py-16">
          {/* THƯƠNG HIỆU */}
          <div>
            <Link to="/" className="group inline-flex items-center gap-4">
              <span className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-[#c8a97e] bg-[#fffaf3] p-1">
                <img
                  src={logoUrl}
                  alt={`Logo ${thongTin.ten_nha_hang}`}
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = defaultLogo;
                  }}
                  className="h-full w-full rounded-full object-contain"
                />
              </span>

              <span>
                <span className="block font-serif text-3xl font-bold tracking-wide text-[#fffaf3] transition-colors group-hover:text-[#d8b77e]">
                  {thongTin.ten_nha_hang}
                </span>

                <span className="mt-1.5 block text-sm italic text-[#c8a97e]">
                  Tinh hoa ẩm thực Việt
                </span>
              </span>
            </Link>

            <p className="mt-6 max-w-sm text-sm leading-7 text-[#cbb9a7]">
              Gìn giữ tinh hoa ẩm thực Việt trong từng món ăn, trong một không
              gian ấm cúng, tinh tế và gần gũi như chính ngôi nhà của bạn.
            </p>

            <div className="mt-7 flex items-center gap-3">
              {mangXaHoi.map(({ ten, icon: Icon, href }) => (
                <a
                  key={ten}
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={ten}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-[#c8a97e]/40 text-[#d8b77e] transition hover:bg-[#c8a97e] hover:text-[#2e1f17]"
                >
                  <Icon size={17} />
                </a>
              ))}
            </div>
          </div>

          {/* KHÁM PHÁ */}
          <nav aria-label="Liên kết nhanh">
            <h3 className="font-serif text-xl font-semibold text-[#fbf1de]">
              Khám phá
            </h3>

            <span className="mt-3 block h-px w-10 bg-[#c8a97e]" />

            <ul className="mt-6 space-y-3.5">
              {lienKet.map((item) => (
                <li key={item.duongDan}>
                  <Link
                    to={item.duongDan}
                    className="inline-block text-sm text-[#cbb9a7] transition hover:translate-x-1 hover:text-[#d8b77e]"
                  >
                    {item.ten}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* LIÊN HỆ */}
          <div>
            <h3 className="font-serif text-xl font-semibold text-[#fbf1de]">
              Liên hệ
            </h3>

            <span className="mt-3 block h-px w-10 bg-[#c8a97e]" />

            <ul className="mt-6 space-y-5">
              {thongTinLienHe.map(
                ({ icon: Icon, tieuDe, noiDung, href }) => (
                  <li key={tieuDe} className="flex items-start gap-3.5">
                    <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#c8a97e]/30 text-[#d8b77e]">
                      <Icon size={15} />
                    </span>

                    <div className="min-w-0">
                      <p className="text-xs text-[#a99480]">
                        {tieuDe}
                      </p>

                      {href ? (
                        <a
                          href={href}
                          className="mt-0.5 block break-words text-sm leading-6 text-[#e8ded2] transition hover:text-[#d8b77e]"
                        >
                          {noiDung}
                        </a>
                      ) : (
                        <p className="mt-0.5 text-sm leading-6 text-[#e8ded2]">
                          {noiDung}
                        </p>
                      )}
                    </div>
                  </li>
                )
              )}
            </ul>
          </div>

          {/* GIỜ MỞ CỬA */}
          <div>
            <h3 className="font-serif text-xl font-semibold text-[#fbf1de]">
              Giờ mở cửa
            </h3>

            <span className="mt-3 block h-px w-10 bg-[#c8a97e]" />

            <div className="mt-6 flex items-start gap-3.5">
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#c8a97e]/30 text-[#d8b77e]">
                <FiClock size={15} />
              </span>

              <div>
                <p className="text-xs text-[#a99480]">
                  Mỗi ngày trong tuần
                </p>

                <p className="mt-0.5 font-serif text-2xl text-[#fbf1de]">
                  {thongTin.gio_mo_cua} – {thongTin.gio_dong_cua}
                </p>
              </div>
            </div>

            <p className="mt-6 text-sm leading-7 text-[#cbb9a7]">
              Đặt bàn trước để nhà hàng chuẩn bị chỗ ngồi tốt nhất cho bạn.
            </p>

            <Link
              to="/gioi-thieu"
              className="group mt-4 inline-flex items-center gap-2 text-sm font-medium text-[#d8b77e] transition hover:text-[#fffaf3]"
            >
              Về nhà hàng
              <FiArrowRight className="transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
          </div>
        </div>

        {/* BẢN QUYỀN */}
        <div className="flex flex-col gap-2 border-t border-[#c8a97e]/20 py-6 text-center sm:flex-row sm:items-center sm:justify-between sm:text-left">
          <p className="text-xs leading-6 text-[#a99480]">
            © {namHienTai}{" "}
            <span className="font-semibold text-[#d8b77e]">
              {thongTin.ten_nha_hang}
            </span>
            . Bảo lưu mọi quyền.
          </p>

          <p className="font-serif text-sm italic text-[#c8a97e]/90">
            Thân thuộc trong hương vị, trọn vẹn trong yêu thương.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
