import { FiCalendar, FiPhone, FiUsers, FiCheckCircle, FiPlay, FiCheck, FiLoader } from "react-icons/fi";
import {
  TRANG_THAI,
  formatTime,
  formatBookingDate,
  getBookingItems,
  getBookingItemName,
  getBookingItemId,
} from "./bepUtils";
import { InPhieuDatTruoc } from "./PrintTickets";

const trangThaiMon = (value) => {
  if (value === TRANG_THAI.DANG_LAM) return { label: "Đang chế biến", cls: "bg-blue-100 text-blue-800" };
  if (value === TRANG_THAI.HOAN_THANH) return { label: "Hoàn thành", cls: "bg-emerald-100 text-emerald-800" };
  if (value === "da_chuyen_don") return { label: "Đã chuyển vào đơn bàn", cls: "bg-stone-100 text-stone-700" };
  if (value === "da_huy") return { label: "Đã hủy", cls: "bg-red-100 text-red-800" };
  return { label: "Chờ chế biến", cls: "bg-amber-100 text-amber-800" };
};

export default function TheDatBanBep({ booking, donDangCapNhat, onCapNhat }) {
  const items = getBookingItems(booking);
  const totalQty = items.reduce((sum, item) => sum + Number(item.so_luong || 1), 0);
  const daDen = booking.trang_thai === "hoan_thanh";

  return (
    <article className="overflow-hidden rounded-2xl border border-[#e9dfd2] bg-white shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#eee5da] bg-[#fffaf3] p-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-lg bg-[#5c4033] px-2.5 py-1 text-sm font-bold text-white">
              <FiCalendar size={13} /> {booking.ma_dat_ban || `DB${booking.id}`}
            </span>
            <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${daDen ? "bg-blue-100 text-blue-800" : "bg-emerald-100 text-emerald-800"}`}>
              {daDen ? "Khách đã đến" : "Đã xác nhận"}
            </span>
          </div>
          <p className="mt-2 text-sm font-bold text-[#5c4033]">{booking.ten_khach || "Khách đặt bàn"}</p>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-500">
            <span className="inline-flex items-center gap-1"><FiPhone size={12} /> {booking.so_dien_thoai || "Chưa có SĐT"}</span>
            <span className="inline-flex items-center gap-1"><FiUsers size={12} /> {booking.so_nguoi || 0} khách</span>
          </p>
        </div>
        <div className="rounded-xl border border-[#e9dfd2] bg-white px-3 py-2 text-right">
          <p className="text-[11px] text-stone-500">Giờ khách đến</p>
          <p className="mt-1 text-lg font-bold text-[#8b6345]">{formatTime(booking.thoi_gian_dat)}</p>
        </div>
      </div>

      <div className="space-y-3 p-4">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div className="rounded-xl bg-[#fffdf9] p-3">
            <p className="text-[11px] text-stone-500">Bàn / Khu vực</p>
            <p className="mt-1 font-bold text-[#5c4033]">{booking.ma_ban || "Chưa xếp bàn"}</p>
            <p className="text-xs text-stone-500">{booking.ten_khu_vuc || "Chưa xác định khu vực"}</p>
          </div>
          <div className="rounded-xl bg-[#fffdf9] p-3">
            <p className="text-[11px] text-stone-500">Món đặt trước</p>
            <p className="mt-1 font-bold text-[#5c4033]">{items.length} loại · {totalQty} phần</p>
          </div>
        </div>

        <div className="divide-y divide-[#f0e8de] overflow-hidden rounded-xl border border-[#eee5da]">
          {items.map((item, index) => {
            const itemId = getBookingItemId(item);
            const itemStatus = item.trang_thai || TRANG_THAI.CHO;
            const info = trangThaiMon(itemStatus);
            const isUpdating = donDangCapNhat === `datban-${booking.id}-${itemId}`;
            const canStart = itemStatus === TRANG_THAI.CHO;
            const canFinish = itemStatus === TRANG_THAI.DANG_LAM;

            return (
              <div key={itemId || index} className="flex flex-col gap-3 px-3 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="break-words text-sm font-semibold text-[#5c4033]">{getBookingItemName(item)}</p>
                    <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${info.cls}`}>{info.label}</span>
                  </div>
                  {item.combo_id ? <p className="mt-1 text-[11px] text-[#a67c52]">Combo đặt trước</p> : null}
                  <p className="mt-1 text-xs text-stone-500">Số lượng: <b>{Number(item.so_luong || 1)}</b></p>
                </div>

                {canStart || canFinish ? (
                  <button
                    type="button"
                    disabled={!!donDangCapNhat || !itemId}
                   onClick={() => {
                            console.log("DEBUG MÓN ĐẶT TRƯỚC:", {
                              bookingId: booking?.id,
                              item,
                              itemId: getBookingItemId(item),
                              trangThaiCu: itemStatus,
                              trangThaiMoi: canStart
                                ? TRANG_THAI.DANG_LAM
                                : TRANG_THAI.HOAN_THANH,
                            });

                            onCapNhat(
                              booking,
                              item,
                              canStart ? TRANG_THAI.DANG_LAM : TRANG_THAI.HOAN_THANH
                            );
                          }}
                  className={`inline-flex min-w-[170px] shrink-0 items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-bold text-white transition disabled:cursor-not-allowed disabled:opacity-60 ${canStart ? "bg-blue-600 hover:bg-blue-700" : "bg-emerald-600 hover:bg-emerald-700"}`}
                  >
                    {isUpdating ? <FiLoader className="animate-spin" /> : canStart ? <FiPlay /> : <FiCheck />}
                    {isUpdating ? "Đang lưu..." : canStart ? "Bắt đầu chế biến" : "Hoàn thành món"}
                  </button>
                ) : itemStatus === TRANG_THAI.HOAN_THANH ? (
                  <span className="inline-flex items-center gap-1 rounded-xl bg-emerald-50 px-3 py-2.5 text-xs font-bold text-emerald-700">
                    <FiCheckCircle /> Đã hoàn thành
                  </span>
                ) : null}
              </div>
            );
          })}
        </div>

        {booking.ghi_chu && (
          <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800"><b>Ghi chú:</b> {booking.ghi_chu}</p>
        )}

        <div className="flex justify-end border-t border-dashed border-[#e4d8c8] pt-3">
          <InPhieuDatTruoc booking={booking} />
        </div>
      </div>
    </article>
  );
}