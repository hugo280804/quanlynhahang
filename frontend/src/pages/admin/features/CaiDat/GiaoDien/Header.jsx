
import { FiSettings, FiRefreshCw } from "react-icons/fi";

export default function Header({ onRefresh }) {
  return (
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div>
        <p className="mb-2 flex items-center gap-2 text-sm text-[#a67c52]">
          <FiSettings /> Quản trị hệ thống
        </p>
        <h1 className="text-2xl font-bold text-[#5c4033] sm:text-3xl">
          Cài đặt hệ thống
        </h1>
        <p className="mt-2 text-sm text-[#927d6b]">
          Quản lý thông tin và cấu hình hoạt động của nhà hàng.
        </p>
      </div>

      <button
        type="button"
        onClick={onRefresh}
        className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#dfd2c2] bg-white px-4 py-3 text-sm font-semibold text-[#76533f] hover:bg-[#f5eee5]"
      >
        <FiRefreshCw /> Làm mới dữ liệu
      </button>
    </div>
  );
}
