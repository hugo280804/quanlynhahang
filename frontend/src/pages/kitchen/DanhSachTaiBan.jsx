import { FiClipboard } from "react-icons/fi";
import { API_COLUMNS } from "./bepUtils";
import TheDonBep from "./TheDonBep";

const HEADER_COLOR = {
  amber: "border-amber-200 bg-amber-50 text-amber-900",
  blue: "border-blue-200 bg-blue-50 text-blue-900",
  emerald: "border-emerald-200 bg-emerald-50 text-emerald-900",
};

export default function DanhSachTaiBan({ donHang, boLoc, donDangCapNhat, onCapNhat }) {
  const cot = API_COLUMNS.filter((c) => boLoc === "all" || c.key === boLoc);
  const chiMotCot = cot.length === 1;

  return (
    <section className={`grid grid-cols-1 items-start gap-5 ${chiMotCot ? "" : "xl:grid-cols-3"}`}>
      {cot.map((column) => {
        const Icon = column.icon;
        const orders = donHang.filter((don) => don.items.some((m) => m._trangThai === column.key));

        return (
          <div key={column.key} className="min-w-0 overflow-hidden rounded-2xl border border-[#e9dfd2] bg-[#f9f5ee]">
            <div className={`flex items-center justify-between gap-3 border-b p-4 ${HEADER_COLOR[column.color]}`}>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/80"><Icon size={20} /></div>
                <div>
                  <h3 className="font-bold">{column.title}</h3>
                  <p className="mt-0.5 text-xs opacity-75">{column.description}</p>
                </div>
              </div>
              <span className="flex h-8 min-w-8 items-center justify-center rounded-full bg-white px-2 text-sm font-bold shadow-sm">{orders.length}</span>
            </div>

            <div className={chiMotCot ? "grid gap-4 p-3 md:grid-cols-2 2xl:grid-cols-3" : "space-y-4 p-3"}>
              {orders.length === 0 ? (
                <div className={`rounded-xl border border-dashed border-[#e4d8c8] bg-white/70 px-4 py-10 text-center ${chiMotCot ? "md:col-span-2 2xl:col-span-3" : ""}`}>
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f5f1ea] text-[#a67c52]"><FiClipboard size={22} /></div>
                  <p className="mt-3 text-sm font-semibold text-stone-600">Không có đơn trong bộ lọc này</p>
                  <p className="mt-1 text-xs text-stone-400">Thử đổi ngày hoặc xóa từ khóa tìm kiếm.</p>
                </div>
              ) : (
                orders.map((don) => (
                  <TheDonBep key={don.key} don={don} dangCapNhat={donDangCapNhat === don.key} onCapNhat={onCapNhat} />
                ))
              )}
            </div>
          </div>
        );
      })}
    </section>
  );
}