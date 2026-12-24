import { useMemo, useState } from "react";

// ======================================================
// THƯ VIỆN ICON
// ======================================================

import {
  FiFileText,
  FiShoppingBag,
  FiSearch,
  FiPlus,
  FiRefreshCw,
  FiCheckCircle,
  FiClock,
  FiArchive,
  FiCalendar,
  FiFilter,
  FiX,
} from "react-icons/fi";

// ======================================================
// CÁC HÀM TIỆN ÍCH
// ======================================================

import {
  formatMoney,
  formatDate,
} from "./utils/thanhToanUtils";

// ======================================================
// CẤU HÌNH CÁC TÙY CHỌN LỌC THỜI GIAN
// ======================================================

const FILTER_OPTIONS = [
  { label: "Tất cả", value: "all" },
  { label: "Hôm nay", value: "today" },
  { label: "Hôm qua", value: "yesterday" },
  { label: "7 ngày qua", value: "7days" },
  { label: "Tháng này", value: "thisMonth" },
  { label: "Tháng trước", value: "lastMonth" },
  { label: "Tùy chỉnh", value: "custom" },
];

// ======================================================
// LẤY NGÀY THEO MÚI GIỜ VIỆT NAM
// Chuyển đổi ngày sang định dạng YYYY-MM-DD theo
// múi giờ Asia/Ho_Chi_Minh.
// ======================================================

function getVietnamDate(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value])
  );

  return `${values.year}-${values.month}-${values.day}`;
}

// ======================================================
// CHUYỂN GIÁ TRỊ NGÀY THÀNH CHUỖI YYYY-MM-DD
// Trả về chuỗi rỗng nếu dữ liệu ngày không hợp lệ.
// ======================================================

function toDateKey(value) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return getVietnamDate(date);
}

// ======================================================
// XÁC ĐỊNH KHOẢNG THỜI GIAN LỌC
// Hỗ trợ hôm nay, hôm qua, 7 ngày qua, tháng này,
// tháng trước và khoảng ngày do người dùng tùy chỉnh.
// ======================================================

function getFilterRange(filter, fromDate, toDate) {
  const today = getVietnamDate();
  const todayDate = new Date(`${today}T00:00:00+07:00`);

  // Xác định ngày hôm qua.
  const yesterdayDate = new Date(todayDate);
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);

  const yesterday = getVietnamDate(yesterdayDate);

  // Lọc dữ liệu trong ngày hôm nay.
  if (filter === "today") {
    return { from: today, to: today };
  }

  // Lọc dữ liệu trong ngày hôm qua.
  if (filter === "yesterday") {
    return { from: yesterday, to: yesterday };
  }

  // Lọc 7 ngày gần nhất, bao gồm ngày hiện tại.
  if (filter === "7days") {
    const start = new Date(todayDate);
    start.setDate(start.getDate() - 6);

    return {
      from: getVietnamDate(start),
      to: today,
    };
  }

  // Lọc từ ngày đầu tháng đến ngày hiện tại.
  if (filter === "thisMonth") {
    return {
      from: `${today.slice(0, 7)}-01`,
      to: today,
    };
  }

  // Xác định ngày đầu tháng hiện tại để tính tháng trước.
  if (filter === "lastMonth") {
    const firstDayThisMonth = new Date(
      `${today.slice(0, 7)}-01T00:00:00+07:00`
    );

    // Lấy ngày cuối cùng của tháng trước.
    const lastDayPreviousMonth = new Date(
      firstDayThisMonth.getTime() - 86400000
    );

    const previousMonth = getVietnamDate(
      lastDayPreviousMonth
    );

    return {
      from: `${previousMonth.slice(0, 7)}-01`,
      to: previousMonth,
    };
  }

  // Lọc theo khoảng ngày người dùng tự chọn.
  if (filter === "custom") {
    return {
      from: fromDate,
      to: toDate,
    };
  }

  // Không áp dụng bộ lọc thời gian.
  return { from: "", to: "" };
}

