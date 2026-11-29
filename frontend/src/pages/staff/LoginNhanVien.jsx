import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import axios from "axios";

const RAW_API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/+$/, "");

const API_URL = RAW_API_URL.endsWith("/auth")
  ? RAW_API_URL
  : `${RAW_API_URL}/auth`;


const getRedirectPath = (vaiTro) => {
  switch (vaiTro) {
    case "ADMIN":
      return "/admin";

    case "PHUC_VU":
      return "/staff/goimon";

    case "BEP":
      return "/kitchen";

    default:
      return null;
  }
};


export default function LoginNhanVien() {
  const navigate = useNavigate();

  const [tenDangNhap, setTenDangNhap] = useState("");
  const [matKhau, setMatKhau] = useState("");
  const [hienMatKhau, setHienMatKhau] = useState(false);
  const [dangNhap, setDangNhap] = useState(false);
  const [loi, setLoi] = useState("");

  // Nếu đã đăng nhập, chuyển đến đúng trang theo vai trò.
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
      setLoi("Vui lòng nhập đầy đủ thông tin.");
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
        setLoi("Dữ liệu đăng nhập không hợp lệ.");
        return;
      }

      const redirectPath = getRedirectPath(nhan_vien.vai_tro);

      if (!redirectPath) {
        setLoi(
          "Tài khoản chưa được phân quyền hoặc không có quyền truy cập."
        );
        return;
      }

      // Lưu thông tin phiên đăng nhập.
      sessionStorage.setItem("token", token);
      sessionStorage.setItem(
        "nhan_vien_id",
        String(nhan_vien.id)
      );
      sessionStorage.setItem(
        "nhan_vien",
        JSON.stringify(nhan_vien)
      );

      // Chuyển trang theo vai trò.
      navigate(redirectPath, { replace: true });
    } catch (error) {
      setLoi(
        error.response?.data?.message ||
          error.message ||
          "Không thể kết nối máy chủ."
      );
    } finally {
      setDangNhap(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f5f1ea] p-4">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl border border-[#e7ded1] bg-white shadow-2xl shadow-[#5c4033]/10 md:grid-cols-2">
        {/* Cột giới thiệu */}
        <div className="hidden flex-col justify-between bg-gradient-to-br from-[#5c4033] via-[#684a38] to-[#3e2b23] p-10 text-white md:flex lg:p-12">
          <div>
            <div className="mb-8 flex h-16 w-16 items-center justify-center rounded-2xl border border-white/15 bg-[#c8a97e] text-3xl shadow-lg">
              🍚
            </div>

            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.3em] text-[#e6c99e]">
              Cơm Việt
            </p>

            <h1 className="max-w-sm text-4xl font-bold leading-tight lg:text-5xl">
              Chào mừng bạn trở lại
            </h1>

            <p className="mt-6 max-w-sm text-sm leading-7 text-[#eadfd1]">
              Đăng nhập để sử dụng hệ thống quản lý và phục vụ
              nhà hàng. Cùng tạo nên những trải nghiệm ẩm thực
              tuyệt vời mỗi ngày.
            </p>

            <div className="mt-10 space-y-4">
              {[
                "Quản lý công việc thuận tiện",
                "Theo dõi hoạt động nhanh chóng",
                "Phối hợp phục vụ hiệu quả",
              ].map((item) => (
                <div key={item} className="flex items-center gap-3">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#c8a97e]/20 text-xs text-[#e6c99e]">
                    ✓
                  </span>
                  <span className="text-sm text-[#eadfd1]">
                    {item}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-white/15 pt-5">
            <p className="text-sm text-[#d8c6b5]">
              Hệ thống quản lý nhà hàng Cơm Việt
            </p>
            <p className="mt-1 text-xs text-[#bca795]">
              Chuyên nghiệp · Tiện lợi · Hiệu quả
            </p>
          </div>
        </div>

        {/* Cột đăng nhập */}
        <div className="p-6 sm:p-10 md:p-12 lg:p-14">
          <div className="mb-8">
            <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-[#f5f1ea] text-2xl md:hidden">
              🍚
            </div>

            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#a67c52]">
              Khu vực nhân viên
            </p>

            <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#5c4033]">
              Đăng nhập
            </h2>

            <p className="mt-3 text-sm leading-6 text-gray-500">
              Nhập tài khoản được cấp để tiếp tục công việc của bạn.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label
                htmlFor="ten_dang_nhap"
                className="mb-2 block text-sm font-semibold text-[#5c4033]"
              >
                Tên đăng nhập
              </label>

              <input
                id="ten_dang_nhap"
                type="text"
                autoComplete="username"
                value={tenDangNhap}
                onChange={(event) =>
                  setTenDangNhap(event.target.value)
                }
                placeholder="Nhập tên đăng nhập"
                className="w-full rounded-xl border border-[#e0d6c8] bg-[#fffdf9] px-4 py-3.5 text-sm text-[#5c4033] outline-none transition placeholder:text-gray-400 hover:border-[#c8a97e] focus:border-[#a67c52] focus:ring-4 focus:ring-[#c8a97e]/15"
                disabled={dangNhap}
                required
              />
            </div>

            <div>
              <label
                htmlFor="mat_khau"
                className="mb-2 block text-sm font-semibold text-[#5c4033]"
              >
                Mật khẩu
              </label>

              <div className="flex overflow-hidden rounded-xl border border-[#e0d6c8] bg-[#fffdf9] transition focus-within:border-[#a67c52] focus-within:ring-4 focus-within:ring-[#c8a97e]/15">
                <input
                  id="mat_khau"
                  type={hienMatKhau ? "text" : "password"}
                  autoComplete="current-password"
                  value={matKhau}
                  onChange={(event) =>
                    setMatKhau(event.target.value)
                  }
                  placeholder="Nhập mật khẩu"
                  className="min-w-0 flex-1 bg-transparent px-4 py-3.5 text-sm text-[#5c4033] outline-none placeholder:text-gray-400"
                  disabled={dangNhap}
                  required
                />

                <button
                  type="button"
                  onClick={() => setHienMatKhau((prev) => !prev)}
                  className="px-4 text-xs font-semibold text-[#8b735d] transition hover:text-[#5c4033]"
                  aria-label={
                    hienMatKhau ? "Ẩn mật khẩu" : "Hiện mật khẩu"
                  }
                >
                  {hienMatKhau ? "ẨN" : "HIỆN"}
                </button>
              </div>
            </div>

            {loi && (
              <div
                role="alert"
                className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm leading-6 text-red-700"
              >
                <span className="font-bold">!</span>
                <p>{loi}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={dangNhap}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#5c4033] px-4 py-3.5 text-sm font-bold text-white shadow-lg shadow-[#5c4033]/15 transition hover:-translate-y-0.5 hover:bg-[#745440] hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
            >
              {dangNhap ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                  Đang đăng nhập...
                </>
              ) : (
                <>
                  Đăng nhập
                  <span aria-hidden="true">→</span>
                </>
              )}
            </button>
          </form>

          <div className="mt-8 border-t border-[#eee5da] pt-6 text-center">
            <Link
              to="/admin"
              className="inline-flex items-center gap-2 text-sm font-medium text-[#8b735d] transition hover:text-[#5c4033]"
            >
              <span aria-hidden="true">←</span>
              Quay lại trang quản trị
            </Link>
          </div>

          <p className="mt-8 text-center text-xs text-gray-400">
            © {new Date().getFullYear()} Cơm Việt. All rights reserved.
          </p>
        </div>
      </div>
    </div>
  );
}
