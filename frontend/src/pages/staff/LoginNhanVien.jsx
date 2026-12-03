
import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import axios from "axios";
import {
  FiArrowRight,
  FiArrowLeft,
  FiEye,
  FiEyeOff,
  FiLock,
  FiUser,
  FiShield,
  FiCoffee,
  FiCheckCircle,
  FiAlertCircle,
} from "react-icons/fi";

const RAW_API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/+$/, "");

const API_URL = RAW_API_URL.endsWith("/auth")
  ? RAW_API_URL
  : `${RAW_API_URL}/auth`;

const SERVER_URL = RAW_API_URL.endsWith("/api")
  ? RAW_API_URL.slice(0, -4)
  : RAW_API_URL;

const getRedirectPath = (vaiTro) => {
  switch (vaiTro) {
    case "ADMIN":
      return "/admin/features/Dashboard";
    case "PHUC_VU":
      return "/staff/goimon";
    case "BEP":
      return "/kitchen";
    default:
      return null;
  }
};

const getLogoUrl = (logo) => {
  if (!logo) return "";

  if (/^https?:\/\//i.test(logo)) return logo;

  return `${SERVER_URL}/${logo.replace(/^\/+/, "")}`;
};

export default function LoginNhanVien() {
  const navigate = useNavigate();

  const [tenDangNhap, setTenDangNhap] = useState("");
  const [matKhau, setMatKhau] = useState("");
  const [hienMatKhau, setHienMatKhau] = useState(false);
  const [dangNhap, setDangNhap] = useState(false);
  const [loi, setLoi] = useState("");

  const [caiDat, setCaiDat] = useState({
    ten_nha_hang: "Cơm Việt",
    logo: "",
  });

  const [loiLogo, setLoiLogo] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const taiCaiDat = async () => {
      try {
        const response = await axios.get(
          `${RAW_API_URL}/cai-dat/cong-khai`
        );

        if (!response.data?.success || !isMounted) return;

        const nhaHang = response.data?.data?.nha_hang || {};

        setCaiDat({
          ten_nha_hang:
            nhaHang.ten_nha_hang?.trim() || "Cơm Việt",
          logo: nhaHang.logo || "",
        });

        setLoiLogo(false);
      } catch (error) {
        console.error("Lỗi tải cài đặt nhà hàng:", error);
      }
    };

    taiCaiDat();

    return () => {
      isMounted = false;
    };
  }, []);

  const token = sessionStorage.getItem("token");

  const nhanVienDaDangNhap = (() => {
    try {
      return JSON.parse(
        sessionStorage.getItem("nhan_vien") || "null"
      );
    } catch {
      return null;
    }
  })();

  if (token && nhanVienDaDangNhap) {
    const redirectPath = getRedirectPath(
      nhanVienDaDangNhap.vai_tro
    );

    if (redirectPath) {
      return <Navigate to={redirectPath} replace />;
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoi("");

    if (!tenDangNhap.trim() || !matKhau) {
      setLoi("Vui lòng nhập đầy đủ thông tin đăng nhập.");
      return;
    }

    try {
      setDangNhap(true);

      const response = await axios.post(`${API_URL}/login`, {
        ten_dang_nhap: tenDangNhap.trim(),
        mat_khau: matKhau,
      });

      if (!response.data?.success || !response.data?.data) {
        setLoi(
          response.data?.message || "Đăng nhập không thành công."
        );
        return;
      }

      const { token, nhan_vien } = response.data.data;

      if (!token || !nhan_vien?.id || !nhan_vien?.vai_tro) {
        setLoi("Thông tin đăng nhập không hợp lệ.");
        return;
      }

      const redirectPath = getRedirectPath(nhan_vien.vai_tro);

      if (!redirectPath) {
        setLoi(
          "Tài khoản chưa được phân quyền hoặc không có quyền truy cập."
        );
        return;
      }

      sessionStorage.setItem("token", token);
      sessionStorage.setItem("nhan_vien_id", String(nhan_vien.id));
      sessionStorage.setItem(
        "nhan_vien",
        JSON.stringify(nhan_vien)
      );

      navigate(redirectPath, { replace: true });
    } catch (error) {
      setLoi(
        error.response?.data?.message ||
          "Không thể kết nối máy chủ. Vui lòng thử lại."
      );
    } finally {
      setDangNhap(false);
    }
  };

  const Logo = ({ size = "large" }) => (
    <div
  className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-[#d9c3a3] bg-[#fffaf3] shadow-lg shadow-black/5 ${
    size === "large" ? "h-[76px] w-[76px]" : "h-14 w-14"
  }`}
>
  {caiDat.logo && !loiLogo ? (
    <img
      src={getLogoUrl(caiDat.logo)}
      alt={`Logo ${caiDat.ten_nha_hang}`}
      className="h-full w-full rounded-full object-cover"
      onError={() => setLoiLogo(true)}
    />
  ) : (
    <FiCoffee className="text-3xl text-[#8c6443]" />
  )}
</div>
  );

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#f3ede3] px-4 py-8 sm:px-6">
      {/* Background decoration */}
      <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-[#d9c3a3]/30 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -right-24 h-[450px] w-[450px] rounded-full bg-[#8c6443]/10 blur-3xl" />

      <div className="relative z-10 grid w-full max-w-[1100px] overflow-hidden rounded-[28px] border border-[#e7daca] bg-white shadow-[0_25px_80px_rgba(75,52,35,0.13)] lg:min-h-[650px] lg:grid-cols-[1.02fr_0.98fr]">

        {/* LEFT: Thương hiệu */}
        <section className="relative hidden flex-col justify-between overflow-hidden bg-[#51382b] p-10 text-white lg:flex xl:p-14">
          <div className="absolute inset-0 bg-gradient-to-br from-[#76553d]/70 via-transparent to-[#302018]/70" />

          <div className="absolute -right-24 top-24 h-72 w-72 rounded-full border border-[#d5b98e]/15" />
          <div className="absolute -right-12 top-36 h-48 w-48 rounded-full border border-[#d5b98e]/15" />
          <div className="absolute -bottom-24 -left-24 h-80 w-80 rounded-full border border-[#d5b98e]/10" />

          <div className="relative z-10">
            <div className="flex items-center gap-4">
              <Logo />

              <div>
                <p className="text-xl font-bold tracking-wide text-[#fffaf3]">
                  {caiDat.ten_nha_hang}
                </p>
                <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.28em] text-[#d9bd91]">
                  Restaurant Management
                </p>
              </div>
            </div>

            <div className="mt-20 max-w-md">
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#d9bd91]/30 bg-white/5 px-4 py-2">
                <span className="h-2 w-2 rounded-full bg-[#d9bd91]" />
                <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#e7d2b4]">
                  Employee workspace
                </span>
              </div>

              <h1 className="text-4xl font-bold leading-[1.2] tracking-tight xl:text-[48px]">
                Chào mừng
                <br />
                bạn trở lại!
              </h1>

              <div className="mt-6 h-1 w-16 rounded-full bg-[#c8a97e]" />

              <p className="mt-7 text-sm leading-8 text-[#e6d8ca]">
                Hệ thống quản lý nhà hàng giúp bạn theo dõi công
                việc, phối hợp đội ngũ và nâng cao chất lượng
                phục vụ mỗi ngày.
              </p>
            </div>

            <div className="mt-12 space-y-5">
              {[
                "Quản lý hoạt động nhà hàng tập trung",
                "Theo dõi công việc nhanh chóng",
                "Phối hợp phục vụ và nhà bếp hiệu quả",
              ].map((item) => (
                <div key={item} className="flex items-center gap-3">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#c8a97e]/15 text-[#e4c69b]">
                    <FiCheckCircle size={15} />
                  </span>
                  <span className="text-sm text-[#eadfd1]">
                    {item}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="relative z-10 border-t border-white/15 pt-6">
            <p className="text-xs leading-6 text-[#cbb9a8]">
              © {new Date().getFullYear()} {caiDat.ten_nha_hang}
              <br />
              Chuyên nghiệp · Tận tâm · Chất lượng
            </p>
          </div>
        </section>

        {/* RIGHT: Form đăng nhập */}
        <section className="flex flex-col justify-center px-6 py-10 sm:px-12 lg:px-12 xl:px-16">
          <div className="mx-auto w-full max-w-[390px]">

            {/* Logo mobile */}
            <div className="mb-9 flex items-center gap-3 lg:hidden">
              <Logo size="small" />
              <div>
                <p className="text-lg font-bold text-[#51382b]">
                  {caiDat.ten_nha_hang}
                </p>
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#a67c52]">
                  Khu vực nhân viên
                </p>
              </div>
            </div>

            <div className="mb-9">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f4ede3] text-[#8c6443]">
                <FiShield size={23} />
              </div>

              <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#a67c52]">
                Employee portal
              </p>

              <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#51382b] sm:text-[36px]">
                Đăng nhập
              </h2>

              <p className="mt-3 text-sm leading-7 text-[#8b8178]">
                Vui lòng nhập thông tin tài khoản nhân viên
                để truy cập hệ thống.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Tên đăng nhập */}
              <div>
                <label
                  htmlFor="ten_dang_nhap"
                  className="mb-2.5 block text-sm font-semibold text-[#51382b]"
                >
                  Tên đăng nhập
                </label>

                <div className="group flex items-center rounded-xl border border-[#e5dacc] bg-[#fffdf9] transition-all focus-within:border-[#a67c52] focus-within:bg-white focus-within:ring-4 focus-within:ring-[#c8a97e]/15">
                  <span className="pl-4 text-[#aa9987] transition group-focus-within:text-[#8c6443]">
                    <FiUser size={19} />
                  </span>

                  <input
                    id="ten_dang_nhap"
                    type="text"
                    autoComplete="username"
                    value={tenDangNhap}
                    onChange={(event) => setTenDangNhap(event.target.value)}
                    placeholder="Nhập tên đăng nhập"
                    className="w-full min-w-0 bg-transparent px-3.5 py-4 text-sm text-[#51382b] outline-none placeholder:text-[#b9b0a6]"
                    disabled={dangNhap}
                    required
                  />
                </div>
              </div>

              {/* Mật khẩu */}
              <div>
                <label
                  htmlFor="mat_khau"
                  className="mb-2.5 block text-sm font-semibold text-[#51382b]"
                >
                  Mật khẩu
                </label>

                <div className="group flex items-center rounded-xl border border-[#e5dacc] bg-[#fffdf9] transition-all focus-within:border-[#a67c52] focus-within:bg-white focus-within:ring-4 focus-within:ring-[#c8a97e]/15">
                  <span className="pl-4 text-[#aa9987] transition group-focus-within:text-[#8c6443]">
                    <FiLock size={19} />
                  </span>

                  <input
                    id="mat_khau"
                    type={hienMatKhau ? "text" : "password"}
                    autoComplete="current-password"
                    value={matKhau}
                    onChange={(event) => setMatKhau(event.target.value)}
                    placeholder="Nhập mật khẩu"
                    className="w-full min-w-0 bg-transparent px-3.5 py-4 text-sm text-[#51382b] outline-none placeholder:text-[#b9b0a6]"
                    disabled={dangNhap}
                    required
                  />

                  <button
                    type="button"
                    onClick={() => setHienMatKhau((prev) => !prev)}
                    className="mr-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[#a18c77] transition hover:bg-[#f4ede3] hover:text-[#51382b]"
                    aria-label={hienMatKhau ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                  >
                    {hienMatKhau ? (
                      <FiEyeOff size={18} />
                    ) : (
                      <FiEye size={18} />
                    )}
                  </button>
                </div>
              </div>

              {/* Thông báo lỗi */}
              {loi && (
                <div
                  role="alert"
                  className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3.5 text-sm text-red-700"
                >
                  <FiAlertCircle className="mt-0.5 shrink-0" size={18} />
                  <p className="leading-6">{loi}</p>
                </div>
              )}

              {/* Nút đăng nhập */}
              <button
                type="submit"
                disabled={dangNhap}
                className="group flex w-full items-center justify-center gap-3 rounded-xl bg-[#5c4033] px-5 py-4 text-sm font-bold text-white shadow-lg shadow-[#5c4033]/15 transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#74513d] hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
              >
                {dangNhap ? (
                  <>
                    <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    Đang xác thực...
                  </>
                ) : (
                  <>
                    Đăng nhập hệ thống
                    <FiArrowRight className="transition-transform group-hover:translate-x-1" />
                  </>
                )}
              </button>
            </form>

            <div className="mt-8 border-t border-[#eee6dc] pt-6">
              <Link
                to="/admin"
                className="group inline-flex items-center gap-2 text-sm font-medium text-[#93816e] transition hover:text-[#5c4033]"
              >
                <FiArrowLeft className="transition-transform group-hover:-translate-x-1" />
                Quay lại trang quản trị
              </Link>
            </div>

            <p className="mt-10 text-center text-[11px] leading-6 text-[#b0a69b]">
              © {new Date().getFullYear()} {caiDat.ten_nha_hang}.
              <br />
              All rights reserved.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
