import { useCallback, useEffect, useMemo, useState } from "react";
import {
  FiPlus,
  FiSearch,
  FiRefreshCw,
  FiEdit2,
  FiTrash2,
  FiEye,
  FiX,
  FiTag,
  FiCheckCircle,
  FiCalendar,
  FiPercent,
  FiChevronLeft,
  FiChevronRight,
  FiGift,
  FiAlertCircle,
  FiTrendingUp,
  FiShoppingBag,
} from "react-icons/fi";

import khuyenMaiApi from "../../../services/khuyenMaiApi";

// ======================================================
// 1. CẤU HÌNH VÀ DỮ LIỆU MẶC ĐỊNH
// ======================================================

// Dữ liệu mặc định của form thêm / sửa khuyến mãi
const EMPTY_FORM = {
  ma: "",
  ten: "",
  mo_ta: "",

  loai_giam: "phan_tram",
  gia_tri_giam: "",
  giam_toi_da: "",

  don_toi_thieu: 0,

  // Điều kiện áp dụng
  loai_dieu_kien: "don_hang",
  chi_tieu_tich_luy_toi_thieu: "",

  bat_dau: "",
  ket_thuc: "",

  gioi_han_su_dung: "",
  trang_thai: "dang_ap_dung",
};

// ======================================================
// 2. HÀM TIỆN ÍCH
// ======================================================

// Định dạng số tiền theo đơn vị Việt Nam đồng
const money = (value) =>
  Number(value || 0).toLocaleString("vi-VN") + " ₫";

// Chuyển giá trị về số hợp lệ
const numberValue = (value) => {
  const result = Number(value);
  return Number.isFinite(result) ? result : 0;
};

// Định dạng ngày giờ để hiển thị
const dateTime = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

// Chuyển ngày giờ sang định dạng datetime-local
const toInputDate = (value) => {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  const local = new Date(
    date.getTime() - date.getTimezoneOffset() * 60000
  );

  return local.toISOString().slice(0, 16);
};

// ======================================================
// 3. XỬ LÝ TRẠNG THÁI KHUYẾN MÃI
// ======================================================

// Xác định trạng thái thực tế của chương trình
const getStatus = (item) => {
  if (item.trang_thai === "tam_dung") {
    return {
      label: "Tạm dừng",
      className: "bg-gray-100 text-gray-600",
    };
  }

  if (item.trang_thai === "nhap") {
    return {
      label: "Nháp",
      className: "bg-slate-100 text-slate-600",
    };
  }

  if (item.trang_thai === "da_huy") {
    return {
      label: "Đã hủy",
      className: "bg-gray-100 text-gray-500",
    };
  }

  if (item.trang_thai === "het_han") {
    return {
      label: "Đã kết thúc",
      className: "bg-gray-100 text-gray-500",
    };
  }

  const now = new Date();
  const start = new Date(item.bat_dau);
  const end = new Date(item.ket_thuc);

  if (now < start) {
    return {
      label: "Sắp diễn ra",
      className: "bg-amber-100 text-amber-800",
    };
  }

  if (now > end) {
    return {
      label: "Đã kết thúc",
      className: "bg-gray-100 text-gray-500",
    };
  }

  // Kiểm tra chương trình đã sử dụng hết lượt hay chưa
  if (
    item.gioi_han_su_dung != null &&
    Number(item.gioi_han_su_dung) > 0 &&
    Number(item.da_su_dung) >= Number(item.gioi_han_su_dung)
  ) {
    return {
      label: "Hết lượt",
      className: "bg-red-100 text-red-700",
    };
  }

  return {
    label: "Đang áp dụng",
    className: "bg-emerald-100 text-emerald-700",
  };
};

// Lấy nội dung mức giảm giá
const getDiscount = (item) =>
  item.loai_giam === "phan_tram"
    ? `Giảm ${numberValue(item.gia_tri_giam)}%`
    : `Giảm ${money(item.gia_tri_giam)}`;

// Lấy thông tin điều kiện áp dụng
const getCondition = (item) => {
  if (item.loai_dieu_kien === "chi_tieu_tich_luy") {
    return {
      label: "Chi tiêu tích lũy",
      description: `Tổng chi tiêu từ ${money(
        item.chi_tieu_tich_luy_toi_thieu
      )}`,
      icon: FiTrendingUp,
    };
  }

  return {
    label: "Theo đơn hàng",
    description:
      numberValue(item.don_toi_thieu) > 0
        ? `Đơn hàng từ ${money(item.don_toi_thieu)}`
        : "Không yêu cầu đơn tối thiểu",
    icon: FiShoppingBag,
  };
};

// ======================================================
// 4. COMPONENT DÙNG CHUNG
// ======================================================

