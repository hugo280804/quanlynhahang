// ======================================================
// 1. IMPORT THƯ VIỆN VÀ COMPONENT
// ======================================================

import { useMemo } from "react";
import { FiCalendar } from "react-icons/fi";

import { formatBookingDate } from "./bepUtils";
import TheDatBanBep from "./TheDatBanBep";

// ======================================================
// 2. DANH SÁCH ĐƠN ĐẶT BÀN CÓ MÓN ĐẶT TRƯỚC
// ======================================================

export default function DanhSachDatTruoc({
  // Danh sách đơn đặt bàn
  bookings = [],

  // Thông báo lỗi khi tải hoặc xử lý đơn đặt bàn
  loiDatBan,

  // Mã đơn đang được cập nhật
  donDangCapNhat,

  // Hàm cập nhật thông tin hoặc trạng thái đơn
  onCapNhat,
}) {
  // ====================================================
  // 3. NHÓM ĐƠN ĐẶT TRƯỚC THEO NGÀY KHÁCH ĐẾN
  // ====================================================

  // Gom đơn đặt trước theo ngày khách đến,
  // đồng thời giữ nguyên thứ tự xuất hiện trong danh sách.
  const nhom = useMemo(() => {
    const map = new Map();

    bookings.forEach((b) => {
      // Lấy ngày đặt bàn và định dạng để hiển thị.
      const label = formatBookingDate(b.thoi_gian_dat);

      // Khởi tạo nhóm ngày nếu chưa tồn tại.
      if (!map.has(label)) map.set(label, []);

      // Thêm đơn đặt bàn vào nhóm ngày tương ứng.
      map.get(label).push(b);
    });

    // Chuyển Map thành mảng để hiển thị trên giao diện.
    return [...map].map(([label, items]) => ({
      label,
      items,
    }));
  }, [bookings]);

  // ====================================================
  // 4. HIỂN THỊ DANH SÁCH ĐƠN ĐẶT TRƯỚC
  // ====================================================

  return (
    <section className="space-y-5">

      {/* ==================================================
          4.1. THÔNG BÁO LỖI ĐẶT BÀN
      ================================================== */}

      {loiDatBan && (
        <div
          role="alert"
          className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
        >
          {loiDatBan}
        </div>
      )}

      {/* ==================================================
          4.2. DANH SÁCH ĐƠN ĐƯỢC NHÓM THEO NGÀY
      ================================================== */}

      {nhom.map((g) => (
        <div key={g.label} className="space-y-3">

          {/* Tiêu đề ngày và tổng số đơn đặt trước */}
          <h3 className="flex items-center gap-2 text-sm font-bold capitalize text-[#5c4033]">
            <FiCalendar size={15} />
            {g.label}

            <span className="rounded-full bg-[#f1e5d5] px-2 py-0.5 text-xs text-[#79563d]">
              {g.items.length} đơn
            </span>
          </h3>

          {/* Danh sách thẻ đơn đặt bàn trong từng ngày */}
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

      {/* ==================================================
          4.3. TRẠNG THÁI RỖNG KHI KHÔNG CÓ ĐƠN
      ================================================== */}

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