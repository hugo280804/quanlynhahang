import { FiCalendar } from "react-icons/fi";
import { formatBookingDate } from "./bepUtils";
import TheDatBanBep from "./TheDatBanBep";

export default function DanhSachDatTruoc({ bookings, loiDatBan, donDangCapNhat, onCapNhat }) {
  // Gom theo ngày khách đến
  const nhom = [];
  bookings.forEach((b) => {
    const label = formatBookingDate(b.thoi_gian_dat);
    const last = nhom[nhom.length - 1];
    if (last && last.label === label) last.items.push(b);
    else nhom.push({ label, items: [b] });
  });

  return (
    <section className="space-y-5">
      {loiDatBan && (
        <div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">{loiDatBan}</div>
      )}

      {bookings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#e4d8c8] bg-white px-5 py-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f5f1ea] text-[#a67c52]"><FiCalendar size={22} /></div>
          <p className="mt-3 text-sm font-semibold text-stone-600">Không có đơn đặt trước trong bộ lọc này</p>
          <p className="mt-1 text-xs text-stone-400">Đơn đã xác nhận và có món đặt trước sẽ xuất hiện tại đây. Thử đổi ngày hoặc trạng thái.</p>
        </div>
      ) : (
        nhom.map((g) => (
          <div key={g.label} className="space-y-3">
            <h3 className="flex items-center gap-2 text-sm font-bold capitalize text-[#5c4033]">
              <FiCalendar size={15} /> {g.label}
              <span className="rounded-full bg-[#f1e5d5] px-2 py-0.5 text-xs text-[#79563d]">{g.items.length} đơn</span>
            </h3>
            <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-2">
              {g.items.map((booking) => (
                <TheDatBanBep key={booking.id} booking={booking} donDangCapNhat={donDangCapNhat} onCapNhat={onCapNhat} />
              ))}
            </div>
          </div>
        ))
      )}
    </section>
  );
}