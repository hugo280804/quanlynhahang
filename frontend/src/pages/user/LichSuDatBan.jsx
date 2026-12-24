import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FiCalendar,
  FiClock,
  FiUsers,
  FiMapPin,
  FiSearch,
  FiRefreshCw,
  FiChevronDown,
  FiChevronUp,
  FiClipboard,
  FiArrowLeft,
  FiAlertCircle,
} from "react-icons/fi";

import { layLichSuDatBan } from "../../services/lichSuDatBanService";

// ======================================================
// CÁC HÀM ĐỊNH DẠNG VÀ LẤY DỮ LIỆU ĐẶT BÀN
// ======================================================

// Chuyển giá trị tiền thành chuỗi có dấu phân cách hàng nghìn
// theo định dạng Việt Nam và thêm đơn vị đồng.
const formatTien = (gia) => Number(gia || 0).toLocaleString("vi-VN") + " đ";

// Chuyển ngày thành định dạng ngày/tháng/năm theo Việt Nam.
// Nếu không có ngày thì hiển thị thông báo mặc định.
// Nếu dữ liệu ngày không hợp lệ thì trả về nguyên giá trị ban đầu.
const formatNgay = (ngay) => {
  if (!ngay) return "Chưa có thông tin";
  const date = new Date(ngay);
  if (Number.isNaN(date.getTime())) return String(ngay);
  return date.toLocaleDateString("vi-VN");
};

// Lấy mã đặt bàn từ nhiều tên thuộc tính có thể được backend trả về.
// Nếu không có mã, tạo mã dựa trên id; nếu không có id thì dùng chữ "Đặt bàn".
const layMa = (item) =>
  item.ma_dat_ban ||
  item.ma ||
  item.ma_phieu ||
  (item.id ? `DB${String(item.id).padStart(4, "0")}` : "Đặt bàn");

// Ngày khách chọn thường nằm trong cột thoi_gian_dat.
// Các thuộc tính dự phòng giúp tương thích với nhiều cấu trúc dữ liệu.
const layNgay = (item) =>
  item.thoi_gian_dat ||
  item.ngay_dat ||
  item.ngay ||
  item.ngay_dat_ban ||
  item.ngay_tao ||
  item.created_at;

// Lấy giờ khách chọn.
// Ưu tiên tách giờ và phút từ thoi_gian_dat; nếu không có hoặc không hợp lệ,
// sử dụng các thuộc tính giờ dự phòng. Ví dụ "18:30:00" thành "18:30".
const layGio = (item) => {
  if (item.thoi_gian_dat) {
    const d = new Date(item.thoi_gian_dat);
    if (!Number.isNaN(d.getTime())) {
      return d.toLocaleTimeString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
      });
    }
  }

  const gio = item.gio_dat || item.gio || item.gio_dat_ban || "";
  return typeof gio === "string" ? gio.slice(0, 5) : gio;
};

// Lấy trạng thái đặt bàn từ dữ liệu backend.
// Nếu không có trạng thái thì mặc định là chờ xác nhận.
const layTrangThai = (item) =>
  item.trang_thai || item.trangThai || item.status || "cho_xac_nhan";

// Lấy họ tên khách hàng từ các tên thuộc tính có thể có trong dữ liệu.
const layHoTen = (item) =>
  item.ten_khach || item.ho_ten || item.hoTen || item.ten_khach_hang || "";

// Lấy số điện thoại khách hàng.
const laySdt = (item) =>
  item.so_dien_thoai || item.soDienThoai || item.sdt || "";

// Lấy số lượng khách; toán tử ?? giúp giữ lại giá trị 0 nếu backend trả về.
const laySoKhach = (item) =>
  item.so_nguoi ?? item.so_khach ?? item.soKhach ?? item.so_luong_khach ?? "—";

// Lấy tên khu vực đặt bàn; nếu không có thì hiển thị "Không yêu cầu".
const layKhuVuc = (item) =>
  item.ten_khu_vuc || item.khu_vuc || item.khuVuc || "Không yêu cầu";

