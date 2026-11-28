
import { useEffect, useMemo, useState } from "react";
import {
  FiAlertCircle,
  FiChevronDown,
  FiEdit2,
  FiPackage,
  FiPlus,
  FiRefreshCw,
  FiSearch,
  FiTrash2,
  FiX,
  FiLayers,
  FiClock,
} from "react-icons/fi";

import { api, fmt } from "../../../services/khoNguyenLieuService";
import { useKho, Toast } from "./useKho.jsx";
import KhoNav from "./KhoNav.jsx";

const EMPTY = { ten: "", don_vi: "kg", ton_toi_thieu: "0" };
const PAGE = 20;

const inputCls =
  "w-full rounded-xl border border-[#e6dbce] bg-white px-3.5 py-2.5 text-sm text-[#4c392e] outline-none transition placeholder:text-[#b1a397] focus:border-[#a67c52] focus:ring-2 focus:ring-[#c8a97e]/20";

// Lấy ngày theo định dạng YYYY-MM-DD, tránh sai lệch múi giờ
const getDateString = (value) => {
  if (!value) return "";

  if (value instanceof Date) {
    const y = value.getFullYear();
    const m = String(value.getMonth() + 1).padStart(2, "0");
    const d = String(value.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  return String(value).slice(0, 10);
};

const getToday = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

const formatDate = (value) => {
  const date = getDateString(value);
  if (!date) return "Chưa có HSD";

  const [y, m, d] = date.split("-");
  return `${d}/${m}/${y}`;
};

const getDaysLeft = (date) => {
  if (!date) return null;

  const today = getToday();
  const start = new Date(`${today}T00:00:00`);
  const end = new Date(`${date}T00:00:00`);

  return Math.ceil((end - start) / 86400000);
};

const getExpiryStatus = (han) => {
  const date = getDateString(han);

  if (!date) {
    return {
      label: "Chưa có HSD",
      className: "bg-gray-100 text-gray-600",
    };
  }

  const days = getDaysLeft(date);

  if (days < 0) {
    return {
      label: "Đã hết hạn",
      className: "bg-red-100 text-red-700",
    };
  }

  if (days <= 7) {
    return {
      label: "Sắp hết hạn",
      className: "bg-orange-100 text-orange-700",
    };
  }

  return {
    label: "Còn hạn",
    className: "bg-green-100 text-green-700",
  };
};

const getStockStatus = (lot, threshold) => {
  const quantity = Number(lot.so_luong_con || 0);

  if (quantity <= 0) {
    return {
      label: "Đã hết hàng",
      className: "bg-gray-100 text-gray-600",
    };
  }

  if (quantity <= threshold) {
    return {
      label: "Sắp hết hàng",
      className: "bg-red-100 text-red-700",
    };
  }

  return {
    label: "Còn hàng",
    className: "bg-green-100 text-green-700",
  };
};

const getApiList = (response) => {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.data?.data)) return response.data.data;
  return [];
};

