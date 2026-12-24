import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FiArrowLeft, FiKey, FiCheckCircle } from "react-icons/fi";

import {
  yeuCauDatLaiMatKhau,
  xacMinhMaDatLai,
  datLaiMatKhauKhachHang,
  layThongBaoLoi,
} from "../../services/khachHangApi";

// ======================================================
// KIỂM TRA ĐỘ MẠNH CỦA MẬT KHẨU
// ======================================================

// Mật khẩu hợp lệ khi:
// - Có từ 8 đến 72 ký tự.
// - Có ít nhất một chữ thường.
// - Có ít nhất một chữ hoa.
// - Có ít nhất một chữ số.
// - Có ít nhất một ký tự đặc biệt.
const matKhauHopLe = (s) =>
  s.length >= 8 &&
  s.length <= 72 &&
  /[a-z]/.test(s) &&
  /[A-Z]/.test(s) &&
  /\d/.test(s) &&
  /[^A-Za-z0-9]/.test(s);

// ======================================================
// COMPONENT QUÊN MẬT KHẨU KHÁCH HÀNG
// ======================================================

export default function QuenMatKhau() {
  // Hook điều hướng để chuyển khách hàng về trang đăng nhập
  // sau khi đặt lại mật khẩu thành công.
  const navigate = useNavigate();

  // ====================================================
  // KHAI BÁO STATE
  // ====================================================

  // Xác định bước hiện tại trong quy trình đặt lại mật khẩu:
  // Bước 1: Nhập email và yêu cầu gửi mã xác minh.
  // Bước 2: Nhập mã xác minh được gửi qua email.
  // Bước 3: Tạo mật khẩu mới.
  const [buoc, setBuoc] = useState(1);

  // Email tài khoản khách hàng đã đăng ký.
  const [email, setEmail] = useState("");

  // Mã xác minh gồm 6 chữ số được gửi đến email.
  const [ma, setMa] = useState("");

  // Token đặt lại mật khẩu nhận được sau khi xác minh mã thành công.
  const [tokenDatLai, setTokenDatLai] = useState("");

  // Mật khẩu mới do khách hàng nhập.
  const [matKhau, setMatKhau] = useState("");

  // Giá trị nhập lại để xác nhận mật khẩu mới.
  const [xacNhan, setXacNhan] = useState("");

  // Nội dung lỗi hiển thị khi thao tác không thành công
  // hoặc dữ liệu nhập vào không hợp lệ.
  const [loi, setLoi] = useState("");

  // Thông báo kết quả của thao tác hiện tại.
  const [thongBao, setThongBao] = useState("");

  // Trạng thái đang gửi yêu cầu đến API.
  // Dùng để khóa nút và hiển thị nội dung chờ xử lý.
  const [dangGui, setDangGui] = useState(false);

  // ====================================================
  // HÀM XỬ LÝ TÁC VỤ CHUNG
  // ====================================================

  // Nhận vào một callback bất đồng bộ, sau đó:
  // 1. Xóa thông báo cũ.
  // 2. Bật trạng thái đang xử lý.
  // 3. Thực thi callback được truyền vào.
  // 4. Nếu có lỗi, lấy nội dung lỗi thông qua layThongBaoLoi().
  // 5. Luôn tắt trạng thái đang xử lý sau khi hoàn tất.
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

  // ====================================================
  // BƯỚC 1: GỬI MÃ XÁC MINH VỀ EMAIL
  // ====================================================

  const guiMa = (e) => {
    // Ngăn form tải lại trang khi submit.
    e.preventDefault();

    // Gửi email đến API để yêu cầu đặt lại mật khẩu.
    thucHien(async () => {
      const result = await yeuCauDatLaiMatKhau(email);

      // Hiển thị thông báo từ API và chuyển sang bước nhập mã.
      setThongBao(result.message);
      setBuoc(2);
    });
  };

  // ====================================================
  // BƯỚC 2: XÁC MINH MÃ ĐƯỢC GỬI QUA EMAIL
  // ====================================================

  const xacMinhMa = (e) => {
    // Ngăn trình duyệt tải lại trang khi gửi form.
    e.preventDefault();

    // Gửi email và mã xác minh đến API để kiểm tra.
    thucHien(async () => {
      const result = await xacMinhMaDatLai(email, ma);

      // Lưu token đặt lại mật khẩu do API trả về.
      // Token này được sử dụng ở bước tạo mật khẩu mới.
      setTokenDatLai(result.token_dat_lai);

      // Thông báo xác minh thành công và chuyển sang bước 3.
      setThongBao("Xác minh thành công. Hãy tạo mật khẩu mới.");
      setBuoc(3);
    });
  };

  // ====================================================
  // BƯỚC 3: ĐẶT LẠI MẬT KHẨU
  // ====================================================

  const datLai = (e) => {
    // Ngăn form tải lại trang.
    e.preventDefault();

    // Kiểm tra độ mạnh của mật khẩu trước khi gọi API.
    if (!matKhauHopLe(matKhau)) {
      setLoi(
        "Mật khẩu cần ít nhất 8 ký tự, gồm chữ hoa, chữ thường, số và ký tự đặc biệt."
      );
      return;
    }

    // Kiểm tra mật khẩu nhập lại có trùng với mật khẩu mới hay không.
    if (matKhau !== xacNhan) {
      setLoi("Xác nhận mật khẩu chưa khớp.");
      return;
    }

    // Gửi thông tin đặt lại mật khẩu đến API.
    thucHien(async () => {
      const result = await datLaiMatKhauKhachHang({
        email,
        token_dat_lai: tokenDatLai,
        mat_khau_moi: matKhau,
      });

      // Lưu thông báo trả về từ API.
      setThongBao(result.message);

      // Chỉ chuyển về trang đăng nhập sau khi API trả về thành công.
      // replace: true giúp thay thế trang hiện tại trong lịch sử điều hướng.
      // state dùng để truyền thông báo sang trang đăng nhập.
      navigate("/dang-nhap", {
        replace: true,
        state: { thongBao: result.message },
      });
    });
  };

  // ====================================================
  // CLASS CSS DÙNG CHUNG CHO CÁC Ô INPUT
  // ====================================================

  // Tập trung các lớp Tailwind để giao diện input đồng nhất.
  // Các ô nhập mã xác minh có thể bổ sung class riêng bên dưới.
  const inputClass =
    "w-full rounded-xl border border-stone-200 bg-[#fffdf9] px-4 py-3.5 outline-none focus:border-[#a67c52] focus:ring-4 focus:ring-[#c8a97e]/20";

  // ====================================================
  // GIAO DIỆN CHÍNH
  // ====================================================

  return (
    <main className="min-h-[80vh] bg-[#f5f1ea] px-4 py-12 text-[#3f3028]">
      <section className="mx-auto max-w-lg rounded-3xl bg-white p-6 shadow-xl sm:p-10">
        {/* Liên kết quay lại trang đăng nhập khách hàng. */}
        <Link
          to="/dang-nhap"
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#8a603f] hover:underline"
        >
          <FiArrowLeft /> Quay lại đăng nhập
        </Link>

        {/* Biểu tượng chìa khóa đại diện cho chức năng bảo mật tài khoản. */}
        <div className="mt-7 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#f5f1ea] text-[#5c4033]">
          <FiKey size={26} />
        </div>

        {/* Nhãn mô tả nhóm chức năng. */}
        <p className="mt-6 text-sm font-semibold uppercase tracking-widest text-[#a67c52]">
          Bảo mật tài khoản
        </p>

        {/* Tiêu đề chức năng quên mật khẩu. */}
        <h1 className="mt-2 text-3xl font-bold">Quên mật khẩu?</h1>

        {/* Hướng dẫn ngắn về quy trình xác minh tài khoản. */}
        <p className="mt-2 text-sm leading-6 text-stone-500">
          Xác minh bằng email đã đăng ký để tạo mật khẩu mới.
        </p>

        {/* Thanh tiến trình gồm 3 đoạn tương ứng với 3 bước.
            Đoạn nào có số thứ tự nhỏ hơn hoặc bằng bước hiện tại
            sẽ được tô màu để thể hiện tiến độ. */}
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

        {/* Khu vực hiển thị lỗi từ kiểm tra dữ liệu hoặc API.
            role="alert" hỗ trợ công nghệ đọc màn hình nhận biết thông báo lỗi. */}
        {loi && (
          <div
            role="alert"
            className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          >
            {loi}
          </div>
        )}

        {/* Khu vực hiển thị thông báo trạng thái/thành công.
            Biểu tượng dấu kiểm giúp người dùng dễ nhận biết thông báo. */}
        {thongBao && (
          <div
            role="status"
            className="mt-5 flex gap-2 rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-800"
          >
            <FiCheckCircle className="mt-0.5 shrink-0" />
            {thongBao}
          </div>
        )}

        {/* =================================================
            GIAO DIỆN BƯỚC 1: NHẬP EMAIL
            ================================================= */}

        {buoc === 1 && (
          <form onSubmit={guiMa} className="mt-6 space-y-4">
            {/* Nhãn và ô nhập email tài khoản đã đăng ký. */}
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

            {/* Nút gửi yêu cầu mã xác minh.
                Bị vô hiệu hóa trong thời gian API đang xử lý. */}
            <button
              disabled={dangGui}
              className="w-full rounded-xl bg-[#5c4033] px-5 py-3.5 font-semibold text-white hover:bg-[#493126] disabled:opacity-60"
            >
              {dangGui ? "Đang gửi..." : "Gửi mã xác minh"}
            </button>
          </form>
        )}

        {/* =================================================
            GIAO DIỆN BƯỚC 2: NHẬP MÃ XÁC MINH
            ================================================= */}

        {buoc === 2 && (
          <form onSubmit={xacMinhMa} className="mt-6 space-y-4">
            {/* Nhãn và ô nhập mã xác minh gồm 6 chữ số. */}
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
              // Chỉ giữ lại chữ số và giới hạn tối đa 6 ký tự.
              onChange={(e) =>
                setMa(e.target.value.replace(/\D/g, "").slice(0, 6))
              }
              required
              placeholder="000000"
              className={`${inputClass} text-center text-xl tracking-[0.5em]`}
            />

            {/* Thông tin về thời hạn mã và thư mục Spam. */}
            <p className="text-xs text-stone-500">
              Mã có hiệu lực 10 phút. Kiểm tra thư mục Spam nếu chưa nhận được.
            </p>

            {/* Nút gửi mã để API xác minh. */}
            <button
              disabled={dangGui}
              className="w-full rounded-xl bg-[#5c4033] px-5 py-3.5 font-semibold text-white hover:bg-[#493126] disabled:opacity-60"
            >
              {dangGui ? "Đang xác minh..." : "Xác minh mã"}
            </button>

            {/* Cho phép quay lại bước nhập email để yêu cầu mã mới.
                Đồng thời xóa mã và các thông báo cũ trên giao diện. */}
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

        {/* =================================================
            GIAO DIỆN BƯỚC 3: TẠO MẬT KHẨU MỚI
            ================================================= */}

        {buoc === 3 && (
          <form onSubmit={datLai} className="mt-6 space-y-4">
            {/* Ô nhập mật khẩu mới. */}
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

            {/* Ô nhập lại mật khẩu để xác nhận hai giá trị trùng nhau. */}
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

            {/* Nhắc lại các điều kiện mật khẩu hợp lệ. */}
            <p className="text-xs leading-5 text-stone-500">
              Tối thiểu 8 ký tự, có chữ hoa, chữ thường, số và ký tự đặc biệt.
            </p>

            {/* Nút gửi yêu cầu đặt lại mật khẩu.
                Khóa nút trong lúc API đang cập nhật. */}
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