// Lấy ghi chú của yêu cầu đặt bàn.
const layGhiChu = (item) => item.ghi_chu || item.ghiChu || "";

// ======================================================
// CHUYỂN MÃ TRẠNG THÁI THÀNH NHÃN HIỂN THỊ
// ======================================================

// Chuẩn hóa trạng thái về chữ thường, sau đó trả về:
// - label: nội dung trạng thái hiển thị.
// - className: các lớp Tailwind tương ứng với màu trạng thái.
const nhanTrangThai = (trangThai) => {
  const status = String(trangThai).toLowerCase();

  if (["da_xac_nhan", "xac_nhan", "confirmed"].includes(status)) {
    return { label: "Đã xác nhận", className: "bg-green-100 text-green-800" };
  }
  if (["da_huy", "huy", "cancelled", "canceled"].includes(status)) {
    return { label: "Đã hủy", className: "bg-red-100 text-red-700" };
  }
  if (["hoan_thanh", "completed"].includes(status)) {
    return { label: "Hoàn thành", className: "bg-blue-100 text-blue-800" };
  }
  if (["tu_choi", "bi_tu_choi", "rejected"].includes(status)) {
    return {
      label: "Không được chấp nhận",
      className: "bg-red-100 text-red-700",
    };
  }

  // Những trạng thái không thuộc các nhóm trên được hiển thị là chờ xác nhận.
  return { label: "Chờ xác nhận", className: "bg-amber-100 text-amber-800" };
};

// ======================================================
// COMPONENT LỊCH SỬ ĐẶT BÀN
// ======================================================