// ======================================================
// COMPONENT DANH SÁCH THANH TOÁN
// Quản lý danh sách đơn chưa lập hóa đơn, hóa đơn chờ
// thanh toán và lịch sử các hóa đơn đã thanh toán.
// ======================================================

export default function DanhSachThanhToan({
  invoices = [],
  paidInvoices = [],
  ordersWithoutInvoice = [],
  combinedList = [],
  selectedKey,
  keyword,
  loading,
  creatingId,
  onKeywordChange,
  onSelectRow,
  onCreateInvoice,
}) {
  // Tab đang hiển thị: pending hoặc history.
  const [activeTab, setActiveTab] = useState("pending");

  // Loại bộ lọc thời gian hiện tại.
  const [dateFilter, setDateFilter] = useState("all");

  // Ngày bắt đầu và ngày kết thúc khi lọc tùy chỉnh.
  const [fromDate, setFromDate] = useState(
    getVietnamDate()
  );

  const [toDate, setToDate] = useState(
    getVietnamDate()
  );

  // ======================================================
  // LỌC THEO THỜI GIAN
  // Tính toán khoảng ngày tương ứng với bộ lọc đã chọn.
  // useMemo giúp tránh tính toán lại khi dữ liệu liên quan
  // không thay đổi.
  // ======================================================

  const dateRange = useMemo(
    () => getFilterRange(dateFilter, fromDate, toDate),
    [dateFilter, fromDate, toDate]
  );

  // Lọc danh sách theo ngày lập hóa đơn hoặc ngày mở đơn.
  const filterByDate = (rows) => {
    if (dateFilter === "all") return rows;

    const { from, to } = dateRange;

    // Không trả về dữ liệu nếu khoảng ngày không hợp lệ.
    if (!from || !to || from > to) return [];

    return rows.filter((row) => {
      const item = row.data || row;

      // Ưu tiên ngày lập hóa đơn, sau đó đến ngày mở đơn.
      const dateValue =
        item.ngay_lap ||
        item.gio_mo ||
        item.created_at;

      const dateKey = toDateKey(dateValue);

      return (
        dateKey &&
        dateKey >= from &&
        dateKey <= to
      );
    });
  };

  // ======================================================
  // LỌC THEO TỪ KHÓA
  // Tìm kiếm theo mã hóa đơn, mã đơn, ID, mã bàn
  // và tên khu vực.
  // ======================================================

  const filterRows = (rows) => {
    const search = String(keyword || "")
      .trim()
      .toLowerCase();

    // Áp dụng bộ lọc thời gian trước khi tìm kiếm.
    let result = filterByDate(rows);

    if (!search) return result;

    return result.filter((row) => {
      const item = row.data || row;

      // Các trường dữ liệu được sử dụng để tìm kiếm.
      const values = [
        item.ma_hoa_don,
        item.ma_don,
        item.id,
        item.don_goi_mon_id,
        item.ma_ban,
        item.ten_khu_vuc,
      ];

      return values.some((value) =>
        String(value ?? "")
          .toLowerCase()
          .includes(search)
      );
    });
  };

  // ======================================================
  // DANH SÁCH ĐƠN VÀ HÓA ĐƠN CHƯA THANH TOÁN
  // Kết hợp các đơn chưa lập hóa đơn và hóa đơn đang chờ.
  // ======================================================

  const pendingRows = useMemo(
    () => filterRows(combinedList),
    [
      combinedList,
      keyword,
      dateFilter,
      dateRange.from,
      dateRange.to,
    ]
  );

  // ======================================================
  // DANH SÁCH LỊCH SỬ HÓA ĐƠN ĐÃ THANH TOÁN
  // Chuẩn hóa dữ liệu hóa đơn đã thanh toán về cùng cấu trúc
  // với danh sách đơn đang chờ xử lý.
  // ======================================================

  const historyRows = useMemo(
    () =>
      filterRows(
        paidInvoices.map((item) => ({
          type: "paid_invoice",
          key: `paid_invoice_${item.id}`,
          data: item,
        }))
      ),
    [
      paidInvoices,
      keyword,
      dateFilter,
      dateRange.from,
      dateRange.to,
    ]
  );

  // ======================================================
  // HIỂN THỊ HÓA ĐƠN ĐÃ THANH TOÁN
  // Hiển thị thông tin hóa đơn, bàn, thời gian và tổng tiền.
  // ======================================================

  const renderInvoiceRow = (row) => {
    const item = row.data;

    // Kiểm tra hóa đơn có đang được chọn hay không.
    const active = row.key === selectedKey;

    return (
      <div
        key={row.key}
        className={`w-full rounded-xl border p-4 transition ${
          active
            ? "border-[#b18a61] bg-[#fbf3e9]"
            : "border-[#eee5db] bg-white hover:border-[#c8a97e] hover:bg-[#fcfaf7]"
        }`}
      >
        {/* Chọn hóa đơn để xem thông tin chi tiết */}
        <button
          type="button"
          onClick={() => onSelectRow(row)}
          className="w-full text-left"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-start gap-3">
              {/* Biểu tượng hóa đơn đã thanh toán */}
              <div className="rounded-lg bg-green-50 p-2 text-green-700">
                <FiCheckCircle size={19} />
              </div>

              <div className="min-w-0">
                {/* Mã hóa đơn */}
                <p className="break-all font-bold">
                  {item.ma_hoa_don || `HD${item.id}`}
                </p>

                {/* Mã đơn gọi món liên quan */}
                <p className="mt-1 text-xs text-[#8a7767]">
                  Đơn gọi món #{item.don_goi_mon_id || "—"}
                </p>

                {/* Thông tin bàn và khu vực */}
                <p className="mt-1 text-xs text-[#8a7767]">
                  Bàn {item.ma_ban || "—"}
                  {item.ten_khu_vuc
                    ? ` · ${item.ten_khu_vuc}`
                    : ""}
                </p>
              </div>
            </div>

            {/* Trạng thái hóa đơn */}
            <span className="shrink-0 rounded-full bg-green-50 px-2 py-1 text-[11px] font-bold text-green-800">
              Đã thanh toán
            </span>
          </div>

          {/* Ngày lập và tổng tiền hóa đơn */}
          <div className="mt-4 flex items-center justify-between gap-2">
            <span className="text-xs text-[#8a7767]">
              {formatDate(item.ngay_lap)}
            </span>

            <span className="font-bold text-[#805d3e]">
              {formatMoney(item.tong_tien)}
            </span>
          </div>
        </button>
      </div>
    );
  };

  // ======================================================
  // HIỂN THỊ ĐƠN CHƯA LẬP HÓA ĐƠN / HÓA ĐƠN ĐANG CHỜ
  // Phân biệt đơn gọi món chưa lập hóa đơn và hóa đơn
  // đã lập nhưng chưa hoàn tất thanh toán.
  // ======================================================

  const renderPendingRow = (row) => {
    const item = row.data;

    // Xác định loại dữ liệu đang hiển thị.
    const isInvoice = row.type === "invoice";

    // Kiểm tra dòng hiện tại có đang được chọn hay không.
    const active = row.key === selectedKey;

    return (
      <div
        key={row.key}
        className={`w-full rounded-xl border p-4 transition ${
          active
            ? "border-[#b18a61] bg-[#fbf3e9]"
            : "border-[#eee5db] bg-white hover:border-[#c8a97e] hover:bg-[#fcfaf7]"
        }`}
      >
        {/* Chọn đơn hoặc hóa đơn để xem chi tiết */}
        <button
          type="button"
          onClick={() => onSelectRow(row)}
          className="w-full text-left"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-start gap-3">
              {/* Biểu tượng thay đổi theo loại dữ liệu */}
              <div
                className={`rounded-lg p-2 ${
                  isInvoice
                    ? "bg-blue-50 text-blue-700"
                    : "bg-[#eee1d1] text-[#805d3e]"
                }`}
              >
                {isInvoice ? (
                  <FiFileText size={19} />
                ) : (
                  <FiShoppingBag size={19} />
                )}
              </div>

              <div className="min-w-0">
                {/* Mã hóa đơn hoặc mã đơn gọi món */}
                <p className="break-all font-bold">
                  {isInvoice
                    ? item.ma_hoa_don || `HD${item.id}`
                    : item.ma_don || `Đơn #${item.id}`}
                </p>

                {/* Mã đơn gọi món liên quan */}
                <p className="mt-1 text-xs text-[#8a7767]">
                  Đơn gọi món #
                  {isInvoice ? item.don_goi_mon_id : item.id}
                </p>

                {/* Thông tin bàn và khu vực */}
                <p className="mt-1 text-xs text-[#8a7767]">
                  Bàn {item.ma_ban || "—"}
                  {item.ten_khu_vuc
                    ? ` · ${item.ten_khu_vuc}`
                    : ""}
                </p>
              </div>
            </div>

            {/* Hiển thị trạng thái tương ứng */}
            <span
              className={`shrink-0 rounded-full px-2 py-1 text-[11px] font-bold ${
                isInvoice
                  ? "bg-blue-50 text-blue-800"
                  : "bg-amber-50 text-amber-800"
              }`}
            >
              {isInvoice ? "Chờ thanh toán" : "Chưa lập"}
            </span>
          </div>

          {/* Thời gian và số tiền của đơn hoặc hóa đơn */}
          <div className="mt-4 flex items-center justify-between gap-2">
            <span className="text-xs text-[#8a7767]">
              {formatDate(
                isInvoice ? item.ngay_lap : item.gio_mo
              )}
            </span>

            <span className="font-bold text-[#805d3e]">
              {formatMoney(
                isInvoice ? item.tong_tien : item.tam_tinh
              )}
            </span>
          </div>
        </button>

        {/* Chỉ hiển thị nút lập hóa đơn đối với đơn chưa lập */}
        {!isInvoice && (
          <button
            type="button"
            onClick={() => onCreateInvoice(item)}
            disabled={creatingId !== null}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-[#805d3e] px-3 py-2.5 text-sm font-bold text-white hover:bg-[#69472e] disabled:opacity-50"
          >
            {/* Hiển thị trạng thái đang lập hóa đơn */}
            {creatingId === item.id ? (
              <FiRefreshCw className="animate-spin" />
            ) : (
              <FiPlus />
            )}

            {creatingId === item.id
              ? "Đang lập hóa đơn..."
              : "Xác nhận lập hóa đơn"}
          </button>
        )}
      </div>
    );
  };

  // ======================================================
  // XÁC ĐỊNH DỮ LIỆU HIỂN THỊ THEO TAB
  // ======================================================

  // Chọn danh sách tương ứng với tab đang hoạt động.
  const currentRows =
    activeTab === "pending" ? pendingRows : historyRows;

  // Tổng số bản ghi trước khi áp dụng bộ lọc.
  const totalRows =
    activeTab === "pending"
      ? combinedList.length
      : paidInvoices.length;

  // Số bản ghi còn lại sau khi lọc.
  const filteredCount = currentRows.length;

  // ======================================================
  // GIAO DIỆN DANH SÁCH THANH TOÁN
  // ======================================================

  return (
    <section className="overflow-hidden rounded-2xl border border-[#e9dfd3] bg-white shadow-sm">

      {/* ==================================================
          PHẦN ĐẦU DANH SÁCH
          Tiêu đề, tab, tìm kiếm và bộ lọc thời gian.
          ================================================== */}

      <div className="border-b border-[#eee5db] p-4">

        {/* Tiêu đề và số lượng bản ghi */}
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-bold">
              Danh sách thanh toán
            </h2>

            <p className="mt-1 text-xs text-[#8a7767]">
              Quản lý hóa đơn và lịch sử thu tiền
            </p>
          </div>

          {/* Số bản ghi sau lọc / tổng số bản ghi */}
          <span className="rounded-full bg-[#f3e8da] px-3 py-1 text-sm font-bold text-[#805d3e]">
            {filteredCount}/{totalRows}
          </span>
        </div>

        {/* ==================================================
            TABS DANH SÁCH
            Chuyển đổi giữa danh sách chờ thanh toán
            và lịch sử hóa đơn đã thanh toán.
            ================================================== */}

        <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-[#f7f2eb] p-1">

          {/* Tab đơn và hóa đơn đang chờ */}
          <button
            type="button"
            onClick={() => setActiveTab("pending")}
            className={`flex items-center justify-center gap-2 rounded-lg px-3 py-3 text-sm font-bold transition ${
              activeTab === "pending"
                ? "bg-white text-[#805d3e] shadow-sm"
                : "text-[#927f6d] hover:text-[#805d3e]"
            }`}
          >
            <FiClock size={16} />
            Chờ thanh toán

            {/* Tổng số đơn chưa lập và hóa đơn đang chờ */}
            <span className="rounded-full bg-[#f3e8da] px-2 py-0.5 text-xs">
              {invoices.length + ordersWithoutInvoice.length}
            </span>
          </button>

          {/* Tab lịch sử hóa đơn đã thanh toán */}
          <button
            type="button"
            onClick={() => setActiveTab("history")}
            className={`flex items-center justify-center gap-2 rounded-lg px-3 py-3 text-sm font-bold transition ${
              activeTab === "history"
                ? "bg-white text-green-700 shadow-sm"
                : "text-[#927f6d] hover:text-[#805d3e]"
            }`}
          >
            <FiArchive size={16} />
            Lịch sử

            {/* Tổng số hóa đơn đã thanh toán */}
            <span className="rounded-full bg-green-50 px-2 py-0.5 text-xs text-green-800">
              {paidInvoices.length}
            </span>
          </button>
        </div>

        {/* ==================================================
            TÌM KIẾM
            Tìm kiếm theo từ khóa trong danh sách hiện tại.
            ================================================== */}

        <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#e9dfd3] bg-[#fcfaf7] px-3">
          <FiSearch className="text-[#a18b77]" />

          <input
            value={keyword}
            onChange={(event) =>
              onKeywordChange(event.target.value)
            }
            placeholder={
              activeTab === "pending"
                ? "Tìm mã đơn, hóa đơn, bàn..."
                : "Tìm hóa đơn đã thanh toán..."
            }
            className="w-full bg-transparent py-3 text-sm outline-none"
          />

          {/* Xóa nội dung tìm kiếm */}
          {keyword && (
            <button
              type="button"
              onClick={() => onKeywordChange("")}
              className="text-[#a18b77] hover:text-[#805d3e]"
              title="Xóa tìm kiếm"
            >
              <FiX />
            </button>
          )}
        </div>

        {/* ==================================================
            BỘ LỌC THỜI GIAN
            Cho phép chọn khoảng thời gian có sẵn hoặc
            thiết lập ngày bắt đầu và kết thúc.
            ================================================== */}

        <div className="mt-4">
          <div className="mb-2 flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-bold text-[#694b34]">
              <FiFilter />
              Lọc theo thời gian
            </div>

            {/* Đưa bộ lọc về trạng thái mặc định */}
            {dateFilter !== "all" && (
              <button
                type="button"
                onClick={() => setDateFilter("all")}
                className="text-xs font-semibold text-[#9a7049] hover:underline"
              >
                Xóa bộ lọc
              </button>
            )}
          </div>

          {/* Các lựa chọn khoảng thời gian */}
          <div className="flex flex-wrap gap-2">
            {FILTER_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() =>
                  setDateFilter(option.value)
                }
                className={`rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                  dateFilter === option.value
                    ? "border-[#9c744e] bg-[#805d3e] text-white"
                    : "border-[#e9dfd3] bg-white text-[#806b58] hover:border-[#c8a97e]"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>

          {/* ==================================================
              TÙY CHỈNH KHOẢNG NGÀY
              Chỉ hiển thị khi người dùng chọn Tùy chỉnh.
              ================================================== */}

          {dateFilter === "custom" && (
            <div className="mt-3 grid grid-cols-1 gap-3 rounded-xl border border-[#eee5db] bg-[#fcfaf7] p-3 sm:grid-cols-2">

              {/* Ngày bắt đầu */}
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#806b58]">
                  <FiCalendar className="mr-1 inline" />
                  Từ ngày
                </label>

                <input
                  type="date"
                  value={fromDate}
                  max={toDate || undefined}
                  onChange={(event) =>
                    setFromDate(event.target.value)
                  }
                  className="w-full rounded-lg border border-[#e5d8c9] bg-white px-3 py-2 text-sm outline-none focus:border-[#a67c52]"
                />
              </div>

              {/* Ngày kết thúc */}
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#806b58]">
                  <FiCalendar className="mr-1 inline" />
                  Đến ngày
                </label>

                <input
                  type="date"
                  value={toDate}
                  min={fromDate || undefined}
                  onChange={(event) =>
                    setToDate(event.target.value)
                  }
                  className="w-full rounded-lg border border-[#e5d8c9] bg-white px-3 py-2 text-sm outline-none focus:border-[#a67c52]"
                />
              </div>

              {/* Cảnh báo nếu ngày kết thúc trước ngày bắt đầu */}
              {fromDate > toDate && (
                <p className="text-xs text-red-600 sm:col-span-2">
                  Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu.
                </p>
              )}
            </div>
          )}
        </div>

        {/* ==================================================
            THỐNG KÊ TRẠNG THÁI ĐƠN
            Chỉ hiển thị trong tab chờ thanh toán.
            ================================================== */}

        {activeTab === "pending" && (
          <div className="mt-3 flex flex-wrap gap-2 text-xs">

            {/* Số đơn chưa lập hóa đơn */}
            <span className="rounded-full bg-amber-50 px-2.5 py-1 font-semibold text-amber-800">
              {ordersWithoutInvoice.length} chưa lập
            </span>

            {/* Số hóa đơn đang chờ thanh toán */}
            <span className="rounded-full bg-blue-50 px-2.5 py-1 font-semibold text-blue-800">
              {invoices.length} chờ thanh toán
            </span>
          </div>
        )}
      </div>

      {/* ==================================================
          DANH SÁCH ĐƠN VÀ HÓA ĐƠN
          Hiển thị dữ liệu theo tab, trạng thái tìm kiếm
          và khoảng thời gian đã chọn.
          ================================================== */}

      <div className="max-h-[720px] space-y-2 overflow-y-auto p-3">

        {/* Trạng thái đang tải dữ liệu */}
        {loading ? (
          <div className="p-8 text-center text-sm text-[#8a7767]">
            Đang tải dữ liệu...
          </div>
        ) : currentRows.length === 0 ? (

          // ==================================================
          // TRẠNG THÁI DANH SÁCH RỖNG
          // Hiển thị nội dung khác nhau theo tab và bộ lọc.
          // ==================================================

          <div className="px-4 py-12 text-center">
            {activeTab === "history" ? (
              <FiArchive className="mx-auto text-4xl text-[#c9b8a5]" />
            ) : (
              <FiFileText className="mx-auto text-4xl text-[#c9b8a5]" />
            )}

            {/* Tiêu đề thông báo danh sách rỗng */}
            <p className="mt-3 font-semibold">
              {keyword || dateFilter !== "all"
                ? "Không tìm thấy kết quả"
                : activeTab === "history"
                  ? "Chưa có hóa đơn đã thanh toán"
                  : "Không có đơn cần thanh toán"}
            </p>

            {/* Nội dung hướng dẫn tương ứng */}
            <p className="mt-1 text-sm text-[#988675]">
              {keyword || dateFilter !== "all"
                ? "Thử thay đổi từ khóa hoặc khoảng thời gian."
                : activeTab === "history"
                  ? "Hóa đơn sau khi thanh toán thành công sẽ xuất hiện tại đây."
                  : "Đơn có món đang mở sẽ xuất hiện tại đây."}
            </p>
          </div>
        ) : (

          // ==================================================
          // HIỂN THỊ CÁC DÒNG DỮ LIỆU
          // Phân biệt lịch sử hóa đơn và danh sách chờ.
          // ==================================================

          currentRows.map((row) =>
            activeTab === "history"
              ? renderInvoiceRow(row)
              : renderPendingRow(row)
          )
        )}
      </div>
    </section>
  );
}