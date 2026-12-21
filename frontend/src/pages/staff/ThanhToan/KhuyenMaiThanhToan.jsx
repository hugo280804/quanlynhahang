
import { FiTag } from "react-icons/fi";

import {
  formatMoney,
  describePromo,
} from "./utils/thanhToanUtils";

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
        <FiTag className="mt-0.5 shrink-0 text-emerald-700" />

        <div className="min-w-0 flex-1">
          <p className="font-semibold text-emerald-900">
            {code}
            {name ? ` · ${name}` : ""}
          </p>

          {rule && (
            <p className="mt-0.5 text-emerald-800">{rule}</p>
          )}

          {description && (
            <p className="mt-0.5 text-xs text-emerald-700">
              {description}
            </p>
          )}

          {note && (
            <p className="mt-1 text-xs italic text-emerald-700">
              {note}
            </p>
          )}
        </div>

        <span className="shrink-0 font-bold text-emerald-800">
          -{formatMoney(saved)}
        </span>
      </div>
    </div>
  );
}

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
      <div className="mb-3 flex items-center gap-2">
        <FiTag className="text-[#9b8069]" />
        <h3 className="font-bold">Khuyến mãi</h3>
      </div>

      {promoLoadError && (
        <p className="mb-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
          {promoLoadError} Bạn vẫn có thể lập hóa đơn không khuyến mãi.
        </p>
      )}

      <label className="mb-2 block text-sm font-medium">
        Chọn chương trình
      </label>

      <select
        value={selectedPromoId}
        onChange={(event) => onSelectPromo(event.target.value)}
        className="w-full rounded-xl border border-[#e4d8ca] bg-white px-3 py-3 text-sm outline-none focus:border-[#a67c52]"
      >
        <option value="">Không áp dụng khuyến mãi</option>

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

      <div className="mt-3 flex gap-2">
        <input
          value={promoCode}
          onChange={(event) => onPromoCodeChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") onApplyPromoCode();
          }}
          placeholder="Hoặc nhập mã khuyến mãi"
          className="min-w-0 flex-1 rounded-xl border border-[#e4d8ca] bg-white px-3 py-3 text-sm uppercase outline-none placeholder:normal-case focus:border-[#a67c52]"
        />

        <button
          type="button"
          onClick={onApplyPromoCode}
          className="shrink-0 rounded-xl border border-[#dfd0bd] bg-white px-4 py-3 text-sm font-semibold text-[#5c4033] transition hover:bg-[#f8f1e7]"
        >
          Áp dụng
        </button>
      </div>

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

      <div className="mt-4 space-y-2 border-t border-dashed border-[#e2d5c7] pt-4 text-sm">
        <div className="flex justify-between gap-4">
          <span className="text-[#8a7767]">Tạm tính</span>
          <span>{formatMoney(orderSubtotal)}</span>
        </div>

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

        <div className="flex justify-between gap-4">
          <span className="text-[#8a7767]">VAT</span>
          <span className="text-[#8a7767]">Theo cài đặt Admin</span>
        </div>

        <div className="flex justify-between gap-4">
          <span className="text-[#8a7767]">Phụ thu</span>
          <span className="text-[#8a7767]">Theo cài đặt Admin</span>
        </div>

        <div className="flex items-center justify-between gap-4 border-t border-dashed border-[#e2d5c7] pt-3">
          <span className="font-bold">Tiền sau giảm giá</span>

          <span className="text-xl font-extrabold text-[#8a603c]">
            {formatMoney(previewAfterDiscount)}
          </span>
        </div>

        <p className="text-[11px] leading-5 text-[#9b8a7b]">
          Đây chưa phải tổng thanh toán cuối cùng. Backend sẽ tự lấy tỷ lệ
          VAT và mức phụ thu hiện tại trong Cài đặt Admin khi lập hóa đơn.
        </p>
      </div>
    </div>
  );
}
