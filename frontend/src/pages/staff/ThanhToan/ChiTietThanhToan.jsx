// ======================================================
// IMPORT THƯ VIỆN VÀ ICON
// ======================================================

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

// ======================================================
// IMPORT HÀM TIỆN ÍCH THANH TOÁN
// ======================================================

import {
  formatMoney,
  formatDate,
  invoicePromoInfo,
  printInvoice,
} from "./utils/thanhToanUtils";

// ======================================================
// IMPORT COMPONENT KHUYẾN MÃI
// ======================================================

import KhuyenMaiThanhToan, {
  PromoInfo,
} from "./KhuyenMaiThanhToan";

// ======================================================
// COMPONENT CHI TIẾT THANH TOÁN
// Hiển thị thông tin đơn gọi món, hóa đơn và xử lý thanh toán
// ======================================================

export default function ChiTietThanhToan(props) {
  // Nhận dữ liệu và các hàm xử lý từ component cha
  const {
    // Thông tin đơn và hóa đơn đang được chọn
    selectedRow,
    selectedOrder,
    selectedInvoice,
    items,
    creatingId,
    onCreateInvoice,

    // Dữ liệu và thao tác khuyến mãi của hóa đơn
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

    // Thông tin đặt bàn và xử lý tiền cọc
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

    // Thông tin khách hàng
    customerName,
    setCustomerName,
    customerPhone,
    setCustomerPhone,

    // Kiểm tra khuyến mãi dành cho khách hàng
    onCheckCustomerPromotion,
    checkingCustomerPromotion,
    customerPromotionResult,
    customerPromotionError,

    // Phương thức và thông tin tiền mặt
    method,
    setMethod,
    customerMoney,
    setCustomerMoney,
    moneyReceived,
    change,

    // Thông tin ngân hàng và mã QR thanh toán
    bankInfo,
    bankConfigured,
    qrUrl,
    qrError,
    setQrError,
    transferContent,

    // Trạng thái và thao tác xác nhận thanh toán
    paying,
    onPay,
    restaurantInfo,
    lastReceipt,
  } = props;

  // ======================================================
  // TRƯỜNG HỢP CHƯA CHỌN ĐƠN HOẶC HÓA ĐƠN
  // ======================================================

  // Hiển thị hướng dẫn nếu người dùng chưa chọn dòng nào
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

  // ======================================================
  // TRƯỜNG HỢP ĐƠN GỌI MÓN CHƯA LẬP HÓA ĐƠN
  // ======================================================

  if (selectedOrder) {
    return (
      <div className="rounded-2xl border border-[#e9dfd3] bg-white p-5 shadow-sm md:p-6">

        {/* Thông tin cơ bản của đơn gọi món */}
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

          {/* Trạng thái lập hóa đơn */}
          <span className="rounded-full bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800">
            Chưa lập hóa đơn
          </span>
        </div>

        {/* Tổng tiền tạm tính của đơn gọi món */}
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

        {/* Chọn hoặc nhập mã khuyến mãi trước khi lập hóa đơn */}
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

        {/* Giải thích các khoản sẽ được tính khi lập hóa đơn */}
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

        {/* Nút xác nhận lập hóa đơn từ đơn gọi món */}
        <button
          type="button"
          onClick={() => onCreateInvoice(selectedOrder)}
          disabled={creatingId !== null}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#805d3e] px-4 py-3.5 font-bold text-white transition hover:bg-[#69472e] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {/* Hiển thị trạng thái đang xử lý */}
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

  // ======================================================
  // TRƯỜNG HỢP CHƯA CÓ HÓA ĐƠN ĐƯỢC CHỌN
  // ======================================================

  if (!selectedInvoice) return null;

  // Lấy thông tin khuyến mãi đã áp dụng trên hóa đơn
  const promoInfo = invoicePromoInfo(selectedInvoice);

  // Hỗ trợ cả trường hợp API trả về data lồng bên trong
  const promotion = customerPromotionResult?.data ||
    customerPromotionResult;

  // Xác định khách hàng có đủ điều kiện nhận ưu đãi hay không
  const promotionEligible =
    promotion?.du_dieu_kien === true ||
    promotion?.duDieuKien === true ||
    promotion?.hop_le === true;

  // ======================================================
  // HIỂN THỊ CHI TIẾT HÓA ĐƠN VÀ CÁC MÓN ĂN
  // ======================================================

  return (
    <>
      {/* Thông tin chung của hóa đơn */}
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

            {/* Hiển thị thông tin bàn nếu hóa đơn có liên kết bàn */}
            {selectedInvoice.ma_ban && (
              <p className="mt-1 text-sm text-[#8a7767]">
                Bàn {selectedInvoice.ma_ban}
                {selectedInvoice.ten_khu_vuc
                  ? ` · ${selectedInvoice.ten_khu_vuc}`
                  : ""}
              </p>
            )}
          </div>

          {/* Trạng thái hiện tại của hóa đơn */}
          <span className="rounded-full bg-blue-50 px-3 py-2 text-xs font-bold text-blue-800">
            Chờ thanh toán
          </span>
        </div>

        {/* Danh sách món ăn thuộc hóa đơn */}
        <div className="mt-5">
          <h3 className="mb-4 font-bold">Chi tiết món ăn</h3>

          {/* Thông báo khi hóa đơn chưa có chi tiết món */}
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
                  {/* Duyệt danh sách món và hiển thị từng dòng */}
                  {items.map((item) => (
                    <tr
                      key={item.id}
                      className="border-b border-[#f2ece5] last:border-0"
                    >
                      {/* Tên món, combo hoặc tên hiển thị thay thế */}
                      <td className="py-4 pr-3 font-medium">
                        {item.ten_hien_thi ||
                          item.ten_mon ||
                          item.ten_combo ||
                          `Chi tiết #${item.chi_tiet_goi_mon_id}`}
                      </td>

                      {/* Số lượng món */}
                      <td className="px-3 py-4 text-center">
                        {item.so_luong}
                      </td>

                      {/* Đơn giá của từng món */}
                      <td className="px-3 py-4 text-right">
                        {formatMoney(item.don_gia)}
                      </td>

                      {/* Thành tiền, tự tính nếu API chưa trả về */}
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

      {/* ======================================================
          KHU VỰC THÔNG TIN THANH TOÁN VÀ XÁC NHẬN THANH TOÁN
          ====================================================== */}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">

        {/* ======================================================
            THÔNG TIN THANH TOÁN
            ====================================================== */}

        <div className="rounded-2xl border border-[#e9dfd3] bg-white p-5 shadow-sm">
          <h3 className="mb-4 font-bold">Thông tin thanh toán</h3>

          <div className="space-y-3 text-sm">

            {/* Thông tin khuyến mãi đã áp dụng trên hóa đơn */}
            {promoInfo && Number(selectedInvoice.tien_giam || 0) > 0 && (
              <PromoInfo {...promoInfo} />
            )}

            {/* ======================================================
                THÔNG TIN ĐẶT BÀN VÀ XỬ LÝ TIỀN CỌC
                ====================================================== */}

            {booking && (
              <div className="rounded-xl border border-[#e9dfd3] bg-[#fcfaf7] p-3">
                <p className="font-semibold">
                  Đơn đặt bàn {booking.ma_dat_ban}
                  {booking.ma_ban ? ` · Bàn ${booking.ma_ban}` : ""}
                </p>

                {/* Thông tin người đặt bàn */}
                <p className="mt-0.5 text-xs text-[#8a7767]">
                  {booking.ten_khach}
                  {booking.so_dien_thoai
                    ? ` · ${booking.so_dien_thoai}`
                    : ""}
                </p>

                {/* Trường hợp đơn đặt bàn đã nhận tiền cọc */}
                {bookingDeposit > 0 ? (
                  <>
                    {/* Đơn gọi món đã được liên kết với đơn đặt bàn */}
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
                        {/* Cho phép nhân viên lựa chọn có trừ tiền cọc hay không */}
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

                        {/* Giải thích việc hệ thống nhận diện đơn đặt bàn */}
                        <p className="mt-1 text-xs text-[#988675]">
                          Hệ thống đoán đơn đặt bàn theo bàn và giờ.
                          Bỏ chọn nếu không phải của khách đang thanh toán.
                        </p>
                      </>
                    )}

                    {/* Cảnh báo khi tiền cọc lớn hơn tổng hóa đơn */}
                    {depositExcess > 0 && (
                      <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
                        Tiền cọc lớn hơn hóa đơn {formatMoney(depositExcess)}.
                        Cần hoàn lại phần dư cho khách.
                      </p>
                    )}
                  </>
                ) : bookingDepositPending ? (
                  /* Trường hợp đặt bàn yêu cầu cọc nhưng chưa nhận được tiền */
                  <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
                    Đơn đặt bàn này yêu cầu cọc{" "}
                    {formatMoney(booking.tien_coc)} nhưng chưa nhận được
                    tiền cọc, nên không trừ vào hóa đơn.
                  </p>
                ) : (
                  /* Trường hợp đơn đặt bàn không yêu cầu tiền cọc */
                  <p className="mt-2 text-xs text-[#988675]">
                    Đơn đặt bàn này không có tiền cọc.
                  </p>
                )}
              </div>
            )}

            {/* Thông báo trong thời gian hệ thống kiểm tra đơn đặt bàn */}
            {bookingLoading && (
              <p className="rounded-lg bg-[#fcfaf7] px-3 py-2 text-xs text-[#8a7767]">
                Đang kiểm tra thông tin đặt bàn...
              </p>
            )}

            {/* ======================================================
                CHI TIẾT CÁC KHOẢN TIỀN TRÊN HÓA ĐƠN
                ====================================================== */}

            {/* Tổng tiền món ăn trước khi giảm giá */}
            <div className="flex justify-between gap-4">
              <span className="text-[#8a7767]">Tạm tính</span>
              <span>{formatMoney(selectedInvoice.tam_tinh)}</span>
            </div>

            {/* Tiền được giảm từ chương trình khuyến mãi */}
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

            {/* Tiền thuế VAT */}
            <div className="flex justify-between gap-4">
              <span className="text-[#8a7767]">
                VAT ({Number(selectedInvoice.ty_le_thue || 0)}%)
              </span>
              <span>{formatMoney(selectedInvoice.tien_thue)}</span>
            </div>

            {/* Tiền phụ thu theo cấu hình nhà hàng */}
            <div className="flex justify-between gap-4">
              <span className="text-[#8a7767]">
                Phụ thu ({Number(selectedInvoice.ty_le_phu_thu || 0)}%)
              </span>
              <span className="font-semibold">
                {formatMoney(selectedInvoice.tien_phu_thu)}
              </span>
            </div>

            {/* Tổng tiền hóa đơn trước khi trừ tiền cọc */}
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

            {/* Hiển thị tiền cọc đã trừ và số tiền còn phải thu */}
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

        {/* ======================================================
            XÁC NHẬN THANH TOÁN
            ====================================================== */}

        <div className="rounded-2xl border border-[#e9dfd3] bg-white p-5 shadow-sm">
          <h3 className="mb-4 font-bold">Xác nhận thanh toán</h3>

          {/* ======================================================
              THÔNG TIN KHÁCH HÀNG VÀ KIỂM TRA ƯU ĐÃI VIP
              ====================================================== */}

          <div className="mb-5 space-y-3 rounded-xl border border-[#e9dfd3] bg-[#fcfaf7] p-4">
            {/* Tiêu đề khu vực thông tin khách hàng */}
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

            {/* Nhập tên khách hàng */}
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

            {/* Nhập số điện thoại khách hàng */}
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

            {/* Gửi yêu cầu kiểm tra ưu đãi theo số điện thoại */}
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

            {/* Hiển thị lỗi nếu quá trình kiểm tra ưu đãi thất bại */}
            {customerPromotionError && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                <div className="flex items-start gap-2">
                  <FiAlertCircle className="mt-0.5 shrink-0" />
                  <span>{customerPromotionError}</span>
                </div>
              </div>
            )}

            {/* ======================================================
                KẾT QUẢ KIỂM TRA KHUYẾN MÃI KHÁCH HÀNG
                ====================================================== */}

            {promotion && (
              <div
                className={`rounded-xl border p-3 ${
                  promotionEligible
                    ? "border-emerald-200 bg-emerald-50"
                    : "border-amber-200 bg-amber-50"
                }`}
              >
                {/* Tiêu đề kết quả dựa trên điều kiện nhận ưu đãi */}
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

                {/* Nội dung thông báo từ kết quả kiểm tra */}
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

                {/* Tên chương trình khuyến mãi nếu có */}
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

                {/* Số tiền được giảm */}
                {promotion.tien_giam != null && (
                  <p className="mt-1 text-sm text-emerald-800">
                    Số tiền được giảm:{" "}
                    <b>{formatMoney(promotion.tien_giam)}</b>
                  </p>
                )}

                {/* Tổng chi tiêu tích lũy của khách hàng */}
                {promotion.tong_chi_tieu != null && (
                  <p className="mt-1 text-sm text-[#806b58]">
                    Tổng chi tiêu tích lũy:{" "}
                    <b>{formatMoney(promotion.tong_chi_tieu)}</b>
                  </p>
                )}

                {/* Số tiền khách hàng cần chi tiêu thêm để đạt điều kiện */}
                {promotion.con_thieu != null && (
                  <p className="mt-1 text-sm text-[#806b58]">
                    Cần chi tiêu thêm:{" "}
                    <b>{formatMoney(promotion.con_thieu)}</b>
                  </p>
                )}
              </div>
            )}

            {/* Giải thích cách hệ thống kiểm tra và ghi nhận ưu đãi */}
            <p className="text-xs leading-5 text-[#988675]">
              Hệ thống kiểm tra ưu đãi dựa trên số điện thoại và
              chi tiêu tích lũy của khách hàng. Lượt sử dụng khuyến
              mãi chỉ được ghi nhận khi thanh toán thành công.
            </p>
          </div>

          {/* ======================================================
              LỰA CHỌN PHƯƠNG THỨC THANH TOÁN
              ====================================================== */}

          <label className="mb-2 block text-sm font-medium">
            Phương thức thanh toán
          </label>

          <div className="grid grid-cols-2 gap-3">
            {/* Chọn phương thức thanh toán bằng tiền mặt */}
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

            {/* Chọn phương thức thanh toán bằng chuyển khoản */}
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

          {/* Thông báo số tiền còn phải thu sau khi trừ tiền cọc */}
          {depositUsed > 0 && (
            <p className="mt-4 rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
              Đã trừ tiền cọc {formatMoney(depositUsed)}. Cần thu thêm:{" "}
              <b>{formatMoney(amountDue)}</b>
            </p>
          )}

          {/* ======================================================
              THANH TOÁN BẰNG TIỀN MẶT
              ====================================================== */}

          {method === "tien_mat" ? (
            <div className="mt-4">
              {/* Nhập số tiền khách đưa */}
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

              {/* Hiển thị số tiền thừa cần trả lại khách */}
              <div className="mt-3 flex items-center justify-between rounded-xl bg-[#fcfaf7] p-3 text-sm">
                <span className="text-[#8a7767]">Tiền thừa</span>

                <span className="font-bold text-[#805d3e]">
                  {formatMoney(change)}
                </span>
              </div>
            </div>
          ) : (

            /* ======================================================
               THANH TOÁN BẰNG CHUYỂN KHOẢN
               ====================================================== */

            <div className="mt-4 rounded-xl bg-[#fcfaf7] p-4 text-center">
              {/* Hiển thị mã QR nếu tạo thành công và chưa xảy ra lỗi tải ảnh */}
              {qrUrl && !qrError ? (
                <img
                  src={qrUrl}
                  alt={`QR chuyển khoản ${formatMoney(amountDue)}`}
                  onError={() => setQrError(true)}
                  className="mx-auto w-full max-w-[280px] rounded-lg border border-[#e9dfd3] bg-white"
                />
              ) : (
                /* Thông báo khi không thể hiển thị mã QR */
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

              {/* Thông tin tài khoản nhận tiền và nội dung chuyển khoản */}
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

              {/* Nhắc nhân viên xác nhận đã nhận tiền trước khi thanh toán */}
              <p className="mt-3 text-xs text-[#988675]">
                Chỉ bấm "Xác nhận thanh toán" sau khi đã nhận được tiền
                chuyển khoản.
              </p>
            </div>
          )}

          {/* ======================================================
              NÚT XÁC NHẬN THANH TOÁN
              ====================================================== */}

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

            {/* Thay đổi nội dung nút khi đang xử lý giao dịch */}
            {paying ? "Đang xử lý..." : "Xác nhận thanh toán"}
          </button>

          {/* ======================================================
              IN PHIẾU TẠM TÍNH
              ====================================================== */}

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

          {/* Lưu ý về trạng thái hóa đơn sau khi thanh toán */}
          <p className="mt-3 text-xs leading-5 text-[#988675]">
            Hóa đơn chỉ được chuyển sang đã thanh toán sau khi giao dịch
            được xác nhận thành công.
          </p>
        </div>
      </div>
    </>
  );
}