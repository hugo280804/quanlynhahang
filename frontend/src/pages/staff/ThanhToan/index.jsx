// ======================================================
// THƯ VIỆN ICON
// ======================================================

import {
  FiRefreshCw,
  FiAlertCircle,
  FiCheckCircle,
  FiShoppingBag,
  FiClock,
  FiDollarSign,
  FiPrinter,
  FiX,
  FiCalendar,
  FiCreditCard,
} from "react-icons/fi";

// ======================================================
// HOOK XỬ LÝ THANH TOÁN
// Quản lý dữ liệu hóa đơn, đơn gọi món, trạng thái và
// các hàm xử lý nghiệp vụ thanh toán.
// ======================================================

import { useThanhToan } from "./hooks/useThanhToan";

// ======================================================
// CÁC COMPONENT CON
// ======================================================

import DanhSachThanhToan from "./DanhSachThanhToan";
import ChiTietThanhToan from "./ChiTietThanhToan";

// ======================================================
// CÁC HÀM TIỆN ÍCH
// ======================================================

import {
  formatMoney,
  printInvoice,
} from "./utils/thanhToanUtils";

// ======================================================
// COMPONENT THANH TOÁN HÓA ĐƠN
// ======================================================

export default function ThanhToan() {
  // Khởi tạo hook và lấy dữ liệu, hàm xử lý thanh toán.
  const thanhToan = useThanhToan();

  const {
    invoices,
    ordersWithoutInvoice,
    loading,
    error,
    success,
    lastReceipt,
    restaurantInfo,
    pendingTotal,
    reloadAll,
    danhSachProps,
    chiTietProps,
  } = thanhToan;

  // Lấy thông tin giao dịch thanh toán và hóa đơn vừa xử lý.
  const payment = lastReceipt?.payment;
  const invoice = lastReceipt?.invoice;

  // ======================================================
  // ĐÓNG THÔNG BÁO THANH TOÁN THÀNH CÔNG
  // Chỉ đóng giao diện thông báo, không thay đổi dữ liệu
  // thanh toán đã được lưu.
  // ======================================================

  const closeSuccess = () => {
    thanhToan.setLastReceipt?.(null);
  };

  return (
    <div className="min-h-screen bg-[#f7f4ef] p-4 text-[#49382d] md:p-7">
      <div className="mx-auto max-w-7xl space-y-6">

        {/* ==================================================
            HEADER
            Tiêu đề trang và nút tải lại dữ liệu.
            ================================================== */}

        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium tracking-wider text-[#9b8069]">
              QUẢN LÝ NHÀ HÀNG
            </p>

            <h1 className="mt-1 text-2xl font-bold md:text-3xl">
              Thanh toán hóa đơn
            </h1>

            <p className="mt-2 text-sm text-[#8a7767]">
              Lập hóa đơn và thanh toán trên cùng một danh sách.
            </p>
          </div>

          {/* Làm mới danh sách đơn hàng và hóa đơn */}
          <button
            type="button"
            onClick={reloadAll}
            disabled={loading}
            className="flex items-center gap-2 rounded-xl border border-[#e4d8ca] bg-white px-4 py-3 text-sm font-semibold transition hover:bg-[#fffaf3] disabled:opacity-60"
          >
            <FiRefreshCw className={loading ? "animate-spin" : ""} />
            Làm mới
          </button>
        </header>

        {/* ==================================================
            THÔNG BÁO LỖI
            Hiển thị lỗi phát sinh trong quá trình xử lý.
            ================================================== */}

        {error && (
          <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <FiAlertCircle className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* ==================================================
            THÔNG BÁO THANH TOÁN THÀNH CÔNG
            Hiển thị khi giao dịch thanh toán hoàn tất.
            Bao gồm thông tin hóa đơn, thời gian, phương thức
            thanh toán và số tiền đã thu.
            ================================================== */}

        {lastReceipt && (
          <div className="overflow-hidden rounded-2xl border border-emerald-200 bg-white shadow-sm">

            {/* Tiêu đề thông báo thanh toán thành công */}
            <div className="border-b border-emerald-100 bg-emerald-50 px-5 py-5 md:px-7">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-emerald-100">
                    <FiCheckCircle className="text-3xl text-emerald-600" />
                  </div>

                  <div>
                    <h2 className="text-xl font-extrabold text-emerald-800 md:text-2xl">
                      Thanh toán thành công!
                    </h2>

                    <p className="mt-1 text-sm text-emerald-700">
                      Hóa đơn đã được ghi nhận thanh toán.
                    </p>
                  </div>
                </div>

                {/* Đóng thông báo kết quả thanh toán */}
                <button
                  type="button"
                  onClick={closeSuccess}
                  className="rounded-lg p-2 text-emerald-700 transition hover:bg-emerald-100"
                  title="Đóng thông báo"
                >
                  <FiX size={20} />
                </button>
              </div>
            </div>

            {/* Thông tin hóa đơn và số tiền thanh toán */}
            <div className="grid grid-cols-1 gap-5 p-5 md:grid-cols-2 md:p-7">

              {/* Thông tin cơ bản của giao dịch */}
              <div className="space-y-4">

                {/* Mã hóa đơn */}
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#9b8069]">
                    Mã hóa đơn
                  </p>

                  <p className="mt-1 text-lg font-extrabold">
                    {invoice?.ma_hoa_don || `HD${invoice?.id || ""}`}
                  </p>
                </div>

                {/* Thời gian hoàn tất thanh toán */}
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#9b8069]">
                    Thời gian thanh toán
                  </p>

                  <p className="mt-1 flex items-center gap-2 text-sm font-semibold">
                    <FiCalendar className="text-[#9b8069]" />
                    {payment?.paidAt
                      ? new Date(payment.paidAt).toLocaleString("vi-VN")
                      : "Vừa hoàn tất"}
                  </p>
                </div>

                {/* Phương thức thanh toán đã sử dụng */}
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#9b8069]">
                    Phương thức thanh toán
                  </p>

                  <p className="mt-1 flex items-center gap-2 text-sm font-semibold">
                    <FiCreditCard className="text-[#9b8069]" />
                    {payment?.method === "tien_mat"
                      ? "Tiền mặt"
                      : payment?.method === "chuyen_khoan"
                        ? "Chuyển khoản"
                        : payment?.method || "—"}
                  </p>
                </div>
              </div>

              {/* Chi tiết số tiền của giao dịch */}
              <div className="rounded-xl bg-[#fcfaf7] p-4">

                {/* Tổng giá trị hóa đơn */}
                <div className="flex justify-between gap-3 text-sm">
                  <span className="text-[#8a7767]">
                    Tổng hóa đơn
                  </span>

                  <b>{formatMoney(invoice?.tong_tien || 0)}</b>
                </div>

                {/* Tiền đặt cọc được trừ vào hóa đơn, nếu có */}
                {payment?.deposit?.amount > 0 && (
                  <div className="mt-3 flex justify-between gap-3 text-sm">
                    <span className="text-[#8a7767]">
                      Tiền cọc đã trừ
                    </span>

                    <b className="text-emerald-700">
                      -{formatMoney(payment.deposit.amount)}
                    </b>
                  </div>
                )}

                {/* Số tiền thực tế đã thu từ khách hàng */}
                <div className="mt-3 flex justify-between gap-3 border-t border-dashed border-[#e2d5c7] pt-3 text-sm">
                  <span className="font-semibold">
                    Số tiền đã thu
                  </span>

                  <b className="text-lg text-[#805d3e]">
                    {formatMoney(payment?.received || 0)}
                  </b>
                </div>

                {/* Tiền thừa trả lại khách khi thanh toán tiền mặt */}
                {payment?.change > 0 && (
                  <div className="mt-3 flex justify-between gap-3 text-sm">
                    <span className="text-[#8a7767]">
                      Tiền thừa trả khách
                    </span>

                    <b>{formatMoney(payment.change)}</b>
                  </div>
                )}
              </div>
            </div>

            {/* Thông báo kết quả bổ sung */}
            {success && (
              <div className="px-5 pb-4 text-sm text-[#806b58] md:px-7">
                {success}
              </div>
            )}

            {/* Các thao tác sau khi thanh toán */}
            <div className="flex flex-wrap gap-3 border-t border-[#eee5db] bg-[#fcfaf7] px-5 py-4 md:px-7">

              {/* In hóa đơn thanh toán */}
              <button
                type="button"
                onClick={() =>
                  printInvoice(
                    invoice,
                    payment,
                    restaurantInfo
                  )
                }
                className="flex items-center justify-center gap-2 rounded-xl bg-[#805d3e] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#69472e]"
              >
                <FiPrinter />
                In hóa đơn
              </button>

              {/* Đóng thông báo kết quả */}
              <button
                type="button"
                onClick={closeSuccess}
                className="rounded-xl border border-[#d8c7b4] bg-white px-5 py-3 text-sm font-semibold text-[#805d3e] transition hover:bg-[#fcfaf7]"
              >
                Đóng
              </button>
            </div>
          </div>
        )}

        {/* ==================================================
            THÔNG BÁO LẬP HÓA ĐƠN THÀNH CÔNG
            Chỉ hiển thị khi có thông báo thành công nhưng
            không có thông tin giao dịch thanh toán.
            ================================================== */}

        {success && !lastReceipt && (
          <div className="flex items-start gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800">
            <FiCheckCircle className="mt-0.5 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        {/* ==================================================
            THỐNG KÊ THANH TOÁN
            Hiển thị số đơn chưa lập hóa đơn, số hóa đơn
            đang chờ thanh toán và tổng tiền cần thu.
            ================================================== */}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">

          {/* Số đơn gọi món chưa lập hóa đơn */}
          <div className="rounded-2xl border border-[#e9dfd3] bg-white p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm text-[#8a7767]">
                Đơn chưa lập hóa đơn
              </span>

              <FiShoppingBag className="text-xl text-[#9b8069]" />
            </div>

            <p className="mt-3 text-3xl font-extrabold">
              {ordersWithoutInvoice.length}
            </p>

            <p className="mt-1 text-xs text-[#988675]">
              Đơn đang mở có món
            </p>
          </div>

          {/* Số hóa đơn đang chờ thanh toán */}
          <div className="rounded-2xl border border-[#e9dfd3] bg-white p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm text-[#8a7767]">
                Hóa đơn chờ thanh toán
              </span>

              <FiClock className="text-xl text-[#b18a61]" />
            </div>

            <p className="mt-3 text-3xl font-extrabold">
              {invoices.length}
            </p>

            <p className="mt-1 text-xs text-[#988675]">
              Chưa hoàn tất thanh toán
            </p>
          </div>

          {/* Tổng số tiền còn phải thu từ các hóa đơn */}
          <div className="rounded-2xl border border-[#e9dfd3] bg-white p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm text-[#8a7767]">
                Tổng tiền chờ thu
              </span>

              <FiDollarSign className="text-xl text-[#805d3e]" />
            </div>

            <p className="mt-3 text-2xl font-extrabold text-[#805d3e]">
              {formatMoney(pendingTotal)}
            </p>

            <p className="mt-1 text-xs text-[#988675]">
              Theo các hóa đơn chưa thanh toán
            </p>
          </div>
        </div>

        {/* ==================================================
            DANH SÁCH VÀ CHI TIẾT THANH TOÁN
            - DanhSachThanhToan: hiển thị danh sách đơn hàng
              và hóa đơn cần xử lý.
            - ChiTietThanhToan: hiển thị thông tin chi tiết
              và các thao tác lập hóa đơn, thanh toán.
            ================================================== */}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">

          {/* Danh sách đơn gọi món và hóa đơn */}
          <DanhSachThanhToan {...danhSachProps} />

          {/* Khu vực thông tin và xử lý chi tiết thanh toán */}
          <section className="min-w-0 space-y-5">
            <ChiTietThanhToan
              {...chiTietProps}
              lastReceipt={lastReceipt}
              restaurantInfo={restaurantInfo}
            />
          </section>
        </div>
      </div>
    </div>
  );
}