import { useMemo } from "react";
import { FiCalendar } from "react-icons/fi";

import { formatBookingDate } from "./bepUtils";
import TheDatBanBep from "./TheDatBanBep";

export default function DanhSachDatTruoc({
  bookings = [],
  loiDatBan,
  donDangCapNhat,
  onCapNhat,
}) {
  // Gom đơn đặt trước theo ngày khách đến (giữ thứ tự xuất hiện)
  const nhom = useMemo(() => {
    const map = new Map();

    bookings.forEach((b) => {
      const label = formatBookingDate(b.thoi_gian_dat);

      if (!map.has(label)) map.set(label, []);

      map.get(label).push(b);
    });

    return [...map].map(([label, items]) => ({ label, items }));
  }, [bookings]);

  return (
    <section className="space-y-5">
      {/* Lỗi đặt bàn nếu có */}
      {loiDatBan && (
        <div
          role="alert"
          className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
        >
          {loiDatBan}
        </div>
      )}

      {/* Chỉ hiển thị nhóm có đơn */}
      {nhom.map((g) => (
        <div key={g.label} className="space-y-3">
          <h3 className="flex items-center gap-2 text-sm font-bold capitalize text-[#5c4033]">
            <FiCalendar size={15} />
            {g.label}

            <span className="rounded-full bg-[#f1e5d5] px-2 py-0.5 text-xs text-[#79563d]">
              {g.items.length} đơn
            </span>
          </h3>

          <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-2">
            {g.items.map((booking) => (
              <TheDatBanBep
                key={booking.id}
                booking={booking}
                donDangCapNhat={donDangCapNhat}
                onCapNhat={onCapNhat}
              />
            ))}
          </div>
        </div>
      ))}

      {/* Trạng thái rỗng */}
      {nhom.length === 0 && !loiDatBan && (
        <div className="rounded-2xl border border-[#e9dfd2] bg-white px-5 py-12 text-center shadow-sm">
          <p className="font-semibold text-[#5c4033]">
            Không có đơn đặt trước
          </p>

          <p className="mt-2 text-sm text-stone-500">
            Không tìm thấy đơn nào trong trạng thái hoặc khoảng thời gian đã chọn.
          </p>
        </div>
      )}
    </section>
  );
}