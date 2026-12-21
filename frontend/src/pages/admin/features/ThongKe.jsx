
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  FiAlertCircle,
  FiArrowDownRight,
  FiArrowUpRight,
  FiAward,
  FiBarChart2,
  FiCalendar,
  FiChevronLeft,
  FiChevronRight,
  FiDollarSign,
  FiDownload,
  FiFileText,
  FiPercent,
  FiPrinter,
  FiRefreshCw,
  FiSearch,
  FiShoppingBag,
  FiTag,
  FiTrendingUp,
  FiX,
  FiPieChart,
  FiLayers,
} from "react-icons/fi";
import * as XLSX from "xlsx";
import { getThongKe } from "../../../services/thongKeService";

/* =========================================================
   1. CÁC HÀM TIỆN ÍCH
========================================================= */

const pad = (n) => String(n).padStart(2, "0");

const toISO = (date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

const getToday = () => toISO(new Date());

const getFirstDayOfMonth = () => {
  const now = new Date();
  return toISO(new Date(now.getFullYear(), now.getMonth(), 1));
};

const addDays = (dateString, amount) => {
  const [year, month, day] = dateString.split("-").map(Number);
  const date = new Date(year, month - 1, day);

  date.setDate(date.getDate() + amount);

  return toISO(date);
};

/* Tính khoảng thời gian trước đó có cùng số ngày */
const getPreviousPeriod = (from, to) => {
  const totalDays =
    Math.round(
      (new Date(`${to}T00:00:00`) -
        new Date(`${from}T00:00:00`)) /
        86400000
    ) + 1;

  const previousEnd = addDays(from, -1);

  return {
    tu_ngay: addDays(previousEnd, -(totalDays - 1)),
    den_ngay: previousEnd,
  };
};

const formatDate = (value) => {
  if (!value) return "--";

  const parts = String(value).slice(0, 10).split("-");

  return parts.length === 3
    ? `${parts[2]}/${parts[1]}/${parts[0]}`
    : value;
};

const shortDate = (value) => {
  const parts = String(value).slice(0, 10).split("-");

  return parts.length === 3
    ? `${parts[2]}/${parts[1]}`
    : value;
};

const formatMonth = (value) => {
  if (!value) return "--";

  const parts = String(value).slice(0, 7).split("-");

  return parts.length === 2
    ? `T${parts[1]}/${parts[0]}`
    : value;
};

const num = (value) => Number(value || 0);

const formatMoney = (value) =>
  `${num(value).toLocaleString("vi-VN")} ₫`;

const formatNumber = (value) =>
  num(value).toLocaleString("vi-VN");

const formatPercent = (value) =>
  `${num(value).toFixed(1)}%`;

const compact = (value) => {
  const absolute = Math.abs(value);

  if (absolute >= 1e9) {
    return `${(value / 1e9).toFixed(1)}tỷ`;
  }

  if (absolute >= 1e6) {
    return `${(value / 1e6).toFixed(1)}tr`;
  }

  if (absolute >= 1e3) {
    return `${Math.round(value / 1e3)}k`;
  }

  return String(Math.round(value));
};

/* Tính tỷ lệ tăng hoặc giảm so với kỳ trước */
const getGrowth = (current, previous) => {
  const now = num(current);
  const before = num(previous);

  if (before === 0) {
    return {
      value: now > 0 ? 100 : 0,
      type: now > 0 ? "up" : "equal",
      isNew: now > 0,
    };
  }

  const percent = ((now - before) / Math.abs(before)) * 100;

  return {
    value: Math.abs(percent),
    type:
      percent > 0
        ? "up"
        : percent < 0
          ? "down"
          : "equal",
    isNew: false,
  };
};

const growthLabel = (growth) =>
  growth.isNew
    ? "Mới phát sinh"
    : `${growth.type === "up" ? "+" : growth.type === "down" ? "-" : ""}${growth.value.toFixed(1)}%`;

/* =========================================================
   2. MÀU SẮC GIAO DIỆN
========================================================= */

const C = {
  ink: "#2b2118",
  sub: "#7a6a5b",
  line: "#e9e0d3",
  bg: "#f6f2ea",
  rev: "#b4532a",
  cost: "#d9a441",
  profit: "#2f7d5b",
  blue: "#3b6ea5",
  plum: "#7b4b7a",
  grey: "#cfc3b2",
};

const PALETTE = [
  C.rev,
  C.profit,
  C.cost,
  C.blue,
  C.plum,
  "#c0653d",
  "#4f9a94",
  "#8a8f3c",
];

/* =========================================================
   3. KHUNG BIỂU ĐỒ
========================================================= */

function Panel({
  title,
  sub,
  icon: Icon,
  right,
  children,
  className = "",
}) {
  return (
    <div
      className={`rounded-2xl border border-[#e9e0d3] bg-white p-5 ${className}`}
    >
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          {Icon && (
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#f6f2ea] text-[#b4532a]">
              <Icon size={18} />
            </span>
          )}

          <div>
            <h3 className="font-bold text-[#2b2118]">
              {title}
            </h3>

            {sub && (
              <p className="text-xs text-[#7a6a5b]">
                {sub}
              </p>
            )}
          </div>
        </div>

        {right}
      </div>

      {children}
    </div>
  );
}

const Empty = ({ h = 220 }) => (
  <div
    style={{ height: h }}
    className="flex items-center justify-center text-sm text-[#7a6a5b]"
  >
    Chưa có dữ liệu trong khoảng thời gian này
  </div>
);

/* =========================================================
   4. BIỂU ĐỒ ĐƯỜNG
========================================================= */

function LineChart({
  data,
  labelKey,
  series,
  format = formatMoney,
  area = true,
  height = 260,
  unit,
}) {
  const [hover, setHover] = useState(null);

  if (!data.length) {
    return <Empty h={height} />;
  }

  const W = 640;
  const H = height;
  const L = 48;
  const R = 12;
  const T = 12;
  const B = 28;

  const allValues = series.flatMap((item) =>
    data.map((row) => num(row[item.key]))
  );

  const max = Math.max(...allValues, 1);
  const min = Math.min(...allValues, 0);
  const span = max - min || 1;

  const x = (index) =>
    L +
    (data.length === 1
      ? (W - L - R) / 2
      : (index / (data.length - 1)) * (W - L - R));

  const y = (value) =>
    T + (1 - (value - min) / span) * (H - T - B);

  const ticks = [0, 0.25, 0.5, 0.75, 1].map(
    (value) => min + span * value
  );

  const step = Math.ceil(data.length / 7);

  return (
    <div className="relative">
      <div className="mb-2 flex flex-wrap gap-4 text-xs text-[#7a6a5b]">
        {series.map((item) => (
          <span
            key={item.key}
            className="inline-flex items-center gap-1.5"
          >
            <i
              className="h-2.5 w-2.5 rounded-full"
              style={{ background: item.color }}
            />

            {item.name}
          </span>
        ))}
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full"
        onMouseLeave={() => setHover(null)}
      >
        {ticks.map((tick, index) => (
          <g key={index}>
            <line
              x1={L}
              x2={W - R}
              y1={y(tick)}
              y2={y(tick)}
              stroke={C.line}
              strokeDasharray="3 4"
            />

            <text
              x={L - 6}
              y={y(tick) + 3}
              textAnchor="end"
              fontSize="10"
              fill={C.sub}
            >
              {unit === "%"
                ? `${tick.toFixed(0)}%`
                : compact(tick)}
            </text>
          </g>
        ))}

        {series.map((item, seriesIndex) => {
          const points = data.map(
            (row, index) =>
              `${x(index)},${y(num(row[item.key]))}`
          );

          return (
            <g key={item.key}>
              {area && seriesIndex === 0 && (
                <polygon
                  points={`
                    ${x(0)},${y(Math.max(min, 0))}
                    ${points.join(" ")}
                    ${x(data.length - 1)},${y(Math.max(min, 0))}
                  `}
                  fill={item.color}
                  opacity="0.12"
                />
              )}

              <polyline
                points={points.join(" ")}
                fill="none"
                stroke={item.color}
                strokeWidth="2.5"
                strokeLinejoin="round"
                strokeLinecap="round"
              />

              {data.length <= 31 &&
                data.map((row, index) => (
                  <circle
                    key={index}
                    cx={x(index)}
                    cy={y(num(row[item.key]))}
                    r={hover === index ? 5 : 2.5}
                    fill="#fff"
                    stroke={item.color}
                    strokeWidth="2"
                  />
                ))}
            </g>
          );
        })}

        {data.map((row, index) => (
          <g key={index}>
            {index % step === 0 && (
              <text
                x={x(index)}
                y={H - 8}
                textAnchor="middle"
                fontSize="10"
                fill={C.sub}
              >
                {String(row[labelKey]).length > 7
                  ? shortDate(row[labelKey])
                  : row[labelKey]}
              </text>
            )}

            <rect
              x={
                x(index) -
                (W - L - R) / data.length / 2
              }
              y={T}
              width={(W - L - R) / data.length}
              height={H - T - B}
              fill="transparent"
              onMouseEnter={() => setHover(index)}
            />
          </g>
        ))}

        {hover !== null && (
          <line
            x1={x(hover)}
            x2={x(hover)}
            y1={T}
            y2={H - B}
            stroke={C.ink}
            opacity="0.25"
          />
        )}
      </svg>

      {hover !== null && (
        <div className="pointer-events-none absolute right-2 top-8 rounded-lg bg-[#2b2118] px-3 py-2 text-xs text-white shadow-lg">
          <p className="mb-1 font-semibold">
            {formatDate(data[hover][labelKey])}
          </p>

          {series.map((item) => (
            <p
              key={item.key}
              className="flex items-center gap-2"
            >
              <i
                className="h-2 w-2 rounded-full"
                style={{ background: item.color }}
              />

              {item.name}:{" "}
              {unit === "%"
                ? formatPercent(data[hover][item.key])
                : format(data[hover][item.key])}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}

/* =========================================================
   5. BIỂU ĐỒ CỘT
========================================================= */

function BarChart({
  data,
  labelKey,
  valueKey,
  color = C.rev,
  format = formatMoney,
  labelFmt = (value) => value,
  height = 240,
}) {
  const [hover, setHover] = useState(null);

  if (!data.length) {
    return <Empty h={height} />;
  }

  const max = Math.max(
    ...data.map((item) => Math.abs(num(item[valueKey]))),
    1
  );

  return (
    <div className="overflow-x-auto">
      <div
        className="flex items-end gap-2 border-b border-[#e9e0d3] px-1"
        style={{
          height,
          minWidth: data.length * 36,
        }}
      >
        {data.map((item, index) => {
          const value = num(item[valueKey]);

          const barHeight = value
            ? Math.max((Math.abs(value) / max) * 100, 3)
            : 0;

          return (
            <div
              key={index}
              className="relative flex h-full min-w-[30px] flex-1 flex-col items-center justify-end"
              onMouseEnter={() => setHover(index)}
              onMouseLeave={() => setHover(null)}
            >
              {hover === index && (
                <div className="pointer-events-none absolute bottom-full z-10 mb-1 whitespace-nowrap rounded-lg bg-[#2b2118] px-2.5 py-1.5 text-xs text-white">
                  {labelFmt(item[labelKey])}:{" "}
                  {format(value)}
                </div>
              )}

              <div
                className="w-full max-w-[40px] rounded-t-md transition-opacity"
                style={{
                  height: `${barHeight}%`,
                  background:
                    value < 0 ? "#c0392b" : color,
                  opacity:
                    hover === null || hover === index
                      ? 1
                      : 0.55,
                }}
              />
            </div>
          );
        })}
      </div>

      <div
        className="flex gap-2 px-1 pt-1.5"
        style={{ minWidth: data.length * 36 }}
      >
        {data.map((item, index) => (
          <span
            key={index}
            className="min-w-[30px] flex-1 truncate text-center text-[10px] text-[#7a6a5b]"
          >
            {labelFmt(item[labelKey])}
          </span>
        ))}
      </div>
    </div>
  );
}

/* =========================================================
   6. BIỂU ĐỒ TRÒN
========================================================= */

function Donut({ items, centerLabel, centerValue }) {
  const [hover, setHover] = useState(null);

  const total = items.reduce(
    (sum, item) => sum + Math.max(item.value, 0),
    0
  );

  if (!total) {
    return <Empty h={200} />;
  }

  const radius = 70;
  const circumference = 2 * Math.PI * radius;

  let accumulated = 0;

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row">
      <svg
        viewBox="0 0 200 200"
        className="h-48 w-48 shrink-0 -rotate-90"
      >
        {items.map((item, index) => {
          const length =
            (Math.max(item.value, 0) / total) *
            circumference;

          const element = (
            <circle
              key={index}
              cx="100"
              cy="100"
              r={radius}
              fill="none"
              stroke={item.color}
              strokeWidth={hover === index ? 30 : 24}
              strokeDasharray={`${length} ${circumference - length}`}
              strokeDashoffset={-accumulated}
              onMouseEnter={() => setHover(index)}
              onMouseLeave={() => setHover(null)}
            />
          );

          accumulated += length;

          return element;
        })}

        <g
          className="rotate-90"
          style={{ transformOrigin: "100px 100px" }}
        >
          <text
            x="100"
            y="96"
            textAnchor="middle"
            fontSize="11"
            fill={C.sub}
          >
            {hover !== null
              ? items[hover].name
              : centerLabel}
          </text>

          <text
            x="100"
            y="116"
            textAnchor="middle"
            fontSize="15"
            fontWeight="700"
            fill={C.ink}
          >
            {hover !== null
              ? formatPercent(
                  (items[hover].value / total) * 100
                )
              : centerValue}
          </text>
        </g>
      </svg>

      <ul className="w-full space-y-2 text-sm">
        {items.map((item, index) => (
          <li
            key={index}
            className="flex items-center justify-between gap-3"
            onMouseEnter={() => setHover(index)}
            onMouseLeave={() => setHover(null)}
          >
            <span className="flex items-center gap-2 text-[#2b2118]">
              <i
                className="h-3 w-3 rounded-sm"
                style={{ background: item.color }}
              />

              {item.name}
            </span>

            <span className="text-right text-xs text-[#7a6a5b]">
              <b className="text-[#2b2118]">
                {item.display}
              </b>{" "}
              · {formatPercent((item.value / total) * 100)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* =========================================================
   7. BIỂU ĐỒ THANH XẾP HẠNG
========================================================= */

function HBars({ items, color = C.rev }) {
  if (!items.length) {
    return <Empty h={160} />;
  }

  const max = Math.max(
    ...items.map((item) => item.value),
    1
  );

  return (
    <ul className="space-y-3">
      {items.map((item, index) => (
        <li key={index}>
          <div className="mb-1 flex justify-between gap-3 text-xs">
            <span className="truncate font-medium text-[#2b2118]">
              {index + 1}. {item.name}
            </span>

            <span className="shrink-0 text-[#7a6a5b]">
              {item.display}
            </span>
          </div>

          <div className="h-2.5 overflow-hidden rounded-full bg-[#f1ebe0]">
            <div
              className="h-full rounded-full"
              style={{
                width: `${(item.value / max) * 100}%`,
                background:
                  PALETTE[index % PALETTE.length] || color,
              }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

/* =========================================================
   8. THẺ CHỈ SỐ
========================================================= */

function Kpi({
  title,
  value,
  note,
  icon: Icon,
  growth,
  tone = C.rev,
}) {
  return (
    <div className="rounded-2xl border border-[#e9e0d3] bg-white p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm text-[#7a6a5b]">
          {title}
        </p>

        <span
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white"
          style={{ background: tone }}
        >
          <Icon size={17} />
        </span>
      </div>

      <p className="mt-2 break-words text-xl font-bold text-[#2b2118] sm:text-2xl">
        {value}
      </p>

      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
        {growth && (
          <span
            className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 font-semibold ${
              growth.type === "up"
                ? "bg-emerald-50 text-emerald-700"
                : growth.type === "down"
                  ? "bg-red-50 text-red-600"
                  : "bg-stone-100 text-stone-600"
            }`}
          >
            {growth.type === "up" ? (
              <FiArrowUpRight />
            ) : growth.type === "down" ? (
              <FiArrowDownRight />
            ) : null}

            {growthLabel(growth)}
          </span>
        )}

        <span className="text-[#7a6a5b]">
          {note}
        </span>
      </div>
    </div>
  );
}

/* =========================================================
   9. PHÂN TRANG
========================================================= */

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

  const buttonClass =
    "rounded-lg border border-[#e9e0d3] p-2 text-[#2b2118] hover:bg-[#f6f2ea] disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t border-[#e9e0d3] px-5 py-4 sm:flex-row print:hidden">
      <p className="text-xs text-[#7a6a5b]">
        Đang hiển thị {start}–{end} trên tổng số {total} kết quả
      </p>

      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
          className={buttonClass}
        >
          <FiChevronLeft />
        </button>

        <span className="rounded-lg bg-[#2b2118] px-4 py-2 text-xs font-semibold text-white">
          Trang {page} / {totalPages}
        </span>

        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onChange(page + 1)}
          className={buttonClass}
        >
          <FiChevronRight />
        </button>
      </div>
    </div>
  );
}

/* =========================================================
   10. Ô TÌM KIẾM
========================================================= */

const SearchBox = ({
  value,
  onChange,
  placeholder,
}) => (
  <div className="relative">
    <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-[#7a6a5b]" />

    <input
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      className="w-full rounded-xl border border-[#e9e0d3] py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#b4532a] sm:w-56"
    />
  </div>
);

/* =========================================================
   11. TRANG THỐNG KÊ
========================================================= */

const WEEKDAYS = [
  "CN",
  "T2",
  "T3",
  "T4",
  "T5",
  "T6",
  "T7",
];

export default function ThongKe() {
  /* -------------------------------------------------------
     STATE
  ------------------------------------------------------- */

  const initial = {
    tu_ngay: getFirstDayOfMonth(),
    den_ngay: getToday(),
  };

  const [filter, setFilter] = useState(initial);
  const [applied, setApplied] = useState(initial);

  const [quick, setQuick] = useState("month");

  const [data, setData] = useState(null);
  const [prev, setPrev] = useState(null);

  const [todayData, setTodayData] = useState(null);
  const [yesterdayData, setYesterdayData] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [exporting, setExporting] = useState(false);

  const [searchDish, setSearchDish] = useState("");
  const [searchOrder, setSearchOrder] = useState("");

  const [dishPage, setDishPage] = useState(1);
  const [orderPage, setOrderPage] = useState(1);

  const pageSize = 5;

  const reqId = useRef(0);

  /* -------------------------------------------------------
     TẢI DỮ LIỆU
  ------------------------------------------------------- */

  const loadData = useCallback(async () => {
    const myRequest = ++reqId.current;

    try {
      setLoading(true);
      setError("");

      const previousPeriod = getPreviousPeriod(
        applied.tu_ngay,
        applied.den_ngay
      );

      const today = getToday();

      const [
        currentResult,
        previousResult,
        todayResult,
        yesterdayResult,
      ] = await Promise.allSettled([
        getThongKe(
          applied.tu_ngay,
          applied.den_ngay
        ),

        getThongKe(
          previousPeriod.tu_ngay,
          previousPeriod.den_ngay
        ),

        getThongKe(today, today),

        getThongKe(
          addDays(today, -1),
          addDays(today, -1)
        ),
      ]);

      if (myRequest !== reqId.current) return;

      if (currentResult.status === "rejected") {
        throw currentResult.reason;
      }

      setData(currentResult.value);

      setPrev(
        previousResult.status === "fulfilled"
          ? previousResult.value
          : null
      );

      setTodayData(
        todayResult.status === "fulfilled"
          ? todayResult.value
          : null
      );

      setYesterdayData(
        yesterdayResult.status === "fulfilled"
          ? yesterdayResult.value
          : null
      );
    } catch (err) {
      if (myRequest !== reqId.current) return;

      setError(
        err?.response?.data?.message ||
          err.message ||
          "Không thể tải dữ liệu thống kê."
      );
    } finally {
      if (myRequest === reqId.current) {
        setLoading(false);
      }
    }
  }, [applied]);

  useEffect(() => {
    loadData();

    return () => {
      reqId.current += 1;
    };
  }, [loadData]);

  /* -------------------------------------------------------
     LẤY DỮ LIỆU TỪ API
  ------------------------------------------------------- */

  const tq = data?.tong_quan || {};
  const ptq = prev?.tong_quan || {};

  const dtNgay = data?.doanh_thu_ngay || [];
  const dtThang = data?.doanh_thu_thang || [];

  const lnNgay = data?.loi_nhuan_theo_ngay || [];

  const monBanChay = data?.mon_ban_chay || [];
  const donHang = data?.don_hang || [];

  /* -------------------------------------------------------
     TÍNH TỔNG DOANH THU THUẦN, GIÁ VỐN, LỢI NHUẬN
  ------------------------------------------------------- */

  const sum = useMemo(
    () =>
      lnNgay.reduce(
        (result, item) => ({
          doanh_thu_thuan:
            result.doanh_thu_thuan +
            num(item.doanh_thu_thuan),

          gia_von:
            result.gia_von + num(item.gia_von),

          loi_nhuan:
            result.loi_nhuan + num(item.loi_nhuan),

          so_hoa_don:
            result.so_hoa_don + num(item.so_hoa_don),
        }),
        {
          doanh_thu_thuan: 0,
          gia_von: 0,
          loi_nhuan: 0,
          so_hoa_don: 0,
        }
      ),
    [lnNgay]
  );

  const prevProfit = useMemo(
    () =>
      (prev?.loi_nhuan_theo_ngay || []).reduce(
        (total, item) =>
          total + num(item.loi_nhuan),
        0
      ),
    [prev]
  );

  /* -------------------------------------------------------
     CÁC CHỈ SỐ TỔNG HỢP
  ------------------------------------------------------- */

  const discountRate =
    num(tq.tong_tien_hang) > 0
      ? (num(tq.tong_giam_gia) /
          num(tq.tong_tien_hang)) *
        100
      : 0;

  const margin =
    sum.doanh_thu_thuan > 0
      ? (sum.loi_nhuan / sum.doanh_thu_thuan) * 100
      : 0;

  const avgInvoice =
    num(tq.so_hoa_don) > 0
      ? num(tq.doanh_thu) / num(tq.so_hoa_don)
      : 0;

  const prevAvg =
    num(ptq.so_hoa_don) > 0
      ? num(ptq.doanh_thu) / num(ptq.so_hoa_don)
      : 0;

  const revG = getGrowth(
    tq.doanh_thu,
    ptq.doanh_thu
  );

  const invG = getGrowth(
    tq.so_hoa_don,
    ptq.so_hoa_don
  );

  const profG = getGrowth(
    sum.loi_nhuan,
    prevProfit
  );

  const avgG = getGrowth(
    avgInvoice,
    prevAvg
  );

  /* -------------------------------------------------------
     SO SÁNH HÔM NAY VỚI HÔM QUA
     Không phụ thuộc bộ lọc ngày
  ------------------------------------------------------- */

  const dayStats = (dayData) => {
    const overview = dayData?.tong_quan || {};

    const profit = (
      dayData?.loi_nhuan_theo_ngay || []
    ).reduce(
      (total, item) =>
        total + num(item.loi_nhuan),
      0
    );

    const invoiceCount = num(
      overview.so_hoa_don
    );

    return {
      rev: num(overview.doanh_thu),
      inv: invoiceCount,
      profit,
      avg:
        invoiceCount > 0
          ? num(overview.doanh_thu) / invoiceCount
          : 0,
    };
  };

  const td = dayStats(todayData);
  const yd = dayStats(yesterdayData);

  /* -------------------------------------------------------
     DỮ LIỆU BIỂU ĐỒ BIÊN LỢI NHUẬN
  ------------------------------------------------------- */

  const marginDaily = useMemo(
    () =>
      lnNgay.map((item) => ({
        ngay: item.ngay,

        bien:
          num(item.doanh_thu_thuan) > 0
            ? (num(item.loi_nhuan) /
                num(item.doanh_thu_thuan)) *
              100
            : 0,
      })),
    [lnNgay]
  );

  /* -------------------------------------------------------
     DOANH THU THEO THỨ
  ------------------------------------------------------- */

  const weekday = useMemo(() => {
    const result = WEEKDAYS.map((day) => ({
      w: day,
      doanh_thu: 0,
    }));

    dtNgay.forEach((item) => {
      const [year, month, day] = String(
        item.ngay
      )
        .slice(0, 10)
        .split("-")
        .map(Number);

      if (year) {
        const dayIndex = new Date(
          year,
          month - 1,
          day
        ).getDay();

        result[dayIndex].doanh_thu += num(
          item.doanh_thu
        );
      }
    });

    return [...result.slice(1), result[0]];
  }, [dtNgay]);

  /* -------------------------------------------------------
     NGÀY CÓ DOANH THU CAO NHẤT
  ------------------------------------------------------- */

  const bestDay = useMemo(
    () =>
      dtNgay.reduce(
        (best, item) =>
          num(item.doanh_thu) >
          num(best?.doanh_thu)
            ? item
            : best,
        null
      ),
    [dtNgay]
  );

  /* -------------------------------------------------------
     DOANH THU THEO DANH MỤC
  ------------------------------------------------------- */

  const byCategory = useMemo(() => {
    const categoryMap = {};

    monBanChay.forEach((item) => {
      const category = item.danh_muc || "Khác";

      categoryMap[category] =
        (categoryMap[category] || 0) +
        num(item.doanh_thu);
    });

    return Object.entries(categoryMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([name, value], index) => ({
        name,
        value,
        display: formatMoney(value),
        color: PALETTE[index % PALETTE.length],
      }));
  }, [monBanChay]);

  /* -------------------------------------------------------
     TOP MÓN THEO SỐ LƯỢNG
  ------------------------------------------------------- */

  const topQty = useMemo(
    () =>
      [...monBanChay]
        .sort(
          (a, b) =>
            num(b.so_luong_ban) -
            num(a.so_luong_ban)
        )
        .slice(0, 6)
        .map((item) => ({
          name: item.ten_mon,
          value: num(item.so_luong_ban),
          display: `${formatNumber(item.so_luong_ban)} phần`,
        })),
    [monBanChay]
  );

  /* -------------------------------------------------------
     TOP MÓN THEO DOANH THU
  ------------------------------------------------------- */

  const topRev = useMemo(
    () =>
      [...monBanChay]
        .sort(
          (a, b) =>
            num(b.doanh_thu) - num(a.doanh_thu)
        )
        .slice(0, 6)
        .map((item) => ({
          name: item.ten_mon,
          value: num(item.doanh_thu),
          display: formatMoney(item.doanh_thu),
        })),
    [monBanChay]
  );

  /* -------------------------------------------------------
     CƠ CẤU GIÁ VỐN VÀ LỢI NHUẬN
  ------------------------------------------------------- */

  const structure = [
    {
      name: "Giá vốn nguyên liệu",
      value: sum.gia_von,
      display: formatMoney(sum.gia_von),
      color: C.cost,
    },
    {
      name: "Lợi nhuận gộp",
      value: Math.max(sum.loi_nhuan, 0),
      display: formatMoney(sum.loi_nhuan),
      color: C.profit,
    },
  ];

  /* -------------------------------------------------------
     CƠ CẤU CÁC KHOẢN TRÊN BÁO CÁO
  ------------------------------------------------------- */

  const payment = [
    {
      name: "Doanh thu thuần",
      value: sum.doanh_thu_thuan,
      display: formatMoney(sum.doanh_thu_thuan),
      color: C.blue,
    },
    {
      name: "Thuế",
      value: num(tq.tong_thue),
      display: formatMoney(tq.tong_thue),
      color: C.plum,
    },
    {
      name: "Giảm giá",
      value: num(tq.tong_giam_gia),
      display: formatMoney(tq.tong_giam_gia),
      color: C.rev,
    },
  ];

  /* =======================================================
     12. LỌC NHANH THEO THỜI GIAN
  ======================================================= */

  const applyQuick = (type) => {
    const today = getToday();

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
      const now = new Date();

      const lastMonth = new Date(
        now.getFullYear(),
        now.getMonth(),
        0
      );

      from = toISO(
        new Date(
          lastMonth.getFullYear(),
          lastMonth.getMonth(),
          1
        )
      );

      to = toISO(lastMonth);
    }

    const newFilter = {
      tu_ngay: from,
      den_ngay: to,
    };

    setFilter(newFilter);
    setApplied(newFilter);
    setQuick(type);
  };

  /* =======================================================
     13. ÁP DỤNG BỘ LỌC TÙY CHỈNH
  ======================================================= */

  const handleFilter = (event) => {
    event.preventDefault();

    if (!filter.tu_ngay || !filter.den_ngay) {
      return setError(
        "Vui lòng chọn đầy đủ ngày bắt đầu và ngày kết thúc."
      );
    }

    if (filter.tu_ngay > filter.den_ngay) {
      return setError(
        "Ngày bắt đầu không được lớn hơn ngày kết thúc."
      );
    }

    if (filter.den_ngay > getToday()) {
      return setError(
        "Ngày kết thúc không được lớn hơn ngày hiện tại."
      );
    }

    setError("");
    setQuick("custom");
    setApplied({ ...filter });
  };

  /* =======================================================
     14. TÌM KIẾM MÓN ĂN
  ======================================================= */

  const filteredDishes = useMemo(() => {
    const keyword = searchDish.trim().toLowerCase();

    return monBanChay.filter(
      (item) =>
        String(item.ten_mon || "")
          .toLowerCase()
          .includes(keyword) ||
        String(item.danh_muc || "")
          .toLowerCase()
          .includes(keyword)
    );
  }, [monBanChay, searchDish]);

  /* =======================================================
     15. TÌM KIẾM ĐƠN HÀNG
  ======================================================= */

  const filteredOrders = useMemo(() => {
    const keyword = searchOrder.trim().toLowerCase();

    return donHang.filter(
      (item) =>
        String(item.ma_don || "")
          .toLowerCase()
          .includes(keyword) ||
        String(item.don_goi_mon_id || "")
          .includes(keyword) ||
        String(item.ban_id || "")
          .includes(keyword)
    );
  }, [donHang, searchOrder]);

  /* =======================================================
     16. PHÂN TRANG
  ======================================================= */

  const dishPages = Math.max(
    1,
    Math.ceil(filteredDishes.length / pageSize)
  );

  const orderPages = Math.max(
    1,
    Math.ceil(filteredOrders.length / pageSize)
  );

  const pagedDishes = filteredDishes.slice(
    (dishPage - 1) * pageSize,
    dishPage * pageSize
  );

  const pagedOrders = filteredOrders.slice(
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
    if (dishPage > dishPages) {
      setDishPage(dishPages);
    }
  }, [dishPage, dishPages]);

  useEffect(() => {
    if (orderPage > orderPages) {
      setOrderPage(orderPages);
    }
  }, [orderPage, orderPages]);

  /* =======================================================
     17. XUẤT FILE EXCEL
  ======================================================= */

  const handleExportExcel = () => {
    try {
      setExporting(true);

      const workbook = XLSX.utils.book_new();

      const overviewRows = [
        ["BÁO CÁO THỐNG KÊ NHÀ HÀNG CƠM VIỆT"],
        ["Từ ngày", applied.tu_ngay],
        ["Đến ngày", applied.den_ngay],
        [],
        ["Chỉ tiêu", "Giá trị"],

        ["Tổng tiền đã thu", num(tq.doanh_thu)],
        ["Số hóa đơn đã thanh toán", num(tq.so_hoa_don)],

        [
          "Giá trị trung bình mỗi hóa đơn",
          Math.round(avgInvoice),
        ],

        ["Tổng tiền hàng", num(tq.tong_tien_hang)],
        ["Tổng tiền giảm giá", num(tq.tong_giam_gia)],
        ["Tổng tiền thuế", num(tq.tong_thue)],

        [
          "Tỷ lệ giảm giá (%)",
          Number(discountRate.toFixed(2)),
        ],

        ["Doanh thu thuần", sum.doanh_thu_thuan],
        ["Giá vốn nguyên liệu", sum.gia_von],
        ["Lợi nhuận gộp", sum.loi_nhuan],

        [
          "Biên lợi nhuận (%)",
          Number(margin.toFixed(2)),
        ],
      ];

      XLSX.utils.book_append_sheet(
        workbook,
        XLSX.utils.aoa_to_sheet(overviewRows),
        "Tong quan"
      );

      const addSheet = (rows, name) => {
        XLSX.utils.book_append_sheet(
          workbook,
          XLSX.utils.json_to_sheet(rows),
          name
        );
      };

      addSheet(
        dtNgay.map((item) => ({
          "Ngày": formatDate(item.ngay),
          "Số hóa đơn": num(item.so_hoa_don),
          "Tiền hàng": num(item.tong_tien_hang),
          "Giảm giá": num(item.tong_giam_gia),
          "Thuế": num(item.tong_thue),
          "Tổng tiền đã thu": num(item.doanh_thu),
        })),
        "Doanh thu ngay"
      );

      addSheet(
        lnNgay.map((item) => ({
          "Ngày thanh toán": formatDate(item.ngay),
          "Số hóa đơn": num(item.so_hoa_don),
          "Doanh thu thuần": num(item.doanh_thu_thuan),
          "Giá vốn nguyên liệu": num(item.gia_von),
          "Lợi nhuận gộp": num(item.loi_nhuan),
        })),
        "Loi nhuan"
      );

      addSheet(
        dtThang.map((item) => ({
          "Tháng": formatMonth(item.thang),
          "Số hóa đơn": num(item.so_hoa_don),
          "Tổng tiền đã thu": num(item.doanh_thu),
        })),
        "Doanh thu thang"
      );

      addSheet(
        monBanChay.map((item, index) => ({
          "Xếp hạng": index + 1,
          "Tên món": item.ten_mon,
          "Danh mục": item.danh_muc || "",
          "Số lượng bán": num(item.so_luong_ban),
          "Doanh thu": num(item.doanh_thu),
          "Ghi chú":
            index === 0
              ? "Dữ liệu toàn thời gian"
              : "",
        })),
        "Mon ban chay"
      );

      addSheet(
        donHang.map((item, index) => ({
          "STT": index + 1,
          "Mã đơn": item.ma_don,
          "ID đơn gọi món": item.don_goi_mon_id,
          "ID bàn": item.ban_id,
          "Tạm tính": num(item.tam_tinh),
          "Ghi chú":
            index === 0
              ? "Dữ liệu toàn thời gian"
              : "",
        })),
        "Don hang"
      );

      XLSX.writeFile(
        workbook,
        `Bao_cao_Com_Viet_${applied.tu_ngay}_${applied.den_ngay}.xlsx`
      );
    } catch (err) {
      console.error("Lỗi xuất Excel:", err);

      setError(
        "Không thể xuất file Excel. Vui lòng thử lại."
      );
    } finally {
      setExporting(false);
    }
  };

  /* =======================================================
     18. CÁC GIÁ TRỊ DÙNG TRONG GIAO DIỆN
  ======================================================= */

  const previousPeriod = getPreviousPeriod(
    applied.tu_ngay,
    applied.den_ngay
  );

  const growthValue = (value) =>
    prev ? value : null;

  const buttonClass =
    "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:opacity-50";

  /* =======================================================
     19. GIAO DIỆN CHÍNH
  ======================================================= */

  return (
    <div
      id="thong-ke-print"
      className="min-h-screen bg-[#f6f2ea] p-4 md:p-6 lg:p-8"
      style={{
        fontFamily:
          "'Be Vietnam Pro', system-ui, sans-serif",
      }}
    >
      <div className="mx-auto max-w-[1500px] space-y-6">

        {/* ================= HEADER ================= */}

        <header className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end print:hidden">
          <div>
            <h1 className="text-2xl font-bold text-[#2b2118] md:text-3xl">
              Thống kê và báo cáo
            </h1>

            <p className="mt-1 text-sm text-[#7a6a5b]">
              Theo dõi tiền bán hàng, chi phí nguyên liệu
              và lợi nhuận của nhà hàng Cơm Việt
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={loadData}
              disabled={loading}
              className={`${buttonClass} border border-[#d9cdbb] bg-white text-[#2b2118] hover:bg-[#f1ebe0]`}
            >
              <FiRefreshCw
                className={loading ? "animate-spin" : ""}
              />

              Làm mới dữ liệu
            </button>

            <button
              type="button"
              onClick={handleExportExcel}
              disabled={!data || exporting}
              className={`${buttonClass} bg-[#2f7d5b] text-white hover:bg-[#276a4c]`}
            >
              <FiDownload />

              {exporting
                ? "Đang xuất file..."
                : "Xuất Excel"}
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              disabled={!data}
              className={`${buttonClass} bg-[#2b2118] text-white hover:bg-[#443527]`}
            >
              <FiPrinter />

              Xuất PDF
            </button>
          </div>
        </header>

        {/* TIÊU ĐỀ KHI IN */}

        <div className="hidden print:block">
          <h1 className="text-center text-2xl font-bold">
            BÁO CÁO THỐNG KÊ NHÀ HÀNG CƠM VIỆT
          </h1>

          <p className="mt-2 text-center text-sm">
            Từ ngày {formatDate(applied.tu_ngay)} đến ngày{" "}
            {formatDate(applied.den_ngay)}
          </p>
        </div>

        {/* ================= BỘ LỌC ================= */}

        <section className="flex flex-col gap-4 rounded-2xl border border-[#e9e0d3] bg-white p-4 xl:flex-row xl:items-center xl:justify-between print:hidden">
          <div className="flex flex-wrap gap-2">
            {[
              ["7days", "7 ngày qua"],
              ["30days", "30 ngày qua"],
              ["month", "Tháng này"],
              ["lastMonth", "Tháng trước"],
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => applyQuick(id)}
                className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                  quick === id
                    ? "bg-[#b4532a] text-white"
                    : "bg-[#f6f2ea] text-[#5b4a3a] hover:bg-[#ece3d4]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <form
            onSubmit={handleFilter}
            className="flex flex-wrap items-end gap-3"
          >
            {[
              ["tu_ngay", "Từ ngày"],
              ["den_ngay", "Đến ngày"],
            ].map(([key, label]) => (
              <label
                key={key}
                className="text-xs font-medium text-[#7a6a5b]"
              >
                {label}

                <input
                  type="date"
                  value={filter[key]}
                  min={
                    key === "den_ngay"
                      ? filter.tu_ngay
                      : undefined
                  }
                  max={
                    key === "tu_ngay"
                      ? filter.den_ngay || getToday()
                      : getToday()
                  }
                  onChange={(event) =>
                    setFilter((previous) => ({
                      ...previous,
                      [key]: event.target.value,
                    }))
                  }
                  className="mt-1 block rounded-xl border border-[#e9e0d3] bg-white px-3 py-2 text-sm text-[#2b2118] outline-none focus:border-[#b4532a]"
                />
              </label>
            ))}

            <button
              type="submit"
              disabled={loading}
              className={`${buttonClass} bg-[#b4532a] text-white hover:bg-[#9a4522]`}
            >
              <FiCalendar />

              Áp dụng bộ lọc
            </button>
          </form>
        </section>

        {/* ================= THÔNG BÁO LỖI ================= */}

        {error && (
          <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 print:hidden">
            <FiAlertCircle className="mt-0.5 shrink-0" />

            <div className="flex-1">
              {error}
            </div>

            <button
              type="button"
              onClick={() => setError("")}
              className="rounded-lg p-1 hover:bg-red-100"
            >
              <FiX />
            </button>
          </div>
        )}

        {/* ================= ĐANG TẢI ================= */}

        {loading && !data ? (
          <div className="flex min-h-[320px] flex-col items-center justify-center gap-3 rounded-2xl border border-[#e9e0d3] bg-white">
            <FiRefreshCw
              size={30}
              className="animate-spin text-[#b4532a]"
            />

            <p className="text-sm text-[#7a6a5b]">
              Đang tải dữ liệu thống kê...
            </p>
          </div>
        ) : data ? (
          <>
            {/* ================= KỲ BÁO CÁO ================= */}

            <div className="flex flex-wrap items-center gap-2 text-sm text-[#7a6a5b]">
              <span>
                Kỳ báo cáo:
              </span>

              <b className="text-[#2b2118]">
                {formatDate(applied.tu_ngay)} –{" "}
                {formatDate(applied.den_ngay)}
              </b>

              {prev && (
                <>
                  <span>· So sánh với:</span>

                  <b className="text-[#2b2118]">
                    {formatDate(previousPeriod.tu_ngay)} –{" "}
                    {formatDate(previousPeriod.den_ngay)}
                  </b>
                </>
              )}

              {loading && (
                <span className="text-[#b4532a]">
                  · Đang cập nhật dữ liệu...
                </span>
              )}
            </div>

            {/* =================================================
               TỔNG QUAN HÔM NAY
            ================================================= */}

            <section className="rounded-2xl bg-[#2b2118] p-5 text-white sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold">
                    Kết quả kinh doanh hôm nay
                  </h2>

                  <p className="mt-1 text-xs text-[#d9cdbb]">
                    Ngày {formatDate(getToday())}
                  </p>
                </div>

                <span className="rounded-full bg-white/10 px-3 py-1.5 text-xs text-[#e8ddcf]">
                  So sánh với hôm qua · Không phụ thuộc bộ lọc
                </span>
              </div>

              {todayData ? (
                <>
                  <div className="mt-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
                    {[
                      {
                        title: "Tổng tiền đã thu",
                        value: formatMoney(td.rev),
                        growth: getGrowth(td.rev, yd.rev),
                        yesterday: formatMoney(yd.rev),
                        important: true,
                      },
                      {
                        title: "Lợi nhuận gộp",
                        value: formatMoney(td.profit),
                        growth: getGrowth(
                          td.profit,
                          yd.profit
                        ),
                        yesterday: formatMoney(yd.profit),
                      },
                      {
                        title: "Hóa đơn đã thanh toán",
                        value: formatNumber(td.inv),
                        growth: getGrowth(td.inv, yd.inv),
                        yesterday: formatNumber(yd.inv),
                      },
                      {
                        title: "Trung bình mỗi hóa đơn",
                        value: formatMoney(td.avg),
                        growth: getGrowth(td.avg, yd.avg),
                        yesterday: formatMoney(yd.avg),
                      },
                    ].map((item) => (
                      <div
                        key={item.title}
                        className={
                          item.important
                            ? "col-span-2 lg:col-span-1"
                            : ""
                        }
                      >
                        <p className="text-xs text-[#d9cdbb]">
                          {item.title}
                        </p>

                        <p
                          className={`mt-1 break-words font-bold ${
                            item.important
                              ? "text-2xl sm:text-3xl"
                              : "text-xl"
                          }`}
                        >
                          {item.value}
                        </p>

                        <p
                          className={`mt-1 inline-flex flex-wrap items-center gap-0.5 text-xs font-semibold ${
                            item.growth.type === "up"
                              ? "text-emerald-300"
                              : item.growth.type === "down"
                                ? "text-red-300"
                                : "text-[#d9cdbb]"
                          }`}
                        >
                          {item.growth.type === "up" ? (
                            <FiArrowUpRight />
                          ) : item.growth.type === "down" ? (
                            <FiArrowDownRight />
                          ) : null}

                          {growthLabel(item.growth)}

                          <span className="ml-1 font-normal text-[#d9cdbb]">
                            · Hôm qua: {item.yesterday}
                          </span>
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="mt-5 border-t border-white/10 pt-4 text-xs leading-5 text-[#d9cdbb]">
                    Số liệu hôm nay được lấy riêng theo ngày hiện tại.
                    Lợi nhuận gộp là doanh thu thuần trừ giá vốn
                    nguyên liệu, chưa trừ chi phí vận hành.
                  </div>
                </>
              ) : (
                <p className="mt-3 text-sm text-[#d9cdbb]">
                  Không tải được dữ liệu hôm nay.
                  Bấm Làm mới dữ liệu để thử lại.
                </p>
              )}
            </section>

            {/* =================================================
               4 CHỈ SỐ QUAN TRỌNG
            ================================================= */}

            <section>
              <div className="mb-3">
                <h2 className="text-lg font-bold text-[#2b2118]">
                  Tổng quan kỳ báo cáo
                </h2>

                <p className="text-xs text-[#7a6a5b]">
                  Các chỉ số chính trong khoảng thời gian đã chọn
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <Kpi
                  title="Tổng tiền đã thu"
                  value={formatMoney(tq.doanh_thu)}
                  note="Theo các hóa đơn đã thanh toán"
                  icon={FiDollarSign}
                  growth={growthValue(revG)}
                  tone={C.rev}
                />

                <Kpi
                  title="Lợi nhuận gộp"
                  value={formatMoney(sum.loi_nhuan)}
                  note={`Biên lợi nhuận ${formatPercent(margin)}`}
                  icon={FiTrendingUp}
                  growth={growthValue(profG)}
                  tone={C.profit}
                />

                <Kpi
                  title="Hóa đơn đã thanh toán"
                  value={formatNumber(tq.so_hoa_don)}
                  note="Số hóa đơn trong kỳ"
                  icon={FiShoppingBag}
                  growth={growthValue(invG)}
                  tone={C.blue}
                />

                <Kpi
                  title="Trung bình mỗi hóa đơn"
                  value={formatMoney(avgInvoice)}
                  note={
                    bestDay
                      ? `Ngày có doanh thu cao nhất: ${shortDate(bestDay.ngay)}`
                      : "Giá trị trung bình trong kỳ"
                  }
                  icon={FiLayers}
                  growth={growthValue(avgG)}
                  tone={C.plum}
                />
              </div>
            </section>



{/* =================================================
   CHI TIẾT CÁC KHOẢN TIỀN
================================================= */}


<section>
  <div className="mb-4">
    <h2 className="text-lg font-bold text-[#2b2118]">
      Chi tiết các khoản tiền
    </h2>
    <p className="mt-1 text-xs text-[#7a6a5b]">
      Phân tích từ tổng tiền khách thanh toán đến doanh thu và lợi nhuận
    </p>
  </div>

  {/*
    LƯU Ý:
    tong_tien_thanh_toan cần là tổng khách thực tế phải thanh toán,
    đã bao gồm VAT và phụ thu.
    Nếu tq chưa có trường này, cần bổ sung từ backend.
  */}
  {(() => {
    const tongTienHang = num(tq.tong_tien_hang);
    const giamGia = num(tq.tong_giam_gia);
    const vat = num(tq.tong_thue);
    const phuThu = num(tq.tong_phu_thu);

    // Doanh thu sau giảm giá, trước VAT và phụ thu
    const doanhThuSauGiamGia = tongTienHang - giamGia;

    // Tổng khách phải thanh toán
    const tongKhachThanhToan =
      doanhThuSauGiamGia + vat + phuThu;

    // Phân tích ngược từ tổng thanh toán
    const doanhThuSauThueVaPhuThu =
      tongKhachThanhToan - vat - phuThu;

    // Lợi nhuận gộp không tính VAT là doanh thu
    const giaVon = num(sum.gia_von);
    const loiNhuanGop = doanhThuSauThueVaPhuThu - giaVon;

    return (
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">

        {/* 01. PHÂN TÍCH TỔNG TIỀN THANH TOÁN */}
        <div className="overflow-hidden rounded-2xl border border-[#e9e0d3] bg-white">
          <div className="border-b border-[#e9e0d3] bg-[#faf7f1] p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f3e3d7] text-[#b4532a]">
                <FiDollarSign size={20} />
              </div>
              <div>
                <h3 className="font-bold text-[#2b2118]">
                  01. Phân tích tiền thanh toán
                </h3>
                <p className="text-xs text-[#7a6a5b]">
                  Bắt đầu từ tổng tiền khách phải trả
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-3 p-5">

            {/* Tổng khách thanh toán */}
            <div className="rounded-xl bg-[#2b2118] p-5 text-white">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#e8ddcf]">
                Tổng khách phải thanh toán
              </p>
              <p className="mt-2 break-words text-2xl font-bold text-[#f2c78e]">
                {formatMoney(tongKhachThanhToan)}
              </p>
              <p className="mt-2 text-xs text-[#d9cdbb]">
                Bao gồm tiền hàng sau giảm giá, VAT và phụ thu
              </p>
            </div>

            {/* Trừ VAT */}
            <div className="flex items-center justify-between gap-3 rounded-xl border border-red-100 bg-red-50 p-4">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-100 text-lg font-bold text-red-600">
                  −
                </span>
                <div>
                  <p className="text-sm font-semibold text-red-900">
                    Thuế VAT
                  </p>
                  <p className="text-xs text-red-600">
                    Khoản thuế không tính vào doanh thu
                  </p>
                </div>
              </div>
              <span className="shrink-0 text-sm font-bold text-red-700">
                − {formatMoney(vat)}
              </span>
            </div>

            {/* Trừ phụ thu */}
            <div className="flex items-center justify-between gap-3 rounded-xl border border-red-100 bg-red-50 p-4">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-100 text-lg font-bold text-red-600">
                  −
                </span>
                <div>
                  <p className="text-sm font-semibold text-red-900">
                    Phụ thu
                  </p>
                  <p className="text-xs text-red-600">
                    Khoản phụ thu được loại trừ theo cách tính này
                  </p>
                </div>
              </div>
              <span className="shrink-0 text-sm font-bold text-red-700">
                − {formatMoney(phuThu)}
              </span>
            </div>

            {/* Dấu bằng */}
            <div className="flex items-center gap-2 py-1">
              <div className="h-px flex-1 bg-[#e9e0d3]" />
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#f1ebe0] font-bold text-[#7a6a5b]">
                =
              </span>
              <div className="h-px flex-1 bg-[#e9e0d3]" />
            </div>

            {/* Doanh thu */}
            <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
              <span className="rounded-md bg-blue-100 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-blue-700">
                Kết quả 1
              </span>
              <p className="mt-2 font-bold text-blue-900">
                Doanh thu sau khi loại trừ VAT và phụ thu
              </p>
              <p className="mt-2 break-words text-xl font-bold text-blue-800">
                {formatMoney(doanhThuSauThueVaPhuThu)}
              </p>
            </div>

            {/* Đối chiếu giảm giá */}
            <div className="rounded-xl border border-[#e9e0d3] bg-[#faf7f1] p-4">
              <p className="mb-3 text-sm font-bold text-[#2b2118]">
                Đối chiếu tiền hàng và giảm giá
              </p>

              <div className="flex justify-between gap-3 text-sm">
                <span className="text-[#7a6a5b]">
                  Tổng tiền hàng
                </span>
                <span className="font-semibold text-[#2b2118]">
                  {formatMoney(tongTienHang)}
                </span>
              </div>

              <div className="mt-2 flex justify-between gap-3 text-sm">
                <span className="text-red-700">
                  Giảm giá
                </span>
                <span className="font-semibold text-red-700">
                  − {formatMoney(giamGia)}
                </span>
              </div>

              <div className="mt-3 border-t border-[#e9e0d3] pt-3">
                <div className="flex justify-between gap-3 text-sm">
                  <span className="font-bold text-[#2b2118]">
                    Tiền hàng sau giảm giá
                  </span>
                  <span className="font-bold text-blue-800">
                    {formatMoney(doanhThuSauGiamGia)}
                  </span>
                </div>
              </div>
            </div>

            <div className="rounded-lg bg-[#f6f2ea] p-3 text-xs leading-6 text-[#5b4a3a]">
              <b>Công thức tính:</b>
              <p>Tổng thanh toán = Tiền hàng sau giảm giá + VAT + Phụ thu</p>
              <p>Doanh thu = Tổng thanh toán − VAT − Phụ thu</p>
              <p>Tiền hàng sau giảm giá = Tổng tiền hàng − Giảm giá</p>
            </div>
          </div>
        </div>

        {/* 02. PHÂN TÍCH LỢI NHUẬN */}
        <div className="overflow-hidden rounded-2xl border border-[#e9e0d3] bg-white">
          <div className="border-b border-[#e9e0d3] bg-[#faf7f1] p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                <FiTrendingUp size={20} />
              </div>
              <div>
                <h3 className="font-bold text-[#2b2118]">
                  02. Phân tích lợi nhuận
                </h3>
                <p className="text-xs text-[#7a6a5b]">
                  Doanh thu trừ giá vốn nguyên liệu
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-3 p-5">

            {/* Doanh thu */}
            <div className="rounded-xl bg-blue-50 p-4">
              <p className="text-xs font-semibold text-blue-700">
                DOANH THU SAU KHI LOẠI TRỪ VAT VÀ PHỤ THU
              </p>
              <p className="mt-2 text-sm font-semibold text-blue-900">
                Doanh thu
              </p>
              <p className="mt-1 break-words text-xl font-bold text-blue-800">
                {formatMoney(doanhThuSauThueVaPhuThu)}
              </p>
            </div>

            {/* Trừ giá vốn */}
            <div className="flex items-center gap-2 py-1">
              <div className="h-px flex-1 bg-[#e9e0d3]" />
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-red-100 text-lg font-bold text-red-700">
                −
              </span>
              <div className="h-px flex-1 bg-[#e9e0d3]" />
            </div>

            <div className="flex items-center justify-between gap-3 rounded-xl border border-red-100 bg-red-50 p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-100 text-red-700">
                  <FiShoppingBag size={17} />
                </div>
                <div>
                  <p className="text-sm font-semibold text-red-900">
                    Giá vốn nguyên liệu
                  </p>
                  <p className="text-xs text-red-600">
                    Chi phí nguyên liệu của món đã bán
                  </p>
                </div>
              </div>
              <span className="shrink-0 text-sm font-bold text-red-700">
                − {formatMoney(giaVon)}
              </span>
            </div>

            {/* Dấu bằng */}
            <div className="flex items-center gap-2 py-1">
              <div className="h-px flex-1 bg-[#e9e0d3]" />
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#f1ebe0] font-bold text-[#7a6a5b]">
                =
              </span>
              <div className="h-px flex-1 bg-[#e9e0d3]" />
            </div>

            {/* Lợi nhuận */}
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5">
              <span className="rounded-md bg-emerald-100 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-emerald-800">
                Kết quả cuối cùng
              </span>

              <p className="mt-3 font-bold text-emerald-900">
                Lợi nhuận gộp
              </p>

              <p className={`mt-2 break-words text-2xl font-bold ${
                loiNhuanGop >= 0
                  ? "text-emerald-800"
                  : "text-red-700"
              }`}>
                {formatMoney(loiNhuanGop)}
              </p>

              <div className="mt-3 border-t border-emerald-200 pt-3 text-xs leading-5 text-emerald-800">
                {loiNhuanGop >= 0
                  ? "Doanh thu lớn hơn giá vốn nguyên liệu."
                  : "Giá vốn nguyên liệu đang cao hơn doanh thu."}
              </div>
            </div>

            <div className="rounded-lg bg-[#f6f2ea] p-3 text-xs leading-6 text-[#5b4a3a]">
              <b>Công thức tính:</b>
              <p>Lợi nhuận gộp = Doanh thu − Giá vốn nguyên liệu</p>
            </div>

            <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3">
              <FiAlertCircle className="mt-0.5 shrink-0 text-amber-700" />
              <div className="text-xs leading-5 text-amber-900">
                <b>Lưu ý:</b> Lợi nhuận gộp chưa trừ chi phí thuê mặt bằng,
                lương nhân viên, điện, nước và các chi phí vận hành khác.
                Phụ thu đang được loại trừ khỏi doanh thu theo cách tính trên.
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  })()}
</section>


            {/* =================================================
               SO SÁNH VỚI KỲ TRƯỚC
            ================================================= */}

            <Panel
              icon={FiTrendingUp}
              title="So sánh kết quả với kỳ trước"
              sub="So sánh hai khoảng thời gian có cùng số ngày"
            >
              {prev ? (
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  {[
                    [
                      "Tổng tiền đã thu",
                      tq.doanh_thu,
                      ptq.doanh_thu,
                      revG,
                      C.rev,
                    ],
                    [
                      "Lợi nhuận gộp",
                      sum.loi_nhuan,
                      prevProfit,
                      profG,
                      C.profit,
                    ],
                    [
                      "Số hóa đơn đã thanh toán",
                      tq.so_hoa_don,
                      ptq.so_hoa_don,
                      invG,
                      C.blue,
                    ],
                    [
                      "Trung bình mỗi hóa đơn",
                      avgInvoice,
                      prevAvg,
                      avgG,
                      C.plum,
                    ],
                  ].map(
                    ([name, current, old, growth, color]) => {
                      const max = Math.max(
                        Math.abs(num(current)),
                        Math.abs(num(old)),
                        1
                      );

                      const isInvoice =
                        name ===
                        "Số hóa đơn đã thanh toán";

                      return (
                        <div
                          key={name}
                          className="rounded-xl bg-[#f6f2ea] p-4"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-semibold text-[#2b2118]">
                              {name}
                            </p>

                            <span
                              className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                                growth.type === "up"
                                  ? "bg-emerald-100 text-emerald-700"
                                  : growth.type === "down"
                                    ? "bg-red-100 text-red-600"
                                    : "bg-stone-200 text-stone-600"
                              }`}
                            >
                              {growthLabel(growth)}
                            </span>
                          </div>

                          {[
                            ["Kỳ này", current, color],
                            ["Kỳ trước", old, C.grey],
                          ].map(([label, value, barColor]) => (
                            <div
                              key={label}
                              className="mt-3"
                            >
                              <div className="mb-1 flex justify-between text-xs text-[#7a6a5b]">
                                <span>{label}</span>

                                <b className="text-[#2b2118]">
                                  {isInvoice
                                    ? formatNumber(value)
                                    : formatMoney(value)}
                                </b>
                              </div>

                              <div className="h-2.5 overflow-hidden rounded-full bg-white">
                                <div
                                  className="h-full rounded-full"
                                  style={{
                                    width: `${
                                      (Math.abs(num(value)) /
                                        max) *
                                      100
                                    }%`,
                                    background: barColor,
                                  }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      );
                    }
                  )}
                </div>
              ) : (
                <p className="rounded-xl bg-[#f6f2ea] p-4 text-sm text-[#7a6a5b]">
                  Chưa có dữ liệu kỳ trước để so sánh.
                </p>
              )}
            </Panel>

            {/* =================================================
               TOP MÓN ĂN VÀ DANH MỤC
            ================================================= */}

            <section>
              <div className="mb-3">
                <h2 className="text-lg font-bold text-[#2b2118]">
                  Thống kê món ăn
                </h2>

                <p className="text-xs text-[#7a6a5b]">
                  Những món được gọi nhiều và mang lại doanh thu cao
                </p>
              </div>

              <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
                <Panel
                  icon={FiAward}
                  title="Món được gọi nhiều nhất"
                  sub="Xếp hạng theo số lượng bán · Toàn thời gian"
                >
                  <HBars items={topQty} />
                </Panel>

                <Panel
                  icon={FiAward}
                  title="Món có doanh thu cao nhất"
                  sub="Xếp hạng theo doanh thu · Toàn thời gian"
                >
                  <HBars items={topRev} />
                </Panel>

                <Panel
                  icon={FiPieChart}
                  title="Doanh thu theo danh mục"
                  sub="Tỷ trọng doanh thu của từng danh mục · Toàn thời gian"
                >
                  <Donut
                    items={byCategory}
                    centerLabel="Số danh mục"
                    centerValue={String(byCategory.length)}
                  />
                </Panel>
              </div>
            </section>

            {/* =================================================
               BẢNG CHI TIẾT MÓN ĂN
            ================================================= */}

            <section className="overflow-hidden rounded-2xl border border-[#e9e0d3] bg-white">
              <div className="flex flex-col justify-between gap-3 border-b border-[#e9e0d3] p-5 lg:flex-row lg:items-center">
                <div>
                  <h2 className="font-bold text-[#2b2118]">
                    Chi tiết các món ăn đã bán
                  </h2>

                  <p className="text-xs text-[#7a6a5b]">
                    Xếp hạng theo số lượng bán · Dữ liệu toàn thời gian
                  </p>
                </div>

                <div className="flex items-center gap-2 print:hidden">
                  <SearchBox
                    value={searchDish}
                    onChange={setSearchDish}
                    placeholder="Tìm tên món, danh mục..."
                  />

                  <span className="rounded-full bg-[#f6f2ea] px-3 py-2 text-xs font-semibold text-[#5b4a3a]">
                    {filteredDishes.length} món
                  </span>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead className="bg-[#faf7f1] text-xs text-[#7a6a5b]">
                    <tr>
                      <th className="px-5 py-3">Hạng</th>
                      <th className="px-5 py-3">Tên món ăn</th>
                      <th className="px-5 py-3">Danh mục</th>
                      <th className="px-5 py-3 text-right">
                        Số lượng đã bán
                      </th>
                      <th className="px-5 py-3 text-right">
                        Doanh thu
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-[#f1ebe0]">
                    {pagedDishes.map((item, index) => {
                      const rank =
                        (dishPage - 1) * pageSize +
                        index +
                        1;

                      return (
                        <tr
                          key={
                            item.id ??
                            `${item.ten_mon}-${index}`
                          }
                          className="hover:bg-[#faf7f1]"
                        >
                          <td className="px-5 py-3">
                            <span
                              className={`flex h-7 w-7 items-center justify-center rounded-lg text-xs font-bold ${
                                rank === 1
                                  ? "bg-amber-100 text-amber-800"
                                  : rank === 2
                                    ? "bg-stone-200 text-stone-700"
                                    : rank === 3
                                      ? "bg-orange-100 text-orange-700"
                                      : "bg-[#f6f2ea] text-[#7a6a5b]"
                              }`}
                            >
                              {rank}
                            </span>
                          </td>

                          <td className="px-5 py-3 font-semibold text-[#2b2118]">
                            {item.ten_mon}
                          </td>

                          <td className="px-5 py-3 text-[#7a6a5b]">
                            {item.danh_muc || "--"}
                          </td>

                          <td className="px-5 py-3 text-right font-semibold">
                            {formatNumber(item.so_luong_ban)}
                          </td>

                          <td className="px-5 py-3 text-right font-bold text-[#b4532a]">
                            {formatMoney(item.doanh_thu)}
                          </td>
                        </tr>
                      );
                    })}

                    {!filteredDishes.length && (
                      <tr>
                        <td
                          colSpan={5}
                          className="px-5 py-10 text-center text-[#7a6a5b]"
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
                totalPages={dishPages}
                onChange={setDishPage}
                total={filteredDishes.length}
                pageSize={pageSize}
              />
            </section>

            {/* =================================================
               BẢNG ĐƠN HÀNG
            ================================================= */}

            <section className="overflow-hidden rounded-2xl border border-[#e9e0d3] bg-white">
              <div className="flex flex-col justify-between gap-3 border-b border-[#e9e0d3] p-5 lg:flex-row lg:items-center">
                <div>
                  <h2 className="font-bold text-[#2b2118]">
                    Danh sách đơn hàng
                  </h2>

                  <p className="text-xs text-[#7a6a5b]">
                    20 đơn mới nhất theo ID · Dữ liệu toàn thời gian
                  </p>
                </div>

                <div className="flex items-center gap-2 print:hidden">
                  <SearchBox
                    value={searchOrder}
                    onChange={setSearchOrder}
                    placeholder="Tìm mã đơn, bàn..."
                  />

                  <span className="rounded-full bg-[#f6f2ea] px-3 py-2 text-xs font-semibold text-[#5b4a3a]">
                    {filteredOrders.length} đơn
                  </span>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] text-left text-sm">
                  <thead className="bg-[#faf7f1] text-xs text-[#7a6a5b]">
                    <tr>
                      <th className="px-5 py-3">STT</th>
                      <th className="px-5 py-3">Mã đơn</th>
                      <th className="px-5 py-3">
                        ID đơn gọi món
                      </th>
                      <th className="px-5 py-3">Bàn</th>
                      <th className="px-5 py-3 text-right">
                        Tiền tạm tính
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-[#f1ebe0]">
                    {pagedOrders.map((item, index) => (
                      <tr
                        key={
                          item.don_goi_mon_id ??
                          `${item.ma_don}-${index}`
                        }
                        className="hover:bg-[#faf7f1]"
                      >
                        <td className="px-5 py-3 text-[#7a6a5b]">
                          {(orderPage - 1) * pageSize +
                            index +
                            1}
                        </td>

                        <td className="px-5 py-3 font-semibold text-[#2b2118]">
                          {item.ma_don || "--"}
                        </td>

                        <td className="px-5 py-3 text-[#7a6a5b]">
                          #{item.don_goi_mon_id}
                        </td>

                        <td className="px-5 py-3 text-[#7a6a5b]">
                          Bàn {item.ban_id ?? "--"}
                        </td>

                        <td className="px-5 py-3 text-right font-bold text-[#b4532a]">
                          {formatMoney(item.tam_tinh)}
                        </td>
                      </tr>
                    ))}

                    {!filteredOrders.length && (
                      <tr>
                        <td
                          colSpan={5}
                          className="px-5 py-10 text-center text-[#7a6a5b]"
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
                totalPages={orderPages}
                onChange={setOrderPage}
                total={filteredOrders.length}
                pageSize={pageSize}
              />
            </section>

            {/* =================================================
               GIẢI THÍCH CÁCH TÍNH
            ================================================= */}

            <section className="rounded-xl border border-[#e9e0d3] bg-white p-5">
              <div className="flex items-center gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#f6f2ea] text-[#b4532a]">
                  <FiFileText size={18} />
                </span>

                <div>
                  <h2 className="font-bold text-[#2b2118]">
                    Giải thích các chỉ số thống kê
                  </h2>

                  <p className="text-xs text-[#7a6a5b]">
                    Cách hiểu các số liệu trên báo cáo
                  </p>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                <div className="rounded-xl bg-[#faf7f1] p-4">
                  <p className="text-sm font-semibold text-[#2b2118]">
                    Tổng tiền đã thu
                  </p>

                  <p className="mt-1 text-xs leading-5 text-[#7a6a5b]">
                    Tổng doanh thu được ghi nhận từ các hóa đơn
                    theo VIEW doanh thu hiện tại.
                  </p>
                </div>

                <div className="rounded-xl bg-[#faf7f1] p-4">
                  <p className="text-sm font-semibold text-[#2b2118]">
                    Doanh thu thuần
                  </p>

                  <p className="mt-1 text-xs leading-5 text-[#7a6a5b]">
                    Tiền hàng sau khi trừ các khoản giảm giá,
                    chưa bao gồm VAT.
                  </p>
                </div>

                <div className="rounded-xl bg-[#faf7f1] p-4">
                  <p className="text-sm font-semibold text-[#2b2118]">
                    Giá vốn nguyên liệu
                  </p>

                  <p className="mt-1 text-xs leading-5 text-[#7a6a5b]">
                    Chi phí nguyên liệu được tính theo định mức
                    món ăn và giá nhập hiện tại trong kho.
                  </p>
                </div>

                <div className="rounded-xl bg-[#faf7f1] p-4">
                  <p className="text-sm font-semibold text-[#2b2118]">
                    Lợi nhuận gộp
                  </p>

                  <p className="mt-1 text-xs leading-5 text-[#7a6a5b]">
                    Được tính bằng doanh thu thuần trừ giá vốn
                    nguyên liệu. Chưa trừ tiền thuê mặt bằng,
                    lương nhân viên và các chi phí vận hành khác.
                  </p>
                </div>

                <div className="rounded-xl bg-[#faf7f1] p-4">
                  <p className="text-sm font-semibold text-[#2b2118]">
                    Biên lợi nhuận
                  </p>

                  <p className="mt-1 text-xs leading-5 text-[#7a6a5b]">
                    Tỷ lệ lợi nhuận gộp trên doanh thu thuần,
                    thể hiện mức lợi nhuận tạo ra từ doanh thu thuần.
                  </p>
                </div>

                <div className="rounded-xl bg-[#faf7f1] p-4">
                  <p className="text-sm font-semibold text-[#2b2118]">
                    Trung bình mỗi hóa đơn
                  </p>

                  <p className="mt-1 text-xs leading-5 text-[#7a6a5b]">
                    Tổng tiền đã thu chia cho số hóa đơn
                    đã thanh toán trong kỳ.
                  </p>
                </div>
              </div>

              <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4">
                <p className="text-sm font-semibold text-amber-900">
                  Lưu ý về phạm vi dữ liệu
                </p>

                <ul className="mt-2 list-disc space-y-1 pl-5 text-xs leading-5 text-amber-900">
                  <li>
                    Doanh thu theo ngày và tháng lấy từ VIEW
                    doanh thu hiện tại.
                  </li>

                  <li>
                    Giá vốn sử dụng giá nhập nguyên liệu hiện tại,
                    không phải giá vốn lịch sử tại thời điểm bán.
                  </li>

                  <li>
                    Lợi nhuận gộp được nhóm theo ngày thanh toán.
                  </li>

                  <li>
                    Top món ăn, danh mục và danh sách đơn hàng
                    hiện là dữ liệu toàn thời gian vì VIEW chưa
                    có cột ngày để lọc theo kỳ.
                  </li>
                </ul>
              </div>
            </section>
          </>
        ) : null}
      </div>

      {/* =====================================================
         CSS IN BÁO CÁO
      ===================================================== */}

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700&display=swap');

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

          section,
          .rounded-2xl {
            break-inside: avoid;
          }

          table {
            width: 100%;
            border-collapse: collapse;
          }

          th,
          td {
            border: 1px solid #ddd !important;
            padding: 6px !important;
            font-size: 10px !important;
          }
        }
      `}</style>
    </div>
  );
}
