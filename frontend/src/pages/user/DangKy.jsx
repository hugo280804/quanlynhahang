import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FiCoffee, FiEye, FiEyeOff } from "react-icons/fi";

// Import các hàm xử lý đăng ký, lưu phiên đăng nhập và lấy thông báo lỗi từ API khách hàng.
import {
  dangKyKhachHang,
  luuPhienKhachHang,
  layThongBaoLoi,
} from "../../services/khachHangApi";

// Kiểm tra độ mạnh của mật khẩu theo các điều kiện:
// - Có ít nhất 8 ký tự và không vượt quá 72 ký tự.
// - Có ít nhất một chữ thường, một chữ hoa, một chữ số và một ký tự đặc biệt.
const matKhauHopLe = (s) =>
  s.length >= 8 &&
  s.length <= 72 &&
  /[a-z]/.test(s) &&
  /[A-Z]/.test(s) &&
  /\d/.test(s) &&
  /[^A-Za-z0-9]/.test(s);

export default function DangKy() {
  // Hook điều hướng, dùng để chuyển khách hàng đến trang tài khoản sau khi đăng ký.
  const navigate = useNavigate();

  // Lưu toàn bộ dữ liệu được nhập trong biểu mẫu đăng ký.
  const [form, setForm] = useState({
    ho_ten: "",
    so_dien_thoai: "",
    email: "",
    mat_khau: "",
    xac_nhan_mat_khau: "",
  });

  // Trạng thái hiển thị mật khẩu và trạng thái đang gửi yêu cầu đăng ký.
  const [hienMatKhau, setHienMatKhau] = useState(false);
  const [dangGui, setDangGui] = useState(false);

  // Lưu nội dung lỗi để hiển thị cho người dùng khi kiểm tra hoặc gọi API thất bại.
  const [loi, setLoi] = useState("");

  // Cập nhật trường dữ liệu tương ứng khi người dùng thay đổi nội dung input.
  // Dựa vào thuộc tính name để xác định trường cần cập nhật.
  const thayDoi = (e) => {
    setForm((old) => ({
      ...old,
      [e.target.name]: e.target.value,
    }));
  };

  // Xử lý gửi biểu mẫu đăng ký tài khoản khách hàng.
  const submit = async (e) => {
    // Ngăn form tải lại toàn bộ trang khi được gửi.
    e.preventDefault();

    // Xóa thông báo lỗi trước đó để chuẩn bị cho lần kiểm tra mới.
    setLoi("");

    // Kiểm tra mật khẩu có đáp ứng đủ độ dài và các nhóm ký tự bắt buộc hay không.
    if (!matKhauHopLe(form.mat_khau)) {
      setLoi(
        "Mật khẩu cần ít nhất 8 ký tự, gồm chữ hoa, chữ thường, số và ký tự đặc biệt."
      );
      return;
    }

    // Đảm bảo mật khẩu xác nhận trùng khớp với mật khẩu đã nhập.
    if (form.mat_khau !== form.xac_nhan_mat_khau) {
      setLoi("Xác nhận mật khẩu chưa khớp.");
      return;
    }

    // Chuyển sang trạng thái đang gửi để hạn chế gửi biểu mẫu nhiều lần.
    setDangGui(true);

    try {
      // Gọi hàm đăng ký khách hàng, truyền toàn bộ dữ liệu trong form đến service.
      const data = await dangKyKhachHang(form);

      // Lưu phiên khách hàng theo cấu trúc được service xử lý.
      luuPhienKhachHang(data);

      // Đăng ký thành công thì chuyển đến trang tài khoản và thay thế lịch sử điều hướng hiện tại.
      navigate("/tai-khoan", { replace: true });
    } catch (error) {
      // Chuẩn hóa lỗi từ API thành thông báo dễ hiểu để hiển thị trên giao diện.
      setLoi(layThongBaoLoi(error));
    } finally {
      // Kết thúc trạng thái gửi trong cả trường hợp thành công và thất bại.
      setDangGui(false);
    }
  };

  // Class Tailwind dùng chung cho các ô nhập liệu để giao diện đồng nhất.
  const inputClass =
    "w-full rounded-xl border border-stone-200 bg-[#fffdf9] px-4 py-3.5 outline-none focus:border-[#a67c52] focus:ring-4 focus:ring-[#c8a97e]/20";

  return (
    <main className="min-h-[80vh] bg-[#f5f1ea] px-4 py-12 text-[#3f3028]">
      <section className="mx-auto max-w-2xl rounded-3xl bg-white p-6 shadow-xl sm:p-10">
        {/* Logo dạng biểu tượng và liên kết quay về trang chủ Cơm Việt. */}
        <Link
          to="/"
          className="inline-flex items-center gap-2 font-bold text-[#5c4033]"
        >
          <FiCoffee /> CƠM VIỆT
        </Link>

        {/* Tiêu đề và phần giới thiệu ngắn cho trang đăng ký. */}
        <p className="mt-7 text-sm font-semibold uppercase tracking-widest text-[#a67c52]">
          Thành viên Cơm Việt
        </p>

        <h1 className="mt-2 text-3xl font-bold">Tạo tài khoản</h1>

        <p className="mt-2 text-sm text-stone-500">
          Điền thông tin để thuận tiện quản lý tài khoản và đặt bàn.
        </p>

        {/* Chỉ hiển thị khung thông báo khi có lỗi phát sinh. */}
        {loi && (
          <div
            role="alert"
            className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          >
            {loi}
          </div>
        )}

        {/* Form đăng ký được chia thành hai cột trên màn hình vừa và lớn. */}
        <form onSubmit={submit} className="mt-7 grid gap-5 sm:grid-cols-2">
          {/* Họ và tên khách hàng; chiếm toàn bộ chiều rộng của form. */}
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

          {/* Số điện thoại liên hệ của khách hàng. */}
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

          {/* Email khách hàng; type email hỗ trợ kiểm tra định dạng cơ bản từ trình duyệt. */}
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

          {/* Trường tạo mật khẩu; kiểu hiển thị phụ thuộc trạng thái hienMatKhau. */}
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

              {/* Nút bật/tắt hiển thị mật khẩu, dùng chung trạng thái với ô xác nhận. */}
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

          {/* Trường nhập lại mật khẩu để xác nhận người dùng không nhập nhầm. */}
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

          {/* Nhắc lại các tiêu chí mật khẩu để khách hàng biết trước khi gửi form. */}
          <div className="rounded-xl bg-[#f5f1ea] p-4 text-xs leading-6 text-stone-600 sm:col-span-2">
            Mật khẩu cần ít nhất 8 ký tự, gồm chữ hoa, chữ thường,
            số và ký tự đặc biệt.
          </div>

          {/* Nút đăng ký; vô hiệu hóa trong lúc chờ API xử lý. */}
          <button
            type="submit"
            disabled={dangGui}
            className="w-full rounded-xl bg-[#5c4033] px-5 py-3.5 font-semibold text-white hover:bg-[#493126] disabled:opacity-60 sm:col-span-2"
          >
            {dangGui ? "Đang tạo tài khoản..." : "Tạo tài khoản"}
          </button>
        </form>

        {/* Liên kết dành cho khách hàng đã có tài khoản. */}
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