// Thẻ thống kê
function StatCard({ icon: Icon, label, value, detail }) {
  return (
    <div className="rounded-2xl border border-[#eee4d8] bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <span className="text-sm text-[#897968]">{label}</span>

        <div className="rounded-xl bg-[#f5f1ea] p-3 text-[#8b6548]">
          <Icon size={21} />
        </div>
      </div>

      <p className="mt-4 text-3xl font-bold text-[#5c4033]">
        {value}
      </p>

      <p className="mt-1 text-xs text-[#9b8a7b]">
        {detail}
      </p>
    </div>
  );
}

// Component nhãn và trường nhập liệu
function Field({ label, required, children }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium text-[#5c4033]">
        {label}
        {required && (
          <span className="ml-1 text-red-500">*</span>
        )}
      </span>

      {children}
    </label>
  );
}

// Class CSS dùng chung cho input, select và textarea
const inputClass =
  "w-full rounded-xl border border-[#e6dbce] bg-white px-3.5 py-3 text-sm text-[#4c392e] outline-none transition placeholder:text-[#b1a397] focus:border-[#a67c52] focus:ring-2 focus:ring-[#c8a97e]/20";

// ======================================================
// 5. TRANG QUẢN LÝ KHUYẾN MÃI
// ======================================================

export default function KhuyenMai() {
  // ----------------------------------------------------
  // 5.1. Khai báo state
  // ----------------------------------------------------

  // Danh sách khuyến mãi
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  // Tìm kiếm và lọc
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("tat_ca");

  // Phân trang
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);

  // Modal thêm / sửa và chi tiết
  const [modal, setModal] = useState(false);
  const [detail, setDetail] = useState(null);

  // Dữ liệu form
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  // Trạng thái lưu và thông báo
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // ----------------------------------------------------
  // 5.2. Tải danh sách khuyến mãi
  // ----------------------------------------------------

  const loadData = useCallback(async () => {
    setLoading(true);

    try {
      const response = await khuyenMaiApi.getAll();

      setItems(response.data.data || []);
      setError("");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Không tải được danh sách khuyến mãi. Kiểm tra backend."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  // Tự động tải dữ liệu khi component được khởi tạo
  useEffect(() => {
    loadData();
  }, [loadData]);

  // ----------------------------------------------------
  // 5.3. Tính toán thống kê
  // ----------------------------------------------------

  const stats = useMemo(() => {
    const statuses = items.map(getStatus);

    return {
      total: items.length,

      active: statuses.filter(
        (s) => s.label === "Đang áp dụng"
      ).length,

      upcoming: statuses.filter(
        (s) => s.label === "Sắp diễn ra"
      ).length,

      used: items.reduce(
        (sum, item) =>
          sum + numberValue(item.da_su_dung),
        0
      ),

      accumulated: items.filter(
        (item) =>
          item.loai_dieu_kien === "chi_tieu_tich_luy"
      ).length,
    };
  }, [items]);

  // ----------------------------------------------------
  // 5.4. Tìm kiếm và lọc danh sách
  // ----------------------------------------------------

  const filtered = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return items.filter((item) => {
      // Tìm theo mã hoặc tên chương trình
      const matchSearch =
        !keyword ||
        String(item.ma || "")
          .toLowerCase()
          .includes(keyword) ||
        String(item.ten || "")
          .toLowerCase()
          .includes(keyword);

      // Lọc theo trạng thái
      const status = getStatus(item).label;

      const matchStatus =
        filter === "tat_ca" ||
        (filter === "dang_ap_dung" &&
          status === "Đang áp dụng") ||
        (filter === "sap_dien_ra" &&
          status === "Sắp diễn ra") ||
        (filter === "da_ket_thuc" &&
          status === "Đã kết thúc") ||
        (filter === "tam_dung" &&
          status === "Tạm dừng") ||
        (filter === "het_luot" &&
          status === "Hết lượt");

      return matchSearch && matchStatus;
    });
  }, [items, search, filter]);

  // ----------------------------------------------------
  // 5.5. Xử lý phân trang
  // ----------------------------------------------------

  const totalPages = Math.max(
    1,
    Math.ceil(filtered.length / pageSize)
  );

  const currentPage = Math.min(page, totalPages);

  const pageItems = filtered.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  // ----------------------------------------------------
  // 5.6. Mở form thêm khuyến mãi
  // ----------------------------------------------------

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM });
    setError("");
    setDetail(null);
    setModal(true);
  };

  // ----------------------------------------------------
  // 5.7. Mở form chỉnh sửa khuyến mãi
  // ----------------------------------------------------

  const openEdit = (item) => {
    setEditingId(item.id);

    setForm({
      ma: item.ma || "",
      ten: item.ten || "",
      mo_ta: item.mo_ta || "",

      loai_giam: item.loai_giam || "phan_tram",
      gia_tri_giam: item.gia_tri_giam ?? "",
      giam_toi_da: item.giam_toi_da ?? "",

      don_toi_thieu: item.don_toi_thieu ?? 0,

      loai_dieu_kien:
        item.loai_dieu_kien || "don_hang",

      chi_tieu_tich_luy_toi_thieu:
        item.chi_tieu_tich_luy_toi_thieu ?? "",

      bat_dau: toInputDate(item.bat_dau),
      ket_thuc: toInputDate(item.ket_thuc),

      gioi_han_su_dung:
        item.gioi_han_su_dung ?? "",

      trang_thai:
        item.trang_thai || "dang_ap_dung",
    });

    setError("");
    setDetail(null);
    setModal(true);
  };

  // ----------------------------------------------------
  // 5.8. Xử lý thay đổi dữ liệu form
  // ----------------------------------------------------

  const changeField = (event) => {
    const { name, value } = event.target;

    setForm((prev) => {
      const next = {
        ...prev,
        [name]: value,
      };

      // Xóa mức giảm tối đa khi chuyển sang giảm cố định
      if (name === "loai_giam" && value === "co_dinh") {
        next.giam_toi_da = "";
      }

      // Xóa điều kiện tích lũy khi chuyển sang điều kiện đơn hàng
      if (
        name === "loai_dieu_kien" &&
        value === "don_hang"
      ) {
        next.chi_tieu_tich_luy_toi_thieu = "";
      }

      return next;
    });
  };

  // ----------------------------------------------------
  // 5.9. Kiểm tra dữ liệu trước khi lưu
  // ----------------------------------------------------

  const validateForm = () => {
    // Kiểm tra mã và tên chương trình
    if (!form.ma.trim() || !form.ten.trim()) {
      return "Vui lòng nhập mã và tên chương trình.";
    }

    // Kiểm tra thời gian áp dụng
    if (
      !form.bat_dau ||
      !form.ket_thuc ||
      new Date(form.ket_thuc) <= new Date(form.bat_dau)
    ) {
      return "Ngày kết thúc phải sau ngày bắt đầu.";
    }

    // Kiểm tra giá trị giảm
    const discount = Number(form.gia_tri_giam);

    if (!Number.isFinite(discount) || discount <= 0) {
      return "Giá trị giảm phải lớn hơn 0.";
    }

    // Phần trăm giảm không được vượt quá 100%
    if (
      form.loai_giam === "phan_tram" &&
      discount > 100
    ) {
      return "Phần trăm giảm không được vượt quá 100%.";
    }

    // Kiểm tra mức giảm tối đa
    if (
      form.giam_toi_da !== "" &&
      numberValue(form.giam_toi_da) < 0
    ) {
      return "Giảm tối đa không được nhỏ hơn 0.";
    }

    // Kiểm tra đơn hàng tối thiểu
    if (numberValue(form.don_toi_thieu) < 0) {
      return "Đơn hàng tối thiểu không được nhỏ hơn 0.";
    }

    // Kiểm tra giới hạn lượt sử dụng
    if (
      form.gioi_han_su_dung !== "" &&
      (!Number.isInteger(Number(form.gioi_han_su_dung)) ||
        Number(form.gioi_han_su_dung) < 0)
    ) {
      return "Giới hạn lượt sử dụng phải là số nguyên không âm.";
    }

    // Kiểm tra điều kiện chi tiêu tích lũy
    if (
      form.loai_dieu_kien === "chi_tieu_tich_luy"
    ) {
      const accumulated = Number(
        form.chi_tieu_tich_luy_toi_thieu
      );

      if (
        !Number.isFinite(accumulated) ||
        accumulated <= 0
      ) {
        return "Chi tiêu tích lũy tối thiểu phải lớn hơn 0.";
      }
    }

    return "";
  };

  // ----------------------------------------------------
  // 5.10. Thêm mới hoặc cập nhật khuyến mãi
  // ----------------------------------------------------

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setNotice("");

    // Kiểm tra dữ liệu đầu vào
    const validationError = validateForm();

    if (validationError) {
      setError(validationError);
      return;
    }

    // Chuẩn hóa dữ liệu trước khi gửi API
    const payload = {
      ...form,

      ma: form.ma.trim().toUpperCase(),
      ten: form.ten.trim(),
      mo_ta: form.mo_ta.trim(),

      loai_giam: form.loai_giam,
      gia_tri_giam: Number(form.gia_tri_giam),

      giam_toi_da:
        form.giam_toi_da === ""
          ? null
          : Number(form.giam_toi_da),

      don_toi_thieu: Number(
        form.don_toi_thieu || 0
      ),

      // Điều kiện áp dụng
      loai_dieu_kien: form.loai_dieu_kien,

      chi_tieu_tich_luy_toi_thieu:
        form.loai_dieu_kien === "chi_tieu_tich_luy"
          ? Number(form.chi_tieu_tich_luy_toi_thieu)
          : null,

      gioi_han_su_dung:
        form.gioi_han_su_dung === ""
          ? null
          : Number(form.gioi_han_su_dung),

      bat_dau: form.bat_dau.replace("T", " ") + ":00",
      ket_thuc: form.ket_thuc.replace("T", " ") + ":00",
    };

    setSaving(true);

    try {
      // Phân biệt thao tác thêm mới và cập nhật
      if (editingId) {
        await khuyenMaiApi.update(
          editingId,
          payload
        );

        setNotice("Cập nhật khuyến mãi thành công.");
      } else {
        await khuyenMaiApi.create(payload);

        setNotice("Thêm khuyến mãi thành công.");
      }

      // Đóng form và tải lại danh sách
      setModal(false);
      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Không lưu được khuyến mãi. Vui lòng thử lại."
      );
    } finally {
      setSaving(false);
    }
  };

  // ----------------------------------------------------
  // 5.11. Xóa khuyến mãi
  // ----------------------------------------------------

  const handleDelete = async (item) => {
    const confirmed = window.confirm(
      `Bạn có chắc muốn xóa chương trình "${item.ten}"?`
    );

    if (!confirmed) return;

    setError("");
    setNotice("");

    try {
      await khuyenMaiApi.delete(item.id);

      setNotice("Xóa khuyến mãi thành công.");

      // Tải lại danh sách sau khi xóa
      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Không xóa được khuyến mãi."
      );
    }
  };

  // ======================================================
  // 6. GIAO DIỆN CHÍNH
  // ======================================================

  return (
    <div className="min-h-screen bg-[#f8f5f0] p-4 md:p-7 lg:p-8">
      <div className="mx-auto max-w-[1500px] space-y-6">

        {/* ------------------------------------------------
            6.1. HEADER TRANG
        ------------------------------------------------ */}

        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm text-[#9a806a]">
              <span>Quản trị</span>
              <span>/</span>
              <span className="font-medium text-[#76533d]">
                Khuyến mãi
              </span>
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-[#5c4033] md:text-3xl">
              Quản lý khuyến mãi
            </h1>

            <p className="mt-2 text-sm text-[#938171]">
              Quản lý ưu đãi và chương trình giảm giá của Cơm Việt.
            </p>
          </div>

          {/* Nút làm mới và thêm khuyến mãi */}
          <div className="flex gap-3">
            <button
              onClick={loadData}
              disabled={loading}
              className="flex items-center justify-center gap-2 rounded-xl border border-[#e5d9cc] bg-white px-4 py-3 text-sm font-medium text-[#755540] transition hover:bg-[#f5eee5] disabled:opacity-50"
            >
              <FiRefreshCw
                className={loading ? "animate-spin" : ""}
              />
              Làm mới
            </button>

            <button
              onClick={openCreate}
              className="flex items-center justify-center gap-2 rounded-xl bg-[#5c4033] px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#73513e]"
            >
              <FiPlus size={18} />
              Thêm khuyến mãi
            </button>
          </div>
        </div>

        {/* ------------------------------------------------
            6.2. THÔNG BÁO THÀNH CÔNG VÀ LỖI
        ------------------------------------------------ */}

        {notice && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
            <FiCheckCircle />
            <span>{notice}</span>

            <button
              onClick={() => setNotice("")}
              className="ml-auto"
              aria-label="Đóng thông báo"
            >
              <FiX />
            </button>
          </div>
        )}

        {error && !modal && (
          <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <FiAlertCircle />
            <span>{error}</span>

            <button
              onClick={() => setError("")}
              className="ml-auto"
            >
              <FiX />
            </button>
          </div>
        )}

        {/* ------------------------------------------------
            6.3. CÁC THẺ THỐNG KÊ
        ------------------------------------------------ */}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            icon={FiTag}
            label="Tổng chương trình"
            value={stats.total}
            detail="Tất cả khuyến mãi"
          />

          <StatCard
            icon={FiCheckCircle}
            label="Đang áp dụng"
            value={stats.active}
            detail="Đang trong thời gian hiệu lực"
          />

          <StatCard
            icon={FiCalendar}
            label="Sắp diễn ra"
            value={stats.upcoming}
            detail="Chưa đến ngày bắt đầu"
          />

          <StatCard
            icon={FiGift}
            label="Lượt đã sử dụng"
            value={stats.used.toLocaleString("vi-VN")}
            detail={`${stats.accumulated} chương trình tích lũy chi tiêu`}
          />
        </div>

        {/* ------------------------------------------------
            6.4. DANH SÁCH VÀ BỘ LỌC KHUYẾN MÃI
        ------------------------------------------------ */}

        <div className="overflow-hidden rounded-2xl border border-[#eae0d5] bg-white shadow-sm">
          {/* Thanh tìm kiếm và lọc */}
          <div className="flex flex-col gap-4 border-b border-[#f0e7de] p-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="font-bold text-[#5c4033]">
                Danh sách chương trình
              </h2>

              <p className="mt-1 text-sm text-[#9b8b7d]">
                Tìm kiếm và quản lý mã ưu đãi
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              {/* Ô tìm kiếm */}
              <div className="relative min-w-0 sm:w-72">
                <FiSearch
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#a28e7c]"
                  size={18}
                />

                <input
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Tìm mã hoặc tên..."
                  className={`${inputClass} pl-10`}
                />
              </div>

              {/* Bộ lọc trạng thái */}
              <select
                value={filter}
                onChange={(e) => {
                  setFilter(e.target.value);
                  setPage(1);
                }}
                className={`${inputClass} sm:w-48`}
              >
                <option value="tat_ca">Tất cả trạng thái</option>
                <option value="dang_ap_dung">Đang áp dụng</option>
                <option value="sap_dien_ra">Sắp diễn ra</option>
                <option value="da_ket_thuc">Đã kết thúc</option>
                <option value="tam_dung">Tạm dừng</option>
                <option value="het_luot">Hết lượt</option>
              </select>
            </div>
          </div>

          {/* ------------------------------------------------
              6.5. TRẠNG THÁI TẢI VÀ DANH SÁCH RỖNG
          ------------------------------------------------ */}

          {loading ? (
            <div className="flex min-h-64 items-center justify-center gap-3 text-sm text-[#8c7969]">
              <FiRefreshCw className="animate-spin" size={20} />
              Đang tải dữ liệu...
            </div>
          ) : pageItems.length === 0 ? (
            <div className="flex min-h-72 flex-col items-center justify-center px-5 text-center">
              <div className="rounded-2xl bg-[#f5f1ea] p-5 text-[#a67c52]">
                <FiTag size={32} />
              </div>

              <h3 className="mt-4 font-semibold text-[#5c4033]">
                Chưa có chương trình phù hợp
              </h3>

              <p className="mt-2 text-sm text-[#9b8b7d]">
                Thử thay đổi từ khóa hoặc thêm khuyến mãi mới.
              </p>

              <button
                onClick={openCreate}
                className="mt-4 flex items-center gap-2 rounded-xl bg-[#5c4033] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#73513e]"
              >
                <FiPlus />
                Tạo khuyến mãi
              </button>
            </div>
          ) : (
            <>
              {/* ------------------------------------------------
                  6.6. BẢNG DANH SÁCH KHUYẾN MÃI
              ------------------------------------------------ */}

              <div className="overflow-x-auto">
                <table className="w-full min-w-[1250px] text-left text-sm">
                  <thead className="bg-[#faf7f2] text-xs uppercase tracking-wide text-[#927d6b]">
                    <tr>
                      <th className="px-5 py-4 font-semibold">
                        Chương trình
                      </th>

                      <th className="px-4 py-4 font-semibold">
                        Mức giảm
                      </th>

                      <th className="px-4 py-4 font-semibold">
                        Điều kiện áp dụng
                      </th>

                      <th className="px-4 py-4 font-semibold">
                        Thời gian
                      </th>

                      <th className="px-4 py-4 font-semibold">
                        Lượt dùng
                      </th>

                      <th className="px-4 py-4 font-semibold">
                        Trạng thái
                      </th>

                      <th className="px-5 py-4 text-right font-semibold">
                        Thao tác
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-[#f1e9e0]">
                    {pageItems.map((item) => {
                      const status = getStatus(item);
                      const condition = getCondition(item);

                      const ConditionIcon = condition.icon;

                      const limit = item.gioi_han_su_dung;
                      const used = numberValue(item.da_su_dung);

                      return (
                        <tr
                          key={item.id}
                          className="transition hover:bg-[#fdfbf8]"
                        >
                          {/* Thông tin chương trình */}
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#f4e9d8] text-[#8a6344]">
                                {item.loai_giam === "phan_tram" ? (
                                  <FiPercent size={21} />
                                ) : (
                                  <FiGift size={21} />
                                )}
                              </div>

                              <div>
                                <p className="font-semibold text-[#5c4033]">
                                  {item.ten}
                                </p>

                                <p className="mt-1 text-xs text-[#9c8b7a]">
                                  Mã:{" "}
                                  <span className="font-semibold tracking-wide text-[#8a6344]">
                                    {item.ma}
                                  </span>
                                </p>

                                {item.mo_ta && (
                                  <p className="mt-1 max-w-60 truncate text-xs text-[#a59789]">
                                    {item.mo_ta}
                                  </p>
                                )}
                              </div>
                            </div>
                          </td>

                          {/* Mức giảm giá */}
                          <td className="px-4 py-4">
                            <span className="font-bold text-[#9a6b3f]">
                              {getDiscount(item)}
                            </span>

                            {item.loai_giam === "phan_tram" &&
                              numberValue(item.giam_toi_da) > 0 && (
                                <p className="mt-1 text-xs text-[#9b8b7d]">
                                  Tối đa {money(item.giam_toi_da)}
                                </p>
                              )}
                          </td>

                          {/* Điều kiện áp dụng */}
                          <td className="px-4 py-4">
                            <div className="flex items-start gap-2">
                              <div className="mt-0.5 text-[#a67c52]">
                                <ConditionIcon size={17} />
                              </div>

                              <div>
                                <p className="font-semibold text-[#5c4033]">
                                  {condition.label}
                                </p>

                                <p className="mt-1 text-xs text-[#9b8b7d]">
                                  {condition.description}
                                </p>
                              </div>
                            </div>
                          </td>

                          {/* Thời gian áp dụng */}
                          <td className="px-4 py-4">
                            <p className="text-xs text-[#8d7967]">
                              Từ
                            </p>

                            <p className="mt-1 font-medium text-[#5c4033]">
                              {dateTime(item.bat_dau)}
                            </p>

                            <p className="mt-2 text-xs text-[#8d7967]">
                              Đến
                            </p>

                            <p className="mt-1 font-medium text-[#5c4033]">
                              {dateTime(item.ket_thuc)}
                            </p>
                          </td>

                          {/* Số lượt sử dụng */}
                          <td className="px-4 py-4">
                            <p className="font-semibold text-[#5c4033]">
                              {used.toLocaleString("vi-VN")}

                              <span className="font-normal text-[#a59789]">
                                {" / "}
                                {limit == null || Number(limit) === 0
                                  ? "∞"
                                  : Number(limit).toLocaleString("vi-VN")}
                              </span>
                            </p>

                            {/* Thanh tiến trình sử dụng */}
                            {Number(limit) > 0 && (
                              <div className="mt-2 h-1.5 w-24 overflow-hidden rounded-full bg-[#eee6dc]">
                                <div
                                  className="h-full rounded-full bg-[#b48b5e]"
                                  style={{
                                    width: `${Math.min(
                                      100,
                                      (used / Number(limit)) * 100
                                    )}%`,
                                  }}
                                />
                              </div>
                            )}
                          </td>

                          {/* Trạng thái chương trình */}
                          <td className="px-4 py-4">
                            <span
                              className={`inline-flex whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold ${status.className}`}
                            >
                              {status.label}
                            </span>
                          </td>

                          {/* Các thao tác quản lý */}
                          <td className="px-5 py-4">
                            <div className="flex justify-end gap-1">
                              <button
                                title="Xem chi tiết"
                                onClick={() => setDetail(item)}
                                className="rounded-lg p-2.5 text-[#8c7969] hover:bg-[#f4ede4] hover:text-[#5c4033]"
                              >
                                <FiEye size={17} />
                              </button>

                              <button
                                title="Chỉnh sửa"
                                onClick={() => openEdit(item)}
                                className="rounded-lg p-2.5 text-[#8c7969] hover:bg-[#f4ede4] hover:text-[#5c4033]"
                              >
                                <FiEdit2 size={17} />
                              </button>

                              <button
                                title="Xóa"
                                onClick={() => handleDelete(item)}
                                className="rounded-lg p-2.5 text-[#b66c5e] hover:bg-red-50 hover:text-red-700"
                              >
                                <FiTrash2 size={17} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* ------------------------------------------------
                  6.7. PHÂN TRANG
              ------------------------------------------------ */}

              <div className="flex flex-col gap-4 border-t border-[#f0e7de] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-[#928170]">
                  Hiển thị{" "}
                  <span className="font-semibold text-[#5c4033]">
                    {filtered.length === 0
                      ? 0
                      : (currentPage - 1) * pageSize + 1}
                    {"–"}
                    {Math.min(
                      currentPage * pageSize,
                      filtered.length
                    )}
                  </span>{" "}
                  trong {filtered.length} chương trình
                </p>

                <div className="flex items-center gap-2">
                  {/* Chọn số dòng mỗi trang */}
                  <select
                    value={pageSize}
                    onChange={(e) => {
                      setPageSize(Number(e.target.value));
                      setPage(1);
                    }}
                    className="rounded-lg border border-[#e6dbce] bg-white px-2 py-2 text-sm text-[#755540]"
                  >
                    <option value={8}>8 dòng</option>
                    <option value={15}>15 dòng</option>
                    <option value={30}>30 dòng</option>
                  </select>

                  {/* Trang trước */}
                  <button
                    disabled={currentPage <= 1}
                    onClick={() => setPage((p) => p - 1)}
                    className="rounded-lg border border-[#e6dbce] p-2 text-[#755540] hover:bg-[#f5f1ea] disabled:opacity-30"
                    aria-label="Trang trước"
                  >
                    <FiChevronLeft />
                  </button>

                  <span className="min-w-16 text-center text-sm font-semibold text-[#5c4033]">
                    {currentPage} / {totalPages}
                  </span>

                  {/* Trang sau */}
                  <button
                    disabled={currentPage >= totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    className="rounded-lg border border-[#e6dbce] p-2 text-[#755540] hover:bg-[#f5f1ea] disabled:opacity-30"
                    aria-label="Trang sau"
                  >
                    <FiChevronRight />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* ==================================================
          7. MODAL THÊM / CHỈNH SỬA KHUYẾN MÃI
      ================================================== */}

      {modal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#30241e]/50 p-3 backdrop-blur-sm sm:p-6"
          onMouseDown={(e) => {
            if (
              e.target === e.currentTarget &&
              !saving
            ) {
              setModal(false);
            }
          }}
        >
          <div className="my-auto w-full max-w-3xl overflow-hidden rounded-2xl bg-[#fffdf9] shadow-2xl">

            {/* 7.1. Tiêu đề modal */}
            <div className="flex items-center justify-between bg-[#5c4033] px-5 py-5 text-white sm:px-7">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-white/10 p-3">
                  <FiGift size={22} />
                </div>

                <div>
                  <h2 className="text-lg font-bold">
                    {editingId
                      ? "Cập nhật khuyến mãi"
                      : "Tạo khuyến mãi mới"}
                  </h2>

                  <p className="mt-1 text-xs text-[#e3d2c1]">
                    Nhập thông tin chương trình ưu đãi
                  </p>
                </div>
              </div>

              <button
                onClick={() => setModal(false)}
                disabled={saving}
                className="rounded-lg p-2 hover:bg-white/10"
                aria-label="Đóng"
              >
                <FiX size={21} />
              </button>
            </div>

            {/* 7.2. Form nhập thông tin */}
            <form onSubmit={handleSubmit}>
              <div className="max-h-[70vh] space-y-5 overflow-y-auto p-5 sm:p-7">

                {/* Thông báo lỗi trong form */}
                {error && (
                  <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                    <FiAlertCircle className="mt-0.5 shrink-0" />
                    {error}
                  </div>
                )}

                {/* ------------------------------------------------
                    7.3. THÔNG TIN CƠ BẢN
                ------------------------------------------------ */}

                <div>
                  <h3 className="mb-4 text-sm font-bold text-[#5c4033]">
                    Thông tin chương trình
                  </h3>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Field
                      label="Mã khuyến mãi"
                      required
                    >
                      <input
                        name="ma"
                        value={form.ma}
                        onChange={changeField}
                        placeholder="VD: COMVIET10"
                        className={inputClass}
                        maxLength={50}
                        required
                      />
                    </Field>

                    <Field
                      label="Tên chương trình"
                      required
                    >
                      <input
                        name="ten"
                        value={form.ten}
                        onChange={changeField}
                        placeholder="VD: Ưu đãi khách hàng thân thiết"
                        className={inputClass}
                        required
                      />
                    </Field>

                    <div className="sm:col-span-2">
                      <Field label="Mô tả">
                        <textarea
                          name="mo_ta"
                          value={form.mo_ta}
                          onChange={changeField}
                          rows={2}
                          placeholder="Thông tin chương trình..."
                          className={inputClass}
                        />
                      </Field>
                    </div>
                  </div>
                </div>

                <div className="border-t border-[#eee4d8]" />

                {/* ------------------------------------------------
                    7.4. THIẾT LẬP MỨC GIẢM GIÁ
                ------------------------------------------------ */}

                <div>
                  <h3 className="mb-4 text-sm font-bold text-[#5c4033]">
                    Thiết lập ưu đãi
                  </h3>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Field
                      label="Loại giảm giá"
                      required
                    >
                      <select
                        name="loai_giam"
                        value={form.loai_giam}
                        onChange={changeField}
                        className={inputClass}
                      >
                        <option value="phan_tram">
                          Giảm theo phần trăm (%)
                        </option>

                        <option value="co_dinh">
                          Giảm số tiền cố định (₫)
                        </option>
                      </select>
                    </Field>

                    <Field
                      label={
                        form.loai_giam === "phan_tram"
                          ? "Phần trăm giảm (%)"
                          : "Số tiền giảm (₫)"
                      }
                      required
                    >
                      <input
                        type="number"
                        name="gia_tri_giam"
                        value={form.gia_tri_giam}
                        onChange={changeField}
                        min="0.01"
                        max={
                          form.loai_giam === "phan_tram"
                            ? 100
                            : undefined
                        }
                        step="any"
                        className={inputClass}
                        required
                      />
                    </Field>

                    {/* Chỉ hiển thị khi giảm theo phần trăm */}
                    {form.loai_giam === "phan_tram" && (
                      <Field label="Giảm tối đa (₫)">
                        <input
                          type="number"
                          name="giam_toi_da"
                          value={form.giam_toi_da}
                          onChange={changeField}
                          min="0"
                          step="1000"
                          placeholder="Để trống nếu không giới hạn"
                          className={inputClass}
                        />
                      </Field>
                    )}

                    <Field label="Đơn hàng tối thiểu (₫)">
                      <input
                        type="number"
                        name="don_toi_thieu"
                        value={form.don_toi_thieu}
                        onChange={changeField}
                        min="0"
                        step="1000"
                        className={inputClass}
                      />
                    </Field>
                  </div>
                </div>

                <div className="border-t border-[#eee4d8]" />

                {/* ------------------------------------------------
                    7.5. ĐIỀU KIỆN ÁP DỤNG KHUYẾN MÃI
                ------------------------------------------------ */}

                <div>
                  <h3 className="mb-2 text-sm font-bold text-[#5c4033]">
                    Điều kiện áp dụng khuyến mãi
                  </h3>

                  <p className="mb-4 text-xs leading-5 text-[#998675]">
                    Chọn cách xác định khách hàng đủ điều kiện nhận ưu đãi.
                  </p>

                  <Field
                    label="Loại điều kiện"
                    required
                  >
                    <select
                      name="loai_dieu_kien"
                      value={form.loai_dieu_kien}
                      onChange={changeField}
                      className={inputClass}
                    >
                      <option value="don_hang">
                        Theo tổng tiền đơn hàng hiện tại
                      </option>

                      <option value="chi_tieu_tich_luy">
                        Theo tổng chi tiêu tích lũy của khách hàng
                      </option>
                    </select>
                  </Field>

                  {/* Điều kiện theo đơn hàng */}
                  {form.loai_dieu_kien === "don_hang" ? (
                    <div className="mt-4 flex items-start gap-3 rounded-xl border border-[#eadfce] bg-[#faf6ef] p-4">
                      <FiShoppingBag
                        className="mt-0.5 shrink-0 text-[#a67c52]"
                        size={20}
                      />

                      <div>
                        <p className="text-sm font-semibold text-[#5c4033]">
                          Điều kiện theo đơn hàng
                        </p>

                        <p className="mt-1 text-xs leading-5 text-[#907c69]">
                          Khách hàng được áp dụng khi tổng tiền
                          đơn hàng hiện tại đạt mức tối thiểu
                          đã thiết lập.
                        </p>
                      </div>
                    </div>
                  ) : (
                    /* Điều kiện theo chi tiêu tích lũy */
                    <div className="mt-4 space-y-3">
                      <Field
                        label="Tổng chi tiêu tích lũy tối thiểu (₫)"
                        required
                      >
                        <input
                          type="number"
                          name="chi_tieu_tich_luy_toi_thieu"
                          value={form.chi_tieu_tich_luy_toi_thieu}
                          onChange={changeField}
                          min="1"
                          step="1"
                          placeholder="VD: 5000000"
                          className={inputClass}
                          required
                        />
                      </Field>

                      {/* Giải thích cơ chế tích lũy */}
                      <div className="flex items-start gap-3 rounded-xl border border-[#e8d6bb] bg-[#faf4e9] p-4">
                        <FiTrendingUp
                          className="mt-0.5 shrink-0 text-[#a67c52]"
                          size={21}
                        />

                        <div>
                          <p className="text-sm font-semibold text-[#674a32]">
                            Tích lũy từ trước đến nay
                          </p>

                          <p className="mt-1 text-xs leading-5 text-[#8c755e]">
                            Hệ thống cộng tổng tiền các hóa đơn
                            đã thanh toán của khách hàng từ
                            trước đến nay. Khi đạt mức yêu cầu,
                            khách hàng đủ điều kiện nhận ưu đãi.
                          </p>

                          <p className="mt-2 text-xs font-semibold text-[#8a6344]">
                            Không tính hóa đơn chưa thanh toán.
                            Không giới hạn khoảng thời gian tích lũy.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="border-t border-[#eee4d8]" />

                {/* ------------------------------------------------
                    7.6. THỜI GIAN VÀ GIỚI HẠN SỬ DỤNG
                ------------------------------------------------ */}

                <div>
                  <h3 className="mb-4 text-sm font-bold text-[#5c4033]">
                    Thời gian và giới hạn
                  </h3>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Field
                      label="Ngày bắt đầu"
                      required
                    >
                      <input
                        type="datetime-local"
                        name="bat_dau"
                        value={form.bat_dau}
                        onChange={changeField}
                        className={inputClass}
                        required
                      />
                    </Field>

                    <Field
                      label="Ngày kết thúc"
                      required
                    >
                      <input
                        type="datetime-local"
                        name="ket_thuc"
                        value={form.ket_thuc}
                        onChange={changeField}
                        className={inputClass}
                        required
                      />
                    </Field>

                    <Field label="Giới hạn lượt sử dụng">
                      <input
                        type="number"
                        name="gioi_han_su_dung"
                        value={form.gioi_han_su_dung}
                        onChange={changeField}
                        min="0"
                        step="1"
                        placeholder="Để trống nếu không giới hạn"
                        className={inputClass}
                      />
                    </Field>

                    <Field label="Trạng thái">
                      <select
                        name="trang_thai"
                        value={form.trang_thai}
                        onChange={changeField}
                        className={inputClass}
                      >
                        <option value="nhap">
                          Nháp (chưa áp dụng)
                        </option>

                        <option value="dang_ap_dung">
                          Cho phép áp dụng
                        </option>

                        <option value="tam_dung">
                          Tạm dừng
                        </option>

                        <option value="da_huy">
                          Đã hủy
                        </option>
                      </select>
                    </Field>
                  </div>
                </div>

                {/* Ghi chú về điều kiện áp dụng */}
                <div className="rounded-xl bg-[#f5f1ea] p-3 text-xs leading-5 text-[#806b5b]">
                  Chương trình chỉ được áp dụng khi trạng thái,
                  thời gian, giới hạn lượt sử dụng và điều kiện
                  khuyến mãi đều hợp lệ. Giá trị 0 ở giới hạn
                  sử dụng được hiểu là không giới hạn.
                </div>
              </div>

              {/* 7.7. Các nút thao tác form */}
              <div className="flex flex-col-reverse gap-3 border-t border-[#eee4d8] bg-white px-5 py-4 sm:flex-row sm:justify-end sm:px-7">
                <button
                  type="button"
                  onClick={() => setModal(false)}
                  disabled={saving}
                  className="rounded-xl border border-[#e5d9cc] px-5 py-3 text-sm font-semibold text-[#755540] hover:bg-[#f8f4ee]"
                >
                  Hủy
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center justify-center gap-2 rounded-xl bg-[#5c4033] px-6 py-3 text-sm font-semibold text-white hover:bg-[#73513e] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving && (
                    <FiRefreshCw className="animate-spin" />
                  )}

                  {saving
                    ? "Đang lưu..."
                    : editingId
                    ? "Lưu thay đổi"
                    : "Tạo khuyến mãi"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================
          8. MODAL XEM CHI TIẾT KHUYẾN MÃI
      ================================================== */}

      {detail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#30241e]/50 p-4 backdrop-blur-sm">
          <div className="my-auto w-full max-w-lg overflow-hidden rounded-2xl bg-[#fffdf9] shadow-2xl">

            {/* 8.1. Tiêu đề modal chi tiết */}
            <div className="flex items-start justify-between bg-[#5c4033] p-6 text-white">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-white/10 p-3">
                  <FiGift size={24} />
                </div>

                <div>
                  <h2 className="text-lg font-bold">
                    Chi tiết khuyến mãi
                  </h2>

                  <p className="mt-1 text-sm text-[#e3d2c1]">
                    Mã {detail.ma}
                  </p>
                </div>
              </div>

              <button
                onClick={() => setDetail(null)}
                className="rounded-lg p-2 hover:bg-white/10"
                aria-label="Đóng chi tiết"
              >
                <FiX size={20} />
              </button>
            </div>

            {/* 8.2. Nội dung chi tiết */}
            <div className="space-y-4 p-6">
              <h3 className="text-xl font-bold text-[#5c4033]">
                {detail.ten}
              </h3>

              {/* Thông tin mức ưu đãi */}
              <div className="rounded-xl bg-[#f5f1ea] p-4">
                <p className="text-sm text-[#8b7765]">
                  Ưu đãi
                </p>

                <p className="mt-1 text-2xl font-bold text-[#9a6b3f]">
                  {getDiscount(detail)}
                </p>
              </div>

              {/* Điều kiện áp dụng */}
              <div className="rounded-xl border border-[#eadfce] bg-[#faf6ef] p-4">
                <p className="text-xs font-medium text-[#927d6b]">
                  ĐIỀU KIỆN ÁP DỤNG
                </p>

                <p className="mt-2 font-semibold text-[#5c4033]">
                  {getCondition(detail).label}
                </p>

                <p className="mt-1 text-sm text-[#8b7765]">
                  {getCondition(detail).description}
                </p>

                {detail.loai_dieu_kien === "chi_tieu_tich_luy" && (
                  <p className="mt-2 text-xs leading-5 text-[#8b7765]">
                    Tính trên tổng tiền các hóa đơn đã thanh toán
                    từ trước đến nay của khách hàng.
                  </p>
                )}
              </div>

              {/* Các thông tin bổ sung */}
              {[
                ["Mô tả", detail.mo_ta || "Không có mô tả"],

                [
                  "Giảm tối đa",
                  numberValue(detail.giam_toi_da) > 0
                    ? money(detail.giam_toi_da)
                    : "Không áp dụng",
                ],

                [
                  "Đơn tối thiểu",
                  money(detail.don_toi_thieu),
                ],

                ["Bắt đầu", dateTime(detail.bat_dau)],

                ["Kết thúc", dateTime(detail.ket_thuc)],

                [
                  "Lượt sử dụng",
                  `${detail.da_su_dung || 0} / ${
                    detail.gioi_han_su_dung == null ||
                    Number(detail.gioi_han_su_dung) === 0
                      ? "Không giới hạn"
                      : detail.gioi_han_su_dung
                  }`,
                ],

                ["Trạng thái", getStatus(detail).label],

                ["Ngày tạo", dateTime(detail.ngay_tao)],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="flex justify-between gap-4 border-b border-[#eee5da] pb-3 text-sm last:border-0"
                >
                  <span className="text-[#938171]">
                    {label}
                  </span>

                  <span className="max-w-[65%] text-right font-medium text-[#5c4033]">
                    {value}
                  </span>
                </div>
              ))}

              {/* Chuyển sang form chỉnh sửa */}
              <button
                onClick={() => openEdit(detail)}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#5c4033] px-4 py-3 text-sm font-semibold text-white hover:bg-[#73513e]"
              >
                <FiEdit2 />
                Chỉnh sửa chương trình
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}