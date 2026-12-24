// ======================================================
// 1. IMPORT THƯ VIỆN VÀ API
// ======================================================

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  FiPlus,
  FiSearch,
  FiEdit2,
  FiTrash2,
  FiEye,
  FiX,
  FiUpload,
  FiImage,
  FiPackage,
  FiRefreshCw,
  FiChevronLeft,
  FiChevronRight,
  FiCheck,
  FiAlertCircle,
  FiTag,
  FiGrid,
  FiList,
} from "react-icons/fi";

import api from "../../../services/api";

// ======================================================
// 2. HẰNG SỐ VÀ DỮ LIỆU MẶC ĐỊNH
// ======================================================

// Số combo hiển thị trên mỗi trang
const PAGE_SIZE = 8;

// Dữ liệu mặc định của biểu mẫu combo
const EMPTY_FORM = {
  ma_combo: "",
  ten: "",
  mo_ta: "",
  gia: "",
  hinh_anh: "",
  trang_thai: "dang_ban",
  mon_an: [],
};

// Địa chỉ máy chủ API
const API_ORIGIN = "http://localhost:5000";

// ======================================================
// 3. HÀM HỖ TRỢ ĐỊNH DẠNG VÀ XỬ LÝ DỮ LIỆU
// ======================================================

// Định dạng số tiền theo tiền tệ Việt Nam
const money = (value) =>
  Number(value || 0).toLocaleString("vi-VN", {
    maximumFractionDigits: 0,
  }) + " ₫";

// Chuẩn hóa đường dẫn hình ảnh
const imageUrl = (value) => {
  if (!value) return "";

  if (/^https?:\/\//i.test(value) || value.startsWith("data:")) {
    return value;
  }

  const normalizedPath = value.replace(/\\/g, "/");

  return `${API_ORIGIN}${
    normalizedPath.startsWith("/")
      ? normalizedPath
      : `/${normalizedPath}`
  }`;
};

// Lấy nội dung thông báo lỗi từ API
const getErrorMessage = (error) =>
  error?.response?.data?.message ||
  error?.response?.data?.error ||
  error?.message ||
  "Đã xảy ra lỗi. Vui lòng thử lại.";

// ======================================================
// 4. COMPONENT CHÍNH: QUẢN LÝ COMBO
// ======================================================

