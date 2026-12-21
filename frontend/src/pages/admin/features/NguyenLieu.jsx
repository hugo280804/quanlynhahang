
import { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import {
  FiPackage,
  FiSearch,
  FiRefreshCw,
  FiPlus,
  FiEdit2,
  FiTrash2,
  FiAlertTriangle,
  FiCheckCircle,
  FiXCircle,
  FiX,
  FiSave,
  FiEye,
  FiArrowDownCircle,
  FiArrowUpCircle,
  FiCalendar,
  FiClock,
  FiFilter,
  FiChevronLeft,
  FiChevronRight,
  FiChevronsLeft,
  FiChevronsRight
} from "react-icons/fi";

const BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

const API = `${
  BASE_URL.endsWith("/api") ? BASE_URL : `${BASE_URL}/api`
}/khonguyenlieu`;

const initialForm = {
  ten: "",
  don_vi: "kg",
  ton_toi_thieu: 5
};

const formatNumber = value =>
  Number(value || 0).toLocaleString("vi-VN");

const formatMoney = value =>
  Number(value || 0).toLocaleString("vi-VN", {
    style: "currency",
    currency: "VND"
  });

// ========================================
// XỬ LÝ NGÀY THÁNG THEO MÚI GIỜ VIỆT NAM
// ========================================

const getDateOnly = value => {
  if (!value) return "";

  if (typeof value === "string") {
    const match = value.match(/^(\d{4}-\d{2}-\d{2})/);

    if (match && !value.includes("T")) {
      return match[1];
    }

    if (match) {
      const date = new Date(value);

      if (Number.isNaN(date.getTime())) return "";

      return new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Ho_Chi_Minh",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
      }).format(date);
    }
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(date);
};

const dateText = value => {
  const date = getDateOnly(value);

  if (!date) return "Không có";

  const [y, m, d] = date.split("-");

  return `${d}/${m}/${y}`;
};

const todayText = () => {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(new Date());
};

// ========================================
// SỐ NGÀY CÒN LẠI ĐẾN HẠN SỬ DỤNG
// ========================================

const daysUntilExpiry = value => {
  const expiry = getDateOnly(value);

  if (!expiry) return null;

  const today = todayText();

  const expiryTime = Date.parse(`${expiry}T00:00:00Z`);
  const todayTime = Date.parse(`${today}T00:00:00Z`);

  return Math.floor(
    (expiryTime - todayTime) / 86400000
  );
};

// ========================================
// TRẠNG THÁI TỪNG LÔ NHẬP
// ========================================

const getBatchStatus = batch => {
  // Lô đã xuất hết thì không xét hạn sử dụng
  if (
    batch.so_luong_con !== null &&
    batch.so_luong_con !== undefined &&
    Number(batch.so_luong_con) <= 0
  ) {
    return {
      label: "Đã xuất hết",
      className: "bg-gray-100 text-gray-600"
    };
  }

  const days = daysUntilExpiry(batch.han_su_dung);

  if (days === null) {
    return {
      label: "Chưa có HSD",
      className: "bg-gray-100 text-gray-600"
    };
  }

  if (days < 0) {
    return {
      label: "Đã hết hạn",
      className: "bg-red-100 text-red-700"
    };
  }

  if (days === 0) {
    return {
      label: "Hết hạn hôm nay",
      className: "bg-red-100 text-red-700"
    };
  }

  if (days <= 7) {
    return {
      label: `Còn ${days} ngày`,
      className: "bg-orange-100 text-orange-700"
    };
  }

  if (days <= 30) {
    return {
      label: `Còn ${days} ngày`,
      className: "bg-amber-100 text-amber-700"
    };
  }

  return {
    label: `Còn ${days} ngày`,
    className: "bg-green-100 text-green-700"
  };
};

// ========================================
// COMPONENT NGUYÊN LIỆU
// ========================================

