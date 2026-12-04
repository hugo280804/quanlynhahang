
import {
  FiMapPin,
  FiClock,
  FiAlertCircle,
  FiCheckCircle,
  FiPlay,
  FiCheck,
  FiLoader,
} from "react-icons/fi";

import {
  TRANG_THAI,
  formatTime,
  formatElapsed,
} from "./bepUtils";

import { InPhieuBep } from "./PrintTickets";

export default function TheDonBep({
  don,
  dangCapNhat,
  onCapNhat,
}) {
  // Lấy ghi chú chung của khách hàng
  const ghiChuKhachHang =
    don.ghiChu ||
    don._ghiChu ||
    "";

  const trangThaiDon = don.items.every(
    (m) => m._trangThai === TRANG_THAI.HOAN_THANH
  )
    ? TRANG_THAI.HOAN_THANH
    : don.items.some(
        (m) => m._trangThai === TRANG_THAI.DANG_LAM
      )
      ? TRANG_THAI.DANG_LAM
      : TRANG_THAI.CHO;

  // Cập nhật trạng thái từng món
  const chayTuan = async (trangThaiMoi) => {
    for (const mon of don.items) {
      if (mon._trangThai === trangThaiMoi) continue;

      if (
        trangThaiMoi === TRANG_THAI.DANG_LAM &&
        mon._trangThai === TRANG_THAI.HOAN_THANH
      ) {
        continue;
      }

      const ok = await onCapNhat(mon, trangThaiMoi);

      // Dừng nếu một món cập nhật thất bại
      if (!ok) break;
    }
  };

  const badge =
    trangThaiDon === TRANG_THAI.CHO
      ? {
          text: "Chờ làm",
          cls: "bg-amber-100 text-amber-800",
        }
      : trangThaiDon === TRANG_THAI.DANG_LAM
        ? {
            text: "Đang làm",
            cls: "bg-blue-100 text-blue-800",
          }
        : {
            text: "Đã xong",
            cls: "bg-emerald-100 text-emerald-800",
          };

  return (
    <article className="overflow-hidden rounded-2xl border border-[#e9dfd2] bg-white shadow-sm">

      {/* HEADER ĐƠN HÀNG */}
      <div className="flex items-start justify-between gap-3 border-b border-[#eee5da] bg-[#fffaf3] p-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-lg bg-[#5c4033] px-2.5 py-1 text-sm font-bold text-white">
              <FiMapPin size={13} />
              {don.ban}
            </span>

            {don.maDon && (
              <span className="text-xs font-semibold text-stone-500">
                #{don.maDon}
              </span>
            )}
          </div>

          {don.khuVuc && (
            <p className="mt-2 text-xs text-stone-500">
              {don.khuVuc}
            </p>
          )}

          <p className="mt-1 flex items-center gap-1 text-xs text-stone-400">
            <FiClock size={12} />
            {formatTime(don.thoiGian)}

            {formatElapsed(don.thoiGian) && (
              <span>· {formatElapsed(don.thoiGian)}</span>
            )}
          </p>
        </div>

        <span
          className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${badge.cls}`}
        >
          {badge.text}
        </span>
      </div>

      {/* NỘI DUNG ĐƠN HÀNG */}
      <div className="space-y-3 p-4">

        {/* GHI CHÚ CHUNG CỦA KHÁCH HÀNG */}
        {ghiChuKhachHang.trim() && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
            <p className="flex items-center gap-2 text-xs font-extrabold text-amber-800">
              <FiAlertCircle size={14} />
              GHI CHÚ CỦA KHÁCH HÀNG
            </p>

            <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-amber-900">
              {ghiChuKhachHang}
            </p>
          </div>
        )}

        {/* DANH SÁCH MÓN ĂN */}
        {don.items.map((mon, index) => (
          <div
            key={`${mon._idMon ?? mon._tenMon}-${index}`}
            className="rounded-xl border border-[#eee5da] bg-[#fffdf9] p-3"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 gap-3">
                <span className="flex h-8 min-w-8 items-center justify-center rounded-lg bg-[#f1e5d5] px-2 text-sm font-bold text-[#8b6345]">
                  {mon._soLuong}x
                </span>

                <div className="min-w-0">
                  <p className="break-words font-bold text-[#5c4033]">
                    {mon._tenMon}
                  </p>

                  {/* GHI CHÚ RIÊNG CỦA MÓN */}
                  {mon._ghiChu && (
                    <p className="mt-1 rounded-lg bg-rose-50 px-2 py-1.5 text-xs text-rose-700">
                      <FiAlertCircle
                        className="mr-1 inline"
                        size={12}
                      />
                      {mon._ghiChu}
                    </p>
                  )}
                </div>
              </div>

              {mon._trangThai === TRANG_THAI.HOAN_THANH && (
                <FiCheckCircle
                  className="mt-1 shrink-0 text-emerald-500"
                  size={18}
                />
              )}
            </div>
          </div>
        ))}

        {/* NÚT THAO TÁC */}
        <div className="flex flex-wrap gap-2 border-t border-dashed border-[#e4d8c8] pt-3">
          <InPhieuBep don={don} />

          {trangThaiDon === TRANG_THAI.CHO && (
            <button
              type="button"
              onClick={() => chayTuan(TRANG_THAI.DANG_LAM)}
              disabled={dangCapNhat}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-blue-600 px-3 py-2.5 text-sm font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {dangCapNhat ? (
                <FiLoader className="animate-spin" />
              ) : (
                <FiPlay />
              )}
              Bắt đầu chế biến
            </button>
          )}

          {trangThaiDon === TRANG_THAI.DANG_LAM && (
            <button
              type="button"
              onClick={() => chayTuan(TRANG_THAI.HOAN_THANH)}
              disabled={dangCapNhat}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-3 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {dangCapNhat ? (
                <FiLoader className="animate-spin" />
              ) : (
                <FiCheck />
              )}
              Hoàn thành món
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
