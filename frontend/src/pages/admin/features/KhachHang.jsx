import { useCallback, useEffect, useState } from "react";
import {
  FiUsers,
  FiDollarSign,
  FiSearch,
  FiRefreshCw,
  FiEye,
  FiX,
  FiChevronLeft,
  FiChevronRight,
  FiPhone,
  FiMail,
  FiCalendar,
  FiFileText,
  FiAlertCircle,
} from "react-icons/fi";

// ======================================================
// 1. CẤU HÌNH API VÀ XỬ LÝ REQUEST
// ======================================================

// Chuẩn hóa địa chỉ máy chủ API
const SERVER_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

// Xác định đường dẫn API quản lý khách hàng
const API_URL = SERVER_URL.endsWith("/api")
  ? `${SERVER_URL}/khach-hang/quan-ly`
  : `${SERVER_URL}/api/khach-hang/quan-ly`;

// Lấy token đăng nhập nhân viên
const layToken = () => sessionStorage.getItem("token");

// Gửi yêu cầu GET đến máy chủ
async function apiRequest(url) {
  const token = layToken();

  if (!token) {
    throw new Error("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.");
  }

  const response = await fetch(url, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
  });

  const result = await response.json().catch(() => ({}));

  if (!response.ok || result.success === false) {
    throw new Error(result.message || "Không thể thực hiện yêu cầu.");
  }

  return result;
}

// ======================================================
// 2. CÁC HÀM ĐỊNH DẠNG DỮ LIỆU
// ======================================================

// Định dạng số tiền theo đơn vị VND
const dinhDangTien = (value) =>
  Number(value || 0).toLocaleString("vi-VN", {
    style: "currency",
    currency: "VND",
  });

// Định dạng ngày tháng
const dinhDangNgay = (value) => {
  if (!value) return "Chưa có thông tin";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("vi-VN");
};

// Định dạng ngày và giờ
const dinhDangNgayGio = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString("vi-VN");
};

// ======================================================
// 3. COMPONENT QUẢN LÝ KHÁCH HÀNG
// ======================================================