export default function LichSuDatBan() {
  // Hook điều hướng dùng để chuyển khách hàng về trang đăng nhập
  // nếu chưa đăng nhập hoặc token không còn hợp lệ.
  const navigate = useNavigate();

  // ====================================================
  // KHAI BÁO STATE
  // ====================================================

  // Danh sách yêu cầu đặt bàn lấy từ API.
  const [danhSach, setDanhSach] = useState([]);

  // Trạng thái đang tải dữ liệu lịch sử.
  const [dangTai, setDangTai] = useState(true);

  // Nội dung lỗi nếu không tải được dữ liệu.
  const [loi, setLoi] = useState("");

  // Từ khóa tìm kiếm theo mã đặt bàn hoặc tên khách hàng.
  const [tuKhoa, setTuKhoa] = useState("");

  // Trạng thái được chọn trong bộ lọc.
  // Giá trị mặc định "tat_ca" nghĩa là không lọc theo trạng thái.
  const [boLoc, setBoLoc] = useState("tat_ca");

  // Lưu id của yêu cầu đang mở phần chi tiết.
  // null nghĩa là hiện không có yêu cầu nào được mở.
  const [dangMo, setDangMo] = useState(null);

  // ====================================================
  // TẢI LỊCH SỬ ĐẶT BÀN TỪ API
  // ====================================================

  // useCallback giữ tham chiếu hàm ổn định khi navigate không thay đổi,
  // đồng thời cho phép dùng hàm này trong useEffect và nút Làm mới.
  const taiLichSu = useCallback(async () => {
    setDangTai(true);
    setLoi("");

    // Log hỗ trợ kiểm tra quá trình gọi API trong môi trường phát triển.
    console.log(">>> BẮT ĐẦU gọi layLichSuDatBan");

    try {
      // Gọi service lấy danh sách lịch sử đặt bàn của khách hàng.
      const danhSachDatBan = await layLichSuDatBan();
      console.log("LỊCH SỬ ĐẶT BÀN:", danhSachDatBan);

      // Chỉ lưu dữ liệu nếu kết quả là một mảng.
      // Nếu API trả về dữ liệu khác kiểu, dùng mảng rỗng để tránh lỗi render.
      setDanhSach(Array.isArray(danhSachDatBan) ? danhSachDatBan : []);
    } catch (error) {
      // Ghi lỗi chi tiết ra console để hỗ trợ kiểm tra API.
      console.error("Lỗi tải lịch sử đặt bàn:", error.response?.data || error);

      // Nếu chưa đăng nhập hoặc máy chủ trả về HTTP 401,
      // chuyển khách hàng đến trang đăng nhập và lưu đường dẫn quay lại.
      if (error.code === "NO_TOKEN" || error.response?.status === 401) {
        navigate("/dang-nhap", { state: { from: "/lich-su-dat-ban" } });
        return;
      }

      // Ưu tiên thông báo lỗi từ API, sau đó đến lỗi JavaScript.
      // Nếu cả hai không có thì hiển thị thông báo mặc định.
      setLoi(
        error.response?.data?.message ||
          error.message ||
          "Không thể tải lịch sử đặt bàn."
      );
    } finally {
      // Kết thúc trạng thái tải dù API thành công hay thất bại.
      setDangTai(false);
    }
  }, [navigate]);

  // Khi component được hiển thị, tự động tải lịch sử đặt bàn.
  // taiLichSu nằm trong dependency để effect luôn sử dụng đúng hàm hiện tại.
  useEffect(() => {
    taiLichSu();
  }, [taiLichSu]);

  // ====================================================
  // TÌM KIẾM VÀ LỌC DANH SÁCH ĐẶT BÀN
  // ====================================================

  // useMemo chỉ tính lại danh sách hiển thị khi danh sách gốc,
  // từ khóa tìm kiếm hoặc bộ lọc trạng thái thay đổi.
  const danhSachHienThi = useMemo(() => {
    // Xóa khoảng trắng thừa và chuyển từ khóa về chữ thường
    // để việc tìm kiếm không phân biệt chữ hoa/chữ thường.
    const tuKhoaChuan = tuKhoa.trim().toLowerCase();

    return danhSach.filter((item) => {
      // Chuẩn hóa các trường được sử dụng để tìm kiếm và lọc.
      const ma = layMa(item).toLowerCase();
      const status = String(layTrangThai(item)).toLowerCase();
      const ten = String(layHoTen(item)).toLowerCase();

      // Một yêu cầu khớp từ khóa nếu từ khóa rỗng,
      // hoặc xuất hiện trong mã đặt bàn hoặc tên khách hàng.
      const khopTuKhoa =
        !tuKhoaChuan || ma.includes(tuKhoaChuan) || ten.includes(tuKhoaChuan);

      // Mặc định không loại bỏ yêu cầu nào theo trạng thái.
      let khopTrangThai = true;

      // Lọc các trạng thái tương ứng với lựa chọn của người dùng.
      if (boLoc === "cho_xac_nhan") {
        khopTrangThai = [
          "cho_xac_nhan",
          "cho_duyet",
          "pending",
          "cho_xu_ly",
        ].includes(status);
      } else if (boLoc === "da_xac_nhan") {
        khopTrangThai = ["da_xac_nhan", "xac_nhan", "confirmed"].includes(
          status
        );
      } else if (boLoc === "da_huy") {
        khopTrangThai = ["da_huy", "huy", "cancelled", "canceled"].includes(
          status
        );
      } else if (boLoc === "hoan_thanh") {
        khopTrangThai = ["hoan_thanh", "completed"].includes(status);
      }

      // Chỉ hiển thị yêu cầu đồng thời khớp từ khóa và trạng thái.
      return khopTuKhoa && khopTrangThai;
    });
  }, [danhSach, tuKhoa, boLoc]);

  // ====================================================
  // GIAO DIỆN CHÍNH
  // ====================================================

  return (
    <main className="min-h-screen bg-[#f5f1ea] pb-16">
      {/* Phần tiêu đề đầu trang giới thiệu chức năng lịch sử đặt bàn. */}
      <section className="bg-[#5c4033] px-4 py-12 text-center text-[#fffaf3] md:py-16">
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.3em] text-[#c8a97e]">
          Cơm Việt Restaurant
        </p>
        <h1 className="text-3xl font-bold md:text-4xl">Lịch sử đặt bàn</h1>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-[#f5e9d8]">
          Theo dõi các yêu cầu đặt bàn và xem lại thông tin bữa ăn của bạn.
        </p>
      </section>

      <div className="mx-auto max-w-5xl px-4 py-8 md:py-10">
        {/* Liên kết quay lại trang thông tin tài khoản khách hàng. */}
        <Link
          to="/tai-khoan"
          className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-[#8b6842] hover:text-[#5c4033]"
        >
          <FiArrowLeft /> Quay lại tài khoản
        </Link>

        {/* Khung chứa danh sách, tìm kiếm, bộ lọc và trạng thái tải dữ liệu. */}
        <section className="rounded-3xl border border-[#eadfce] bg-[#fffaf3] p-5 shadow-sm md:p-7">
          {/* Tiêu đề danh sách và nút tải lại dữ liệu. */}
          <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-xl font-bold text-[#493426]">
                Các lần đặt bàn của bạn
              </h2>
              <p className="mt-1 text-sm text-[#927d68]">
                {dangTai
                  ? "Đang tải dữ liệu..."
                  : `${danhSachHienThi.length} yêu cầu đặt bàn`}
              </p>
            </div>

            {/* Gọi lại API để cập nhật lịch sử đặt bàn.
                Nút bị vô hiệu hóa khi đang có một yêu cầu tải dữ liệu. */}
            <button
              type="button"
              onClick={taiLichSu}
              disabled={dangTai}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#e5d8c8] px-4 py-2.5 text-sm font-semibold text-[#5c4033] hover:bg-[#f5f1ea] disabled:opacity-50"
            >
              <FiRefreshCw className={dangTai ? "animate-spin" : ""} />
              Làm mới
            </button>
          </div>

          {/* Khu vực tìm kiếm theo mã/tên và lọc theo trạng thái. */}
          <div className="mb-6 grid gap-3 md:grid-cols-[1fr_220px]">
            <div className="relative">
              {/* Biểu tượng tìm kiếm đặt bên trong ô nhập. */}
              <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-[#a18b75]" />
              <input
                value={tuKhoa}
                onChange={(e) => setTuKhoa(e.target.value)}
                placeholder="Tìm theo mã đặt bàn hoặc tên..."
                className="w-full rounded-xl border border-[#e5d8c8] bg-white py-3 pl-11 pr-4 text-sm outline-none focus:border-[#a67c52]"
              />
            </div>

            {/* Bộ lọc trạng thái đặt bàn. */}
            <select
              value={boLoc}
              onChange={(e) => setBoLoc(e.target.value)}
              className="rounded-xl border border-[#e5d8c8] bg-white px-4 py-3 text-sm outline-none focus:border-[#a67c52]"
            >
              <option value="tat_ca">Tất cả trạng thái</option>
              <option value="cho_xac_nhan">Chờ xác nhận</option>
              <option value="da_xac_nhan">Đã xác nhận</option>
              <option value="hoan_thanh">Hoàn thành</option>
              <option value="da_huy">Đã hủy</option>
            </select>
          </div>

          {/* Thông báo lỗi khi không tải được lịch sử đặt bàn. */}
          {loi && (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <div className="flex items-start gap-2">
                <FiAlertCircle className="mt-0.5 shrink-0" />
                <span>{loi}</span>
              </div>

              {/* Cho phép người dùng thử gọi API tải dữ liệu lần nữa. */}
              <button
                type="button"
                onClick={taiLichSu}
                className="mt-3 font-semibold underline"
              >
                Thử tải lại
              </button>
            </div>
          )}

          {/* Hiển thị trạng thái chờ khi đang tải và chưa có lỗi. */}
          {!loi && dangTai && (
            <div className="py-16 text-center text-[#927d68]">
              <FiRefreshCw className="mx-auto mb-3 animate-spin text-2xl" />
              Đang tải lịch sử đặt bàn...
            </div>
          )}

          {/* Trạng thái danh sách rỗng sau khi tải xong và không có lỗi. */}
          {!loi && !dangTai && danhSachHienThi.length === 0 && (
            <div className="rounded-2xl bg-[#f5f1ea] px-5 py-12 text-center">
              <FiClipboard className="mx-auto mb-4 text-4xl text-[#b58e57]" />
              <h3 className="text-lg font-bold text-[#493426]">
                Chưa có lịch sử đặt bàn
              </h3>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#927d68]">
                {danhSach.length
                  ? "Không tìm thấy yêu cầu phù hợp với bộ lọc của bạn."
                  : "Các yêu cầu đặt bàn sau khi gửi thành công sẽ xuất hiện tại đây."}
              </p>

              {/* Chỉ hiển thị nút đặt bàn ngay khi danh sách gốc rỗng.
                  Nếu có dữ liệu nhưng không khớp bộ lọc thì không hiển thị nút này. */}
              {!danhSach.length && (
                <Link
                  to="/dat-ban"
                  className="mt-5 inline-flex items-center justify-center rounded-xl bg-[#a67c52] px-5 py-3 text-sm font-semibold text-white hover:bg-[#8d6540]"
                >
                  Đặt bàn ngay
                </Link>
              )}
            </div>
          )}

          {/* Hiển thị danh sách yêu cầu khi tải xong, không có lỗi và có kết quả. */}
          {!loi && !dangTai && danhSachHienThi.length > 0 && (
            <div className="space-y-4">
              {danhSachHienThi.map((item, index) => {
                // Xác định khóa cho từng yêu cầu đặt bàn.
                const id = item.id ?? item.dat_ban_id ?? index;

                // Lấy mã, nhãn trạng thái và ngày đặt bàn để hiển thị.
                const ma = layMa(item);
                const trangThai = nhanTrangThai(layTrangThai(item));
                const ngay = layNgay(item);

                // Kiểm tra yêu cầu hiện tại có đang mở phần chi tiết hay không.
                const moRong = dangMo === id;

                // Lấy danh sách món từ thuộc tính đầu tiên có kiểu mảng.
                // Hỗ trợ nhiều tên trường dữ liệu có thể được backend trả về.
                const items = Array.isArray(item.items)
                  ? item.items
                  : Array.isArray(item.chi_tiet)
                    ? item.chi_tiet
                    : Array.isArray(item.mon_an)
                      ? item.mon_an
                      : [];

                // Nếu backend không trả tổng tiền, tự tính tổng từ danh sách món.
                // Mỗi món lấy thành tiền nếu có; nếu không thì lấy đơn giá nhân số lượng.
                const tongTienMon = items.reduce(
                  (tong, mon) =>
                    tong +
                    Number(
                      mon.thanh_tien ??
                        Number(mon.gia_ban ?? mon.don_gia ?? 0) *
                          Number(mon.so_luong ?? 1)
                    ),
                  0
                );

                // Ưu tiên tổng tiền do backend cung cấp.
                // Nếu không có, lần lượt dùng tổng tiền dự kiến, tạm tính,
                // cuối cùng mới dùng tổng tiền tự tính từ danh sách món.
                const tongTien =
                  item.tong_tien ??
                  item.tong_tien_du_kien ??
                  item.tam_tinh ??
                  tongTienMon;

                return (
                  <article
                    key={id}
                    className="overflow-hidden rounded-2xl border border-[#eadfce] bg-white"
                  >
                    {/* Phần tóm tắt một yêu cầu đặt bàn. */}
                    <div className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-start">
                      <div className="min-w-0">
                        {/* Mã đặt bàn và nhãn trạng thái. */}
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-[#493426]">{ma}</span>
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold ${trangThai.className}`}
                          >
                            {trangThai.label}
                          </span>
                        </div>

                        {/* Các thông tin chính: ngày, giờ, số khách và khu vực. */}
                        <div className="mt-4 grid gap-3 text-sm text-[#6c5949] sm:grid-cols-2">
                          <p className="flex items-center gap-2">
                            <FiCalendar className="shrink-0 text-[#a67c52]" />
                            {formatNgay(ngay)}
                          </p>
                          <p className="flex items-center gap-2">
                            <FiClock className="shrink-0 text-[#a67c52]" />
                            {layGio(item) || "Chưa có giờ"}
                          </p>
                          <p className="flex items-center gap-2">
                            <FiUsers className="shrink-0 text-[#a67c52]" />
                            {laySoKhach(item)} khách
                          </p>
                          <p className="flex items-center gap-2">
                            <FiMapPin className="shrink-0 text-[#a67c52]" />
                            {layKhuVuc(item)}
                          </p>
                        </div>
                      </div>

                      {/* Tổng tiền dự kiến và nút đóng/mở phần chi tiết. */}
                      <div className="flex shrink-0 flex-row items-center justify-between gap-4 sm:flex-col sm:items-end">
                        <div className="text-left sm:text-right">
                          <p className="text-xs text-[#927d68]">
                            Tổng tiền dự kiến
                          </p>
                          <p className="mt-1 text-lg font-bold text-[#a67c52]">
                            {formatTien(tongTien)}
                          </p>
                        </div>

                        {/* Nhấn để mở hoặc thu gọn thông tin chi tiết của yêu cầu. */}
                        <button
                          type="button"
                          onClick={() => setDangMo(moRong ? null : id)}
                          className="inline-flex items-center gap-2 rounded-xl border border-[#e5d8c8] px-3 py-2 text-sm font-semibold text-[#5c4033] hover:bg-[#f5f1ea]"
                        >
                          Chi tiết
                          {moRong ? <FiChevronUp /> : <FiChevronDown />}
                        </button>
                      </div>
                    </div>

                    {/* Phần chi tiết chỉ được render khi yêu cầu tương ứng đang mở. */}
                    {moRong && (
                      <div className="border-t border-[#eadfce] bg-[#fffaf3] p-5">
                        <h3 className="mb-3 font-bold text-[#493426]">
                          Chi tiết yêu cầu
                        </h3>

                        {/* Thông tin liên hệ và ghi chú của khách hàng. */}
                        <div className="grid gap-3 text-sm sm:grid-cols-2">
                          <p>
                            <span className="text-[#927d68]">Họ tên: </span>
                            {layHoTen(item) || "—"}
                          </p>
                          <p>
                            <span className="text-[#927d68]">Điện thoại: </span>
                            {laySdt(item) || "—"}
                          </p>
                          <p>
                            <span className="text-[#927d68]">Email: </span>
                            {item.email || "—"}
                          </p>
                          <p>
                            <span className="text-[#927d68]">Ghi chú: </span>
                            {layGhiChu(item) || "Không có ghi chú"}
                          </p>
                        </div>

                        {/* Danh sách món đã đặt, nếu API có trả về dữ liệu món. */}
                        {items.length > 0 && (
                          <div className="mt-5">
                            <h4 className="mb-3 text-sm font-bold">
                              Món đã đặt
                            </h4>
                            <div className="space-y-2">
                              {items.map((mon, monIndex) => (
                                <div
                                  key={mon.id ?? mon.mon_an_id ?? monIndex}
                                  className="flex justify-between gap-3 text-sm"
                                >
                                  {/* Tên món và số lượng. Hỗ trợ các tên trường khác nhau. */}
                                  <span>
                                    {mon.ten_mon ||
                                      mon.ten_mon_an ||
                                      mon.ten_combo ||
                                      mon.ten ||
                                      "Món ăn"}{" "}
                                    × {mon.so_luong ?? mon.quantity ?? 1}
                                  </span>

                                  {/* Thành tiền; nếu chưa có thì tính từ đơn giá nhân số lượng. */}
                                  <span className="font-semibold">
                                    {formatTien(
                                      mon.thanh_tien ??
                                        Number(
                                          mon.gia_ban ?? mon.don_gia ?? 0
                                        ) * Number(mon.so_luong ?? 1)
                                    )}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
