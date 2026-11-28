import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FiRefreshCw, FiCheckCircle, FiAlertCircle, FiLoader, FiLogIn, FiLogOut, FiX } from "react-icons/fi";

import bepApi from "../../services/bepApi";
import logo from "../../assets/images.jpg";

import BepSidebar from "./BepSidebar";
import BepToolbar from "./BepToolbar";
import DanhSachTaiBan from "./DanhSachTaiBan";
import DanhSachDatTruoc from "./DanhSachDatTruoc";
import {
  BOOKING_ACTIVE,
  TRANG_THAI,
  TRANG_THAI_HOP_LE,
  getBookingItemId,
  getBookingItemName,
  getBookingItems,
  getBookingKitchenStatus,
  getDateRange,
  getOrderKey,
  groupOrders,
  inDateRange,
  normalizeResponse,
  parseDate,
  unwrapArray,
} from "./bepUtils";

export default function GiaoDienBep() {
  const navigate = useNavigate();

  // Dữ liệu
  const [monBep, setMonBep] = useState([]);
  const [datBanBep, setDatBanBep] = useState([]);
  const [lanCapNhat, setLanCapNhat] = useState(new Date());

  // Trạng thái tải / thông báo
  const [dangTai, setDangTai] = useState(true);
  const [donDangCapNhat, setDonDangCapNhat] = useState("");
  const [loi, setLoi] = useState("");
  const [loiDatBan, setLoiDatBan] = useState("");
  const [thongBao, setThongBao] = useState("");

  // Bộ lọc
  const [mode, setMode] = useState("taiban"); // taiban | dattruoc
  const [tuKhoa, setTuKhoa] = useState("");
  const [datePreset, setDatePreset] = useState("today");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [boLoc, setBoLoc] = useState("all");
  const [sortDir, setSortDir] = useState("asc");

  const daDangNhap = Boolean(sessionStorage.getItem("token"));

  const taiDuLieu = useCallback(async (imLang = false) => {
    if (!imLang) {
      setDangTai(true);
      setLoi("");
      setLoiDatBan("");
    }

    try {
      const response = await bepApi.layDonBep();
      setMonBep(normalizeResponse(response));
      setLanCapNhat(new Date());
    } catch (error) {
      console.error("Lỗi tải dữ liệu bếp:", error);
      setLoi(
        error?.response?.data?.message ||
          error?.response?.data?.error ||
          "Không tải được danh sách món. Hãy kiểm tra kết nối API và đăng nhập nhân viên."
      );
    }

    try {
      const bookingResponse = await bepApi.layDonDatBanBep();
      const list = unwrapArray(bookingResponse)
        .filter((b) => BOOKING_ACTIVE.includes(b.trang_thai))
        .map((b) => ({ ...b, chi_tiet: getBookingItems(b) }))
        .filter((b) => b.chi_tiet.length > 0);
      setDatBanBep(list);
      setLoiDatBan("");
    } catch (error) {
      console.error("Lỗi tải đơn đặt bàn cho bếp:", error);
      setLoiDatBan(
        error?.response?.data?.message ||
          error?.message ||
          "Không tải được danh sách đặt bàn và món khách đã chọn trước."
      );
    } finally {
      setDangTai(false);
    }
  }, []);

  useEffect(() => {
    if (!daDangNhap) {
      setDangTai(false);
      return undefined;
    }
    taiDuLieu();
    const interval = window.setInterval(() => taiDuLieu(true), 10000);
    return () => window.clearInterval(interval);
  }, [daDangNhap, taiDuLieu]);

  /* ---------- Cập nhật trạng thái ---------- */
  // Trả về true nếu thành công, false nếu lỗi
  const capNhatTrangThai = async (mon, trangThaiMoi) => {
    const itemId = Number(mon?._idMon);

    if (!Number.isInteger(itemId) || itemId < 1) {
      setLoi(`Không xác định được ID món "${mon?._tenMon || "không rõ"}".`);
      return false;
    }
    if (!TRANG_THAI_HOP_LE.includes(trangThaiMoi)) {
      setLoi("Trạng thái chế biến không hợp lệ.");
      return false;
    }

    setDonDangCapNhat(getOrderKey(mon));
    setLoi("");
    setThongBao("");

    try {
      const response = await bepApi.capNhatTrangThaiMon(itemId, trangThaiMoi);
      if (response?.success === false) {
        throw new Error(response.message || "Backend không thể cập nhật trạng thái món.");
      }

      setMonBep((current) =>
        current.map((item) => (Number(item._idMon) === itemId ? { ...item, _trangThai: trangThaiMoi } : item))
      );
      setThongBao(
        trangThaiMoi === TRANG_THAI.DANG_LAM
          ? `Đã chuyển "${mon._tenMon}" sang đang chế biến.`
          : `Đã hoàn thành "${mon._tenMon}".`
      );
      return true;
    } catch (error) {
      const data = error?.response?.data;
      console.error("Lỗi cập nhật trạng thái món:", { itemId, trangThaiMoi, status: error?.response?.status, data });
      setLoi(data?.message || data?.error || error.message || "Không cập nhật được trạng thái món.");
      return false;
    } finally {
      setDonDangCapNhat("");
    }
  };

  const capNhatTrangThaiDatTruoc = async (booking, item, trangThaiMoi) => {
    const itemId = getBookingItemId(item);
    if (!itemId) {
      setLoiDatBan("Không xác định được ID chi tiết món đặt trước.");
      return false;
    }

    setDonDangCapNhat(`datban-${booking.id}-${itemId}`);
    setLoi("");
    setLoiDatBan("");
    setThongBao("");

    try {
      await bepApi.capNhatTrangThaiMonDatTruoc(itemId, trangThaiMoi);

      setDatBanBep((current) =>
        current.map((entry) =>
          String(entry.id) !== String(booking.id)
            ? entry
            : {
                ...entry,
                chi_tiet: getBookingItems(entry).map((row) =>
                  String(getBookingItemId(row)) === String(itemId) ? { ...row, trang_thai: trangThaiMoi } : row
                ),
              }
        )
      );

      const ma = booking.ma_dat_ban || booking.id;
      setThongBao(
        trangThaiMoi === TRANG_THAI.DANG_LAM
          ? `Đã bắt đầu chế biến "${getBookingItemName(item)}" cho đơn ${ma}.`
          : `Đã hoàn thành "${getBookingItemName(item)}" cho đơn ${ma}.`
      );
      return true;
    } catch (error) {
      console.error("Lỗi cập nhật món đặt trước:", error);
      setLoiDatBan(
        error?.response?.data?.message ||
          error?.response?.data?.error ||
          "Không cập nhật được trạng thái món đặt trước. Vui lòng thử lại."
      );
      return false;
    } finally {
      setDonDangCapNhat("");
    }
  };

  const dangXuat = () => {
    if (!window.confirm("Bạn có chắc chắn muốn đăng xuất khỏi tài khoản nhân viên?")) return;
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("nhan_vien_id");
    sessionStorage.removeItem("nhan_vien");
    navigate("/login-nhan-vien");
  };

  /* ---------- Lọc dữ liệu ---------- */
  const tuKhoaChuanHoa = tuKhoa.trim().toLocaleLowerCase("vi");
  const range = useMemo(() => getDateRange(datePreset, dateFrom, dateTo), [datePreset, dateFrom, dateTo]);

  // Đơn tại bàn: lọc ngày + từ khóa (chưa lọc trạng thái để đếm cho các nút)
  const monTheoNgay = useMemo(
    () =>
      monBep.filter((mon) => {
        if (!TRANG_THAI_HOP_LE.includes(mon._trangThai)) return false;
        if (!inDateRange(mon._thoiGian, range)) return false;
        if (!tuKhoaChuanHoa) return true;
        return [mon._tenMon, mon._ban, mon._khuVuc, mon._maDon, mon._ghiChu]
          .join(" ")
          .toLocaleLowerCase("vi")
          .includes(tuKhoaChuanHoa);
      }),
    [monBep, range, tuKhoaChuanHoa]
  );
  const donHang = useMemo(() => groupOrders(monTheoNgay, sortDir), [monTheoNgay, sortDir]);

  // Đặt trước: lọc ngày khách đến + từ khóa
  const datTruocTheoNgay = useMemo(
    () =>
      datBanBep.filter((b) => {
        if (!inDateRange(b.thoi_gian_dat, range)) return false;
        if (!tuKhoaChuanHoa) return true;
        return [
          b.ma_dat_ban, b.ten_khach, b.so_dien_thoai, b.ma_ban, b.ten_khu_vuc,
          ...getBookingItems(b).map(getBookingItemName),
        ]
          .join(" ")
          .toLocaleLowerCase("vi")
          .includes(tuKhoaChuanHoa);
      }),
    [datBanBep, range, tuKhoaChuanHoa]
  );

  const datTruocHienThi = useMemo(() => {
    const sign = sortDir === "desc" ? -1 : 1;
    return datTruocTheoNgay
      .filter((b) => boLoc === "all" || getBookingKitchenStatus(b) === boLoc)
      .sort((a, b) => sign * ((parseDate(a.thoi_gian_dat)?.getTime() || 0) - (parseDate(b.thoi_gian_dat)?.getTime() || 0)));
  }, [datTruocTheoNgay, boLoc, sortDir]);

  const statusCounts = useMemo(() => {
    if (mode === "taiban") {
      const count = (s) => monTheoNgay.filter((m) => m._trangThai === s).length;
      return {
        all: monTheoNgay.length,
        [TRANG_THAI.CHO]: count(TRANG_THAI.CHO),
        [TRANG_THAI.DANG_LAM]: count(TRANG_THAI.DANG_LAM),
        [TRANG_THAI.HOAN_THANH]: count(TRANG_THAI.HOAN_THANH),
      };
    }
    const count = (s) => datTruocTheoNgay.filter((b) => getBookingKitchenStatus(b) === s).length;
    return {
      all: datTruocTheoNgay.length,
      [TRANG_THAI.CHO]: count(TRANG_THAI.CHO),
      [TRANG_THAI.DANG_LAM]: count(TRANG_THAI.DANG_LAM),
      [TRANG_THAI.HOAN_THANH]: count(TRANG_THAI.HOAN_THANH),
    };
  }, [mode, monTheoNgay, datTruocTheoNgay]);

  const dangLoc = Boolean(tuKhoa) || datePreset !== "today" || boLoc !== "all";
  const resetLoc = () => {
    setTuKhoa("");
    setDatePreset("today");
    setDateFrom("");
    setDateTo("");
    setBoLoc("all");
  };

  const chonMode = (value) => {
    setMode(value);
    setBoLoc("all");
  };

  /* ---------- Chưa đăng nhập ---------- */
  if (!daDangNhap) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f5f1ea] p-5 text-[#46352b]">
        <div className="w-full max-w-md rounded-2xl border border-[#e9dfd2] bg-white p-8 text-center shadow-sm">
          <h1 className="text-2xl font-bold text-[#5c4033]">Khu vực nhà bếp</h1>
          <p className="mt-3 text-sm leading-6 text-stone-500">
            Đăng nhập tài khoản nhân viên để xem đơn và cập nhật tiến độ chế biến.
          </p>
          <button
            type="button"
            onClick={() => navigate("/login-nhan-vien")}
            className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#5c4033] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#493126]"
          >
            <FiLogIn /> Đăng nhập nhân viên
          </button>
        </div>
      </div>
    );
  }

  const tieuDe = mode === "taiban" ? "Đơn gọi món tại bàn" : "Món khách đặt trước";
  const moTa =
    mode === "taiban"
      ? "Cập nhật tiến độ từng đơn và in phiếu bếp."
      : "Chỉ gồm đơn đã xác nhận. Bếp có thể chế biến trước giờ khách đến.";

  return (
    <div className="min-h-screen bg-[#f5f1ea] text-[#46352b]">
      <div className="flex min-h-screen flex-col md:flex-row">
        <BepSidebar
          logo={logo}
          mode={mode}
          onMode={chonMode}
          onLogout={dangXuat}
          counts={{ taiban: donHang.length, dattruoc: datTruocTheoNgay.length }}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-10 border-b border-[#e7dccd] bg-[#fffaf3]/95 backdrop-blur-md">
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
              <div className="min-w-0">
                <h2 className="truncate text-lg font-bold text-[#5c4033] sm:text-xl">{tieuDe}</h2>
                <p className="mt-0.5 text-xs text-stone-500">{moTa}</p>
              </div>

              <div className="flex items-center gap-3">
                <p className="hidden text-right text-xs text-stone-500 sm:block">
                  Cập nhật lúc{" "}
                  <b className="text-[#5c4033]">{lanCapNhat.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</b>
                  <br />
                  Tự làm mới mỗi 10 giây
                </p>
                <button
                  type="button"
                  onClick={() => taiDuLieu()}
                  disabled={dangTai}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#dfd0bd] bg-white px-3.5 py-2.5 text-sm font-semibold text-[#5c4033] shadow-sm transition hover:bg-[#5c4033] hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <FiRefreshCw size={16} className={dangTai ? "animate-spin" : ""} /> Làm mới
                </button>
                <button
                  type="button"
                  onClick={dangXuat}
                  aria-label="Đăng xuất"
                  className="inline-flex items-center rounded-xl border border-[#ead8d2] bg-white p-2.5 text-[#a34c3c] md:hidden"
                >
                  <FiLogOut size={16} />
                </button>
              </div>
            </div>
          </header>

          <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
            <div className="mx-auto w-full max-w-[1600px] space-y-5">
              {thongBao && (
                <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-emerald-800">
                  <FiCheckCircle className="mt-0.5 shrink-0" size={18} />
                  <p className="flex-1 text-sm font-medium">{thongBao}</p>
                  <button type="button" onClick={() => setThongBao("")} aria-label="Đóng thông báo" className="rounded-md p-1 hover:bg-black/5">
                    <FiX size={16} />
                  </button>
                </div>
              )}

              {loi && (
                <div role="alert" className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-red-700">
                  <FiAlertCircle className="mt-0.5 shrink-0" size={18} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold">Có lỗi xảy ra</p>
                    <p className="mt-1 break-words text-sm">{loi}</p>
                  </div>
                  <button type="button" onClick={() => taiDuLieu()} className="shrink-0 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-sm font-semibold hover:bg-red-100">
                    Thử lại
                  </button>
                </div>
              )}

              <BepToolbar
                tuKhoa={tuKhoa} onTuKhoa={setTuKhoa}
                datePreset={datePreset} onPreset={setDatePreset}
                dateFrom={dateFrom} dateTo={dateTo} onFrom={setDateFrom} onTo={setDateTo}
                boLoc={boLoc} onBoLoc={setBoLoc} statusCounts={statusCounts}
                sortDir={sortDir} onSort={setSortDir}
                dangLoc={dangLoc} onReset={resetLoc}
              />

              {dangTai && monBep.length === 0 && datBanBep.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-[#e9dfd2] bg-white px-5 py-16 text-center shadow-sm">
                  <FiLoader className="animate-spin text-3xl text-[#a67c52]" />
                  <p className="mt-4 font-semibold">Đang tải danh sách món...</p>
                </div>
              ) : mode === "taiban" ? (
                <DanhSachTaiBan donHang={donHang} boLoc={boLoc} donDangCapNhat={donDangCapNhat} onCapNhat={capNhatTrangThai} />
              ) : (
                <DanhSachDatTruoc
                  bookings={datTruocHienThi}
                  loiDatBan={loiDatBan}
                  donDangCapNhat={donDangCapNhat}
                  onCapNhat={capNhatTrangThaiDatTruoc}
                />
              )}
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}