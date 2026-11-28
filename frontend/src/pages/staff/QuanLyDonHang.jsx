import { useCallback, useEffect, useMemo, useState } from "react";
import {
  FiSearch,
  FiRefreshCw,
  FiShoppingBag,
  FiClock,
  FiCheckCircle,
  FiChevronRight,
  FiMapPin,
  FiUsers,
  FiClipboard,
  FiCoffee,
  FiAlertCircle,
  FiX,
  FiPackage,
  FiEye,
  FiActivity,
} from "react-icons/fi";
import staffApi from "../../services/staffApi";

const money = (value) =>
  Number(value || 0).toLocaleString("vi-VN") + " ₫";

const STATUSES = [
  { value: "all", label: "Tất cả đơn" },
  { value: "cho_che_bien", label: "Chờ chế biến" },
  { value: "dang_che_bien", label: "Đang chế biến" },
  { value: "hoan_thanh", label: "Hoàn thành" },
  { value: "da_phuc_vu", label: "Đã phục vụ" },
];

const ITEM_STATUSES = [
  {
    value: "cho_che_bien",
    label: "Chờ chế biến",
    className: "bg-amber-50 text-amber-700 ring-amber-200",
    dot: "bg-amber-500",
  },
  {
    value: "dang_che_bien",
    label: "Đang chế biến",
    className: "bg-blue-50 text-blue-700 ring-blue-200",
    dot: "bg-blue-500",
  },
  {
    value: "hoan_thanh",
    label: "Hoàn thành",
    className: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    dot: "bg-emerald-500",
  },
  {
    value: "da_phuc_vu",
    label: "Đã phục vụ",
    className: "bg-stone-100 text-stone-600 ring-stone-200",
    dot: "bg-stone-400",
  },
  {
    value: "da_huy",
    label: "Đã hủy",
    className: "bg-red-50 text-red-700 ring-red-200",
    dot: "bg-red-500",
  },
];

const getItemStatus = (status) =>
  ITEM_STATUSES.find((item) => item.value === status) ||
  ITEM_STATUSES[0];
const getOrderItems = (order) => {
  const goiThem = Array.isArray(order?.chi_tiet)
    ? order.chi_tiet
    : [];

  const datTruoc = Array.isArray(order?.mon_dat_truoc)
    ? order.mon_dat_truoc
    : [];

  return [...goiThem, ...datTruoc];
};

const getOrderProgress = (order) => {
  const items = getOrderItems(order).filter(
    (item) => item.trang_thai !== "da_huy"
  );

  if (!items.length) return 0;

  const completed = items.filter((item) =>
    ["hoan_thanh", "da_phuc_vu"].includes(item.trang_thai)
  ).length;

  return Math.round((completed / items.length) * 100);
};

function StatCard({ icon: Icon, label, value, description, iconClass }) {
  return (
    <div className="rounded-2xl border border-[#e9dfd2] bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-stone-500">{label}</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-[#5c4033]">
            {value}
          </p>
          <p className="mt-2 text-xs text-stone-500">{description}</p>
        </div>

        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${iconClass}`}
        >
          <Icon size={21} />
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status }) {
  const config = getItemStatus(status);

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${config.className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${config.dot}`} />
      {config.label}
    </span>
  );
}

