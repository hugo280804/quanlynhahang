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

const formatTien = (gia) => Number(gia || 0).toLocaleString("vi-VN") + " đ";

const formatNgay = (ngay) => {
  if (!ngay) return "Chưa có thông tin";
  const date = new Date(ngay);
  if (Number.isNaN(date.getTime())) return String(ngay);
  return date.toLocaleDateString("vi-VN");
};

const layMa = (item) =>
  item.ma_dat_ban ||
  item.ma ||
  item.ma_phieu ||
  (item.id ? `DB${String(item.id).padStart(4, "0")}` : "Đặt bàn");

// Ngày khách chọn nằm trong cột thoi_gian_dat
const layNgay = (item) =>
  item.thoi_gian_dat ||
  item.ngay_dat ||
  item.ngay ||
  item.ngay_dat_ban ||
  item.ngay_tao ||
  item.created_at;

// Giờ khách chọn cũng nằm trong cột thoi_gian_dat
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
  // "18:30:00" -> "18:30"
  return typeof gio === "string" ? gio.slice(0, 5) : gio;
};

const layTrangThai = (item) =>
  item.trang_thai || item.trangThai || item.status || "cho_xac_nhan";

// Database dùng ten_khach và so_nguoi
const layHoTen = (item) =>
  item.ten_khach || item.ho_ten || item.hoTen || item.ten_khach_hang || "";
const laySdt = (item) =>
  item.so_dien_thoai || item.soDienThoai || item.sdt || "";
const laySoKhach = (item) =>
  item.so_nguoi ?? item.so_khach ?? item.soKhach ?? item.so_luong_khach ?? "—";
const layKhuVuc = (item) =>
  item.ten_khu_vuc || item.khu_vuc || item.khuVuc || "Không yêu cầu";
const layGhiChu = (item) => item.ghi_chu || item.ghiChu || "";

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
  return { label: "Chờ xác nhận", className: "bg-amber-100 text-amber-800" };
};
export default function LichSuDatBan() {
  const navigate = useNavigate();

  const [danhSach, setDanhSach] = useState([]);
  const [dangTai, setDangTai] = useState(true);
  const [loi, setLoi] = useState("");
  const [tuKhoa, setTuKhoa] = useState("");
  const [boLoc, setBoLoc] = useState("tat_ca");
  const [dangMo, setDangMo] = useState(null);

const taiLichSu = useCallback(async () => {
  setDangTai(true);
  setLoi("");

  console.log(">>> BẮT ĐẦU gọi layLichSuDatBan");

  try {
    const danhSachDatBan = await layLichSuDatBan();
    console.log("LỊCH SỬ ĐẶT BÀN:", danhSachDatBan);

    setDanhSach(Array.isArray(danhSachDatBan) ? danhSachDatBan : []);
  } catch (error) {
    console.error("Lỗi tải lịch sử đặt bàn:", error.response?.data || error);

    // Chưa đăng nhập hoặc token bị từ chối -> chuyển sang trang đăng nhập
    if (error.code === "NO_TOKEN" || error.response?.status === 401) {
      navigate("/dang-nhap", { state: { from: "/lich-su-dat-ban" } });
      return;
    }

    setLoi(
      error.response?.data?.message ||
        error.message ||
        "Không thể tải lịch sử đặt bàn."
    );
  } finally {
    setDangTai(false);
  }
}, [navigate]);

useEffect(() => {
  taiLichSu();
}, [taiLichSu]);

  const danhSachHienThi = useMemo(() => {
    const tuKhoaChuan = tuKhoa.trim().toLowerCase();

    return danhSach.filter((item) => {
      const ma = layMa(item).toLowerCase();
      const status = String(layTrangThai(item)).toLowerCase();
      const ten = String(layHoTen(item)).toLowerCase();

      const khopTuKhoa =
        !tuKhoaChuan || ma.includes(tuKhoaChuan) || ten.includes(tuKhoaChuan);

      let khopTrangThai = true;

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

      return khopTuKhoa && khopTrangThai;
    });
  }, [danhSach, tuKhoa, boLoc]);

  return (
    <main className="min-h-screen bg-[#f5f1ea] pb-16">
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
        <Link
          to="/tai-khoan"
          className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-[#8b6842] hover:text-[#5c4033]"
        >
          <FiArrowLeft /> Quay lại tài khoản
        </Link>

        <section className="rounded-3xl border border-[#eadfce] bg-[#fffaf3] p-5 shadow-sm md:p-7">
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

          <div className="mb-6 grid gap-3 md:grid-cols-[1fr_220px]">
            <div className="relative">
              <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-[#a18b75]" />
              <input
                value={tuKhoa}
                onChange={(e) => setTuKhoa(e.target.value)}
                placeholder="Tìm theo mã đặt bàn hoặc tên..."
                className="w-full rounded-xl border border-[#e5d8c8] bg-white py-3 pl-11 pr-4 text-sm outline-none focus:border-[#a67c52]"
              />
            </div>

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

          {loi && (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <div className="flex items-start gap-2">
                <FiAlertCircle className="mt-0.5 shrink-0" />
                <span>{loi}</span>
              </div>
              <button
                type="button"
                onClick={taiLichSu}
                className="mt-3 font-semibold underline"
              >
                Thử tải lại
              </button>
            </div>
          )}

          {!loi && dangTai && (
            <div className="py-16 text-center text-[#927d68]">
              <FiRefreshCw className="mx-auto mb-3 animate-spin text-2xl" />
              Đang tải lịch sử đặt bàn...
            </div>
          )}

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

          {!loi && !dangTai && danhSachHienThi.length > 0 && (
            <div className="space-y-4">
              {danhSachHienThi.map((item, index) => {
                const id = item.id ?? item.dat_ban_id ?? index;
                const ma = layMa(item);
                const trangThai = nhanTrangThai(layTrangThai(item));
                const ngay = layNgay(item);
                const moRong = dangMo === id;

                const items = Array.isArray(item.items)
                  ? item.items
                  : Array.isArray(item.chi_tiet)
                    ? item.chi_tiet
                    : Array.isArray(item.mon_an)
                      ? item.mon_an
                      : [];

                // Nếu backend không trả tổng tiền thì tự cộng từ danh sách món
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
                    <div className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-start">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-[#493426]">{ma}</span>
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold ${trangThai.className}`}
                          >
                            {trangThai.label}
                          </span>
                        </div>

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

                      <div className="flex shrink-0 flex-row items-center justify-between gap-4 sm:flex-col sm:items-end">
                        <div className="text-left sm:text-right">
                          <p className="text-xs text-[#927d68]">
                            Tổng tiền dự kiến
                          </p>
                          <p className="mt-1 text-lg font-bold text-[#a67c52]">
                            {formatTien(tongTien)}
                          </p>
                        </div>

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

                    {moRong && (
                      <div className="border-t border-[#eadfce] bg-[#fffaf3] p-5">
                        <h3 className="mb-3 font-bold text-[#493426]">
                          Chi tiết yêu cầu
                        </h3>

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
                                  <span>
                                    {mon.ten_mon ||
                                      mon.ten_mon_an ||
                                      mon.ten_combo ||
                                      mon.ten ||
                                      "Món ăn"}{" "}
                                    × {mon.so_luong ?? mon.quantity ?? 1}
                                  </span>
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