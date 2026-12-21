import {
  FiMapPin,
  FiClock,
  FiCheckCircle,
  FiPlay,
  FiCheck,
  FiLoader,
  FiAlertCircle,
} from "react-icons/fi";

import {
  TRANG_THAI,
  formatTime,
  formatElapsed,
} from "./bepUtils";

import { InPhieuBep } from "./PrintTickets";

const trangThaiMon = (value) => {
  if (value === TRANG_THAI.DANG_LAM) {
    return {
      label: "Đang chế biến",
      cls: "bg-blue-100 text-blue-800",
    };
  }

  if (value === TRANG_THAI.HOAN_THANH) {
    return {
      label: "Hoàn thành",
      cls: "bg-emerald-100 text-emerald-800",
    };
  }

  return {
    label: "Chờ chế biến",
    cls: "bg-amber-100 text-amber-800",
  };
};

export default function TheDonBep({
  don,
  dangCapNhat,
  onCapNhat,
}) {
  const items = don.items || [];

  const totalQty = items.reduce(
    (sum, item) => sum + Number(item._soLuong || 1),
    0
  );

  const trangThaiDon = items.every(
    (m) => m._trangThai === TRANG_THAI.HOAN_THANH
  )
    ? TRANG_THAI.HOAN_THANH
    : items.some(
        (m) => m._trangThai === TRANG_THAI.DANG_LAM
      )
      ? TRANG_THAI.DANG_LAM
      : TRANG_THAI.CHO;

const ghiChuKhachHang =
  don.ghiChu ||
  don._ghiChu ||
  don.ghi_chu ||
  don.ghi_chu_don_hang ||
  don.ghi_chu_don ||
  don.items?.find((item) => item._ghiChuDon)?._ghiChuDon ||
  "";
  const chayTuan = async (trangThaiMoi) => {
    for (const mon of items) {
      if (mon._trangThai === trangThaiMoi) continue;

      if (
        trangThaiMoi === TRANG_THAI.DANG_LAM &&
        mon._trangThai === TRANG_THAI.HOAN_THANH
      ) {
        continue;
      }

      const ok = await onCapNhat(mon, trangThaiMoi);

      if (!ok) break;
    }
  };

  const daHoanThanh =
    trangThaiDon === TRANG_THAI.HOAN_THANH;

  return (
    <article className="overflow-hidden rounded-2xl border border-[#e9dfd2] bg-white shadow-sm">

      {/* HEADER - GIỐNG THE DAT BAN */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#eee5da] bg-[#fffaf3] p-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-lg bg-[#5c4033] px-2.5 py-1 text-sm font-bold text-white">
              <FiMapPin size={13} />
              {don.ban}
            </span>

            <span
              className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                daHoanThanh
                  ? "bg-blue-100 text-blue-800"
                  : "bg-emerald-100 text-emerald-800"
              }`}
            >
              {daHoanThanh ? "Đã hoàn thành" : "Đang phục vụ"}
            </span>
          </div>

          <p className="mt-2 text-sm font-bold text-[#5c4033]">
            {don.maDon || "Đơn gọi món"}
          </p>

          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-500">
            <span className="inline-flex items-center gap-1">
              <FiClock size={12} />
              {formatTime(don.thoiGian)}
            </span>

            {formatElapsed(don.thoiGian) && (
              <span>· {formatElapsed(don.thoiGian)}</span>
            )}
          </p>
        </div>

        <div className="rounded-xl border border-[#e9dfd2] bg-white px-3 py-2 text-right">
          <p className="text-[11px] text-stone-500">
            Trạng thái chế biến
          </p>

          <p className="mt-1 text-lg font-bold text-[#8b6345]">
            {daHoanThanh
              ? "Hoàn thành"
              : trangThaiDon === TRANG_THAI.DANG_LAM
                ? "Đang làm"
                : "Chờ làm"}
          </p>
        </div>
      </div>

      {/* NỘI DUNG - GIỐNG THE DAT BAN */}
      <div className="space-y-3 p-4">

        {/* THÔNG TIN ĐƠN */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div className="rounded-xl bg-[#fffdf9] p-3">
            <p className="text-[11px] text-stone-500">
              Bàn / Khu vực
            </p>

            <p className="mt-1 font-bold text-[#5c4033]">
              {don.ban || "Chưa xếp bàn"}
            </p>

            <p className="text-xs text-stone-500">
              {don.khuVuc || "Chưa xác định khu vực"}
            </p>
          </div>

          <div className="rounded-xl bg-[#fffdf9] p-3">
            <p className="text-[11px] text-stone-500">
              Món trong đơn
            </p>

            <p className="mt-1 font-bold text-[#5c4033]">
              {items.length} loại · {totalQty} phần
            </p>
          </div>
        </div>

        {/* DANH SÁCH MÓN - GIỐNG THE DAT BAN */}
        <div className="divide-y divide-[#f0e8de] overflow-hidden rounded-xl border border-[#eee5da]">
          {items.map((mon, index) => {
            const itemStatus =
              mon._trangThai || TRANG_THAI.CHO;

            const info = trangThaiMon(itemStatus);

            const canStart =
              itemStatus === TRANG_THAI.CHO;

            const canFinish =
              itemStatus === TRANG_THAI.DANG_LAM;

            const isUpdating = !!dangCapNhat;

            return (
              <div
                key={`${mon._idMon ?? mon._tenMon}-${index}`}
                className="flex flex-col gap-3 px-3 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="break-words text-sm font-semibold text-[#5c4033]">
                      {mon._tenMon}
                    </p>

                    <span
                      className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${info.cls}`}
                    >
                      {info.label}
                    </span>
                  </div>

                  <p className="mt-1 text-xs text-stone-500">
                    Số lượng: <b>{Number(mon._soLuong || 1)}</b>
                  </p>

                  {mon._ghiChu && (
                    <p className="mt-1 rounded-lg bg-rose-50 px-2 py-1.5 text-xs text-rose-700">
                      <FiAlertCircle className="mr-1 inline" size={12} />
                      {mon._ghiChu}
                    </p>
                  )}
                </div>

                {canStart || canFinish ? (
                  <button
                    type="button"
                    disabled={isUpdating}
                    onClick={() =>
                      onCapNhat(
                        mon,
                        canStart
                          ? TRANG_THAI.DANG_LAM
                          : TRANG_THAI.HOAN_THANH
                      )
                    }
                    className={`inline-flex min-w-[170px] shrink-0 items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-bold text-white transition disabled:cursor-not-allowed disabled:opacity-60 ${
                      canStart
                        ? "bg-blue-600 hover:bg-blue-700"
                        : "bg-emerald-600 hover:bg-emerald-700"
                    }`}
                  >
                    {isUpdating ? (
                      <FiLoader className="animate-spin" />
                    ) : canStart ? (
                      <FiPlay />
                    ) : (
                      <FiCheck />
                    )}

                    {isUpdating
                      ? "Đang lưu..."
                      : canStart
                        ? "Bắt đầu chế biến"
                        : "Hoàn thành món"}
                  </button>
                ) : itemStatus === TRANG_THAI.HOAN_THANH ? (
                  <span className="inline-flex items-center gap-1 rounded-xl bg-emerald-50 px-3 py-2.5 text-xs font-bold text-emerald-700">
                    <FiCheckCircle />
                    Đã hoàn thành
                  </span>
                ) : null}
              </div>
            );
          })}
        </div>

        {/* GHI CHÚ CHUNG */}
        {ghiChuKhachHang && (
          <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800">
            <b>Ghi chú:</b> {ghiChuKhachHang}
          </p>
        )}

        {/* IN PHIẾU - GIỐNG THE DAT BAN */}
        <div className="flex justify-end border-t border-dashed border-[#e4d8c8] pt-3">
          <InPhieuBep don={don} />
        </div>
      </div>
    </article>
  );
}

