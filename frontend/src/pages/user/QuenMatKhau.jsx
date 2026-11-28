import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FiArrowLeft, FiKey, FiCheckCircle } from "react-icons/fi";

import {
  yeuCauDatLaiMatKhau,
  xacMinhMaDatLai,
  datLaiMatKhauKhachHang,
  layThongBaoLoi,
} from "../../services/khachHangApi";

const matKhauHopLe = (s) =>
  s.length >= 8 &&
  s.length <= 72 &&
  /[a-z]/.test(s) &&
  /[A-Z]/.test(s) &&
  /\d/.test(s) &&
  /[^A-Za-z0-9]/.test(s);

export default function QuenMatKhau() {
  const navigate = useNavigate();

  const [buoc, setBuoc] = useState(1);
  const [email, setEmail] = useState("");
  const [ma, setMa] = useState("");
  const [tokenDatLai, setTokenDatLai] = useState("");
  const [matKhau, setMatKhau] = useState("");
  const [xacNhan, setXacNhan] = useState("");
  const [loi, setLoi] = useState("");
  const [thongBao, setThongBao] = useState("");
  const [dangGui, setDangGui] = useState(false);

  const thucHien = async (callback) => {
    setLoi("");
    setThongBao("");
    setDangGui(true);

    try {
      await callback();
    } catch (error) {
      setLoi(layThongBaoLoi(error));
    } finally {
      setDangGui(false);
    }
  };

  const guiMa = (e) => {
    e.preventDefault();

    thucHien(async () => {
      const result = await yeuCauDatLaiMatKhau(email);
      setThongBao(result.message);
      setBuoc(2);
    });
  };

  const xacMinhMa = (e) => {
    e.preventDefault();

    thucHien(async () => {
      const result = await xacMinhMaDatLai(email, ma);

      setTokenDatLai(result.token_dat_lai);
      setThongBao("Xác minh thành công. Hãy tạo mật khẩu mới.");
      setBuoc(3);
    });
  };

  const datLai = (e) => {
    e.preventDefault();

    if (!matKhauHopLe(matKhau)) {
      setLoi(
        "Mật khẩu cần ít nhất 8 ký tự, gồm chữ hoa, chữ thường, số và ký tự đặc biệt."
      );
      return;
    }

    if (matKhau !== xacNhan) {
      setLoi("Xác nhận mật khẩu chưa khớp.");
      return;
    }

    thucHien(async () => {
      const result = await datLaiMatKhauKhachHang({
        email,
        token_dat_lai: tokenDatLai,
        mat_khau_moi: matKhau,
      });

      setThongBao(result.message);

      // Không chuyển trang trước khi API trả về thành công.
      navigate("/dang-nhap", {
        replace: true,
        state: { thongBao: result.message },
      });
    });
  };

  const inputClass =
    "w-full rounded-xl border border-stone-200 bg-[#fffdf9] px-4 py-3.5 outline-none focus:border-[#a67c52] focus:ring-4 focus:ring-[#c8a97e]/20";

  return (
    <main className="min-h-[80vh] bg-[#f5f1ea] px-4 py-12 text-[#3f3028]">
      <section className="mx-auto max-w-lg rounded-3xl bg-white p-6 shadow-xl sm:p-10">
        <Link
          to="/dang-nhap"
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#8a603f] hover:underline"
        >
          <FiArrowLeft /> Quay lại đăng nhập
        </Link>

        <div className="mt-7 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#f5f1ea] text-[#5c4033]">
          <FiKey size={26} />
        </div>

        <p className="mt-6 text-sm font-semibold uppercase tracking-widest text-[#a67c52]">
          Bảo mật tài khoản
        </p>

        <h1 className="mt-2 text-3xl font-bold">Quên mật khẩu?</h1>

        <p className="mt-2 text-sm leading-6 text-stone-500">
          Xác minh bằng email đã đăng ký để tạo mật khẩu mới.
        </p>

        <div className="mt-6 flex gap-2">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className={`h-1.5 flex-1 rounded-full ${
                buoc >= n ? "bg-[#8a603f]" : "bg-stone-200"
              }`}
            />
          ))}
        </div>

        {loi && (
          <div
            role="alert"
            className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          >
            {loi}
          </div>
        )}

        {thongBao && (
          <div
            role="status"
            className="mt-5 flex gap-2 rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-800"
          >
            <FiCheckCircle className="mt-0.5 shrink-0" />
            {thongBao}
          </div>
        )}

        {buoc === 1 && (
          <form onSubmit={guiMa} className="mt-6 space-y-4">
            <label htmlFor="email" className="block text-sm font-semibold">
              Email đã đăng ký
            </label>

            <input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="ban@email.com"
              className={inputClass}
            />

            <button
              disabled={dangGui}
              className="w-full rounded-xl bg-[#5c4033] px-5 py-3.5 font-semibold text-white hover:bg-[#493126] disabled:opacity-60"
            >
              {dangGui ? "Đang gửi..." : "Gửi mã xác minh"}
            </button>
          </form>
        )}

        {buoc === 2 && (
          <form onSubmit={xacMinhMa} className="mt-6 space-y-4">
            <label htmlFor="ma" className="block text-sm font-semibold">
              Mã xác minh 6 chữ số
            </label>

            <input
              id="ma"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              pattern="[0-9]{6}"
              value={ma}
              onChange={(e) =>
                setMa(e.target.value.replace(/\D/g, "").slice(0, 6))
              }
              required
              placeholder="000000"
              className={`${inputClass} text-center text-xl tracking-[0.5em]`}
            />

            <p className="text-xs text-stone-500">
              Mã có hiệu lực 10 phút. Kiểm tra thư mục Spam nếu chưa nhận được.
            </p>

            <button
              disabled={dangGui}
              className="w-full rounded-xl bg-[#5c4033] px-5 py-3.5 font-semibold text-white hover:bg-[#493126] disabled:opacity-60"
            >
              {dangGui ? "Đang xác minh..." : "Xác minh mã"}
            </button>

            <button
              type="button"
              onClick={() => {
                setBuoc(1);
                setMa("");
                setThongBao("");
                setLoi("");
              }}
              className="w-full py-2 text-sm font-semibold text-[#8a603f] hover:underline"
            >
              Yêu cầu mã mới
            </button>
          </form>
        )}

        {buoc === 3 && (
          <form onSubmit={datLai} className="mt-6 space-y-4">
            <div>
              <label htmlFor="mat_khau" className="mb-2 block text-sm font-semibold">
                Mật khẩu mới
              </label>
              <input
                id="mat_khau"
                type="password"
                autoComplete="new-password"
                value={matKhau}
                onChange={(e) => setMatKhau(e.target.value)}
                required
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="xac_nhan" className="mb-2 block text-sm font-semibold">
                Xác nhận mật khẩu
              </label>
              <input
                id="xac_nhan"
                type="password"
                autoComplete="new-password"
                value={xacNhan}
                onChange={(e) => setXacNhan(e.target.value)}
                required
                className={inputClass}
              />
            </div>

            <p className="text-xs leading-5 text-stone-500">
              Tối thiểu 8 ký tự, có chữ hoa, chữ thường, số và ký tự đặc biệt.
            </p>

            <button
              disabled={dangGui}
              className="w-full rounded-xl bg-[#5c4033] px-5 py-3.5 font-semibold text-white hover:bg-[#493126] disabled:opacity-60"
            >
              {dangGui ? "Đang cập nhật..." : "Đặt lại mật khẩu"}
            </button>
          </form>
        )}
      </section>
    </main>
  );
}