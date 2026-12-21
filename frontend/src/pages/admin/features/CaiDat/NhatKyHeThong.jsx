
import { useCallback, useEffect, useState } from "react";
import { FiActivity, FiSearch, FiRefreshCw } from "react-icons/fi";

import { apiRequest } from "./DungChung/caiDatApi";
import {
  dinhDangNgay,
} from "./DungChung/caiDatHelpers";
import {
  inputClass,
  cardClass,
} from "./DungChung/caiDatStyles";

// ==========================================
// ĐỊNH DẠNG TÊN HOẠT ĐỘNG
// ==========================================
const dinhDangHanhDong = (hanhDong) => {
  const danhSach = {
    THEM_MOI: "Thêm mới",
    CAP_NHAT: "Cập nhật",
    XOA: "Xóa",
    DANG_NHAP: "Đăng nhập",
    DANG_XUAT: "Đăng xuất",
    DOI_MAT_KHAU: "Đổi mật khẩu",
    SAO_LUU: "Sao lưu dữ liệu",
    PHUC_HOI: "Phục hồi dữ liệu",
    THANH_TOAN: "Thanh toán",
    HUY: "Hủy",
    CHE_BIEN: "Chế biến",
    NGUNG_SU_DUNG: "Ngừng sử dụng",
  };

  return danhSach[hanhDong] || hanhDong || "Không xác định";
};

// ==========================================
// MÀU SẮC HOẠT ĐỘNG
// ==========================================
const mauHanhDong = (hanhDong) => {
  const danhSach = {
    THEM_MOI: "bg-green-50 text-green-700",
    CAP_NHAT: "bg-blue-50 text-blue-700",
    XOA: "bg-red-50 text-red-700",
    DANG_NHAP: "bg-emerald-50 text-emerald-700",
    DANG_XUAT: "bg-orange-50 text-orange-700",
    DOI_MAT_KHAU: "bg-amber-50 text-amber-700",
    SAO_LUU: "bg-indigo-50 text-indigo-700",
    PHUC_HOI: "bg-purple-50 text-purple-700",
    THANH_TOAN: "bg-green-50 text-green-700",
    HUY: "bg-red-50 text-red-700",
    CHE_BIEN: "bg-orange-50 text-orange-700",
    NGUNG_SU_DUNG: "bg-gray-100 text-gray-700",
  };

  return danhSach[hanhDong] || "bg-[#f5f1ea] text-[#76533f]";
};

