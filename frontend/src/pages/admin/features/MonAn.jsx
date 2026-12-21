import { useCallback, useEffect, useMemo, useState } from "react";
import * as XLSX from "xlsx";
import DinhMucMon from "./DinhMucMon.jsx";

const API_ORIGIN = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
)
  .replace(/\/+$/, "")
  .replace(/\/api$/, "");

const DISH_API = `${API_ORIGIN}/api/mon-an`;
const CATEGORY_API = `${API_ORIGIN}/api/danh-muc`;
const UPLOAD_API = `${API_ORIGIN}/api/upload/mon-an`;

const COLORS = {
  page: "#f7f3ed",
  card: "#fffdf9",
  border: "#e8dfd2",
  text: "#49352b",
  muted: "#958578",
  brown: "#654735",
  gold: "#bd9657",
};

const cn = (...classes) => classes.filter(Boolean).join(" ");

function getId(item) {
  return item?.id ?? item?.mon_an_id ?? item?.danh_muc_id;
}

function getCategoryId(item) {
  return item?.danh_muc_id ?? item?.category_id ?? "";
}

function getImageSrc(image) {
  if (!image) return "";
  if (/^(https?:|data:|blob:)/i.test(image)) return image;
  return `${API_ORIGIN}/${String(image).replace(/^\/+/, "")}`;
}

function unwrapList(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.monAn)) return data.monAn;
  if (Array.isArray(data?.danhMuc)) return data.danhMuc;
  if (Array.isArray(data?.items)) return data.items;
  return [];
}

async function requestJson(url, options = {}) {
  const response = await fetch(url, options);
  const raw = await response.text();
  let result = {};

  try {
    result = raw ? JSON.parse(raw) : {};
  } catch {
    result = { message: raw };
  }

  if (!response.ok || result?.success === false) {
    throw new Error(
      result?.message ||
      result?.error ||
      `Yêu cầu thất bại (${response.status})`
    );
  }

  return result;
}

function money(value) {
  return Number(value || 0).toLocaleString("vi-VN") + " đ";
}

function dateText(value) {
  if (!value) return "Chưa có dữ liệu";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString("vi-VN");
}

function isCategoryInactive(category) {
  const status = String(category?.trang_thai ?? "").toLowerCase();
  return ["ngung_hoat_dong", "inactive", "0", "false"].includes(status);
}

function statusInfo(status) {
  const value = String(status || "dang_ban").toLowerCase();

  if (["het_mon", "out_of_stock", "sold_out"].includes(value)) {
    return {
      label: "Hết món",
      className: "bg-amber-50 text-amber-700 ring-amber-200",
      dot: "bg-amber-500",
    };
  }

  if (
    ["ngung_kinh_doanh", "inactive", "ngung_ban", "0"].includes(value)
  ) {
    return {
      label: "Ngừng kinh doanh",
      className: "bg-stone-100 text-stone-600 ring-stone-200",
      dot: "bg-stone-400",
    };
  }

  return {
    label: "Đang bán",
    className: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    dot: "bg-emerald-500",
  };
}

function Icon({ name, size = 18, className = "" }) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    className,
    "aria-hidden": true,
  };

  const paths = {
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
    grid: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>,
    list: <><path d="M9 6h12M9 12h12M9 18h12" /><path d="M4 6h.01M4 12h.01M4 18h.01" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    edit: <><path d="m15 5 4 4" /><path d="M4 20h4l11-11a2.8 2.8 0 0 0-4-4L4 16v4Z" /></>,
    trash: <><path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6" /><path d="M10 10v6m4-6v6" /></>,
    eye: <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" /><circle cx="12" cy="12" r="3" /></>,
    close: <><path d="m18 6-12 12M6 6l12 12" /></>,
    image: <><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><path d="m21 15-5-5L5 21" /></>,
    filter: <><path d="M4 6h16M7 12h10m-7 6h4" /></>,
    category: <><rect x="3" y="3" width="8" height="8" rx="2" /><rect x="13" y="3" width="8" height="8" rx="2" /><rect x="3" y="13" width="8" height="8" rx="2" /><rect x="13" y="13" width="8" height="8" rx="2" /></>,
    refresh: <><path d="M20 7v5h-5M4 17v-5h5" /><path d="M5.5 9A7 7 0 0 1 18 6l2 6M4 12l2 6a7 7 0 0 0 12.5-3" /></>,
    chevronLeft: <path d="m15 18-6-6 6-6" />,
    chevronRight: <path d="m9 18 6-6-6-6" />,
    utensils: <><path d="M7 3v7m4-7v7M7 7h4M9 10v11M17 3v18m0-18c3 3 3 7 0 9" /></>,
    layers: <><path d="m12 3 9 5-9 5-9-5 9-5Z" /><path d="m3 12 9 5 9-5M3 16l9 5 9-5" /></>,
    sort: <><path d="M4 7h16M7 12h10m-7 5h4" /></>,
  };

  return <svg {...common}>{paths[name] || paths.image}</svg>;
}

function Button({
  children,
  onClick,
  variant = "secondary",
  disabled = false,
  className = "",
  type = "button",
}) {
  const styles = {
    primary: "bg-[#654735] text-white hover:bg-[#4e3629] shadow-sm",
    secondary: "border border-[#e5d9ca] bg-white text-[#654735] hover:bg-[#faf5ed]",
    ghost: "text-[#786457] hover:bg-[#f5eee4]",
    danger: "border border-red-200 bg-red-50 text-red-700 hover:bg-red-100",
  };

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50",
        styles[variant],
        className
      )}
    >
      {children}
    </button>
  );
}