export default function QuanLyDonHang() {
  const [orders, setOrders] = useState([]);
  const [selected, setSelected] = useState(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  const load = useCallback(async (silent = false) => {
    try {
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const response = await staffApi.getOrders();
      const data = response.data?.data || [];

      setOrders(data);

      // Đồng bộ đơn đang xem với dữ liệu mới.
      setSelected((current) => {
        if (!current) return null;

        return (
          data.find((order) => order.id === current.id) || null
        );
      });

      setMessage("");
    } catch (error) {
      setMessage(
        error.response?.data?.message ||
          "Không tải được danh sách đơn hàng."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const openOrder = async (id) => {
    try {
      setMessage("");

      const response = await staffApi.getOrder(id);
      setSelected(response.data?.data || null);
    } catch (error) {
      setMessage(
        error.response?.data?.message ||
          "Không tải được chi tiết đơn hàng."
      );
    }
  };

  useEffect(() => {
    load();
  }, [load]);

  const filteredOrders = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return orders.filter((order) => {
      const matchesSearch =
        !keyword ||
        String(order.ma_don || "").toLowerCase().includes(keyword) ||
        String(order.ma_ban || "").toLowerCase().includes(keyword) ||
        String(order.ten_khu_vuc || "").toLowerCase().includes(keyword);

      const items = order.chi_tiet || [];

      const matchesStatus =
        filter === "all" ||
        items.some((item) => item.trang_thai === filter);

      return matchesSearch && matchesStatus;
    });
  }, [orders, search, filter]);

  const stats = useMemo(() => {
    const allItems = orders.flatMap(
      (order) => order.chi_tiet || []
    );

    return {
      total: orders.length,
      waiting: allItems.filter(
        (item) => item.trang_thai === "cho_che_bien"
      ).length,
      cooking: allItems.filter(
        (item) => item.trang_thai === "dang_che_bien"
      ).length,
      completed: allItems.filter(
        (item) =>
          ["hoan_thanh", "da_phuc_vu"].includes(item.trang_thai)
      ).length,
    };
  }, [orders]);

 const getOrderItems = (order) => {
  return [
    ...(order?.chi_tiet || []),
    ...(order?.mon_dat_truoc || []),
  ];
};

const selectedItems = getOrderItems(selected);

  const activeItems = selectedItems.filter(
    (item) => item.trang_thai !== "da_huy"
  );

  const completedItems = activeItems.filter((item) =>
    ["hoan_thanh", "da_phuc_vu"].includes(item.trang_thai)
  );

  return (
    <main className="min-h-screen bg-[#f5f1ea] px-4 py-6 text-[#5c4033] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1600px] space-y-6">
        {/* Header */}
        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#a67c52]">
              <span className="h-px w-7 bg-[#c8a97e]" />
              CƠM VIỆT · NGHIỆP VỤ PHỤC VỤ
            </div>

            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Quản lý đơn hàng
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-stone-500">
              Theo dõi đơn gọi món, kiểm tra tiến độ chế biến và
              nắm bắt những món đã hoàn thành để phục vụ khách hàng.
            </p>
          </div>

          <button
            type="button"
            onClick={() => load(true)}
            disabled={refreshing}
            className="inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-xl border border-[#dfd2c1] bg-white px-4 py-2.5 text-sm font-semibold text-[#5c4033] shadow-sm transition hover:bg-[#fffaf3] disabled:cursor-not-allowed disabled:opacity-60 sm:self-auto"
          >
            <FiRefreshCw
              size={16}
              className={refreshing ? "animate-spin" : ""}
            />
            Làm mới
          </button>
        </header>

        {/* Notification */}
        {message && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-red-700"
          >
            <FiAlertCircle className="mt-0.5 shrink-0" size={18} />

            <p className="flex-1 text-sm font-medium">{message}</p>

            <button
              type="button"
              onClick={() => setMessage("")}
              aria-label="Đóng thông báo"
              className="rounded-md p-1 transition hover:bg-black/5"
            >
              <FiX size={16} />
            </button>
          </div>
        )}

        {/* Statistics */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            icon={FiShoppingBag}
            label="Tổng đơn hàng"
            value={stats.total}
            description="Đơn hàng trong danh sách"
            iconClass="bg-[#f4eadb] text-[#8b6345]"
          />

          <StatCard
            icon={FiClock}
            label="Chờ chế biến"
            value={stats.waiting}
            description="Món đang chờ nhà bếp"
            iconClass="bg-amber-50 text-amber-600"
          />

          <StatCard
            icon={FiCoffee}
            label="Đang chế biến"
            value={stats.cooking}
            description="Món đang được chuẩn bị"
            iconClass="bg-blue-50 text-blue-600"
          />

          <StatCard
            icon={FiCheckCircle}
            label="Đã hoàn thành"
            value={stats.completed}
            description="Món hoàn thành hoặc đã phục vụ"
            iconClass="bg-emerald-50 text-emerald-600"
          />
        </section>

        {/* Main content */}
        <section className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(320px,0.85fr)_minmax(0,1.45fr)]">
          {/* Order list */}
          <div className="min-w-0 overflow-hidden rounded-2xl border border-[#e9dfd2] bg-white shadow-sm">
            <div className="border-b border-[#eee5da] p-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold">Danh sách đơn</h2>
                  <p className="mt-1 text-xs text-stone-500">
                    Chọn đơn để xem chi tiết
                  </p>
                </div>

                <span className="rounded-lg bg-[#f5f1ea] px-3 py-1.5 text-xs font-bold text-[#8b6345]">
                  {filteredOrders.length} đơn
                </span>
              </div>

              {/* Search */}
              <div className="relative mt-4">
                <FiSearch
                  size={18}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400"
                />

                <input
                  type="text"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Tìm mã đơn, bàn, khu vực..."
                  className="h-11 w-full rounded-xl border border-[#e7ded1] bg-[#fffdf9] pl-10 pr-4 text-sm outline-none transition placeholder:text-stone-400 focus:border-[#b9956a] focus:ring-4 focus:ring-[#c8a97e]/15"
                />
              </div>

              {/* Filters */}
              <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
                {STATUSES.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setFilter(item.value)}
                    className={`shrink-0 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                      filter === item.value
                        ? "bg-[#5c4033] text-white shadow-sm"
                        : "bg-[#f7f3ed] text-stone-600 hover:bg-[#eee4d7]"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="max-h-[760px] overflow-y-auto p-3">
              {loading ? (
                <div className="space-y-3 p-2">
                  {[1, 2, 3].map((item) => (
                    <div
                      key={item}
                      className="h-28 animate-pulse rounded-xl bg-[#f5f1ea]"
                    />
                  ))}
                </div>
              ) : filteredOrders.length === 0 ? (
                <div className="px-5 py-14 text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#f5f1ea] text-[#a67c52]">
                    <FiClipboard size={25} />
                  </div>

                  <h3 className="mt-4 font-semibold">
                    Không tìm thấy đơn
                  </h3>

                  <p className="mt-1 text-sm text-stone-500">
                    Thử thay đổi từ khóa hoặc bộ lọc.
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {filteredOrders.map((order) => {
                    const isSelected = selected?.id === order.id;
                    const progress = getOrderProgress(order);
                    const items = order.chi_tiet || [];

                    const waitingCount = items.filter(
                      (item) => item.trang_thai === "cho_che_bien"
                    ).length;

                    const cookingCount = items.filter(
                      (item) => item.trang_thai === "dang_che_bien"
                    ).length;

                    const readyCount = items.filter(
                      (item) => item.trang_thai === "hoan_thanh"
                    ).length;

                    return (
                      <button
                        key={order.id}
                        type="button"
                        onClick={() => openOrder(order.id)}
                        className={`w-full rounded-xl border p-4 text-left transition ${
                          isSelected
                            ? "border-[#b9956a] bg-[#fbf5eb] shadow-sm ring-1 ring-[#c8a97e]/30"
                            : "border-transparent bg-white hover:border-[#e8d9c5] hover:bg-[#fffdf9]"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex min-w-0 items-center gap-3">
                            <div
                              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                                isSelected
                                  ? "bg-[#5c4033] text-white"
                                  : "bg-[#f2e9dd] text-[#8b6345]"
                              }`}
                            >
                              <FiShoppingBag size={19} />
                            </div>

                            <div className="min-w-0">
                              <p className="truncate font-bold text-[#5c4033]">
                                {order.ma_don || `Đơn #${order.id}`}
                              </p>
                              <p className="mt-1 text-xs text-stone-500">
                                {items.length} món trong đơn
                              </p>
                            </div>
                          </div>

                          <FiChevronRight
                            size={18}
                            className={`mt-1 shrink-0 ${
                              isSelected
                                ? "text-[#8b6345]"
                                : "text-stone-300"
                            }`}
                          />
                        </div>

                        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-stone-500">
                          <span className="inline-flex items-center gap-1.5">
                            <FiMapPin size={14} />
                            Bàn {order.ma_ban || "—"}
                          </span>

                          <span className="inline-flex items-center gap-1.5">
                            <FiUsers size={14} />
                            {order.ten_khu_vuc || "Chưa phân khu"}
                          </span>
                        </div>

                        <div className="mt-4 flex items-center justify-between gap-3">
                          <span className="text-sm font-bold text-[#8b6345]">
                            {money(order.tam_tinh)}
                          </span>

                          <div className="flex flex-wrap justify-end gap-1.5">
                            {waitingCount > 0 && (
                              <span className="rounded-md bg-amber-50 px-2 py-1 text-[10px] font-semibold text-amber-700">
                                {waitingCount} chờ
                              </span>
                            )}

                            {cookingCount > 0 && (
                              <span className="rounded-md bg-blue-50 px-2 py-1 text-[10px] font-semibold text-blue-700">
                                {cookingCount} đang làm
                              </span>
                            )}

                            {readyCount > 0 && (
                              <span className="rounded-md bg-emerald-50 px-2 py-1 text-[10px] font-semibold text-emerald-700">
                                {readyCount} đã xong
                              </span>
                            )}

                            {items.length > 0 &&
                              items.every((item) =>
                                [
                                  "hoan_thanh",
                                  "da_phuc_vu",
                                  "da_huy",
                                ].includes(item.trang_thai)
                              ) && (
                                <span className="rounded-md bg-stone-100 px-2 py-1 text-[10px] font-semibold text-stone-600">
                                  Hoàn tất chế biến
                                </span>
                              )}
                          </div>
                        </div>

                        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#eee7de]">
                          <div
                            className="h-full rounded-full bg-[#b9956a] transition-all duration-300"
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Order detail */}
          <div className="min-w-0 overflow-hidden rounded-2xl border border-[#e9dfd2] bg-white shadow-sm">
            {!selected ? (
              <div className="flex min-h-[460px] flex-col items-center justify-center px-6 py-14 text-center">
                <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-[#f5f1ea] text-[#a67c52]">
                  <FiEye size={34} />
                </div>

                <h2 className="mt-5 text-lg font-bold">
                  Chi tiết đơn hàng
                </h2>

                <p className="mt-2 max-w-sm text-sm leading-6 text-stone-500">
                  Chọn một đơn hàng ở danh sách bên trái để xem
                  thông tin món và theo dõi tiến độ chế biến.
                </p>
              </div>
            ) : (
              <>
                {/* Detail header */}
                <div className="border-b border-[#eee5da] bg-gradient-to-r from-[#fffaf3] to-white p-5 sm:p-6">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-widest text-[#a67c52]">
                        THÔNG TIN ĐƠN HÀNG
                      </p>

                      <h2 className="mt-2 text-xl font-bold">
                        {selected.ma_don || `Đơn #${selected.id}`}
                      </h2>

                      <div className="mt-3 flex flex-wrap gap-3 text-sm text-stone-500">
                        <span className="inline-flex items-center gap-1.5">
                          <FiMapPin size={15} />
                          Bàn {selected.ma_ban || "—"}
                        </span>

                        <span className="inline-flex items-center gap-1.5">
                          <FiUsers size={15} />
                          {selected.ten_khu_vuc || "Chưa phân khu"}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => openOrder(selected.id)}
                      className="inline-flex h-10 items-center justify-center gap-2 self-start rounded-lg border border-[#e3d6c6] bg-white px-3 text-xs font-semibold text-[#79563d] transition hover:bg-[#f8f1e7]"
                    >
                      <FiRefreshCw size={14} />
                      Tải chi tiết
                    </button>
                  </div>

                  <div className="mt-5 grid grid-cols-2 gap-3">
                    <div className="rounded-xl border border-[#eee3d6] bg-white p-3">
                      <p className="text-xs text-stone-500">Số món</p>
                      <p className="mt-1 text-xl font-bold">
                        {selectedItems.length}
                      </p>
                    </div>

                    <div className="rounded-xl border border-[#eee3d6] bg-white p-3">
                      <p className="text-xs text-stone-500">
                        Tiến độ hoàn tất
                      </p>
                      <p className="mt-1 text-xl font-bold text-emerald-700">
                        {getOrderProgress(selected)}%
                      </p>
                    </div>
                  </div>

                  <div className="mt-4">
                    <div className="mb-2 flex justify-between text-xs text-stone-500">
                      <span>Tiến độ chế biến</span>
                      <span>{getOrderProgress(selected)}%</span>
                    </div>

                    <div className="h-2 overflow-hidden rounded-full bg-[#eee7de]">
                      <div
                        className="h-full rounded-full bg-emerald-600 transition-all duration-300"
                        style={{
                          width: `${getOrderProgress(selected)}%`,
                        }}
                      />
                    </div>

                    <p className="mt-2 text-xs text-stone-500">
                      <FiActivity className="mr-1 inline" size={13} />
                      Tiến độ được hiển thị theo trạng thái món do bếp cập nhật.
                    </p>
                  </div>
                </div>

                {/* Items */}
                <div className="p-5 sm:p-6">
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <div>
                      <h3 className="font-bold">Danh sách món ăn</h3>
                      <p className="mt-1 text-xs text-stone-500">
                        Theo dõi tình trạng món trong đơn
                      </p>
                    </div>

                    <span className="rounded-lg bg-[#f5f1ea] px-3 py-1.5 text-xs font-bold text-[#8b6345]">
                      {selectedItems.length} món
                    </span>
                  </div>

                  {selectedItems.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-[#e4d8c8] px-5 py-10 text-center text-sm text-stone-500">
                      Đơn hàng chưa có món ăn.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {selectedItems.map((item, index) => (
                        <article
                          key={item.id}
                          className="rounded-xl border border-[#eee5da] bg-[#fffdf9] p-4"
                        >
                          <div className="flex items-start gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f1e5d5] text-sm font-bold text-[#8b6345]">
                              {String(index + 1).padStart(2, "0")}
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <h4 className="font-bold leading-6 text-[#5c4033]">
                                    {item.ten_mon || "Món ăn"}
                                  </h4>

                                  <p className="mt-1 text-xs text-stone-500">
                                    Số lượng:{" "}
                                    <span className="font-semibold text-stone-700">
                                      {item.so_luong}
                                    </span>
                                  </p>
                                </div>

                                <StatusBadge status={item.trang_thai} />
                              </div>

                              <div className="mt-3 rounded-lg bg-[#f7f2eb] px-3 py-2.5">
                                <p className="text-[11px] font-semibold uppercase tracking-wide text-stone-500">
                                  Ghi chú món
                                </p>
                                <p className="mt-1 break-words text-sm text-stone-700">
                                  {item.ghi_chu || "Không có ghi chú"}
                                </p>
                              </div>

                              {item.trang_thai === "hoan_thanh" && (
                                <div className="mt-3 flex items-center gap-2 rounded-lg border border-emerald-100 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
                                  <FiCheckCircle size={15} />
                                  Món đã hoàn thành, có thể mang ra phục vụ.
                                </div>
                              )}

                              {item.trang_thai === "dang_che_bien" && (
                                <div className="mt-3 flex items-center gap-2 rounded-lg border border-blue-100 bg-blue-50 px-3 py-2 text-xs font-medium text-blue-800">
                                  <FiCoffee size={15} />
                                  Nhà bếp đang chế biến món này.
                                </div>
                              )}

                              {item.trang_thai === "cho_che_bien" && (
                                <div className="mt-3 flex items-center gap-2 rounded-lg border border-amber-100 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
                                  <FiClock size={15} />
                                  Món đang chờ nhà bếp tiếp nhận.
                                </div>
                              )}
                            </div>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </div>

                {/* Summary footer */}
                <div className="border-t border-[#eee5da] bg-[#fffaf3] p-5 sm:p-6">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm text-stone-500">
                        Tổng tạm tính
                      </p>
                      <p className="mt-1 text-2xl font-bold text-[#5c4033]">
                        {money(selected.tam_tinh)}
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="text-xs text-stone-500">
                        Món hoàn tất
                      </p>
                      <p className="mt-1 text-lg font-bold text-emerald-700">
                        {completedItems.length}/{activeItems.length}
                      </p>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
