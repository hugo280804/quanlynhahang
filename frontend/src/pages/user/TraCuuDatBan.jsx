
import { useState } from "react";
import { Link } from "react-router-dom";
import {
  FiSearch,
  FiCalendar,
  FiClock,
  FiUsers,
  FiMapPin,
  FiCheckCircle,
  FiAlertCircle,
  FiClipboard,
  FiArrowRight,
  FiPhone,
  FiRefreshCw,
  FiCoffee,
  FiInfo,
  FiChevronDown,
  FiChevronUp,
  FiUser,
  FiMail,
  FiFileText,
  FiPackage,
} from "react-icons/fi";

import {
  traCuuDatBanTheoSoDienThoai,
} from "../../services/lichSuDatBanService";

// ======================================
// HÀM HỖ TRỢ
// ======================================

const dinhDangNgay = (value) => {
  if (!value) return "Chưa có thông tin";

  const date = new Date(String(value).replace(" ", "T"));

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};

const dinhDangGio = (value) => {
  if (!value) return "Chưa có thông tin";

  const match = String(value).match(/[T ](\d{2}):(\d{2})/);

  return match ? `${match[1]}:${match[2]}` : "Chưa có thông tin";
};

const dinhDangTien = (value) => {
  const number = Number(value);

  if (!Number.isFinite(number)) return "0 ₫";

  return number.toLocaleString("vi-VN") + " ₫";
};

const trangThaiDatBan = (status) => {
  const value = String(status || "").toLowerCase();

  const config = {
    cho_xac_nhan: {
      label: "Chờ xác nhận",
      className: "bg-amber-50 text-amber-700 border-amber-200",
      icon: FiClock,
    },
    da_xac_nhan: {
      label: "Đã xác nhận",
      className: "bg-emerald-50 text-emerald-700 border-emerald-200",
      icon: FiCheckCircle,
    },
    da_huy: {
      label: "Đã hủy",
      className: "bg-red-50 text-red-700 border-red-200",
      icon: FiAlertCircle,
    },
    hoan_thanh: {
      label: "Đã hoàn thành",
      className: "bg-blue-50 text-blue-700 border-blue-200",
      icon: FiCheckCircle,
    },
  };

  return config[value] || {
    label: status || "Chưa cập nhật",
    className: "bg-gray-50 text-gray-600 border-gray-200",
    icon: FiInfo,
  };
};

// Lấy danh sách món từ dữ liệu API
const layDanhSachMon = (don) => {
  const danhSach =
    don.chi_tiet_mon ||
    don.danh_sach_mon ||
    don.chi_tiet ||
    don.ds_mon ||
    don.mon_an ||
    don.chi_tiet_dat_ban;

  return Array.isArray(danhSach) ? danhSach : [];
};

// ======================================
// THÀNH PHẦN HIỂN THỊ THÔNG TIN
// ======================================

function ThongTinItem({ icon: Icon, label, value }) {
  return (
    <div className="flex min-w-0 items-start gap-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f5eee3] text-[#9b7543]">
        <Icon size={18} />
      </span>

      <div className="min-w-0">
        <p className="text-xs text-[#968577]">{label}</p>

        <p className="mt-1 break-words text-sm font-semibold text-[#493426]">
          {value || "Chưa có thông tin"}
        </p>
      </div>
    </div>
  );
}

// ======================================
// CHI TIẾT ĐƠN ĐẶT BÀN
// ======================================