function StatusBadge({ status }) {
  const info = statusInfo(status);

  return (
    <span
      className={cn(
        "inline-flex w-fit items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset",
        info.className
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", info.dot)} />
      {info.label}
    </span>
  );
}

function ImageFallback({ className = "" }) {
  return (
    <div
      className={cn(
        "flex items-center justify-center bg-[#f1e8dc] text-[#a58a6b]",
        className
      )}
    >
      <Icon name="utensils" size={32} />
    </div>
  );
}

function DishImage({ src, alt, className = "" }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return <ImageFallback className={className} />;
  }

  return (
    <img
      src={getImageSrc(src)}
      alt={alt || "Hình món ăn"}
      onError={() => setFailed(true)}
      className={cn("object-cover", className)}
    />
  );
}

function Field({ label, required, children, hint }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-semibold text-[#654735]">
        {label}
        {required && <span className="ml-1 text-red-500">*</span>}
      </span>
      {children}
      {hint && <span className="block text-xs text-stone-500">{hint}</span>}
    </label>
  );
}

const inputClass =
  "w-full rounded-xl border border-[#e4d9ca] bg-white px-3.5 py-2.5 text-sm text-[#49352b] outline-none transition placeholder:text-stone-400 focus:border-[#bd9657] focus:ring-2 focus:ring-[#bd9657]/15";

function Modal({ title, subtitle, onClose, children, wide = false }) {
  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === "Escape") onClose();
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#24180f]/55 p-3 backdrop-blur-[3px] sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className={cn(
          "my-auto w-full overflow-hidden rounded-2xl border border-[#e8dfd2] bg-[#fffdf9] shadow-2xl",
          wide ? "max-w-3xl" : "max-w-xl"
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#eee5d9] px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-lg font-bold text-[#49352b]">{title}</h2>
            {subtitle && (
              <p className="mt-1 text-sm text-[#958578]">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ"
            className="rounded-lg p-2 text-stone-500 hover:bg-[#f3eadf]"
          >
            <Icon name="close" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function EmptyState({ title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center px-5 py-16 text-center">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#f3eadf] text-[#98744b]">
        <Icon name="utensils" size={30} />
      </div>
      <h3 className="font-bold text-[#49352b]">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-[#958578]">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

const emptyDish = {
  ten: "",
  danh_muc_id: "",
  mo_ta: "",
  gia: "",
  don_vi_tinh: "Phần",
  hinh_anh: "",
  trang_thai: "dang_ban",
};

const emptyCategory = {
  ten: "",
  mo_ta: "",
  trang_thai: "dang_hoat_dong",
};

export default function MonAn() {
  const [dishes, setDishes] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [notice, setNotice] = useState(null);

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState("newest");

  const [viewMode, setViewMode] = useState("grid");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);

  const [dishModal, setDishModal] = useState(false);
  const [editingDish, setEditingDish] = useState(null);
  const [viewingDish, setViewingDish] = useState(null);
  const [dishForm, setDishForm] = useState(emptyDish);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");

  const [categoryModal, setCategoryModal] = useState(false);
  const [categoryEditing, setCategoryEditing] = useState(null);
  const [categoryForm, setCategoryForm] = useState(emptyCategory);
  const [categorySaving, setCategorySaving] = useState(false);

  const notify = useCallback((message, type = "success") => {
    setNotice({ message, type });
    window.setTimeout(() => setNotice(null), 3500);
  }, []);

  const loadData = useCallback(async (showLoading = true) => {
    if (showLoading) setLoading(true);

    try {
      const [dishResult, categoryResult] = await Promise.all([
        requestJson(DISH_API),
        requestJson(CATEGORY_API),
      ]);

      setDishes(unwrapList(dishResult));
      setCategories(unwrapList(categoryResult));
    } catch (error) {
      notify(error.message || "Không thể tải dữ liệu.", "error");
    } finally {
      if (showLoading) setLoading(false);
    }
  }, [notify]);

  // Xuất Excel danh sách món ăn kèm định mức nguyên liệu
  async function handleExportExcel() {
    if (!dishes.length) {
      notify("Không có món ăn để xuất Excel.", "error");
      return;
    }

    setExporting(true);

    try {
      // Lấy chi tiết và định mức của tất cả món ăn
      const details = await Promise.all(
        dishes.map(async (dish) => {
          const id = getId(dish);

          if (id == null) {
            return {
              dish,
              dinh_muc: [],
            };
          }

        const result = await requestJson(`${DISH_API}/${id}`);

      const detail = result?.data ?? result;

      console.log("Chi tiết món:", detail);
      console.log("Định mức nguyên liệu:", detail?.dinh_muc);

      return {
        dish,
        dinh_muc: Array.isArray(detail?.dinh_muc)
          ? detail.dinh_muc
          : [],
      };
        })
      );

      // Tiêu đề bảng Excel
      const rows = [[
        "STT",
        "Mã món",
        "Tên món ăn",
        "Danh mục",
        "Giá bán (VNĐ)",
        "Đơn vị tính",
        "Nguyên liệu",
        "Định mức / phần",
        "Đơn vị nguyên liệu",
      ]];

      let stt = 1;

      details.forEach(({ dish, dinh_muc }) => {
        const baseInfo = [
          getId(dish) ?? "",
          dish.ten || "",
          getCategoryName(dish),
          Number(dish.gia || 0),
          dish.don_vi_tinh || "Phần",
        ];

        // Món chưa có định mức vẫn được xuất vào Excel
        if (!dinh_muc.length) {
          rows.push([
            stt++,
            ...baseInfo,
            "",
            "",
            "",
          ]);
          return;
        }

        // Mỗi nguyên liệu là một dòng
        dinh_muc.forEach((item) => {
          rows.push([
            stt++,
            ...baseInfo,
            item.nguyen_lieu_ten || "",
            Number(item.so_luong || 0),
            item.don_vi || "",
          ]);
        });
      });

      // Sheet danh sách món ăn và định mức
      const worksheet = XLSX.utils.aoa_to_sheet(rows);

      worksheet["!cols"] = [
        { wch: 8 },
        { wch: 12 },
        { wch: 28 },
        { wch: 20 },
        { wch: 18 },
        { wch: 15 },
        { wch: 20 },
        { wch: 25 },
        { wch: 20 },
        { wch: 18 },
      ];

      worksheet["!autofilter"] = {
        ref: worksheet["!ref"],
      };

      const workbook = XLSX.utils.book_new();

      XLSX.utils.book_append_sheet(
        workbook,
        worksheet,
        "Mon an va dinh muc"
      );

      // Sheet thống kê
      const summary = [
        ["THỐNG KÊ THỰC ĐƠN"],
        ["Tổng số món ăn", dishes.length],
        [
          "Món có định mức",
          details.filter((item) => item.dinh_muc.length > 0).length,
        ],
        [
          "Món chưa có định mức",
          details.filter((item) => item.dinh_muc.length === 0).length,
        ],
        ["Ngày xuất", new Date().toLocaleString("vi-VN")],
      ];

      const summarySheet = XLSX.utils.aoa_to_sheet(summary);

      summarySheet["!cols"] = [
        { wch: 25 },
        { wch: 25 },
      ];

      XLSX.utils.book_append_sheet(
        workbook,
        summarySheet,
        "Thong ke"
      );

      // Tạo và tải file Excel
      const date = new Date().toISOString().slice(0, 10);

      XLSX.writeFile(
        workbook,
        `Com_Viet_Mon_An_Dinh_Muc_${date}.xlsx`
      );

      notify("Xuất Excel danh sách món ăn và định mức thành công.");
    } catch (error) {
      console.error("Lỗi xuất Excel:", error);
      notify(
        error.message || "Không thể xuất Excel.",
        "error"
      );
    } finally {
      setExporting(false);
    }
  }

  useEffect(() => {
    loadData();
  }, [loadData]);

  const activeCategories = useMemo(
    () => categories.filter((category) => !isCategoryInactive(category)),
    [categories]
  );

  const getCategoryName = useCallback(
    (dish) => {
      const id = getCategoryId(dish);
      const category = categories.find(
        (item) => String(getId(item)) === String(id)
      );
      return category?.ten || dish?.ten_danh_muc || "Chưa phân loại";
    },
    [categories]
  );

  const filteredDishes = useMemo(() => {
    const keyword = search.trim().toLocaleLowerCase("vi");

    const result = dishes.filter((dish) => {
      const name = String(dish.ten || "").toLocaleLowerCase("vi");
      const description = String(dish.mo_ta || "").toLocaleLowerCase("vi");
      const categoryName = getCategoryName(dish).toLocaleLowerCase("vi");
      const matchesSearch =
        !keyword ||
        name.includes(keyword) ||
        description.includes(keyword) ||
        categoryName.includes(keyword);

      const matchesCategory =
        categoryFilter === "all" ||
        String(getCategoryId(dish)) === String(categoryFilter);

      const status = String(dish.trang_thai || "dang_ban").toLowerCase();
      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "dang_ban" &&
          !["het_mon", "out_of_stock", "sold_out", "ngung_kinh_doanh", "inactive", "ngung_ban", "0"].includes(status)) ||
        (statusFilter === "het_mon" &&
          ["het_mon", "out_of_stock", "sold_out"].includes(status)) ||
        (statusFilter === "ngung_kinh_doanh" &&
          ["ngung_kinh_doanh", "inactive", "ngung_ban", "0"].includes(status));

      return matchesSearch && matchesCategory && matchesStatus;
    });

    const createdAt = (item) =>
      new Date(
        item.created_at ??
          item.ngay_tao ??
          item.createdAt ??
          item.thoi_gian_tao ??
          0
      ).getTime() || 0;

    result.sort((a, b) => {
      switch (sortBy) {
        case "name_asc":
          return String(a.ten || "").localeCompare(String(b.ten || ""), "vi");
        case "name_desc":
          return String(b.ten || "").localeCompare(String(a.ten || ""), "vi");
        case "price_asc":
          return Number(a.gia || 0) - Number(b.gia || 0);
        case "price_desc":
          return Number(b.gia || 0) - Number(a.gia || 0);
        case "oldest":
          return createdAt(a) - createdAt(b);
        case "newest":
          return createdAt(b) - createdAt(a);
        default:
          return 0;
      }
    });

    return result;
  }, [dishes, search, categoryFilter, statusFilter, sortBy, getCategoryName]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, categoryFilter, statusFilter, sortBy, pageSize, viewMode]);

  const totalPages = Math.max(1, Math.ceil(filteredDishes.length / pageSize));

  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [currentPage, totalPages]);

  const paginatedDishes = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredDishes.slice(start, start + pageSize);
  }, [filteredDishes, currentPage, pageSize]);

  const stats = useMemo(() => ({
    total: dishes.length,
    selling: dishes.filter((dish) => {
      const status = String(dish.trang_thai || "dang_ban").toLowerCase();
      return !["het_mon", "out_of_stock", "sold_out", "ngung_kinh_doanh", "inactive", "ngung_ban", "0"].includes(status);
    }).length,
    soldOut: dishes.filter((dish) =>
      ["het_mon", "out_of_stock", "sold_out"].includes(
        String(dish.trang_thai || "").toLowerCase()
      )
    ).length,
    categories: categories.filter((item) => !isCategoryInactive(item)).length,
  }), [dishes, categories]);

  function openAddDish() {
    setEditingDish(null);
    setDishForm({
      ...emptyDish,
      danh_muc_id: activeCategories[0] ? String(getId(activeCategories[0])) : "",
    });
    setImageFile(null);
    setImagePreview("");
    setDishModal(true);
  }

  function openEditDish(dish) {
    setViewingDish(null);
    setEditingDish(dish);
    setDishForm({
      ten: dish.ten || "",
      danh_muc_id: String(getCategoryId(dish) || ""),
      mo_ta: dish.mo_ta || "",
      gia: dish.gia ?? "",
      don_vi_tinh: dish.don_vi_tinh || "Phần",
      hinh_anh: dish.hinh_anh || "",
      trang_thai: dish.trang_thai || "dang_ban",
    });
    setImageFile(null);
    setImagePreview(dish.hinh_anh ? getImageSrc(dish.hinh_anh) : "");
    setDishModal(true);
  }

  async function uploadImage() {
    if (!imageFile) return dishForm.hinh_anh || null;

    const formData = new FormData();
    formData.append("image", imageFile);

    const result = await requestJson(UPLOAD_API, {
      method: "POST",
      body: formData,
    });

    const data = result?.data ?? result;
    const uploaded = data?.hinh_anh ?? data?.url ?? data?.filename;

    if (!uploaded) {
      throw new Error("Tải ảnh thành công nhưng máy chủ không trả về đường dẫn ảnh.");
    }

    return uploaded;
  }

  async function handleSaveDish(event) {
    event.preventDefault();

    if (!dishForm.ten.trim()) {
      notify("Vui lòng nhập tên món ăn.", "error");
      return;
    }

    if (!dishForm.danh_muc_id) {
      notify("Vui lòng chọn danh mục.", "error");
      return;
    }

    if (dishForm.gia === "" || !Number.isFinite(Number(dishForm.gia)) || Number(dishForm.gia) < 0) {
      notify("Vui lòng nhập giá món ăn hợp lệ.", "error");
      return;
    }

    setSaving(true);

    try {
      const imagePath = await uploadImage();
      const payload = {
        ten: dishForm.ten.trim(),
        danh_muc_id: Number(dishForm.danh_muc_id),
        mo_ta: dishForm.mo_ta.trim(),
        gia: Number(dishForm.gia),
        don_vi_tinh: dishForm.don_vi_tinh.trim() || "Phần",
        hinh_anh: imagePath || null,
        trang_thai: dishForm.trang_thai,
      };

      const id = getId(editingDish);
      await requestJson(
        editingDish ? `${DISH_API}/${id}` : DISH_API,
        {
          method: editingDish ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      setDishModal(false);
      notify(editingDish ? "Đã cập nhật món ăn." : "Đã thêm món ăn.");
      await loadData(false);
    } catch (error) {
      notify(error.message || "Không thể lưu món ăn.", "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteDish(dish) {
    if (!window.confirm(`Bạn có chắc muốn xóa món "${dish.ten}" không?`)) return;

    try {
      await requestJson(`${DISH_API}/${getId(dish)}`, { method: "DELETE" });
      notify("Đã xóa món ăn.");
      await loadData(false);
    } catch (error) {
      notify(error.message || "Không thể xóa món ăn.", "error");
    }
  }

  function openAddCategory() {
    setCategoryEditing(null);
    setCategoryForm(emptyCategory);
  }

  function openEditCategory(category) {
    setCategoryEditing(category);
    setCategoryForm({
      ten: category.ten || "",
      mo_ta: category.mo_ta || "",
      trang_thai: category.trang_thai || "dang_hoat_dong",
    });
  }

  async function handleSaveCategory(event) {
    event.preventDefault();

    if (!categoryForm.ten.trim()) {
      notify("Vui lòng nhập tên danh mục.", "error");
      return;
    }

    setCategorySaving(true);

    try {
      const payload = {
        ten: categoryForm.ten.trim(),
        mo_ta: categoryForm.mo_ta.trim(),
        trang_thai: categoryForm.trang_thai,
      };

      await requestJson(
        categoryEditing
          ? `${CATEGORY_API}/${getId(categoryEditing)}`
          : CATEGORY_API,
        {
          method: categoryEditing ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      setCategoryForm(emptyCategory);
      setCategoryEditing(null);
      notify(categoryEditing ? "Đã cập nhật danh mục." : "Đã thêm danh mục.");
      await loadData(false);
    } catch (error) {
      notify(error.message || "Không thể lưu danh mục.", "error");
    } finally {
      setCategorySaving(false);
    }
  }

  async function handleDeleteCategory(category) {
    const id = getId(category);
    if (id == null) {
      notify("Không tìm thấy ID danh mục.", "error");
      return;
    }

    if (!window.confirm(`Xóa danh mục "${category.ten}"?`)) return;

    try {
      await requestJson(`${CATEGORY_API}/${id}`, { method: "DELETE" });
      if (String(categoryFilter) === String(id)) setCategoryFilter("all");
      if (String(getId(categoryEditing)) === String(id)) {
        setCategoryEditing(null);
        setCategoryForm(emptyCategory);
      }
      notify("Đã xóa danh mục.");
      await loadData(false);
    } catch (error) {
      notify(
        error.message ||
          "Không thể xóa danh mục. Có thể danh mục vẫn đang được sử dụng.",
        "error"
      );
    }
  }

  const closeDishModal = useCallback(() => setDishModal(false), []);
  const closeCategoryModal = useCallback(() => setCategoryModal(false), []);
  const closeDetails = useCallback(() => setViewingDish(null), []);

  return (
    <div className="min-h-screen bg-[#f7f3ed] p-4 text-[#49352b] sm:p-6 lg:p-8">
      <div className="mx-auto max-w-[1600px] space-y-6">
        {/* Page heading */}
        <header className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-[#a18460]">
              <span className="h-px w-7 bg-[#bd9657]" />
              Cơm Việt · Quản trị
            </div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Quản lý món ăn
            </h1>
            <p className="mt-1.5 text-sm text-[#958578]">
              Quản lý thực đơn, giá bán, danh mục và trạng thái kinh doanh.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              onClick={handleExportExcel}
              disabled={exporting || loading}
            >
              <Icon name="layers" size={17} />
              {exporting ? "Đang xuất..." : "Xuất Excel"}
            </Button>

            <Button variant="secondary" onClick={() => setCategoryModal(true)}>
              <Icon name="layers" size={17} />
              Quản lý danh mục
            </Button>

            <Button variant="primary" onClick={openAddDish}>
              <Icon name="plus" size={18} />
              Thêm món ăn
            </Button>
          </div>
        </header>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          {[
            { label: "Tổng món ăn", value: stats.total, icon: "utensils", tone: "bg-[#f1e6d7] text-[#795637]" },
            { label: "Đang kinh doanh", value: stats.selling, icon: "category", tone: "bg-emerald-50 text-emerald-700" },
            { label: "Món hết hàng", value: stats.soldOut, icon: "filter", tone: "bg-amber-50 text-amber-700" },
            { label: "Danh mục hoạt động", value: stats.categories, icon: "layers", tone: "bg-[#f5eddf] text-[#9a7746]" },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-2xl border border-[#e8dfd2] bg-[#fffdf9] p-4 shadow-[0_3px_12px_rgba(78,54,33,0.025)] sm:p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#958578] sm:text-sm">
                  {item.label}
                </span>
                <span className={cn("flex h-9 w-9 items-center justify-center rounded-xl", item.tone)}>
                  <Icon name={item.icon} />
                </span>
              </div>
              <p className="mt-3 text-2xl font-bold tabular-nums text-[#49352b] sm:text-3xl">
                {item.value}
              </p>
            </div>
          ))}
        </div>

        {/* Filters and view switch */}
        <section className="rounded-2xl border border-[#e8dfd2] bg-[#fffdf9] p-4 shadow-[0_3px_12px_rgba(78,54,33,0.025)] sm:p-5">
          <div className="flex flex-col gap-4">
            <div className="flex flex-col justify-between gap-3 xl:flex-row xl:items-center">
              <div>
                <h2 className="font-bold">Danh sách thực đơn</h2>
                <p className="mt-1 text-xs text-[#958578]">
                  Tìm kiếm, lọc và sắp xếp món ăn theo nhu cầu.
                </p>
              </div>

              <div className="flex items-center gap-1 rounded-xl border border-[#e8dfd2] bg-[#f8f3ec] p-1">
                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  aria-pressed={viewMode === "grid"}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition",
                    viewMode === "grid"
                      ? "bg-white text-[#654735] shadow-sm"
                      : "text-[#958578] hover:text-[#654735]"
                  )}
                >
                  <Icon name="grid" size={17} />
                  Dạng thẻ
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("list")}
                  aria-pressed={viewMode === "list"}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition",
                    viewMode === "list"
                      ? "bg-white text-[#654735] shadow-sm"
                      : "text-[#958578] hover:text-[#654735]"
                  )}
                >
                  <Icon name="list" size={17} />
                  Dạng danh sách
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(220px,1.5fr)_minmax(150px,1fr)_minmax(150px,1fr)_minmax(170px,1fr)_auto]">
              <div className="relative">
                <Icon
                  name="search"
                  size={18}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#a39485]"
                />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Tìm tên món, mô tả..."
                  className={cn(inputClass, "pl-10")}
                />
              </div>

              <select
                value={categoryFilter}
                onChange={(event) => setCategoryFilter(event.target.value)}
                className={inputClass}
                aria-label="Lọc theo danh mục"
              >
                <option value="all">Tất cả danh mục</option>
                {categories.map((category) => (
                  <option key={getId(category)} value={String(getId(category))}>
                    {category.ten}
                  </option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                className={inputClass}
                aria-label="Lọc theo trạng thái"
              >
                <option value="all">Tất cả trạng thái</option>
                <option value="dang_ban">Đang bán</option>
                <option value="het_mon">Hết món</option>
                <option value="ngung_kinh_doanh">Ngừng kinh doanh</option>
              </select>

              <select
                value={sortBy}
                onChange={(event) => setSortBy(event.target.value)}
                className={inputClass}
                aria-label="Sắp xếp món ăn"
              >
                <option value="newest">Mới nhất</option>
                <option value="oldest">Cũ nhất</option>
                <option value="name_asc">Tên A → Z</option>
                <option value="name_desc">Tên Z → A</option>
                <option value="price_asc">Giá thấp → cao</option>
                <option value="price_desc">Giá cao → thấp</option>
              </select>

              <Button
                variant="secondary"
                onClick={() => {
                  setSearch("");
                  setCategoryFilter("all");
                  setStatusFilter("all");
                  setSortBy("newest");
                  setCurrentPage(1);
                }}
              >
                <Icon name="refresh" size={16} />
                Đặt lại
              </Button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#f0e8dd] pt-3 text-sm">
              <p className="text-[#958578]">
                Tìm thấy{" "}
                <strong className="text-[#654735]">{filteredDishes.length}</strong>{" "}
                món ăn
              </p>
              <label className="flex items-center gap-2 text-xs text-[#958578]">
                Số món mỗi trang
                <select
                  value={pageSize}
                  onChange={(event) => setPageSize(Number(event.target.value))}
                  className="rounded-lg border border-[#e8dfd2] bg-white px-2 py-1.5 text-sm text-[#654735] outline-none focus:border-[#bd9657]"
                >
                  <option value={8}>8</option>
                  <option value={12}>12</option>
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                </select>
              </label>
            </div>
          </div>
        </section>

        {/* Main content */}
        <section className="overflow-hidden rounded-2xl border border-[#e8dfd2] bg-[#fffdf9] shadow-[0_3px_12px_rgba(78,54,33,0.025)]">
          {loading ? (
            <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 xl:grid-cols-4">
              {Array.from({ length: 8 }).map((_, index) => (
                <div
                  key={index}
                  className="animate-pulse overflow-hidden rounded-2xl border border-[#eee5d9]"
                >
                  <div className="h-40 bg-[#f0e8dd]" />
                  <div className="space-y-3 p-4">
                    <div className="h-4 w-3/4 rounded bg-[#f0e8dd]" />
                    <div className="h-4 w-1/2 rounded bg-[#f0e8dd]" />
                    <div className="h-8 rounded bg-[#f0e8dd]" />
                  </div>
                </div>
              ))}
            </div>
          ) : paginatedDishes.length === 0 ? (
            <EmptyState
              title={search || categoryFilter !== "all" || statusFilter !== "all"
                ? "Không tìm thấy món ăn"
                : "Chưa có món ăn nào"}
              description={
                search || categoryFilter !== "all" || statusFilter !== "all"
                  ? "Thử thay đổi từ khóa hoặc bộ lọc để xem thêm kết quả."
                  : "Thêm món ăn đầu tiên để bắt đầu xây dựng thực đơn."
              }
              action={
                search || categoryFilter !== "all" || statusFilter !== "all" ? (
                  <Button
                    onClick={() => {
                      setSearch("");
                      setCategoryFilter("all");
                      setStatusFilter("all");
                    }}
                  >
                    Xóa bộ lọc
                  </Button>
                ) : (
                  <Button variant="primary" onClick={openAddDish}>
                    <Icon name="plus" size={17} />
                    Thêm món ăn
                  </Button>
                )
              }
            />
          ) : viewMode === "grid" ? (
            <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-3 2xl:grid-cols-4">
              {paginatedDishes.map((dish) => (
                <article
                  key={getId(dish)}
                  className="group overflow-hidden rounded-2xl border border-[#e9dfd2] bg-white transition duration-200 hover:-translate-y-0.5 hover:border-[#d6c1a4] hover:shadow-[0_12px_28px_rgba(78,54,33,0.08)]"
                >
                  <div className="relative h-48 overflow-hidden bg-[#f1e8dc]">
                    <DishImage
                      src={dish.hinh_anh}
                      alt={dish.ten}
                      className="h-full w-full transition duration-300 group-hover:scale-[1.03]"
                    />
                    <div className="absolute left-3 top-3">
                      <StatusBadge status={dish.trang_thai} />
                    </div>
                    <button
                      type="button"
                      onClick={() => setViewingDish(dish)}
                      title="Xem chi tiết"
                      aria-label={`Xem chi tiết ${dish.ten}`}
                      className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-xl bg-white/95 text-[#654735] shadow-sm transition hover:bg-white"
                    >
                      <Icon name="eye" />
                    </button>
                  </div>

                  <div className="space-y-3 p-4">
                    <div>
                      <p className="mb-1 text-xs font-medium text-[#a18460]">
                        {getCategoryName(dish)}
                      </p>
                      <h3 className="line-clamp-1 text-base font-bold text-[#49352b]" title={dish.ten}>
                        {dish.ten}
                      </h3>
                      <p className="mt-1 line-clamp-2 min-h-10 text-xs leading-5 text-[#958578]">
                        {dish.mo_ta || "Chưa có mô tả cho món ăn này."}
                      </p>
                    </div>

                    <div className="flex items-end justify-between gap-2 border-t border-[#f0e8dd] pt-3">
                      <div>
                        <p className="text-[11px] text-[#958578]">Giá bán</p>
                        <p className="mt-0.5 text-lg font-bold text-[#8c6136]">
                          {money(dish.gia)}
                        </p>
                        <p className="text-[11px] text-[#a39485]">
                          / {dish.don_vi_tinh || "Phần"}
                        </p>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditDish(dish)}
                          title="Chỉnh sửa"
                          aria-label={`Chỉnh sửa ${dish.ten}`}
                          className="rounded-lg p-2 text-[#8d704f] transition hover:bg-[#f5ecdf]"
                        >
                          <Icon name="edit" size={17} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteDish(dish)}
                          title="Xóa món"
                          aria-label={`Xóa ${dish.ten}`}
                          className="rounded-lg p-2 text-red-500 transition hover:bg-red-50"
                        >
                          <Icon name="trash" size={17} />
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#e9dfd2] bg-[#f8f3ec] text-xs uppercase tracking-wide text-[#8f7a67]">
                    <th className="px-5 py-4 font-bold">Món ăn</th>
                    <th className="px-4 py-4 font-bold">Danh mục</th>
                    <th className="px-4 py-4 font-bold">Giá bán</th>
                    <th className="px-4 py-4 font-bold">Trạng thái</th>
                    <th className="px-4 py-4 font-bold">Ngày tạo</th>
                    <th className="px-5 py-4 text-right font-bold">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f0e8dd]">
                  {paginatedDishes.map((dish) => (
                    <tr
                      key={getId(dish)}
                      className="transition hover:bg-[#fcf8f2]"
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex min-w-0 items-center gap-3">
                          <DishImage
                            src={dish.hinh_anh}
                            alt={dish.ten}
                            className="h-14 w-14 shrink-0 rounded-xl"
                          />
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => setViewingDish(dish)}
                              className="max-w-[280px] truncate text-left text-sm font-bold text-[#49352b] hover:text-[#a17642]"
                            >
                              {dish.ten}
                            </button>
                            <p className="mt-1 max-w-[280px] truncate text-xs text-[#958578]">
                              {dish.mo_ta || "Chưa có mô tả"}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-sm text-[#786457]">
                        {getCategoryName(dish)}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="whitespace-nowrap text-sm font-bold text-[#8c6136]">
                          {money(dish.gia)}
                        </p>
                        <p className="mt-0.5 text-xs text-[#958578]">
                          / {dish.don_vi_tinh || "Phần"}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={dish.trang_thai} />
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#958578]">
                        {dateText(
                          dish.created_at ??
                            dish.ngay_tao ??
                            dish.createdAt ??
                            dish.thoi_gian_tao
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => setViewingDish(dish)}
                            title="Xem chi tiết"
                            aria-label={`Xem chi tiết ${dish.ten}`}
                            className="rounded-lg p-2 text-[#8d704f] hover:bg-[#f5ecdf]"
                          >
                            <Icon name="eye" size={17} />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditDish(dish)}
                            title="Chỉnh sửa"
                            aria-label={`Chỉnh sửa ${dish.ten}`}
                            className="rounded-lg p-2 text-[#8d704f] hover:bg-[#f5ecdf]"
                          >
                            <Icon name="edit" size={17} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteDish(dish)}
                            title="Xóa"
                            aria-label={`Xóa ${dish.ten}`}
                            className="rounded-lg p-2 text-red-500 hover:bg-red-50"
                          >
                            <Icon name="trash" size={17} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {!loading && filteredDishes.length > 0 && (
            <div className="flex flex-col gap-3 border-t border-[#eee5d9] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <p className="text-xs text-[#958578]">
                Hiển thị{" "}
                <strong className="text-[#654735]">
                  {(currentPage - 1) * pageSize + 1}
                </strong>
                {" – "}
                <strong className="text-[#654735]">
                  {Math.min(currentPage * pageSize, filteredDishes.length)}
                </strong>
                {" trong "}
                <strong className="text-[#654735]">{filteredDishes.length}</strong>
                {" món ăn"}
              </p>

              <div className="flex items-center justify-between gap-1 sm:justify-end">
                <Button
                  variant="secondary"
                  disabled={currentPage <= 1}
                  onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                  className="px-2.5"
                >
                  <Icon name="chevronLeft" size={16} />
                  <span className="hidden sm:inline">Trước</span>
                </Button>

                {Array.from({ length: totalPages }, (_, index) => index + 1)
                  .filter((page) =>
                    page === 1 ||
                    page === totalPages ||
                    Math.abs(page - currentPage) <= 1
                  )
                  .reduce((items, page, index, array) => {
                    if (index > 0 && page - array[index - 1] > 1) {
                      items.push("ellipsis-" + page);
                    }
                    items.push(page);
                    return items;
                  }, [])
                  .map((page) =>
                    typeof page === "string" ? (
                      <span key={page} className="px-1 text-[#a39485]">…</span>
                    ) : (
                      <button
                        type="button"
                        key={page}
                        onClick={() => setCurrentPage(page)}
                        aria-current={currentPage === page ? "page" : undefined}
                        className={cn(
                          "h-9 min-w-9 rounded-xl px-2 text-sm font-semibold transition",
                          currentPage === page
                            ? "bg-[#654735] text-white"
                            : "text-[#786457] hover:bg-[#f3eadf]"
                        )}
                      >
                        {page}
                      </button>
                    )
                  )}

                <Button
                  variant="secondary"
                  disabled={currentPage >= totalPages}
                  onClick={() =>
                    setCurrentPage((page) => Math.min(totalPages, page + 1))
                  }
                  className="px-2.5"
                >
                  <span className="hidden sm:inline">Sau</span>
                  <Icon name="chevronRight" size={16} />
                </Button>
              </div>
            </div>
          )}
        </section>

        <p className="pb-2 text-center text-xs text-[#a39485]">
          Cơm Việt · Hệ thống quản lý thực đơn
        </p>
      </div>

      {/* Notification */}
      {notice && (
        <div
          role="status"
          className={cn(
            "fixed bottom-5 right-5 z-[80] flex max-w-[calc(100vw-40px)] items-start gap-3 rounded-xl border px-4 py-3 shadow-xl",
            notice.type === "error"
              ? "border-red-200 bg-white text-red-700"
              : "border-emerald-200 bg-white text-emerald-700"
          )}
        >
          <span className="mt-0.5 text-sm font-bold">
            {notice.type === "error" ? "!" : "✓"}
          </span>
          <span className="text-sm font-medium">{notice.message}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="ml-2 text-stone-400 hover:text-stone-700"
            aria-label="Đóng thông báo"
          >
            <Icon name="close" size={16} />
          </button>
        </div>
      )}

      {/* Add / Edit dish */}
      {dishModal && (
        <Modal
          title={editingDish ? "Chỉnh sửa món ăn" : "Thêm món ăn mới"}
          subtitle="Nhập thông tin món ăn trong thực đơn."
          onClose={closeDishModal}
          wide
        >
          <form onSubmit={handleSaveDish}>
            <div className="grid gap-5 p-5 sm:grid-cols-2 sm:p-6">
              <div className="space-y-4">
                <Field label="Tên món ăn" required>
                  <input
                    className={inputClass}
                    value={dishForm.ten}
                    onChange={(event) =>
                      setDishForm((form) => ({ ...form, ten: event.target.value }))
                    }
                    placeholder="Ví dụ: Cơm niêu sườn rim"
                    maxLength={150}
                    required
                  />
                </Field>

                <Field label="Danh mục" required>
                  <select
                    className={inputClass}
                    value={dishForm.danh_muc_id}
                    onChange={(event) =>
                      setDishForm((form) => ({
                        ...form,
                        danh_muc_id: event.target.value,
                      }))
                    }
                    required
                  >
                    <option value="">Chọn danh mục</option>
                    {activeCategories.map((category) => (
                      <option key={getId(category)} value={String(getId(category))}>
                        {category.ten}
                      </option>
                    ))}
                  </select>
                  {activeCategories.length === 0 && (
                    <span className="block text-xs text-amber-700">
                      Chưa có danh mục hoạt động. Hãy tạo danh mục trước.
                    </span>
                  )}
                </Field>

                <div className="grid grid-cols-2 gap-3">
                  <Field label="Giá bán (VNĐ)" required>
                    <input
                      type="number"
                      min="0"
                      step="1000"
                      className={inputClass}
                      value={dishForm.gia}
                      onChange={(event) =>
                        setDishForm((form) => ({ ...form, gia: event.target.value }))
                      }
                      placeholder="85000"
                      required
                    />
                  </Field>

                  <Field label="Đơn vị tính">
                    <input
                      className={inputClass}
                      value={dishForm.don_vi_tinh}
                      onChange={(event) =>
                        setDishForm((form) => ({
                          ...form,
                          don_vi_tinh: event.target.value,
                        }))
                      }
                      placeholder="Phần"
                      maxLength={40}
                    />
                  </Field>
                </div>

                <Field label="Trạng thái">
                  <select
                    className={inputClass}
                    value={dishForm.trang_thai}
                    onChange={(event) =>
                      setDishForm((form) => ({
                        ...form,
                        trang_thai: event.target.value,
                      }))
                    }
                  >
                    <option value="dang_ban">Đang bán</option>
                    <option value="het_mon">Hết món</option>
                    <option value="ngung_kinh_doanh">Ngừng kinh doanh</option>
                  </select>
                </Field>

                <Field label="Mô tả món ăn">
                  <textarea
                    className={cn(inputClass, "min-h-28 resize-y")}
                    value={dishForm.mo_ta}
                    onChange={(event) =>
                      setDishForm((form) => ({ ...form, mo_ta: event.target.value }))
                    }
                    placeholder="Mô tả nguyên liệu hoặc đặc điểm món ăn..."
                    maxLength={1000}
                  />
                </Field>
              </div>

              <div className="space-y-4">
                <Field label="Hình ảnh món ăn" hint="Chọn ảnh từ máy hoặc nhập URL ảnh.">
                  <div className="overflow-hidden rounded-2xl border border-dashed border-[#d8c7b2] bg-[#faf6ef]">
                    <div className="flex min-h-52 items-center justify-center p-3">
                      {imagePreview ? (
                        <img
                          src={imagePreview}
                          alt="Xem trước món ăn"
                          className="max-h-64 w-full rounded-xl object-contain"
                          onError={() => {
                            if (imagePreview.startsWith("blob:")) {
                              setImagePreview("");
                            }
                          }}
                        />
                      ) : (
                        <div className="py-8 text-center text-[#a58a6b]">
                          <Icon name="image" size={38} />
                          <p className="mt-2 text-sm">Chưa có hình ảnh</p>
                        </div>
                      )}
                    </div>

                    <div className="space-y-3 border-t border-[#e8dfd2] bg-white p-3">
                      <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#e5d9ca] px-3 py-2.5 text-sm font-semibold text-[#654735] hover:bg-[#faf5ed]">
                        <Icon name="image" size={17} />
                        Chọn ảnh từ máy
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(event) => {
                            const file = event.target.files?.[0];
                            if (!file) return;

                            if (!file.type.startsWith("image/")) {
                              notify("Vui lòng chọn một tệp hình ảnh.", "error");
                              return;
                            }

                            if (file.size > 5 * 1024 * 1024) {
                              notify("Ảnh không được vượt quá 5 MB.", "error");
                              return;
                            }

                            setImageFile(file);
                            setImagePreview(URL.createObjectURL(file));
                          }}
                        />
                      </label>

                      <div className="text-center text-xs text-[#a39485]">hoặc</div>

                      <input
                        className={inputClass}
                        value={dishForm.hinh_anh}
                        onChange={(event) => {
                          const value = event.target.value;
                          setImageFile(null);
                          setDishForm((form) => ({ ...form, hinh_anh: value }));
                          setImagePreview(value ? getImageSrc(value) : "");
                        }}
                        placeholder="https://... hoặc đường dẫn ảnh"
                      />

                      {imageFile && (
                        <p className="break-all text-xs text-emerald-700">
                          Đã chọn: {imageFile.name}
                        </p>
                      )}
                    </div>
                  </div>
                </Field>
              </div>
            </div>

            <div className="flex flex-col-reverse gap-2 border-t border-[#eee5d9] bg-[#fcf8f2] px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
              <Button variant="secondary" onClick={closeDishModal}>
                Hủy
              </Button>
              <Button
                type="submit"
                variant="primary"
                disabled={saving || activeCategories.length === 0}
              >
                {saving ? "Đang lưu..." : editingDish ? "Lưu thay đổi" : "Thêm món ăn"}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Dish details */}
      {viewingDish && (
        <Modal
          title="Chi tiết món ăn"
          subtitle="Thông tin chi tiết trong thực đơn."
          onClose={closeDetails}
          wide
        >
          <div className="grid gap-5 p-5 sm:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] sm:p-6">
            <div className="overflow-hidden rounded-2xl bg-[#f1e8dc]">
              <DishImage
                src={viewingDish.hinh_anh}
                alt={viewingDish.ten}
                className="min-h-56 w-full object-cover sm:min-h-72"
              />
            </div>

            <div className="space-y-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#a18460]">
                  {getCategoryName(viewingDish)}
                </p>
                <h3 className="mt-1 text-2xl font-bold text-[#49352b]">
                  {viewingDish.ten}
                </h3>
                <p className="mt-2 text-sm leading-6 text-[#786457]">
                  {viewingDish.mo_ta || "Chưa có mô tả cho món ăn này."}
                </p>
              </div>

              <div className="rounded-xl border border-[#e8dfd2] bg-[#faf6ef] p-4">
                <p className="text-xs text-[#958578]">Giá bán</p>
                <p className="mt-1 text-2xl font-bold text-[#8c6136]">
                  {money(viewingDish.gia)}
                </p>
                <p className="mt-1 text-xs text-[#958578]">
                  Đơn vị tính: {viewingDish.don_vi_tinh || "Phần"}
                </p>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm text-[#958578]">Trạng thái</span>
                  <StatusBadge status={viewingDish.trang_thai} />
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm text-[#958578]">Mã món ăn</span>
                  <span className="text-sm font-semibold text-[#654735]">
                    {getId(viewingDish) ?? "—"}
                  </span>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <span className="text-sm text-[#958578]">Ngày tạo</span>
                  <span className="text-right text-sm text-[#654735]">
                    {dateText(
                      viewingDish.created_at ??
                        viewingDish.ngay_tao ??
                        viewingDish.createdAt ??
                        viewingDish.thoi_gian_tao
                    )}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Nguyên liệu & định mức */}
          <div className="border-t border-[#eee5d9] px-5 pb-5 pt-4 sm:px-6">
            <h3 className="mb-2 font-bold text-[#49352b]">Nguyên liệu &amp; định mức</h3>
            <DinhMucMon key={getId(viewingDish)} monId={getId(viewingDish)} />
          </div>

          <div className="flex flex-col-reverse gap-2 border-t border-[#eee5d9] bg-[#fcf8f2] px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
            <Button variant="secondary" onClick={closeDetails}>
              Đóng
            </Button>
            <Button variant="primary" onClick={() => openEditDish(viewingDish)}>
              <Icon name="edit" size={16} />
              Chỉnh sửa món ăn
            </Button>
          </div>
        </Modal>
      )}

      {/* Category management */}
      {categoryModal && (
        <Modal
          title="Quản lý danh mục"
          subtitle="Thêm, chỉnh sửa hoặc ngừng sử dụng danh mục thực đơn."
          onClose={closeCategoryModal}
          wide
        >
          <div className="grid gap-5 p-5 sm:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] sm:p-6">
            <form
              onSubmit={handleSaveCategory}
              className="h-fit space-y-4 rounded-2xl border border-[#e8dfd2] bg-[#faf6ef] p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-bold">
                  {categoryEditing ? "Sửa danh mục" : "Thêm danh mục"}
                </h3>
                {categoryEditing && (
                  <button
                    type="button"
                    onClick={openAddCategory}
                    className="text-xs font-semibold text-[#a17642] hover:underline"
                  >
                    Hủy sửa
                  </button>
                )}
              </div>

              <Field label="Tên danh mục" required>
                <input
                  className={inputClass}
                  value={categoryForm.ten}
                  onChange={(event) =>
                    setCategoryForm((form) => ({ ...form, ten: event.target.value }))
                  }
                  placeholder="Ví dụ: Món mặn"
                  maxLength={100}
                  required
                />
              </Field>

              <Field label="Mô tả">
                <textarea
                  className={cn(inputClass, "min-h-24 resize-y")}
                  value={categoryForm.mo_ta}
                  onChange={(event) =>
                    setCategoryForm((form) => ({ ...form, mo_ta: event.target.value }))
                  }
                  placeholder="Mô tả danh mục..."
                  maxLength={500}
                />
              </Field>

              <Field label="Trạng thái">
                <select
                  className={inputClass}
                  value={categoryForm.trang_thai}
                  onChange={(event) =>
                    setCategoryForm((form) => ({
                      ...form,
                      trang_thai: event.target.value,
                    }))
                  }
                >
                  <option value="dang_hoat_dong">Đang hoạt động</option>
                  <option value="ngung_hoat_dong">Ngừng hoạt động</option>
                </select>
              </Field>

              <Button
                type="submit"
                variant="primary"
                disabled={categorySaving}
                className="w-full"
              >
                <Icon name={categoryEditing ? "edit" : "plus"} size={17} />
                {categorySaving
                  ? "Đang lưu..."
                  : categoryEditing
                    ? "Lưu danh mục"
                    : "Thêm danh mục"}
              </Button>
            </form>

            <div className="min-w-0">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h3 className="font-bold">Danh mục hiện có</h3>
                <span className="rounded-full bg-[#f2e8d9] px-2.5 py-1 text-xs font-bold text-[#795637]">
                  {categories.length} danh mục
                </span>
              </div>

              {categories.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#d8c7b2] p-8 text-center text-sm text-[#958578]">
                  Chưa có danh mục nào.
                </div>
              ) : (
                <div className="max-h-[480px] space-y-2 overflow-y-auto pr-1">
                  {categories.map((category) => (
                    <div
                      key={getId(category)}
                      className="flex items-start justify-between gap-3 rounded-xl border border-[#e9dfd2] bg-white p-3"
                    >
                      <div className="flex min-w-0 items-start gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f3eadf] text-[#98744b]">
                          <Icon name="layers" size={18} />
                        </span>
                        <div className="min-w-0">
                          <p className="break-words text-sm font-bold text-[#49352b]">
                            {category.ten}
                          </p>
                          <p className="mt-1 line-clamp-2 text-xs text-[#958578]">
                            {category.mo_ta || "Chưa có mô tả"}
                          </p>
                          <span
                            className={cn(
                              "mt-2 inline-flex rounded-full px-2 py-1 text-[11px] font-semibold",
                              isCategoryInactive(category)
                                ? "bg-stone-100 text-stone-600"
                                : "bg-emerald-50 text-emerald-700"
                            )}
                          >
                            {isCategoryInactive(category)
                              ? "Ngừng hoạt động"
                              : "Đang hoạt động"}
                          </span>
                        </div>
                      </div>

                      <div className="flex shrink-0 gap-1">
                        <button
                          type="button"
                          title="Sửa danh mục"
                          aria-label={`Sửa danh mục ${category.ten}`}
                          onClick={() => openEditCategory(category)}
                          className="rounded-lg p-2 text-[#8d704f] hover:bg-[#f5ecdf]"
                        >
                          <Icon name="edit" size={16} />
                        </button>
                        <button
                          type="button"
                          title="Xóa danh mục"
                          aria-label={`Xóa danh mục ${category.ten}`}
                          onClick={() => handleDeleteCategory(category)}
                          className="rounded-lg p-2 text-red-500 hover:bg-red-50"
                        >
                          <Icon name="trash" size={16} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex justify-end border-t border-[#eee5d9] bg-[#fcf8f2] px-5 py-4 sm:px-6">
            <Button variant="secondary" onClick={closeCategoryModal}>
              Đóng
            </Button>
          </div>
        </Modal>
      )}
    </div>
  );
}