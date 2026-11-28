
import { useEffect, useState } from "react";
import {
  FiUser,
  FiX,
  FiSave,
  FiLock,
  FiEye,
  FiEyeOff,
  FiLoader,
  FiCheckCircle,
  FiAlertCircle,
  FiCamera,
} from "react-icons/fi";
import api from "../../services/api";

export default function HoSoBepModal({ onClose }) {
  const [hoSo, setHoSo] = useState({
    ho_ten: "",
    so_dien_thoai: "",
    email: "",
    dia_chi: "",
    gioi_tinh: "",
    ngay_sinh: "",
    anh_dai_dien: "",
  });

  const [matKhau, setMatKhau] = useState({
    mat_khau_cu: "",
    mat_khau_moi: "",
    xac_nhan_mat_khau: "",
  });

  const [tab, setTab] = useState("hoso");
  const [dangTai, setDangTai] = useState(true);
  const [dangLuu, setDangLuu] = useState(false);
  const [thongBao, setThongBao] = useState("");
  const [loi, setLoi] = useState("");
  const [hienMatKhau, setHienMatKhau] = useState(false);
  const [fileAnh, setFileAnh] = useState(null);

  useEffect(() => {
    let conHieuLuc = true;

    const taiHoSo = async () => {
      try {
        setDangTai(true);
        const response = await api.get("/staff/profile");
        const data = response.data?.data || response.data?.nhan_vien || response.data;

        if (!conHieuLuc) return;

        setHoSo((current) => ({
          ...current,
          ...data,
          ngay_sinh: data?.ngay_sinh
            ? String(data.ngay_sinh).slice(0, 10)
            : "",
        }));
      } catch (error) {
        if (conHieuLuc) {
          setLoi(
            error?.response?.data?.message ||
              "Không tải được hồ sơ. Vui lòng kiểm tra API hồ sơ nhân viên."
          );

          // Hiển thị thông tin đang lưu trong phiên đăng nhập nếu API chưa tải được.
          try {
            const nhanVien = JSON.parse(
              sessionStorage.getItem("nhan_vien") || "{}"
            );

            setHoSo((current) => ({
              ...current,
              ...nhanVien,
              anh_dai_dien:
                nhanVien.anh_dai_dien ||
                nhanVien.avatar ||
                nhanVien.hinh_anh ||
                "",
            }));
          } catch {
            // Không có dữ liệu phiên đăng nhập.
          }
        }
      } finally {
        if (conHieuLuc) setDangTai(false);
      }
    };

    taiHoSo();

    return () => {
      conHieuLuc = false;
    };
  }, []);

  const thayDoiHoSo = (event) => {
    const { name, value } = event.target;
    setHoSo((current) => ({ ...current, [name]: value }));
  };

  const luuHoSo = async (event) => {
    event.preventDefault();
    setLoi("");
    setThongBao("");
    setDangLuu(true);

    try {
      // Gửi các trường thông tin hồ sơ.
      await api.put("/staff/profile", {
        ho_ten: hoSo.ho_ten,
        so_dien_thoai: hoSo.so_dien_thoai,
        email: hoSo.email,
        dia_chi: hoSo.dia_chi,
        gioi_tinh: hoSo.gioi_tinh,
        ngay_sinh: hoSo.ngay_sinh || null,
      });

      const nhanVienCu = JSON.parse(
        sessionStorage.getItem("nhan_vien") || "{}"
      );

      sessionStorage.setItem(
        "nhan_vien",
        JSON.stringify({
          ...nhanVienCu,
          ...hoSo,
        })
      );

      setThongBao("Cập nhật hồ sơ thành công.");
    } catch (error) {
      setLoi(
        error?.response?.data?.message ||
          "Không thể cập nhật hồ sơ. Vui lòng kiểm tra API backend."
      );
    } finally {
      setDangLuu(false);
    }
  };

  const doiMatKhau = async (event) => {
    event.preventDefault();
    setLoi("");
    setThongBao("");

    if (matKhau.mat_khau_moi.length < 6) {
      setLoi("Mật khẩu mới cần có ít nhất 6 ký tự.");
      return;
    }

    if (matKhau.mat_khau_moi !== matKhau.xac_nhan_mat_khau) {
      setLoi("Mật khẩu xác nhận không khớp.");
      return;
    }

    setDangLuu(true);

    try {
      await api.put("/staff/change-password", {
        mat_khau_cu: matKhau.mat_khau_cu,
        mat_khau_moi: matKhau.mat_khau_moi,
      });

      setMatKhau({
        mat_khau_cu: "",
        mat_khau_moi: "",
        xac_nhan_mat_khau: "",
      });

      setThongBao("Đổi mật khẩu thành công.");
    } catch (error) {
      setLoi(
        error?.response?.data?.message ||
          "Không thể đổi mật khẩu. Vui lòng kiểm tra API backend."
      );
    } finally {
      setDangLuu(false);
    }
  };

  const chonAnh = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setLoi("Vui lòng chọn tệp hình ảnh.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setLoi("Ảnh đại diện không được vượt quá 5 MB.");
      return;
    }

    setFileAnh(file);
    setLoi("");
    setThongBao(
      "Đã chọn ảnh. Cần kết nối API tải ảnh lên để lưu ảnh đại diện."
    );
  };

  const anhHienThi = fileAnh
    ? URL.createObjectURL(fileAnh)
    : hoSo.anh_dai_dien || hoSo.avatar || hoSo.hinh_anh || "";

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-stone-950/55 p-3 backdrop-blur-sm sm:p-5"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="ho-so-title"
        className="relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-[#eadbc9] bg-[#fffaf3] shadow-2xl"
      >
        <header className="sticky top-0 z-10 flex items-center justify-between border-b border-[#eadbc9] bg-[#fffaf3]/95 px-5 py-4 backdrop-blur sm:px-7">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-[0.22em] text-amber-700">
              Cơm Việt
            </p>
            <h2
              id="ho-so-title"
              className="mt-1 text-xl font-black text-[#5c4033] sm:text-2xl"
            >
              Tài khoản của tôi
            </h2>
            <p className="mt-1 text-sm text-stone-500">
              Hồ sơ và mật khẩu nhân viên
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hồ sơ"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-stone-200 bg-white text-stone-600 transition hover:bg-stone-100"
          >
            <FiX size={20} />
          </button>
        </header>

        <div className="p-5 sm:p-7">
          <div className="flex flex-col items-center gap-4 rounded-2xl border border-[#eadbc9] bg-white p-5 sm:flex-row">
            <div className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full border-4 border-[#f1e4d3] bg-[#5c4033] text-white">
              {anhHienThi ? (
                <img
                  src={
                    anhHienThi.startsWith("http") ||
                    anhHienThi.startsWith("blob:")
                      ? anhHienThi
                      : `http://localhost:5000${
                          anhHienThi.startsWith("/")
                            ? anhHienThi
                            : `/uploads/nhan-vien/${anhHienThi}`
                        }`
                  }
                  alt="Ảnh đại diện nhân viên"
                  className="h-full w-full object-cover"
                  onError={(event) => {
                    event.currentTarget.style.display = "none";
                  }}
                />
              ) : (
                <FiUser size={35} />
              )}
            </div>

            <div className="min-w-0 flex-1 text-center sm:text-left">
              <h3 className="break-words text-lg font-extrabold text-stone-800">
                {hoSo.ho_ten || "Nhân viên bếp"}
              </h3>
              <p className="mt-1 text-sm text-stone-500">
                Hồ sơ nhân viên · Cơm Việt
              </p>

              <label className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#eadbc9] bg-[#fffaf3] px-3 py-2 text-xs font-bold text-[#5c4033] hover:bg-[#f5eee4]">
                <FiCamera />
                Chọn ảnh đại diện
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={chonAnh}
                />
              </label>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-2 rounded-xl bg-[#f1e8dc] p-1">
            <button
              type="button"
              onClick={() => {
                setTab("hoso");
                setLoi("");
                setThongBao("");
              }}
              className={`rounded-lg px-3 py-3 text-sm font-bold transition ${
                tab === "hoso"
                  ? "bg-white text-[#5c4033] shadow-sm"
                  : "text-stone-500 hover:text-[#5c4033]"
              }`}
            >
              <FiUser className="mr-2 inline" />
              Thông tin cá nhân
            </button>

            <button
              type="button"
              onClick={() => {
                setTab("matkhau");
                setLoi("");
                setThongBao("");
              }}
              className={`rounded-lg px-3 py-3 text-sm font-bold transition ${
                tab === "matkhau"
                  ? "bg-white text-[#5c4033] shadow-sm"
                  : "text-stone-500 hover:text-[#5c4033]"
              }`}
            >
              <FiLock className="mr-2 inline" />
              Mật khẩu
            </button>
          </div>

          {thongBao && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
              <FiCheckCircle className="mt-0.5 shrink-0" />
              <span>{thongBao}</span>
            </div>
          )}

          {loi && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
              <FiAlertCircle className="mt-0.5 shrink-0" />
              <span className="break-words">{loi}</span>
            </div>
          )}

          {dangTai ? (
            <div className="flex flex-col items-center py-12 text-stone-500">
              <FiLoader className="animate-spin text-2xl text-amber-700" />
              <p className="mt-3 text-sm">Đang tải hồ sơ...</p>
            </div>
          ) : tab === "hoso" ? (
            <form onSubmit={luuHoSo} className="mt-5 space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-bold text-stone-700">
                  Họ và tên
                </label>
                <input
                  name="ho_ten"
                  value={hoSo.ho_ten || ""}
                  onChange={thayDoiHoSo}
                  required
                  className="w-full rounded-xl border border-stone-200 bg-white px-4 py-3 text-sm outline-none focus:border-amber-500 focus:ring-4 focus:ring-amber-100"
                  placeholder="Nhập họ và tên"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-bold text-stone-700">
                    Số điện thoại
                  </label>
                  <input
                    name="so_dien_thoai"
                    value={hoSo.so_dien_thoai || ""}
                    onChange={thayDoiHoSo}
                    className="w-full rounded-xl border border-stone-200 bg-white px-4 py-3 text-sm outline-none focus:border-amber-500 focus:ring-4 focus:ring-amber-100"
                    placeholder="Số điện thoại"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-bold text-stone-700">
                    Email
                  </label>
                  <input
                    name="email"
                    type="email"
                    value={hoSo.email || ""}
                    onChange={thayDoiHoSo}
                    className="w-full rounded-xl border border-stone-200 bg-white px-4 py-3 text-sm outline-none focus:border-amber-500 focus:ring-4 focus:ring-amber-100"
                    placeholder="Email"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-bold text-stone-700">
                    Ngày sinh
                  </label>
                  <input
                    name="ngay_sinh"
                    type="date"
                    value={hoSo.ngay_sinh || ""}
                    onChange={thayDoiHoSo}
                    className="w-full rounded-xl border border-stone-200 bg-white px-4 py-3 text-sm outline-none focus:border-amber-500 focus:ring-4 focus:ring-amber-100"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-bold text-stone-700">
                    Giới tính
                  </label>
                  <select
                    name="gioi_tinh"
                    value={hoSo.gioi_tinh || ""}
                    onChange={thayDoiHoSo}
                    className="w-full rounded-xl border border-stone-200 bg-white px-4 py-3 text-sm outline-none focus:border-amber-500 focus:ring-4 focus:ring-amber-100"
                  >
                    <option value="">Chưa chọn</option>
                    <option value="Nam">Nam</option>
                    <option value="Nữ">Nữ</option>
                    <option value="Khác">Khác</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-bold text-stone-700">
                  Địa chỉ
                </label>
                <textarea
                  name="dia_chi"
                  rows={2}
                  value={hoSo.dia_chi || ""}
                  onChange={thayDoiHoSo}
                  className="w-full resize-y rounded-xl border border-stone-200 bg-white px-4 py-3 text-sm outline-none focus:border-amber-500 focus:ring-4 focus:ring-amber-100"
                  placeholder="Nhập địa chỉ"
                />
              </div>

              <div className="flex flex-col-reverse gap-2 border-t border-stone-100 pt-4 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-stone-200 bg-white px-5 py-3 text-sm font-bold text-stone-600 hover:bg-stone-50"
                >
                  Đóng
                </button>

                <button
                  type="submit"
                  disabled={dangLuu}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#5c4033] px-5 py-3 text-sm font-bold text-white hover:bg-[#3f2b23] disabled:opacity-50"
                >
                  {dangLuu ? (
                    <FiLoader className="animate-spin" />
                  ) : (
                    <FiSave />
                  )}
                  Lưu thông tin
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={doiMatKhau} className="mt-5 space-y-4">
              {[
                {
                  name: "mat_khau_cu",
                  label: "Mật khẩu hiện tại",
                },
                {
                  name: "mat_khau_moi",
                  label: "Mật khẩu mới",
                },
                {
                  name: "xac_nhan_mat_khau",
                  label: "Xác nhận mật khẩu mới",
                },
              ].map((field) => (
                <div key={field.name}>
                  <label className="mb-1.5 block text-sm font-bold text-stone-700">
                    {field.label}
                  </label>
                  <div className="relative">
                    <input
                      type={hienMatKhau ? "text" : "password"}
                      name={field.name}
                      autoComplete="new-password"
                      required
                      value={matKhau[field.name]}
                      onChange={(event) =>
                        setMatKhau((current) => ({
                          ...current,
                          [field.name]: event.target.value,
                        }))
                      }
                      className="w-full rounded-xl border border-stone-200 bg-white px-4 py-3 pr-12 text-sm outline-none focus:border-amber-500 focus:ring-4 focus:ring-amber-100"
                      placeholder={field.label}
                    />
                    <button
                      type="button"
                      onClick={() => setHienMatKhau((value) => !value)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700"
                      aria-label="Hiện hoặc ẩn mật khẩu"
                    >
                      {hienMatKhau ? <FiEyeOff /> : <FiEye />}
                    </button>
                  </div>
                </div>
              ))}

              <p className="text-xs leading-5 text-stone-500">
                Nên sử dụng mật khẩu riêng, khó đoán và không chia sẻ với người khác.
              </p>

              <div className="flex flex-col-reverse gap-2 border-t border-stone-100 pt-4 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-stone-200 bg-white px-5 py-3 text-sm font-bold text-stone-600 hover:bg-stone-50"
                >
                  Đóng
                </button>

                <button
                  type="submit"
                  disabled={dangLuu}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#5c4033] px-5 py-3 text-sm font-bold text-white hover:bg-[#3f2b23] disabled:opacity-50"
                >
                  {dangLuu ? (
                    <FiLoader className="animate-spin" />
                  ) : (
                    <FiLock />
                  )}
                  Đổi mật khẩu
                </button>
              </div>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
