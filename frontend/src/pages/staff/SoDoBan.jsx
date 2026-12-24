import { useMemo } from "react";
import {
  formatMoney,
  getOrderItems,
  getTableOrderInfo,
  getItemName,
  formatHM,
  formatElapsedTime,
  pickNextBooking,
  getBookingTone,
  ITEM_STATUS,
  inputStyle,
  PanelHeader,
  panel,
  chip,
} from "./goiMonShared";

// Vẽ bàn nhìn từ trên xuống, số ghế theo sức chứa.
function getTableLayout(n) {
  const chair = (x, y, w, h, px, py) => ({ x, y, w, h, px, py });
  if (n <= 2)
    return {
      shape: { type: "circle", cx: 70, cy: 60, r: 28 },
      chairs: [chair(58, 14, 24, 12, 70, 41), chair(58, 94, 24, 12, 70, 79)],
    };
  if (n <= 4) {
    const c = [
      chair(58, 16, 24, 12, 70, 43),
      chair(58, 92, 24, 12, 70, 77),
      chair(26, 48, 12, 24, 53, 60),
      chair(102, 48, 12, 24, 87, 60),
    ];
    return { shape: { type: "rect", x: 44, y: 34, w: 52, h: 52 }, chairs: c.slice(0, n) };
  }
  if (n <= 6) {
    const c = [
      chair(36, 20, 24, 12, 48, 47),
      chair(80, 20, 24, 12, 92, 47),
      chair(36, 88, 24, 12, 48, 73),
      chair(80, 88, 24, 12, 92, 73),
      chair(10, 48, 12, 24, 37, 60),
      chair(118, 48, 12, 24, 103, 60),
    ];
    return { shape: { type: "rect", x: 28, y: 38, w: 84, h: 44 }, chairs: c.slice(0, n) };
  }
  const c = [
    chair(28, 20, 24, 12, 40, 47),
    chair(58, 20, 24, 12, 70, 47),
    chair(88, 20, 24, 12, 100, 47),
    chair(28, 88, 24, 12, 40, 73),
    chair(58, 88, 24, 12, 70, 73),
    chair(88, 88, 24, 12, 100, 73),
    chair(6, 48, 12, 24, 33, 60),
    chair(122, 48, 12, 24, 107, 60),
  ];
  return { shape: { type: "rect", x: 24, y: 38, w: 92, h: 44 }, chairs: c.slice(0, n) };
}

const TOP_COLORS = {
  trong: { fill: "#e0bd8c", edge: "#b88c5a" },
  dang_phuc_vu: { fill: "#c99a62", edge: "#8f6535" },
  da_dat: { fill: "#f4f1ea", edge: "#9db4d3" },
  bao_tri: { fill: "#d6d3ce", edge: "#a8a49d" },
};

