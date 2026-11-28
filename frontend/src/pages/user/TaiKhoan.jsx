import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FiUser, FiLogOut, FiSave, FiLock, FiCoffee } from "react-icons/fi";

import {
  layHoSoKhachHang,
  capNhatHoSoKhachHang,
  doiMatKhauKhachHang,
  dangXuatKhachHang,
  layThongBaoLoi,
} from "../../services/khachHangApi";

export default function TaiKhoan() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    ho_ten: "",
    so_dien_thoai: "",
    email: "",
  });

  const [mk, setMk] = useState({
    mat_khau_cu: "",
    mat_khau_moi: "",
    xac_nhan: "",
  });

  const [loi, setLoi] = useState("");
  const [thongBao, setThongBao] = useState("");
  const [dangTai, setDangTai] = useState(true);
  const [dangLuu, setDangLuu] = useState(false);

  useEffect(() => {
    let active = true;

    layHoSoKhachHang()
      .then((data) => {
        if (!active) return;

        const kh = data.khach_hang;

        setForm({
          ho_ten: kh.ho_ten || "",
          so_dien_thoai: kh.so_dien_thoai || "",
          email: kh.email || "",
        });
      })
      .catch(() => {
        dangXuatKhachHang();
        navigate("/dang-nhap", { replace: true });
      })
      .finally(() => {
        if (active) setDangTai(false);
      });

    return () => {
      active = false;
    };
  }, [navigate]);

  const thayForm = (e) => {
    setForm((old) => ({ ...old, [e.target.name]: e.target.value }));
  };

  const thayMk = (e) => {
    setMk((old) => ({ ...old, [e.target.name]: e.target.value }));
  };

  const luuHoSo = async (e) => {
    e.preventDefault();
    setLoi("");
    setThongBao("");
    setDangLuu(true);

    try {
      const result = await capNhatHoSoKhachHang(form);
      const kh = result.khach_hang;

      setForm({
        ho_ten: kh.ho_ten,
        so_dien_thoai: kh.so_dien_thoai,
        email: kh.email,
      });

      sessionStorage.setItem("khach_hang", JSON.stringify(kh));
      setThongBao(result.message);
    } catch (error) {
      setLoi(layThongBaoLoi(error));
    } finally {
      setDangLuu(false);
    }
  };

  const doiMk = async (e) => {
    e.preventDefault();
    setLoi("");
    setThongBao("");

    if (mk.mat_khau_moi !== mk.xac_nhan) {
      setLoi("Xác nhận mật khẩu mới chưa khớp.");
      return;
    }

    setDangLuu(true);

    try {
      const result = await doiMatKhauKhachHang({
        mat_khau_cu: mk.mat_khau_cu,
        mat_khau_moi: mk.mat_khau_moi,
      });

      setThongBao(result.message);
      setMk({
        mat_khau_cu: "",
        mat_khau_moi: "",
        xac_nhan: "",
      });
    } catch (error) {
      setLoi(layThongBaoLoi(error));
    } finally {
      setDangLuu(false);
    }
  };

  const dangXuat = () => {
    dangXuatKhachHang();
    navigate("/dang-nhap", { replace: true });
  };

  const inputClass =
    "w-full rounded-xl border border-stone-200 bg-[#fffdf9] px-4 py-3 outline-none focus:border-[#a67c52] focus:ring-4 focus:ring-[#c8a97e]/20";

  if (dangTai) {
    return (
      <div className="grid min-h-64 place-items-center bg-[#f5f1ea] text-[#5c4033]">
        Đang tải tài khoản...
      </div>
    );
  }

  return (
    <main className="min-h-[80vh] bg-[#f5f1ea] px-4 py-10 text-[#3f3028]">
      <div className="mx-auto max-w-5xl">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <Link
              to="/"
              className="inline-flex items-center gap-2 text-sm font-bold text-[#8a603f]"
            >
              <FiCoffee /> CƠM VIỆT
            </Link>
            <h1 className="mt-3 text-3xl font-bold">Tài khoản của tôi</h1>
            <p className="mt-2 text-sm text-stone-500">
              Quản lý thông tin cá nhân và mật khẩu.
            </p>
          </div>

          <button
            onClick={dangXuat}
            className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm font-semibold hover:bg-stone-50"
          >
            <FiLogOut /> Đăng xuất
          </button>
        </div>

        {loi && (
          <div role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {loi}
          </div>
        )}

        {thongBao && (
          <div role="status" className="mt-6 rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-800">
            {thongBao}
          </div>
        )}

        <div className="mt-7 grid gap-6 lg:grid-cols-2">
          <section className="rounded-2xl bg-white p-6 shadow-sm sm:p-8">
            <div className="mb-6 flex items-center gap-3">
              <span className="rounded-xl bg-[#f5f1ea] p-3 text-[#5c4033]">
                <FiUser size={21} />
              </span>
              <div>
                <h2 className="text-xl font-bold">Thông tin cá nhân</h2>
                <p className="text-sm text-stone-500">Cập nhật thông tin liên hệ</p>
              </div>
            </div>

            <form onSubmit={luuHoSo} className="space-y-4">
              <div>
                <label htmlFor="ho_ten" className="mb-2 block text-sm font-semibold">Họ và tên</label>
                <input id="ho_ten" name="ho_ten" value={form.ho_ten} onChange={thayForm} required minLength={2} className={inputClass} />
              </div>

              <div>
                <label htmlFor="so_dien_thoai" className="mb-2 block text-sm font-semibold">Số điện thoại</label>
                <input id="so_dien_thoai" name="so_dien_thoai" value={form.so_dien_thoai} onChange={thayForm} required className={inputClass} />
              </div>

              <div>
                <label htmlFor="email" className="mb-2 block text-sm font-semibold">Email</label>
                <input id="email" name="email" type="email" value={form.email} onChange={thayForm} required className={inputClass} />
              </div>

              <button disabled={dangLuu} className="inline-flex items-center gap-2 rounded-xl bg-[#5c4033] px-5 py-3 font-semibold text-white hover:bg-[#493126] disabled:opacity-60">
                <FiSave /> Lưu thay đổi
              </button>
            </form>
          </section>

          <section className="rounded-2xl bg-white p-6 shadow-sm sm:p-8">
            <div className="mb-6 flex items-center gap-3">
              <span className="rounded-xl bg-[#f5f1ea] p-3 text-[#5c4033]">
                <FiLock size={21} />
              </span>
              <div>
                <h2 className="text-xl font-bold">Đổi mật khẩu</h2>
                <p className="text-sm text-stone-500">Bảo vệ tài khoản của bạn</p>
              </div>
            </div>

            <form onSubmit={doiMk} className="space-y-4">
              <div>
                <label htmlFor="mat_khau_cu" className="mb-2 block text-sm font-semibold">Mật khẩu hiện tại</label>
                <input id="mat_khau_cu" name="mat_khau_cu" type="password" autoComplete="current-password" value={mk.mat_khau_cu} onChange={thayMk} required className={inputClass} />
              </div>

              <div>
                <label htmlFor="mat_khau_moi" className="mb-2 block text-sm font-semibold">Mật khẩu mới</label>
                <input id="mat_khau_moi" name="mat_khau_moi" type="password" autoComplete="new-password" value={mk.mat_khau_moi} onChange={thayMk} required className={inputClass} />
              </div>

              <div>
                <label htmlFor="xac_nhan" className="mb-2 block text-sm font-semibold">Xác nhận mật khẩu mới</label>
                <input id="xac_nhan" name="xac_nhan" type="password" autoComplete="new-password" value={mk.xac_nhan} onChange={thayMk} required className={inputClass} />
              </div>

              <p className="text-xs leading-5 text-stone-500">
                Mật khẩu cần tối thiểu 8 ký tự, gồm chữ hoa, chữ thường, số và ký tự đặc biệt.
              </p>

              <button disabled={dangLuu} className="inline-flex items-center gap-2 rounded-xl border border-[#5c4033] px-5 py-3 font-semibold text-[#5c4033] hover:bg-[#f5f1ea] disabled:opacity-60">
                <FiLock /> Cập nhật mật khẩu
              </button>
            </form>
          </section>
        </div>
      </div>
    </main>
  );
}