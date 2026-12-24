import { FiTag } from "react-icons/fi";

import {
  formatMoney,
  describePromo,
} from "./utils/thanhToanUtils";

// ======================================================
// THÔNG TIN KHUYẾN MÃI ĐÃ ÁP DỤNG
// Hiển thị mã, tên, điều kiện và số tiền được giảm.
// ======================================================

export function PromoInfo({
  code,
  name,
  description,
  rule,
  note,
  saved,
}) {
  return (
    <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm">
      <div className="flex items-start gap-2">
        {/* Biểu tượng khuyến mãi */}
        <FiTag className="mt-0.5 shrink-0 text-emerald-700" />

        <div className="min-w-0 flex-1">
          {/* Mã và tên chương trình khuyến mãi */}
          <p className="font-semibold text-emerald-900">
            {code}
            {name ? ` · ${name}` : ""}
          </p>

          {/* Điều kiện áp dụng khuyến mãi */}
          {rule && (
            <p className="mt-0.5 text-emerald-800">{rule}</p>
          )}

          {/* Mô tả chương trình khuyến mãi */}
          {description && (
            <p className="mt-0.5 text-xs text-emerald-700">
              {description}
            </p>
          )}

          {/* Ghi chú bổ sung về mức giảm */}
          {note && (
            <p className="mt-1 text-xs italic text-emerald-700">
              {note}
            </p>
          )}
        </div>

        {/* Số tiền được giảm */}
        <span className="shrink-0 font-bold text-emerald-800">
          -{formatMoney(saved)}
        </span>
      </div>
    </div>
  );
}

// ======================================================
// KHUYẾN MÃI THANH TOÁN
// Cho phép chọn chương trình, nhập mã và xem trước số tiền
// được giảm trước khi lập hóa đơn.
// ======================================================