// ==========================================
// COMPONENT NHẬT KÝ HỆ THỐNG
// ==========================================
export default function NhatKyHeThong({ showMessage }) {
  const [logs, setLogs] = useState([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("");
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);

  // ========================================
  // TẢI DANH SÁCH NHẬT KÝ
  // ========================================
  const loadLogs = useCallback(async () => {
    try {
      setLoading(true);

      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
        search: search.trim(),
      });

      if (filter) {
        params.set("hanh_dong", filter);
      }

      const result = await apiRequest(
        `/nhat-ky?${params.toString()}`
      );

      console.log("Dữ liệu nhật ký:", result);

      // Hỗ trợ cả trường hợp apiRequest trả JSON trực tiếp
      // và trường hợp trả về response.data
      const payload = result?.data?.pagination
        ? result.data
        : result;

      setLogs(
        Array.isArray(payload?.data)
          ? payload.data
          : []
      );

      setTotalPages(
        Math.max(
          1,
          Number(payload?.pagination?.totalPages || 1)
        )
      );
    } catch (error) {
      console.error("Lỗi tải nhật ký:", error);

      setLogs([]);
      setTotalPages(1);

      showMessage?.(
        "Không thể tải nhật ký hệ thống.",
        "error"
      );
    } finally {
      setLoading(false);
    }
  }, [page, limit, search, filter, showMessage]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  // ========================================
  // LẤY MÃ HÀNH ĐỘNG
  // ========================================
  const layMaHanhDong = (item) =>
    item.hanh_dong || item.loai || item.action || "";

  // ========================================
  // GIAO DIỆN
  // ========================================
  return (
    <div className={cardClass}>
      {/* TIÊU ĐỀ */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-lg font-bold text-[#5c4033]">
            <FiActivity className="mr-2 inline" />
            Nhật ký hệ thống
          </h2>

          <p className="mt-1 text-sm text-[#927d6b]">
            Theo dõi hoạt động của người dùng trong hệ thống.
          </p>
        </div>

        <button
          type="button"
          onClick={loadLogs}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#dfd2c2] px-4 py-2 text-sm font-semibold text-[#76533f] transition hover:bg-[#f7f1e9] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <FiRefreshCw
            className={loading ? "animate-spin" : ""}
          />
          Làm mới
        </button>
      </div>

      {/* TÌM KIẾM VÀ LỌC */}
      <div className="mt-6 grid gap-3 md:grid-cols-[1fr_220px]">
        <div className="relative">
          <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-[#a18b76]" />

          <input
            className={`${inputClass} pl-11`}
            placeholder="Tìm kiếm nội dung, người thực hiện..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>

        <select
          className={inputClass}
          value={filter}
          onChange={(e) => {
            setFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="">Tất cả hoạt động</option>
          <option value="THEM_MOI">Thêm mới</option>
          <option value="CAP_NHAT">Cập nhật</option>
          <option value="XOA">Xóa</option>
          <option value="DANG_NHAP">Đăng nhập</option>
          <option value="DANG_XUAT">Đăng xuất</option>
          <option value="DOI_MAT_KHAU">Đổi mật khẩu</option>
          <option value="THANH_TOAN">Thanh toán</option>
          <option value="HUY">Hủy</option>
          <option value="CHE_BIEN">Chế biến</option>
          <option value="NGUNG_SU_DUNG">Ngừng sử dụng</option>
          <option value="SAO_LUU">Sao lưu dữ liệu</option>
          <option value="PHUC_HOI">Phục hồi dữ liệu</option>
        </select>
      </div>

      {/* BẢNG NHẬT KÝ */}
      <div className="mt-5 overflow-x-auto">
        <table className="w-full min-w-[800px] text-left text-sm">
          <thead>
            <tr className="border-b border-[#eee5da] text-[#927d6b]">
              <th className="px-3 py-3 font-semibold">
                Thời gian
              </th>

              <th className="px-3 py-3 font-semibold">
                Người thực hiện
              </th>

              <th className="px-3 py-3 font-semibold">
                Hoạt động
              </th>

              <th className="px-3 py-3 font-semibold">
                Nội dung
              </th>

              <th className="px-3 py-3 font-semibold">
                Địa chỉ IP
              </th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td
                  colSpan={5}
                  className="py-10 text-center text-[#927d6b]"
                >
                  Đang tải nhật ký...
                </td>
              </tr>
            ) : logs.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="py-10 text-center text-[#927d6b]"
                >
                  Không tìm thấy nhật ký hệ thống.
                </td>
              </tr>
            ) : (
              logs.map((item, index) => {
                const hanhDong = layMaHanhDong(item);

                return (
                  <tr
                    key={item.id || index}
                    className="border-b border-[#f3eee7] transition hover:bg-[#fdfaf6] last:border-0"
                  >
                    <td className="whitespace-nowrap px-3 py-4 text-[#927d6b]">
                      {dinhDangNgay(
                        item.ngay_tao ||
                        item.created_at ||
                        item.thoi_gian
                      )}
                    </td>

                    <td className="px-3 py-4 font-medium text-[#5c4033]">
                      {item.nguoi_thuc_hien ||
                        item.ho_ten ||
                        item.ten_dang_nhap ||
                        "Hệ thống"}
                    </td>

                    <td className="px-3 py-4">
                      <span
                        className={`inline-flex whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${mauHanhDong(
                          hanhDong
                        )}`}
                      >
                        {dinhDangHanhDong(hanhDong)}
                      </span>
                    </td>

                    <td className="max-w-xs px-3 py-4 text-[#765f4e]">
                      <p className="line-clamp-2">
                        {item.noi_dung ||
                          item.mo_ta ||
                          item.chi_tiet ||
                          "—"}
                      </p>
                    </td>

                    <td className="whitespace-nowrap px-3 py-4 text-[#927d6b]">
                      {item.ip_address ||
                        item.dia_chi_ip ||
                        "—"}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* PHÂN TRANG */}
      <div className="mt-5 flex flex-col gap-3 border-t border-[#f0e9df] pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-[#927d6b]">
          Trang {page}/{totalPages}
        </p>

        <div className="flex gap-2">
          <button
            type="button"
            disabled={page <= 1 || loading}
            onClick={() => setPage((p) => p - 1)}
            className="rounded-lg border border-[#dfd2c2] px-4 py-2 text-sm text-[#76533f] transition hover:bg-[#f7f1e9] disabled:cursor-not-allowed disabled:opacity-40"
          >
            Trước
          </button>

          <button
            type="button"
            disabled={page >= totalPages || loading}
            onClick={() => setPage((p) => p + 1)}
            className="rounded-lg border border-[#dfd2c2] px-4 py-2 text-sm text-[#76533f] transition hover:bg-[#f7f1e9] disabled:cursor-not-allowed disabled:opacity-40"
          >
            Sau
          </button>
        </div>
      </div>
    </div>
  );
}
