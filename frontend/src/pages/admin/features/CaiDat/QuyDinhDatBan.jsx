
import { FiCalendar, FiSave, FiAlertCircle } from "react-icons/fi";

import {
  inputClass,
  labelClass,
  buttonClass,
  cardClass,
} from "./DungChung/caiDatStyles";

export default function QuyDinhDatBan({
  booking,
  payment,
  updateBooking,
  handleSaveBooking,
  saving,
}) {
  const canhBaoCoc =
    Number(booking.phan_tram_dat_coc) > 0 &&
    !String(payment.so_tai_khoan || "").trim();

  return (
    <div className={cardClass}>
      <h2 className="text-lg font-bold text-[#5c4033]">
        <FiCalendar className="mr-2 inline" />
        Quy định đặt bàn
      </h2>

      <p className="mt-1 text-sm text-[#927d6b]">
        Thiết lập thời gian và điều kiện đặt bàn của khách hàng.
      </p>

      <form onSubmit={handleSaveBooking} className="mt-6 space-y-5">
        <div className="grid gap-5 md:grid-cols-2">
          <div>
            <label className={labelClass}>
              Thời gian giữ bàn (phút)
            </label>
            <input
              type="number"
              min="1"
              required
              className={inputClass}
              value={booking.thoi_gian_giu_ban}
              onChange={(e) =>
                updateBooking("thoi_gian_giu_ban", e.target.value)
              }
            />
          </div>

          <div>
            <label className={labelClass}>
              Thời gian đặt trước (ngày)
            </label>
            <input
              type="number"
              min="0"
              required
              className={inputClass}
              value={booking.thoi_gian_dat_truoc}
              onChange={(e) =>
                updateBooking("thoi_gian_dat_truoc", e.target.value)
              }
            />
          </div>

          <div>
            <label className={labelClass}>
              Số khách tối đa mỗi lượt
            </label>
            <input
              type="number"
              min="1"
              required
              className={inputClass}
              value={booking.so_khach_toi_da}
              onChange={(e) =>
                updateBooking("so_khach_toi_da", e.target.value)
              }
            />
          </div>

          <div>
            <label className={labelClass}>
              Phần trăm đặt cọc (%)
            </label>
            <input
              type="number"
              min="0"
              max="100"
              required
              className={inputClass}
              value={booking.phan_tram_dat_coc}
              onChange={(e) =>
                updateBooking("phan_tram_dat_coc", e.target.value)
              }
            />
          </div>
        </div>

        {canhBaoCoc && (
          <div className="flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-700">
            <FiAlertCircle className="mt-0.5 shrink-0" />
            <p>
              Bạn chưa nhập tài khoản ngân hàng nhận tiền. Hãy cấu hình
              trong mục Thuế và thanh toán.
            </p>
          </div>
        )}


        <div className="flex justify-end border-t border-[#f0e9df] pt-5">
          <button disabled={saving} className={buttonClass}>
            <FiSave />
            {saving ? "Đang lưu..." : "Lưu quy định"}
          </button>
        </div>
      </form>
    </div>
  );
}
