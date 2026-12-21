
import { Link } from "react-router-dom";
import {
  FiArrowUpRight,
  FiCoffee,
  FiPlus,
} from "react-icons/fi";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

const DEFAULT_IMAGE =
  "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=1000&q=85";

export function getImageUrl(image) {
  if (!image || typeof image !== "string") {
    return DEFAULT_IMAGE;
  }

  const imageUrl = image.trim();

  if (/^https?:\/\//i.test(imageUrl)) {
    return imageUrl;
  }

  return `${API_URL}${imageUrl.startsWith("/") ? "" : "/"}${imageUrl}`;
}

export function formatMoney(value) {
  return `${Number(value || 0).toLocaleString("vi-VN")}đ`;
}

export default function MonAnCard({
  mon,
  onTang,
  chiXem = false,
}) {
  const id = mon?.id ?? mon?.mon_an_id ?? mon?.id_mon_an;

  const tenMon =
    mon?.ten_mon ||
    mon?.ten ||
    mon?.ten_mon_an ||
    "Món ngon quê nhà";

  const gia = mon?.gia_ban ?? mon?.gia ?? mon?.don_gia ?? 0;

  const hinhAnh = mon?.hinh_anh || mon?.hinhAnh || mon?.anh;

  const moTa =
    mon?.mo_ta ||
    mon?.mo_ta_ngan ||
    "Món ngon được chuẩn bị chu đáo, mang hương vị thân quen của bữa cơm Việt.";

  const linkChiTiet = id != null ? `/mon-an/${id}` : "/thuc-don";

  return (
    <article className="group flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-[#eadfce] bg-[#fffdf8] transition-all duration-500 hover:-translate-y-1 hover:border-[#d7bd94] hover:shadow-[0_18px_38px_rgba(82,58,34,0.12)]">

      {/* Ảnh món ăn */}
      <div className="relative overflow-hidden bg-[#eee3d2]">
        <Link
          to={linkChiTiet}
          className="relative block overflow-hidden"
          aria-label={`Xem chi tiết ${tenMon}`}
        >
          <img
            src={getImageUrl(hinhAnh)}
            alt={tenMon}
            loading="lazy"
            className="h-[250px] w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110 sm:h-[280px] lg:h-[290px]"
            onError={(event) => {
              event.currentTarget.onerror = null;
              event.currentTarget.src = DEFAULT_IMAGE;
            }}
          />

          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#291b10]/40 via-transparent to-transparent opacity-70 transition-opacity duration-500 group-hover:opacity-100" />
        </Link>

        {/* Nhãn món ăn */}
        <div className="absolute left-3 top-3 flex items-center gap-2 rounded-full border border-white/60 bg-[#fffaf0]/95 px-3 py-2 text-[10px] font-semibold tracking-wide text-[#735333] shadow-sm sm:left-4 sm:top-4">
          <FiCoffee size={13} />
          Món ngon quê nhà
        </div>

        {/* Nút xem nhanh */}
        <Link
          to={linkChiTiet}
          aria-label={`Khám phá ${tenMon}`}
          className="absolute bottom-3 right-3 flex h-11 w-11 translate-y-2 items-center justify-center rounded-full bg-[#fffaf0] text-[#624735] opacity-0 shadow-md transition-all duration-300 hover:bg-[#c6a16b] hover:text-white group-hover:translate-y-0 group-hover:opacity-100 focus:translate-y-0 focus:opacity-100"
        >
          <FiArrowUpRight size={21} />
        </Link>
      </div>

      {/* Thông tin món ăn */}
      <div className="flex flex-1 flex-col px-4 pb-5 pt-4 sm:px-5 sm:pb-5 sm:pt-5">

        {/* Tên món và giá */}
        <div className="flex items-start justify-between gap-3">
          <h3 className="min-w-0 font-serif text-lg font-semibold leading-snug text-[#493426] transition-colors duration-300 group-hover:text-[#9a7242] sm:text-xl">
            <Link to={linkChiTiet} className="line-clamp-2">
              {tenMon}
            </Link>
          </h3>

          <span className="shrink-0 rounded-lg bg-[#f5ecdc] px-2.5 py-1.5 text-sm font-bold text-[#8b6539]">
            {formatMoney(gia)}
          </span>
        </div>

        {/* Mô tả */}
        <p className="mt-3 line-clamp-2 min-h-[44px] text-[13px] leading-[1.8] text-[#817363]">
          {moTa}
        </p>

        {/* Nút xem món ăn và đặt món */}
        <div className="mt-auto flex items-center justify-between gap-2 border-t border-[#eee4d6] pt-4">
          <Link
            to={linkChiTiet}
            className="group/link inline-flex min-w-0 items-center gap-1.5 text-xs font-bold uppercase tracking-[0.08em] text-[#765638] transition-colors hover:text-[#b38a50]"
          >
            <span className="truncate">Xem món ăn</span>
            <FiArrowUpRight
              size={15}
              className="shrink-0 transition-transform duration-300 group-hover/link:translate-x-1 group-hover/link:-translate-y-0.5"
            />
          </Link>

          {!chiXem && (
            <button
              type="button"
              onClick={onTang}
              className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-red-500 bg-white px-3 text-xs font-semibold text-red-600 transition hover:bg-red-50"
            >
              Đặt món
              <FiPlus size={14} />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
