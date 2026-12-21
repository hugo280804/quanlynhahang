import {
  FiFileText,
  FiAlertCircle,
  FiPlus,
  FiRefreshCw,
  FiDollarSign,
  FiCreditCard,
  FiCheckCircle,
  FiPrinter,
  FiPhone,
  FiGift,
} from "react-icons/fi";

import {
  formatMoney,
  formatDate,
  invoicePromoInfo,
  printInvoice,
} from "./utils/thanhToanUtils";

import KhuyenMaiThanhToan, {
  PromoInfo,
} from "./KhuyenMaiThanhToan";

export default function ChiTietThanhToan(props) {
  const {
    selectedRow,
    selectedOrder,
    selectedInvoice,
    items,
    creatingId,
    onCreateInvoice,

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

    booking,
    bookingLoading,
    bookingLinked,
    bookingDeposit,
    bookingDepositPending,
    applyDeposit,
    setApplyDeposit,
    depositUsed,
    depositExcess,
    amountDue,
    total,

    customerName,
    setCustomerName,
    customerPhone,
    setCustomerPhone,

    // Kiểm tra khuyến mãi khách hàng
    onCheckCustomerPromotion,
    checkingCustomerPromotion,
    customerPromotionResult,
    customerPromotionError,

    method,
    setMethod,
    customerMoney,
    setCustomerMoney,
    moneyReceived,
    change,

    bankInfo,
    bankConfigured,
    qrUrl,
    qrError,
    setQrError,
    transferContent,

    paying,
    onPay,
    restaurantInfo,
    lastReceipt,
} = props;

  if (!selectedRow) {
    return (
      <div className="flex min-h-80 flex-col items-center justify-center rounded-2xl border border-dashed border-[#d9c8b6] bg-white p-8 text-center">
        <FiFileText className="text-5xl text-[#c9b8a5]" />

        <h2 className="mt-4 text-lg font-bold">
          Chọn đơn hoặc hóa đơn
        </h2>

        <p className="mt-2 text-sm text-[#8a7767]">
          Chọn một dòng ở danh sách bên trái để xem thông tin và thao tác.
        </p>
      </div>
    );
  }

  if (selectedOrder) {
    return (
      <div className="rounded-2xl border border-[#e9dfd3] bg-white p-5 shadow-sm md:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#eee5db] pb-5">
          <div>
            <p className="text-sm text-[#8a7767]">
              Đơn chưa lập hóa đơn
            </p>

            <h2 className="mt-1 text-xl font-bold">
              {selectedOrder.ma_don || `Đơn #${selectedOrder.id}`}
            </h2>

            <p className="mt-2 text-sm text-[#8a7767]">
              Bàn {selectedOrder.ma_ban || "—"}
              {selectedOrder.ten_khu_vuc
                ? ` · ${selectedOrder.ten_khu_vuc}`
                : ""}
            </p>

            <p className="mt-1 text-sm text-[#8a7767]">
              Mở lúc: {formatDate(selectedOrder.gio_mo)}
            </p>
          </div>

          <span className="rounded-full bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800">
            Chưa lập hóa đơn
          </span>
        </div>

        <div className="mt-5 rounded-xl bg-[#fcfaf7] p-5">
          <p className="text-sm text-[#8a7767]">
            Tạm tính đơn gọi món
          </p>

          <p className="mt-2 text-3xl font-extrabold text-[#805d3e]">
            {formatMoney(selectedOrder.tam_tinh)}
          </p>

          <p className="mt-2 text-sm text-[#8a7767]">
            {Number(selectedOrder.so_loai_mon || 0)} dòng món trong đơn.
          </p>
        </div>

        <KhuyenMaiThanhToan
          promos={promos}
          promoOptions={promoOptions}
          promoLoadError={promoLoadError}
          selectedPromoId={selectedPromoId}
          promoCode={promoCode}
          promoMessage={promoMessage}
          appliedPromo={appliedPromo}
          orderSubtotal={orderSubtotal}
          previewDiscount={previewDiscount}
          previewAfterDiscount={previewAfterDiscount}
          onSelectPromo={onSelectPromo}
          onPromoCodeChange={onPromoCodeChange}
          onApplyPromoCode={onApplyPromoCode}
        />

        <div className="mt-5 rounded-xl border border-[#e9dfd3] p-4">
          <div className="flex items-start gap-3">
            <FiAlertCircle className="mt-0.5 shrink-0 text-[#9b8069]" />

            <p className="text-sm leading-6 text-[#806b58]">
              Khi lập hóa đơn, hệ thống sẽ lấy các món chưa bị hủy,
              trừ khuyến mãi đã chọn, tính VAT theo Cài đặt Admin
              và cộng phụ thu theo cấu hình trong Cài đặt Admin.
              Hóa đơn sẽ được đưa vào trạng thái chờ thanh toán.
              Nếu bàn có đặt cọc, tiền cọc sẽ được trừ ở bước thanh toán.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onCreateInvoice(selectedOrder)}
          disabled={creatingId !== null}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#805d3e] px-4 py-3.5 font-bold text-white transition hover:bg-[#69472e] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {creatingId === selectedOrder.id ? (
            <FiRefreshCw className="animate-spin" />
          ) : (
            <FiPlus />
          )}

          {creatingId === selectedOrder.id
            ? "Đang lập hóa đơn..."
            : "Xác nhận lập hóa đơn"}
        </button>
      </div>
    );
  }

  if (!selectedInvoice) return null;

  const promoInfo = invoicePromoInfo(selectedInvoice);

  // Hỗ trợ cả trường hợp API trả về data lồng bên trong
  const promotion = customerPromotionResult?.data ||
    customerPromotionResult;

  const promotionEligible =
    promotion?.du_dieu_kien === true ||
    promotion?.duDieuKien === true ||
    promotion?.hop_le === true;

  return (
    <>
      <div className="rounded-2xl border border-[#e9dfd3] bg-white p-5 shadow-sm md:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#eee5db] pb-5">
          <div>
            <p className="text-sm text-[#8a7767]">Mã hóa đơn</p>

            <h2 className="mt-1 break-all text-xl font-bold">
              {selectedInvoice.ma_hoa_don ||
                `HD${selectedInvoice.id}`}
            </h2>

            <p className="mt-2 text-sm text-[#8a7767]">
              Lập lúc: {formatDate(selectedInvoice.ngay_lap)}
            </p>

            <p className="mt-1 text-sm text-[#8a7767]">
              Đơn gọi món #{selectedInvoice.don_goi_mon_id}
            </p>

            {selectedInvoice.ma_ban && (
              <p className="mt-1 text-sm text-[#8a7767]">
                Bàn {selectedInvoice.ma_ban}
                {selectedInvoice.ten_khu_vuc
                  ? ` · ${selectedInvoice.ten_khu_vuc}`
                  : ""}
              </p>
            )}
          </div>

          <span className="rounded-full bg-blue-50 px-3 py-2 text-xs font-bold text-blue-800">
            Chờ thanh toán
          </span>
        </div>

        <div className="mt-5">
          <h3 className="mb-4 font-bold">Chi tiết món ăn</h3>

          {items.length === 0 ? (
            <div className="rounded-xl bg-amber-50 p-4 text-sm text-amber-800">
              Hóa đơn chưa có chi tiết món trong hoa_don_chi_tiet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-left text-sm">
                <thead>
                  <tr className="border-b border-[#eee5db] text-xs text-[#8a7767]">
                    <th className="py-3 pr-3 font-semibold">Tên món</th>
                    <th className="px-3 py-3 text-center font-semibold">SL</th>
                    <th className="px-3 py-3 text-right font-semibold">
                      Đơn giá
                    </th>
                    <th className="py-3 pl-3 text-right font-semibold">
                      Thành tiền
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {items.map((item) => (
                    <tr
                      key={item.id}
                      className="border-b border-[#f2ece5] last:border-0"
                    >
                      <td className="py-4 pr-3 font-medium">
                        {item.ten_hien_thi ||
                          item.ten_mon ||
                          item.ten_combo ||
                          `Chi tiết #${item.chi_tiet_goi_mon_id}`}
                      </td>

                      <td className="px-3 py-4 text-center">
                        {item.so_luong}
                      </td>

                      <td className="px-3 py-4 text-right">
                        {formatMoney(item.don_gia)}
                      </td>

                      <td className="py-4 pl-3 text-right font-semibold">
                        {formatMoney(
                          item.thanh_tien ??
                            Number(item.so_luong || 0) *
                              Number(item.don_gia || 0)
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        {/* THÔNG TIN THANH TOÁN */}
        <div className="rounded-2xl border border-[#e9dfd3] bg-white p-5 shadow-sm">
          <h3 className="mb-4 font-bold">Thông tin thanh toán</h3>

          <div className="space-y-3 text-sm">
            {promoInfo && Number(selectedInvoice.tien_giam || 0) > 0 && (
              <PromoInfo {...promoInfo} />
            )}

            {booking && (
              <div className="rounded-xl border border-[#e9dfd3] bg-[#fcfaf7] p-3">
                <p className="font-semibold">
                  Đơn đặt bàn {booking.ma_dat_ban}
                  {booking.ma_ban ? ` · Bàn ${booking.ma_ban}` : ""}
                </p>

                <p className="mt-0.5 text-xs text-[#8a7767]">
                  {booking.ten_khach}
                  {booking.so_dien_thoai
                    ? ` · ${booking.so_dien_thoai}`
                    : ""}
                </p>

                {bookingDeposit > 0 ? (
                  <>
                    {bookingLinked ? (
                      <p className="mt-2">
                        Đơn gọi món này đã gắn với đơn đặt bàn.
                        Trừ tiền cọc đã nhận{" "}
                        <b className="text-emerald-700">
                          {formatMoney(bookingDeposit)}
                        </b>
                        .
                      </p>
                    ) : (
                      <>
                        <label className="mt-2 flex cursor-pointer items-center gap-2">
                          <input
                            type="checkbox"
                            checked={applyDeposit}
                            onChange={(event) =>
                              setApplyDeposit(event.target.checked)
                            }
                            className="h-4 w-4 accent-[#805d3e]"
                          />

                          <span>
                            Trừ tiền cọc đã nhận{" "}
                            <b className="text-emerald-700">
                              {formatMoney(bookingDeposit)}
                            </b>
                          </span>
                        </label>

                        <p className="mt-1 text-xs text-[#988675]">
                          Hệ thống đoán đơn đặt bàn theo bàn và giờ.
                          Bỏ chọn nếu không phải của khách đang thanh toán.
                        </p>
                      </>
                    )}

                    {depositExcess > 0 && (
                      <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
                        Tiền cọc lớn hơn hóa đơn {formatMoney(depositExcess)}.
                        Cần hoàn lại phần dư cho khách.
                      </p>
                    )}
                  </>
                ) : bookingDepositPending ? (
                  <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
                    Đơn đặt bàn này yêu cầu cọc{" "}
                    {formatMoney(booking.tien_coc)} nhưng chưa nhận được
                    tiền cọc, nên không trừ vào hóa đơn.
                  </p>
                ) : (
                  <p className="mt-2 text-xs text-[#988675]">
                    Đơn đặt bàn này không có tiền cọc.
                  </p>
                )}
              </div>
            )}

            {bookingLoading && (
              <p className="rounded-lg bg-[#fcfaf7] px-3 py-2 text-xs text-[#8a7767]">
                Đang kiểm tra thông tin đặt bàn...
              </p>
            )}

            <div className="flex justify-between gap-4">
              <span className="text-[#8a7767]">Tạm tính</span>
              <span>{formatMoney(selectedInvoice.tam_tinh)}</span>
            </div>

            {Number(selectedInvoice.tien_giam || 0) > 0 && (
              <div className="flex justify-between gap-4">
                <span className="text-[#8a7767]">
                  Giảm giá
                  {selectedInvoice.ma_khuyen_mai
                    ? ` (${selectedInvoice.ma_khuyen_mai})`
                    : ""}
                </span>

                <span className="font-semibold text-emerald-700">
                  -{formatMoney(selectedInvoice.tien_giam)}
                </span>
              </div>
            )}

            <div className="flex justify-between gap-4">
              <span className="text-[#8a7767]">
                VAT ({Number(selectedInvoice.ty_le_thue || 0)}%)
              </span>
              <span>{formatMoney(selectedInvoice.tien_thue)}</span>
            </div>

            <div className="flex justify-between gap-4">
              <span className="text-[#8a7767]">
                Phụ thu ({Number(selectedInvoice.ty_le_phu_thu || 0)}%)
              </span>
              <span className="font-semibold">
                {formatMoney(selectedInvoice.tien_phu_thu)}
              </span>
            </div>

            <div className="border-t border-dashed border-[#e2d5c7] pt-4">
              <div className="flex items-center justify-between gap-3">
                <span className="font-bold">Tổng thanh toán</span>

                <span
                  className={`font-extrabold text-[#8a603c] ${
                    depositUsed > 0 ? "text-lg" : "text-2xl"
                  }`}
                >
                  {formatMoney(total)}
                </span>
              </div>
            </div>

            {depositUsed > 0 && (
              <>
                <div className="flex justify-between gap-4">
                  <span className="text-[#8a7767]">
                    Đã đặt cọc ({booking?.ma_dat_ban})
                  </span>

                  <span className="font-semibold text-emerald-700">
                    -{formatMoney(depositUsed)}
                  </span>
                </div>

                <div className="border-t border-dashed border-[#e2d5c7] pt-4">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-bold">Còn phải thu</span>

                    <span className="text-2xl font-extrabold text-[#8a603c]">
                      {formatMoney(amountDue)}
                    </span>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* XÁC NHẬN THANH TOÁN */}
        <div className="rounded-2xl border border-[#e9dfd3] bg-white p-5 shadow-sm">
          <h3 className="mb-4 font-bold">Xác nhận thanh toán</h3>

          {/* THÔNG TIN KHÁCH HÀNG VÀ VIP */}
          <div className="mb-5 space-y-3 rounded-xl border border-[#e9dfd3] bg-[#fcfaf7] p-4">
            <div className="flex items-center justify-between gap-2">
              <h4 className="flex items-center gap-2 text-sm font-bold text-[#805d3e]">
                <FiPhone />
                Thông tin khách hàng
              </h4>

              <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">
                <FiGift className="mr-1 inline" />
                Ưu đãi VIP
              </span>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">
                Tên khách hàng
              </label>

              <input
                type="text"
                value={customerName || ""}
                onChange={(event) =>
                  setCustomerName(event.target.value)
                }
                placeholder="Nhập tên khách hàng"
                className="w-full rounded-xl border border-[#e2d5c7] bg-white px-4 py-3 text-sm outline-none focus:border-[#b18a61] focus:ring-2 focus:ring-[#b18a61]/15"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">
                Số điện thoại
              </label>

              <input
                type="tel"
                inputMode="numeric"
                value={customerPhone || ""}
                onChange={(event) =>
                  setCustomerPhone(event.target.value)
                }
                placeholder="Nhập số điện thoại khách hàng"
                className="w-full rounded-xl border border-[#e2d5c7] bg-white px-4 py-3 text-sm outline-none focus:border-[#b18a61] focus:ring-2 focus:ring-[#b18a61]/15"
              />
            </div>

            <button
              type="button"
              onClick={() => onCheckCustomerPromotion?.()}
              disabled={
                checkingCustomerPromotion ||
                !customerPhone?.trim() ||
                !onCheckCustomerPromotion
              }
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#b18a61] bg-white px-4 py-3 text-sm font-bold text-[#805d3e] transition hover:bg-[#fbf3e9] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {checkingCustomerPromotion ? (
                <>
                  <FiRefreshCw className="animate-spin" />
                  Đang kiểm tra...
                </>
              ) : (
                <>
                  <FiCheckCircle />
                  Kiểm tra khuyến mãi theo số điện thoại
                </>
              )}
            </button>

            {customerPromotionError && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                <div className="flex items-start gap-2">
                  <FiAlertCircle className="mt-0.5 shrink-0" />
                  <span>{customerPromotionError}</span>
                </div>
              </div>
            )}

            {promotion && (
              <div
                className={`rounded-xl border p-3 ${
                  promotionEligible
                    ? "border-emerald-200 bg-emerald-50"
                    : "border-amber-200 bg-amber-50"
                }`}
              >
                <div
                  className={`flex items-center gap-2 text-sm font-bold ${
                    promotionEligible
                      ? "text-emerald-800"
                      : "text-amber-800"
                  }`}
                >
                  {promotionEligible ? (
                    <FiCheckCircle />
                  ) : (
                    <FiAlertCircle />
                  )}

                  {promotionEligible
                    ? "Khách hàng đủ điều kiện nhận ưu đãi"
                    : "Kết quả kiểm tra khách hàng"}
                </div>

                <p
                  className={`mt-2 text-sm ${
                    promotionEligible
                      ? "text-emerald-800"
                      : "text-amber-800"
                  }`}
                >
                  {promotion.thong_bao ||
                    promotion.message ||
                    "Đã kiểm tra thông tin khách hàng."}
                </p>

                {(promotion.ten_khuyen_mai ||
                  promotion.khuyen_mai?.ten) && (
                  <p className="mt-2 text-sm text-emerald-800">
                    Khuyến mãi:{" "}
                    <b>
                      {promotion.ten_khuyen_mai ||
                        promotion.khuyen_mai?.ten}
                    </b>
                  </p>
                )}

                {promotion.tien_giam != null && (
                  <p className="mt-1 text-sm text-emerald-800">
                    Số tiền được giảm:{" "}
                    <b>{formatMoney(promotion.tien_giam)}</b>
                  </p>
                )}

                {promotion.tong_chi_tieu != null && (
                  <p className="mt-1 text-sm text-[#806b58]">
                    Tổng chi tiêu tích lũy:{" "}
                    <b>{formatMoney(promotion.tong_chi_tieu)}</b>
                  </p>
                )}

                {promotion.con_thieu != null && (
                  <p className="mt-1 text-sm text-[#806b58]">
                    Cần chi tiêu thêm:{" "}
                    <b>{formatMoney(promotion.con_thieu)}</b>
                  </p>
                )}
              </div>
            )}

            <p className="text-xs leading-5 text-[#988675]">
              Hệ thống kiểm tra ưu đãi dựa trên số điện thoại và
              chi tiêu tích lũy của khách hàng. Lượt sử dụng khuyến
              mãi chỉ được ghi nhận khi thanh toán thành công.
            </p>
          </div>

          <label className="mb-2 block text-sm font-medium">
            Phương thức thanh toán
          </label>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setMethod("tien_mat")}
              className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-sm font-semibold ${
                method === "tien_mat"
                  ? "border-[#b18a61] bg-[#fbf3e9] text-[#805d3e]"
                  : "border-[#e9dfd3]"
              }`}
            >
              <FiDollarSign />
              Tiền mặt
            </button>

            <button
              type="button"
              onClick={() => setMethod("chuyen_khoan")}
              className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-sm font-semibold ${
                method === "chuyen_khoan"
                  ? "border-[#b18a61] bg-[#fbf3e9] text-[#805d3e]"
                  : "border-[#e9dfd3]"
              }`}
            >
              <FiCreditCard />
              Chuyển khoản
            </button>
          </div>

          {depositUsed > 0 && (
            <p className="mt-4 rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
              Đã trừ tiền cọc {formatMoney(depositUsed)}. Cần thu thêm:{" "}
              <b>{formatMoney(amountDue)}</b>
            </p>
          )}

          {method === "tien_mat" ? (
            <div className="mt-4">
              <label className="mb-2 block text-sm font-medium">
                Tiền khách đưa (₫)
              </label>

              <input
                type="number"
                min="0"
                value={customerMoney}
                onChange={(event) =>
                  setCustomerMoney(event.target.value)
                }
                placeholder={
                  amountDue > 0
                    ? "Nhập số tiền khách đưa"
                    : "Không cần thu thêm"
                }
                className="w-full rounded-xl border border-[#e2d5c7] px-4 py-3 outline-none focus:border-[#b18a61] focus:ring-2 focus:ring-[#b18a61]/15"
              />

              <div className="mt-3 flex items-center justify-between rounded-xl bg-[#fcfaf7] p-3 text-sm">
                <span className="text-[#8a7767]">Tiền thừa</span>

                <span className="font-bold text-[#805d3e]">
                  {formatMoney(change)}
                </span>
              </div>
            </div>
          ) : (
            <div className="mt-4 rounded-xl bg-[#fcfaf7] p-4 text-center">
              {qrUrl && !qrError ? (
                <img
                  src={qrUrl}
                  alt={`QR chuyển khoản ${formatMoney(amountDue)}`}
                  onError={() => setQrError(true)}
                  className="mx-auto w-full max-w-[280px] rounded-lg border border-[#e9dfd3] bg-white"
                />
              ) : (
                <p
                  className={`text-sm ${
                    amountDue === 0 && bankConfigured
                      ? "text-emerald-700"
                      : "text-red-600"
                  }`}
                >
                  {qrUrl
                    ? "Không tải được mã QR. Hãy cho khách chuyển khoản theo thông tin bên dưới."
                    : !bankConfigured
                      ? "Chưa cấu hình tài khoản ngân hàng. Vào Cài đặt, mục Thuế và thanh toán để nhập."
                      : amountDue === 0
                        ? "Tiền cọc đã đủ thanh toán hóa đơn, không cần chuyển khoản thêm."
                        : "Chưa có số tiền để tạo mã QR."}
                </p>
              )}

              <div className="mt-3 space-y-1 text-sm text-[#806b58]">
                <p>
                  Ngân hàng: <b>{bankInfo.bankId || "—"}</b> · STK:{" "}
                  <b>{bankInfo.accountNo || "—"}</b>
                </p>

                <p>
                  Số tiền:{" "}
                  <b className="text-[#805d3e]">
                    {formatMoney(amountDue)}
                  </b>
                </p>

                <p>
                  Nội dung: <b>{transferContent}</b>
                </p>
              </div>

              <p className="mt-3 text-xs text-[#988675]">
                Chỉ bấm "Xác nhận thanh toán" sau khi đã nhận được tiền
                chuyển khoản.
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={onPay}
            disabled={
              paying ||
              bookingLoading ||
              items.length === 0 ||
              (method === "tien_mat" && moneyReceived < amountDue)
            }
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#805d3e] px-4 py-3.5 font-bold text-white transition hover:bg-[#69472e] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <FiCheckCircle />

            {paying ? "Đang xử lý..." : "Xác nhận thanh toán"}
          </button>
          <button
            type="button"
            onClick={() =>
              printInvoice(
                {
                  ...selectedInvoice,
                  chi_tiet: items,
                },
                null,
                restaurantInfo,
                depositUsed > 0
                  ? {
                      amount: depositUsed,
                      code: booking?.ma_dat_ban,
                    }
                  : null
              )
            }
            disabled={items.length === 0}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-[#d8c7b4] bg-white px-4 py-3 text-sm font-semibold text-[#805d3e] transition hover:bg-[#fcfaf7] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <FiPrinter />
            In phiếu tạm tính
          </button>

          <p className="mt-3 text-xs leading-5 text-[#988675]">
            Hóa đơn chỉ được chuyển sang đã thanh toán sau khi giao dịch
            được xác nhận thành công.
          </p>
        </div>
      </div>
    </>
  );
}
