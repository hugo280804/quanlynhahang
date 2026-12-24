// =============================================
// IMPORT THƯ VIỆN VÀ COMPONENT
// =============================================
import { FiLogOut, FiCoffee, FiCalendar } from "react-icons/fi";
import StaffProfile from "../../components/StaffProfile";

// =============================================
// DANH SÁCH CHẾ ĐỘ HIỂN THỊ CỦA NHÀ BẾP
// =============================================
const MODES = [
  {
    key: "taiban",
    label: "Đơn tại bàn",
    hint: "Khách đang gọi món",
    icon: FiCoffee,
  },
  {
    key: "dattruoc",
    label: "Món đặt trước",
    hint: "Khách đặt bàn online",
    icon: FiCalendar,
  },
];

// =============================================
// COMPONENT SIDEBAR NHÀ BẾP
// =============================================
export default function BepSidebar({
  logo,
  mode,
  onMode,
  counts,
  onLogout,
}) {
  return (
    <aside className="z-20 flex w-full shrink-0 flex-col border-b border-[#e7dccd] bg-[#fffaf3] md:sticky md:top-0 md:h-screen md:w-[250px] md:border-b-0 md:border-r">

      {/* ========================================= */}
      {/* LOGO VÀ THÔNG TIN NHÀ HÀNG */}
      {/* ========================================= */}
      <div className="flex items-center gap-3 border-b border-[#eee4d7] px-5 py-4 md:py-6">
        {/* Logo nhà hàng */}
        <div className="h-12 w-12 shrink-0 rounded-full border-2 border-[#c8a97e] bg-[#fffaf3] p-0.5">
          <img
            src={logo}
            alt="Logo nhà hàng Cơm Việt"
            className="h-full w-full rounded-full object-cover"
            onError={(e) => {
              // Ẩn logo nếu hình ảnh không tải được
              e.currentTarget.style.display = "none";
            }}
          />
        </div>

        {/* Tên nhà hàng và bộ phận */}
        <div className="min-w-0">
          <h1 className="font-serif text-xl font-bold leading-none tracking-wide text-[#493426]">
            CƠM VIỆT
          </h1>

          <p className="mt-1.5 text-xs text-[#a17c4d]">
            Nhà bếp
          </p>
        </div>
      </div>

      {/* ========================================= */}
      {/* DANH SÁCH CHẾ ĐỘ LÀM VIỆC */}
      {/* ========================================= */}
      <nav className="flex gap-2 overflow-x-auto px-3 py-3 md:flex-1 md:flex-col md:px-4 md:py-5">
        {MODES.map(({ key, label, hint, icon: Icon }) => {
          // Kiểm tra chế độ hiện tại có đang được chọn hay không
          const active = mode === key;

          return (
            <button
              key={key}
              type="button"
              onClick={() => onMode(key)}
              aria-current={active ? "page" : undefined}
              className={`flex shrink-0 items-center gap-3 rounded-xl px-3.5 py-3 text-left transition md:w-full ${
                active
                  ? "bg-[#5c4033] text-white shadow-lg shadow-[#5c4033]/15"
                  : "text-[#796657] hover:bg-[#f3eadd]"
              }`}
            >
              {/* Icon đại diện cho chế độ */}
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                  active ? "bg-white/10" : "bg-[#f4ebdf]"
                }`}
              >
                <Icon size={19} />
              </span>

              {/* Tên chế độ và mô tả */}
              <span className="min-w-0 flex-1">
                <span className="block whitespace-nowrap text-sm font-semibold">
                  {label}
                </span>

                <span
                  className={`mt-0.5 hidden text-[11px] md:block ${
                    active
                      ? "text-[#ead9c4]"
                      : "text-[#a18b77]"
                  }`}
                >
                  {hint}
                </span>
              </span>

              {/* Số lượng đơn của từng chế độ */}
              <span
                className={`flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-[11px] font-bold ${
                  active
                    ? "bg-[#d9b477] text-[#3f2b23]"
                    : "bg-white text-[#8b6345] shadow-sm"
                }`}
              >
                {counts[key]}
              </span>
            </button>
          );
        })}
      </nav>

      {/* ========================================= */}
      {/* THÔNG TIN NHÂN VIÊN VÀ ĐĂNG XUẤT */}
      {/* ========================================= */}
      <div className="hidden border-t border-[#eee4d7] p-4 md:block">
        {/* Thông tin tài khoản nhân viên */}
        <StaffProfile />

        {/* Nút đăng xuất khỏi hệ thống */}
        <button
          type="button"
          onClick={onLogout}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-[#ead8d2] bg-white px-4 py-2.5 text-sm font-semibold text-[#a34c3c] transition hover:border-[#a34c3c] hover:bg-[#fff2ef]"
        >
          <FiLogOut size={16} />
          Đăng xuất
        </button>
      </div>
    </aside>
  );
}