export default function KhuyenMaiThanhToan({
  promos,
  promoOptions,
  promoLoadError,
  selectedPromoId,
  promoCode,
  promoMessage,
  appliedPromo,
  orderSubtotal,
  previewDiscount,
  previewAfterDiscount,
  onSelectPromo,
  onPromoCodeChange,
  onApplyPromoCode,
}) {
  return (
    <div className="mt-5 rounded-xl border border-[#e9dfd3] p-4">
      {/* Tiêu đề khu vực khuyến mãi */}
      <div className="mb-3 flex items-center gap-2">
        <FiTag className="text-[#9b8069]" />
        <h3 className="font-bold">Khuyến mãi</h3>
      </div>

      {/* Thông báo khi không tải được danh sách khuyến mãi */}
      {promoLoadError && (
        <p className="mb-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
          {promoLoadError} Bạn vẫn có thể lập hóa đơn không khuyến mãi.
        </p>
      )}

      {/* Chọn chương trình khuyến mãi từ danh sách */}
      <label className="mb-2 block text-sm font-medium">
        Chọn chương trình
      </label>

      <select
        value={selectedPromoId}
        onChange={(event) => onSelectPromo(event.target.value)}
        className="w-full rounded-xl border border-[#e4d8ca] bg-white px-3 py-3 text-sm outline-none focus:border-[#a67c52]"
      >
        <option value="">Không áp dụng khuyến mãi</option>

        {/* Hiển thị các chương trình và điều kiện áp dụng */}
        {promoOptions.map(({ promo, ev }) => (
          <option
            key={promo.id}
            value={String(promo.id)}
            disabled={!ev.ok}
          >
            {promo.ma} · {describePromo(promo)}
            {ev.ok
              ? ` → -${formatMoney(ev.discount)}`
              : ` (cần đơn từ ${formatMoney(promo.don_toi_thieu)})`}
          </option>
        ))}
      </select>

      {/* Nhập mã khuyến mãi thủ công */}
      <div className="mt-3 flex gap-2">
        <input
          value={promoCode}
          onChange={(event) => onPromoCodeChange(event.target.value)}
          onKeyDown={(event) => {
            // Cho phép nhấn Enter để áp dụng mã khuyến mãi
            if (event.key === "Enter") onApplyPromoCode();
          }}
          placeholder="Hoặc nhập mã khuyến mãi"
          className="min-w-0 flex-1 rounded-xl border border-[#e4d8ca] bg-white px-3 py-3 text-sm uppercase outline-none placeholder:normal-case focus:border-[#a67c52]"
        />

        {/* Kiểm tra và áp dụng mã khuyến mãi */}
        <button
          type="button"
          onClick={onApplyPromoCode}
          className="shrink-0 rounded-xl border border-[#dfd0bd] bg-white px-4 py-3 text-sm font-semibold text-[#5c4033] transition hover:bg-[#f8f1e7]"
        >
          Áp dụng
        </button>
      </div>

      {/* Hiển thị kết quả áp dụng mã: thành công, thông tin hoặc lỗi */}
      {promoMessage && (
        <p
          className={`mt-3 rounded-lg px-3 py-2 text-xs font-medium ${
            promoMessage.type === "success"
              ? "bg-emerald-50 text-emerald-800"
              : promoMessage.type === "info"
                ? "bg-blue-50 text-blue-800"
                : "bg-red-50 text-red-700"
          }`}
        >
          {promoMessage.text}
        </p>
      )}

      {/* Hiển thị thông tin chương trình đã áp dụng và số tiền giảm */}
      {appliedPromo && previewDiscount > 0 && (
        <div className="mt-3">
          <PromoInfo
            code={appliedPromo.promo.ma}
            name={appliedPromo.promo.ten}
            description={appliedPromo.promo.mo_ta}
            rule={`${describePromo(appliedPromo.promo)}${
              Number(appliedPromo.promo.don_toi_thieu) > 0
                ? ` · cho hóa đơn từ ${formatMoney(
                    appliedPromo.promo.don_toi_thieu
                  )}`
                : ""
            }`}
            note={
              // Thông báo khi chương trình giảm theo phần trăm
              // đã đạt mức giảm tối đa được quy định.
              appliedPromo.promo.loai_giam === "phan_tram" &&
              Number(appliedPromo.promo.giam_toi_da) > 0 &&
              previewDiscount >=
                Number(appliedPromo.promo.giam_toi_da)
                ? "Đã đạt mức giảm tối đa của chương trình."
                : ""
            }
            saved={previewDiscount}
          />
        </div>
      )}

      {/* ==================================================
          TỔNG KẾT GIÁ TRỊ ĐƠN HÀNG
          Hiển thị tạm tính, giảm giá và tiền sau giảm giá.
          ================================================== */}
      <div className="mt-4 space-y-2 border-t border-dashed border-[#e2d5c7] pt-4 text-sm">
        {/* Tổng tiền hàng trước khi áp dụng khuyến mãi */}
        <div className="flex justify-between gap-4">
          <span className="text-[#8a7767]">Tạm tính</span>
          <span>{formatMoney(orderSubtotal)}</span>
        </div>

        {/* Số tiền được giảm từ chương trình khuyến mãi */}
        {previewDiscount > 0 && (
          <div className="flex justify-between gap-4">
            <span className="text-[#8a7767]">
              Giảm giá
              {appliedPromo ? ` (${appliedPromo.promo.ma})` : ""}
            </span>

            <span className="font-semibold text-emerald-700">
              -{formatMoney(previewDiscount)}
            </span>
          </div>
        )}

        {/* Thông tin VAT được cấu hình trong Admin */}
        <div className="flex justify-between gap-4">
          <span className="text-[#8a7767]">VAT</span>
          <span className="text-[#8a7767]">Theo cài đặt Admin</span>
        </div>

        {/* Thông tin phụ thu được cấu hình trong Admin */}
        <div className="flex justify-between gap-4">
          <span className="text-[#8a7767]">Phụ thu</span>
          <span className="text-[#8a7767]">Theo cài đặt Admin</span>
        </div>

        {/* Thành tiền sau khi trừ khuyến mãi */}
        <div className="flex items-center justify-between gap-4 border-t border-dashed border-[#e2d5c7] pt-3">
          <span className="font-bold">Tiền sau giảm giá</span>

          <span className="text-xl font-extrabold text-[#8a603c]">
            {formatMoney(previewAfterDiscount)}
          </span>
        </div>

        {/* Giải thích việc tính VAT và phụ thu ở phía Backend */}
        <p className="text-[11px] leading-5 text-[#9b8a7b]">
          Đây chưa phải tổng thanh toán cuối cùng. Backend sẽ tự lấy tỷ lệ
          VAT và mức phụ thu hiện tại trong Cài đặt Admin khi lập hóa đơn.
        </p>
      </div>
    </div>
  );
}