function TableIcon({ seats, status, selected, label }) {
  const n = Math.min(Math.max(Number(seats) || 4, 2), 8);
  const { shape, chairs } = getTableLayout(n);
  const top = TOP_COLORS[status] || TOP_COLORS.trong;
  const chairFill = status === "bao_tri" ? "#bdb9b2" : "#8d6a49";
  const edge = selected ? "#3b2a20" : top.edge;
  const common = { fill: top.fill, stroke: edge, strokeWidth: selected ? 3 : 2 };

  return (
    <svg viewBox="0 0 140 120" className="w-full" aria-hidden="true">
      {/* bóng bàn */}
      {shape.type === "circle" ? (
        <ellipse cx={shape.cx} cy={shape.cy + 5} rx={shape.r + 2} ry={shape.r} fill="#000" opacity="0.12" />
      ) : (
        <rect x={shape.x + 2} y={shape.y + 5} width={shape.w} height={shape.h} rx="8" fill="#000" opacity="0.12" />
      )}

      {chairs.map((c, i) => (
        <g key={i}>
          <rect x={c.x} y={c.y} width={c.w} height={c.h} rx="5" fill={chairFill} />
          <rect x={c.x + 2} y={c.y + 2} width={c.w - 4} height={c.h - 4} rx="3" fill="#fff" opacity="0.14" />
        </g>
      ))}

      {shape.type === "circle" ? (
        <>
          <circle cx={shape.cx} cy={shape.cy} r={shape.r} {...common} />
          <circle cx={shape.cx} cy={shape.cy} r={shape.r - 5} fill="none" stroke={edge} strokeWidth="1" opacity="0.35" />
        </>
      ) : (
        <>
          <rect x={shape.x} y={shape.y} width={shape.w} height={shape.h} rx="7" {...common} />
          <rect
            x={shape.x + 4}
            y={shape.y + 4}
            width={shape.w - 8}
            height={shape.h - 8}
            rx="4"
            fill="none"
            stroke={edge}
            strokeWidth="1"
            opacity="0.35"
          />
        </>
      )}

      {/* dĩa khi đang phục vụ */}
      {status === "dang_phuc_vu" &&
        chairs.map((c, i) => (
          <g key={`p${i}`}>
            <circle cx={c.px} cy={c.py} r="6" fill="#fffaf0" stroke="#8f6535" strokeWidth="1" />
            <circle cx={c.px} cy={c.py} r="3" fill="none" stroke="#c9b79c" strokeWidth="1" />
          </g>
        ))}

      {/* bảo trì: dấu gạch chéo */}
      {status === "bao_tri" && (
        <g stroke="#8a867f" strokeWidth="3" strokeLinecap="round">
          <line x1="48" y1="44" x2="92" y2="76" />
          <line x1="92" y1="44" x2="48" y2="76" />
        </g>
      )}

      {status !== "bao_tri" && (
        <text
          x="70"
          y="66"
          textAnchor="middle"
          fontSize="17"
          fontWeight="800"
          fill={status === "dang_phuc_vu" ? "#fffaf0" : "#4a3425"}
          style={status === "dang_phuc_vu" ? { paintOrder: "stroke", stroke: "#8f6535", strokeWidth: 3 } : undefined}
        >
          {label}
        </text>
      )}
    </svg>
  );
}

