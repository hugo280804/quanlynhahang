import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FiCoffee, FiEye, FiEyeOff } from "react-icons/fi";

import {
  dangKyKhachHang,
  luuPhienKhachHang,
  layThongBaoLoi,
} from "../../services/khachHangApi";

const matKhauHopLe = (s) =>
  s.length >= 8 &&
  s.length <= 72 &&
  /[a-z]/.test(s) &&
  /[A-Z]/.test(s) &&
  /\d/.test(s) &&
  /[^A-Za-z0-9]/.test(s);

export default function DangKy() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    ho_ten: "",
    so_dien_thoai: "",
    email: "",
    mat_khau: "",
    xac_nhan_mat_khau: "",
  });

  const [hienMatKhau, setHienMatKhau] = useState(false);
  const [dangGui, setDangGui] = useState(false);
  const [loi, setLoi] = useState("");

  const thayDoi = (e) => {
    setForm((old) => ({
      ...old,
      [e.target.name]: e.target.value,
    }));
  };

  const submit = async (e) => {
    e.preventDefault();
    setLoi("");

    if (!matKhauHopLe(form.mat_khau)) {
      setLoi(
        "Mật khẩu cần ít nhất 8 ký tự, gồm chữ hoa, chữ thường, số và ký tự đặc biệt."
      );
      return;
    }

    if (form.mat_khau !== form.xac_nhan_mat_khau) {
      setLoi("Xác nhận mật khẩu chưa khớp.");
      return;
    }

    setDangGui(true);

    try {
      const data = await dangKyKhachHang(form);
      luuPhienKhachHang(data);
      navigate("/tai-khoan", { replace: true });
    } catch (error) {
      setLoi(layThongBaoLoi(error));
    } finally {
      setDangGui(false);
    }
  };

  const inputClass =
    "w-full rounded-xl border border-stone-200 bg-[#fffdf9] px-4 py-3.5 outline-none focus:border-[#a67c52] focus:ring-4 focus:ring-[#c8a97e]/20";

  return (
    <main className="min-h-[80vh] bg-[#f5f1ea] px-4 py-12 text-[#3f3028]">
      <section className="mx-auto max-w-2xl rounded-3xl bg-white p-6 shadow-xl sm:p-10">
        <Link
          to="/"
          className="inline-flex items-center gap-2 font-bold text-[#5c4033]"
        >
          <FiCoffee /> CƠM VIỆT
        </Link>

        <p className="mt-7 text-sm font-semibold uppercase tracking-widest text-[#a67c52]">
          Thành viên Cơm Việt
        </p>

        <h1 className="mt-2 text-3xl font-bold">Tạo tài khoản</h1>

        <p className="mt-2 text-sm text-stone-500">
          Điền thông tin để thuận tiện quản lý tài khoản và đặt bàn.
        </p>

        {loi && (
          <div
            role="alert"
            className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          >
            {loi}
          </div>
        )}

        <form onSubmit={submit} className="mt-7 grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="ho_ten" className="mb-2 block text-sm font-semibold">
              Họ và tên
            </label>
            <input
              id="ho_ten"
              name="ho_ten"
              autoComplete="name"
              value={form.ho_ten}
              onChange={thayDoi}
              required
              minLength={2}
              maxLength={100}
              placeholder="Nguyễn Văn An"
              className={inputClass}
            />
          </div>

          <div>
            <label
              htmlFor="so_dien_thoai"
              className="mb-2 block text-sm font-semibold"
            >
              Số điện thoại
            </label>
            <input
              id="so_dien_thoai"
              name="so_dien_thoai"
              type="tel"
              autoComplete="tel"
              value={form.so_dien_thoai}
              onChange={thayDoi}
              required
              placeholder="0901234567"
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="email" className="mb-2 block text-sm font-semibold">
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={thayDoi}
              required
              maxLength={150}
              placeholder="ban@email.com"
              className={inputClass}
            />
          </div>

          <div>
            <label
              htmlFor="mat_khau"
              className="mb-2 block text-sm font-semibold"
            >
              Mật khẩu
            </label>

            <div className="relative">
              <input
                id="mat_khau"
                name="mat_khau"
                type={hienMatKhau ? "text" : "password"}
                autoComplete="new-password"
                value={form.mat_khau}
                onChange={thayDoi}
                required
                placeholder="Tạo mật khẩu mạnh"
                className={`${inputClass} pr-12`}
              />

              <button
                type="button"
                onClick={() => setHienMatKhau((v) => !v)}
                aria-label={hienMatKhau ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-2 text-stone-500"
              >
                {hienMatKhau ? <FiEyeOff /> : <FiEye />}
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="xac_nhan_mat_khau"
              className="mb-2 block text-sm font-semibold"
            >
              Xác nhận mật khẩu
            </label>
            <input
              id="xac_nhan_mat_khau"
              name="xac_nhan_mat_khau"
              type={hienMatKhau ? "text" : "password"}
              autoComplete="new-password"
              value={form.xac_nhan_mat_khau}
              onChange={thayDoi}
              required
              placeholder="Nhập lại mật khẩu"
              className={inputClass}
            />
          </div>

          <div className="rounded-xl bg-[#f5f1ea] p-4 text-xs leading-6 text-stone-600 sm:col-span-2">
            Mật khẩu cần ít nhất 8 ký tự, gồm chữ hoa, chữ thường,
            số và ký tự đặc biệt.
          </div>

          <button
            type="submit"
            disabled={dangGui}
            className="w-full rounded-xl bg-[#5c4033] px-5 py-3.5 font-semibold text-white hover:bg-[#493126] disabled:opacity-60 sm:col-span-2"
          >
            {dangGui ? "Đang tạo tài khoản..." : "Tạo tài khoản"}
          </button>
        </form>

        <p className="mt-7 text-center text-sm text-stone-600">
          Đã có tài khoản?{" "}
          <Link
            to="/dang-nhap"
            className="font-bold text-[#8a603f] hover:underline"
          >
            Đăng nhập
          </Link>
        </p>
      </section>
    </main>
  );
}