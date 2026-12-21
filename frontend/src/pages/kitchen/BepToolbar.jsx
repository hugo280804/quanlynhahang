
import {
  FiSearch,
  FiX,
  FiArrowDown,
  FiArrowUp,
  FiRotateCcw,
} from "react-icons/fi";

import {
  DATE_PRESETS,
  STATUS_CHIPS,
} from "./bepUtils";

export default function BepToolbar({
  tuKhoa,
  onTuKhoa,

  datePreset,
  onPreset,
  dateFrom,
  dateTo,
  onFrom,
  onTo,

  boLoc,
  onBoLoc,
  statusCounts = {},

  sortDir,
  onSort,

  dangLoc,
  onReset,
}) {
  return (
    <section className="space-y-4 rounded-2xl border border-[#e9dfd2] bg-white p-4 shadow-sm">

      {/* HÀNG 1: TÌM KIẾM + SẮP XẾP */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center">

        <div className="relative flex-1">
          <FiSearch
            size={18}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400"
          />

          <input
            type="text"
            value={tuKhoa}
            onChange={(e) => onTuKhoa(e.target.value)}
            placeholder="Tìm tên món, bàn, mã đơn, tên hoặc SĐT khách"
            className="h-11 w-full rounded-xl border border-[#e7ded1] bg-[#fffdf9] pl-10 pr-10 text-sm outline-none transition placeholder:text-stone-400 focus:border-[#b9956a] focus:ring-4 focus:ring-[#c8a97e]/15"
          />

          {tuKhoa && (
            <button
              type="button"
              onClick={() => onTuKhoa("")}
              aria-label="Xóa tìm kiếm"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700"
            >
              <FiX />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() =>
            onSort(sortDir === "asc" ? "desc" : "asc")
          }
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[#e3d6c6] bg-white px-4 text-sm font-semibold text-[#79563d] transition hover:bg-[#f8f1e7]"
        >
          {sortDir === "asc" ? (
            <FiArrowDown size={15} />
          ) : (
            <FiArrowUp size={15} />
          )}

          {sortDir === "asc"
            ? "Cũ nhất trước"
            : "Mới nhất trước"}
        </button>
      </div>

      {/* HÀNG 2: LỌC NGÀY */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">

        <span className="text-sm font-semibold text-[#5c4033] lg:w-20">
          Ngày
        </span>

        <div className="flex flex-wrap gap-2">
          {DATE_PRESETS.map((p) => {
            const active = datePreset === p.key;

            return (
              <button
                key={p.key}
                type="button"
                onClick={() => onPreset(p.key)}
                aria-pressed={active}
                className={`rounded-full border px-3.5 py-1.5 text-sm font-medium transition ${
                  active
                    ? "border-[#5c4033] bg-[#5c4033] text-white"
                    : "border-[#e3d6c6] bg-white text-[#79563d] hover:bg-[#f8f1e7]"
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>

        {datePreset === "custom" && (
          <div className="flex flex-wrap items-center gap-2 text-sm text-stone-600">

            <label className="flex items-center gap-2">
              Từ

              <input
                type="date"
                value={dateFrom}
                max={dateTo || undefined}
                onChange={(e) => onFrom(e.target.value)}
                className="h-10 rounded-xl border border-[#e7ded1] bg-[#fffdf9] px-3 outline-none focus:border-[#b9956a]"
              />
            </label>

            <label className="flex items-center gap-2">
              đến

              <input
                type="date"
                value={dateTo}
                min={dateFrom || undefined}
                onChange={(e) => onTo(e.target.value)}
                className="h-10 rounded-xl border border-[#e7ded1] bg-[#fffdf9] px-3 outline-none focus:border-[#b9956a]"
              />
            </label>
          </div>
        )}
      </div>

      {/* HÀNG 3: LỌC TRẠNG THÁI */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">

        <span className="text-sm font-semibold text-[#5c4033] lg:w-20">
          Trạng thái
        </span>

        <div className="flex flex-wrap gap-2">
          {STATUS_CHIPS.map((c) => {
            const active = boLoc === c.key;

            const count = Number(
              statusCounts?.[c.key] ?? 0
            );

            return (
              <button
                key={c.key}
                type="button"
                onClick={() => onBoLoc(c.key)}
                aria-pressed={active}
                className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium transition ${
                  active
                    ? "border-[#5c4033] bg-[#5c4033] text-white"
                    : "border-[#e3d6c6] bg-white text-[#79563d] hover:bg-[#f8f1e7]"
                }`}
              >
                {c.dot && (
                  <span
                    className={`h-2 w-2 rounded-full ${c.dot}`}
                  />
                )}

                {c.label}

                <span
                  className={`rounded-full px-1.5 text-xs font-bold ${
                    active
                      ? "bg-white/20"
                      : "bg-[#f1e5d5] text-[#8b6345]"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {dangLoc && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#a34c3c] hover:underline lg:ml-auto"
          >
            <FiRotateCcw size={14} />
            Xóa bộ lọc
          </button>
        )}
      </div>
    </section>
  );
}