export default function SoDoBan({
  tables,
  areas,
  ordersById,
  bookingsByTable,
  bookingItems,
  getStatus,
  clockNow,
  tableId,
  areaFilter,
  setAreaFilter,
  tableFilter,
  setTableFilter,
  onSelectTable,
  onCloseBooking,
}) {
  const filteredTables = useMemo(
    () =>
      tables.filter((table) => {
        const okArea = areaFilter === "all" || String(table.khu_vuc_id) === areaFilter;
        const okStatus = tableFilter === "all" || getStatus(table).key === tableFilter;
        return okArea && okStatus;
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [tables, areaFilter, tableFilter, bookingsByTable]
  );

  return (
    <section className={`${panel} flex flex-col`}>
      <PanelHeader title="Chọn bàn" hint="Chạm vào bàn để mở thực đơn và đơn hàng" />

      <div className="space-y-2 border-b border-[#eee5da] p-3">
        <select
          value={areaFilter}
          onChange={(e) => setAreaFilter(e.target.value)}
          className={inputStyle}
          aria-label="Lọc theo khu vực"
        >
          <option value="all">Tất cả khu vực</option>
          {areas.map((area) => (
            <option key={area.id} value={String(area.id)}>
              {area.ten}
            </option>
          ))}
        </select>

        <div className="flex flex-wrap gap-1.5">
          {[
            ["all", "Tất cả"],
            ["trong", "Trống"],
            ["dang_phuc_vu", "Đang phục vụ"],
            ["da_dat", "Đã đặt"],
            ["bao_tri", "Bảo trì"],
          ].map(([key, label]) => (
            <button key={key} type="button" onClick={() => setTableFilter(key)} className={chip(tableFilter === key)}>
              {label}
            </button>
          ))}
        </div>
      </div>

      <div
        className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-5"
        style={{
          backgroundColor: "#f1e7d8",
          backgroundImage:
            "repeating-linear-gradient(90deg, rgba(120,90,60,0.07) 0 1px, transparent 1px 96px), repeating-linear-gradient(0deg, rgba(120,90,60,0.05) 0 1px, transparent 1px 24px)",
        }}
      >
        {filteredTables.length === 0 ? (
          <p className="py-10 text-center text-xs text-[#a18b77]">
            Không có bàn nào. Thử đổi khu vực hoặc trạng thái.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {filteredTables.map((table) => {
              const selected = String(table.id) === tableId;
              const status = getStatus(table);

              // Đơn gọi món của bàn
              const tableOrder = table.don_id
                ? ordersById.get(Number(table.don_id))
                : null;

              const info = getTableOrderInfo(tableOrder);
              const hasReady = info?.ready > 0;

              // Thời gian bắt đầu mở đơn gọi món
              const startTime = tableOrder?.gio_mo;

              // Chỉ hiển thị khi bàn đang phục vụ
              const elapsedTime =
                status.key === "dang_phuc_vu" && startTime
                  ? formatElapsedTime(startTime, clockNow)
                  : "";

              // Đơn đặt bàn của bàn (không hiện khi bàn đang phục vụ)
              const bookingList =
                status.key === "dang_phuc_vu" ? [] : bookingsByTable.get(String(table.ma_ban)) || [];
              const booking = pickNextBooking(bookingList);
              const tone = booking ? getBookingTone(booking) : null;
              const moreCount = booking
                ? bookingList.filter((b) => b.id !== booking.id && b._t.getTime() > Date.now() - 3600000).length
                : 0;
              const preItems = booking ? bookingItems[booking.id] : undefined;
              const orderRows = tableOrder
                ? getOrderItems(tableOrder).filter((i) => !i.combo_cha_id && i.trang_thai !== "da_huy")
                : [];
              const disabled = table.trang_thai === "bao_tri";
              const areaName =
                table.ten_khu_vuc ||
                areas.find((a) => String(a.id) === String(table.khu_vuc_id))?.ten ||
                "";
              const seats = table.suc_chua ?? table.so_cho ?? table.so_ghe;

              return (
                <button
                  key={table.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => onSelectTable(table)}
                  className={`group relative flex flex-col items-center rounded-2xl px-2 pb-2 pt-3 text-center transition ${
                    disabled
                      ? "cursor-not-allowed opacity-70"
                      : "hover:bg-white/60 active:scale-[0.98]"
                  } ${selected ? "bg-white/80 ring-2 ring-[#5c4033]" : ""} ${
                    hasReady && !selected ? "animate-pulse bg-emerald-50/80 ring-2 ring-emerald-500" : ""
                  } ${!hasReady && tone?.key === "soon" && !selected ? "ring-2 ring-orange-400" : ""} ${
                    !hasReady && tone?.key === "late" && !selected ? "ring-2 ring-red-500" : ""
                  }`}
                >
                  {hasReady && (
                    <span className="absolute -right-1 -top-2 z-10 rounded-full bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white shadow">
                      🔔 {info.ready} món cần mang ra
                    </span>
                  )}

                  <div className="w-full max-w-[210px] transition group-hover:scale-[1.03]">
                    <TableIcon seats={seats} status={status.key} selected={selected} label={table.ma_ban} />
                  </div>

                  {disabled && (
                    <p className="-mt-1 text-sm font-bold text-[#7d776e]">{table.ma_ban}</p>
                  )}

                  <p className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-[#5c4033]">
                    <span className={`h-2 w-2 rounded-full ${status.dot}`} />
                    {status.label}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-[#8a7566]">
                    {[areaName, seats ? `${seats} chỗ` : ""]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>

                  {/* THỜI GIAN KHÁCH ĐÃ NGỒI */}
                  {elapsedTime && (
                    <div className="mt-2 flex w-full items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2">
                      <span className="text-xl">⏱️</span>

                      <div className="min-w-0 text-left">
                        <p className="text-[10px] font-medium text-amber-700">
                          Khách đã ngồi
                        </p>

                        <p className="text-sm font-bold tabular-nums text-amber-900">
                          {elapsedTime}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Đơn đặt bàn */}
                  {booking && (
                    <div className={`mt-2 w-full rounded-lg border px-2 py-1.5 text-left ${tone.box}`}>
                      <p className="flex items-center justify-between gap-1 text-[11px] font-bold">
                        <span>
                          📅 {formatHM(booking._t)} · {booking.so_nguoi} người
                        </span>
                        {tone.text && (
                          <span
                            className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] text-white ${
                              tone.key === "late" ? "bg-red-600" : "bg-orange-500"
                            }`}
                          >
                            {tone.text}
                          </span>
                        )}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] font-semibold">
                        {booking.ten_khach || "Khách đặt bàn"}
                      </p>
                      <p className="truncate text-[10px] opacity-80">
                        {booking.so_dien_thoai || "--"}
                        {booking.trang_thai === "cho_xac_nhan" ? " · chờ xác nhận" : ""}
                      </p>

                      <div className="mt-1 border-t border-black/10 pt-1">
                        <p className="text-[10px] font-bold">Món đặt trước</p>
                        {preItems === undefined || preItems === null ? (
                          <p className="text-[10px] opacity-70">Đang tải món...</p>
                        ) : preItems.length === 0 ? (
                          <p className="text-[10px] opacity-70">Chưa đặt món trước</p>
                        ) : (
                          <>
                            <ul className="space-y-0.5">
                              {preItems.slice(0, 5).map((i, idx) => (
                                <li key={i.id ?? idx} className="flex justify-between gap-1 text-[10px]">
                                  <span className="truncate">{getItemName(i)}</span>
                                  <span className="shrink-0 font-semibold">× {i.so_luong || 1}</span>
                                </li>
                              ))}
                            </ul>
                            {preItems.length > 5 && (
                              <p className="text-[10px] font-semibold">+{preItems.length - 5} món khác</p>
                            )}
                          </>
                        )}
                      </div>
                      {moreCount > 0 && (
                        <p className="mt-0.5 text-[10px] font-semibold">+{moreCount} đơn đặt khác hôm nay</p>
                      )}
                      <span
                        role="button"
                        tabIndex={0}
                        onClick={(e) => {
                          e.stopPropagation();
                          onCloseBooking(booking);
                        }}
                        className="mt-1 inline-block cursor-pointer rounded bg-white/70 px-1.5 py-0.5 text-[10px] font-semibold underline hover:bg-white"
                      >
                        Đóng đơn đặt
                      </span>
                    </div>
                  )}

                  {/* Đơn gọi món */}
                  {tableOrder && info && (
                    <div className="mt-2 w-full rounded-lg border border-[#e8dfd3] bg-white/90 px-2 py-1.5 text-left">
                      <p className="flex items-center justify-between gap-1 text-[11px] font-bold text-[#5c4033]">
                        <span className="truncate">{tableOrder.ma_don}</span>
                        <span className="shrink-0">{formatMoney(tableOrder.tam_tinh)}</span>
                      </p>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {info.unsent > 0 && (
                          <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">
                            {info.unsent} chưa gửi bếp
                          </span>
                        )}
                        {info.waiting > 0 && (
                          <span className="rounded bg-sky-50 px-1.5 py-0.5 text-[10px] font-semibold text-sky-700">
                            {info.waiting} chờ bếp
                          </span>
                        )}
                        {info.cooking > 0 && (
                          <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold text-blue-700">
                            {info.cooking} đang nấu
                          </span>
                        )}
                        {info.ready > 0 && (
                          <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">
                            {info.ready} đã xong
                          </span>
                        )}
                        {info.served > 0 && (
                          <span className="rounded bg-stone-100 px-1.5 py-0.5 text-[10px] font-semibold text-stone-600">
                            {info.served} đã phục vụ
                          </span>
                        )}
                      </div>

                      {orderRows.length > 0 && (
                        <ul className="mt-1.5 space-y-0.5 border-t border-[#eee5da] pt-1.5">
                          {orderRows.slice(0, 6).map((i) => {
                            const [label, color] =
                              ITEM_STATUS[i.trang_thai] || [i.trang_thai, "bg-gray-50 text-gray-600"];
                            return (
                              <li
                                key={i.id}
                                className="flex items-center justify-between gap-1 text-[10px] text-[#5c4033]"
                              >
                                <span className="truncate">
                                  {getItemName(i)} × {i.so_luong}
                                </span>
                                <span className={`shrink-0 rounded px-1 py-0.5 font-semibold ${color}`}>
                                  {label}
                                </span>
                              </li>
                            );
                          })}
                          {orderRows.length > 6 && (
                            <li className="text-[10px] font-semibold text-[#8a7566]">
                              +{orderRows.length - 6} món khác
                            </li>
                          )}
                        </ul>
                      )}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}