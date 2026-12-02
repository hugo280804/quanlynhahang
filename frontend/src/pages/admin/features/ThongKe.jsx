import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  FiTrendingUp,
  FiTrendingDown,
  FiDollarSign,
  FiShoppingBag,
  FiTag,
  FiPercent,
  FiRefreshCw,
  FiCalendar,
  FiBarChart2,
  FiAward,
  FiFileText,
  FiAlertCircle,
  FiDownload,
  FiPrinter,
  FiSearch,
  FiChevronLeft,
  FiChevronRight,
  FiFilter,
  FiArrowUpRight,
  FiArrowDownRight,
  FiActivity,
  FiX,
} from "react-icons/fi";

import * as XLSX from "xlsx";
import { getThongKe } from "../../../services/thongKeService";

// ======================================================
// NGÀY THÁNG
// ======================================================

const getLocalDate = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const getToday = () => getLocalDate(new Date());

const getFirstDayOfMonth = () => {
  const now = new Date();

  return getLocalDate(
    new Date(now.getFullYear(), now.getMonth(), 1)
  );
};

const addDays = (dateString, amount) => {
  const [year, month, day] = dateString.split("-").map(Number);
  const date = new Date(year, month - 1, day);

  date.setDate(date.getDate() + amount);

  return getLocalDate(date);
};

const getPreviousPeriod = (from, to) => {
  const totalDays =
    Math.round(
      (new Date(`${to}T00:00:00`) -
        new Date(`${from}T00:00:00`)) /
        86400000
    ) + 1;

  const previousEnd = addDays(from, -1);
  const previousStart = addDays(previousEnd, -(totalDays - 1));

  return {
    tu_ngay: previousStart,
    den_ngay: previousEnd,
  };
};

const formatDate = (value) => {
  if (!value) return "--";

  const parts = String(value).slice(0, 10).split("-");

  if (parts.length !== 3) return value;

  return `${parts[2]}/${parts[1]}/${parts[0]}`;
};

// SỬA: chỉ số đúng là parts[1] (tháng) và parts[0] (năm)
const formatMonth = (value) => {
  if (!value) return "--";

  const parts = String(value).slice(0, 7).split("-");

  if (parts.length !== 2) return value;

  return `T${parts[1]}/${parts[0]}`;
};

const formatMoney = (value) => {
  return `${Number(value || 0).toLocaleString("vi-VN")} ₫`;
};

const formatNumber = (value) => {
  return Number(value || 0).toLocaleString("vi-VN");
};

const formatPercent = (value) => {
  return `${Number(value || 0).toFixed(1)}%`;
};

// ======================================================
// SO SÁNH
// ======================================================

const getGrowth = (current, previous) => {
  const now = Number(current || 0);
  const before = Number(previous || 0);

  if (before === 0) {
    return {
      value: now > 0 ? 100 : 0,
      type: now > 0 ? "up" : "equal",
      isNew: now > 0,
    };
  }

  const value = ((now - before) / Math.abs(before)) * 100;

  return {
    value: Math.abs(value),
    type: value > 0 ? "up" : value < 0 ? "down" : "equal",
    isNew: false,
  };
};

const getGrowthLabel = (growth) => {
  if (growth.isNew) return "Mới";

  const sign =
    growth.type === "up" ? "+" : growth.type === "down" ? "-" : "";

  return `${sign}${growth.value.toFixed(1)}%`;
};

// ======================================================
// THẺ THỐNG KÊ
// ======================================================