export default function NguyenLieu() {
  const navigate = useNavigate();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [expiryFilter, setExpiryFilter] = useState("all");

  const [modal, setModal] = useState("");
  const [selected, setSelected] = useState(null);

  const [form, setForm] = useState(initialForm);
  const [saving, setSaving] = useState(false);

  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState("");

  const [historySummary, setHistorySummary] = useState({
    tong_so_lan_nhap: 0,
    tong_so_luong_nhap: 0
  });

  // ========================================
  // PHÂN TRANG
  // ========================================

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // ========================================
  // HEADER XÁC THỰC
  // ========================================

  const getHeaders = () => ({
    Authorization: `Bearer ${sessionStorage.getItem("token")}`,
    "x-nhan-vien-id":
      sessionStorage.getItem("nhan_vien_id") || ""
  });

  // ========================================
  // TẢI DANH SÁCH NGUYÊN LIỆU
  // ========================================

  const loadData = useCallback(async () => {
    try {
      setLoading(true);

      const res = await axios.get(
        `${API}/nguyen-lieu`,
        {
          headers: getHeaders(),
          params: filter === "low" ? { sap_het: 1 } : {}
        }
      );

      const ingredients = Array.isArray(res.data)
        ? res.data
        : [];

      const ingredientsWithExpiry = await Promise.all(
        ingredients.map(async item => {
          try {
            const historyRes = await axios.get(
              `${API}/nguyen-lieu/${item.id}/lich-su-nhap`,
              {
                headers: getHeaders()
              }
            );

            const batches = Array.isArray(
              historyRes.data?.data?.lich_su
            )
              ? historyRes.data.data.lich_su
              : [];

            // Chỉ lấy các lô còn hàng
            const activeBatches = batches.filter(batch => {
              return Number(batch.so_luong_con) > 0;
            });

            // Chỉ lấy lô còn hàng và có HSD
            const sortedBatches = activeBatches
              .filter(batch => batch.han_su_dung)
              .sort((a, b) =>
                getDateOnly(a.han_su_dung).localeCompare(
                  getDateOnly(b.han_su_dung)
                )
              );

            // Lô còn hàng đã hết hạn
            const expiredBatches = sortedBatches.filter(batch => {
              const days = daysUntilExpiry(batch.han_su_dung);

              return days !== null && days < 0;
            });

            // Lô còn hàng sắp hết hạn trong 30 ngày
            const expiringBatches = sortedBatches.filter(batch => {
              const days = daysUntilExpiry(batch.han_su_dung);

              return (
                days !== null &&
                days >= 0 &&
                days <= 30
              );
            });

            // Hạn sử dụng gần nhất của lô còn hàng
            const nearestBatch = sortedBatches[0] || null;

            return {
              ...item,

              // Giữ toàn bộ lịch sử nhập
              lich_su_han_su_dung: batches,

              // Chỉ chứa lô còn hàng
              cac_lo_con_hang: activeBatches,

              han_su_dung_gan_nhat:
                nearestBatch?.han_su_dung || null,

              so_lo_het_han: expiredBatches.length,
              so_lo_sap_het_han: expiringBatches.length
            };
          } catch (error) {
            console.error(
              `Không lấy được hạn sử dụng của ${item.ten}:`,
              error
            );

            return {
              ...item,
              lich_su_han_su_dung: [],
              cac_lo_con_hang: [],
              han_su_dung_gan_nhat: null,
              so_lo_het_han: 0,
              so_lo_sap_het_han: 0
            };
          }
        })
      );

      setItems(ingredientsWithExpiry);
    } catch (error) {
      console.error("Lỗi tải nguyên liệu:", error);

      alert(
        error.response?.data?.message ||
        "Không thể tải danh sách nguyên liệu"
      );
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // ========================================
  // ĐIỀU HƯỚNG NHẬP KHO
  // ========================================

  const goToImport = item => {
    if (!item?.id) return;

    navigate(
      `/admin/features/nhapkho?nguyen_lieu_id=${encodeURIComponent(
        item.id
      )}`
    );
  };

  // ========================================
  // ĐIỀU HƯỚNG XUẤT KHO
  // ========================================

  const goToExport = (item, reason = "khac") => {
    if (!item?.id) return;

    navigate(
      `/admin/features/xuatkho?nguyen_lieu_id=${encodeURIComponent(
        item.id
      )}&ly_do=${encodeURIComponent(reason)}`
    );
  };

  // ========================================
  // LỊCH SỬ NHẬP
  // ========================================

  const loadImportHistory = async ingredient => {
    if (!ingredient?.id) return;

    setSelected(ingredient);
    setModal("detail");

    setHistory([]);
    setHistoryError("");

    setHistorySummary({
      tong_so_lan_nhap: 0,
      tong_so_luong_nhap: 0
    });

    setHistoryLoading(true);

    try {
      const res = await axios.get(
        `${API}/nguyen-lieu/${ingredient.id}/lich-su-nhap`,
        {
          headers: getHeaders()
        }
      );

      const result = res.data?.data;

      const historyData = Array.isArray(result?.lich_su)
        ? result.lich_su
        : [];

      setHistory(historyData);

      setHistorySummary({
        tong_so_lan_nhap: Number(
          result?.tong_so_lan_nhap ?? historyData.length
        ),
        tong_so_luong_nhap: Number(
          result?.tong_so_luong_nhap ?? 0
        )
      });
    } catch (error) {
      console.error("Lỗi lịch sử nhập:", error);

      setHistoryError(
        error.response?.data?.message ||
        "Không thể tải lịch sử nhập nguyên liệu."
      );
    } finally {
      setHistoryLoading(false);
    }
  };

  // ========================================
  // TỔNG SỐ LƯỢNG ĐÃ NHẬP
  // ========================================

  const totalImported = useMemo(() => {
    return historySummary.tong_so_luong_nhap;
  }, [historySummary]);

  // ========================================
  // THỐNG KÊ TỒN KHO
  // ========================================

  const stats = useMemo(() => ({
    total: items.length,

    normal: items.filter(item =>
      Number(item.so_luong_ton) >
      Number(item.ton_toi_thieu)
    ).length,

    low: items.filter(item =>
      Number(item.so_luong_ton) > 0 &&
      Number(item.so_luong_ton) <=
      Number(item.ton_toi_thieu)
    ).length,

    empty: items.filter(item =>
      Number(item.so_luong_ton) <= 0
    ).length
  }), [items]);

  // ========================================
  // THỐNG KÊ HẠN SỬ DỤNG
  // ========================================

  const expiryStats = useMemo(() => ({
    expired: items.filter(item =>
      Number(item.so_lo_het_han) > 0
    ).length,

    expiring: items.filter(item =>
      Number(item.so_lo_sap_het_han) > 0
    ).length
  }), [items]);

  // ========================================
  // LỌC NGUYÊN LIỆU
  // ========================================

  const filtered = useMemo(() => {
    return items.filter(item => {
      const keyword = search.trim().toLowerCase();

      const matchSearch = item.ten
        ?.toLowerCase()
        .includes(keyword);

      const stock = Number(item.so_luong_ton || 0);
      const min = Number(item.ton_toi_thieu || 0);

      const matchFilter =
        filter === "all" ||
        (filter === "normal" && stock > min) ||
        (filter === "low" && stock > 0 && stock <= min) ||
        (filter === "empty" && stock <= 0);

      // Chỉ lọc hạn sử dụng của các lô còn hàng
      const batches = item.cac_lo_con_hang || [];

      const daysList = batches
        .filter(batch => batch.han_su_dung)
        .map(batch => daysUntilExpiry(batch.han_su_dung))
        .filter(days => days !== null);

      let matchExpiry = true;

      if (expiryFilter === "expired") {
        matchExpiry = daysList.some(days => days < 0);
      }

      if (expiryFilter === "7") {
        matchExpiry = daysList.some(
          days => days >= 0 && days <= 7
        );
      }

      if (expiryFilter === "30") {
        matchExpiry = daysList.some(
          days => days >= 0 && days <= 30
        );
      }

      if (expiryFilter === "valid") {
        matchExpiry = daysList.some(days => days > 30);
      }

      if (expiryFilter === "none") {
        matchExpiry = daysList.length === 0;
      }

      return matchSearch && matchFilter && matchExpiry;
    });
  }, [items, search, filter, expiryFilter]);

  // ========================================
  // PHÂN TRANG
  // ========================================

  const totalItems = filtered.length;

  const totalPages = Math.max(
    1,
    Math.ceil(totalItems / itemsPerPage)
  );

  const startIndex = (currentPage - 1) * itemsPerPage;

  const endIndex = Math.min(
    startIndex + itemsPerPage,
    totalItems
  );

  const paginatedItems = useMemo(() => {
    return filtered.slice(startIndex, endIndex);
  }, [filtered, startIndex, endIndex]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, filter, expiryFilter, itemsPerPage]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const goToPage = page => {
    if (page < 1 || page > totalPages) return;

    setCurrentPage(page);
  };

  const pageNumbers = useMemo(() => {
    const pages = [];
    const maxVisible = 5;

    let start = Math.max(1, currentPage - 2);
    let end = Math.min(totalPages, start + maxVisible - 1);

    if (end - start + 1 < maxVisible) {
      start = Math.max(1, end - maxVisible + 1);
    }

    for (let i = start; i <= end; i++) {
      pages.push(i);
    }

    return pages;
  }, [currentPage, totalPages]);

  // ========================================
  // TRẠNG THÁI TỒN KHO
  // ========================================

  const getStatus = item => {
    const stock = Number(item.so_luong_ton || 0);
    const min = Number(item.ton_toi_thieu || 0);

    if (stock <= 0) {
      return {
        label: "Hết hàng",
        className: "bg-red-50 text-red-600",
        icon: <FiXCircle />
      };
    }

    if (stock <= min) {
      return {
        label: "Sắp hết",
        className: "bg-amber-50 text-amber-700",
        icon: <FiAlertTriangle />
      };
    }

    return {
      label: "Ổn định",
      className: "bg-green-50 text-green-700",
      icon: <FiCheckCircle />
    };
  };

  // ========================================
  // THÊM NGUYÊN LIỆU
  // ========================================

  const openAdd = () => {
    setForm(initialForm);
    setSelected(null);
    setModal("add");
  };

  // ========================================
  // SỬA NGUYÊN LIỆU
  // ========================================

  const openEdit = item => {
    setSelected(item);

    setForm({
      ten: item.ten || "",
      don_vi: item.don_vi || "kg",
      ton_toi_thieu: item.ton_toi_thieu ?? 0
    });

    setModal("edit");
  };

  // ========================================
  // LƯU NGUYÊN LIỆU
  // ========================================

  const handleSave = async e => {
    e.preventDefault();

    try {
      setSaving(true);

      const payload = {
        ...form,
        ton_toi_thieu: Number(form.ton_toi_thieu)
      };

      if (modal === "add") {
        await axios.post(
          `${API}/nguyen-lieu`,
          payload,
          {
            headers: getHeaders()
          }
        );
      } else {
        await axios.put(
          `${API}/nguyen-lieu/${selected.id}`,
          payload,
          {
            headers: getHeaders()
          }
        );
      }

      setModal("");
      setSelected(null);

      await loadData();
      setCurrentPage(1);
    } catch (error) {
      alert(
        error.response?.data?.message ||
        "Lưu nguyên liệu thất bại"
      );
    } finally {
      setSaving(false);
    }
  };

  // ========================================
  // NGỪNG SỬ DỤNG NGUYÊN LIỆU
  // ========================================

  const handleDelete = async item => {
    if (!window.confirm(
      `Bạn có chắc muốn ngừng sử dụng nguyên liệu "${item.ten}"?`
    )) {
      return;
    }

    try {
      await axios.delete(
        `${API}/nguyen-lieu/${item.id}`,
        {
          headers: getHeaders()
        }
      );

      await loadData();
    } catch (error) {
      alert(
        error.response?.data?.message ||
        "Không thể ngừng sử dụng"
      );
    }
  };

  // ========================================
  // ĐÓNG MODAL
  // ========================================

  const closeModal = () => {
    setModal("");
    setSelected(null);
    setHistory([]);
    setHistoryError("");

    setHistorySummary({
      tong_so_lan_nhap: 0,
      tong_so_luong_nhap: 0
    });
  };

  // ========================================
  // GIAO DIỆN
  // ========================================

  return (
    <div className="min-h-screen bg-[#f8f5ef] p-4 md:p-7">

      {/* HEADER */}
      <div className="mb-7 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="mb-2 text-sm text-[#a67c52]">
            Quản lý kho / Quản lý nguyên liệu
          </p>

          <h1 className="text-2xl font-bold text-[#5c4033] md:text-3xl">
            Quản lý nguyên liệu
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Theo dõi nguyên liệu, số lượng tồn và hạn sử dụng từng lô nhập
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={loadData}
            disabled={loading}
            className="flex items-center gap-2 rounded-xl border bg-white px-4 py-3 text-[#76543d] hover:bg-[#f5eee5] disabled:opacity-50"
          >
            <FiRefreshCw className={loading ? "animate-spin" : ""} />
            Làm mới
          </button>

          <button
            onClick={openAdd}
            className="flex items-center gap-2 rounded-xl bg-[#5c4033] px-5 py-3 text-white hover:bg-[#76543d]"
          >
            <FiPlus />
            Thêm nguyên liệu
          </button>
        </div>
      </div>

      {/* THỐNG KÊ */}
      <div className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-3">
        {[
          {
            title: "Tổng nguyên liệu",
            value: stats.total,
            icon: <FiPackage />,
            color: "text-[#a67c52]",
            bg: "bg-[#f5eee5]"
          },
          {
            title: "Tồn kho ổn định",
            value: stats.normal,
            icon: <FiCheckCircle />,
            color: "text-green-600",
            bg: "bg-green-50"
          },
          {
            title: "Sắp hết hàng",
            value: stats.low,
            icon: <FiAlertTriangle />,
            color: "text-amber-600",
            bg: "bg-amber-50"
          },
          {
            title: "Hết hàng",
            value: stats.empty,
            icon: <FiXCircle />,
            color: "text-red-600",
            bg: "bg-red-50"
          },
          {
            title: "Có lô đã hết hạn",
            value: expiryStats.expired,
            icon: <FiXCircle />,
            color: "text-red-600",
            bg: "bg-red-50"
          },
          {
            title: "Có lô sắp hết hạn",
            value: expiryStats.expiring,
            icon: <FiClock />,
            color: "text-orange-600",
            bg: "bg-orange-50"
          }
        ].map((s, index) => (
          <div
            key={index}
            className="rounded-2xl border border-[#eee5da] bg-white p-5 shadow-sm"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-sm text-gray-500">
                  {s.title}
                </p>

                <p className="mt-2 text-2xl font-bold text-[#5c4033]">
                  {s.value}
                </p>
              </div>

              <div className={`${s.bg} ${s.color} rounded-xl p-3 text-xl`}>
                {s.icon}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* DANH SÁCH NGUYÊN LIỆU */}
      <div className="overflow-hidden rounded-2xl border border-[#eee5da] bg-white shadow-sm">

        {/* TÌM KIẾM VÀ BỘ LỌC */}
        <div className="border-b border-[#eee5da] p-5">
          <div className="flex flex-col gap-4">
            <div>
              <h2 className="text-lg font-bold text-[#5c4033]">
                Danh sách nguyên liệu
              </h2>

              <p className="mt-1 text-sm text-gray-400">
                {totalItems} nguyên liệu được tìm thấy
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <div className="relative">
                <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />

                <input
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Tìm tên nguyên liệu..."
                  className="w-full rounded-xl border py-3 pl-10 pr-4 outline-none focus:border-[#a67c52]"
                />
              </div>

              <div className="relative">
                <FiFilter className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />

                <select
                  value={filter}
                  onChange={e => setFilter(e.target.value)}
                  className="w-full rounded-xl border bg-white py-3 pl-10 pr-4 outline-none"
                >
                  <option value="all">Tất cả trạng thái tồn</option>
                  <option value="normal">Ổn định</option>
                  <option value="low">Sắp hết</option>
                  <option value="empty">Hết hàng</option>
                </select>
              </div>

              <div className="relative">
                <FiCalendar className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />

                <select
                  value={expiryFilter}
                  onChange={e => setExpiryFilter(e.target.value)}
                  className="w-full rounded-xl border bg-white py-3 pl-10 pr-4 outline-none"
                >
                  <option value="all">Tất cả hạn sử dụng</option>
                  <option value="expired">Đã hết hạn</option>
                  <option value="7">Sắp hết hạn trong 7 ngày</option>
                  <option value="30">Sắp hết hạn trong 30 ngày</option>
                  <option value="valid">Còn hạn trên 30 ngày</option>
                  <option value="none">Chưa có hạn sử dụng</option>
                </select>
              </div>
            </div>

            {/* CHÚ THÍCH MÀU */}
            <div className="flex flex-wrap gap-3 text-xs">
              <span className="flex items-center gap-1.5 text-red-600">
                <span className="h-2.5 w-2.5 rounded-full bg-red-500" />
                Đã hết hạn
              </span>

              <span className="flex items-center gap-1.5 text-orange-600">
                <span className="h-2.5 w-2.5 rounded-full bg-orange-500" />
                Còn 1–7 ngày
              </span>

              <span className="flex items-center gap-1.5 text-amber-600">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                Còn 8–30 ngày
              </span>

              <span className="flex items-center gap-1.5 text-green-600">
                <span className="h-2.5 w-2.5 rounded-full bg-green-500" />
                Còn trên 30 ngày
              </span>
            </div>
          </div>
        </div>

        {/* BẢNG NGUYÊN LIỆU */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1100px] whitespace-nowrap text-left text-sm">
            <thead className="bg-[#faf7f2] text-[#76543d]">
              <tr>
                <th className="px-5 py-4">STT</th>
                <th className="px-5 py-4">Tên nguyên liệu</th>
                <th className="px-5 py-4">Số lượng tồn</th>
                <th className="px-5 py-4">Đơn vị</th>
                <th className="px-5 py-4">Tồn tối thiểu</th>
                <th className="px-5 py-4">Hạn sử dụng</th>
                <th className="px-5 py-4">Trạng thái tồn</th>
                <th className="px-5 py-4 text-center">Thao tác</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#f1ece5]">
              {loading ? (
                <tr>
                  <td colSpan="8" className="py-12 text-center text-gray-400">
                    <FiRefreshCw className="mx-auto mb-2 animate-spin text-2xl" />
                    Đang tải dữ liệu nguyên liệu và hạn sử dụng...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan="8" className="py-12 text-center text-gray-400">
                    <FiPackage className="mx-auto mb-2 text-3xl" />
                    Không tìm thấy nguyên liệu
                  </td>
                </tr>
              ) : (
                paginatedItems.map((item, index) => {
                  const status = getStatus(item);

                  const nearestBatch = (item.cac_lo_con_hang || [])
                    .filter(batch => batch.han_su_dung)
                    .sort((a, b) =>
                      getDateOnly(a.han_su_dung).localeCompare(
                        getDateOnly(b.han_su_dung)
                      )
                    )[0];

                  const expiryStatus = nearestBatch
                    ? getBatchStatus(nearestBatch)
                    : null;

                  return (
                    <tr
                      key={item.id}
                      className="cursor-pointer hover:bg-[#fdfbf8]"
                      onClick={() => loadImportHistory(item)}
                    >
                      <td className="px-5 py-4 text-gray-400">
                        {startIndex + index + 1}
                      </td>

                      <td className="px-5 py-4 font-semibold text-[#5c4033]">
                        {item.ten}
                      </td>

                      <td className="px-5 py-4 font-bold text-[#5c4033]">
                        {formatNumber(item.so_luong_ton)}
                      </td>

                      <td className="px-5 py-4 text-gray-500">
                        {item.don_vi}
                      </td>

                      <td className="px-5 py-4 text-gray-500">
                        {formatNumber(item.ton_toi_thieu)}
                      </td>

                      <td className="px-5 py-4">
                        {item.han_su_dung_gan_nhat ? (
                          <div className="flex flex-col gap-1">
                            <span className="font-semibold text-[#5c4033]">
                              {dateText(item.han_su_dung_gan_nhat)}
                            </span>

                            {expiryStatus && (
                              <span className={`w-fit rounded-full px-2.5 py-1 text-xs font-semibold ${expiryStatus.className}`}>
                                {expiryStatus.label}
                              </span>
                            )}

                            {item.so_lo_het_han > 0 && (
                              <span className="text-xs text-red-600">
                                {item.so_lo_het_han} lô đã hết hạn
                              </span>
                            )}

                            {item.so_lo_sap_het_han > 0 && (
                              <span className="text-xs text-orange-600">
                                {item.so_lo_sap_het_han} lô sắp hết hạn
                              </span>
                            )}
                          </div>
                        ) : item.lich_su_han_su_dung?.length > 0 ? (
                          <span className="text-sm text-gray-400">
                            Không còn lô tồn kho
                          </span>
                        ) : (
                          <span className="text-sm text-gray-400">
                            Chưa có HSD
                          </span>
                        )}
                      </td>

                      <td className="px-5 py-4">
                        <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${status.className}`}>
                          {status.icon}
                          {status.label}
                        </span>
                      </td>

                      <td
                        className="px-5 py-4"
                        onClick={e => e.stopPropagation()}
                      >
                        <div className="flex justify-center gap-2">
                          <button
                            title="Lịch sử nhập và hạn sử dụng"
                            onClick={() => loadImportHistory(item)}
                            className="rounded-lg bg-blue-50 p-2 text-blue-600 hover:bg-blue-100"
                          >
                            <FiEye />
                          </button>

                          <button
                            title="Nhập kho"
                            onClick={() => goToImport(item)}
                            className="rounded-lg bg-green-50 p-2 text-green-600 hover:bg-green-100"
                          >
                            <FiArrowDownCircle />
                          </button>

                          <button
                            title="Xuất kho"
                            disabled={Number(item.so_luong_ton || 0) <= 0}
                            onClick={() => goToExport(item)}
                            className="rounded-lg bg-orange-50 p-2 text-orange-600 hover:bg-orange-100 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <FiArrowUpCircle />
                          </button>

                          <button
                            title="Chỉnh sửa"
                            onClick={() => openEdit(item)}
                            className="rounded-lg bg-amber-50 p-2 text-amber-700 hover:bg-amber-100"
                          >
                            <FiEdit2 />
                          </button>

                          <button
                            title="Ngừng sử dụng"
                            onClick={() => handleDelete(item)}
                            className="rounded-lg bg-red-50 p-2 text-red-600 hover:bg-red-100"
                          >
                            <FiTrash2 />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* FOOTER PHÂN TRANG */}
        <div className="flex flex-col gap-4 border-t border-[#eee5da] bg-[#fdfbf8] px-5 py-4 lg:flex-row lg:items-center lg:justify-between">

          <div className="text-sm text-gray-500">
            Hiển thị{" "}
            <b className="text-[#5c4033]">
              {totalItems === 0 ? 0 : startIndex + 1}
            </b>
            {" "}đến{" "}
            <b className="text-[#5c4033]">
              {endIndex}
            </b>
            {" "}trong tổng số{" "}
            <b className="text-[#5c4033]">
              {totalItems}
            </b>
            {" "}nguyên liệu
          </div>

          <div className="flex flex-wrap items-center gap-3">

            {/* SỐ DÒNG MỖI TRANG */}
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <span className="whitespace-nowrap">
                Hiển thị:
              </span>

              <select
                value={itemsPerPage}
                onChange={e => {
                  setItemsPerPage(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="rounded-lg border border-[#e8ded1] bg-white px-3 py-2 outline-none focus:border-[#a67c52]"
              >
                <option value={5}>5</option>
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
            </div>

            {/* ĐIỀU HƯỚNG TRANG */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                title="Trang đầu"
                disabled={currentPage === 1 || totalItems === 0}
                onClick={() => goToPage(1)}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#e8ded1] bg-white text-[#76543d] hover:bg-[#f5eee5] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <FiChevronsLeft />
              </button>

              <button
                type="button"
                title="Trang trước"
                disabled={currentPage === 1 || totalItems === 0}
                onClick={() => goToPage(currentPage - 1)}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#e8ded1] bg-white text-[#76543d] hover:bg-[#f5eee5] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <FiChevronLeft />
              </button>

              {pageNumbers.map(page => (
                <button
                  key={page}
                  type="button"
                  onClick={() => goToPage(page)}
                  className={`flex h-9 min-w-9 items-center justify-center rounded-lg border px-3 text-sm font-semibold transition ${
                    currentPage === page
                      ? "border-[#5c4033] bg-[#5c4033] text-white"
                      : "border-[#e8ded1] bg-white text-[#76543d] hover:bg-[#f5eee5]"
                  }`}
                >
                  {page}
                </button>
              ))}

              <button
                type="button"
                title="Trang sau"
                disabled={currentPage >= totalPages || totalItems === 0}
                onClick={() => goToPage(currentPage + 1)}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#e8ded1] bg-white text-[#76543d] hover:bg-[#f5eee5] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <FiChevronRight />
              </button>

              <button
                type="button"
                title="Trang cuối"
                disabled={currentPage >= totalPages || totalItems === 0}
                onClick={() => goToPage(totalPages)}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#e8ded1] bg-white text-[#76543d] hover:bg-[#f5eee5] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <FiChevronsRight />
              </button>
            </div>
          </div>

          <div className="text-xs text-gray-400">
            Trang {currentPage}/{totalPages}
          </div>
        </div>

        {/* CHÚ THÍCH */}
        <div className="border-t border-[#eee5da] px-5 py-3 text-xs text-gray-400">
          Bấm vào một dòng để xem chi tiết các lô nhập
        </div>
      </div>

      {/* ========================================
          MODAL
      ======================================== */}

      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-3">
          <div className="max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-2xl bg-white shadow-xl">

            {/* MODAL HEADER */}
            <div className="sticky top-0 z-10 flex items-center justify-between border-b bg-white px-6 py-5">
              <div>
                <h3 className="text-lg font-bold text-[#5c4033]">
                  {modal === "add"
                    ? "Thêm nguyên liệu"
                    : modal === "edit"
                    ? "Chỉnh sửa nguyên liệu"
                    : "Chi tiết và lịch sử nhập"}
                </h3>

                <p className="mt-1 text-xs text-gray-400">
                  Quản lý thông tin nguyên liệu Cơm Việt
                </p>
              </div>

              <button
                onClick={closeModal}
                className="rounded-lg p-2 hover:bg-gray-100"
              >
                <FiX className="text-xl text-gray-500" />
              </button>
            </div>

            {/* ========================================
                CHI TIẾT NGUYÊN LIỆU
            ======================================== */}

            {modal === "detail" ? (
              <div className="space-y-5 p-5 md:p-6">

                <div>
                  <p className="text-sm text-gray-400">
                    Tên nguyên liệu
                  </p>

                  <p className="text-xl font-bold text-[#5c4033]">
                    {selected?.ten}
                  </p>
                </div>

                {/* THỐNG KÊ */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="rounded-xl bg-[#faf7f2] p-4">
                    <p className="text-sm text-gray-500">
                      Số lượng tồn hiện tại
                    </p>

                    <p className="mt-2 text-xl font-bold text-[#5c4033]">
                      {formatNumber(selected?.so_luong_ton)}
                    </p>

                    <p className="text-xs text-gray-400">
                      {selected?.don_vi}
                    </p>
                  </div>

                  <div className="rounded-xl bg-[#faf7f2] p-4">
                    <p className="text-sm text-gray-500">
                      Tồn tối thiểu
                    </p>

                    <p className="mt-2 text-xl font-bold text-[#5c4033]">
                      {formatNumber(selected?.ton_toi_thieu)}
                    </p>

                    <p className="text-xs text-gray-400">
                      {selected?.don_vi}
                    </p>
                  </div>
                </div>

                {/* CẢNH BÁO HẠN SỬ DỤNG */}
                {selected?.so_lo_het_han > 0 && (
                  <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">
                    <FiAlertTriangle className="mt-0.5 shrink-0 text-xl" />

                    <div>
                      <p className="font-semibold">
                        Cảnh báo có lô nguyên liệu đã hết hạn
                      </p>

                      <p className="mt-1 text-sm">
                        Có {selected.so_lo_het_han} lô có ngày hết hạn
                        trước ngày hôm nay. Hãy kiểm tra và xử lý theo
                        quy trình kho.
                      </p>
                    </div>
                  </div>
                )}

                {selected?.so_lo_sap_het_han > 0 && (
                  <div className="flex items-start gap-3 rounded-xl border border-orange-200 bg-orange-50 p-4 text-orange-700">
                    <FiClock className="mt-0.5 shrink-0 text-xl" />

                    <div>
                      <p className="font-semibold">
                        Cảnh báo có lô sắp hết hạn
                      </p>

                      <p className="mt-1 text-sm">
                        Có {selected.so_lo_sap_het_han} lô sẽ hết hạn
                        trong vòng 30 ngày.
                      </p>
                    </div>
                  </div>
                )}

                {/* LỊCH SỬ NHẬP */}
                <div className="rounded-xl border border-[#eee5da] p-4">

                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <h4 className="font-bold text-[#5c4033]">
                      <FiCalendar className="mr-2 inline" />
                      Lịch sử nhập từng lô
                    </h4>

                    <span className="rounded-full bg-[#f5eee5] px-3 py-1 text-xs font-semibold text-[#76543d]">
                      {historySummary.tong_so_lan_nhap} lần nhập
                    </span>
                  </div>

                  {historyLoading ? (
                    <p className="py-8 text-center text-sm text-gray-400">
                      Đang tải lịch sử nhập...
                    </p>
                  ) : historyError ? (
                    <div className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
                      {historyError}
                    </div>
                  ) : history.length === 0 ? (
                    <div className="py-8 text-center">
                      <FiPackage className="mx-auto mb-2 text-3xl text-gray-300" />

                      <p className="text-sm text-gray-400">
                        Chưa có lịch sử nhập nguyên liệu.
                      </p>
                    </div>
                  ) : (
                    <>
                      {/* THỐNG KÊ NHẬP */}
                      <div className="mb-4 grid gap-3 sm:grid-cols-2">
                        <div className="rounded-xl bg-[#f5f1ea] p-3">
                          <p className="text-xs text-[#927d68]">
                            Tổng số lượng qua các lần nhập
                          </p>

                          <p className="mt-1 text-xl font-bold text-[#76543d]">
                            {formatNumber(totalImported)}{" "}
                            {selected?.don_vi}
                          </p>
                        </div>

                        <div className="rounded-xl bg-[#f5f1ea] p-3">
                          <p className="text-xs text-[#927d68]">
                            Số lô nhập
                          </p>

                          <p className="mt-1 text-xl font-bold text-[#76543d]">
                            {historySummary.tong_so_lan_nhap} lô
                          </p>
                        </div>
                      </div>

                      {/* BẢNG LỊCH SỬ */}
                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[1100px] text-sm">
                          <thead className="bg-[#faf7f2] text-[#76543d]">
                            <tr>
                              <th className="p-3 text-left">Lần nhập</th>
                              <th className="p-3 text-left">Mã phiếu</th>
                              <th className="p-3 text-center">Ngày nhập</th>
                              <th className="p-3 text-right">Số lượng nhập</th>
                              <th className="p-3 text-right">Số lượng còn</th>
                              <th className="p-3 text-right">Đơn giá</th>
                              <th className="p-3 text-right">Thành tiền</th>
                              <th className="p-3 text-center">Hạn sử dụng</th>
                              <th className="p-3 text-center">Trạng thái</th>
                            </tr>
                          </thead>

                          <tbody className="divide-y">
                            {history.map((batch, index) => {
                              const status = getBatchStatus(batch);

                              return (
                                <tr
                                  key={batch.chi_tiet_id || index}
                                  className="hover:bg-[#fdfbf8]"
                                >
                                  <td className="p-3">
                                    {index + 1}
                                  </td>

                                  <td className="p-3 font-medium text-[#5c4033]">
                                    {batch.ma_phieu ||
                                      `PN${batch.phieu_nhap_id}`}
                                  </td>

                                  <td className="p-3 text-center text-gray-600">
                                    <span className="inline-flex items-center gap-1">
                                      <FiClock className="text-gray-400" />
                                      {dateText(batch.ngay_nhap)}
                                    </span>
                                  </td>

                                  <td className="p-3 text-right font-semibold">
                                    {formatNumber(batch.so_luong)}{" "}
                                    {selected?.don_vi}
                                  </td>

                                  <td className="p-3 text-right font-semibold">
                                    {formatNumber(batch.so_luong_con)}{" "}
                                    {selected?.don_vi}
                                  </td>

                                  <td className="p-3 text-right">
                                    {formatMoney(batch.don_gia)}
                                  </td>

                                  <td className="p-3 text-right font-semibold text-[#76543d]">
                                    {formatMoney(
                                      batch.thanh_tien ??
                                      Number(batch.so_luong) *
                                      Number(batch.don_gia)
                                    )}
                                  </td>

                                  <td className="p-3 text-center font-medium">
                                    {dateText(batch.han_su_dung)}
                                  </td>

                                  <td className="p-3 text-center">
                                    <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${status.className}`}>
                                      {status.label}
                                    </span>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </>
                  )}
                </div>

                {/* THAO TÁC NHANH */}
                <div className="rounded-xl border border-[#eee5da] bg-[#fdfbf8] p-4">
                  <p className="mb-3 text-sm font-semibold text-[#5c4033]">
                    Thao tác nhanh
                  </p>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => goToImport(selected)}
                      className="flex items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-3 font-semibold text-white hover:bg-green-700"
                    >
                      <FiArrowDownCircle />
                      Nhập kho
                    </button>

                    <button
                      type="button"
                      disabled={
                        Number(selected?.so_luong_ton || 0) <= 0
                      }
                      onClick={() => goToExport(selected)}
                      className="flex items-center justify-center gap-2 rounded-xl bg-amber-600 px-4 py-3 font-semibold text-white hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <FiArrowUpCircle />
                      Xuất kho
                    </button>
                  </div>
                </div>

                <button
                  onClick={closeModal}
                  className="w-full rounded-xl bg-[#5c4033] py-3 text-white hover:bg-[#76543d]"
                >
                  Đóng
                </button>
              </div>
            ) : (

              /* ========================================
                  FORM THÊM / SỬA
              ======================================== */

              <form
                onSubmit={handleSave}
                className="space-y-4 p-6"
              >
                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Tên nguyên liệu *
                  </label>

                  <input
                    required
                    value={form.ten}
                    onChange={e =>
                      setForm({
                        ...form,
                        ten: e.target.value
                      })
                    }
                    placeholder="Ví dụ: Gạo ST25"
                    className="w-full rounded-xl border px-4 py-3 outline-none focus:border-[#a67c52]"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Đơn vị tính *
                  </label>

                  <select
                    required
                    value={form.don_vi}
                    onChange={e =>
                      setForm({
                        ...form,
                        don_vi: e.target.value
                      })
                    }
                    className="w-full rounded-xl border px-4 py-3 outline-none"
                  >
                    <option value="kg">Kilogram (kg)</option>
                    <option value="g">Gram (g)</option>
                    <option value="lít">Lít</option>
                    <option value="ml">Mililit (ml)</option>
                    <option value="chai">Chai</option>
                    <option value="cái">Cái</option>
                    <option value="bó">Bó</option>
                    <option value="con">Con</option>
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Tồn kho tối thiểu *
                  </label>

                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={form.ton_toi_thieu}
                    onChange={e =>
                      setForm({
                        ...form,
                        ton_toi_thieu: e.target.value
                      })
                    }
                    className="w-full rounded-xl border px-4 py-3 outline-none"
                  />
                </div>

                <div className="rounded-xl bg-amber-50 p-3 text-xs leading-relaxed text-amber-800">
                  <FiAlertTriangle className="mr-2 inline" />

                  Hạn sử dụng được quản lý riêng theo từng lần
                  nhập kho. Số lượng tồn chỉ được thay đổi thông
                  qua phiếu nhập và phiếu xuất.
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={closeModal}
                    className="flex-1 rounded-xl border py-3 text-gray-600 hover:bg-gray-50"
                  >
                    Hủy
                  </button>

                  <button
                    disabled={saving}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#5c4033] py-3 text-white hover:bg-[#76543d] disabled:opacity-50"
                  >
                    <FiSave />
                    {saving
                      ? "Đang lưu..."
                      : "Lưu thông tin"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
