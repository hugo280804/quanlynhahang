import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import {
  FiArrowLeft,
  FiEye,
  FiEyeOff,
  FiMail,
  FiLock,
  FiPhone,
  FiArrowRight,
  FiShield,
  FiCheckCircle,
} from "react-icons/fi";

// Logo thương hiệu Cơm Việt hiển thị trên trang đăng nhập.
import logo from "../../assets/images.jpg";

// Địa chỉ máy chủ API: ưu tiên biến môi trường, nếu chưa cấu hình thì dùng máy chủ local.
const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

const DangNhap = () => {
  // Điều hướng người dùng sau khi đăng nhập thành công.
  const navigate = useNavigate();

  // Dữ liệu nhập từ biểu mẫu đăng nhập.
  const [taiKhoan, setTaiKhoan] = useState("");
  const [matKhau, setMatKhau] = useState("");

  // Trạng thái hiển thị/ẩn mật khẩu.
  const [hienMatKhau, setHienMatKhau] = useState(false);

  // Trạng thái đang gửi yêu cầu đăng nhập và nội dung lỗi nếu có.
  const [dangXuLy, setDangXuLy] = useState(false);
  const [loi, setLoi] = useState("");

  // Xử lý đăng nhập khách hàng khi gửi biểu mẫu.
  const xuLyDangNhap = async (e) => {
    // Ngăn trình duyệt tải lại trang theo hành vi mặc định của form.
    e.preventDefault();

    // Xóa thông báo lỗi cũ trước khi kiểm tra dữ liệu mới.
    setLoi("");

    // Kiểm tra tài khoản và mật khẩu không được để trống.
    if (!taiKhoan.trim() || !matKhau) {
      setLoi("Vui lòng nhập email hoặc số điện thoại và mật khẩu.");
      return;
    }

    try {
      // Khóa nút gửi trong thời gian chờ máy chủ phản hồi.
      setDangXuLy(true);

      // Gửi thông tin đăng nhập đến API khách hàng.
      const response = await axios.post(
        `${API_URL}/khach-hang/dang-nhap`,
        {
          tai_khoan: taiKhoan.trim(),
          mat_khau: matKhau,
        }
      );

      const data = response.data;

      // Kiểm tra kết quả trả về có đủ trạng thái thành công, token và dữ liệu khách hàng.
      if (!data.success || !data.token || !data.khach_hang) {
        setLoi(data.message || "Đăng nhập không thành công.");
        return;
      }

      // Lưu token và thông tin khách hàng vào sessionStorage để sử dụng trong phiên hiện tại.
      sessionStorage.setItem("token_khach_hang", data.token);
      sessionStorage.setItem(
        "khach_hang",
        JSON.stringify(data.khach_hang)
      );

      // Phát sự kiện để Header hoặc các thành phần liên quan cập nhật trạng thái khách hàng.
      window.dispatchEvent(new Event("khach-hang-cap-nhat"));

      // Đăng nhập thành công thì chuyển người dùng về trang chủ.
      navigate("/", { replace: true });
    } catch (error) {
      // Lấy mã trạng thái HTTP nếu máy chủ có phản hồi lỗi.
      const status = error.response?.status;

      // Phân loại lỗi để hiển thị thông báo phù hợp cho khách hàng.
      if (status === 401) {
        setLoi("Email/số điện thoại hoặc mật khẩu không chính xác.");
      } else if (status === 429) {
        setLoi("Bạn đã thử đăng nhập quá nhiều lần. Vui lòng thử lại sau.");
      } else {
        setLoi(
          error.response?.data?.message ||
            "Không thể kết nối máy chủ. Vui lòng thử lại."
        );
      }
    } finally {
      // Luôn mở lại trạng thái nút gửi, kể cả khi đăng nhập thành công hay thất bại.
      setDangXuLy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f5f1ea] text-[#3f3028]">
      <div className="mx-auto flex min-h-screen max-w-7xl items-center justify-center px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl bg-white shadow-xl lg:grid-cols-2">
          {/* Khu vực bên trái: giới thiệu thương hiệu và các tiện ích dành cho khách hàng. */}
          <div className="relative hidden min-h-[650px] flex-col justify-between overflow-hidden bg-[#5c4033] p-10 text-[#fffaf3] lg:flex">
            {/* Các mảng màu trang trí nền, không ảnh hưởng đến chức năng đăng nhập. */}
            <div
              className="absolute inset-0 opacity-20"
              style={{
                backgroundImage:
                  "radial-gradient(circle at 20% 20%, #c8a97e 0, transparent 35%), radial-gradient(circle at 80% 80%, #a67c52 0, transparent 40%)",
              }}
            />

            {/* Logo và tên nhà hàng; nhấn vào sẽ quay về trang chủ. */}
            <div className="relative z-10">
              <Link to="/" className="inline-flex items-center gap-3">
                <img
                  src={logo}
                  alt="Logo Cơm Việt"
                  className="h-14 w-14 rounded-full border border-[#c8a97e] bg-white object-cover"
                />
                <div>
                  <p className="text-2xl font-bold tracking-wide">
                    Cơm Việt
                  </p>
                  <p className="text-xs tracking-[0.25em] text-[#e4cfad]">
                    HƯƠNG VỊ QUÊ NHÀ
                  </p>
                </div>
              </Link>
            </div>

            {/* Nội dung giới thiệu và danh sách lợi ích khi có tài khoản khách hàng. */}
            <div className="relative z-10 py-10">
              <span className="mb-5 inline-block rounded-full border border-[#c8a97e]/60 px-4 py-2 text-sm text-[#ead7b8]">
                <FiShield className="mr-2 inline-block" />
                Tài khoản khách hàng
              </span>

              <h1 className="mb-6 text-4xl font-bold leading-tight xl:text-5xl">
                Hương vị thân quen,
                <br />
                trọn vẹn sum vầy.
              </h1>

              <p className="max-w-md text-base leading-8 text-[#eee1d0]">
                Đăng nhập để đặt bàn thuận tiện, theo dõi thông tin
                tài khoản và cập nhật những ưu đãi hấp dẫn từ Cơm Việt.
              </p>

              {/* Dùng map để hiển thị các tiện ích, mỗi mục được định danh bằng nội dung. */}
              <div className="mt-8 space-y-4">
                {[
                  "Đặt bàn trực tuyến nhanh chóng",
                  "Cập nhật thông tin tài khoản dễ dàng",
                  "Theo dõi các chương trình ưu đãi",
                ].map((item) => (
                  <div key={item} className="flex items-center gap-3">
                    <FiCheckCircle className="shrink-0 text-[#d7b783]" />
                    <span className="text-sm text-[#f5eadc]">{item}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Dòng thông điệp thương hiệu ở cuối khu vực giới thiệu. */}
            <p className="relative z-10 text-sm text-[#d9c7b1]">
              Cơm Việt · Gìn giữ hương vị truyền thống
            </p>
          </div>

          {/* Khu vực bên phải: biểu mẫu nhập thông tin đăng nhập. */}
          <div className="flex items-center justify-center p-6 sm:p-10 lg:p-12">
            <div className="w-full max-w-md">
              {/* Liên kết điều hướng về trang chủ. */}
              <Link
                to="/"
                className="mb-8 inline-flex items-center gap-2 text-sm text-[#806b5b] transition hover:text-[#5c4033]"
              >
                <FiArrowLeft />
                Về trang chủ
              </Link>

              {/* Tiêu đề và lời giới thiệu của biểu mẫu. */}
              <div className="mb-8 lg:mb-10">
                {/* Logo phiên bản nhỏ chỉ hiển thị trên màn hình nhỏ. */}
                <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#f5f1ea] text-[#5c4033] lg:hidden">
                  <img
                    src={logo}
                    alt="Cơm Việt"
                    className="h-11 w-11 rounded-xl object-cover"
                  />
                </div>

                <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-[#a67c52]">
                  Chào mừng đến với Cơm Việt
                </p>

                <h2 className="text-3xl font-bold text-[#3f3028] sm:text-4xl">
                  Chào mừng bạn
                </h2>

                <p className="mt-3 leading-7 text-[#88776a]">
                  Đăng nhập để đặt bàn nhanh hơn và nhận ưu đãi.
                </p>
              </div>

              {/* Hiển thị thông báo lỗi khi dữ liệu không hợp lệ hoặc API trả về lỗi. */}
              {loi && (
                <div
                  role="alert"
                  className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-700"
                >
                  {loi}
                </div>
              )}

              {/* Biểu mẫu đăng nhập; sự kiện submit gọi hàm xuLyDangNhap. */}
              <form onSubmit={xuLyDangNhap} className="space-y-5">
                {/* Trường nhập email hoặc số điện thoại đã đăng ký. */}
                <div>
                  <label
                    htmlFor="tai_khoan"
                    className="mb-2 block text-sm font-semibold text-[#49372d]"
                  >
                    Email hoặc số điện thoại
                  </label>

                  <div className="relative">
                    {/* Biểu tượng minh họa cho trường tài khoản. */}
                    <FiMail className="absolute left-4 top-1/2 -translate-y-1/2 text-[#a18b79]" />

                    <input
                      id="tai_khoan"
                      type="text"
                      autoComplete="username"
                      value={taiKhoan}
                      onChange={(e) => setTaiKhoan(e.target.value)}
                      placeholder="Nhập email hoặc số điện thoại"
                      className="w-full rounded-xl border border-[#e7ddd0] bg-[#fffdf9] py-3.5 pl-11 pr-4 outline-none transition placeholder:text-[#b3a496] focus:border-[#a67c52] focus:ring-4 focus:ring-[#c8a97e]/20"
                      disabled={dangXuLy}
                      required
                    />
                  </div>

                  {/* Gợi ý cho khách hàng có thể sử dụng số điện thoại để đăng nhập. */}
                  <p className="mt-2 flex items-center gap-1.5 text-xs text-[#9b8a7c]">
                    <FiPhone />
                    Bạn có thể dùng số điện thoại đã đăng ký.
                  </p>
                </div>

                {/* Trường nhập mật khẩu và liên kết khôi phục mật khẩu. */}
                <div>
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <label
                      htmlFor="mat_khau"
                      className="text-sm font-semibold text-[#49372d]"
                    >
                      Mật khẩu
                    </label>

                    {/* Chuyển đến trang yêu cầu đặt lại mật khẩu. */}
                    <Link
                      to="/quen-mat-khau"
                      className="text-sm font-medium text-[#946b45] transition hover:text-[#5c4033]"
                    >
                      Quên mật khẩu?
                    </Link>
                  </div>

                  <div className="relative">
                    {/* Biểu tượng khóa ở đầu trường mật khẩu. */}
                    <FiLock className="absolute left-4 top-1/2 -translate-y-1/2 text-[#a18b79]" />

                    <input
                      id="mat_khau"
                      type={hienMatKhau ? "text" : "password"}
                      autoComplete="current-password"
                      value={matKhau}
                      onChange={(e) => setMatKhau(e.target.value)}
                      placeholder="Nhập mật khẩu"
                      className="w-full rounded-xl border border-[#e7ddd0] bg-[#fffdf9] py-3.5 pl-11 pr-12 outline-none transition placeholder:text-[#b3a496] focus:border-[#a67c52] focus:ring-4 focus:ring-[#c8a97e]/20"
                      disabled={dangXuLy}
                      required
                    />

                    {/* Nút bật/tắt hiển thị nội dung mật khẩu. */}
                    <button
                      type="button"
                      onClick={() => setHienMatKhau(!hienMatKhau)}
                      aria-label={
                        hienMatKhau ? "Ẩn mật khẩu" : "Hiện mật khẩu"
                      }
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-[#9b8878] transition hover:text-[#5c4033]"
                    >
                      {hienMatKhau ? <FiEyeOff /> : <FiEye />}
                    </button>
                  </div>
                </div>

                {/* Nút gửi thông tin đăng nhập; bị vô hiệu hóa khi đang chờ API. */}
                <button
                  type="submit"
                  disabled={dangXuLy}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#5c4033] px-5 py-4 font-semibold text-white shadow-md transition hover:bg-[#493126] focus:outline-none focus:ring-4 focus:ring-[#c8a97e]/40 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {dangXuLy ? "Đang đăng nhập..." : "Đăng nhập"}
                  {!dangXuLy && <FiArrowRight />}
                </button>
              </form>

              {/* Phân cách giữa chức năng đăng nhập và đăng ký tài khoản mới. */}
              <div className="my-7 flex items-center gap-4">
                <div className="h-px flex-1 bg-[#eee5da]" />
                <span className="text-xs text-[#a18b7b]">
                  CHƯA CÓ TÀI KHOẢN?
                </span>
                <div className="h-px flex-1 bg-[#eee5da]" />
              </div>

              {/* Điều hướng đến trang đăng ký khách hàng. */}
              <Link
                to="/dang-ky"
                className="flex w-full items-center justify-center rounded-xl border border-[#c8a97e] px-5 py-3.5 font-semibold text-[#5c4033] transition hover:bg-[#f8f2e9]"
              >
                Tạo tài khoản mới
              </Link>

              {/* Ghi chú về các tiện ích có thể sử dụng sau khi đăng nhập. */}
              <p className="mt-8 text-center text-xs leading-6 text-[#a18f80]">
                Bằng việc đăng nhập, bạn có thể sử dụng các tiện ích
                dành cho khách hàng của Cơm Việt.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DangNhap;