export default function Combo() {
  // ----------------------------------------------------
  // 4.1. STATE DỮ LIỆU VÀ TRẠNG THÁI XỬ LÝ
  // ----------------------------------------------------

  const [combos, setCombos] = useState([]);
  const [dishes, setDishes] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  // ----------------------------------------------------
  // 4.2. STATE TÌM KIẾM, LỌC VÀ PHÂN TRANG
  // ----------------------------------------------------

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);

  // Chế độ hiển thị: grid = dạng thẻ, list = dạng danh sách
  const [viewMode, setViewMode] = useState("grid");

  // ----------------------------------------------------
  // 4.3. STATE MODAL VÀ BIỂU MẪU
  // ----------------------------------------------------

  const [modal, setModal] = useState("");
  const [selected, setSelected] = useState(null);
  const [editingId, setEditingId] = useState(null);

  const [form, setForm] = useState(EMPTY_FORM);
  const [preview, setPreview] = useState("");
  const [dishSearch, setDishSearch] = useState("");

  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState(null);

  // ====================================================
  // 5. THÔNG BÁO VÀ TẢI DỮ LIỆU
  // ====================================================

  // ----------------------------------------------------
  // 5.1. Hiển thị thông báo thành công hoặc lỗi
  // ----------------------------------------------------

  const notify = useCallback((message, type = "success") => {
    setNotice({ message, type });
    window.setTimeout(() => setNotice(null), 3500);
  }, []);

  // ----------------------------------------------------
  // 5.2. Lấy danh sách combo và món ăn từ API
  // ----------------------------------------------------

  const loadData = useCallback(async () => {
    setLoading(true);

    try {
      const [comboResponse, dishResponse] = await Promise.all([
        api.get("/combo"),
        api.get("/combo/mon-an"),
      ]);

      const comboData =
        comboResponse.data?.data ?? comboResponse.data ?? [];

      const dishData =
        dishResponse.data?.data ?? dishResponse.data ?? [];

      setCombos(Array.isArray(comboData) ? comboData : []);
      setDishes(Array.isArray(dishData) ? dishData : []);
    } catch (error) {
      notify(getErrorMessage(error), "error");
    } finally {
      setLoading(false);
    }
  }, [notify]);

  // Tự động tải dữ liệu khi component được khởi tạo
  useEffect(() => {
    loadData();
  }, [loadData]);

  // ====================================================
  // 6. TÌM KIẾM, LỌC VÀ PHÂN TRANG COMBO
  // ====================================================

  // ----------------------------------------------------
  // 6.1. Lọc combo theo từ khóa và trạng thái
  // ----------------------------------------------------

  const filteredCombos = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return combos.filter((combo) => {
      const matchesSearch =
        !keyword ||
        String(combo.ma_combo || "").toLowerCase().includes(keyword) ||
        String(combo.ten || "").toLowerCase().includes(keyword);

      const matchesStatus =
        statusFilter === "all" ||
        combo.trang_thai === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [combos, search, statusFilter]);

  // ----------------------------------------------------
  // 6.2. Tính toán dữ liệu phân trang
  // ----------------------------------------------------

  const totalPages = Math.max(
    1,
    Math.ceil(filteredCombos.length / PAGE_SIZE)
  );

  const currentPage = Math.min(page, totalPages);

  const paginatedCombos = filteredCombos.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  // Đưa về trang đầu khi thay đổi từ khóa hoặc bộ lọc
  useEffect(() => {
    setPage(1);
  }, [search, statusFilter]);

  // ----------------------------------------------------
  // 6.3. Thống kê số lượng combo đang kinh doanh
  // ----------------------------------------------------

  const activeCount = combos.filter(
    (item) => item.trang_thai === "dang_ban"
  ).length;

  // ====================================================
  // 7. XỬ LÝ DANH SÁCH MÓN ĂN TRONG COMBO
  // ====================================================

  // ----------------------------------------------------
  // 7.1. Lấy thông tin chi tiết các món đã chọn
  // ----------------------------------------------------

  const selectedDishes = useMemo(() => {
    return form.mon_an
      .map((item) => {
        const dish = dishes.find(
          (dishItem) =>
            Number(dishItem.id) === Number(item.mon_an_id)
        );

        return {
          ...item,
          dish,
          so_luong: Math.max(1, Number(item.so_luong || 1)),
        };
      })
      .filter((item) => item.dish);
  }, [form.mon_an, dishes]);

  // ----------------------------------------------------
  // 7.2. Tính giá trị các món và mức tiết kiệm
  // ----------------------------------------------------

  const originalPrice = selectedDishes.reduce((sum, item) => {
    return sum + Number(item.dish?.gia ?? 0) * item.so_luong;
  }, 0);

  const comboPrice = Number(form.gia || 0);
  const savings = Math.max(0, originalPrice - comboPrice);

  // ====================================================
  // 8. MỞ VÀ ĐÓNG CÁC MODAL
  // ====================================================

  // ----------------------------------------------------
  // 8.1. Mở biểu mẫu thêm combo
  // ----------------------------------------------------

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, mon_an: [] });
    setPreview("");
    setDishSearch("");
    setFormError("");
    setModal("form");
  };

  // ----------------------------------------------------
  // 8.2. Mở biểu mẫu chỉnh sửa combo
  // ----------------------------------------------------

  const openEdit = async (combo) => {
    setEditingId(combo.id);
    setFormError("");
    setDishSearch("");

    try {
      const response = await api.get(`/combo/${combo.id}`);
      const data = response.data?.data ?? response.data;
      const item = data?.combo ?? data;

      const comboDishes = item.mon_an || item.chi_tiet_combo || [];

      setForm({
        ma_combo: item.ma_combo || "",
        ten: item.ten || "",
        mo_ta: item.mo_ta || "",
        gia: item.gia ?? "",
        hinh_anh: item.hinh_anh || "",
        trang_thai: item.trang_thai || "dang_ban",
        mon_an: comboDishes.map((dish) => ({
          mon_an_id: dish.mon_an_id ?? dish.id,
          so_luong: Number(dish.so_luong || 1),
        })),
      });

      setPreview(imageUrl(item.hinh_anh));
      setModal("form");
    } catch (error) {
      notify(getErrorMessage(error), "error");
    }
  };

  // ----------------------------------------------------
  // 8.3. Mở modal xem chi tiết combo
  // ----------------------------------------------------

  const openDetail = async (combo) => {
    try {
      const response = await api.get(`/combo/${combo.id}`);
      const data = response.data?.data ?? response.data;
      setSelected(data?.combo ?? data);
    } catch {
      setSelected(combo);
    }

    setModal("detail");
  };

  // ----------------------------------------------------
  // 8.4. Đóng modal
  // ----------------------------------------------------

  const closeModal = () => {
    if (saving || uploading) return;
    setModal("");
    setSelected(null);
  };

  // ====================================================
  // 9. CẬP NHẬT THÔNG TIN BIỂU MẪU
  // ====================================================

  // ----------------------------------------------------
  // 9.1. Cập nhật một trường dữ liệu
  // ----------------------------------------------------

  const updateField = (field, value) => {
    setForm((previous) => ({ ...previous, [field]: value }));
  };

  // ----------------------------------------------------
  // 9.2. Thêm món ăn vào combo
  // ----------------------------------------------------

  const addDish = (dishId) => {
    if (!dishId) return;

    setForm((previous) => {
      const existing = previous.mon_an.find(
        (item) => Number(item.mon_an_id) === Number(dishId)
      );

      // Nếu món đã tồn tại thì tăng số lượng
      if (existing) {
        return {
          ...previous,
          mon_an: previous.mon_an.map((item) =>
            Number(item.mon_an_id) === Number(dishId)
              ? {
                  ...item,
                  so_luong: Number(item.so_luong || 1) + 1,
                }
              : item
          ),
        };
      }

      // Nếu chưa tồn tại thì thêm món mới
      return {
        ...previous,
        mon_an: [
          ...previous.mon_an,
          { mon_an_id: Number(dishId), so_luong: 1 },
        ],
      };
    });
  };

  // ----------------------------------------------------
  // 9.3. Thay đổi số lượng món ăn
  // ----------------------------------------------------

  const changeDishQuantity = (dishId, quantity) => {
    const nextQuantity = Math.max(1, Number(quantity || 1));

    setForm((previous) => ({
      ...previous,
      mon_an: previous.mon_an.map((item) =>
        Number(item.mon_an_id) === Number(dishId)
          ? { ...item, so_luong: nextQuantity }
          : item
      ),
    }));
  };

  // ----------------------------------------------------
  // 9.4. Xóa món ăn khỏi combo
  // ----------------------------------------------------

  const removeDish = (dishId) => {
    setForm((previous) => ({
      ...previous,
      mon_an: previous.mon_an.filter(
        (item) => Number(item.mon_an_id) !== Number(dishId)
      ),
    }));
  };

  // ====================================================
  // 10. TẢI LÊN VÀ XỬ LÝ HÌNH ẢNH
  // ====================================================

  const handleImageUpload = async (event) => {
    const file = event.target.files?.[0];

    // Cho phép chọn lại cùng một ảnh
    event.target.value = "";

    if (!file) return;

    // Kiểm tra định dạng ảnh được hỗ trợ
    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      notify("Chỉ chấp nhận ảnh JPG, PNG hoặc WEBP.", "error");
      return;
    }

    // Kiểm tra dung lượng ảnh tối đa 5 MB
    if (file.size > 5 * 1024 * 1024) {
      notify("Ảnh không được vượt quá 5 MB.", "error");
      return;
    }

    try {
      setUploading(true);

      const formData = new FormData();
      formData.append("image", file);

      // Sử dụng API upload ảnh hiện có
      const response = await api.post("/upload/mon-an", formData);

      const imagePath = response.data?.data?.hinh_anh;

      if (!response.data?.success || !imagePath) {
        throw new Error(
          response.data?.message || "Không nhận được đường dẫn ảnh."
        );
      }

      updateField("hinh_anh", imagePath);
      setPreview(imageUrl(imagePath));

      notify("Tải ảnh combo thành công.");
    } catch (error) {
      console.error("Lỗi tải ảnh combo:", error);
      notify(getErrorMessage(error), "error");
    } finally {
      setUploading(false);
    }
  };

  // ====================================================
  // 11. THÊM MỚI VÀ CẬP NHẬT COMBO
  // ====================================================

  const handleSave = async (event) => {
    event.preventDefault();
    setFormError("");

    // Kiểm tra mã combo và tên combo
    if (!form.ma_combo.trim() || !form.ten.trim()) {
      setFormError("Vui lòng nhập mã combo và tên combo.");
      return;
    }

    // Kiểm tra giá bán
    if (
      form.gia === "" ||
      !Number.isFinite(comboPrice) ||
      comboPrice < 0
    ) {
      setFormError("Giá combo phải là số hợp lệ không âm.");
      return;
    }

    // Kiểm tra danh sách món ăn
    if (form.mon_an.length === 0) {
      setFormError("Vui lòng chọn ít nhất một món ăn cho combo.");
      return;
    }

    // Không lưu khi ảnh vẫn đang được tải lên
    if (uploading) {
      setFormError("Vui lòng chờ ảnh tải lên hoàn tất.");
      return;
    }

    // Chuẩn bị dữ liệu gửi lên máy chủ
    const payload = {
      ma_combo: form.ma_combo.trim(),
      ten: form.ten.trim(),
      mo_ta: form.mo_ta.trim(),
      gia: comboPrice,
      hinh_anh: form.hinh_anh.trim(),
      trang_thai: form.trang_thai,
      mon_an: form.mon_an.map((item) => ({
        mon_an_id: Number(item.mon_an_id),
        so_luong: Number(item.so_luong || 1),
      })),
    };

    setSaving(true);

    try {
      // Có editingId thì cập nhật, ngược lại tạo mới
      if (editingId) {
        await api.put(`/combo/${editingId}`, payload);
        notify("Cập nhật combo thành công.");
      } else {
        await api.post("/combo", payload);
        notify("Thêm combo thành công.");
      }

      setModal("");
      await loadData();
    } catch (error) {
      setFormError(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  // ====================================================
  // 12. XÓA COMBO
  // ====================================================

  const handleDelete = async (combo) => {
    const confirmed = window.confirm(
      `Bạn có chắc muốn xóa combo "${combo.ten}" không?`
    );

    if (!confirmed) return;

    try {
      await api.delete(`/combo/${combo.id}`);
      notify("Xóa combo thành công.");
      await loadData();
    } catch (error) {
      notify(getErrorMessage(error), "error");
    }
  };

  // ====================================================
  // 13. DỮ LIỆU PHỤC VỤ MODAL CHI TIẾT
  // ====================================================

  // Danh sách món ăn thuộc combo đang xem
  const detailDishes =
    selected?.mon_an || selected?.chi_tiet_combo || [];

  // ----------------------------------------------------
  // 13.1. Tính tổng giá các món trong combo
  // ----------------------------------------------------

  const detailOriginalPrice = detailDishes.reduce((sum, item) => {
    const dish = dishes.find(
      (entry) =>
        Number(entry.id) === Number(item.mon_an_id ?? item.id)
    );

    const unitPrice = Number(
      item.gia_mon ?? item.gia ?? dish?.gia ?? 0
    );

    return sum + unitPrice * Number(item.so_luong || 1);
  }, 0);

  // ----------------------------------------------------
  // 13.2. Tính giá combo và số tiền tiết kiệm
  // ----------------------------------------------------

  const detailComboPrice = Number(selected?.gia || 0);

  const detailSavings = Math.max(
    0,
    detailOriginalPrice - detailComboPrice
  );

  // ----------------------------------------------------
  // 13.3. Lọc món ăn có thể thêm vào combo
  // ----------------------------------------------------

  const availableDishes = dishes.filter((dish) => {
    const keyword = dishSearch.trim().toLowerCase();

    return (
      dish.trang_thai !== "ngung_kinh_doanh" &&
      (!keyword ||
        String(dish.ten || "").toLowerCase().includes(keyword) ||
        String(dish.ma_mon || "").toLowerCase().includes(keyword))
    );
  });

  // ====================================================
  // 14. GIAO DIỆN CHÍNH
  // ====================================================

  return (
    <div className="min-h-screen bg-[#f7f3ed] p-4 text-[#3e3028] sm:p-6">
      {/* ------------------------------------------------
          14.1. THÔNG BÁO KẾT QUẢ THAO TÁC
      ------------------------------------------------ */}

      {notice && (
        <div
          className={`fixed right-4 top-4 z-[100] flex max-w-sm items-center gap-3 rounded-xl border px-4 py-3 shadow-xl ${
            notice.type === "error"
              ? "border-red-200 bg-red-50 text-red-700"
              : "border-green-200 bg-green-50 text-green-700"
          }`}
        >
          {notice.type === "error" ? <FiAlertCircle /> : <FiCheck />}

          <span className="text-sm font-medium">{notice.message}</span>

          <button
            type="button"
            onClick={() => setNotice(null)}
            className="ml-auto"
            aria-label="Đóng thông báo"
          >
            <FiX />
          </button>
        </div>
      )}

      <div className="mx-auto max-w-[1500px]">
        {/* ------------------------------------------------
            14.2. TIÊU ĐỀ VÀ NÚT THÊM COMBO
        ------------------------------------------------ */}

        <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm text-[#967b63]">
              <FiPackage />
              <span>Quản lý thực đơn</span>
              <span>/</span>
              <span>Combo</span>
            </div>

            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Quản lý combo
            </h1>

            <p className="mt-2 text-sm text-[#88786b]">
              Tạo combo món ăn, thiết lập giá bán và quản lý trạng thái kinh doanh.
            </p>
          </div>

          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#684832] px-5 py-3 font-semibold text-white shadow-sm transition hover:bg-[#503522]"
          >
            <FiPlus />
            Thêm combo mới
          </button>
        </div>

        {/* ------------------------------------------------
            14.3. CÁC THẺ THỐNG KÊ COMBO
        ------------------------------------------------ */}

        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard
            title="Tổng số combo"
            value={combos.length}
            icon={<FiPackage />}
          />

          <StatCard
            title="Đang kinh doanh"
            value={activeCount}
            icon={<FiCheck />}
          />

          <StatCard
            title="Ngừng kinh doanh"
            value={combos.length - activeCount}
            icon={<FiTag />}
          />
        </div>

        {/* ------------------------------------------------
            14.4. KHU VỰC DANH SÁCH COMBO
        ------------------------------------------------ */}

        <section className="overflow-hidden rounded-2xl border border-[#e8ded1] bg-[#fffdf9] shadow-sm">
          {/* Thanh tìm kiếm, lọc và chuyển chế độ hiển thị */}
          <div className="flex flex-col gap-4 border-b border-[#eee5d9] p-4 xl:flex-row xl:items-center xl:justify-between">
            <div>
              <h2 className="font-bold">Danh sách combo</h2>

              <p className="mt-1 text-xs text-[#938174]">
                Tìm kiếm, xem chi tiết và chỉnh sửa combo.
              </p>
            </div>

            <div className="flex flex-col gap-3">
              {/* Tìm kiếm và lọc trạng thái */}
              <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                <div className="relative">
                  <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-[#a18d7b]" />

                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Tìm mã hoặc tên combo..."
                    className="w-full rounded-xl border border-[#e5d9ca] bg-white py-2.5 pl-9 pr-3 text-sm outline-none transition focus:border-[#9d7856] sm:w-64"
                  />
                </div>

                <select
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                  className="rounded-xl border border-[#e5d9ca] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#9d7856]"
                >
                  <option value="all">Tất cả trạng thái</option>
                  <option value="dang_ban">Đang kinh doanh</option>
                  <option value="ngung_kinh_doanh">
                    Ngừng kinh doanh
                  </option>
                </select>

                <button
                  type="button"
                  onClick={loadData}
                  title="Tải lại dữ liệu"
                  className="flex items-center justify-center gap-2 rounded-xl border border-[#e5d9ca] px-3 py-2.5 text-sm transition hover:bg-[#f8f2e9]"
                >
                  <FiRefreshCw className={loading ? "animate-spin" : ""} />
                  Làm mới
                </button>
              </div>

              {/* Chuyển đổi dạng thẻ / danh sách */}
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs text-[#938174]">
                  {filteredCombos.length} combo
                </p>

                <div className="flex items-center gap-1 rounded-xl border border-[#e5d9ca] bg-[#f8f2e9] p-1">
                  <button
                    type="button"
                    onClick={() => setViewMode("grid")}
                    title="Hiển thị dạng thẻ"
                    aria-label="Hiển thị dạng thẻ"
                    aria-pressed={viewMode === "grid"}
                    className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition ${
                      viewMode === "grid"
                        ? "bg-[#684832] text-white shadow-sm"
                        : "text-[#765b43] hover:bg-white"
                    }`}
                  >
                    <FiGrid size={16} />
                    <span>Dạng thẻ</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setViewMode("list")}
                    title="Hiển thị dạng danh sách"
                    aria-label="Hiển thị dạng danh sách"
                    aria-pressed={viewMode === "list"}
                    className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition ${
                      viewMode === "list"
                        ? "bg-[#684832] text-white shadow-sm"
                        : "text-[#765b43] hover:bg-white"
                    }`}
                  >
                    <FiList size={16} />
                    <span>Danh sách</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* ------------------------------------------------
              14.5. TRẠNG THÁI TẢI VÀ DANH SÁCH RỖNG
          ------------------------------------------------ */}

          {loading ? (
            <div className="flex min-h-64 items-center justify-center gap-3 text-[#8c7664]">
              <FiRefreshCw className="animate-spin" />
              Đang tải danh sách combo...
            </div>
          ) : paginatedCombos.length === 0 ? (
            <div className="flex min-h-64 flex-col items-center justify-center px-4 text-center">
              <div className="mb-3 rounded-full bg-[#f4ece1] p-4 text-[#96714d]">
                <FiPackage size={28} />
              </div>

              <p className="font-semibold">Chưa tìm thấy combo</p>

              <p className="mt-1 text-sm text-[#938174]">
                Hãy thử thay đổi từ khóa hoặc thêm combo mới.
              </p>
            </div>
          ) : (
            <>
              {/* ------------------------------------------------
                  14.6. HIỂN THỊ DANH SÁCH DẠNG THẺ
              ------------------------------------------------ */}

              {viewMode === "grid" ? (
                <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 xl:grid-cols-4">
                  {paginatedCombos.map((combo) => (
                    <article
                      key={combo.id}
                      className="group overflow-hidden rounded-2xl border border-[#ece1d4] bg-white transition hover:-translate-y-0.5 hover:shadow-lg"
                    >
                      {/* Hình ảnh và trạng thái combo */}
                      <div className="relative h-44 overflow-hidden bg-[#f1e8dc]">
                        {combo.hinh_anh ? (
                          <img
                            src={imageUrl(combo.hinh_anh)}
                            alt={combo.ten}
                            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                            onError={(event) => {
                              event.currentTarget.style.display = "none";
                            }}
                          />
                        ) : (
                          <div className="flex h-full flex-col items-center justify-center gap-2 text-[#b49b80]">
                            <FiImage size={34} />
                            <span className="text-xs">
                              Chưa có hình ảnh
                            </span>
                          </div>
                        )}

                        <span
                          className={`absolute left-3 top-3 rounded-full px-3 py-1 text-xs font-semibold ${
                            combo.trang_thai === "dang_ban"
                              ? "bg-green-100 text-green-700"
                              : "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {combo.trang_thai === "dang_ban"
                            ? "Đang kinh doanh"
                            : "Ngừng kinh doanh"}
                        </span>
                      </div>

                      {/* Thông tin combo */}
                      <div className="p-4">
                        <p className="text-xs font-semibold uppercase tracking-wider text-[#a18a73]">
                          {combo.ma_combo}
                        </p>

                        <h3 className="mt-1 line-clamp-2 min-h-12 font-bold text-[#463428]">
                          {combo.ten}
                        </h3>

                        <p className="mt-1 line-clamp-2 min-h-10 text-sm text-[#958477]">
                          {combo.mo_ta || "Chưa có mô tả cho combo này."}
                        </p>

                        {/* Giá bán */}
                        <div className="mt-3 border-t border-dashed border-[#e8ded1] pt-3">
                          <p className="text-xs text-[#958477]">Giá bán</p>

                          <p className="mt-1 text-xl font-bold text-[#8a5a32]">
                            {money(combo.gia)}
                          </p>
                        </div>

                        {/* Các thao tác với combo */}
                        <div className="mt-4 grid grid-cols-3 gap-2">
                          <ActionButton
                            title="Chi tiết"
                            onClick={() => openDetail(combo)}
                            icon={<FiEye />}
                          />

                          <ActionButton
                            title="Sửa"
                            onClick={() => openEdit(combo)}
                            icon={<FiEdit2 />}
                          />

                          <ActionButton
                            title="Xóa"
                            onClick={() => handleDelete(combo)}
                            icon={<FiTrash2 />}
                            danger
                          />
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                /* ------------------------------------------------
                   14.7. HIỂN THỊ DANH SÁCH DẠNG BẢNG
                ------------------------------------------------ */

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[850px] text-left text-sm">
                    <thead className="bg-[#f8f2e9] text-[#765b43]">
                      <tr>
                        <th className="px-4 py-4 font-semibold">Combo</th>
                        <th className="px-4 py-4 font-semibold">Mã combo</th>
                        <th className="px-4 py-4 font-semibold">Giá bán</th>
                        <th className="px-4 py-4 font-semibold">
                          Trạng thái
                        </th>
                        <th className="px-4 py-4 text-right font-semibold">
                          Thao tác
                        </th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-[#eee5d9]">
                      {paginatedCombos.map((combo) => (
                        <tr
                          key={combo.id}
                          className="transition hover:bg-[#fdf8f1]"
                        >
                          {/* Hình ảnh và tên combo */}
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              <div className="h-14 w-16 shrink-0 overflow-hidden rounded-lg bg-[#f1e8dc]">
                                {combo.hinh_anh ? (
                                  <img
                                    src={imageUrl(combo.hinh_anh)}
                                    alt={combo.ten}
                                    className="h-full w-full object-cover"
                                    onError={(event) => {
                                      event.currentTarget.style.display = "none";
                                    }}
                                  />
                                ) : (
                                  <div className="flex h-full items-center justify-center text-[#ae9479]">
                                    <FiImage size={20} />
                                  </div>
                                )}
                              </div>

                              <div className="min-w-0">
                                <p className="font-semibold text-[#463428]">
                                  {combo.ten}
                                </p>

                                <p className="mt-1 max-w-xs truncate text-xs text-[#958477]">
                                  {combo.mo_ta || "Chưa có mô tả"}
                                </p>
                              </div>
                            </div>
                          </td>

                          {/* Mã combo */}
                          <td className="px-4 py-3 font-medium text-[#8a7059]">
                            {combo.ma_combo}
                          </td>

                          {/* Giá bán */}
                          <td className="whitespace-nowrap px-4 py-3 font-bold text-[#8a5a32]">
                            {money(combo.gia)}
                          </td>

                          {/* Trạng thái kinh doanh */}
                          <td className="px-4 py-3">
                            <span
                              className={`inline-flex whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${
                                combo.trang_thai === "dang_ban"
                                  ? "bg-green-100 text-green-700"
                                  : "bg-gray-100 text-gray-600"
                              }`}
                            >
                              {combo.trang_thai === "dang_ban"
                                ? "Đang kinh doanh"
                                : "Ngừng kinh doanh"}
                            </span>
                          </td>

                          {/* Các thao tác */}
                          <td className="px-4 py-3">
                            <div className="flex justify-end gap-2">
                              <ActionButton
                                title="Chi tiết"
                                onClick={() => openDetail(combo)}
                                icon={<FiEye />}
                              />

                              <ActionButton
                                title="Sửa"
                                onClick={() => openEdit(combo)}
                                icon={<FiEdit2 />}
                              />

                              <ActionButton
                                title="Xóa"
                                onClick={() => handleDelete(combo)}
                                icon={<FiTrash2 />}
                                danger
                              />
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* ------------------------------------------------
                  14.8. PHÂN TRANG DÙNG CHUNG CHO HAI CHẾ ĐỘ
              ------------------------------------------------ */}

              <div className="flex flex-col gap-3 border-t border-[#eee5d9] px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-[#938174]">
                  Hiển thị{" "}
                  <strong className="text-[#594434]">
                    {(currentPage - 1) * PAGE_SIZE + 1}–
                    {Math.min(
                      currentPage * PAGE_SIZE,
                      filteredCombos.length
                    )}
                  </strong>{" "}
                  trong{" "}
                  <strong className="text-[#594434]">
                    {filteredCombos.length}
                  </strong>{" "}
                  combo
                </p>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={currentPage <= 1}
                    onClick={() => setPage((previous) => previous - 1)}
                    className="rounded-lg border border-[#e6dacc] p-2 transition hover:bg-[#f8f2e9] disabled:cursor-not-allowed disabled:opacity-40"
                    aria-label="Trang trước"
                  >
                    <FiChevronLeft />
                  </button>

                  <span className="min-w-20 text-center text-sm">
                    Trang {currentPage}/{totalPages}
                  </span>

                  <button
                    type="button"
                    disabled={currentPage >= totalPages}
                    onClick={() => setPage((previous) => previous + 1)}
                    className="rounded-lg border border-[#e6dacc] p-2 transition hover:bg-[#f8f2e9] disabled:cursor-not-allowed disabled:opacity-40"
                    aria-label="Trang tiếp theo"
                  >
                    <FiChevronRight />
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      </div>

      {/* ====================================================
          15. MODAL THÊM MỚI / CHỈNH SỬA COMBO
      ==================================================== */}

      {modal === "form" && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#261b13]/60 p-3 backdrop-blur-sm sm:p-5"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
        >
          <form
            onSubmit={handleSave}
            className="flex max-h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-[#fffdf9] shadow-2xl"
          >
            {/* Tiêu đề modal */}
            <div className="flex items-center justify-between border-b border-[#ece2d6] px-5 py-4 sm:px-6">
              <div>
                <h2 className="text-xl font-bold">
                  {editingId ? "Cập nhật combo" : "Thêm combo mới"}
                </h2>

                <p className="mt-1 text-xs text-[#938174]">
                  Điền thông tin và chọn các món ăn trong combo.
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                className="rounded-lg p-2 text-[#8d7967] hover:bg-[#f2e9de]"
                aria-label="Đóng biểu mẫu"
              >
                <FiX size={21} />
              </button>
            </div>

            {/* Nội dung biểu mẫu */}
            <div className="flex-1 space-y-6 overflow-y-auto p-5 sm:p-6">
              {/* Thông báo lỗi biểu mẫu */}
              {formError && (
                <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  <FiAlertCircle className="mt-0.5 shrink-0" />
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {/* ------------------------------------------------
                    15.1. THÔNG TIN CƠ BẢN CỦA COMBO
                ------------------------------------------------ */}

                <div className="space-y-4">
                  <h3 className="border-b border-[#eee4d8] pb-2 font-bold">
                    Thông tin cơ bản
                  </h3>

                  <Field label="Mã combo *">
                    <input
                      required
                      maxLength={30}
                      value={form.ma_combo}
                      onChange={(event) =>
                        updateField("ma_combo", event.target.value)
                      }
                      placeholder="VD: COMBO001"
                      className={inputClass}
                    />
                  </Field>

                  <Field label="Tên combo *">
                    <input
                      required
                      maxLength={150}
                      value={form.ten}
                      onChange={(event) =>
                        updateField("ten", event.target.value)
                      }
                      placeholder="VD: Combo gia đình"
                      className={inputClass}
                    />
                  </Field>

                  <Field label="Mô tả">
                    <textarea
                      rows={3}
                      value={form.mo_ta}
                      onChange={(event) =>
                        updateField("mo_ta", event.target.value)
                      }
                      placeholder="Mô tả thành phần và ưu đãi combo..."
                      className={inputClass}
                    />
                  </Field>

                  <Field label="Trạng thái">
                    <select
                      value={form.trang_thai}
                      onChange={(event) =>
                        updateField("trang_thai", event.target.value)
                      }
                      className={inputClass}
                    >
                      <option value="dang_ban">Đang kinh doanh</option>
                      <option value="ngung_kinh_doanh">
                        Ngừng kinh doanh
                      </option>
                    </select>
                  </Field>

                  <Field label="Đường dẫn ảnh (URL)">
                    <input
                      value={form.hinh_anh}
                      onChange={(event) => {
                        updateField("hinh_anh", event.target.value);
                        setPreview(imageUrl(event.target.value));
                      }}
                      placeholder="https://example.com/combo.jpg"
                      className={inputClass}
                    />
                  </Field>

                  {/* Chọn và tải ảnh từ máy tính */}
                  <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[#cdb79e] bg-[#faf4eb] px-4 py-3 text-sm font-semibold text-[#76563b] transition hover:bg-[#f2e6d5]">
                    {uploading ? (
                      <FiRefreshCw className="animate-spin" />
                    ) : (
                      <FiUpload />
                    )}

                    {uploading
                      ? "Đang tải ảnh..."
                      : "Chọn ảnh từ máy tính"}

                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      disabled={uploading}
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                  </label>

                  <p className="text-xs text-[#958477]">
                    Hỗ trợ ảnh JPG, PNG hoặc WEBP. Dung lượng tối đa 5 MB.
                    Ảnh được tải lên máy chủ thông qua API hiện có.
                  </p>

                  {/* Xem trước và xóa ảnh */}
                  {preview && (
                    <div className="relative overflow-hidden rounded-xl border border-[#e8ded1]">
                      <img
                        src={preview}
                        alt="Xem trước ảnh combo"
                        className="h-48 w-full bg-[#f1e8dc] object-cover"
                        onError={() => setPreview("")}
                      />

                      <button
                        type="button"
                        onClick={() => {
                          updateField("hinh_anh", "");
                          setPreview("");
                        }}
                        className="absolute right-2 top-2 rounded-lg bg-white/90 p-2 text-red-600 shadow hover:bg-white"
                        title="Xóa ảnh"
                      >
                        <FiTrash2 />
                      </button>
                    </div>
                  )}
                </div>

                {/* ------------------------------------------------
                    15.2. CHỌN MÓN ĂN VÀO COMBO
                ------------------------------------------------ */}

                <div className="space-y-4">
                  <h3 className="border-b border-[#eee4d8] pb-2 font-bold">
                    Chọn món trong combo
                  </h3>

                  {/* Tìm kiếm món ăn */}
                  <div className="relative">
                    <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-[#a18d7b]" />

                    <input
                      value={dishSearch}
                      onChange={(event) =>
                        setDishSearch(event.target.value)
                      }
                      placeholder="Tìm món ăn..."
                      className={`${inputClass} pl-9`}
                    />
                  </div>

                  {/* Danh sách món ăn có thể chọn */}
                  <div className="max-h-48 space-y-2 overflow-y-auto rounded-xl border border-[#ece2d6] p-2">
                    {availableDishes.length === 0 ? (
                      <p className="p-4 text-center text-sm text-[#938174]">
                        Không tìm thấy món ăn.
                      </p>
                    ) : (
                      availableDishes.map((dish) => {
                        const chosen = form.mon_an.some(
                          (item) =>
                            Number(item.mon_an_id) === Number(dish.id)
                        );

                        return (
                          <div
                            key={dish.id}
                            className="flex items-center gap-3 rounded-lg p-2 hover:bg-[#faf4eb]"
                          >
                            {/* Hình ảnh món ăn */}
                            <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-[#f0e7db]">
                              {dish.hinh_anh ? (
                                <img
                                  src={imageUrl(dish.hinh_anh)}
                                  alt={dish.ten}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <div className="flex h-full items-center justify-center text-[#ae9479]">
                                  <FiImage />
                                </div>
                              )}
                            </div>

                            {/* Tên và giá món ăn */}
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-semibold">
                                {dish.ten}
                              </p>

                              <p className="text-xs text-[#957d68]">
                                {money(dish.gia)}
                              </p>
                            </div>

                            {/* Thêm món vào combo */}
                            <button
                              type="button"
                              onClick={() => addDish(dish.id)}
                              className={`rounded-lg px-3 py-2 text-xs font-semibold ${
                                chosen
                                  ? "bg-[#eee3d4] text-[#6b4a30]"
                                  : "bg-[#684832] text-white hover:bg-[#503522]"
                              }`}
                            >
                              {chosen ? "Thêm 1" : "Chọn"}
                            </button>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* Danh sách món đã chọn và số lượng */}
                  <div>
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <p className="text-sm font-bold">
                        Món đã chọn ({selectedDishes.length})
                      </p>

                      <p className="text-xs text-[#938174]">
                        Điều chỉnh số lượng
                      </p>
                    </div>

                    <div className="max-h-64 space-y-2 overflow-y-auto">
                      {selectedDishes.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-[#d9c8b5] p-6 text-center text-sm text-[#938174]">
                          Chưa có món ăn nào được chọn.
                        </div>
                      ) : (
                        selectedDishes.map((item) => (
                          <div
                            key={item.mon_an_id}
                            className="flex items-center gap-2 rounded-xl border border-[#eee4d8] bg-white p-3"
                          >
                            {/* Thông tin món */}
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-semibold">
                                {item.dish.ten}
                              </p>

                              <p className="mt-1 text-xs text-[#957d68]">
                                {money(item.dish.gia)} / món
                              </p>
                            </div>

                            {/* Điều chỉnh số lượng và xóa món */}
                            <div className="flex items-center gap-2">
                              <input
                                type="number"
                                min="1"
                                max="999"
                                value={item.so_luong}
                                onChange={(event) =>
                                  changeDishQuantity(
                                    item.mon_an_id,
                                    event.target.value
                                  )
                                }
                                className="w-16 rounded-lg border border-[#e4d7c8] px-2 py-2 text-center text-sm outline-none focus:border-[#9d7856]"
                              />

                              <button
                                type="button"
                                onClick={() =>
                                  removeDish(item.mon_an_id)
                                }
                                className="rounded-lg p-2 text-red-500 hover:bg-red-50"
                                title="Bỏ món"
                              >
                                <FiX />
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  {/* ------------------------------------------------
                      15.3. GIÁ BÁN VÀ TÍNH TOÁN TIẾT KIỆM
                  ------------------------------------------------ */}

                  <Field label="Giá bán combo (₫) *">
                    <input
                      type="number"
                      required
                      min="0"
                      step="1000"
                      value={form.gia}
                      onChange={(event) =>
                        updateField("gia", event.target.value)
                      }
                      placeholder="Nhập giá combo"
                      className={inputClass}
                    />
                  </Field>

                  <div className="space-y-3 rounded-xl border border-[#e9ddce] bg-[#faf5ed] p-4">
                    <div className="flex items-center justify-between gap-3 text-sm">
                      <span className="text-[#897666]">
                        Tổng giá các món
                      </span>

                      <span className="font-semibold">
                        {money(originalPrice)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3 text-sm">
                      <span className="text-[#897666]">
                        Giá bán combo
                      </span>

                      <span className="text-lg font-bold text-[#765034]">
                        {money(comboPrice)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3 border-t border-[#e3d4c2] pt-3 text-sm">
                      <span className="font-semibold text-green-700">
                        Khách tiết kiệm
                      </span>

                      <span className="font-bold text-green-700">
                        {money(savings)}
                      </span>
                    </div>

                    {originalPrice > 0 && comboPrice > originalPrice && (
                      <p className="text-xs text-amber-700">
                        Lưu ý: giá combo đang cao hơn tổng giá các món.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* ------------------------------------------------
                15.4. NÚT HỦY VÀ LƯU COMBO
            ------------------------------------------------ */}

            <div className="flex flex-col-reverse justify-end gap-2 border-t border-[#ece2d6] bg-[#fffaf3] px-5 py-4 sm:flex-row sm:px-6">
              <button
                type="button"
                onClick={closeModal}
                disabled={saving || uploading}
                className="rounded-xl border border-[#dfd1c0] px-5 py-2.5 text-sm font-semibold text-[#6f5a47] hover:bg-[#f5eee5] disabled:opacity-50"
              >
                Hủy
              </button>

              <button
                type="submit"
                disabled={saving || uploading}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#684832] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#503522] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving || uploading ? (
                  <FiRefreshCw className="animate-spin" />
                ) : (
                  <FiCheck />
                )}

                {saving
                  ? "Đang lưu..."
                  : editingId
                  ? "Lưu thay đổi"
                  : "Tạo combo"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ====================================================
          16. MODAL XEM CHI TIẾT COMBO
      ==================================================== */}

      {modal === "detail" && selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#261b13]/60 p-3 backdrop-blur-sm sm:p-5"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
        >
          <div className="flex max-h-[85dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-[#fffdf9] shadow-2xl">
            {/* Tiêu đề và mã combo */}
            <div className="flex shrink-0 items-center justify-between border-b border-[#ece2d6] px-5 py-4">
              <div>
                <h2 className="text-xl font-bold">Chi tiết combo</h2>

                <p className="mt-1 text-xs text-[#938174]">
                  {selected.ma_combo}
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                className="rounded-lg p-2 text-[#8d7967] hover:bg-[#f2e9de]"
                aria-label="Đóng chi tiết"
              >
                <FiX size={21} />
              </button>
            </div>

            {/* Nội dung chi tiết */}
            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5">
              {/* ------------------------------------------------
                  16.1. THÔNG TIN CƠ BẢN CỦA COMBO
              ------------------------------------------------ */}

              <div className="flex flex-col gap-4 sm:flex-row">
                {/* Hình ảnh combo */}
                <div className="h-40 w-full shrink-0 overflow-hidden rounded-xl bg-[#f1e8dc] sm:w-48">
                  {selected.hinh_anh ? (
                    <img
                      src={imageUrl(selected.hinh_anh)}
                      alt={selected.ten}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-[#ad9479]">
                      <FiImage size={34} />
                    </div>
                  )}
                </div>

                {/* Tên, trạng thái, mô tả và giá combo */}
                <div className="min-w-0 flex-1">
                  <span
                    className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                      selected.trang_thai === "dang_ban"
                        ? "bg-green-100 text-green-700"
                        : "bg-gray-100 text-gray-600"
                    }`}
                  >
                    {selected.trang_thai === "dang_ban"
                      ? "Đang kinh doanh"
                      : "Ngừng kinh doanh"}
                  </span>

                  <h3 className="mt-3 text-xl font-bold">
                    {selected.ten}
                  </h3>

                  <p className="mt-2 whitespace-pre-line text-sm leading-6 text-[#897969]">
                    {selected.mo_ta || "Chưa có mô tả."}
                  </p>

                  <p className="mt-3 text-2xl font-bold text-[#86552e]">
                    {money(selected.gia)}
                  </p>
                </div>
              </div>

              {/* ------------------------------------------------
                  16.2. DANH SÁCH MÓN ĂN TRONG COMBO
              ------------------------------------------------ */}

              <div>
                <h3 className="mb-3 font-bold">
                  Danh sách món ăn trong combo
                </h3>

                {detailDishes.length === 0 ? (
                  <p className="rounded-xl bg-[#faf4eb] p-4 text-sm text-[#938174]">
                    Chưa có thông tin chi tiết món ăn từ máy chủ.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {detailDishes.map((item, index) => {
                      const dish = dishes.find(
                        (entry) =>
                          Number(entry.id) ===
                          Number(item.mon_an_id ?? item.id)
                      );

                      const name =
                        item.ten_mon ||
                        item.ten ||
                        dish?.ten ||
                        `Món ăn ${index + 1}`;

                      const unitPrice = Number(
                        item.gia_mon ?? item.gia ?? dish?.gia ?? 0
                      );

                      const quantity = Number(item.so_luong || 1);

                      return (
                        <div
                          key={item.mon_an_id ?? item.id ?? index}
                          className="flex items-center gap-3 rounded-xl border border-[#eee4d8] p-3"
                        >
                          {/* Biểu tượng món ăn */}
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#f5ede2] text-[#8c6948]">
                            <FiPackage />
                          </div>

                          {/* Tên, đơn giá và số lượng */}
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold">
                              {name}
                            </p>

                            <p className="mt-1 text-xs text-[#958477]">
                              {money(unitPrice)} × {quantity}
                            </p>
                          </div>

                          {/* Thành tiền */}
                          <p className="whitespace-nowrap text-sm font-bold text-[#62452f]">
                            {money(unitPrice * quantity)}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* ------------------------------------------------
                  16.3. TỔNG GIÁ VÀ SỐ TIỀN TIẾT KIỆM
              ------------------------------------------------ */}

              <div className="space-y-3 rounded-xl border border-[#e9ddce] bg-[#faf5ed] p-4">
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-[#897666]">
                    Tổng giá các món
                  </span>

                  <span className="font-semibold">
                    {money(detailOriginalPrice)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-[#897666]">Giá combo</span>

                  <span className="text-lg font-bold text-[#765034]">
                    {money(detailComboPrice)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3 border-t border-[#e3d4c2] pt-3 text-sm">
                  <span className="font-semibold text-green-700">
                    Khách tiết kiệm
                  </span>

                  <span className="font-bold text-green-700">
                    {money(detailSavings)}
                  </span>
                </div>

                {detailDishes.length > 0 &&
                  detailOriginalPrice === 0 && (
                    <p className="text-xs text-amber-700">
                      API chưa trả về giá từng món. Hãy bổ sung trường giá
                      trong truy vấn chi tiết combo để tính chính xác.
                    </p>
                  )}
              </div>
            </div>

            {/* Nút đóng modal */}
            <div className="flex shrink-0 justify-end border-t border-[#ece2d6] bg-[#fffaf3] px-5 py-4">
              <button
                type="button"
                onClick={closeModal}
                className="rounded-xl bg-[#684832] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#503522]"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ======================================================
// 17. COMPONENT DÙNG CHUNG
// ======================================================

// ------------------------------------------------------
// 17.1. Class CSS dùng cho các trường nhập liệu
// ------------------------------------------------------

const inputClass =
  "w-full rounded-xl border border-[#e5d9ca] bg-white px-3 py-2.5 text-sm outline-none transition placeholder:text-[#b4a494] focus:border-[#9d7856] focus:ring-2 focus:ring-[#c8a97e]/20";

// ------------------------------------------------------
// 17.2. Component Field: nhãn và nội dung nhập liệu
// ------------------------------------------------------

function Field({ label, children }) {
  return (
    <label className="block space-y-1.5">
      <span className="block text-sm font-semibold text-[#665141]">
        {label}
      </span>

      {children}
    </label>
  );
}

// ------------------------------------------------------
// 17.3. Component StatCard: thẻ thống kê
// ------------------------------------------------------

function StatCard({ title, value, icon }) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-[#e8ded1] bg-[#fffdf9] p-5 shadow-sm">
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#f2e7d8] text-xl text-[#8c613c]">
        {icon}
      </div>

      <div>
        <p className="text-sm text-[#938174]">{title}</p>

        <p className="mt-1 text-2xl font-bold text-[#49372a]">
          {value}
        </p>
      </div>
    </div>
  );
}

// ------------------------------------------------------
// 17.4. Component ActionButton: nút thao tác
// ------------------------------------------------------

function ActionButton({ title, onClick, icon, danger = false }) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className={`flex items-center justify-center gap-1.5 rounded-lg border px-2 py-2 text-xs font-semibold transition ${
        danger
          ? "border-red-100 text-red-600 hover:bg-red-50"
          : "border-[#e8ded1] text-[#765b43] hover:bg-[#f8f0e6]"
      }`}
    >
      {icon}
      <span>{title}</span>
    </button>
  );
}