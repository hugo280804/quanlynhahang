
import { useMemo, useState } from "react";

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

import {
  formatMoney,
  formatDate,
} from "./utils/thanhToanUtils";

const FILTER_OPTIONS = [
  { label: "Tất cả", value: "all" },
  { label: "Hôm nay", value: "today" },
  { label: "Hôm qua", value: "yesterday" },
  { label: "7 ngày qua", value: "7days" },
  { label: "Tháng này", value: "thisMonth" },
  { label: "Tháng trước", value: "lastMonth" },
  { label: "Tùy chỉnh", value: "custom" },
];

// Lấy ngày theo múi giờ Việt Nam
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

function toDateKey(value) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return getVietnamDate(date);
}

function getFilterRange(filter, fromDate, toDate) {
  const today = getVietnamDate();
  const todayDate = new Date(`${today}T00:00:00+07:00`);

  const yesterdayDate = new Date(todayDate);
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);

  const yesterday = getVietnamDate(yesterdayDate);

  if (filter === "today") {
    return { from: today, to: today };
  }

  if (filter === "yesterday") {
    return { from: yesterday, to: yesterday };
  }

  if (filter === "7days") {
    const start = new Date(todayDate);
    start.setDate(start.getDate() - 6);

    return {
      from: getVietnamDate(start),
      to: today,
    };
  }

  if (filter === "thisMonth") {
    return {
      from: `${today.slice(0, 7)}-01`,
      to: today,
    };
  }

  if (filter === "lastMonth") {
    const firstDayThisMonth = new Date(
      `${today.slice(0, 7)}-01T00:00:00+07:00`
    );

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

  if (filter === "custom") {
    return {
      from: fromDate,
      to: toDate,
    };
  }

  return { from: "", to: "" };
}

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
  const [activeTab, setActiveTab] = useState("pending");

  const [dateFilter, setDateFilter] = useState("all");

  const [fromDate, setFromDate] = useState(
    getVietnamDate()
  );

  const [toDate, setToDate] = useState(
    getVietnamDate()
  );

  // =============================================
  // LỌC THEO THỜI GIAN
  // =============================================

  const dateRange = useMemo(
    () => getFilterRange(dateFilter, fromDate, toDate),
    [dateFilter, fromDate, toDate]
  );

  const filterByDate = (rows) => {
    if (dateFilter === "all") return rows;

    const { from, to } = dateRange;

    if (!from || !to || from > to) return [];

    return rows.filter((row) => {
      const item = row.data || row;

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

  // =============================================
  // LỌC THEO TỪ KHÓA
  // =============================================

  const filterRows = (rows) => {
    const search = String(keyword || "")
      .trim()
      .toLowerCase();

    let result = filterByDate(rows);

    if (!search) return result;

    return result.filter((row) => {
      const item = row.data || row;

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

  // =============================================
  // HIỂN THỊ HÓA ĐƠN ĐÃ THANH TOÁN
  // =============================================

  const renderInvoiceRow = (row) => {
    const item = row.data;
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
        <button
          type="button"
          onClick={() => onSelectRow(row)}
          className="w-full text-left"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-start gap-3">
              <div className="rounded-lg bg-green-50 p-2 text-green-700">
                <FiCheckCircle size={19} />
              </div>

              <div className="min-w-0">
                <p className="break-all font-bold">
                  {item.ma_hoa_don || `HD${item.id}`}
                </p>

                <p className="mt-1 text-xs text-[#8a7767]">
                  Đơn gọi món #{item.don_goi_mon_id || "—"}
                </p>

                <p className="mt-1 text-xs text-[#8a7767]">
                  Bàn {item.ma_ban || "—"}
                  {item.ten_khu_vuc
                    ? ` · ${item.ten_khu_vuc}`
                    : ""}
                </p>
              </div>
            </div>

            <span className="shrink-0 rounded-full bg-green-50 px-2 py-1 text-[11px] font-bold text-green-800">
              Đã thanh toán
            </span>
          </div>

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

  // =============================================
  // HIỂN THỊ ĐƠN CHƯA LẬP / HÓA ĐƠN CHỜ
  // =============================================

  const renderPendingRow = (row) => {
    const item = row.data;
    const isInvoice = row.type === "invoice";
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
        <button
          type="button"
          onClick={() => onSelectRow(row)}
          className="w-full text-left"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-start gap-3">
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
                <p className="break-all font-bold">
                  {isInvoice
                    ? item.ma_hoa_don || `HD${item.id}`
                    : item.ma_don || `Đơn #${item.id}`}
                </p>

                <p className="mt-1 text-xs text-[#8a7767]">
                  Đơn gọi món #
                  {isInvoice ? item.don_goi_mon_id : item.id}
                </p>

                <p className="mt-1 text-xs text-[#8a7767]">
                  Bàn {item.ma_ban || "—"}
                  {item.ten_khu_vuc
                    ? ` · ${item.ten_khu_vuc}`
                    : ""}
                </p>
              </div>
            </div>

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

        {!isInvoice && (
          <button
            type="button"
            onClick={() => onCreateInvoice(item)}
            disabled={creatingId !== null}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-[#805d3e] px-3 py-2.5 text-sm font-bold text-white hover:bg-[#69472e] disabled:opacity-50"
          >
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

  // =============================================
  // DỮ LIỆU TAB HIỆN TẠI
  // =============================================

  const currentRows =
    activeTab === "pending" ? pendingRows : historyRows;

  const totalRows =
    activeTab === "pending"
      ? combinedList.length
      : paidInvoices.length;

  const filteredCount = currentRows.length;

  // =============================================
  // GIAO DIỆN
  // =============================================

  return (
    <section className="overflow-hidden rounded-2xl border border-[#e9dfd3] bg-white shadow-sm">
      <div className="border-b border-[#eee5db] p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-bold">
              Danh sách thanh toán
            </h2>

            <p className="mt-1 text-xs text-[#8a7767]">
              Quản lý hóa đơn và lịch sử thu tiền
            </p>
          </div>

          <span className="rounded-full bg-[#f3e8da] px-3 py-1 text-sm font-bold text-[#805d3e]">
            {filteredCount}/{totalRows}
          </span>
        </div>

        {/* TABS */}
        <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-[#f7f2eb] p-1">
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

            <span className="rounded-full bg-[#f3e8da] px-2 py-0.5 text-xs">
              {invoices.length + ordersWithoutInvoice.length}
            </span>
          </button>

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

            <span className="rounded-full bg-green-50 px-2 py-0.5 text-xs text-green-800">
              {paidInvoices.length}
            </span>
          </button>
        </div>

        {/* TÌM KIẾM */}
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

        {/* BỘ LỌC THỜI GIAN */}
        <div className="mt-4">
          <div className="mb-2 flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-bold text-[#694b34]">
              <FiFilter />
              Lọc theo thời gian
            </div>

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

          {/* TÙY CHỈNH NGÀY */}
          {dateFilter === "custom" && (
            <div className="mt-3 grid grid-cols-1 gap-3 rounded-xl border border-[#eee5db] bg-[#fcfaf7] p-3 sm:grid-cols-2">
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

              {fromDate > toDate && (
                <p className="text-xs text-red-600 sm:col-span-2">
                  Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu.
                </p>
              )}
            </div>
          )}
        </div>

        {/* THỐNG KÊ */}
        {activeTab === "pending" && (
          <div className="mt-3 flex flex-wrap gap-2 text-xs">
            <span className="rounded-full bg-amber-50 px-2.5 py-1 font-semibold text-amber-800">
              {ordersWithoutInvoice.length} chưa lập
            </span>

            <span className="rounded-full bg-blue-50 px-2.5 py-1 font-semibold text-blue-800">
              {invoices.length} chờ thanh toán
            </span>
          </div>
        )}
      </div>

      {/* DANH SÁCH */}
      <div className="max-h-[720px] space-y-2 overflow-y-auto p-3">
        {loading ? (
          <div className="p-8 text-center text-sm text-[#8a7767]">
            Đang tải dữ liệu...
          </div>
        ) : currentRows.length === 0 ? (
          <div className="px-4 py-12 text-center">
            {activeTab === "history" ? (
              <FiArchive className="mx-auto text-4xl text-[#c9b8a5]" />
            ) : (
              <FiFileText className="mx-auto text-4xl text-[#c9b8a5]" />
            )}

            <p className="mt-3 font-semibold">
              {keyword || dateFilter !== "all"
                ? "Không tìm thấy kết quả"
                : activeTab === "history"
                  ? "Chưa có hóa đơn đã thanh toán"
                  : "Không có đơn cần thanh toán"}
            </p>

            <p className="mt-1 text-sm text-[#988675]">
              {keyword || dateFilter !== "all"
                ? "Thử thay đổi từ khóa hoặc khoảng thời gian."
                : activeTab === "history"
                  ? "Hóa đơn sau khi thanh toán thành công sẽ xuất hiện tại đây."
                  : "Đơn có món đang mở sẽ xuất hiện tại đây."}
            </p>
          </div>
        ) : (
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