function ChiTietDatBan({ don }) {
  const danhSachMon = layDanhSachMon(don);

  const coThongTinKhach =
    don.ho_ten || don.ten_khach || don.so_dien_thoai || don.email;

  const coGhiChu = don.ghi_chu;

  const coTongTien =
    don.tong_tien !== undefined &&
    don.tong_tien !== null;

  return (
    <div className="border-t border-[#eadfce] bg-[#fffdf9] p-5 sm:p-6">
      <h3 className="mb-5 flex items-center gap-2 font-serif text-lg font-bold text-[#493426]">
        <FiClipboard className="text-[#a17c4d]" />
        Chi tiết đơn đặt bàn
      </h3>

      {/* THÔNG TIN KHÁCH HÀNG */}
      <div className="rounded-xl border border-[#eee3d5] bg-white p-4">
        <h4 className="mb-4 text-sm font-bold text-[#765735]">
          Thông tin khách hàng
        </h4>

        {coThongTinKhach ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <ThongTinItem
              icon={FiUser}
              label="Họ và tên"
              value={don.ho_ten || don.ten_khach}
            />

            <ThongTinItem
              icon={FiPhone}
              label="Số điện thoại"
              value={don.so_dien_thoai}
            />

            <ThongTinItem
              icon={FiMail}
              label="Email"
              value={don.email}
            />
          </div>
        ) : (
          <p className="text-sm text-[#968577]">
            API chưa cung cấp thông tin khách hàng chi tiết.
          </p>
        )}
      </div>

      {/* GHI CHÚ */}
      <div className="mt-4 rounded-xl border border-[#eee3d5] bg-white p-4">
        <h4 className="mb-3 flex items-center gap-2 text-sm font-bold text-[#765735]">
          <FiFileText />
          Ghi chú đặt bàn
        </h4>

        <p className="whitespace-pre-wrap text-sm leading-6 text-[#796858]">
          {coGhiChu || "Không có ghi chú."}
        </p>
      </div>

      {/* DANH SÁCH MÓN */}
      <div className="mt-4 rounded-xl border border-[#eee3d5] bg-white p-4">
        <h4 className="mb-4 flex items-center gap-2 text-sm font-bold text-[#765735]">
          <FiPackage />
          Danh sách món ăn / combo
        </h4>

        {danhSachMon.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] text-left text-sm">
              <thead>
                <tr className="border-b border-[#eee3d5] text-xs text-[#968577]">
                  <th className="py-3 pr-3 font-semibold">Tên món</th>
                  <th className="px-3 py-3 text-center font-semibold">SL</th>
                  <th className="px-3 py-3 text-right font-semibold">Đơn giá</th>
                  <th className="py-3 pl-3 text-right font-semibold">Thành tiền</th>
                </tr>
              </thead>

              <tbody>
                {danhSachMon.map((mon, index) => {
                  const soLuong = Number(
                    mon.so_luong || mon.so_luong_dat || 1
                  );

                  const donGia = Number(
                    mon.don_gia || mon.gia || mon.gia_ban || 0
                  );

                  const thanhTien = Number(
                    mon.thanh_tien ?? soLuong * donGia
                  );

                  return (
                    <tr
                      key={mon.id || mon.mon_an_id || index}
                      className="border-b border-[#f2ece3] last:border-0"
                    >
                      <td className="py-3 pr-3 font-medium text-[#493426]">
                        {mon.ten_mon ||
                          mon.ten_mon_an ||
                          mon.ten_combo ||
                          mon.ten ||
                          "Món ăn"}
                      </td>

                      <td className="px-3 py-3 text-center text-[#796858]">
                        {soLuong}
                      </td>

                      <td className="px-3 py-3 text-right text-[#796858]">
                        {dinhDangTien(donGia)}
                      </td>

                      <td className="py-3 pl-3 text-right font-semibold text-[#765735]">
                        {dinhDangTien(thanhTien)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm leading-6 text-[#968577]">
            Đơn này chưa có dữ liệu món ăn/combo trong kết quả tra cứu.
          </p>
        )}

        {coTongTien && (
          <div className="mt-4 flex justify-between border-t border-[#eadfce] pt-4">
            <span className="text-sm font-semibold text-[#796858]">
              Tổng tiền
            </span>

            <span className="text-lg font-bold text-[#765735]">
              {dinhDangTien(don.tong_tien)}
            </span>
          </div>
        )}
      </div>

      <div className="mt-4 flex items-start gap-2 text-xs leading-5 text-[#968577]">
        <FiInfo className="mt-0.5 shrink-0 text-[#b58e57]" />
        Thông tin chi tiết phụ thuộc vào dữ liệu mà máy chủ trả về.
      </div>
    </div>
  );
}

// ======================================
// THẺ ĐƠN ĐẶT BÀN
// ======================================

function DonDatBanCard({ don }) {
  const [moChiTiet, setMoChiTiet] = useState(false);

  const trangThai = trangThaiDatBan(don.trang_thai);
  const StatusIcon = trangThai.icon;

  return (
    <article className="overflow-hidden rounded-2xl border border-[#eadfce] bg-white shadow-[0_8px_30px_rgba(73,52,38,0.06)] transition duration-300 hover:shadow-[0_14px_35px_rgba(73,52,38,0.10)]">

      {/* HEADER */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-dashed border-[#eadfce] bg-gradient-to-r from-[#faf4e9] to-[#fffdf9] px-5 py-4 sm:px-6">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.15em] text-[#a17c4d]">
            Mã đặt bàn
          </p>

          <p className="mt-1 font-serif text-xl font-bold tracking-wide text-[#493426]">
            {don.ma_dat_ban || `#${don.id}`}
          </p>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-2 text-xs font-semibold ${trangThai.className}`}
        >
          <StatusIcon size={14} />
          {trangThai.label}
        </span>
      </div>

      {/* THÔNG TIN TỔNG QUAN */}
      <div className="p-5 sm:p-6">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <ThongTinItem
            icon={FiCalendar}
            label="Ngày đặt bàn"
            value={dinhDangNgay(don.thoi_gian_dat)}
          />

          <ThongTinItem
            icon={FiClock}
            label="Giờ đặt bàn"
            value={dinhDangGio(don.thoi_gian_dat)}
          />

          <ThongTinItem
            icon={FiUsers}
            label="Số lượng khách"
            value={`${don.so_nguoi || 0} người`}
          />

          <ThongTinItem
            icon={FiMapPin}
            label="Khu vực"
            value={don.ten_khu_vuc || "Chưa phân khu vực"}
          />

          <ThongTinItem
            icon={FiCoffee}
            label="Bàn"
            value={don.ma_ban || "Nhà hàng sẽ sắp xếp"}
          />
        </div>
      </div>

      {/* NÚT XEM CHI TIẾT */}
      <div className="border-t border-[#f0e7dc] bg-[#fffdf9] px-5 py-3 sm:px-6">
        <button
          type="button"
          onClick={() => setMoChiTiet((prev) => !prev)}
          className="flex w-full items-center justify-between gap-3 rounded-lg py-2 text-sm font-bold text-[#8b673e] transition hover:text-[#493426]"
        >
          <span className="flex items-center gap-2">
            <FiClipboard size={17} />
            {moChiTiet ? "Thu gọn chi tiết" : "Xem chi tiết đơn đặt bàn"}
          </span>

          {moChiTiet ? (
            <FiChevronUp size={19} />
          ) : (
            <FiChevronDown size={19} />
          )}
        </button>
      </div>

      {/* KHU VỰC CHI TIẾT */}
      {moChiTiet && <ChiTietDatBan don={don} />}

      {/* FOOTER */}
      <div className="flex items-center gap-2 border-t border-[#f0e7dc] bg-[#fffdf9] px-5 py-3.5 text-xs leading-5 text-[#85786a] sm:px-6">
        <FiInfo className="shrink-0 text-[#b58e57]" />
        Vui lòng cung cấp mã đặt bàn khi đến nhà hàng.
      </div>
    </article>
  );
}

// ======================================
// TRANG TRA CỨU ĐẶT BÀN
// ======================================

export default function TraCuuDatBan() {
  const [soDienThoai, setSoDienThoai] = useState("");
  const [danhSachDon, setDanhSachDon] = useState([]);
  const [daTraCuu, setDaTraCuu] = useState(false);
  const [dangTai, setDangTai] = useState(false);
  const [loi, setLoi] = useState("");

  // TRA CỨU
  const handleTraCuu = async (event) => {
    event.preventDefault();

    const phone = soDienThoai.replace(/\D/g, "");

    if (!/^\d{9,11}$/.test(phone)) {
      setLoi("Vui lòng nhập số điện thoại hợp lệ từ 9 đến 11 chữ số.");
      setDanhSachDon([]);
      setDaTraCuu(false);
      return;
    }

    try {
      setDangTai(true);
      setLoi("");
      setDaTraCuu(false);
      setDanhSachDon([]);

      const result =
        await traCuuDatBanTheoSoDienThoai(phone);

      setDanhSachDon(
        Array.isArray(result) ? result : []
      );

      setDaTraCuu(true);
    } catch (error) {
      console.error("Lỗi tra cứu đặt bàn:", error);

      setLoi(
        error.message ||
          error.response?.data?.message ||
          "Không thể tra cứu lúc này. Vui lòng thử lại sau."
      );

      setDaTraCuu(false);
    } finally {
      setDangTai(false);
    }
  };

  // NHẬP LẠI
  const handleNhapLai = () => {
    setSoDienThoai("");
    setDanhSachDon([]);
    setLoi("");
    setDaTraCuu(false);
  };

  return (
    <main className="min-h-screen bg-[#faf7f1] pb-20">

      {/* HERO */}
      <section className="relative overflow-hidden bg-[#493426]">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute -left-20 -top-24 h-72 w-72 rounded-full border-[35px] border-[#d9bd8e]" />

          <div className="absolute -bottom-32 -right-16 h-96 w-96 rounded-full border-[45px] border-[#d9bd8e]" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 py-14 text-center sm:px-8 sm:py-20">
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#d9bd8e]/40 bg-[#d9bd8e]/10 text-[#e4c99c]">
            <FiClipboard size={27} />
          </div>

          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[#d9bd8e]">
            Cơm Việt Restaurant
          </p>

          <h1 className="mt-4 font-serif text-3xl font-bold text-[#fffaf3] sm:text-5xl">
            Tra cứu đặt bàn
          </h1>

          <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-[#e8d9c8] sm:text-base">
            Kiểm tra thông tin đặt bàn của bạn nhanh chóng
            và thuận tiện. Chỉ cần nhập số điện thoại đã
            sử dụng khi đặt bàn.
          </p>

          <div className="mx-auto mt-7 flex items-center justify-center gap-2 text-xs text-[#d9bd8e]">
            <span className="h-px w-10 bg-[#c8a97e]" />
            Tận tâm trong từng trải nghiệm
            <span className="h-px w-10 bg-[#c8a97e]" />
          </div>
        </div>
      </section>

      {/* FORM TRA CỨU */}
      <section className="relative z-10 mx-auto -mt-8 max-w-3xl px-4 sm:px-6">
        <div className="rounded-3xl border border-[#eadfce] bg-white p-5 shadow-[0_18px_50px_rgba(73,52,38,0.10)] sm:p-8">
          <div className="mb-6 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#f5eee3] text-[#9b7543]">
              <FiSearch size={22} />
            </div>

            <h2 className="mt-4 font-serif text-2xl font-bold text-[#493426]">
              Tìm kiếm đơn đặt bàn
            </h2>

            <p className="mt-2 text-sm leading-6 text-[#8a7a6b]">
              Nhập số điện thoại bạn đã cung cấp khi đặt bàn tại Cơm Việt.
            </p>
          </div>

          <form onSubmit={handleTraCuu}>
            <label
              htmlFor="soDienThoai"
              className="mb-2 block text-sm font-semibold text-[#5c4033]"
            >
              Số điện thoại
            </label>

            <div
              className={`flex min-h-[56px] items-center rounded-xl border bg-[#fffdf9] px-4 transition focus-within:border-[#b58e57] focus-within:ring-4 focus-within:ring-[#c8a97e]/15 ${
                loi ? "border-red-300" : "border-[#e6d9c8]"
              }`}
            >
              <FiPhone
                className="shrink-0 text-[#a17c4d]"
                size={19}
              />

              <input
                id="soDienThoai"
                type="tel"
                inputMode="numeric"
                autoComplete="tel"
                placeholder="Ví dụ: 0901234567"
                value={soDienThoai}
                onChange={(event) => {
                  setSoDienThoai(
                    event.target.value.replace(/[^\d\s+()-]/g, "")
                  );
                  setLoi("");
                }}
                className="h-full min-w-0 flex-1 bg-transparent px-3 text-sm font-medium text-[#493426] outline-none placeholder:font-normal placeholder:text-[#b5a99b]"
                maxLength={15}
              />

              {soDienThoai && (
                <button
                  type="button"
                  onClick={handleNhapLai}
                  aria-label="Xóa số điện thoại"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#a18e7d] transition hover:bg-[#f3e8d8] hover:text-[#5c4033]"
                >
                  <FiRefreshCw size={15} />
                </button>
              )}
            </div>

            {loi && (
              <p className="mt-2 flex items-center gap-2 text-xs text-red-600">
                <FiAlertCircle size={14} />
                {loi}
              </p>
            )}

            <button
              type="submit"
              disabled={dangTai}
              className="mt-5 flex h-14 w-full items-center justify-center gap-3 rounded-xl bg-gradient-to-r from-[#6b4a35] via-[#5c4033] to-[#493426] text-sm font-bold tracking-wide text-[#fff5e5] shadow-[0_8px_20px_rgba(73,52,38,0.2)] transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_12px_25px_rgba(73,52,38,0.28)] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {dangTai ? (
                <>
                  <span className="h-5 w-5 animate-spin rounded-full border-2 border-[#fff5e5]/30 border-t-[#fff5e5]" />
                  Đang tìm kiếm...
                </>
              ) : (
                <>
                  <FiSearch size={18} />
                  TRA CỨU ĐẶT BÀN
                  <FiArrowRight size={17} />
                </>
              )}
            </button>
          </form>

          <div className="mt-5 flex items-start gap-3 rounded-xl border border-[#eee2d1] bg-[#faf6ef] p-4">
            <FiInfo
              className="mt-0.5 shrink-0 text-[#a17c4d]"
              size={17}
            />

            <p className="text-xs leading-6 text-[#796858]">
              Sử dụng đúng số điện thoại đã nhập trong đơn đặt bàn.
              Nếu không tìm thấy thông tin, vui lòng kiểm tra lại
              số điện thoại hoặc liên hệ nhà hàng để được hỗ trợ.
            </p>
          </div>
        </div>
      </section>

      {/* KẾT QUẢ TRA CỨU */}
      {daTraCuu && (
        <section className="mx-auto mt-12 max-w-3xl px-4 sm:px-6">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#a17c4d]">
                Kết quả tìm kiếm
              </p>

              <h2 className="mt-2 font-serif text-2xl font-bold text-[#493426]">
                Đơn đặt bàn của bạn
              </h2>
            </div>

            <span className="rounded-full bg-[#f0e5d4] px-4 py-2 text-xs font-semibold text-[#765735]">
              {danhSachDon.length} kết quả
            </span>
          </div>

          {danhSachDon.length > 0 ? (
            <div className="space-y-5">
              {danhSachDon.map((don) => (
                <DonDatBanCard
                  key={don.id || don.ma_dat_ban}
                  don={don}
                />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-[#d9c8b2] bg-white px-5 py-12 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#f8f0e5] text-[#a17c4d]">
                <FiSearch size={27} />
              </div>

              <h3 className="mt-5 font-serif text-xl font-bold text-[#493426]">
                Không tìm thấy đơn đặt bàn
              </h3>

              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#8a7a6b]">
                Không có đơn đặt bàn nào được tìm thấy với
                số điện thoại này. Vui lòng kiểm tra lại
                hoặc liên hệ nhà hàng.
              </p>

              <button
                type="button"
                onClick={handleNhapLai}
                className="mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-full border border-[#c8a97e] px-6 text-sm font-semibold text-[#765735] transition hover:bg-[#f8f0e5]"
              >
                <FiRefreshCw size={15} />
                Thử số điện thoại khác
              </button>
            </div>
          )}
        </section>
      )}

      {/* HỖ TRỢ */}
      <section className="mx-auto mt-14 max-w-3xl px-4 sm:px-6">
        <div className="rounded-2xl bg-gradient-to-r from-[#f1e5d3] to-[#faf5ec] p-6 sm:p-8">
          <div className="flex flex-col items-center justify-between gap-5 text-center sm:flex-row sm:text-left">
            <div>
              <h3 className="font-serif text-xl font-bold text-[#493426]">
                Bạn cần hỗ trợ thêm?
              </h3>

              <p className="mt-2 text-sm leading-6 text-[#796858]">
                Đội ngũ Cơm Việt luôn sẵn sàng hỗ trợ thông tin đặt bàn của bạn.
              </p>
            </div>

            <Link
              to="/lien-he"
              className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-[#5c4033] px-6 text-sm font-semibold text-[#fff5e5] shadow-md transition hover:bg-[#76543e]"
            >
              Liên hệ nhà hàng
              <FiArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