export default function QuanLyKhachHang() {
  // ----------------------------------------------------
  // 3.1. QUẢN LÝ STATE
  // ----------------------------------------------------

  // Danh sách khách hàng
  const [danhSach, setDanhSach] = useState([]);

  // Thống kê tổng số khách hàng và doanh thu
  const [thongKe, setThongKe] = useState({
    tong_khach_hang: 0,
    tong_doanh_thu: 0,
  });

  // Từ khóa tìm kiếm
  const [tuKhoa, setTuKhoa] = useState("");
  const [tuKhoaTimKiem, setTuKhoaTimKiem] = useState("");

  // Phân trang
  const [trang, setTrang] = useState(1);
  const [gioiHan] = useState(10);
  const [tongTrang, setTongTrang] = useState(1);

  // Trạng thái tải dữ liệu và lỗi
  const [dangTai, setDangTai] = useState(true);
  const [dangTaiChiTiet, setDangTaiChiTiet] = useState(false);
  const [loi, setLoi] = useState("");

  // Dữ liệu khách hàng đang được xem chi tiết
  const [khachHangChon, setKhachHangChon] = useState(null);
  const [chiTiet, setChiTiet] = useState(null);

  // ----------------------------------------------------
  // 3.2. TẢI DANH SÁCH KHÁCH HÀNG
  // ----------------------------------------------------

  const taiDanhSach = useCallback(async () => {
    try {
      setDangTai(true);
      setLoi("");

      // Tạo tham số tìm kiếm và phân trang
      const params = new URLSearchParams({
        tu_khoa: tuKhoaTimKiem,
        trang: String(trang),
        gioi_han: String(gioiHan),
      });

      // Gọi API lấy danh sách khách hàng
      const result = await apiRequest(
        `${API_URL}?${params.toString()}`
      );

      // Cập nhật danh sách khách hàng
      setDanhSach(Array.isArray(result.data) ? result.data : []);

      // Cập nhật thống kê
      setThongKe({
        tong_khach_hang: Number(
          result.pagination?.tong_khach_hang || 0
        ),
        tong_doanh_thu: Number(
          result.thong_ke?.tong_doanh_thu || 0
        ),
      });

      // Cập nhật tổng số trang
      setTongTrang(
        Math.max(1, Number(result.pagination?.tong_trang || 1))
      );
    } catch (error) {
      setLoi(error.message);
      setDanhSach([]);
    } finally {
      setDangTai(false);
    }
  }, [tuKhoaTimKiem, trang, gioiHan]);

  // Tải danh sách khi component được khởi tạo
  // hoặc khi từ khóa tìm kiếm, trang thay đổi
  useEffect(() => {
    taiDanhSach();
  }, [taiDanhSach]);

  // ----------------------------------------------------
  // 3.3. XỬ LÝ TÌM KIẾM KHÁCH HÀNG
  // ----------------------------------------------------

  useEffect(() => {
    // Chờ 350ms trước khi gửi yêu cầu tìm kiếm
    const timer = setTimeout(() => {
      setTrang(1);
      setTuKhoaTimKiem(tuKhoa.trim());
    }, 350);

    // Hủy bộ đếm cũ khi người dùng tiếp tục nhập
    return () => clearTimeout(timer);
  }, [tuKhoa]);

  // ----------------------------------------------------
  // 3.4. XEM CHI TIẾT KHÁCH HÀNG
  // ----------------------------------------------------

  const xemChiTiet = async (khachHang) => {
    try {
      // Thiết lập khách hàng đang được chọn
      setKhachHangChon(khachHang);
      setChiTiet(null);
      setDangTaiChiTiet(true);

      // Gọi API lấy thông tin chi tiết khách hàng
      const result = await apiRequest(
        `${API_URL}/${khachHang.id}`
      );

      setChiTiet(result.data);
    } catch (error) {
      alert(error.message);
      setKhachHangChon(null);
    } finally {
      setDangTaiChiTiet(false);
    }
  };

  // Đóng cửa sổ chi tiết khách hàng
  const dongChiTiet = () => {
    setKhachHangChon(null);
    setChiTiet(null);
  };

  // ======================================================
  // 4. GIAO DIỆN CHÍNH
  // ======================================================

  return (
    <div className="min-h-screen bg-[#f8f5ef] p-4 md:p-6">
      <div className="mx-auto max-w-[1500px] space-y-6">

        {/* ------------------------------------------------
            4.1. TIÊU ĐỀ VÀ THANH CÔNG CỤ
        ------------------------------------------------ */}

        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm text-[#a67c52]">
              <FiUsers />
              <span>Quản lý bán hàng</span>
              <span>/</span>
              <span>Khách hàng</span>
            </div>

            <h1 className="text-2xl font-bold text-[#5c4033] md:text-3xl">
              Quản lý khách hàng
            </h1>

            <p className="mt-2 text-sm text-[#9b806b]">
              Theo dõi thông tin khách hàng và lịch sử mua hàng tại Cơm Việt.
            </p>
          </div>

          {/* Nút tải lại danh sách */}
          <button
            onClick={taiDanhSach}
            disabled={dangTai}
            className="flex items-center justify-center gap-2 rounded-xl border border-[#e8dccb] bg-white px-4 py-3 text-sm font-semibold text-[#5c4033] transition hover:bg-[#f8f1e7] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <FiRefreshCw className={dangTai ? "animate-spin" : ""} />
            Làm mới
          </button>
        </div>

        {/* ------------------------------------------------
            4.2. THẺ THỐNG KÊ KHÁCH HÀNG
        ------------------------------------------------ */}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

          {/* Tổng số khách hàng */}
          <div className="rounded-2xl border border-[#eadfce] bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-[#9b806b]">
                  Tổng khách hàng
                </p>

                <h2 className="mt-3 text-3xl font-bold text-[#5c4033]">
                  {thongKe.tong_khach_hang.toLocaleString("vi-VN")}
                </h2>

                <p className="mt-2 text-xs text-[#a67c52]">
                  Khách hàng đã đăng ký
                </p>
              </div>

              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#f1e6d7] text-2xl text-[#5c4033]">
                <FiUsers />
              </div>
            </div>
          </div>

          {/* Tổng doanh thu từ khách hàng */}
          <div className="rounded-2xl border border-[#eadfce] bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-[#9b806b]">
                  Tổng doanh thu khách hàng
                </p>

                <h2 className="mt-3 text-2xl font-bold text-[#5c4033] md:text-3xl">
                  {dinhDangTien(thongKe.tong_doanh_thu)}
                </h2>

                <p className="mt-2 text-xs text-[#a67c52]">
                  Từ các hóa đơn đã thanh toán
                </p>
              </div>

              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#f1e6d7] text-2xl text-[#5c4033]">
                <FiDollarSign />
              </div>
            </div>
          </div>
        </div>

        {/* ------------------------------------------------
            4.3. DANH SÁCH KHÁCH HÀNG
        ------------------------------------------------ */}

        <div className="overflow-hidden rounded-2xl border border-[#eadfce] bg-white shadow-sm">

          {/* Thanh tiêu đề và tìm kiếm */}
          <div className="flex flex-col justify-between gap-4 border-b border-[#eadfce] p-5 md:flex-row md:items-center">
            <div>
              <h2 className="text-lg font-bold text-[#5c4033]">
                Danh sách khách hàng
              </h2>

              <p className="mt-1 text-sm text-[#9b806b]">
                Quản lý thông tin và theo dõi chi tiêu của khách hàng.
              </p>
            </div>

            {/* Ô tìm kiếm theo tên, số điện thoại hoặc email */}
            <div className="relative w-full md:max-w-sm">
              <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-[#a67c52]" />

              <input
                type="text"
                value={tuKhoa}
                onChange={(e) => setTuKhoa(e.target.value)}
                placeholder="Tìm tên, số điện thoại, email..."
                className="w-full rounded-xl border border-[#e8dccb] bg-[#fffdf9] py-3 pl-11 pr-4 text-sm text-[#5c4033] outline-none transition placeholder:text-[#b5a391] focus:border-[#a67c52] focus:ring-2 focus:ring-[#c8a97e]/20"
              />
            </div>
          </div>

          {/* Thông báo lỗi khi tải dữ liệu */}
          {loi && (
            <div className="m-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <FiAlertCircle className="mt-0.5 shrink-0" />

              <div className="flex-1">{loi}</div>

              <button
                onClick={taiDanhSach}
                className="font-semibold underline"
              >
                Thử lại
              </button>
            </div>
          )}

          {/* Bảng hiển thị danh sách khách hàng */}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left">
              <thead>
                <tr className="bg-[#f8f1e7] text-xs uppercase tracking-wide text-[#806b5a]">
                  <th className="px-5 py-4 font-bold">
                    Khách hàng
                  </th>

                  <th className="px-5 py-4 font-bold">
                    Số điện thoại
                  </th>

                  <th className="px-5 py-4 font-bold">
                    Email
                  </th>

                  <th className="px-5 py-4 text-right font-bold">
                    Tổng chi tiêu
                  </th>

                  <th className="px-5 py-4 text-center font-bold">
                    Thao tác
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#eee5d9]">

                {/* Trạng thái đang tải dữ liệu */}
                {dangTai ? (
                  <tr>
                    <td colSpan="5" className="px-5 py-16 text-center">
                      <FiRefreshCw className="mx-auto animate-spin text-2xl text-[#a67c52]" />

                      <p className="mt-3 text-sm text-[#9b806b]">
                        Đang tải danh sách khách hàng...
                      </p>
                    </td>
                  </tr>

                ) : danhSach.length === 0 ? (

                  /* Trạng thái danh sách trống */
                  <tr>
                    <td colSpan="5" className="px-5 py-16 text-center">
                      <FiUsers className="mx-auto text-4xl text-[#c8a97e]" />

                      <p className="mt-3 font-semibold text-[#5c4033]">
                        Không tìm thấy khách hàng
                      </p>

                      <p className="mt-1 text-sm text-[#9b806b]">
                        Thử thay đổi từ khóa tìm kiếm.
                      </p>
                    </td>
                  </tr>

                ) : (

                  /* Hiển thị từng khách hàng */
                  danhSach.map((kh) => (
                    <tr
                      key={kh.id}
                      className="transition hover:bg-[#fffdf9]"
                    >
                      {/* Thông tin và mã khách hàng */}
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#f1e6d7] font-bold text-[#5c4033]">
                            {kh.ho_ten?.trim()?.charAt(0)?.toUpperCase() || "K"}
                          </div>

                          <div>
                            <p className="font-semibold text-[#5c4033]">
                              {kh.ho_ten}
                            </p>

                            <p className="mt-1 text-xs text-[#a18d79]">
                              Mã khách hàng: KH{String(kh.id).padStart(4, "0")}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Số điện thoại */}
                      <td className="px-5 py-4 text-sm text-[#765943]">
                        {kh.so_dien_thoai || "—"}
                      </td>

                      {/* Email */}
                      <td className="px-5 py-4 text-sm text-[#765943]">
                        {kh.email || "—"}
                      </td>

                      {/* Tổng chi tiêu */}
                      <td className="px-5 py-4 text-right">
                        <span className="font-bold text-[#5c4033]">
                          {dinhDangTien(kh.tong_tien)}
                        </span>
                      </td>

                      {/* Nút xem chi tiết */}
                      <td className="px-5 py-4 text-center">
                        <button
                          onClick={() => xemChiTiet(kh)}
                          className="inline-flex items-center gap-2 rounded-lg border border-[#e8dccb] bg-white px-3 py-2 text-sm font-semibold text-[#5c4033] transition hover:border-[#a67c52] hover:bg-[#f8f1e7]"
                        >
                          <FiEye />
                          Chi tiết
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* ------------------------------------------------
              4.4. ĐIỀU HƯỚNG PHÂN TRANG
          ------------------------------------------------ */}

          <div className="flex flex-col items-center justify-between gap-3 border-t border-[#eadfce] px-5 py-4 sm:flex-row">
            <p className="text-sm text-[#9b806b]">
              Trang{" "}
              <b className="text-[#5c4033]">{trang}</b>
              {" / "}
              <b className="text-[#5c4033]">{tongTrang}</b>
              {" · "}
              {thongKe.tong_khach_hang} khách hàng
            </p>

            <div className="flex items-center gap-2">

              {/* Trang trước */}
              <button
                disabled={trang <= 1 || dangTai}
                onClick={() => setTrang((prev) => Math.max(1, prev - 1))}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#e8dccb] text-[#5c4033] transition hover:bg-[#f8f1e7] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <FiChevronLeft />
              </button>

              {/* Trang hiện tại */}
              <span className="min-w-10 text-center text-sm font-semibold text-[#5c4033]">
                {trang}
              </span>

              {/* Trang tiếp theo */}
              <button
                disabled={trang >= tongTrang || dangTai}
                onClick={() =>
                  setTrang((prev) => Math.min(tongTrang, prev + 1))
                }
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#e8dccb] text-[#5c4033] transition hover:bg-[#f8f1e7] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <FiChevronRight />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ==================================================
          5. MODAL CHI TIẾT KHÁCH HÀNG
      ================================================== */}

      {khachHangChon && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#2d211b]/50 p-3 backdrop-blur-[2px] md:p-6"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) dongChiTiet();
          }}
        >
          <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#eadfce] bg-[#fffaf3] shadow-2xl">

            {/* ------------------------------------------------
                5.1. HEADER MODAL
            ------------------------------------------------ */}

            <div className="flex items-center justify-between border-b border-[#eadfce] bg-[#f8f1e7] px-5 py-4 md:px-6">
              <div>
                <h2 className="text-lg font-bold text-[#5c4033]">
                  Chi tiết khách hàng
                </h2>

                <p className="mt-1 text-xs text-[#9b806b]">
                  Thông tin cá nhân và lịch sử hóa đơn
                </p>
              </div>

              {/* Nút đóng modal */}
              <button
                onClick={dongChiTiet}
                className="flex h-9 w-9 items-center justify-center rounded-full text-[#765943] transition hover:bg-[#eadfce]"
              >
                <FiX size={20} />
              </button>
            </div>

            {/* ------------------------------------------------
                5.2. NỘI DUNG CHI TIẾT KHÁCH HÀNG
            ------------------------------------------------ */}

            <div className="overflow-y-auto p-5 md:p-6">

              {/* Trạng thái đang tải chi tiết */}
              {dangTaiChiTiet ? (
                <div className="py-16 text-center">
                  <FiRefreshCw className="mx-auto animate-spin text-3xl text-[#a67c52]" />

                  <p className="mt-3 text-sm text-[#9b806b]">
                    Đang tải thông tin khách hàng...
                  </p>
                </div>

              ) : chiTiet ? (

                <div className="space-y-6">

                  {/* ------------------------------------------------
                      5.3. THÔNG TIN CÁ NHÂN
                  ------------------------------------------------ */}

                  <div className="rounded-2xl border border-[#eadfce] bg-white p-5">
                    <div className="mb-5 flex items-center gap-4">
                      {/* Ảnh đại diện dạng chữ cái */}
                      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#f1e6d7] text-2xl font-bold text-[#5c4033]">
                        {chiTiet.khach_hang?.ho_ten?.charAt(0)?.toUpperCase() || "K"}
                      </div>

                      <div>
                        <h3 className="text-xl font-bold text-[#5c4033]">
                          {chiTiet.khach_hang?.ho_ten}
                        </h3>

                        <p className="mt-1 text-sm text-[#a67c52]">
                          KH{String(chiTiet.khach_hang?.id).padStart(4, "0")}
                        </p>
                      </div>
                    </div>

                    {/* Các thông tin liên hệ */}
                    <div className="grid gap-4 sm:grid-cols-2">

                      {/* Số điện thoại */}
                      <div className="flex items-center gap-3">
                        <FiPhone className="text-[#a67c52]" />

                        <div>
                          <p className="text-xs text-[#a18d79]">
                            Số điện thoại
                          </p>

                          <p className="mt-1 text-sm font-semibold text-[#5c4033]">
                            {chiTiet.khach_hang?.so_dien_thoai || "—"}
                          </p>
                        </div>
                      </div>

                      {/* Email */}
                      <div className="flex items-center gap-3">
                        <FiMail className="text-[#a67c52]" />

                        <div>
                          <p className="text-xs text-[#a18d79]">
                            Email
                          </p>

                          <p className="mt-1 break-all text-sm font-semibold text-[#5c4033]">
                            {chiTiet.khach_hang?.email || "—"}
                          </p>
                        </div>
                      </div>

                      {/* Ngày đăng ký */}
                      <div className="flex items-center gap-3">
                        <FiCalendar className="text-[#a67c52]" />

                        <div>
                          <p className="text-xs text-[#a18d79]">
                            Ngày đăng ký
                          </p>

                          <p className="mt-1 text-sm font-semibold text-[#5c4033]">
                            {dinhDangNgay(chiTiet.khach_hang?.ngay_tao)}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* ------------------------------------------------
                      5.4. THỐNG KÊ CHI TIÊU KHÁCH HÀNG
                  ------------------------------------------------ */}

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

                    {/* Số hóa đơn đã thanh toán */}
                    <div className="rounded-xl border border-[#eadfce] bg-[#f8f5ef] p-4">
                      <p className="text-sm text-[#9b806b]">
                        Tổng hóa đơn đã thanh toán
                      </p>

                      <p className="mt-2 text-2xl font-bold text-[#5c4033]">
                        {Number(
                          chiTiet.khach_hang?.so_hoa_don || 0
                        ).toLocaleString("vi-VN")}
                      </p>
                    </div>

                    {/* Tổng số tiền đã chi tiêu */}
                    <div className="rounded-xl border border-[#eadfce] bg-[#f8f5ef] p-4">
                      <p className="text-sm text-[#9b806b]">
                        Tổng chi tiêu
                      </p>

                      <p className="mt-2 text-xl font-bold text-[#5c4033]">
                        {dinhDangTien(
                          chiTiet.khach_hang?.tong_tien
                        )}
                      </p>
                    </div>
                  </div>

                  {/* ------------------------------------------------
                      5.5. LỊCH SỬ HÓA ĐƠN
                  ------------------------------------------------ */}

                  <div>
                    <div className="mb-4 flex items-center gap-2">
                      <FiFileText className="text-[#a67c52]" />

                      <h3 className="font-bold text-[#5c4033]">
                        Lịch sử hóa đơn
                      </h3>

                      {/* Tổng số hóa đơn */}
                      <span className="rounded-full bg-[#f1e6d7] px-2 py-1 text-xs font-semibold text-[#5c4033]">
                        {chiTiet.hoa_don?.length || 0}
                      </span>
                    </div>

                    {/* Bảng lịch sử hóa đơn */}
                    <div className="overflow-x-auto rounded-xl border border-[#eadfce]">
                      <table className="w-full min-w-[650px] text-left">
                        <thead>
                          <tr className="bg-[#f8f1e7] text-xs uppercase text-[#806b5a]">
                            <th className="px-4 py-3">
                              Mã hóa đơn
                            </th>

                            <th className="px-4 py-3">
                              Ngày lập
                            </th>

                            <th className="px-4 py-3 text-right">
                              Tổng tiền
                            </th>

                            <th className="px-4 py-3 text-center">
                              Trạng thái
                            </th>
                          </tr>
                        </thead>

                        <tbody className="divide-y divide-[#eee5d9]">

                          {/* Chưa có hóa đơn */}
                          {!chiTiet.hoa_don?.length ? (
                            <tr>
                              <td
                                colSpan="4"
                                className="px-4 py-10 text-center text-sm text-[#9b806b]"
                              >
                                Khách hàng chưa có hóa đơn đã thanh toán.
                              </td>
                            </tr>
                          ) : (

                            /* Hiển thị danh sách hóa đơn */
                            chiTiet.hoa_don.map((hd) => (
                              <tr
                                key={hd.id}
                                className="bg-white transition hover:bg-[#fffdf9]"
                              >
                                {/* Mã hóa đơn */}
                                <td className="px-4 py-3 text-sm font-semibold text-[#5c4033]">
                                  {hd.ma_hoa_don}
                                </td>

                                {/* Ngày lập hóa đơn */}
                                <td className="px-4 py-3 text-sm text-[#765943]">
                                  {dinhDangNgayGio(hd.ngay_lap)}
                                </td>

                                {/* Tổng tiền hóa đơn */}
                                <td className="px-4 py-3 text-right text-sm font-bold text-[#5c4033]">
                                  {dinhDangTien(hd.tong_tien)}
                                </td>

                                {/* Trạng thái thanh toán */}
                                <td className="px-4 py-3 text-center">
                                  <span className="inline-flex rounded-full bg-[#e8f2e7] px-3 py-1 text-xs font-semibold text-[#477448]">
                                    Đã thanh toán
                                  </span>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>

              ) : (

                /* Không tải được dữ liệu chi tiết */
                <p className="py-10 text-center text-sm text-[#9b806b]">
                  Không thể tải dữ liệu khách hàng.
                </p>
              )}
            </div>

            {/* ------------------------------------------------
                5.6. FOOTER MODAL
            ------------------------------------------------ */}

            <div className="flex justify-end border-t border-[#eadfce] bg-white px-5 py-4">
              <button
                onClick={dongChiTiet}
                className="rounded-xl bg-[#5c4033] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#76513f]"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}