import { NavLink } from "react-router-dom";

const links = [
  ["khonguyenlieu", "Nguyên liệu"],
  ["nhapkho", "Nhập kho"],
  ["xuatkho", "Xuất kho"],
];

export default function KhoNav() {
  return (
    <nav className="mb-6 flex flex-wrap items-center gap-2 rounded-xl border border-[#eee5da] bg-white p-2 shadow-sm">
      {links.map(([to, label]) => (
        <NavLink
          key={to}
          to={`/admin/features/${to}`}
          end
          className={({ isActive }) =>
            `rounded-lg px-4 py-2.5 text-sm font-semibold transition-all duration-200 ${
              isActive
                ? "bg-[#5c4033] text-white shadow-sm"
                : "text-[#79583c] hover:bg-[#f5f1ea] hover:text-[#5c4033]"
            }`
          }
        >
          {label}
        </NavLink>
      ))}
    </nav>
  );
}