function StatCard({
  title,
  value,
  description,
  icon: Icon,
  growth,
  color = "brown",
}) {
  const colors = {
    brown: "bg-[#f5eee3] text-[#8b684b]",
    green: "bg-emerald-50 text-emerald-700",
    blue: "bg-blue-50 text-blue-700",
    orange: "bg-orange-50 text-orange-700",
    gold: "bg-amber-50 text-amber-700",
    red: "bg-red-50 text-red-700",
  };

  return (
    <div className="group rounded-2xl border border-[#eadfce] bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-[#8b7968]">
            {title}
          </p>

          <h3 className="mt-3 break-words text-xl font-bold text-[#5c4033] sm:text-2xl">
            {value}
          </h3>

          <p className="mt-2 text-xs text-[#a18d7b]">
            {description}
          </p>
        </div>

        {/* SỬA: template literal không còn bị ngắt dòng */}
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${colors[color]}`}
        >
          <Icon size={21} />
        </div>
      </div>

      {growth && (
        <div className="mt-4 border-t border-[#f1e9df] pt-3">
          {growth.type === "up" ? (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">
              <FiTrendingUp />
              {growth.isNew
                ? "Mới phát sinh"
                : `Tăng ${growth.value.toFixed(1)}%`}
            </span>
          ) : growth.type === "down" ? (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-500">
              <FiTrendingDown />
              Giảm {growth.value.toFixed(1)}%
            </span>
          ) : (
            <span className="text-xs font-medium text-[#a18d7b]">
              Không thay đổi
            </span>
          )}

          <span className="ml-1 text-xs text-[#a18d7b]">
            so với kỳ trước
          </span>
        </div>
      )}
    </div>
  );
}

// ======================================================
// THANH SO SÁNH HAI KỲ (CÙNG THANG ĐO)
// ======================================================

function CompareBars({ currentValue, previousValue, currentColor }) {
  const current = Math.abs(Number(currentValue || 0));
  const previous = Math.abs(Number(previousValue || 0));
  const max = Math.max(current, previous, 1);

  const rows = [
    {
      label: "Kỳ này",
      value: current,
      color: currentColor,
    },
    {
      label: "Kỳ trước",
      value: previous,
      color: "bg-[#d9cbb8]",
    },
  ];

  return (
    <div className="mt-3 space-y-2">
      {rows.map((row) => (
        <div key={row.label} className="flex items-center gap-3">
          <span className="w-16 shrink-0 text-xs text-[#8b7968]">
            {row.label}
          </span>

          <div className="h-3 flex-1 overflow-hidden rounded-full bg-[#eee6dc]">
            <div
              className={`h-full rounded-full transition-all ${row.color}`}
              style={{ width: `${(row.value / max) * 100}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

// ======================================================
// BIỂU ĐỒ CỘT
// ======================================================

function RevenueChart({
  title,
  subtitle,
  data = [],
  labelKey,
  valueKey,
  formatLabel,
}) {
  const maxValue = Math.max(
    ...data.map((item) => Math.abs(Number(item[valueKey]) || 0)),
    1
  );

  return (
    <div className="rounded-2xl border border-[#eadfce] bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="font-bold text-[#5c4033]">
            {title}
          </h3>

          <p className="mt-1 text-xs text-[#a18d7b]">
            {subtitle}
          </p>
        </div>

        <div className="rounded-xl bg-[#f8f1e7] p-3 text-[#a67c52]">
          <FiBarChart2 size={20} />
        </div>
      </div>

      {data.length === 0 ? (
        <div className="flex h-64 items-center justify-center text-sm text-[#a18d7b]">
          Chưa có dữ liệu
        </div>
      ) : (
        <div className="mt-7 overflow-x-auto">
          <div className="flex h-64 min-w-full items-end gap-3 border-b border-[#eadfce] px-2 pb-2">
            {data.map((item, index) => {
              const value = Number(item[valueKey]) || 0;
              const height =
                value !== 0
                  ? Math.max((Math.abs(value) / maxValue) * 100, 3)
                  : 0;

              return (
                <div
                  key={`${item[labelKey]}-${index}`}
                  className="group relative flex h-full min-w-[42px] flex-1 flex-col items-center justify-end"
                >
                  <div className="pointer-events-none absolute bottom-[calc(100%-30px)] z-10 hidden whitespace-nowrap rounded-lg bg-[#5c4033] px-3 py-2 text-xs text-white shadow-lg group-hover:block">
                    <p className="font-semibold">
                      {formatLabel(item[labelKey])}
                    </p>
                    <p>{formatMoney(value)}</p>
                  </div>

                  <div
                    className={`w-full max-w-[48px] rounded-t-lg transition-all duration-300 ${
                      value < 0
                        ? "bg-gradient-to-t from-red-600 to-red-300"
                        : "bg-gradient-to-t from-[#8b684b] to-[#c8a97e] group-hover:from-[#5c4033] group-hover:to-[#a67c52]"
                    }`}
                    style={{ height: `${height}%` }}
                  />

                  <span className="mt-3 max-w-[75px] truncate text-[10px] text-[#8b7968]">
                    {formatLabel(item[labelKey])}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// ======================================================
// PHÂN TRANG
// ======================================================

function Pagination({
  page,
  totalPages,
  onChange,
  total,
  pageSize,
}) {
  if (totalPages <= 1) return null;

  const start = (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);

  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t border-[#eee4d7] px-5 py-4 sm:flex-row">
      <p className="text-xs text-[#8b7968]">
        Hiển thị {start}–{end} trong {total} kết quả
      </p>

      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
          className="rounded-lg border border-[#e5d8c7] p-2 text-[#5c4033] hover:bg-[#f8f1e7] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <FiChevronLeft />
        </button>

        <span className="rounded-lg bg-[#5c4033] px-4 py-2 text-xs font-semibold text-white">
          {page} / {totalPages}
        </span>

        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onChange(page + 1)}
          className="rounded-lg border border-[#e5d8c7] p-2 text-[#5c4033] hover:bg-[#f8f1e7] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <FiChevronRight />
        </button>
      </div>
    </div>
  );
}

// ======================================================
// TRANG THỐNG KÊ
// ======================================================

export default function ThongKe() {
  const initialFilter = {
    tu_ngay: getFirstDayOfMonth(),
    den_ngay: getToday(),
  };

  const [filter, setFilter] = useState(initialFilter);
  const [appliedFilter, setAppliedFilter] = useState(initialFilter);
  const [quickFilter, setQuickFilter] = useState("month");

  const [data, setData] = useState(null);
  const [previousData, setPreviousData] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [exporting, setExporting] = useState(false);

  const [searchDish, setSearchDish] = useState("");
  const [searchOrder, setSearchOrder] = useState("");

  const [dishPage, setDishPage] = useState(1);
  const [orderPage, setOrderPage] = useState(1);

  const pageSize = 5;
  const requestId = useRef(0);

  // ====================================================
  // TẢI DỮ LIỆU
  // ====================================================

  const loadData = useCallback(async () => {
    const currentRequest = ++requestId.current;

    try {
      setLoading(true);
      setError("");

      const previousPeriod = getPreviousPeriod(
        appliedFilter.tu_ngay,
        appliedFilter.den_ngay
      );

      const [currentResult, previousResult] = await Promise.allSettled([
        getThongKe(
          appliedFilter.tu_ngay,
          appliedFilter.den_ngay
        ),
        getThongKe(
          previousPeriod.tu_ngay,
          previousPeriod.den_ngay
        ),
      ]);

      if (currentRequest !== requestId.current) return;

      if (currentResult.status === "rejected") {
        throw currentResult.reason;
      }

      setData(currentResult.value);

      if (previousResult.status === "fulfilled") {
        setPreviousData(previousResult.value);
      } else {
        setPreviousData(null);
      }
    } catch (err) {
      if (currentRequest !== requestId.current) return;

      setError(
        err?.response?.data?.message ||
          err.message ||
          "Không thể tải dữ liệu thống kê."
      );
    } finally {
      if (currentRequest === requestId.current) {
        setLoading(false);
      }
    }
  }, [appliedFilter]);

  useEffect(() => {
    loadData();

    return () => {
      requestId.current += 1;
    };
  }, [loadData]);

  // ====================================================
  // LẤY DỮ LIỆU API
  // ====================================================

  const tongQuan = data?.tong_quan || {};
  const previousOverview = previousData?.tong_quan || {};

  const doanhThuNgay = data?.doanh_thu_ngay || [];
  const doanhThuThang = data?.doanh_thu_thang || [];

  const loiNhuanNgay = data?.loi_nhuan_theo_ngay || [];

  const monBanChay = data?.mon_ban_chay || [];
  const donHang = data?.don_hang || [];

  // ====================================================
  // TỔNG HỢP LỢI NHUẬN
  // ====================================================

  const tongLoiNhuan = useMemo(() => {
    return loiNhuanNgay.reduce(
      (result, item) => {
        result.doanh_thu_thuan += Number(item.doanh_thu_thuan || 0);
        result.gia_von += Number(item.gia_von || 0);
        result.loi_nhuan += Number(item.loi_nhuan || 0);
        result.so_hoa_don += Number(item.so_hoa_don || 0);

        return result;
      },
      {
        doanh_thu_thuan: 0,
        gia_von: 0,
        loi_nhuan: 0,
        so_hoa_don: 0,
      }
    );
  }, [loiNhuanNgay]);

  const previousProfit = useMemo(() => {
    return (previousData?.loi_nhuan_theo_ngay || []).reduce(
      (total, item) => total + Number(item.loi_nhuan || 0),
      0
    );
  }, [previousData]);

  // ====================================================
  // TỶ LỆ VÀ TĂNG TRƯỞNG
  // ====================================================

  const tyLeGiamGia = useMemo(() => {
    const tienHang = Number(tongQuan.tong_tien_hang) || 0;
    const giamGia = Number(tongQuan.tong_giam_gia) || 0;

    return tienHang > 0 ? (giamGia / tienHang) * 100 : 0;
  }, [tongQuan.tong_tien_hang, tongQuan.tong_giam_gia]);

  const revenueGrowth = useMemo(
    () =>
      getGrowth(
        tongQuan.doanh_thu,
        previousOverview.doanh_thu
      ),
    [tongQuan.doanh_thu, previousOverview.doanh_thu]
  );

  const invoiceGrowth = useMemo(
    () =>
      getGrowth(
        tongQuan.so_hoa_don,
        previousOverview.so_hoa_don
      ),
    [tongQuan.so_hoa_don, previousOverview.so_hoa_don]
  );

  const profitGrowth = useMemo(
    () => getGrowth(tongLoiNhuan.loi_nhuan, previousProfit),
    [tongLoiNhuan.loi_nhuan, previousProfit]
  );

  // ====================================================
  // LỌC NHANH
  // ====================================================

  const applyQuickFilter = (type) => {
    const today = getToday();
    const now = new Date();

    let from = today;
    let to = today;

    if (type === "7days") {
      from = addDays(today, -6);
    }

    if (type === "30days") {
      from = addDays(today, -29);
    }

    if (type === "month") {
      from = getFirstDayOfMonth();
    }

    if (type === "lastMonth") {
      const firstDayThisMonth = new Date(
        now.getFullYear(),
        now.getMonth(),
        1
      );

      const lastDayPreviousMonth = new Date(
        firstDayThisMonth.getTime() - 86400000
      );

      from = getLocalDate(
        new Date(
          lastDayPreviousMonth.getFullYear(),
          lastDayPreviousMonth.getMonth(),
          1
        )
      );

      to = getLocalDate(lastDayPreviousMonth);
    }

    const nextFilter = {
      tu_ngay: from,
      den_ngay: to,
    };

    setFilter(nextFilter);
    setAppliedFilter(nextFilter);
    setQuickFilter(type);
  };

  const handleFilter = (event) => {
    event.preventDefault();

    if (!filter.tu_ngay || !filter.den_ngay) {
      setError("Vui lòng chọn đầy đủ ngày bắt đầu và kết thúc.");
      return;
    }

    if (filter.tu_ngay > filter.den_ngay) {
      setError("Ngày bắt đầu không được lớn hơn ngày kết thúc.");
      return;
    }

    if (filter.den_ngay > getToday()) {
      setError("Ngày kết thúc không được lớn hơn ngày hiện tại.");
      return;
    }

    setError("");
    setQuickFilter("custom");
    setAppliedFilter({ ...filter });
  };

  // ====================================================
  // TÌM KIẾM
  // ====================================================

  const filteredDishes = useMemo(() => {
    const keyword = searchDish.trim().toLowerCase();

    return monBanChay.filter((item) => {
      return (
        String(item.ten_mon || "").toLowerCase().includes(keyword) ||
        String(item.danh_muc || "").toLowerCase().includes(keyword)
      );
    });
  }, [monBanChay, searchDish]);

  const filteredOrders = useMemo(() => {
    const keyword = searchOrder.trim().toLowerCase();

    return donHang.filter((item) => {
      return (
        String(item.ma_don || "").toLowerCase().includes(keyword) ||
        String(item.don_goi_mon_id || "").includes(keyword) ||
        String(item.ban_id || "").includes(keyword)
      );
    });
  }, [donHang, searchOrder]);

  const dishTotalPages = Math.max(
    1,
    Math.ceil(filteredDishes.length / pageSize)
  );

  const orderTotalPages = Math.max(
    1,
    Math.ceil(filteredOrders.length / pageSize)
  );

  const paginatedDishes = filteredDishes.slice(
    (dishPage - 1) * pageSize,
    dishPage * pageSize
  );

  const paginatedOrders = filteredOrders.slice(
    (orderPage - 1) * pageSize,
    orderPage * pageSize
  );

  useEffect(() => {
    setDishPage(1);
  }, [searchDish]);

  useEffect(() => {
    setOrderPage(1);
  }, [searchOrder]);

  useEffect(() => {
    if (dishPage > dishTotalPages) setDishPage(dishTotalPages);
  }, [dishPage, dishTotalPages]);

  useEffect(() => {
    if (orderPage > orderTotalPages) setOrderPage(orderTotalPages);
  }, [orderPage, orderTotalPages]);

  // ====================================================
  // XUẤT EXCEL
  // ====================================================

  const handleExportExcel = async () => {
    try {
      setExporting(true);

      const overviewRows = [
        ["BÁO CÁO THỐNG KÊ NHÀ HÀNG CƠM VIỆT"],
        ["Từ ngày", appliedFilter.tu_ngay],
        ["Đến ngày", appliedFilter.den_ngay],
        [],
        ["Chỉ tiêu", "Giá trị"],
        ["Tổng doanh thu", Number(tongQuan.doanh_thu || 0)],
        ["Số hóa đơn", Number(tongQuan.so_hoa_don || 0)],
        ["Tổng tiền hàng", Number(tongQuan.tong_tien_hang || 0)],
        ["Tổng giảm giá", Number(tongQuan.tong_giam_gia || 0)],
        ["Tổng tiền thuế", Number(tongQuan.tong_thue || 0)],
        ["Tỷ lệ giảm giá (%)", Number(tyLeGiamGia.toFixed(2))],
        ["Doanh thu thuần", Number(tongLoiNhuan.doanh_thu_thuan || 0)],
        ["Giá vốn", Number(tongLoiNhuan.gia_von || 0)],
        ["Lợi nhuận gộp", Number(tongLoiNhuan.loi_nhuan || 0)],
      ];

      const dailyRows = doanhThuNgay.map((item) => ({
        "Ngày": formatDate(item.ngay),
        "Số hóa đơn": Number(item.so_hoa_don || 0),
        "Tiền hàng": Number(item.tong_tien_hang || 0),
        "Giảm giá": Number(item.tong_giam_gia || 0),
        "Thuế": Number(item.tong_thue || 0),
        "Doanh thu": Number(item.doanh_thu || 0),
      }));

      const profitRows = loiNhuanNgay.map((item) => ({
        "Ngày thanh toán": formatDate(item.ngay),
        "Số hóa đơn": Number(item.so_hoa_don || 0),
        "Doanh thu thuần": Number(item.doanh_thu_thuan || 0),
        "Giá vốn": Number(item.gia_von || 0),
        "Lợi nhuận gộp": Number(item.loi_nhuan || 0),
      }));

      const monthlyRows = doanhThuThang.map((item) => ({
        "Tháng": formatMonth(item.thang),
        "Số hóa đơn": Number(item.so_hoa_don || 0),
        "Doanh thu": Number(item.doanh_thu || 0),
      }));

      // Top món và đơn hàng là dữ liệu toàn thời gian (không theo kỳ lọc)
      const dishRows = monBanChay.map((item, index) => ({
        "Xếp hạng": index + 1,
        "Tên món": item.ten_mon,
        "Danh mục": item.danh_muc || "",
        "Số lượng bán": Number(item.so_luong_ban || 0),
        "Doanh thu": Number(item.doanh_thu || 0),
        "Ghi chú": index === 0 ? "Dữ liệu toàn thời gian" : "",
      }));

      const orderRows = donHang.map((item, index) => ({
        "STT": index + 1,
        "Mã đơn": item.ma_don,
        "ID đơn gọi món": item.don_goi_mon_id,
        "ID bàn": item.ban_id,
        "Tạm tính": Number(item.tam_tinh || 0),
        "Ghi chú": index === 0 ? "Dữ liệu toàn thời gian" : "",
      }));

      const workbook = XLSX.utils.book_new();

      const addAoaSheet = (rows, name) => {
        XLSX.utils.book_append_sheet(
          workbook,
          XLSX.utils.aoa_to_sheet(rows),
          name
        );
      };

      const addJsonSheet = (rows, name) => {
        XLSX.utils.book_append_sheet(
          workbook,
          XLSX.utils.json_to_sheet(rows),
          name
        );
      };

      addAoaSheet(overviewRows, "Tong quan");
      addJsonSheet(dailyRows, "Doanh thu ngay");
      addJsonSheet(profitRows, "Loi nhuan");
      addJsonSheet(monthlyRows, "Doanh thu thang");
      addJsonSheet(dishRows, "Mon ban chay");
      addJsonSheet(orderRows, "Don hang");

      const fileName = `Bao_cao_Com_Viet_${appliedFilter.tu_ngay}_${appliedFilter.den_ngay}.xlsx`;

      XLSX.writeFile(workbook, fileName);
    } catch (err) {
      console.error("Lỗi xuất Excel:", err);
      setError("Không thể xuất file Excel. Vui lòng thử lại.");
    } finally {
      setExporting(false);
    }
  };

  // ====================================================
  // XUẤT PDF
  // ====================================================

  const handleExportPDF = () => {
    window.print();
  };

  // ====================================================
  // LÀM MỚI
  // ====================================================

  const handleRefresh = () => {
    loadData();
  };

  // ====================================================
  // RENDER
  // ====================================================

  const previousPeriod = getPreviousPeriod(
    appliedFilter.tu_ngay,
    appliedFilter.den_ngay
  );

  return (
    <div
      id="thong-ke-print"
      className="min-h-screen bg-[#f8f5ef] p-4 md:p-6 lg:p-8"
    >
      <div className="mx-auto max-w-[1600px] space-y-6">

        {/* HEADER */}
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center print:hidden">
          <div>
            <div className="flex items-center gap-2 text-sm font-medium text-[#a67c52]">
              <FiBarChart2 />
              Quản lý báo cáo
            </div>

            <h1 className="mt-2 text-2xl font-bold text-[#5c4033] md:text-3xl">
              Thống kê & Báo cáo
            </h1>

            <p className="mt-2 text-sm text-[#8b7968]">
              Theo dõi doanh thu, giá vốn và hiệu quả kinh doanh nhà hàng Cơm Việt
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleRefresh}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#d8c5ad] bg-white px-4 py-3 text-sm font-semibold text-[#5c4033] transition hover:bg-[#f5eee3] disabled:opacity-60"
            >
              <FiRefreshCw className={loading ? "animate-spin" : ""} />
              Làm mới
            </button>

            <button
              type="button"
              onClick={handleExportExcel}
              disabled={!data || exporting}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:opacity-50"
            >
              <FiDownload />
              {exporting ? "Đang xuất..." : "Xuất Excel"}
            </button>

            <button
              type="button"
              onClick={handleExportPDF}
              disabled={!data}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#5c4033] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#76523f] disabled:opacity-50"
            >
              <FiPrinter />
              Xuất PDF
            </button>
          </div>
        </div>

        {/* TIÊU ĐỀ BẢN IN */}
        <div className="hidden print:block">
          <h1 className="text-center text-2xl font-bold">
            BÁO CÁO THỐNG KÊ NHÀ HÀNG CƠM VIỆT
          </h1>

          <p className="mt-2 text-center text-sm">
            Từ ngày {formatDate(appliedFilter.tu_ngay)} đến ngày{" "}
            {formatDate(appliedFilter.den_ngay)}
          </p>
        </div>

        {/* BỘ LỌC */}
        <section className="rounded-2xl border border-[#eadfce] bg-white p-5 shadow-sm print:hidden">
          <div className="mb-5 flex items-center gap-2">
            <div className="rounded-xl bg-[#f8f1e7] p-2 text-[#a67c52]">
              <FiFilter size={19} />
            </div>

            <div>
              <h2 className="font-bold text-[#5c4033]">
                Bộ lọc thời gian
              </h2>

              <p className="text-xs text-[#a18d7b]">
                Chọn khoảng thời gian muốn thống kê
              </p>
            </div>
          </div>

          <div className="mb-5 flex flex-wrap gap-2">
            {[
              { id: "7days", label: "7 ngày qua" },
              { id: "30days", label: "30 ngày qua" },
              { id: "month", label: "Tháng này" },
              { id: "lastMonth", label: "Tháng trước" },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => applyQuickFilter(item.id)}
                className={`rounded-xl px-4 py-2.5 text-xs font-semibold transition ${
                  quickFilter === item.id
                    ? "bg-[#5c4033] text-white shadow-sm"
                    : "border border-[#eadfce] bg-[#fffdf9] text-[#8b684b] hover:bg-[#f8f1e7]"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <form
            onSubmit={handleFilter}
            className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_1fr_auto] md:items-end"
          >
            <div>
              <label className="mb-2 block text-sm font-medium text-[#6b5547]">
                Từ ngày
              </label>

              <input
                type="date"
                value={filter.tu_ngay}
                max={filter.den_ngay || getToday()}
                onChange={(event) =>
                  setFilter((prev) => ({
                    ...prev,
                    tu_ngay: event.target.value,
                  }))
                }
                className="w-full rounded-xl border border-[#e5d8c7] bg-[#fffdf9] px-4 py-3 text-sm text-[#5c4033] outline-none focus:border-[#a67c52] focus:ring-2 focus:ring-[#c8a97e]/20"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-[#6b5547]">
                Đến ngày
              </label>

              <input
                type="date"
                value={filter.den_ngay}
                min={filter.tu_ngay}
                max={getToday()}
                onChange={(event) =>
                  setFilter((prev) => ({
                    ...prev,
                    den_ngay: event.target.value,
                  }))
                }
                className="w-full rounded-xl border border-[#e5d8c7] bg-[#fffdf9] px-4 py-3 text-sm text-[#5c4033] outline-none focus:border-[#a67c52] focus:ring-2 focus:ring-[#c8a97e]/20"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex items-center justify-center gap-2 rounded-xl bg-[#5c4033] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#76523f] disabled:opacity-60"
            >
              <FiCalendar size={17} />
              Áp dụng
            </button>
          </form>
        </section>

        {/* LỖI */}
        {error && (
          <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 print:hidden">
            <FiAlertCircle className="mt-0.5 shrink-0" />

            <div className="flex-1">{error}</div>

            <button
              type="button"
              onClick={() => setError("")}
              className="rounded-lg p-1 hover:bg-red-100"
            >
              <FiX />
            </button>
          </div>
        )}

        {/* LOADING */}
        {loading && !data ? (
          <div className="flex min-h-[320px] flex-col items-center justify-center gap-3 rounded-2xl border border-[#eadfce] bg-white">
            <FiRefreshCw
              size={32}
              className="animate-spin text-[#a67c52]"
            />

            <p className="text-sm text-[#8b7968]">
              Đang tải dữ liệu thống kê...
            </p>
          </div>
        ) : data ? (
          <>
            {/* KỲ BÁO CÁO */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#eadfce] bg-[#fffaf3] px-4 py-3">
              <div className="flex items-center gap-2 text-sm text-[#6b5547]">
                <FiCalendar className="text-[#a67c52]" />

                <span>
                  Báo cáo từ{" "}
                  <strong>{formatDate(appliedFilter.tu_ngay)}</strong>
                  {" "}đến{" "}
                  <strong>{formatDate(appliedFilter.den_ngay)}</strong>
                </span>
              </div>

              <div className="flex items-center gap-2 text-xs text-[#8b7968]">
                <FiActivity />
                {loading ? "Đang cập nhật..." : "Dữ liệu đã cập nhật"}
              </div>
            </div>

            {/* TỔNG QUAN */}
            <section>
              <div className="mb-4 flex items-center gap-2">
                <FiActivity className="text-[#a67c52]" />

                <h2 className="font-bold text-[#5c4033]">
                  Tổng quan kinh doanh
                </h2>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                  title="Tổng tiền khách thanh toán"
                  value={formatMoney(tongQuan.doanh_thu)}
                  description="Doanh thu theo VIEW hiện tại"
                  icon={FiDollarSign}
                  growth={previousData ? revenueGrowth : null}
                  color="brown"
                />

                <StatCard
                  title="Số hóa đơn"
                  value={formatNumber(tongQuan.so_hoa_don)}
                  description="Tổng hóa đơn trong kỳ"
                  icon={FiShoppingBag}
                  growth={previousData ? invoiceGrowth : null}
                  color="blue"
                />

                <StatCard
                  title="Tổng tiền món ăn"
                  value={formatMoney(tongQuan.tong_tien_hang)}
                  description="Tổng tiền trước giảm giá"
                  icon={FiTrendingUp}
                  color="green"
                />

                <StatCard
                  title="Tổng giảm giá"
                  value={formatMoney(tongQuan.tong_giam_gia)}
                  description="Giá trị khuyến mãi"
                  icon={FiTag}
                  color="orange"
                />

                <StatCard
                  title="Tổng tiền thuế"
                  value={formatMoney(tongQuan.tong_thue)}
                  description={`Tỷ lệ giảm giá: ${formatPercent(tyLeGiamGia)}`}
                  icon={FiPercent}
                  color="gold"
                />

                <StatCard
                  title="Doanh thu thuần"
                  value={formatMoney(tongLoiNhuan.doanh_thu_thuan)}
                  description="Doanh thu sau giảm giá, chưa VAT"
                  icon={FiDollarSign}
                  color="blue"
                />

                <StatCard
                  title="Giá vốn hàng bán"
                  value={formatMoney(tongLoiNhuan.gia_von)}
                  description="Chi phí nguyên liệu theo định mức"
                  icon={FiShoppingBag}
                  color="orange"
                />

                <StatCard
                  title="Lãi sau khi trừ tiền nguyên liệu"
                  value={formatMoney(tongLoiNhuan.loi_nhuan)}
                  description="Doanh thu thuần trừ giá vốn"
                  icon={FiTrendingUp}
                  growth={previousData ? profitGrowth : null}
                  color="green"
                />
              </div>
            </section>

            {/* SO SÁNH KỲ TRƯỚC */}
            <section className="rounded-2xl border border-[#eadfce] bg-white p-5 shadow-sm">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <div className="flex items-center gap-2">
                    <FiTrendingUp className="text-[#a67c52]" />

                    <h2 className="font-bold text-[#5c4033]">
                      So sánh với kỳ trước
                    </h2>
                  </div>

                  <p className="mt-1 text-xs text-[#a18d7b]">
                    So sánh hai khoảng thời gian có cùng số ngày
                  </p>
                </div>

                {previousData && (
                  <span className="w-fit rounded-lg bg-[#f8f1e7] px-3 py-2 text-xs text-[#8b684b]">
                    Kỳ trước: {formatDate(previousPeriod.tu_ngay)}
                    {" – "}
                    {formatDate(previousPeriod.den_ngay)}
                  </span>
                )}
              </div>

              {previousData ? (
                <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="rounded-xl bg-[#f8f5ef] p-4">
                    <p className="text-xs text-[#8b7968]">
                      Doanh thu kỳ hiện tại
                    </p>

                    <p className="mt-2 text-xl font-bold text-[#5c4033]">
                      {formatMoney(tongQuan.doanh_thu)}
                    </p>
                  </div>

                  <div className="rounded-xl bg-[#f8f5ef] p-4">
                    <p className="text-xs text-[#8b7968]">
                      Doanh thu kỳ trước
                    </p>

                    <p className="mt-2 text-xl font-bold text-[#5c4033]">
                      {formatMoney(previousOverview.doanh_thu)}
                    </p>
                  </div>

                  <div className="rounded-xl bg-[#f8f5ef] p-4">
                    <p className="text-xs text-[#8b7968]">
                      Lợi nhuận kỳ hiện tại
                    </p>

                    <p className="mt-2 text-xl font-bold text-emerald-700">
                      {formatMoney(tongLoiNhuan.loi_nhuan)}
                    </p>
                  </div>

                  <div className="rounded-xl bg-[#f8f5ef] p-4">
                    <p className="text-xs text-[#8b7968]">
                      Lợi nhuận kỳ trước
                    </p>

                    <p className="mt-2 text-xl font-bold text-[#5c4033]">
                      {formatMoney(previousProfit)}
                    </p>
                  </div>

                  <div className="md:col-span-2">
                    {/* Mức thay đổi doanh thu */}
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <p className="text-sm font-medium text-[#6b5547]">
                        Mức thay đổi doanh thu
                      </p>

                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-sm font-bold ${
                          revenueGrowth.type === "up"
                            ? "bg-emerald-50 text-emerald-700"
                            : revenueGrowth.type === "down"
                              ? "bg-red-50 text-red-600"
                              : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {revenueGrowth.type === "up" ? (
                          <FiArrowUpRight />
                        ) : revenueGrowth.type === "down" ? (
                          <FiArrowDownRight />
                        ) : null}

                        {getGrowthLabel(revenueGrowth)}
                      </span>
                    </div>

                    <CompareBars
                      currentValue={tongQuan.doanh_thu}
                      previousValue={previousOverview.doanh_thu}
                      currentColor="bg-gradient-to-r from-[#a67c52] to-[#c8a97e]"
                    />

                    {/* Mức thay đổi lợi nhuận */}
                    <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                      <p className="text-sm font-medium text-[#6b5547]">
                        Mức thay đổi lợi nhuận
                      </p>

                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-sm font-bold ${
                          profitGrowth.type === "up"
                            ? "bg-emerald-50 text-emerald-700"
                            : profitGrowth.type === "down"
                              ? "bg-red-50 text-red-600"
                              : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {profitGrowth.type === "up" ? (
                          <FiArrowUpRight />
                        ) : profitGrowth.type === "down" ? (
                          <FiArrowDownRight />
                        ) : null}

                        {getGrowthLabel(profitGrowth)}
                      </span>
                    </div>

                    <CompareBars
                      currentValue={tongLoiNhuan.loi_nhuan}
                      previousValue={previousProfit}
                      currentColor="bg-gradient-to-r from-emerald-500 to-emerald-300"
                    />
                  </div>
                </div>
              ) : (
                <p className="mt-5 rounded-xl bg-[#fffaf3] p-4 text-sm text-[#8b7968]">
                  Chưa có dữ liệu kỳ trước để so sánh.
                </p>
              )}
            </section>

            {/* BIỂU ĐỒ */}
            <section>
              <div className="mb-4 flex items-center gap-2">
                <FiBarChart2 className="text-[#a67c52]" />

                <h2 className="font-bold text-[#5c4033]">
                  Phân tích doanh thu và lợi nhuận
                </h2>
              </div>

              <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                <RevenueChart
                  title="Doanh thu theo ngày"
                  subtitle="Theo khoảng thời gian đã chọn"
                  data={doanhThuNgay}
                  labelKey="ngay"
                  valueKey="doanh_thu"
                  formatLabel={formatDate}
                />

                <RevenueChart
                  title="Doanh thu theo tháng"
                  subtitle="Các tháng thuộc khoảng thời gian đã chọn"
                  data={doanhThuThang}
                  labelKey="thang"
                  valueKey="doanh_thu"
                  formatLabel={formatMonth}
                />

                <RevenueChart
                  title="Lợi nhuận gộp theo ngày"
                  subtitle="Doanh thu thuần trừ giá vốn nguyên liệu"
                  data={loiNhuanNgay}
                  labelKey="ngay"
                  valueKey="loi_nhuan"
                  formatLabel={formatDate}
                />

                <RevenueChart
                  title="Giá vốn theo ngày"
                  subtitle="Chi phí nguyên liệu của các hóa đơn đã thanh toán"
                  data={loiNhuanNgay}
                  labelKey="ngay"
                  valueKey="gia_von"
                  formatLabel={formatDate}
                />
              </div>
            </section>

            {/* TOP MÓN BÁN CHẠY */}
            <section className="overflow-hidden rounded-2xl border border-[#eadfce] bg-white shadow-sm">
              <div className="flex flex-col justify-between gap-4 border-b border-[#eee4d7] p-5 lg:flex-row lg:items-center">
                <div>
                  <div className="flex items-center gap-2">
                    <FiAward className="text-[#a67c52]" />

                    <h2 className="font-bold text-[#5c4033]">
                      Top món ăn bán chạy
                    </h2>
                  </div>

                  <p className="mt-1 text-xs text-[#a18d7b]">
                    Xếp hạng theo số lượng bán, dữ liệu toàn thời gian
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-[#a18d7b]" />

                    <input
                      type="text"
                      value={searchDish}
                      onChange={(event) =>
                        setSearchDish(event.target.value)
                      }
                      placeholder="Tìm tên món..."
                      className="w-full rounded-xl border border-[#e5d8c7] py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#a67c52] sm:w-52"
                    />
                  </div>

                  <span className="rounded-full bg-[#f8f1e7] px-3 py-2 text-xs font-semibold text-[#8b684b]">
                    {filteredDishes.length} món
                  </span>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] text-left text-sm">
                  <thead className="bg-[#fbf7f0] text-xs uppercase text-[#8b7968]">
                    <tr>
                      <th className="px-5 py-4">Hạng</th>
                      <th className="px-5 py-4">Tên món</th>
                      <th className="px-5 py-4">Danh mục</th>
                      <th className="px-5 py-4 text-right">Số lượng bán</th>
                      <th className="px-5 py-4 text-right">Doanh thu</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-[#f0e8dd]">
                    {paginatedDishes.map((item, index) => {
                      const rank =
                        (dishPage - 1) * pageSize + index + 1;

                      return (
                        <tr
                          key={item.id ?? `${item.ten_mon}-${index}`}
                          className="transition hover:bg-[#fffaf3]"
                        >
                          <td className="px-5 py-4">
                            <span
                              className={`flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold ${
                                rank === 1
                                  ? "bg-[#f5e4b9] text-[#8b641d]"
                                  : rank === 2
                                    ? "bg-gray-100 text-gray-600"
                                    : rank === 3
                                      ? "bg-orange-100 text-orange-700"
                                      : "bg-[#f8f1e7] text-[#8b684b]"
                              }`}
                            >
                              {rank}
                            </span>
                          </td>

                          <td className="px-5 py-4 font-semibold text-[#5c4033]">
                            {item.ten_mon}
                          </td>

                          <td className="px-5 py-4 text-[#8b7968]">
                            {item.danh_muc || "--"}
                          </td>

                          <td className="px-5 py-4 text-right font-semibold text-[#5c4033]">
                            {formatNumber(item.so_luong_ban)}
                          </td>

                          <td className="px-5 py-4 text-right font-bold text-[#a67c52]">
                            {formatMoney(item.doanh_thu)}
                          </td>
                        </tr>
                      );
                    })}

                    {filteredDishes.length === 0 && (
                      <tr>
                        <td
                          colSpan={5}
                          className="px-5 py-10 text-center text-[#a18d7b]"
                        >
                          Không tìm thấy món ăn phù hợp
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <Pagination
                page={dishPage}
                totalPages={dishTotalPages}
                onChange={setDishPage}
                total={filteredDishes.length}
                pageSize={pageSize}
              />
            </section>

            {/* DANH SÁCH ĐƠN HÀNG */}
            <section className="overflow-hidden rounded-2xl border border-[#eadfce] bg-white shadow-sm">
              <div className="flex flex-col justify-between gap-4 border-b border-[#eee4d7] p-5 lg:flex-row lg:items-center">
                <div>
                  <div className="flex items-center gap-2">
                    <FiFileText className="text-[#a67c52]" />

                    <h2 className="font-bold text-[#5c4033]">
                      Danh sách đơn hàng
                    </h2>
                  </div>

                  <p className="mt-1 text-xs text-[#a18d7b]">
                    20 đơn mới nhất theo ID, dữ liệu toàn thời gian
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-[#a18d7b]" />

                    <input
                      type="text"
                      value={searchOrder}
                      onChange={(event) =>
                        setSearchOrder(event.target.value)
                      }
                      placeholder="Tìm mã đơn, bàn..."
                      className="w-full rounded-xl border border-[#e5d8c7] py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#a67c52] sm:w-56"
                    />
                  </div>

                  <span className="rounded-full bg-[#f8f1e7] px-3 py-2 text-xs font-semibold text-[#8b684b]">
                    {filteredOrders.length} đơn
                  </span>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[620px] text-left text-sm">
                  <thead className="bg-[#fbf7f0] text-xs uppercase text-[#8b7968]">
                    <tr>
                      <th className="px-5 py-4">STT</th>
                      <th className="px-5 py-4">Mã đơn</th>
                      <th className="px-5 py-4">ID đơn gọi món</th>
                      <th className="px-5 py-4">Bàn</th>
                      <th className="px-5 py-4 text-right">Tạm tính</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-[#f0e8dd]">
                    {paginatedOrders.map((item, index) => (
                      <tr
                        key={item.don_goi_mon_id ?? `${item.ma_don}-${index}`}
                        className="transition hover:bg-[#fffaf3]"
                      >
                        <td className="px-5 py-4 text-[#8b7968]">
                          {(orderPage - 1) * pageSize + index + 1}
                        </td>

                        <td className="px-5 py-4 font-semibold text-[#5c4033]">
                          {item.ma_don || "--"}
                        </td>

                        <td className="px-5 py-4 text-[#8b7968]">
                          #{item.don_goi_mon_id}
                        </td>

                        <td className="px-5 py-4 text-[#8b7968]">
                          Bàn {item.ban_id ?? "--"}
                        </td>

                        <td className="px-5 py-4 text-right font-bold text-[#a67c52]">
                          {formatMoney(item.tam_tinh)}
                        </td>
                      </tr>
                    ))}

                    {filteredOrders.length === 0 && (
                      <tr>
                        <td
                          colSpan={5}
                          className="px-5 py-10 text-center text-[#a18d7b]"
                        >
                          Không tìm thấy đơn hàng phù hợp
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <Pagination
                page={orderPage}
                totalPages={orderTotalPages}
                onChange={setOrderPage}
                total={filteredOrders.length}
                pageSize={pageSize}
              />
            </section>

            {/* GHI CHÚ */}
            <div className="rounded-xl border border-[#eadfce] bg-[#fffaf3] p-4 text-xs leading-6 text-[#8b7968]">
              <strong className="text-[#5c4033]">
                Lưu ý về dữ liệu:
              </strong>

              <ul className="mt-2 list-disc space-y-1 pl-5">
                <li>
                  Doanh thu theo ngày và tháng lấy từ VIEW doanh thu hiện tại.
                </li>

                <li>
                  Doanh thu thuần được tính bằng tiền hàng trừ giảm giá,
                  chưa bao gồm VAT.
                </li>

                <li>
                  Giá vốn được tính từ định mức nguyên liệu và giá nhập
                  hiện tại trong kho.
                </li>

                <li>
                  Lợi nhuận gộp bằng doanh thu thuần trừ giá vốn,
                  chưa trừ chi phí vận hành.
                </li>

                <li>
                  Lợi nhuận được nhóm theo ngày thanh toán hóa đơn,
                  không phải ngày xuất kho.
                </li>

                <li>
                  Top món bán chạy và danh sách đơn hàng hiện lấy từ VIEW
                  chưa có cột ngày nên hiển thị dữ liệu toàn thời gian.
                </li>
              </ul>
            </div>
          </>
        ) : null}
      </div>

      {/* CSS IN PDF */}
      <style>
        {`
          @media print {
            @page {
              size: A4 landscape;
              margin: 12mm;
            }

            body {
              background: white !important;
              print-color-adjust: exact;
              -webkit-print-color-adjust: exact;
            }

            body * {
              visibility: hidden;
            }

            #thong-ke-print,
            #thong-ke-print * {
              visibility: visible;
            }

            #thong-ke-print {
              position: absolute;
              left: 0;
              top: 0;
              width: 100%;
              min-height: 0 !important;
              background: white !important;
            }

            button,
            input,
            form {
              display: none !important;
            }

            .print\\:hidden {
              display: none !important;
            }

            .print\\:block {
              display: block !important;
            }

            section,
            .rounded-2xl {
              break-inside: avoid;
              box-shadow: none !important;
            }

            table {
              width: 100%;
              border-collapse: collapse;
            }

            th,
            td {
              border: 1px solid #ddd !important;
              padding: 7px !important;
              font-size: 10px !important;
            }

            h1,
            h2,
            h3 {
              color: #5c4033 !important;
            }
          }
        `}
      </style>
    </div>
  );
}