export default function NguyenLieu() {
  const { nl = [], mon = [], reload, notify, toast } = useKho();

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("tat_ca");
  const [limit, setLimit] = useState(PAGE);
  const [loading, setLoading] = useState(false);

  const [lots, setLots] = useState([]);
  const [loadingLots, setLoadingLots] = useState(false);
  const [expandedId, setExpandedId] = useState(null);

  const [modal, setModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Lấy danh sách lô từ các phiếu nhập
  const loadLots = async () => {
    try {
      setLoadingLots(true);

      const response = await api.get("/phieu-nhap");
      const receipts = getApiList(response);

      const allLots = [];

      receipts.forEach((receipt) => {
        (receipt.items || []).forEach((item) => {
          // Chỉ đưa vào danh sách những chi tiết đã có lô
          if (!item.lo_id) return;

          allLots.push({
            lo_id: item.lo_id,
            nguyen_lieu_id: Number(item.nguyen_lieu_id),
            ten: item.nguyen_lieu_ten || item.ten || "",
            don_vi: item.don_vi || "",
            so_lo: item.so_lo || `Lô #${item.lo_id}`,
            ngay_san_xuat: item.ngay_san_xuat,
            han_su_dung: item.han_su_dung,
            so_luong_nhap: Number(item.so_luong_nhap || 0),
            so_luong_con:
              item.so_luong_con == null
                ? 0
                : Number(item.so_luong_con),
          });
        });
      });

      setLots(allLots);
    } catch (err) {
      console.error("Lỗi tải danh sách lô:", err);
      notify(
        err.response?.data?.message ||
          "Không thể tải danh sách lô nguyên liệu.",
        false
      );
    } finally {
      setLoadingLots(false);
    }
  };

  useEffect(() => {
    loadLots();
  }, []);

  // Gom các lô theo nguyên liệu
const lotsByIngredient = useMemo(() => {
  const grouped = {};

  lots
    .filter((lot) => Number(lot.so_luong_con) > 0)
    .forEach((lot) => {
      const id = Number(lot.nguyen_lieu_id);

      if (!grouped[id]) grouped[id] = [];

      grouped[id].push(lot);
    });

  return grouped;
}, [lots]);
  // id nguyên liệu -> danh sách món đang sử dụng
  const dishesByIngredient = useMemo(() => {
    const map = {};

    mon.forEach((m) => {
      (Array.isArray(m.dinh_muc) ? m.dinh_muc : []).forEach((d) => {
        const id = Number(d.nguyen_lieu_id);
        (map[id] = map[id] || []).push(m.ten);
      });
    });

    return map;
  }, [mon]);

  // Tính số lô sắp hết hàng và số nguyên liệu có lô sắp hết
  const ingredientStatus = useMemo(() => {
    const result = {};

    nl.forEach((ingredient) => {
      const ingredientId = Number(ingredient.id);
      const ingredientLots = lotsByIngredient[ingredientId] || [];

      const activeLots = ingredientLots.filter(
        (lot) => Number(lot.so_luong_con || 0) > 0
      );

      // Chia mức tồn tối thiểu của nguyên liệu cho số lô còn hàng
      const min = Number(ingredient.ton_toi_thieu || 0);
      const threshold =
        activeLots.length > 0 ? min / activeLots.length : min;

      const lowLots = ingredientLots.filter((lot) => {
        const quantity = Number(lot.so_luong_con || 0);

        return quantity > 0 && quantity <= threshold;
      });

      const expiredLots = ingredientLots.filter((lot) => {
        const date = getDateString(lot.han_su_dung);
        return date && date < getToday();
      });

      const nearExpiryLots = ingredientLots.filter((lot) => {
        const date = getDateString(lot.han_su_dung);
        if (!date) return false;

        const days = getDaysLeft(date);
        return days >= 0 && days <= 7;
      });

      result[ingredientId] = {
        lots: ingredientLots,
        lowLots,
        expiredLots,
        nearExpiryLots,
        threshold,
        hasLow: lowLots.length > 0,
      };
    });

    return result;
  }, [nl, lotsByIngredient]);

  const lowIngredientCount = useMemo(
    () =>
      nl.filter(
        (ingredient) =>
          ingredientStatus[Number(ingredient.id)]?.hasLow
      ).length,
    [nl, ingredientStatus]
  );

  const lowLotCount = useMemo(
    () =>
      Object.values(ingredientStatus).reduce(
        (total, item) => total + item.lowLots.length,
        0
      ),
    [ingredientStatus]
  );

  const expiredLotCount = useMemo(
    () =>
      Object.values(ingredientStatus).reduce(
        (total, item) => total + item.expiredLots.length,
        0
      ),
    [ingredientStatus]
  );

  const nearExpiryLotCount = useMemo(
    () =>
      Object.values(ingredientStatus).reduce(
        (total, item) => total + item.nearExpiryLots.length,
        0
      ),
    [ingredientStatus]
  );

  // Lọc theo nguyên liệu có lô sắp hết hoặc không có lô sắp hết
  const filtered = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return nl
      .filter((ingredient) => {
        if (
          keyword &&
          !String(ingredient.ten || "")
            .toLowerCase()
            .includes(keyword)
        ) {
          return false;
        }

        const status =
          ingredientStatus[Number(ingredient.id)];

        if (filter === "sap_het") return status?.hasLow;
        if (filter === "du_hang") return !status?.hasLow;

        return true;
      })
      .sort((a, b) => {
        const aLow = ingredientStatus[Number(a.id)]?.hasLow ? 1 : 0;
        const bLow = ingredientStatus[Number(b.id)]?.hasLow ? 1 : 0;

        return bLow - aLow;
      });
  }, [nl, search, filter, ingredientStatus]);

  const visible = filtered.slice(0, limit);

  const FILTERS = [
    ["tat_ca", "Tất cả", nl.length],
    ["sap_het", "Có lô sắp hết", lowIngredientCount],
    ["du_hang", "Không có lô sắp hết", nl.length - lowIngredientCount],
  ];

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY);
    setError("");
    setModal(true);
  };

  const openEdit = (x) => {
    setEditingId(x.id);

    setForm({
      ten: x.ten || "",
      don_vi: x.don_vi || "kg",
      ton_toi_thieu: String(x.ton_toi_thieu ?? 0),
    });

    setError("");
    setModal(true);
  };

  const closeModal = () => {
    if (!saving) setModal(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const body = {
      ten: form.ten.trim(),
      don_vi: form.don_vi.trim(),
      ton_toi_thieu: Number(form.ton_toi_thieu || 0),
    };

    if (!body.ten || !body.don_vi) {
      return setError("Nhập tên và đơn vị tính.");
    }

    if (
      !Number.isFinite(body.ton_toi_thieu) ||
      body.ton_toi_thieu < 0
    ) {
      return setError("Tồn tối thiểu phải là số từ 0 trở lên.");
    }

    try {
      setSaving(true);
      setError("");

      if (editingId) {
        await api.put(`/nguyen-lieu/${editingId}`, body);
        notify("Đã cập nhật nguyên liệu.");
      } else {
        await api.post("/nguyen-lieu", body);
        notify("Đã thêm nguyên liệu.");
      }

      setModal(false);
      await Promise.all([reload(), loadLots()]);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Không thể lưu nguyên liệu."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (x) => {
    if (!window.confirm(`Ngừng sử dụng "${x.ten}"?`)) return;

    try {
      await api.del(`/nguyen-lieu/${x.id}`);
      notify("Đã ngừng sử dụng nguyên liệu.");
      await reload();
    } catch (err) {
      notify(
        err.response?.data?.message ||
          err.message ||
          "Không thể ngừng sử dụng.",
        false
      );
    }
  };

  const handleReload = async () => {
    setLoading(true);

    try {
      await Promise.all([reload(), loadLots()]);
    } finally {
      setLoading(false);
    }
  };

  const toggleExpand = (id) => {
    setExpandedId((current) =>
      Number(current) === Number(id) ? null : id
    );
  };

  return (
    <div className="min-h-screen bg-[#f8f5f0] p-4 md:p-6">
      <div className="mx-auto max-w-5xl space-y-5">
        {/* Tiêu đề */}
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold text-[#5c4033]">
              Nguyên liệu
            </h1>

            <p className="mt-1 text-sm text-[#938171]">
              Quản lý danh mục nguyên liệu, tổng tồn kho và theo dõi
              tình trạng từng lô.
            </p>
          </div>

          <div className="flex gap-2">
            <button
              onClick={handleReload}
              disabled={loading || loadingLots}
              title="Làm mới"
              className="rounded-xl border border-[#e5d9cc] bg-white px-3.5 py-2.5 text-[#755540] hover:bg-[#f5eee5] disabled:opacity-50"
            >
              <FiRefreshCw
                className={
                  loading || loadingLots ? "animate-spin" : ""
                }
              />
            </button>

            <button
              onClick={openCreate}
              className="flex items-center gap-2 rounded-xl bg-[#5c4033] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#73513e]"
            >
              <FiPlus size={18} />
              Thêm nguyên liệu
            </button>
          </div>
        </div>

        <KhoNav />
        <Toast toast={toast} />

        {/* Thống kê cảnh báo theo lô */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4">
            <div className="flex items-center gap-2 text-sm font-medium text-red-700">
              <FiAlertCircle />
              Lô sắp hết hàng
            </div>

            <p className="mt-2 text-2xl font-bold text-red-700">
              {lowLotCount}
            </p>

            <p className="mt-1 text-xs text-red-600">
              Thuộc {lowIngredientCount} nguyên liệu
            </p>
          </div>

          <div className="rounded-2xl border border-orange-200 bg-orange-50 p-4">
            <div className="flex items-center gap-2 text-sm font-medium text-orange-700">
              <FiClock />
              Lô sắp hết hạn
            </div>

            <p className="mt-2 text-2xl font-bold text-orange-700">
              {nearExpiryLotCount}
            </p>

            <p className="mt-1 text-xs text-orange-600">
              Còn hạn sử dụng từ 0 đến 7 ngày
            </p>
          </div>

          <div className="rounded-2xl border border-red-200 bg-white p-4">
            <div className="flex items-center gap-2 text-sm font-medium text-red-700">
              <FiAlertCircle />
              Lô đã hết hạn
            </div>

            <p className="mt-2 text-2xl font-bold text-red-700">
              {expiredLotCount}
            </p>

            <p className="mt-1 text-xs text-[#9b8a7b]">
              Cần kiểm tra và xử lý
            </p>
          </div>
        </div>

        {/* Cảnh báo */}
        {(lowLotCount > 0 ||
          expiredLotCount > 0 ||
          nearExpiryLotCount > 0) && (
          <div className="space-y-2">
            {lowLotCount > 0 && (
              <button
                onClick={() => setFilter("sap_het")}
                className="flex w-full items-center gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-left text-sm text-red-700 hover:bg-red-100"
              >
                <FiAlertCircle className="shrink-0" />
                <span>
                  Có <strong>{lowLotCount} lô</strong> sắp hết hàng
                  thuộc <strong>{lowIngredientCount} nguyên liệu</strong>.
                  Bấm để xem chi tiết.
                </span>
              </button>
            )}

            {expiredLotCount > 0 && (
              <div className="flex items-center gap-3 rounded-xl border border-red-200 bg-white px-4 py-3 text-sm text-red-700">
                <FiAlertCircle className="shrink-0" />
                Có <strong>{expiredLotCount} lô đã hết hạn</strong>.
                Hãy kiểm tra và xử lý.
              </div>
            )}

            {nearExpiryLotCount > 0 && (
              <div className="flex items-center gap-3 rounded-xl border border-orange-200 bg-orange-50 px-4 py-3 text-sm text-orange-700">
                <FiClock className="shrink-0" />
                Có <strong>{nearExpiryLotCount} lô sắp hết hạn</strong>.
              </div>
            )}
          </div>
        )}

        {/* Danh sách nguyên liệu */}
        <div className="overflow-hidden rounded-2xl border border-[#eae0d5] bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-[#f0e7de] p-4 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-wrap gap-2">
              {FILTERS.map(([key, label, count]) => (
                <button
                  key={key}
                  onClick={() => {
                    setFilter(key);
                    setLimit(PAGE);
                  }}
                  className={`rounded-full border px-3.5 py-1.5 text-sm font-semibold transition ${
                    filter === key
                      ? "border-[#5c4033] bg-[#5c4033] text-white"
                      : "border-[#e6dbce] bg-white text-[#755540] hover:bg-[#f5f1ea]"
                  }`}
                >
                  {label} <span className="opacity-70">{count}</span>
                </button>
              ))}
            </div>

            <div className="relative md:w-64">
              <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#a28e7c]" />

              <input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setLimit(PAGE);
                }}
                placeholder="Tìm tên nguyên liệu"
                className={`${inputCls} pl-10`}
              />
            </div>
          </div>

          {visible.length === 0 ? (
            <div className="px-5 py-14 text-center">
              <FiPackage className="mx-auto text-3xl text-[#c8b49d]" />

              <p className="mt-3 font-semibold text-[#5c4033]">
                {search || filter !== "tat_ca"
                  ? "Không có nguyên liệu phù hợp"
                  : "Chưa có nguyên liệu"}
              </p>

              <button
                onClick={openCreate}
                className="mt-3 text-sm font-semibold text-[#8b6748] hover:underline"
              >
                Thêm nguyên liệu mới
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[#f1e9e0]">
              {visible.map((x) => {
                const id = Number(x.id);
                const ton = Number(x.so_luong_ton || 0);
                const min = Number(x.ton_toi_thieu || 0);
                const dishes = dishesByIngredient[id] || [];
                const status = ingredientStatus[id] || {
                  lots: [],
                  lowLots: [],
                  expiredLots: [],
                  nearExpiryLots: [],
                  threshold: min,
                  hasLow: false,
                };

                const ingredientLots = status.lots;
                const isExpanded = Number(expandedId) === id;

                return (
                  <li key={x.id}>
                    {/* Dòng tổng quan nguyên liệu */}
                    <div className="flex items-center gap-3 px-4 py-4 hover:bg-[#fdfbf8] sm:gap-4 sm:px-5">
                      <button
                        type="button"
                        onClick={() => toggleExpand(id)}
                        title="Xem các lô nguyên liệu"
                        className="shrink-0 rounded-lg p-2 text-[#8b6748] hover:bg-[#f4ede4]"
                      >
                        <FiChevronDown
                          className={`transition-transform ${
                            isExpanded ? "rotate-180" : ""
                          }`}
                          size={19}
                        />
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-semibold text-[#5c4033]">
                            {x.ten}
                          </p>

                          {status.hasLow && (
                            <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-700">
                              Có lô sắp hết
                            </span>
                          )}

                          {status.expiredLots.length > 0 && (
                            <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-700">
                              Có lô hết hạn
                            </span>
                          )}

                          {status.nearExpiryLots.length > 0 && (
                            <span className="rounded-full bg-orange-100 px-2.5 py-0.5 text-xs font-semibold text-orange-700">
                              Có lô sắp hết hạn
                            </span>
                          )}
                        </div>

                        <p className="mt-1 text-xs text-[#9b8a7b]">
                          Tồn tối thiểu {min} {x.don_vi}
                          {x.gia_nhap
                            ? ` · Giá nhập gần nhất ${fmt(
                                Number(x.gia_nhap)
                              )}đ/${x.don_vi}`
                            : ""}
                        </p>

                        <p className="mt-0.5 truncate text-xs text-[#9b8a7b]">
                          {dishes.length > 0
                            ? `Dùng cho: ${dishes
                                .slice(0, 3)
                                .join(", ")}${
                                dishes.length > 3
                                  ? ` +${dishes.length - 3} món`
                                  : ""
                              }`
                            : "Chưa dùng trong món nào"}
                        </p>

                        <div className="mt-1 flex flex-wrap gap-3 text-xs text-[#9b8a7b]">
                          <span>
                            {ingredientLots.length} lô
                          </span>

                          {status.lowLots.length > 0 && (
                            <span className="text-red-600">
                              {status.lowLots.length} lô sắp hết
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="shrink-0 text-right">
                        <p className="text-lg font-bold text-[#5c4033]">
                          {ton}
                        </p>
                        <p className="text-xs text-[#9b8a7b]">
                          {x.don_vi} tổng tồn
                        </p>
                      </div>

                      <div className="flex shrink-0 gap-0.5">
                        <button
                          title="Sửa"
                          onClick={() => openEdit(x)}
                          className="rounded-lg p-2.5 text-[#8c7969] hover:bg-[#f4ede4] hover:text-[#5c4033]"
                        >
                          <FiEdit2 size={17} />
                        </button>

                        <button
                          title="Ngừng sử dụng"
                          onClick={() => handleDelete(x)}
                          className="rounded-lg p-2.5 text-[#b66c5e] hover:bg-red-50 hover:text-red-700"
                        >
                          <FiTrash2 size={17} />
                        </button>
                      </div>
                    </div>

                    {/* Chi tiết các lô */}
                    {isExpanded && (
                      <div className="border-t border-[#eee4d8] bg-[#fcfaf7] px-4 py-4 sm:px-6">
                        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 font-semibold text-[#5c4033]">
                            <FiLayers />
                            Danh sách lô: {x.ten}
                          </div>

                          <span className="text-xs text-[#9b8a7b]">
                            {ingredientLots.length} lô
                          </span>
                        </div>

                        {loadingLots ? (
                          <div className="py-6 text-center text-sm text-[#9b8a7b]">
                            <FiRefreshCw className="mx-auto mb-2 animate-spin" />
                            Đang tải danh sách lô...
                          </div>
                        ) : ingredientLots.length === 0 ? (
                          <div className="rounded-xl border border-dashed border-[#dfd1c1] bg-white px-4 py-8 text-center">
                            <FiPackage className="mx-auto text-2xl text-[#c8b49d]" />

                            <p className="mt-2 text-sm font-medium text-[#755540]">
                              Nguyên liệu này chưa có lô nhập kho.
                            </p>
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {ingredientLots.map((lot) => {
                              const activeLots = ingredientLots.filter(
                                (item) =>
                                  Number(item.so_luong_con || 0) > 0
                              );

                              const threshold =
                                activeLots.length > 0
                                  ? min / activeLots.length
                                  : min;

                              const stockStatus = getStockStatus(
                                lot,
                                threshold
                              );

                              const expiryStatus = getExpiryStatus(
                                lot.han_su_dung
                              );

                              const quantity = Number(
                                lot.so_luong_con || 0
                              );

                              return (
                                <div
                                  key={lot.lo_id}
                                  className="rounded-xl border border-[#eadfd3] bg-white p-3.5 sm:p-4"
                                >
                                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                                    <div className="min-w-0">
                                      <p className="font-semibold text-[#5c4033]">
                                        {lot.so_lo}
                                      </p>

                                      <div className="mt-2 flex flex-wrap gap-2">
                                        <span
                                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${stockStatus.className}`}
                                        >
                                          {stockStatus.label}
                                        </span>

                                        <span
                                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${expiryStatus.className}`}
                                        >
                                          {expiryStatus.label}
                                        </span>
                                      </div>
                                    </div>

                                    <div className="text-left sm:text-right">
                                      <p
                                        className={`text-lg font-bold ${
                                          quantity <= 0
                                            ? "text-gray-500"
                                            : quantity <= threshold
                                            ? "text-red-600"
                                            : "text-[#5c4033]"
                                        }`}
                                      >
                                        {quantity} {x.don_vi}
                                      </p>

                                      <p className="text-xs text-[#9b8a7b]">
                                        Số lượng còn
                                      </p>
                                    </div>
                                  </div>

                                  <div className="mt-3 grid grid-cols-2 gap-3 border-t border-[#f0e7de] pt-3 text-xs sm:grid-cols-3">
                                    <div>
                                      <p className="text-[#9b8a7b]">
                                        Số lượng nhập
                                      </p>
                                      <p className="mt-1 font-semibold text-[#5c4033]">
                                        {lot.so_luong_nhap} {x.don_vi}
                                      </p>
                                    </div>

                                    <div>
                                      <p className="text-[#9b8a7b]">
                                        Ngày sản xuất
                                      </p>
                                      <p className="mt-1 font-semibold text-[#5c4033]">
                                        {formatDate(lot.ngay_san_xuat)}
                                      </p>
                                    </div>

                                    <div className="col-span-2 sm:col-span-1">
                                      <p className="text-[#9b8a7b]">
                                        Hạn sử dụng
                                      </p>
                                      <p className="mt-1 font-semibold text-[#5c4033]">
                                        {formatDate(lot.han_su_dung)}
                                      </p>
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        <p className="mt-3 text-xs text-[#9b8a7b]">
                          Ngưỡng cảnh báo mỗi lô được tính bằng tồn tối
                          thiểu của nguyên liệu chia cho số lô còn hàng.
                          Trạng thái hạn sử dụng được tính riêng theo
                          từng lô.
                        </p>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}

          <div className="flex items-center justify-between border-t border-[#f0e7de] px-5 py-3 text-sm text-[#928170]">
            <span>
              Hiển thị {visible.length} / {filtered.length} nguyên liệu
            </span>

            {filtered.length > limit && (
              <button
                onClick={() => setLimit((current) => current + PAGE)}
                className="font-semibold text-[#8b6748] hover:underline"
              >
                Xem thêm
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Hộp thoại thêm / sửa */}
      {modal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#30241e]/50 p-4 backdrop-blur-sm"
          onMouseDown={(e) =>
            e.target === e.currentTarget && closeModal()
          }
        >
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-md overflow-hidden rounded-2xl bg-[#fffdf9] shadow-2xl"
          >
            <div className="flex items-center justify-between bg-[#5c4033] px-5 py-4 text-white">
              <h2 className="font-bold">
                {editingId ? "Sửa nguyên liệu" : "Thêm nguyên liệu"}
              </h2>

              <button
                type="button"
                onClick={closeModal}
                className="rounded-lg p-1.5 hover:bg-white/10"
                aria-label="Đóng"
              >
                <FiX size={20} />
              </button>
            </div>

            <div className="space-y-4 p-5">
              {error && (
                <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  <FiAlertCircle className="mt-0.5 shrink-0" />
                  {error}
                </div>
              )}

              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-[#5c4033]">
                  Tên nguyên liệu
                </span>

                <input
                  autoFocus
                  value={form.ten}
                  onChange={(e) =>
                    setForm({ ...form, ten: e.target.value })
                  }
                  placeholder="VD: Gạo ST25"
                  className={inputCls}
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-[#5c4033]">
                    Đơn vị tính
                  </span>

                  <input
                    list="don-vi-goi-y"
                    value={form.don_vi}
                    onChange={(e) =>
                      setForm({ ...form, don_vi: e.target.value })
                    }
                    className={inputCls}
                  />

                  <datalist id="don-vi-goi-y">
                    {[
                      "kg",
                      "g",
                      "lít",
                      "ml",
                      "chai",
                      "gói",
                      "hộp",
                      "quả",
                      "cái",
                    ].map((unit) => (
                      <option key={unit} value={unit} />
                    ))}
                  </datalist>
                </label>

                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-[#5c4033]">
                    Tồn tối thiểu
                  </span>

                  <input
                    type="number"
                    min="0"
                    step="any"
                    inputMode="decimal"
                    value={form.ton_toi_thieu}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        ton_toi_thieu: e.target.value,
                      })
                    }
                    className={inputCls}
                  />
                </label>
              </div>

              <p className="text-xs text-[#9b8a7b]">
                Tồn tối thiểu được dùng để tính ngưỡng cảnh báo cho
                từng lô. Tổng tồn kho vẫn được quản lý qua phiếu nhập
                và phiếu xuất.
              </p>
            </div>

            <div className="flex justify-end gap-3 border-t border-[#eee4d8] px-5 py-4">
              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                className="rounded-xl border border-[#e5d9cc] px-5 py-2.5 text-sm font-semibold text-[#755540] hover:bg-[#f8f4ee]"
              >
                Hủy
              </button>

              <button
                type="submit"
                disabled={saving}
                className="flex items-center gap-2 rounded-xl bg-[#5c4033] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#73513e] disabled:opacity-60"
              >
                {saving && <FiRefreshCw className="animate-spin" />}
                {saving ? "Đang lưu..." : "Lưu"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
