// ======================================================
// 1. IMPORT THƯ VIỆN
// ======================================================

import { useCallback, useEffect, useMemo, useState } from "react";
import { QRCodeSVG } from "qrcode.react";

// ======================================================
// 2. CẤU HÌNH API VÀ PHÂN TRANG
// ======================================================

const API_URL = `${import.meta.env.VITE_API_URL}/ban-an`;
const AREA_API_URL = `${import.meta.env.VITE_API_URL}/khu-vuc`;

const ITEMS_PER_PAGE = 8;

// ======================================================
// 3. DỮ LIỆU MẶC ĐỊNH VÀ CẤU HÌNH GIAO DIỆN
// ======================================================

// Dữ liệu mặc định khi thêm hoặc chỉnh sửa bàn
const EMPTY_FORM = {
  khu_vuc_id: "",
  ma_ban: "",
  suc_chua: 4,
  trang_thai: "trong",
  ghi_chu: "",
};

// Dữ liệu mặc định khi thêm hoặc chỉnh sửa khu vực
const EMPTY_AREA_FORM = { ten: "", mo_ta: "" };

// Danh sách trạng thái bàn ăn
const STATUS_OPTIONS = [
  { value: "trong", label: "Trống" },
  { value: "dang_phuc_vu", label: "Đang phục vụ" },
  { value: "da_dat", label: "Đã đặt" },
  { value: "bao_tri", label: "Bảo trì" },
];

// Class dùng chung cho các trường nhập liệu
const inputClass =
  "w-full rounded-xl border border-[#e5dbcf] bg-white px-4 py-3 text-sm text-stone-700 outline-none transition placeholder:text-stone-400 focus:border-[#a67c52] focus:ring-4 focus:ring-[#c8a97e]/20";

// Class dùng chung cho các nút
const buttonClass =
  "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50";

// ======================================================
// 4. HÀM XỬ LÝ PHẢN HỒI API
// ======================================================

// Đọc và chuyển đổi phản hồi từ Backend
async function readResponse(response) {
  const text = await response.text();

  if (!text) return {};

  try {
    return JSON.parse(text);
  } catch {
    throw new Error(
      response.ok
        ? "Backend trả về dữ liệu không hợp lệ."
        : `Yêu cầu thất bại (HTTP ${response.status}).`
    );
  }
}

// Lấy danh sách dữ liệu từ nhiều cấu trúc phản hồi API
function getRows(result) {
  if (Array.isArray(result)) return result;
  if (Array.isArray(result?.data)) return result.data;
  if (Array.isArray(result?.data?.data)) return result.data.data;
  if (Array.isArray(result?.khu_vuc)) return result.khu_vuc;
  if (Array.isArray(result?.ban_an)) return result.ban_an;
  if (Array.isArray(result?.tables)) return result.tables;

  return [];
}

// Lấy thông báo lỗi từ phản hồi Backend
function getErrorMessage(result, fallback) {
  return (
    result?.message ||
    result?.error ||
    result?.errors?.[0]?.message ||
    fallback
  );
}

// ======================================================
// 5. HÀM XỬ LÝ TRẠNG THÁI BÀN
// ======================================================

// Chuẩn hóa trạng thái để thuận tiện so sánh
function normalizeStatus(status) {
  return String(status || "")
    .toLowerCase()
    .normalize("NFC")
    .replace(/\s+/g, "_");
}

// Lấy tên hiển thị tương ứng với trạng thái
function getStatusLabel(status) {
  const normalized = normalizeStatus(status);

  const match = STATUS_OPTIONS.find(
    (item) => normalizeStatus(item.value) === normalized
  );

  if (match) return match.label;

  if (normalized.includes("trong")) return "Trống";
  if (normalized.includes("dat")) return "Đã đặt";
  if (normalized.includes("phuc_vu")) return "Đang phục vụ";
  if (normalized.includes("bao_tri")) return "Bảo trì";

  return "Chưa xác định";
}

// Lấy màu sắc tương ứng với trạng thái bàn
function getStatusStyle(status) {
  const normalized = normalizeStatus(status);

  if (normalized.includes("trong")) {
    return "bg-emerald-50 text-emerald-700 ring-emerald-200";
  }

  if (normalized.includes("dat")) {
    return "bg-blue-50 text-blue-700 ring-blue-200";
  }

  if (normalized.includes("phuc_vu")) {
    return "bg-amber-50 text-amber-700 ring-amber-200";
  }

  if (normalized.includes("bao_tri")) {
    return "bg-red-50 text-red-700 ring-red-200";
  }

  return "bg-stone-100 text-stone-600 ring-stone-200";
}

// ======================================================
// 6. COMPONENT BADGE TRẠNG THÁI
// ======================================================

// Hiển thị trạng thái bàn ăn
function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1.5 text-xs font-semibold ring-1 ring-inset ${getStatusStyle(status)}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {getStatusLabel(status)}
    </span>
  );
}

// ======================================================
// 7. COMPONENT ICON
// ======================================================

// Hiển thị SVG icon theo tên được truyền vào
function Icon({ name, className = "h-5 w-5" }) {
  const common = {
    className,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
  };

  const paths = {
    table: (
      <>
        <rect x="3" y="4" width="18" height="16" rx="3" />
        <path d="M3 10h18M9 10v10M15 10v10" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    serving: (
      <>
        <path d="M5 4v7m4-7v7M7 4v16M17 4v16m0-16c-3 4-3 8 0 9" />
      </>
    ),
    calendar: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M7 3v4m10-4v4M3 10h18" />
      </>
    ),
    edit: (
      <>
        <path d="m14 5 5 5M4 20l4.5-1 11-11a2.1 2.1 0 0 0-3-3l-11 11L4 20Z" />
      </>
    ),
    trash: (
      <>
        <path d="M4 7h16M10 11v6m4-6v6M5 7l1 14h12l1-14M9 7V4h6v3" />
      </>
    ),
    refresh: (
      <>
        <path d="M20 7v5h-5M4 17v-5h5" />
        <path d="M5.5 9A7 7 0 0 1 18 6l2 6M4 12l2 6a7 7 0 0 0 12.5-3" />
      </>
    ),
    search: (
      <>
        <circle cx="10.5" cy="10.5" r="6.5" />
        <path d="m16 16 4 4" />
      </>
    ),
    grid: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="3" width="7" height="7" rx="1" />
        <rect x="3" y="14" width="7" height="7" rx="1" />
        <rect x="14" y="14" width="7" height="7" rx="1" />
      </>
    ),
    list: (
      <>
        <path d="M9 5h12M9 12h12M9 19h12" />
        <path d="M3 5h.01M3 12h.01M3 19h.01" />
      </>
    ),
    users: (
      <>
        <circle cx="9" cy="8" r="3" />
        <path d="M3 20v-1a6 6 0 0 1 12 0v1M16 5a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 5v1" />
      </>
    ),
    chevron: <path d="m6 9 6 6 6-6" />,
    close: <path d="m6 6 12 12M18 6 6 18" />,
    location: (
      <>
        <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
        <circle cx="12" cy="10" r="2.5" />
      </>
    ),
  };

  return <svg {...common}>{paths[name] || paths.table}</svg>;
}

