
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
  FiMail,
  FiKey,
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

  // ======================================================
  // 1. QUẢN LÝ TRẠNG THÁI ĐĂNG NHẬP
  // ======================================================

  const [tenDangNhap, setTenDangNhap] = useState("");
  const [matKhau, setMatKhau] = useState("");
  const [hienMatKhau, setHienMatKhau] = useState(false);
  const [dangNhap, setDangNhap] = useState(false);
  const [loi, setLoi] = useState("");

  // ======================================================
  // 2. QUẢN LÝ QUÊN MẬT KHẨU
  // ======================================================

  const [quenMatKhau, setQuenMatKhau] = useState(false);
  const [buocQuenMatKhau, setBuocQuenMatKhau] = useState(1);

  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [matKhauMoi, setMatKhauMoi] = useState("");
  const [xacNhanMatKhau, setXacNhanMatKhau] = useState("");

  const [hienMatKhauMoi, setHienMatKhauMoi] = useState(false);
  const [hienXacNhanMatKhau, setHienXacNhanMatKhau] =
    useState(false);

  const [dangXuLy, setDangXuLy] = useState(false);
  const [thongBao, setThongBao] = useState("");
  const [loiQuenMatKhau, setLoiQuenMatKhau] = useState("");

  // ======================================================
  // 3. CÀI ĐẶT NHÀ HÀNG
  // ======================================================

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

  // ======================================================
  // 4. KIỂM TRA NHÂN VIÊN ĐÃ ĐĂNG NHẬP
  // ======================================================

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

  // ======================================================
  // 5. XỬ LÝ ĐĂNG NHẬP
  // ======================================================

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

  // ======================================================
  // 6. GỬI OTP QUÊN MẬT KHẨU
  // ======================================================

  const handleGuiOTP = async (event) => {
    event.preventDefault();

    setLoiQuenMatKhau("");
    setThongBao("");

    const emailChuanHoa = email.trim().toLowerCase();

    if (!emailChuanHoa) {
      setLoiQuenMatKhau("Vui lòng nhập email nhân viên.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailChuanHoa)) {
      setLoiQuenMatKhau("Địa chỉ email không hợp lệ.");
      return;
    }

    try {
      setDangXuLy(true);

      const response = await axios.post(
        `${API_URL}/forgot-password`,
        { email: emailChuanHoa }
      );

      if (!response.data?.success) {
        setLoiQuenMatKhau(
          response.data?.message || "Không thể gửi mã xác nhận."
        );
        return;
      }

      setThongBao(
        response.data.message ||
          "Nếu email hợp lệ, mã OTP sẽ được gửi đến hộp thư của bạn."
      );

      setBuocQuenMatKhau(2);
    } catch (error) {
      setLoiQuenMatKhau(
        error.response?.data?.message ||
          "Không thể gửi mã OTP. Vui lòng thử lại."
      );
    } finally {
      setDangXuLy(false);
    }
  };

  // ======================================================
  // 7. XÁC THỰC OTP VÀ ĐẶT LẠI MẬT KHẨU
  // ======================================================

  const handleDatLaiMatKhau = async (event) => {
    event.preventDefault();

    setLoiQuenMatKhau("");
    setThongBao("");

    if (!/^\d{6}$/.test(otp.trim())) {
      setLoiQuenMatKhau("Mã OTP phải gồm 6 chữ số.");
      return;
    }

    if (matKhauMoi.length < 8) {
      setLoiQuenMatKhau(
        "Mật khẩu mới phải có ít nhất 8 ký tự."
      );
      return;
    }

    if (matKhauMoi !== xacNhanMatKhau) {
      setLoiQuenMatKhau("Mật khẩu xác nhận không khớp.");
      return;
    }

    try {
      setDangXuLy(true);

      const response = await axios.post(
        `${API_URL}/reset-password`,
        {
          email: email.trim().toLowerCase(),
          otp: otp.trim(),
          mat_khau_moi: matKhauMoi,
        }
      );

      if (!response.data?.success) {
        setLoiQuenMatKhau(
          response.data?.message ||
            "Không thể đặt lại mật khẩu."
        );
        return;
      }

      setThongBao(
        "Đặt lại mật khẩu thành công. Bạn có thể đăng nhập bằng mật khẩu mới."
      );

      setBuocQuenMatKhau(3);
      setMatKhau("");
      setOtp("");
      setMatKhauMoi("");
      setXacNhanMatKhau("");
    } catch (error) {
      setLoiQuenMatKhau(
        error.response?.data?.message ||
          "Không thể đặt lại mật khẩu. Vui lòng thử lại."
      );
    } finally {
      setDangXuLy(false);
    }
  };

  // ======================================================
  // 8. QUAY LẠI GIAO DIỆN ĐĂNG NHẬP
  // ======================================================

  const handleQuayLaiDangNhap = () => {
    setQuenMatKhau(false);
    setBuocQuenMatKhau(1);

    setEmail("");
    setOtp("");
    setMatKhauMoi("");
    setXacNhanMatKhau("");

    setThongBao("");
    setLoiQuenMatKhau("");

    setHienMatKhauMoi(false);
    setHienXacNhanMatKhau(false);
  };

  // ======================================================
  // 9. COMPONENT LOGO
  // ======================================================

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

  // ======================================================
  // 10. GIAO DIỆN
  // ======================================================

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#f3ede3] px-4 py-8 sm:px-6">
      {/* Background decoration */}
      <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-[#d9c3a3]/30 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -right-24 h-[450px] w-[450px] rounded-full bg-[#8c6443]/10 blur-3xl" />

      <div className="relative z-10 grid w-full max-w-[1100px] overflow-hidden rounded-[28px] border border-[#e7daca] bg-white shadow-[0_25px_80px_rgba(75,52,35,0.13)] lg:min-h-[650px] lg:grid-cols-[1.02fr_0.98fr]">

        {/* LEFT: THƯƠNG HIỆU */}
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

        {/* RIGHT: ĐĂNG NHẬP VÀ QUÊN MẬT KHẨU */}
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

            {/* Tiêu đề */}
            <div className="mb-8">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f4ede3] text-[#8c6443]">
                {quenMatKhau ? (
                  <FiKey size={23} />
                ) : (
                  <FiShield size={23} />
                )}
              </div>

              <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#a67c52]">
                Employee portal
              </p>

              <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#51382b] sm:text-[36px]">
                {quenMatKhau
                  ? buocQuenMatKhau === 3
                    ? "Hoàn tất"
                    : "Quên mật khẩu"
                  : "Đăng nhập"}
              </h2>

              <p className="mt-3 text-sm leading-7 text-[#8b8178]">
                {quenMatKhau
                  ? buocQuenMatKhau === 1
                    ? "Nhập email đã đăng ký với tài khoản nhân viên để nhận mã xác nhận."
                    : buocQuenMatKhau === 2
                      ? "Nhập mã OTP được gửi đến email và thiết lập mật khẩu mới."
                      : "Mật khẩu tài khoản nhân viên đã được cập nhật."
                  : "Vui lòng nhập thông tin tài khoản nhân viên để truy cập hệ thống."}
              </p>
            </div>

            {/* ========================================= */}
            {/* FORM ĐĂNG NHẬP */}
            {/* ========================================= */}

            {!quenMatKhau && (
              <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                  <label
                    htmlFor="ten_dang_nhap"
                    className="mb-2.5 block text-sm font-semibold text-[#51382b]"
                  >
                    Tên đăng nhập
                  </label>

                  <div className="group flex items-center rounded-xl border border-[#e5dacc] bg-[#fffdf9] transition-all focus-within:border-[#a67c52] focus-within:bg-white focus-within:ring-4 focus-within:ring-[#c8a97e]/15">
                    <span className="pl-4 text-[#aa9987] group-focus-within:text-[#8c6443]">
                      <FiUser size={19} />
                    </span>

                    <input
                      id="ten_dang_nhap"
                      type="text"
                      autoComplete="username"
                      value={tenDangNhap}
                      onChange={(event) =>
                        setTenDangNhap(event.target.value)
                      }
                      placeholder="Nhập tên đăng nhập"
                      className="w-full min-w-0 bg-transparent px-3.5 py-4 text-sm text-[#51382b] outline-none placeholder:text-[#b9b0a6]"
                      disabled={dangNhap}
                      required
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="mat_khau"
                    className="mb-2.5 block text-sm font-semibold text-[#51382b]"
                  >
                    Mật khẩu
                  </label>

                  <div className="group flex items-center rounded-xl border border-[#e5dacc] bg-[#fffdf9] transition-all focus-within:border-[#a67c52] focus-within:bg-white focus-within:ring-4 focus-within:ring-[#c8a97e]/15">
                    <span className="pl-4 text-[#aa9987] group-focus-within:text-[#8c6443]">
                      <FiLock size={19} />
                    </span>

                    <input
                      id="mat_khau"
                      type={hienMatKhau ? "text" : "password"}
                      autoComplete="current-password"
                      value={matKhau}
                      onChange={(event) =>
                        setMatKhau(event.target.value)
                      }
                      placeholder="Nhập mật khẩu"
                      className="w-full min-w-0 bg-transparent px-3.5 py-4 text-sm text-[#51382b] outline-none placeholder:text-[#b9b0a6]"
                      disabled={dangNhap}
                      required
                    />

                    <button
                      type="button"
                      onClick={() =>
                        setHienMatKhau((prev) => !prev)
                      }
                      className="mr-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[#a18c77] transition hover:bg-[#f4ede3] hover:text-[#51382b]"
                      aria-label={
                        hienMatKhau ? "Ẩn mật khẩu" : "Hiện mật khẩu"
                      }
                    >
                      {hienMatKhau ? (
                        <FiEyeOff size={18} />
                      ) : (
                        <FiEye size={18} />
                      )}
                    </button>
                  </div>

                  <div className="mt-3 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setQuenMatKhau(true);
                        setLoi("");
                        setThongBao("");
                        setLoiQuenMatKhau("");
                      }}
                      className="text-sm font-semibold text-[#9a704d] transition hover:text-[#5c4033] hover:underline"
                    >
                      Quên mật khẩu?
                    </button>
                  </div>
                </div>

                {loi && (
                  <div
                    role="alert"
                    className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3.5 text-sm text-red-700"
                  >
                    <FiAlertCircle
                      className="mt-0.5 shrink-0"
                      size={18}
                    />
                    <p className="leading-6">{loi}</p>
                  </div>
                )}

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
            )}

            {/* ========================================= */}
            {/* BƯỚC 1: NHẬP EMAIL */}
            {/* ========================================= */}

            {quenMatKhau && buocQuenMatKhau === 1 && (
              <form onSubmit={handleGuiOTP} className="space-y-5">
                <div>
                  <label
                    htmlFor="email_quen_mat_khau"
                    className="mb-2.5 block text-sm font-semibold text-[#51382b]"
                  >
                    Email nhân viên
                  </label>

                  <div className="group flex items-center rounded-xl border border-[#e5dacc] bg-[#fffdf9] transition-all focus-within:border-[#a67c52] focus-within:ring-4 focus-within:ring-[#c8a97e]/15">
                    <span className="pl-4 text-[#aa9987] group-focus-within:text-[#8c6443]">
                      <FiMail size={19} />
                    </span>

                    <input
                      id="email_quen_mat_khau"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(event) =>
                        setEmail(event.target.value)
                      }
                      placeholder="Nhập email đã đăng ký"
                      className="w-full min-w-0 bg-transparent px-3.5 py-4 text-sm text-[#51382b] outline-none placeholder:text-[#b9b0a6]"
                      disabled={dangXuLy}
                      required
                    />
                  </div>
                </div>

                {loiQuenMatKhau && (
                  <div
                    role="alert"
                    className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                  >
                    <FiAlertCircle className="mt-0.5 shrink-0" />
                    <p>{loiQuenMatKhau}</p>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={dangXuLy}
                  className="flex w-full items-center justify-center gap-3 rounded-xl bg-[#5c4033] px-5 py-4 text-sm font-bold text-white transition hover:bg-[#74513d] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {dangXuLy ? (
                    <>
                      <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                      Đang gửi mã...
                    </>
                  ) : (
                    <>
                      Gửi mã xác nhận
                      <FiArrowRight />
                    </>
                  )}
                </button>
              </form>
            )}

            {/* ========================================= */}
            {/* BƯỚC 2: NHẬP OTP VÀ MẬT KHẨU MỚI */}
            {/* ========================================= */}

            {quenMatKhau && buocQuenMatKhau === 2 && (
              <form
                onSubmit={handleDatLaiMatKhau}
                className="space-y-5"
              >
                <div className="rounded-xl border border-[#eadbc8] bg-[#fffaf3] px-4 py-3">
                  <p className="text-xs text-[#95816e]">
                    Mã xác nhận được gửi đến
                  </p>
                  <p className="mt-1 break-all text-sm font-semibold text-[#5c4033]">
                    {email}
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="otp"
                    className="mb-2.5 block text-sm font-semibold text-[#51382b]"
                  >
                    Mã OTP
                  </label>

                  <div className="flex items-center rounded-xl border border-[#e5dacc] bg-[#fffdf9] focus-within:border-[#a67c52] focus-within:ring-4 focus-within:ring-[#c8a97e]/15">
                    <span className="pl-4 text-[#aa9987]">
                      <FiKey size={19} />
                    </span>

                    <input
                      id="otp"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      value={otp}
                      onChange={(event) =>
                        setOtp(
                          event.target.value
                            .replace(/\D/g, "")
                            .slice(0, 6)
                        )
                      }
                      placeholder="Nhập OTP gồm 6 chữ số"
                      className="w-full bg-transparent px-3.5 py-4 text-sm tracking-[0.25em] text-[#51382b] outline-none placeholder:tracking-normal placeholder:text-[#b9b0a6]"
                      disabled={dangXuLy}
                      required
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="mat_khau_moi"
                    className="mb-2.5 block text-sm font-semibold text-[#51382b]"
                  >
                    Mật khẩu mới
                  </label>

                  <div className="flex items-center rounded-xl border border-[#e5dacc] bg-[#fffdf9] focus-within:border-[#a67c52] focus-within:ring-4 focus-within:ring-[#c8a97e]/15">
                    <span className="pl-4 text-[#aa9987]">
                      <FiLock size={19} />
                    </span>

                    <input
                      id="mat_khau_moi"
                      type={hienMatKhauMoi ? "text" : "password"}
                      autoComplete="new-password"
                      value={matKhauMoi}
                      onChange={(event) =>
                        setMatKhauMoi(event.target.value)
                      }
                      placeholder="Nhập mật khẩu mới"
                      className="w-full min-w-0 bg-transparent px-3.5 py-4 text-sm text-[#51382b] outline-none placeholder:text-[#b9b0a6]"
                      disabled={dangXuLy}
                      required
                    />

                    <button
                      type="button"
                      onClick={() =>
                        setHienMatKhauMoi((prev) => !prev)
                      }
                      className="mr-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[#a18c77] hover:bg-[#f4ede3]"
                      aria-label="Hiện hoặc ẩn mật khẩu mới"
                    >
                      {hienMatKhauMoi ? (
                        <FiEyeOff size={18} />
                      ) : (
                        <FiEye size={18} />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="xac_nhan_mat_khau"
                    className="mb-2.5 block text-sm font-semibold text-[#51382b]"
                  >
                    Xác nhận mật khẩu mới
                  </label>

                  <div className="flex items-center rounded-xl border border-[#e5dacc] bg-[#fffdf9] focus-within:border-[#a67c52] focus-within:ring-4 focus-within:ring-[#c8a97e]/15">
                    <span className="pl-4 text-[#aa9987]">
                      <FiLock size={19} />
                    </span>

                    <input
                      id="xac_nhan_mat_khau"
                      type={
                        hienXacNhanMatKhau ? "text" : "password"
                      }
                      autoComplete="new-password"
                      value={xacNhanMatKhau}
                      onChange={(event) =>
                        setXacNhanMatKhau(event.target.value)
                      }
                      placeholder="Nhập lại mật khẩu mới"
                      className="w-full min-w-0 bg-transparent px-3.5 py-4 text-sm text-[#51382b] outline-none placeholder:text-[#b9b0a6]"
                      disabled={dangXuLy}
                      required
                    />

                    <button
                      type="button"
                      onClick={() =>
                        setHienXacNhanMatKhau((prev) => !prev)
                      }
                      className="mr-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[#a18c77] hover:bg-[#f4ede3]"
                      aria-label="Hiện hoặc ẩn mật khẩu xác nhận"
                    >
                      {hienXacNhanMatKhau ? (
                        <FiEyeOff size={18} />
                      ) : (
                        <FiEye size={18} />
                      )}
                    </button>
                  </div>

                  <p className="mt-2 text-xs text-[#a3978a]">
                    Mật khẩu phải có ít nhất 8 ký tự.
                  </p>
                </div>

                {loiQuenMatKhau && (
                  <div
                    role="alert"
                    className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                  >
                    <FiAlertCircle className="mt-0.5 shrink-0" />
                    <p>{loiQuenMatKhau}</p>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={dangXuLy}
                  className="flex w-full items-center justify-center gap-3 rounded-xl bg-[#5c4033] px-5 py-4 text-sm font-bold text-white transition hover:bg-[#74513d] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {dangXuLy ? (
                    <>
                      <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                      Đang cập nhật...
                    </>
                  ) : (
                    <>
                      Đặt lại mật khẩu
                      <FiArrowRight />
                    </>
                  )}
                </button>
              </form>
            )}

            {/* ========================================= */}
            {/* BƯỚC 3: THÀNH CÔNG */}
            {/* ========================================= */}

            {quenMatKhau && buocQuenMatKhau === 3 && (
              <div className="space-y-5">
                <div className="flex flex-col items-center rounded-xl border border-[#d8e9d7] bg-[#f3faf2] px-5 py-7 text-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#e1f1df] text-[#43834a]">
                    <FiCheckCircle size={30} />
                  </div>

                  <h3 className="mt-4 text-lg font-bold text-[#416c43]">
                    Đặt lại mật khẩu thành công
                  </h3>

                  <p className="mt-2 text-sm leading-6 text-[#718572]">
                    Bạn có thể sử dụng mật khẩu mới để đăng nhập
                    vào hệ thống nhân viên.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleQuayLaiDangNhap}
                  className="flex w-full items-center justify-center gap-3 rounded-xl bg-[#5c4033] px-5 py-4 text-sm font-bold text-white transition hover:bg-[#74513d]"
                >
                  Quay lại đăng nhập
                  <FiArrowRight />
                </button>
              </div>
            )}

            {/* THÔNG BÁO THÀNH CÔNG */}
            {thongBao && buocQuenMatKhau !== 3 && (
              <div
                role="status"
                className="mt-4 flex items-start gap-3 rounded-xl border border-[#d8e9d7] bg-[#f3faf2] px-4 py-3 text-sm text-[#416c43]"
              >
                <FiCheckCircle className="mt-0.5 shrink-0" />
                <p className="leading-6">{thongBao}</p>
              </div>
            )}

            {/* QUAY LẠI */}
            <div className="mt-8 border-t border-[#eee6dc] pt-6">
              {quenMatKhau ? (
                <button
                  type="button"
                  onClick={handleQuayLaiDangNhap}
                  disabled={dangXuLy}
                  className="group inline-flex items-center gap-2 text-sm font-medium text-[#93816e] transition hover:text-[#5c4033] disabled:opacity-50"
                >
                  <FiArrowLeft className="transition-transform group-hover:-translate-x-1" />
                  Quay lại đăng nhập
                </button>
              ) : (
                <Link
                  to="/admin"
                  className="group inline-flex items-center gap-2 text-sm font-medium text-[#93816e] transition hover:text-[#5c4033]"
                >
                  <FiArrowLeft className="transition-transform group-hover:-translate-x-1" />
                  Quay lại trang quản trị
                </Link>
              )}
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
