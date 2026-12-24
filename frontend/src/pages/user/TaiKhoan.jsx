import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FiUser, FiLogOut, FiSave, FiLock, FiCoffee } from "react-icons/fi";

// Các hàm làm việc với API tài khoản khách hàng.
import {
  layHoSoKhachHang,
  capNhatHoSoKhachHang,
  doiMatKhauKhachHang,
  dangXuatKhachHang,
  layThongBaoLoi,
} from "../../services/khachHangApi";

// ============================================================
// 2. COMPONENT TRANG TÀI KHOẢN KHÁCH HÀNG
// ============================================================
export default function TaiKhoan() {
  // Điều hướng người dùng sang trang khác sau khi đăng xuất hoặc phiên hết hạn.
  const navigate = useNavigate();

  // Lưu các trường thông tin cá nhân của khách hàng.
  const [form, setForm] = useState({
    ho_ten: "",
    so_dien_thoai: "",
    email: "",
  });

  // Lưu dữ liệu dùng trong chức năng đổi mật khẩu.
  const [mk, setMk] = useState({
    mat_khau_cu: "",
    mat_khau_moi: "",
    xac_nhan: "",
  });

  // Trạng thái thông báo lỗi và thông báo thao tác thành công.
  const [loi, setLoi] = useState("");
  const [thongBao, setThongBao] = useState("");

  // dangTai: đang tải hồ sơ ban đầu.
  // dangLuu: đang cập nhật hồ sơ hoặc đổi mật khẩu.
  const [dangTai, setDangTai] = useState(true);
  const [dangLuu, setDangLuu] = useState(false);

  // ==========================================================
  // 3. LẤY THÔNG TIN HỒ SƠ KHI MỞ TRANG
  // ==========================================================
  useEffect(() => {
    // Cờ active ngăn cập nhật state nếu component đã bị gỡ khỏi giao diện.
    let active = true;

    layHoSoKhachHang()
      .then((data) => {
        if (!active) return;

        // Lấy đối tượng khách hàng từ dữ liệu API.
        const kh = data.khach_hang;

        // Đưa dữ liệu hồ sơ vào form để hiển thị trên giao diện.
        setForm({
          ho_ten: kh.ho_ten || "",
          so_dien_thoai: kh.so_dien_thoai || "",
          email: kh.email || "",
        });
      })
      .catch(() => {
        // Không lấy được hồ sơ (ví dụ phiên đăng nhập không hợp lệ):
        // đăng xuất phía client và chuyển về trang đăng nhập.
        dangXuatKhachHang();
        navigate("/dang-nhap", { replace: true });
      })
      .finally(() => {
        // Kết thúc trạng thái tải nếu component vẫn còn hoạt động.
        if (active) setDangTai(false);
      });

    // Dọn dẹp effect khi component bị unmount.
    return () => {
      active = false;
    };
  }, [navigate]);

  // ==========================================================
  // 4. CẬP NHẬT GIÁ TRỊ CÁC Ô NHẬP LIỆU
  // ==========================================================
  // Cập nhật đúng trường thông tin cá nhân dựa vào thuộc tính name.
  const thayForm = (e) => {
    setForm((old) => ({ ...old, [e.target.name]: e.target.value }));
  };

  // Cập nhật đúng trường mật khẩu dựa vào thuộc tính name.
  const thayMk = (e) => {
    setMk((old) => ({ ...old, [e.target.name]: e.target.value }));
  };

  // ==========================================================
  // 5. LƯU THAY ĐỔI THÔNG TIN CÁ NHÂN
  // ==========================================================
  const luuHoSo = async (e) => {
    // Ngăn form tải lại toàn bộ trang khi submit.
    e.preventDefault();

    // Xóa thông báo cũ và bật trạng thái đang lưu.
    setLoi("");
    setThongBao("");
    setDangLuu(true);

    try {
      // Gửi dữ liệu hồ sơ hiện tại lên API để cập nhật.
      const result = await capNhatHoSoKhachHang(form);
      const kh = result.khach_hang;

      // Đồng bộ lại form bằng dữ liệu mới nhất do máy chủ trả về.
      setForm({
        ho_ten: kh.ho_ten,
        so_dien_thoai: kh.so_dien_thoai,
        email: kh.email,
      });

      // Cập nhật thông tin khách hàng được lưu trong sessionStorage.
      sessionStorage.setItem("khach_hang", JSON.stringify(kh));

      // Hiển thị thông báo kết quả từ API.
      setThongBao(result.message);
    } catch (error) {
      // Chuyển lỗi API thành thông báo dễ hiểu cho người dùng.
      setLoi(layThongBaoLoi(error));
    } finally {
      // Luôn tắt trạng thái đang lưu dù thành công hay thất bại.
      setDangLuu(false);
    }
  };

  // ==========================================================
  // 6. ĐỔI MẬT KHẨU KHÁCH HÀNG
  // ==========================================================
  const doiMk = async (e) => {
    e.preventDefault();

    // Xóa các thông báo của thao tác trước.
    setLoi("");
    setThongBao("");

    // Kiểm tra mật khẩu mới và phần xác nhận có trùng nhau không.
    if (mk.mat_khau_moi !== mk.xac_nhan) {
      setLoi("Xác nhận mật khẩu mới chưa khớp.");
      return;
    }

    setDangLuu(true);

    try {
      // Chỉ gửi mật khẩu hiện tại và mật khẩu mới đến API.
      const result = await doiMatKhauKhachHang({
        mat_khau_cu: mk.mat_khau_cu,
        mat_khau_moi: mk.mat_khau_moi,
      });

      // Hiển thị thông báo do API trả về.
      setThongBao(result.message);

      // Xóa dữ liệu mật khẩu sau khi đổi thành công.
      setMk({
        mat_khau_cu: "",
        mat_khau_moi: "",
        xac_nhan: "",
      });
    } catch (error) {
      // Hiển thị lỗi nếu mật khẩu hiện tại không đúng hoặc API gặp sự cố.
      setLoi(layThongBaoLoi(error));
    } finally {
      setDangLuu(false);
    }
  };

  // ==========================================================
  // 7. ĐĂNG XUẤT TÀI KHOẢN
  // ==========================================================
  const dangXuat = () => {
    // Xóa thông tin phiên đăng nhập khách hàng.
    dangXuatKhachHang();

    // Chuyển về trang đăng nhập và thay thế lịch sử điều hướng hiện tại.
    navigate("/dang-nhap", { replace: true });
  };

  // ==========================================================
  // 8. CLASS CSS DÙNG CHUNG CHO CÁC Ô INPUT
  // ==========================================================
  // Giúp các trường nhập liệu có cùng kiểu hiển thị và hiệu ứng focus.
  const inputClass =
    "w-full rounded-xl border border-stone-200 bg-[#fffdf9] px-4 py-3 outline-none focus:border-[#a67c52] focus:ring-4 focus:ring-[#c8a97e]/20";

  // ==========================================================
  // 9. GIAO DIỆN CHỜ TẢI HỒ SƠ
  // ==========================================================
  // Chưa hiển thị form khi thông tin tài khoản ban đầu chưa tải xong.
  if (dangTai) {
    return (
      <div className="grid min-h-64 place-items-center bg-[#f5f1ea] text-[#5c4033]">
        Đang tải tài khoản...
      </div>
    );
  }

  // ==========================================================
  // 10. GIAO DIỆN CHÍNH TRANG TÀI KHOẢN
  // ==========================================================
  return (
    <main className="min-h-[80vh] bg-[#f5f1ea] px-4 py-10 text-[#3f3028]">
      <div className="mx-auto max-w-5xl">
        {/* Tiêu đề trang, liên kết về trang chủ và nút đăng xuất. */}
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

          {/* Thực hiện đăng xuất khỏi tài khoản khách hàng. */}
          <button
            onClick={dangXuat}
            className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm font-semibold hover:bg-stone-50"
          >
            <FiLogOut /> Đăng xuất
          </button>
        </div>

        {/* Hiển thị thông báo lỗi nếu thao tác không thành công. */}
        {loi && (
          <div role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {loi}
          </div>
        )}

        {/* Hiển thị thông báo kết quả khi thao tác thành công. */}
        {thongBao && (
          <div role="status" className="mt-6 rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-800">
            {thongBao}
          </div>
        )}

        {/* Chia trang thành hai khu vực: thông tin cá nhân và đổi mật khẩu. */}
        <div className="mt-7 grid gap-6 lg:grid-cols-2">
          {/* ==================================================
              10.1. FORM CẬP NHẬT THÔNG TIN CÁ NHÂN
              ================================================== */}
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

            {/* Submit form sẽ gọi hàm luuHoSo để cập nhật hồ sơ. */}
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

              {/* Khóa nút khi đang gửi yêu cầu cập nhật để tránh submit nhiều lần. */}
              <button disabled={dangLuu} className="inline-flex items-center gap-2 rounded-xl bg-[#5c4033] px-5 py-3 font-semibold text-white hover:bg-[#493126] disabled:opacity-60">
                <FiSave /> Lưu thay đổi
              </button>
            </form>
          </section>

          {/* ==================================================
              10.2. FORM ĐỔI MẬT KHẨU
              ================================================== */}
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

            {/* Submit form sẽ kiểm tra xác nhận rồi gọi API đổi mật khẩu. */}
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

              {/* Ghi chú quy tắc mật khẩu đang được hiển thị trên giao diện. */}
              <p className="text-xs leading-5 text-stone-500">
                Mật khẩu cần tối thiểu 8 ký tự, gồm chữ hoa, chữ thường, số và ký tự đặc biệt.
              </p>

              {/* Khóa nút trong lúc API đang xử lý yêu cầu đổi mật khẩu. */}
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