// ======================================================
// 8. COMPONENT THẺ THỐNG KÊ
// ======================================================

// Hiển thị một thẻ thống kê trên giao diện
function StatCard({ title, value, description, icon, color }) {
  return (
    <div className="rounded-2xl border border-[#e9e0d4] bg-white p-4 shadow-sm transition hover:border-[#d4bea0] hover:shadow-md sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-stone-500">{title}</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-[#493326]">
            {value}
          </p>
          <p className="mt-1.5 text-xs text-stone-500">{description}</p>
        </div>

        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${color}`}
        >
          <Icon name={icon} className="h-6 w-6" />
        </div>
      </div>
    </div>
  );
}

// ======================================================
// 9. COMPONENT MODAL DÙNG CHUNG
// ======================================================

// Modal hỗ trợ đóng bằng nút hoặc phím Escape
function Modal({ title, onClose, children }) {
  useEffect(() => {
    function handleEscape(event) {
      if (event.key === "Escape") onClose();
    }

    window.addEventListener("keydown", handleEscape);

    return () => window.removeEventListener("keydown", handleEscape);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-stone-950/50 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="my-auto max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white shadow-2xl sm:rounded-3xl">
        {/* Tiêu đề modal */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#eee5d9] bg-white px-5 py-4 sm:px-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#a67c52]">
              Quản lý nhà hàng
            </p>
            <h2 className="mt-1 text-lg font-bold text-[#493326] sm:text-xl">
              {title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-stone-500 transition hover:bg-stone-100"
            aria-label="Đóng"
          >
            <Icon name="close" />
          </button>
        </div>

        {children}
      </div>
    </div>
  );
}

// ======================================================
// 10. COMPONENT TRƯỜNG NHẬP LIỆU
// ======================================================

// Hiển thị label và nội dung trường nhập liệu
function Field({ label, htmlFor, required, children }) {
  return (
    <div className="min-w-0">
      <label
        htmlFor={htmlFor}
        className="mb-2 block text-sm font-semibold text-stone-700"
      >
        {label} {required && <span className="text-red-500">*</span>}
      </label>

      {children}
    </div>
  );
}

// ======================================================
// 11. COMPONENT QUẢN LÝ BÀN ĂN
// ======================================================

export default function BanAn() {
  // ----------------------------------------------------
  // 11.1. STATE DỮ LIỆU BÀN VÀ KHU VỰC
  // ----------------------------------------------------

  const [tables, setTables] = useState([]);
  const [khuVucList, setKhuVucList] = useState([]);

  // ----------------------------------------------------
  // 11.2. STATE QUẢN LÝ MÃ QR
  // ----------------------------------------------------

  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [selectedQrTable, setSelectedQrTable] = useState(null);
  const [qrLoading, setQrLoading] = useState(false);
  const [qrError, setQrError] = useState("");

  // ----------------------------------------------------
  // 11.3. STATE TÌM KIẾM, LỌC VÀ KIỂU HIỂN THỊ
  // ----------------------------------------------------

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("Tất cả");
  const [viewMode, setViewMode] = useState("grid");
  const [showAreas, setShowAreas] = useState(false);

  // ----------------------------------------------------
  // 11.4. STATE PHÂN TRANG
  // ----------------------------------------------------

  const [currentPage, setCurrentPage] = useState(1);

  // ----------------------------------------------------
  // 11.5. STATE TẢI DỮ LIỆU VÀ THÔNG BÁO
  // ----------------------------------------------------

  const [loading, setLoading] = useState(true);
  const [loadingAreas, setLoadingAreas] = useState(true);
  const [error, setError] = useState("");
  const [areaError, setAreaError] = useState("");
  const [notice, setNotice] = useState("");

  // ----------------------------------------------------
  // 11.6. STATE FORM THÊM / SỬA BÀN
  // ----------------------------------------------------

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deletingTableId, setDeletingTableId] = useState(null);

  // ----------------------------------------------------
  // 11.7. STATE FORM THÊM / SỬA KHU VỰC
  // ----------------------------------------------------

  const [areaModalOpen, setAreaModalOpen] = useState(false);
  const [editingAreaId, setEditingAreaId] = useState(null);
  const [areaForm, setAreaForm] = useState(EMPTY_AREA_FORM);
  const [savingArea, setSavingArea] = useState(false);
  const [deletingAreaId, setDeletingAreaId] = useState(null);

  // ====================================================
  // 12. TẢI DỮ LIỆU BÀN VÀ KHU VỰC
  // ====================================================

  // Lấy danh sách bàn từ Backend
  const loadTables = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(API_URL);
      const result = await readResponse(response);

      if (!response.ok || result?.success === false) {
        throw new Error(
          getErrorMessage(result, "Không thể tải danh sách bàn.")
        );
      }

      setTables(getRows(result));
    } catch (err) {
      setError(
        err.message || "Không kết nối được Backend. Hãy kiểm tra máy chủ."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  // Lấy danh sách khu vực từ Backend
  const loadAreas = useCallback(async () => {
    setLoadingAreas(true);
    setAreaError("");

    try {
      const response = await fetch(AREA_API_URL);
      const result = await readResponse(response);

      if (!response.ok || result?.success === false) {
        throw new Error(
          getErrorMessage(result, "Không thể tải danh sách khu vực.")
        );
      }

      setKhuVucList(getRows(result));
    } catch (err) {
      setAreaError(
        `${err.message || "Không thể tải khu vực."} Kiểm tra API ${AREA_API_URL}.`
      );
    } finally {
      setLoadingAreas(false);
    }
  }, []);

  // Tải đồng thời dữ liệu bàn và khu vực
  const refreshAll = useCallback(async () => {
    await Promise.all([loadTables(), loadAreas()]);
  }, [loadTables, loadAreas]);

  // Tự động tải dữ liệu khi component được khởi tạo
  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  // ====================================================
  // 13. HÀM HỖ TRỢ XỬ LÝ KHU VỰC VÀ BÀN
  // ====================================================

  // Lấy tên khu vực tương ứng với bàn
  const getAreaName = useCallback(
    (table) => {
      if (table.ten_khu_vuc || table.khu_vuc_ten) {
        return table.ten_khu_vuc || table.khu_vuc_ten;
      }

      const area = khuVucList.find(
        (item) => String(item.id) === String(table.khu_vuc_id)
      );

      return area?.ten || "Chưa phân khu";
    },
    [khuVucList]
  );

  // Đếm số lượng bàn thuộc một khu vực
  const getTableCount = useCallback(
    (areaId) =>
      tables.filter(
        (table) => String(table.khu_vuc_id) === String(areaId)
      ).length,
    [tables]
  );

  // ====================================================
  // 14. THỐNG KÊ SỐ LƯỢNG BÀN
  // ====================================================

  const stats = useMemo(() => {
    const total = tables.length;
    let empty = 0;
    let reserved = 0;
    let serving = 0;

    tables.forEach((table) => {
      const status = normalizeStatus(table.trang_thai);

      if (status === "trong" || status === "trống") empty++;
      else if (status.includes("dat")) reserved++;
      else if (status.includes("phuc_vu")) serving++;
    });

    return { total, empty, reserved, serving };
  }, [tables]);

  // ====================================================
  // 15. TÌM KIẾM VÀ LỌC DANH SÁCH BÀN
  // ====================================================

  const filteredTables = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return tables.filter((table) => {
      // Xác định tên khu vực của bàn
      const areaName =
        table.ten_khu_vuc ||
        table.khu_vuc_ten ||
        khuVucList.find(
          (item) => String(item.id) === String(table.khu_vuc_id)
        )?.ten ||
        "";

      // Các thông tin được sử dụng để tìm kiếm
      const searchable = [
        table.ma_ban,
        table.ghi_chu,
        table.khu_vuc_id,
        areaName,
      ];

      const matchesSearch = searchable.some((value) =>
        String(value ?? "").toLowerCase().includes(keyword)
      );

      // Kiểm tra trạng thái được chọn
      const matchesStatus =
        statusFilter === "Tất cả" ||
        normalizeStatus(table.trang_thai) === normalizeStatus(statusFilter);

      return matchesSearch && matchesStatus;
    });
  }, [tables, search, statusFilter, khuVucList]);

  // ====================================================
  // 16. XỬ LÝ PHÂN TRANG
  // ====================================================

  // Tổng số trang dựa trên danh sách đã lọc
  const totalPages = Math.ceil(
    filteredTables.length / ITEMS_PER_PAGE
  );

  // Lấy dữ liệu bàn thuộc trang hiện tại
  const paginatedTables = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;

    return filteredTables.slice(
      startIndex,
      startIndex + ITEMS_PER_PAGE
    );
  }, [filteredTables, currentPage]);

  // Xác định vị trí bản ghi đầu và cuối
  const startItem =
    filteredTables.length === 0
      ? 0
      : (currentPage - 1) * ITEMS_PER_PAGE + 1;

  const endItem = Math.min(
    currentPage * ITEMS_PER_PAGE,
    filteredTables.length
  );

  // Khi tìm kiếm hoặc lọc thì quay về trang đầu tiên
  useEffect(() => {
    setCurrentPage(1);
  }, [search, statusFilter]);

  // Tự điều chỉnh trang nếu số lượng dữ liệu thay đổi
  useEffect(() => {
    if (totalPages === 0 && currentPage !== 1) {
      setCurrentPage(1);
    } else if (totalPages > 0 && currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [totalPages, currentPage]);

  // Chuyển đến trang được chọn
  const goToPage = (page) => {
    setCurrentPage(
      Math.max(1, Math.min(page, totalPages || 1))
    );
  };

  // ====================================================
  // 17. THÊM / CHỈNH SỬA BÀN ĂN
  // ====================================================

  // Mở form thêm bàn mới
  function openCreate() {
    setEditingId(null);
    setForm({ ...EMPTY_FORM });
    setNotice("");
    setModalOpen(true);
  }

  // Mở form chỉnh sửa thông tin bàn
  function openEdit(table) {
    if (table?.id == null) {
      setNotice("Không tìm thấy dữ liệu bàn ăn.");
      return;
    }

    setEditingId(table.id);

    setForm({
      khu_vuc_id: String(table.khu_vuc_id ?? ""),
      ma_ban: table.ma_ban ?? "",
      suc_chua: String(table.suc_chua ?? 4),
      trang_thai: table.trang_thai ?? "trong",
      ghi_chu: table.ghi_chu ?? "",
    });

    setNotice("");
    setModalOpen(true);
  }

  // Cập nhật giá trị trong form bàn
  function updateField(event) {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  // Xử lý gửi form thêm hoặc cập nhật bàn
  async function handleSubmit(event) {
    event.preventDefault();

    if (saving) return;

    const maBan = form.ma_ban.trim();
    const sucChua = Number(form.suc_chua);

    // Kiểm tra dữ liệu đầu vào
    if (!maBan) return setNotice("Vui lòng nhập mã bàn.");
    if (!form.khu_vuc_id) return setNotice("Vui lòng chọn khu vực.");

    if (!Number.isInteger(sucChua) || sucChua < 1 || sucChua > 100) {
      return setNotice("Sức chứa phải là số nguyên từ 1 đến 100.");
    }

    setSaving(true);
    setNotice("");

    try {
      const isEditing = editingId != null;

      // Dữ liệu gửi lên Backend
      const payload = {
        khu_vuc_id: Number(form.khu_vuc_id),
        ma_ban: maBan,
        suc_chua: sucChua,
        trang_thai: form.trang_thai,
        ghi_chu: form.ghi_chu.trim(),
      };

      // Gửi yêu cầu thêm mới hoặc cập nhật
      const response = await fetch(
        isEditing
          ? `${API_URL}/${encodeURIComponent(editingId)}`
          : API_URL,
        {
          method: isEditing ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      const result = await readResponse(response);

      if (!response.ok || result?.success === false) {
        throw new Error(
          getErrorMessage(
            result,
            isEditing ? "Không thể cập nhật bàn." : "Không thể thêm bàn."
          )
        );
      }

      setModalOpen(false);

      setNotice(
        isEditing
          ? "Cập nhật bàn thành công."
          : "Thêm bàn thành công."
      );

      await loadTables();
    } catch (err) {
      setNotice(err.message || "Có lỗi xảy ra khi lưu bàn.");
    } finally {
      setSaving(false);
    }
  }

  // ====================================================
  // 18. XÓA BÀN ĂN
  // ====================================================

  async function handleDelete(table) {
    if (table?.id == null) {
      setNotice("Không tìm thấy bàn cần xóa.");
      return;
    }

    // Xác nhận trước khi xóa bàn
    if (!window.confirm(`Bạn có chắc muốn xóa bàn "${table.ma_ban}" không?`)) {
      return;
    }

    setDeletingTableId(table.id);
    setNotice("");

    try {
      const response = await fetch(
        `${API_URL}/${encodeURIComponent(table.id)}`,
        { method: "DELETE" }
      );

      const result = await readResponse(response);

      if (!response.ok || result?.success === false) {
        throw new Error(getErrorMessage(result, "Không thể xóa bàn."));
      }

      setNotice("Xóa bàn thành công.");

      await loadTables();
    } catch (err) {
      setNotice(err.message || "Có lỗi xảy ra khi xóa bàn.");
    } finally {
      setDeletingTableId(null);
    }
  }

  // ====================================================
  // 19. THÊM / CHỈNH SỬA KHU VỰC
  // ====================================================

  // Mở form thêm khu vực mới
  function openCreateArea() {
    setEditingAreaId(null);
    setAreaForm({ ...EMPTY_AREA_FORM });
    setNotice("");
    setAreaModalOpen(true);
  }

  // Mở form chỉnh sửa khu vực
  function openEditArea(area) {
    if (area?.id == null) {
      setNotice("Không tìm thấy dữ liệu khu vực.");
      return;
    }

    setEditingAreaId(area.id);

    setAreaForm({
      ten: area.ten ?? "",
      mo_ta: area.mo_ta ?? "",
    });

    setNotice("");
    setAreaModalOpen(true);
  }

  // Xử lý gửi form thêm hoặc cập nhật khu vực
  async function handleAreaSubmit(event) {
    event.preventDefault();

    if (savingArea) return;

    const ten = areaForm.ten.trim();

    if (!ten) return setNotice("Vui lòng nhập tên khu vực.");

    setSavingArea(true);
    setNotice("");

    try {
      const isEditing = editingAreaId != null;

      // Gửi yêu cầu thêm mới hoặc cập nhật khu vực
      const response = await fetch(
        isEditing
          ? `${AREA_API_URL}/${encodeURIComponent(editingAreaId)}`
          : AREA_API_URL,
        {
          method: isEditing ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ten,
            mo_ta: areaForm.mo_ta.trim(),
          }),
        }
      );

      const result = await readResponse(response);

      if (!response.ok || result?.success === false) {
        throw new Error(
          getErrorMessage(
            result,
            isEditing
              ? "Không thể cập nhật khu vực."
              : "Không thể thêm khu vực."
          )
        );
      }

      setAreaModalOpen(false);

      setNotice(
        isEditing
          ? "Cập nhật khu vực thành công."
          : "Thêm khu vực thành công."
      );

      await loadAreas();
    } catch (err) {
      setNotice(err.message || "Có lỗi xảy ra khi lưu khu vực.");
    } finally {
      setSavingArea(false);
    }
  }

  // ====================================================
  // 20. XÓA KHU VỰC
  // ====================================================

  async function handleDeleteArea(area) {
    if (area?.id == null) {
      setNotice("Không tìm thấy khu vực cần xóa.");
      return;
    }

    // Kiểm tra khu vực còn bàn trực thuộc hay không
    const relatedTables = tables.filter(
      (table) => String(table.khu_vuc_id) === String(area.id)
    );

    if (relatedTables.length > 0) {
      setNotice(
        `Không thể xóa khu vực "${area.ten}" vì còn ${relatedTables.length} bàn thuộc khu vực này. Hãy chuyển hoặc xóa các bàn trước.`
      );

      return;
    }

    // Xác nhận trước khi xóa khu vực
    if (!window.confirm(`Bạn có chắc muốn xóa khu vực "${area.ten}" không?`)) {
      return;
    }

    setDeletingAreaId(area.id);
    setNotice("");

    try {
      const response = await fetch(
        `${AREA_API_URL}/${encodeURIComponent(area.id)}`,
        { method: "DELETE" }
      );

      const result = await readResponse(response);

      if (!response.ok || result?.success === false) {
        if (response.status === 409) {
          throw new Error(
            result?.message ||
              `Không thể xóa khu vực "${area.ten}" vì đang có dữ liệu liên kết.`
          );
        }

        throw new Error(getErrorMessage(result, "Không thể xóa khu vực."));
      }

      setNotice("Xóa khu vực thành công.");

      await loadAreas();
    } catch (err) {
      setNotice(err.message || "Có lỗi xảy ra khi xóa khu vực.");
    } finally {
      setDeletingAreaId(null);
    }
  }

  // ====================================================
  // 21. QUẢN LÝ MÃ QR BÀN
  // ====================================================

  // Tạo hoặc lấy mã QR của bàn
  const handleCreateQr = async (table) => {
    if (!table?.id) {
      setQrError("Không tìm thấy thông tin bàn.");
      return;
    }

    setQrError("");
    setQrLoading(true);

    try {
      let token = table.qr_token;

      // Nếu bàn chưa có token thì yêu cầu Backend tạo
      if (!token) {
        const staffToken = sessionStorage.getItem("token");

        if (!staffToken) {
          throw new Error(
            "Phiên đăng nhập hết hạn. Vui lòng đăng nhập lại."
          );
        }

        const response = await fetch(
          `${import.meta.env.VITE_API_URL}/qr-ban/ban/${encodeURIComponent(
            table.id
          )}/tao-token`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${staffToken}`,
              "Content-Type": "application/json",
            },
          }
        );

        const result = await readResponse(response);

        if (!response.ok || result?.success === false) {
          throw new Error(
            getErrorMessage(result, "Không thể tạo mã QR cho bàn.")
          );
        }

        token = result?.data?.token;

        if (!token) {
          throw new Error("Backend không trả về mã QR.");
        }

        // Cập nhật token vào danh sách bàn
        setTables((current) =>
          current.map((item) =>
            String(item.id) === String(table.id)
              ? { ...item, qr_token: token }
              : item
          )
        );
      }

      // Luôn sử dụng địa chỉ Frontend LAN
      // Không sử dụng result.data.url do Backend trả về
      const frontendUrl = (
        import.meta.env.VITE_FRONTEND_URL ||
        `${window.location.protocol}//${window.location.hostname}:5173`
      ).replace(/\/+$/, "");

      // Tạo URL QR
      const qrUrl = `${frontendUrl}/qr/${encodeURIComponent(token)}`;

      console.log("Frontend URL:", frontendUrl);
      console.log("QR Token:", token);
      console.log("QR URL:", qrUrl);

      // Lưu thông tin bàn để hiển thị mã QR
      setSelectedQrTable({
        ...table,
        qr_token: token,
        qr_url: qrUrl,
      });

      setQrModalOpen(true);
    } catch (error) {
      console.error("Lỗi tạo QR:", error);

      setQrError(
        error.message || "Có lỗi khi tạo mã QR."
      );
    } finally {
      setQrLoading(false);
    }
  };

  // Sao chép đường dẫn QR vào clipboard
  const handleCopyQrLink = async () => {
    if (!selectedQrTable?.qr_url) return;

    try {
      await navigator.clipboard.writeText(selectedQrTable.qr_url);
      setNotice("Đã sao chép đường dẫn QR.");
    } catch {
      setNotice("Không thể sao chép đường dẫn QR.");
    }
  };

  // In mã QR của bàn
  const handlePrintQr = () => {
    if (!selectedQrTable?.qr_token) return;

    const printWindow = window.open(
      "",
      "_blank",
      "width=600,height=700"
    );

    if (!printWindow) {
      setNotice("Trình duyệt đã chặn cửa sổ in.");
      return;
    }

    // Lấy nội dung SVG của mã QR
    const qrElement = document.getElementById("qr-code-print");

    if (!qrElement) {
      printWindow.close();
      setNotice("Không tìm thấy hình ảnh QR.");
      return;
    }

    const svg = qrElement.innerHTML;

    // Tạo nội dung trang in
    printWindow.document.write(`
      <!DOCTYPE html>
      <html lang="vi">
        <head>
          <meta charset="UTF-8" />
          <title>QR bàn ${selectedQrTable.ma_ban}</title>
          <style>
            body {
              font-family: Arial, sans-serif;
              text-align: center;
              padding: 30px;
            }

            .qr-wrapper {
              display: inline-block;
              padding: 20px;
              border: 1px solid #ddd;
              border-radius: 12px;
            }

            svg {
              width: 260px;
              height: 260px;
            }

            p {
              color: #555;
              font-size: 14px;
            }
          </style>
        </head>

        <body>
          <h2>CƠM VIỆT</h2>
          <h3>Bàn ${selectedQrTable.ma_ban}</h3>

          <div class="qr-wrapper">
            ${svg}
          </div>

          <p>Quét mã QR để xem thực đơn và gọi món</p>

          <script>
            window.onload = function() {
              window.print();
            };
          </script>
        </body>
      </html>
    `);

    printWindow.document.close();
  };

  // ====================================================
  // 22. GIAO DIỆN CHÍNH
  // ====================================================

  return (
    <div className="min-h-screen bg-[#f7f4ee] p-3 text-stone-800 sm:p-5 lg:p-7">
      <div className="mx-auto max-w-[1600px] space-y-5 sm:space-y-6">

        {/* -------------------------------------------- */}
        {/* 22.1. THÔNG BÁO THÀNH CÔNG / THẤT BẠI */}
        {/* -------------------------------------------- */}

        {notice && (
          <div
            role="status"
            className="flex items-start justify-between gap-3 rounded-xl border border-[#e7d6bd] bg-[#fffaf2] px-4 py-3 text-sm text-[#604432]"
          >
            <span>{notice}</span>
            <button
              type="button"
              onClick={() => setNotice("")}
              className="shrink-0 rounded-lg px-2 text-lg hover:bg-[#f5eee3]"
              aria-label="Đóng thông báo"
            >
              ×
            </button>
          </div>
        )}

        {/* -------------------------------------------- */}
        {/* 22.2. THÔNG BÁO LỖI MÃ QR */}
        {/* -------------------------------------------- */}

        {qrError && (
          <div
            role="alert"
            className="flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            <span>{qrError}</span>
            <button
              type="button"
              onClick={() => setQrError("")}
              className="shrink-0 font-bold"
              aria-label="Đóng thông báo lỗi QR"
            >
              ×
            </button>
          </div>
        )}

        {/* -------------------------------------------- */}
        {/* 22.3. QUẢN LÝ KHU VỰC NHÀ HÀNG */}
        {/* -------------------------------------------- */}

        <section className="overflow-hidden rounded-2xl border border-[#e8dfd2] bg-white shadow-sm">
          {/* Tiêu đề và thao tác khu vực */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-5">
            <button
              type="button"
              onClick={() => setShowAreas((prev) => !prev)}
              className="flex min-w-0 flex-1 items-center gap-3 text-left"
              aria-expanded={showAreas}
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f5eee3] text-[#795638]">
                <Icon name="table" />
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-bold text-[#493326]">
                    Khu vực nhà hàng
                  </h2>
                  <span className="rounded-full bg-[#f5eee3] px-2.5 py-1 text-xs font-semibold text-[#795638]">
                    {khuVucList.length} khu vực
                  </span>
                </div>

                <p className="mt-0.5 text-xs text-stone-500">
                  Phân chia tầng và vị trí bàn ăn
                </p>
              </div>

              <span className="ml-auto shrink-0 text-stone-400">
                <Icon
                  name="chevron"
                  className={`h-4 w-4 transition-transform ${
                    showAreas ? "rotate-180" : ""
                  }`}
                />
              </span>
            </button>

            {/* Nút làm mới và thêm khu vực */}
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={loadAreas}
                disabled={loadingAreas}
                title="Làm mới khu vực"
                className={`${buttonClass} border border-[#e5dbcf] px-3 text-[#604432] hover:bg-[#faf5ed]`}
              >
                <Icon
                  name="refresh"
                  className={`h-4 w-4 ${loadingAreas ? "animate-spin" : ""}`}
                />
                <span className="hidden sm:inline">Làm mới</span>
              </button>

              <button
                type="button"
                onClick={openCreateArea}
                className={`${buttonClass} bg-[#5c4033] px-3.5 text-white hover:bg-[#463025]`}
              >
                <span className="text-lg leading-none">+</span>
                Thêm khu vực
              </button>
            </div>
          </div>

          {/* Nội dung danh sách khu vực */}
          {showAreas && (
            <div className="border-t border-[#eee6dc] bg-[#fcfaf6] p-4 sm:p-5">
              {/* Thông báo lỗi tải khu vực */}
              {areaError && (
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  <span>{areaError}</span>
                  <button
                    type="button"
                    onClick={loadAreas}
                    className="font-semibold underline"
                  >
                    Thử lại
                  </button>
                </div>
              )}

              {/* Trạng thái tải danh sách khu vực */}
              {loadingAreas ? (
                <div className="py-8 text-center text-sm text-stone-500">
                  Đang tải danh sách khu vực...
                </div>
              ) : khuVucList.length === 0 ? (
                /* Chưa có khu vực */
                <div className="rounded-xl border border-dashed border-[#dfd1be] bg-white px-4 py-8 text-center">
                  <Icon
                    name="location"
                    className="mx-auto h-8 w-8 text-[#a67c52]"
                  />
                  <p className="mt-3 font-semibold text-[#493326]">
                    Chưa có khu vực nào
                  </p>
                  <p className="mt-1 text-sm text-stone-500">
                    Tạo khu vực trước khi thêm bàn ăn.
                  </p>
                  <button
                    type="button"
                    onClick={openCreateArea}
                    className={`${buttonClass} mt-4 bg-[#5c4033] text-white hover:bg-[#463025]`}
                  >
                    + Tạo khu vực đầu tiên
                  </button>
                </div>
              ) : (
                /* Danh sách thẻ khu vực */
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {khuVucList.map((area) => {
                    const tableCount = getTableCount(area.id);
                    const deleting = deletingAreaId === area.id;

                    return (
                      <article
                        key={area.id}
                        className="flex min-w-0 items-center gap-3 rounded-xl border border-[#e9e0d4] bg-white p-3.5 transition hover:border-[#c8a97e] hover:shadow-sm"
                      >
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#f5eee3] text-[#795638]">
                          <Icon name="table" />
                        </div>

                        <div className="min-w-0 flex-1">
                          <h3 className="truncate text-sm font-bold text-[#493326]">
                            {area.ten}
                          </h3>
                          <p className="mt-1 truncate text-xs text-stone-500">
                            {area.mo_ta || "Chưa có mô tả"}
                          </p>
                          <span className="mt-2 inline-flex rounded-md bg-[#f7f2e9] px-2 py-1 text-xs font-semibold text-[#795638]">
                            {tableCount} bàn
                          </span>
                        </div>

                        {/* Thao tác sửa và xóa khu vực */}
                        <div className="flex shrink-0 flex-col gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditArea(area)}
                            disabled={deleting}
                            title="Sửa khu vực"
                            aria-label={`Sửa khu vực ${area.ten}`}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#795638] transition hover:bg-[#f5eee3] disabled:opacity-50"
                          >
                            <Icon name="edit" className="h-4 w-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteArea(area)}
                            disabled={deleting}
                            title="Xóa khu vực"
                            aria-label={`Xóa khu vực ${area.ten}`}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-red-500 transition hover:bg-red-50 disabled:opacity-50"
                          >
                            {deleting ? (
                              <span className="text-xs">...</span>
                            ) : (
                              <Icon name="trash" className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </section>

        {/* -------------------------------------------- */}
        {/* 22.4. CÁC THẺ THỐNG KÊ BÀN ĂN */}
        {/* -------------------------------------------- */}

        <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Tổng số bàn"
            value={stats.total}
            description="Tất cả bàn trong hệ thống"
            color="bg-[#f5eee3] text-[#8a6543]"
            icon="table"
          />
          <StatCard
            title="Bàn trống"
            value={stats.empty}
            description="Sẵn sàng đón khách"
            color="bg-emerald-50 text-emerald-700"
            icon="check"
          />
          <StatCard
            title="Đang phục vụ"
            value={stats.serving}
            description="Bàn đang có khách"
            color="bg-amber-50 text-amber-700"
            icon="serving"
          />
          <StatCard
            title="Đã đặt"
            value={stats.reserved}
            description="Bàn được đặt trước"
            color="bg-blue-50 text-blue-700"
            icon="calendar"
          />
        </section>

        {/* -------------------------------------------- */}
        {/* 22.5. NÚT THÊM BÀN MỚI */}
        {/* -------------------------------------------- */}

        <div className="flex justify-end">
          <button
            type="button"
            onClick={openCreate}
            disabled={loadingAreas || khuVucList.length === 0}
            className={`${buttonClass} bg-[#5c4033] px-5 py-3 text-white shadow-sm hover:bg-[#463025]`}
          >
            <span className="text-xl leading-none">+</span>
            Thêm bàn mới
          </button>
        </div>

        {/* -------------------------------------------- */}
        {/* 22.6. DANH SÁCH BÀN ĂN */}
        {/* -------------------------------------------- */}

        <section className="overflow-hidden rounded-2xl border border-[#e9e0d4] bg-white shadow-sm">
          {/* Tiêu đề, tìm kiếm và bộ lọc */}
          <div className="border-b border-[#eee6dc] p-4 sm:p-5">
            <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center">
              <div>
                <h2 className="text-lg font-bold text-[#493326] sm:text-xl">
                  Danh sách bàn ăn
                </h2>
                <p className="mt-1 text-sm text-stone-500">
                  Quản lý trạng thái và thông tin bàn.
                </p>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                {/* Ô tìm kiếm */}
                <div className="relative min-w-0 flex-1 sm:min-w-[220px]">
                  <Icon
                    name="search"
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400"
                  />
                  <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Tìm mã bàn, khu vực..."
                    aria-label="Tìm kiếm bàn ăn"
                    className={`${inputClass} pl-10`}
                  />
                </div>

                {/* Bộ lọc trạng thái */}
                <select
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                  aria-label="Lọc theo trạng thái"
                  className={`${inputClass} sm:w-48`}
                >
                  <option value="Tất cả">Tất cả trạng thái</option>
                  {STATUS_OPTIONS.map((status) => (
                    <option key={status.value} value={status.value}>
                      {status.label}
                    </option>
                  ))}
                </select>

                {/* Chuyển đổi kiểu hiển thị thẻ / bảng */}
                <div className="flex shrink-0 items-center rounded-xl border border-[#e5dbcf] bg-[#fffdf9] p-1">
                  <button
                    type="button"
                    onClick={() => setViewMode("grid")}
                    title="Xem dạng thẻ"
                    aria-label="Xem dạng thẻ"
                    aria-pressed={viewMode === "grid"}
                    className={`flex h-9 w-10 items-center justify-center rounded-lg transition ${
                      viewMode === "grid"
                        ? "bg-[#5c4033] text-white"
                        : "text-stone-500 hover:bg-stone-100"
                    }`}
                  >
                    <Icon name="grid" className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setViewMode("list")}
                    title="Xem dạng bảng"
                    aria-label="Xem dạng bảng"
                    aria-pressed={viewMode === "list"}
                    className={`flex h-9 w-10 items-center justify-center rounded-lg transition ${
                      viewMode === "list"
                        ? "bg-[#5c4033] text-white"
                        : "text-stone-500 hover:bg-stone-100"
                    }`}
                  >
                    <Icon name="list" className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* ------------------------------------------ */}
          {/* 22.7. THÔNG BÁO LỖI TẢI DANH SÁCH BÀN */}
          {/* ------------------------------------------ */}

          {error && (
            <div className="m-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 sm:m-5">
              <p className="font-semibold">Không tải được dữ liệu bàn ăn</p>
              <p className="mt-1">{error}</p>
              <button
                type="button"
                onClick={loadTables}
                className="mt-3 rounded-lg bg-red-700 px-3 py-2 font-semibold text-white hover:bg-red-800"
              >
                Thử lại
              </button>
            </div>
          )}

          {/* ------------------------------------------ */}
          {/* 22.8. TRẠNG THÁI TẢI VÀ DANH SÁCH RỖNG */}
          {/* ------------------------------------------ */}

          {loading ? (
            <div className="flex min-h-64 flex-col items-center justify-center gap-3 p-8">
              <div className="h-9 w-9 animate-spin rounded-full border-4 border-[#eadfce] border-t-[#5c4033]" />
              <p className="text-sm text-stone-500">
                Đang tải dữ liệu bàn ăn...
              </p>
            </div>
          ) : !error && filteredTables.length === 0 ? (
            <div className="flex min-h-64 flex-col items-center justify-center px-6 py-12 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#f5eee3] text-[#8a6543]">
                <Icon name="table" className="h-7 w-7" />
              </div>
              <h3 className="mt-4 font-bold text-[#493326]">
                {tables.length === 0
                  ? "Chưa có bàn ăn"
                  : "Không tìm thấy bàn phù hợp"}
              </h3>
              <p className="mt-2 max-w-sm text-sm text-stone-500">
                {tables.length === 0
                  ? "Thêm bàn mới để bắt đầu quản lý."
                  : "Thử thay đổi từ khóa hoặc bộ lọc trạng thái."}
              </p>
              {tables.length === 0 && khuVucList.length > 0 && (
                <button
                  type="button"
                  onClick={openCreate}
                  className={`${buttonClass} mt-5 bg-[#5c4033] text-white hover:bg-[#463025]`}
                >
                  + Thêm bàn đầu tiên
                </button>
              )}
            </div>
          ) : !error && viewMode === "grid" ? (
            /* ---------------------------------------- */
            /* 22.9. DANH SÁCH BÀN DẠNG THẺ */
            /* ---------------------------------------- */

            <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
              {paginatedTables.map((table) => (
                <article
                  key={table.id}
                  className="group min-w-0 rounded-2xl border border-[#e9e0d4] bg-white p-4 transition hover:-translate-y-0.5 hover:border-[#c8a97e] hover:shadow-md"
                >
                  {/* Biểu tượng và trạng thái bàn */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#f5eee3] text-[#8a6543]">
                      <Icon name="table" className="h-6 w-6" />
                    </div>
                    <StatusBadge status={table.trang_thai} />
                  </div>

                  {/* Mã bàn */}
                  <h3 className="mt-4 break-words text-xl font-bold text-[#493326]">
                    {table.ma_ban}
                  </h3>

                  {/* Thông tin bàn */}
                  <div className="mt-3 space-y-2.5 text-sm text-stone-500">
                    <p className="flex items-start gap-2">
                      <Icon
                        name="location"
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#a67c52]"
                      />
                      <span className="break-words">
                        {getAreaName(table)}
                      </span>
                    </p>
                    <p className="flex items-center gap-2">
                      <Icon
                        name="users"
                        className="h-4 w-4 shrink-0 text-[#a67c52]"
                      />
                      Sức chứa: {table.suc_chua} người
                    </p>
                    {table.ghi_chu && (
                      <p className="break-words border-t border-[#f0e9df] pt-2 text-xs leading-5">
                        {table.ghi_chu}
                      </p>
                    )}
                  </div>

                  {/* Các thao tác trên bàn */}
                  <div className="mt-4 flex flex-wrap gap-2 border-t border-[#f0e9df] pt-3">
                    <button
                      type="button"
                      onClick={() => handleCreateQr(table)}
                      disabled={qrLoading}
                      className={`${buttonClass} flex-1 border border-[#d8c4a8] px-3 py-2 text-[#795638] hover:bg-[#f5eee3] disabled:opacity-50`}
                    >
                      <span>▦</span>
                      QR
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(table)}
                      className={`${buttonClass} flex-1 border border-[#e5dbcf] px-3 py-2 text-[#604432] hover:bg-[#faf5ed]`}
                    >
                      <Icon name="edit" className="h-4 w-4" />
                      Sửa
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(table)}
                      disabled={deletingTableId === table.id}
                      title="Xóa bàn"
                      aria-label={`Xóa bàn ${table.ma_ban}`}
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-red-100 text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                    >
                      {deletingTableId === table.id ? (
                        <span>...</span>
                      ) : (
                        <Icon name="trash" className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : !error ? (
            /* ---------------------------------------- */
            /* 22.10. DANH SÁCH BÀN DẠNG BẢNG */
            /* ---------------------------------------- */

            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="bg-[#faf7f1] text-xs uppercase tracking-wider text-stone-500">
                  <tr>
                    <th className="px-5 py-4">Mã bàn</th>
                    <th className="px-5 py-4">Khu vực</th>
                    <th className="px-5 py-4">Sức chứa</th>
                    <th className="px-5 py-4">Trạng thái</th>
                    <th className="px-5 py-4">Ghi chú</th>
                    <th className="px-5 py-4 text-right">Thao tác</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#f0e9df]">
                  {paginatedTables.map((table) => (
                    <tr
                      key={table.id}
                      className="transition hover:bg-[#fffcf7]"
                    >
                      <td className="px-5 py-4 font-bold text-[#493326]">
                        {table.ma_ban}
                      </td>
                      <td className="px-5 py-4 text-stone-600">
                        {getAreaName(table)}
                      </td>
                      <td className="px-5 py-4 text-stone-600">
                        {table.suc_chua} người
                      </td>
                      <td className="px-5 py-4">
                        <StatusBadge status={table.trang_thai} />
                      </td>
                      <td className="max-w-48 truncate px-5 py-4 text-stone-500">
                        {table.ghi_chu || "—"}
                      </td>

                      {/* Thao tác trên từng bàn */}
                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => handleCreateQr(table)}
                            disabled={qrLoading}
                            className="rounded-lg border border-[#d8c4a8] px-3 py-2 font-medium text-[#795638] hover:bg-[#f5eee3] disabled:opacity-50"
                          >
                            QR
                          </button>
                          <button
                            type="button"
                            onClick={() => openEdit(table)}
                            className="rounded-lg border border-[#e5dbcf] px-3 py-2 font-medium text-[#604432] hover:bg-[#faf5ed]"
                          >
                            Sửa
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(table)}
                            disabled={deletingTableId === table.id}
                            className="rounded-lg border border-red-100 px-3 py-2 font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                          >
                            {deletingTableId === table.id
                              ? "Đang xóa..."
                              : "Xóa"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}

          {/* ------------------------------------------ */}
          {/* 22.11. FOOTER VÀ ĐIỀU HƯỚNG PHÂN TRANG */}
          {/* ------------------------------------------ */}

          {!loading && !error && (
            <footer className="border-t border-[#eee6dc] bg-[#fffdf9] px-4 py-4 sm:px-5">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                {/* Thông tin số lượng bàn đang hiển thị */}
                <div className="text-sm text-stone-500">
                  Hiển thị{" "}
                  <span className="font-bold text-[#493326]">
                    {startItem}-{endItem}
                  </span>{" "}
                  trong tổng số{" "}
                  <span className="font-bold text-[#493326]">
                    {filteredTables.length}
                  </span>{" "}
                  bàn
                  {filteredTables.length !== tables.length && (
                    <span> (đã lọc từ {tables.length} bàn)</span>
                  )}
                </div>

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  {/* Các nút chuyển trang */}
                  {totalPages > 1 && (
                    <div className="flex flex-wrap items-center justify-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => goToPage(currentPage - 1)}
                        disabled={currentPage === 1}
                        className="flex h-9 items-center gap-1 rounded-lg border border-[#e5dbcf] px-3 text-sm font-medium text-[#604432] transition hover:bg-[#f5eee3] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <span>‹</span>
                        <span className="hidden sm:inline">Trước</span>
                      </button>

                      {Array.from(
                        { length: totalPages },
                        (_, index) => index + 1
                      ).map((page) => (
                        <button
                          key={page}
                          type="button"
                          onClick={() => goToPage(page)}
                          aria-current={
                            currentPage === page ? "page" : undefined
                          }
                          className={`h-9 min-w-9 rounded-lg px-3 text-sm font-semibold transition ${
                            currentPage === page
                              ? "bg-[#5c4033] text-white shadow-sm"
                              : "border border-[#e5dbcf] bg-white text-[#604432] hover:bg-[#f5eee3]"
                          }`}
                        >
                          {page}
                        </button>
                      ))}

                      <button
                        type="button"
                        onClick={() => goToPage(currentPage + 1)}
                        disabled={currentPage === totalPages}
                        className="flex h-9 items-center gap-1 rounded-lg border border-[#e5dbcf] px-3 text-sm font-medium text-[#604432] transition hover:bg-[#f5eee3] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <span className="hidden sm:inline">Sau</span>
                        <span>›</span>
                      </button>
                    </div>
                  )}

                  {/* Làm mới danh sách bàn */}
                  <button
                    type="button"
                    onClick={loadTables}
                    disabled={loading}
                    className="inline-flex items-center justify-center gap-2 self-start rounded-lg px-3 py-2 text-sm font-semibold text-[#604432] transition hover:bg-[#f5eee3] disabled:opacity-50 sm:self-auto"
                  >
                    <Icon
                      name="refresh"
                      className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
                    />
                    Làm mới dữ liệu
                  </button>
                </div>
              </div>

              {/* Thông tin trang hiện tại */}
              {totalPages > 1 && (
                <p className="mt-2 text-center text-xs text-stone-400 lg:text-right">
                  Trang {currentPage} / {totalPages} · Mỗi trang{" "}
                  {ITEMS_PER_PAGE} bàn
                </p>
              )}
            </footer>
          )}
        </section>
      </div>

      {/* ================================================== */}
      {/* 23. MODAL THÊM / CHỈNH SỬA BÀN ĂN */}
      {/* ================================================== */}

      {modalOpen && (
        <Modal
          title={editingId != null ? "Cập nhật bàn ăn" : "Thêm bàn ăn mới"}
          onClose={() => {
            if (!saving) setModalOpen(false);
          }}
        >
          <form onSubmit={handleSubmit} className="space-y-5 p-5 sm:p-6">
            {/* Thông báo lỗi khu vực */}
            {areaError && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {areaError}
                <button
                  type="button"
                  onClick={loadAreas}
                  className="ml-2 font-bold underline"
                >
                  Tải lại
                </button>
              </div>
            )}

            {/* Các trường thông tin bàn */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Mã bàn" htmlFor="ma_ban" required>
                <input
                  id="ma_ban"
                  name="ma_ban"
                  value={form.ma_ban}
                  onChange={updateField}
                  required
                  maxLength={50}
                  placeholder="Ví dụ: B01"
                  className={inputClass}
                />
              </Field>

              <Field label="Khu vực" htmlFor="khu_vuc_id" required>
                <select
                  id="khu_vuc_id"
                  name="khu_vuc_id"
                  value={form.khu_vuc_id}
                  onChange={updateField}
                  required
                  disabled={loadingAreas || khuVucList.length === 0}
                  className={inputClass}
                >
                  <option value="">
                    {loadingAreas
                      ? "Đang tải khu vực..."
                      : khuVucList.length
                        ? "-- Chọn khu vực --"
                        : "Chưa có khu vực"}
                  </option>
                  {khuVucList.map((area) => (
                    <option key={area.id} value={String(area.id)}>
                      {area.ten}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="Sức chứa" htmlFor="suc_chua" required>
                <input
                  id="suc_chua"
                  name="suc_chua"
                  type="number"
                  min="1"
                  max="100"
                  value={form.suc_chua}
                  onChange={updateField}
                  required
                  className={inputClass}
                />
              </Field>

              <Field label="Trạng thái" htmlFor="trang_thai">
                <select
                  id="trang_thai"
                  name="trang_thai"
                  value={form.trang_thai}
                  onChange={updateField}
                  required
                  className={inputClass}
                >
                  {STATUS_OPTIONS.map((status) => (
                    <option key={status.value} value={status.value}>
                      {status.label}
                    </option>
                  ))}
                </select>
              </Field>
            </div>

            {/* Ghi chú của bàn */}
            <Field label="Ghi chú" htmlFor="ghi_chu">
              <textarea
                id="ghi_chu"
                name="ghi_chu"
                value={form.ghi_chu}
                onChange={updateField}
                rows={3}
                maxLength={500}
                placeholder="Nhập ghi chú cho bàn nếu có..."
                className={`${inputClass} resize-y`}
              />
            </Field>

            {/* Nút hủy và lưu */}
            <div className="flex flex-col-reverse gap-3 border-t border-[#eee6dc] pt-5 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={saving}
                onClick={() => setModalOpen(false)}
                className={`${buttonClass} border border-[#e5dbcf] text-stone-600 hover:bg-stone-50`}
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={saving || loadingAreas || khuVucList.length === 0}
                className={`${buttonClass} bg-[#5c4033] px-6 text-white hover:bg-[#463025]`}
              >
                {saving
                  ? "Đang lưu..."
                  : editingId != null
                    ? "Lưu thay đổi"
                    : "Thêm bàn"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* ================================================== */}
      {/* 24. MODAL THÊM / CHỈNH SỬA KHU VỰC */}
      {/* ================================================== */}

      {areaModalOpen && (
        <Modal
          title={
            editingAreaId != null
              ? "Cập nhật khu vực"
              : "Thêm khu vực mới"
          }
          onClose={() => {
            if (!savingArea) setAreaModalOpen(false);
          }}
        >
          <form
            onSubmit={handleAreaSubmit}
            className="space-y-5 p-5 sm:p-6"
          >
            {/* Tên khu vực */}
            <Field label="Tên khu vực" htmlFor="area_ten" required>
              <input
                id="area_ten"
                name="ten"
                value={areaForm.ten}
                onChange={(event) =>
                  setAreaForm((current) => ({
                    ...current,
                    ten: event.target.value,
                  }))
                }
                required
                maxLength={100}
                placeholder="Ví dụ: Tầng trệt, Tầng 1, VIP..."
                className={inputClass}
              />
            </Field>

            {/* Mô tả khu vực */}
            <Field label="Mô tả" htmlFor="area_mo_ta">
              <textarea
                id="area_mo_ta"
                name="mo_ta"
                value={areaForm.mo_ta}
                onChange={(event) =>
                  setAreaForm((current) => ({
                    ...current,
                    mo_ta: event.target.value,
                  }))
                }
                rows={4}
                maxLength={500}
                placeholder="Nhập mô tả khu vực nếu có..."
                className={`${inputClass} resize-y`}
              />
            </Field>

            {/* Nút hủy và lưu khu vực */}
            <div className="flex flex-col-reverse gap-3 border-t border-[#eee6dc] pt-5 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={savingArea}
                onClick={() => setAreaModalOpen(false)}
                className={`${buttonClass} border border-[#e5dbcf] text-stone-600 hover:bg-stone-50`}
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={savingArea}
                className={`${buttonClass} bg-[#5c4033] px-6 text-white hover:bg-[#463025]`}
              >
                {savingArea
                  ? "Đang lưu..."
                  : editingAreaId != null
                    ? "Lưu thay đổi"
                    : "Thêm khu vực"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* ================================================== */}
      {/* 25. MODAL HIỂN THỊ MÃ QR BÀN */}
      {/* ================================================== */}

      {qrModalOpen && selectedQrTable && (
        <Modal
          title={`Mã QR bàn ${selectedQrTable.ma_ban}`}
          onClose={() => {
            setQrModalOpen(false);
            setQrError("");
          }}
        >
          <div className="space-y-5 p-5 text-center sm:p-6">
            {/* Thông tin nhà hàng và bàn */}
            <div className="rounded-2xl border border-[#e9e0d4] bg-[#fffdf9] p-5">
              <p className="text-sm font-semibold text-[#493326]">
                CƠM VIỆT
              </p>
              <h3 className="mt-1 text-xl font-bold text-[#5c4033]">
                {selectedQrTable.ma_ban}
              </h3>
              <p className="mt-1 text-sm text-stone-500">
                {getAreaName(selectedQrTable)}
              </p>

              {/* Mã QR được tạo từ đường dẫn gọi món */}
              <div className="mt-5 flex justify-center">
                <div
                  id="qr-code-print"
                  className="inline-flex rounded-xl bg-white p-3"
                >
                  <QRCodeSVG
                    value={selectedQrTable.qr_url}
                    size={240}
                    level="H"
                    includeMargin
                  />
                </div>
              </div>

              <p className="mt-4 text-sm text-stone-500">
                Quét mã để xem thực đơn và gọi món tại bàn.
              </p>
            </div>

            {/* Đường dẫn QR */}
            <div className="break-all rounded-xl bg-[#f7f4ee] p-3 text-left text-xs text-stone-600">
              {selectedQrTable.qr_url}
            </div>

            {/* Thao tác sao chép và in mã QR */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={handleCopyQrLink}
                className={`${buttonClass} border border-[#e5dbcf] text-[#604432] hover:bg-[#faf5ed]`}
              >
                Sao chép đường dẫn
              </button>
              <button
                type="button"
                onClick={handlePrintQr}
                className={`${buttonClass} bg-[#5c4033] text-white hover:bg-[#463025]`}
              >
                In mã QR
              </button>
            </div>

            {/* Đóng modal QR */}
            <button
              type="button"
              onClick={() => {
                setQrModalOpen(false);
                setQrError("");
              }}
              className="w-full rounded-xl border border-[#e5dbcf] px-4 py-2.5 text-sm font-semibold text-stone-600 hover:bg-stone-50"
            >
              Đóng
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}