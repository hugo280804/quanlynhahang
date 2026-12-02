
import { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import {
  FiSearch,
  FiRefreshCw,
  FiEye,
  FiX,
  FiShoppingBag,
  FiClock,
  FiCheckCircle,
  FiXCircle,
  FiCoffee,
  FiFilter,
  FiChevronLeft,
  FiChevronRight,
  FiCalendar,
  FiMapPin,
  FiUser,
  FiPhone,
  FiFileText,
  FiAlertCircle,
  FiDollarSign,
} from "react-icons/fi";

// =====================================================
// CẤU HÌNH API
// =====================================================

const API_BASE = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/+$/, "");

const ORDER_API = `${API_BASE}/staff/don-hang`;
const PAGE_SIZE = 8;

// =====================================================
// TRẠNG THÁI
// =====================================================

const STATUS_OPTIONS = [
  { value: "", label: "Tất cả trạng thái" },
  { value: "chua_gui", label: "Chưa gửi bếp" },
  { value: "cho_che_bien", label: "Chờ chế biến" },
  { value: "dang_che_bien", label: "Đang chế biến" },
  { value: "hoan_thanh", label: "Hoàn thành" },
  { value: "da_phuc_vu", label: "Đã phục vụ" },
  { value: "da_huy", label: "Đã hủy" },
];

const STATUS_CONFIG = {
  chua_gui: {
    label: "Chưa gửi bếp",
    className: "bg-gray-100 text-gray-700",
    icon: FiClock,
  },
  cho_che_bien: {
    label: "Chờ chế biến",
    className: "bg-amber-100 text-amber-700",
    icon: FiClock,
  },
  dang_che_bien: {
    label: "Đang chế biến",
    className: "bg-blue-100 text-blue-700",
    icon: FiCoffee,
  },
  hoan_thanh: {
    label: "Hoàn thành",
    className: "bg-green-100 text-green-700",
    icon: FiCheckCircle,
  },
  da_phuc_vu: {
    label: "Đã phục vụ",
    className: "bg-emerald-100 text-emerald-700",
    icon: FiCheckCircle,
  },
  da_huy: {
    label: "Đã hủy",
    className: "bg-red-100 text-red-700",
    icon: FiXCircle,
  },
  da_thanh_toan: {
    label: "Đã thanh toán",
    className: "bg-green-100 text-green-700",
    icon: FiCheckCircle,
  },
  chua_thanh_toan: {
    label: "Chưa thanh toán",
    className: "bg-amber-100 text-amber-700",
    icon: FiClock,
  },
  dang_mo: {
    label: "Đang mở",
    className: "bg-green-100 text-green-700",
    icon: FiCheckCircle,
  },
  dong: {
    label: "Đã đóng",
    className: "bg-gray-100 text-gray-700",
    icon: FiXCircle,
  },
};

// =====================================================
// HÀM HỖ TRỢ
// =====================================================

const formatCurrency = (value) => {
  return Number(value || 0).toLocaleString("vi-VN", {
    style: "currency",
    currency: "VND",
  });
};

const parseDateTime = (value) => {
  if (!value) return null;

  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }

  if (typeof value === "string") {
    const normalizedValue = value.trim().replace(" ", "T");
    const date = new Date(normalizedValue);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const formatDate = (value) => {
  if (!value) return "Chưa có thời gian";

  const date = parseDateTime(value);
  if (!date) return String(value);

  return date.toLocaleString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};

const getOrderId = (order) =>
  order?.id ??
  order?.don_hang_id ??
  order?.don_id ??
  order?.ma_don_hang ??
  null;

const getOrderCode = (order) =>
  order?.ma_don_hang ??
  order?.ma_don ??
  order?.ma_don_goi_mon ??
  (getOrderId(order)
    ? `DH${String(getOrderId(order)).padStart(3, "0")}`
    : "—");

const getCustomerName = (order) =>
  order?.ten_khach ??
  order?.ho_ten ??
  order?.ten_khach_hang ??
  order?.khach_hang?.ho_ten ??
  "Khách tại bàn";

const getCustomerPhone = (order) =>
  order?.so_dien_thoai ??
  order?.khach_hang?.so_dien_thoai ??
  "";

const getEmployeeName = (order) =>
  order?.ten_nhan_vien ??
  order?.nhan_vien?.ho_ten ??
  "Chưa xác định";

const getTableName = (order) =>
  order?.ma_ban ??
  order?.ten_ban ??
  order?.ban_an?.ma_ban ??
  order?.ban?.ma_ban ??
  "Chưa xác định";

const getOrderStatus = (order) =>
  order?.trang_thai ??
  order?.trang_thai_don ??
  order?.trang_thai_don_hang ??
  "";

const getOrderTotal = (order) =>
  Number(
    order?.tong_tien ??
    order?.hoa_don?.tong_tien ??
    order?.tong_tien_mon ??
    order?.tam_tinh ??
    0
  );

const getOrderDate = (order) =>
  order?.gio_mo ??
  order?.ngay_tao ??
  order?.thoi_gian_tao ??
  order?.created_at ??
  order?.createdAt ??
  order?.ngay_dat ??
  order?.thoi_gian_dat ??
  order?.thoi_gian ??
  order?.created_at_don ??
  order?.ngay_gio_tao ??
  null;

const getOrderItems = (order) => {
  const items =
    order?.chi_tiet_don_hang ??
    order?.chi_tiet ??
    order?.chi_tiet_goi_mon ??
    order?.mon_an ??
    order?.items ??
    [];

  return Array.isArray(items) ? items : [];
};

const getItemName = (item) =>
  item?.ten_mon ??
  item?.ten_mon_an ??
  item?.mon_an?.ten_mon ??
  item?.ten_combo ??
  item?.combo?.ten_combo ??
  item?.ten ??
  "Món ăn";

const getItemQuantity = (item) =>
  Number(item?.so_luong ?? item?.quantity ?? 1);

const getItemPrice = (item) =>
  Number(
    item?.don_gia ??
    item?.gia_ban ??
    item?.gia ??
    item?.thanh_tien ??
    0
  );

// =====================================================
// COMPONENT TRẠNG THÁI
// =====================================================

function StatusBadge({ status }) {
  const config = STATUS_CONFIG[status] || {
    label: status || "Chưa xác định",
    className: "bg-gray-100 text-gray-600",
    icon: FiAlertCircle,
  };

  const Icon = config.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${config.className}`}
    >
      <Icon size={13} />
      {config.label}
    </span>
  );
}

// =====================================================
// COMPONENT THỐNG KÊ
// =====================================================

function StatCard({ title, value, icon: Icon, description }) {
  return (
    <div className="rounded-2xl border border-[#eee5d9] bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500">{title}</p>
          <p className="mt-2 text-2xl font-bold text-[#5c4033]">
            {value}
          </p>
          <p className="mt-1 text-xs text-gray-400">
            {description}
          </p>
        </div>

        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#f5f1ea] text-[#8b654b]">
          <Icon size={23} />
        </div>
      </div>
    </div>
  );
}

// =====================================================
// COMPONENT CHI TIẾT THANH TOÁN
// =====================================================

function PaymentDetails({ order }) {
  const invoice = order?.hoa_don;

  if (!invoice) {
    return (
      <div className="rounded-xl border border-[#e8ded2] bg-[#fffaf3] p-4">
        <h3 className="mb-4 flex items-center gap-2 font-bold text-lg text-[#5c4033]">
          <FiDollarSign className="text-[#a67c52]" />
          Chi tiết thanh toán
        </h3>

        <div className="flex justify-between gap-3 text-sm">
          <span className="text-gray-600">
            Tổng tiền món tạm tính
          </span>

          <span className="font-bold text-[#6b4b3e]">
            {formatCurrency(
              order?.tam_tinh ?? getOrderTotal(order)
            )}
          </span>
        </div>

        <p className="mt-3 text-xs text-amber-700">
          Đơn hàng chưa có hóa đơn. Khuyến mãi, phụ thu và thuế
          sẽ được cập nhật khi hóa đơn được tạo.
        </p>
      </div>
    );
  }

  const tamTinh = Number(invoice.tam_tinh || 0);
  const tienGiam = Number(invoice.tien_giam || 0);
  const tienPhuThu = Number(invoice.tien_phu_thu || 0);
  const tienThue = Number(invoice.tien_thue || 0);
  const tienCoc = Number(invoice.tien_coc_da_tru || 0);
  const tongTien = Number(invoice.tong_tien || 0);
  const daThanhToan = Number(invoice.da_thanh_toan || 0);
  const conPhaiTra = Math.max(0, tongTien - daThanhToan);

  return (
    <div className="rounded-xl border border-[#e8ded2] bg-[#fffaf3] p-4">
      <h3 className="mb-4 flex items-center gap-2 font-bold text-lg text-[#5c4033]">
        <FiDollarSign className="text-[#a67c52]" />
        Chi tiết thanh toán
      </h3>

      {invoice.ma_hoa_don && (
        <p className="mb-3 text-xs text-gray-500">
          Mã hóa đơn:{" "}
          <span className="font-semibold text-[#8b654b]">
            {invoice.ma_hoa_don}
          </span>
        </p>
      )}

      <div className="space-y-3 text-sm">
        <div className="flex justify-between gap-3">
          <span className="text-gray-600">Tổng tiền món</span>
          <span className="font-medium">
            {formatCurrency(tamTinh)}
          </span>
        </div>

        <div className="flex justify-between gap-3">
          <span className="text-gray-600">Khuyến mãi</span>
          <span className="font-medium text-green-700">
            - {formatCurrency(tienGiam)}
          </span>
        </div>

        <div className="flex justify-between gap-3">
          <span className="text-gray-600">
            Phụ thu
            {invoice.ty_le_phu_thu
              ? ` (${Number(invoice.ty_le_phu_thu)}%)`
              : ""}
          </span>
          <span className="font-medium">
            {formatCurrency(tienPhuThu)}
          </span>
        </div>

        <div className="flex justify-between gap-3">
          <span className="text-gray-600">
            Thuế VAT
            {invoice.ty_le_thue
              ? ` (${Number(invoice.ty_le_thue)}%)`
              : ""}
          </span>
          <span className="font-medium">
            {formatCurrency(tienThue)}
          </span>
        </div>

        <div className="flex justify-between gap-3">
          <span className="text-gray-600">Tiền cọc đã trừ</span>
          <span className="font-medium text-green-700">
            - {formatCurrency(tienCoc)}
          </span>
        </div>
      </div>

      <div className="mt-4 border-t border-[#e8ded2] pt-4">
        <div className="flex justify-between gap-3">
          <span className="font-bold text-[#5c4033]">
            Tổng hóa đơn
          </span>

          <span className="text-xl font-bold text-[#9a673c]">
            {formatCurrency(tongTien)}
          </span>
        </div>

        <div className="mt-3 flex justify-between gap-3 text-sm">
          <span className="text-gray-600">Đã thanh toán</span>

          <span className="font-semibold text-green-700">
            {formatCurrency(daThanhToan)}
          </span>
        </div>

        <div className="mt-2 flex justify-between gap-3 text-sm">
          <span className="text-gray-600">
            Còn phải thanh toán
          </span>

          <span
            className={`font-bold ${
              conPhaiTra > 0 ? "text-red-600" : "text-green-700"
            }`}
          >
            {formatCurrency(conPhaiTra)}
          </span>
        </div>
      </div>
    </div>
  );
}

// =====================================================
// COMPONENT CHÍNH
// =====================================================

export default function DonHang() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");

  const [currentPage, setCurrentPage] = useState(1);

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");

  const getAuthConfig = () => {
    const token = sessionStorage.getItem("token");

    return token
      ? {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      : {};
  };

  // =====================================================
  // LẤY DANH SÁCH ĐƠN HÀNG
  // =====================================================

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await axios.get(
        ORDER_API,
        getAuthConfig()
      );

      if (response.data?.success === false) {
        throw new Error(
          response.data?.message ||
            "Không thể lấy danh sách đơn hàng."
        );
      }

      const result = response.data?.data;

      console.log("DỮ LIỆU ĐƠN HÀNG:", result);

      setOrders(Array.isArray(result) ? result : []);
    } catch (err) {
      console.error("Lỗi lấy đơn hàng:", err);

      setOrders([]);

      if (err.response?.status === 404) {
        setError(
          "Không tìm thấy API đơn hàng. Hãy kiểm tra đường dẫn mount staff router trong server.js."
        );
      } else {
        setError(
          err.response?.data?.message ||
            err.message ||
            "Không thể tải danh sách đơn hàng."
        );
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  // =====================================================
  // LỌC ĐƠN HÀNG
  // =====================================================

  const filteredOrders = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return orders.filter((order) => {
      const orderCode = String(getOrderCode(order)).toLowerCase();
      const customerName = String(getCustomerName(order)).toLowerCase();
      const tableName = String(getTableName(order)).toLowerCase();
      const phone = String(getCustomerPhone(order)).toLowerCase();
      const employeeName = String(getEmployeeName(order)).toLowerCase();

      const matchesSearch =
        !keyword ||
        orderCode.includes(keyword) ||
        customerName.includes(keyword) ||
        tableName.includes(keyword) ||
        phone.includes(keyword) ||
        employeeName.includes(keyword);

      const matchesStatus =
        !statusFilter ||
        getOrderStatus(order) === statusFilter;

      let matchesDate = true;

      if (dateFilter) {
        const orderDate = getOrderDate(order);

        if (orderDate) {
          const date = parseDateTime(orderDate);

          if (date) {
            const localDate = [
              date.getFullYear(),
              String(date.getMonth() + 1).padStart(2, "0"),
              String(date.getDate()).padStart(2, "0"),
            ].join("-");

            matchesDate = localDate === dateFilter;
          } else {
            matchesDate = false;
          }
        } else {
          matchesDate = false;
        }
      }

      return matchesSearch && matchesStatus && matchesDate;
    });
  }, [orders, search, statusFilter, dateFilter]);

  // =====================================================
  // THỐNG KÊ
  // =====================================================

  const statistics = useMemo(() => {
    return {
      total: orders.length,

      waiting: orders.filter((order) =>
        ["chua_gui", "cho_che_bien"].includes(
          getOrderStatus(order)
        )
      ).length,

      processing: orders.filter(
        (order) => getOrderStatus(order) === "dang_che_bien"
      ).length,

      completed: orders.filter((order) =>
        ["hoan_thanh", "da_phuc_vu"].includes(
          getOrderStatus(order)
        )
      ).length,
    };
  }, [orders]);

  // =====================================================
  // PHÂN TRANG
  // =====================================================

  const totalPages = Math.max(
    1,
    Math.ceil(filteredOrders.length / PAGE_SIZE)
  );

  const safePage = Math.min(currentPage, totalPages);

  const paginatedOrders = filteredOrders.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [search, statusFilter, dateFilter]);

  // =====================================================
  // XEM CHI TIẾT ĐƠN HÀNG
  // =====================================================

  const handleViewDetail = async (order) => {
    const id = getOrderId(order);

    setSelectedOrder(null);
    setDetailError("");

    if (!id) {
      setSelectedOrder(order);
      setDetailError("Đơn hàng không có ID hợp lệ.");
      return;
    }

    try {
      setDetailLoading(true);

      const response = await axios.get(
        `${ORDER_API}/${id}`,
        getAuthConfig()
      );

      if (response.data?.success === false) {
        throw new Error(
          response.data?.message ||
            "Không thể lấy chi tiết đơn hàng."
        );
      }

      const detail = response.data?.data || order;

      console.log("CHI TIẾT ĐƠN HÀNG:", detail);

      setSelectedOrder(detail);
    } catch (err) {
      console.error("Lỗi lấy chi tiết đơn hàng:", err);

      setSelectedOrder(order);

      setDetailError(
        err.response?.data?.message ||
          "Không tải được chi tiết từ máy chủ. Đang hiển thị dữ liệu danh sách."
      );
    } finally {
      setDetailLoading(false);
    }
  };

  const closeDetail = () => {
    setSelectedOrder(null);
    setDetailError("");
  };

  const resetFilters = () => {
    setSearch("");
    setStatusFilter("");
    setDateFilter("");
    setCurrentPage(1);
  };

  const detailItems = selectedOrder
    ? getOrderItems(selectedOrder)
    : [];

  // =====================================================
  // GIAO DIỆN
  // =====================================================

  return (
    <div className="min-h-screen bg-[#faf8f4] p-4 md:p-6">
      <div className="mx-auto max-w-[1500px] space-y-6">

        {/* TIÊU ĐỀ */}
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <p className="text-sm font-medium text-[#a67c52]">
              QUẢN LÝ KINH DOANH
            </p>

            <h1 className="mt-1 text-2xl font-bold text-[#5c4033] md:text-3xl">
              Quản lý đơn hàng
            </h1>

            <p className="mt-2 text-sm text-gray-500">
              Theo dõi danh sách đơn gọi món và thông tin chi tiết.
            </p>
          </div>

          <button
            type="button"
            onClick={fetchOrders}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#6b4b3e] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#50372d] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <FiRefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            Làm mới dữ liệu
          </button>
        </div>

        {/* THÔNG BÁO LỖI */}
        {error && (
          <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <FiAlertCircle className="mt-0.5 shrink-0" size={18} />

            <div>
              <p className="font-semibold">
                Không thể tải đơn hàng
              </p>
              <p className="mt-1">{error}</p>
            </div>
          </div>
        )}

        {/* THỐNG KÊ */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Tổng đơn hàng"
            value={statistics.total}
            icon={FiShoppingBag}
            description="Tất cả đơn được ghi nhận"
          />

          <StatCard
            title="Đang chờ"
            value={statistics.waiting}
            icon={FiClock}
            description="Chưa gửi bếp hoặc chờ chế biến"
          />

          <StatCard
            title="Đang chế biến"
            value={statistics.processing}
            icon={FiCoffee}
            description="Các món đang được thực hiện"
          />

          <StatCard
            title="Đã hoàn thành"
            value={statistics.completed}
            icon={FiCheckCircle}
            description="Hoàn thành hoặc đã phục vụ"
          />
        </div>

        {/* BỘ LỌC */}
        <div className="rounded-2xl border border-[#eee5d9] bg-white p-4 shadow-sm md:p-5">
          <div className="mb-4 flex items-center gap-2 text-[#5c4033]">
            <FiFilter size={18} />
            <h2 className="font-semibold">
              Tìm kiếm và lọc đơn hàng
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-[1.5fr_1fr_1fr_auto]">
            <div className="relative">
              <FiSearch
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                size={18}
              />

              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm mã đơn, tên khách, số điện thoại, nhân viên..."
                className="w-full rounded-xl border border-[#e8dfd4] bg-[#fffdfa] py-3 pl-10 pr-4 text-sm outline-none transition focus:border-[#a67c52] focus:ring-2 focus:ring-[#a67c52]/10"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full rounded-xl border border-[#e8dfd4] bg-[#fffdfa] px-3 py-3 text-sm outline-none focus:border-[#a67c52]"
            >
              {STATUS_OPTIONS.map((status) => (
                <option key={status.value} value={status.value}>
                  {status.label}
                </option>
              ))}
            </select>

            <div className="relative">
              <FiCalendar
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                size={17}
              />

              <input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="w-full rounded-xl border border-[#e8dfd4] bg-[#fffdfa] py-3 pl-10 pr-3 text-sm outline-none focus:border-[#a67c52]"
              />
            </div>

            <button
              type="button"
              onClick={resetFilters}
              className="rounded-xl border border-[#e8dfd4] px-4 py-3 text-sm font-medium text-[#765642] transition hover:bg-[#f5f1ea]"
            >
              Xóa bộ lọc
            </button>
          </div>
        </div>

        {/* BẢNG ĐƠN HÀNG */}
        <div className="overflow-hidden rounded-2xl border border-[#eee5d9] bg-white shadow-sm">
          <div className="flex flex-col justify-between gap-2 border-b border-[#eee5d9] p-5 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-bold text-[#5c4033]">
                Danh sách đơn hàng
              </h2>

              <p className="mt-1 text-xs text-gray-500">
                Tìm thấy {filteredOrders.length} đơn hàng
              </p>
            </div>

            <span className="text-xs text-gray-400">
              Hiển thị {paginatedOrders.length} / {filteredOrders.length} đơn
            </span>
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 text-gray-400">
              <FiRefreshCw className="mb-3 animate-spin" size={28} />
              <p className="text-sm">
                Đang tải danh sách đơn hàng...
              </p>
            </div>
          ) : paginatedOrders.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-4 py-20 text-center">
              <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-[#f5f1ea] text-[#a67c52]">
                <FiShoppingBag size={28} />
              </div>

              <p className="font-semibold text-[#5c4033]">
                Không tìm thấy đơn hàng
              </p>

              <p className="mt-1 text-sm text-gray-400">
                Thử thay đổi từ khóa hoặc điều kiện lọc.
              </p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[1050px] text-left text-sm">
                  <thead className="bg-[#f8f5ef] text-xs uppercase text-[#806b5b]">
                    <tr>
                      <th className="px-5 py-4 font-semibold">Mã đơn</th>
                      <th className="px-5 py-4 font-semibold">Khách hàng</th>
                      <th className="px-5 py-4 font-semibold">Nhân viên phục vụ</th>
                      <th className="px-5 py-4 font-semibold">Bàn</th>
                      <th className="px-5 py-4 font-semibold">Thời gian</th>
                      <th className="px-5 py-4 text-right font-semibold">Tổng hóa đơn</th>
                      <th className="px-5 py-4 font-semibold">Trạng thái</th>
                      <th className="px-5 py-4 text-center font-semibold">Thao tác</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-[#f0ebe4]">
                    {paginatedOrders.map((order, index) => {
                      const id = getOrderId(order);

                      return (
                        <tr
                          key={id ?? index}
                          className="transition hover:bg-[#fffdfa]"
                        >
                          <td className="px-5 py-4">
                            <span className="font-bold text-[#8b654b]">
                              {getOrderCode(order)}
                            </span>
                          </td>

                          <td className="px-5 py-4">
                            <p className="font-semibold text-gray-700">
                              {getCustomerName(order)}
                            </p>

                            <p className="mt-1 text-xs text-gray-400">
                              {getCustomerPhone(order) || "Chưa có số điện thoại"}
                            </p>
                          </td>

                          <td className="px-5 py-4">
                            <span className="inline-flex items-center gap-2 text-gray-600">
                              <FiUser size={14} className="shrink-0 text-[#a67c52]" />
                              {getEmployeeName(order)}
                            </span>
                          </td>

                          <td className="px-5 py-4">
                            <span className="inline-flex items-center gap-1.5 text-gray-600">
                              <FiMapPin size={14} className="text-[#a67c52]" />
                              {getTableName(order)}
                            </span>
                          </td>

                          <td className="px-5 py-4 text-gray-500">
                            <span className="inline-flex items-center gap-2 whitespace-nowrap">
                              <FiClock className="shrink-0 text-[#a67c52]" size={14} />
                              {formatDate(getOrderDate(order))}
                            </span>
                          </td>

                          <td className="px-5 py-4 text-right font-bold text-[#6b4b3e]">
                            {formatCurrency(getOrderTotal(order))}
                          </td>

                          <td className="px-5 py-4">
                            <StatusBadge status={getOrderStatus(order)} />
                          </td>

                          <td className="px-5 py-4 text-center">
                            <button
                              type="button"
                              onClick={() => handleViewDetail(order)}
                              className="inline-flex items-center gap-2 rounded-lg border border-[#e8dfd4] px-3 py-2 text-xs font-semibold text-[#765642] transition hover:border-[#a67c52] hover:bg-[#f5f1ea]"
                            >
                              <FiEye size={15} />
                              Chi tiết
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* PHÂN TRANG */}
              <div className="flex flex-col items-center justify-between gap-3 border-t border-[#eee5d9] px-5 py-4 sm:flex-row">
                <p className="text-xs text-gray-500">
                  Trang {safePage} / {totalPages}
                </p>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() =>
                      setCurrentPage((page) => Math.max(1, page - 1))
                    }
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#e8dfd4] text-[#765642] hover:bg-[#f5f1ea] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <FiChevronLeft size={18} />
                  </button>

                  {Array.from(
                    { length: totalPages },
                    (_, index) => index + 1
                  )
                    .filter(
                      (page) =>
                        page === 1 ||
                        page === totalPages ||
                        Math.abs(page - safePage) <= 1
                    )
                    .map((page, index, pages) => (
                      <span key={page} className="flex items-center gap-2">
                        {index > 0 && page - pages[index - 1] > 1 && (
                          <span className="text-gray-400">...</span>
                        )}

                        <button
                          type="button"
                          onClick={() => setCurrentPage(page)}
                          className={`h-9 min-w-9 rounded-lg px-3 text-sm font-semibold ${
                            page === safePage
                              ? "bg-[#6b4b3e] text-white"
                              : "border border-[#e8dfd4] text-[#765642] hover:bg-[#f5f1ea]"
                          }`}
                        >
                          {page}
                        </button>
                      </span>
                    ))}

                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() =>
                      setCurrentPage((page) =>
                        Math.min(totalPages, page + 1)
                      )
                    }
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#e8dfd4] text-[#765642] hover:bg-[#f5f1ea] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <FiChevronRight size={18} />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* =====================================================
          MODAL CHI TIẾT ĐƠN HÀNG
      ===================================================== */}

      {(detailLoading || selectedOrder) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-3 backdrop-blur-[2px] md:p-6"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              closeDetail();
            }
          }}
        >
          <div className="max-h-[92vh] w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-2xl">
            {/* HEADER MODAL */}
            <div className="flex items-center justify-between border-b border-[#eee5d9] bg-[#faf8f4] px-5 py-4 md:px-6">
              <div>
                <h2 className="text-lg font-bold text-[#5c4033]">
                  Chi tiết đơn hàng
                </h2>

                {selectedOrder && (
                  <p className="mt-1 text-sm text-[#a67c52]">
                    {getOrderCode(selectedOrder)}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={closeDetail}
                className="flex h-9 w-9 items-center justify-center rounded-full text-gray-500 transition hover:bg-gray-200"
              >
                <FiX size={20} />
              </button>
            </div>

            {detailLoading ? (
              <div className="flex flex-col items-center justify-center py-24 text-gray-400">
                <FiRefreshCw className="mb-3 animate-spin" size={28} />
                <p className="text-sm">Đang tải chi tiết đơn hàng...</p>
              </div>
            ) : selectedOrder ? (
              <div className="max-h-[calc(92vh-75px)] space-y-5 overflow-y-auto p-5 md:p-6">
                {detailError && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-700">
                    {detailError}
                  </div>
                )}

                {/* THÔNG TIN CHUNG */}
                <div className="grid grid-cols-1 gap-4 rounded-xl bg-[#faf8f4] p-4 sm:grid-cols-2">
                  <div className="flex items-start gap-3">
                    <FiUser className="mt-1 shrink-0 text-[#a67c52]" size={18} />
                    <div>
                      <p className="text-xs text-gray-400">Khách hàng</p>
                      <p className="mt-1 font-semibold text-gray-700">
                        {getCustomerName(selectedOrder)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <FiPhone className="mt-1 shrink-0 text-[#a67c52]" size={18} />
                    <div>
                      <p className="text-xs text-gray-400">Số điện thoại</p>
                      <p className="mt-1 font-semibold text-gray-700">
                        {getCustomerPhone(selectedOrder) || "Chưa có số điện thoại"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <FiUser className="mt-1 shrink-0 text-[#a67c52]" size={18} />
                    <div>
                      <p className="text-xs text-gray-400">Nhân viên phục vụ</p>
                      <p className="mt-1 font-semibold text-gray-700">
                        {getEmployeeName(selectedOrder)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <FiMapPin className="mt-1 shrink-0 text-[#a67c52]" size={18} />
                    <div>
                      <p className="text-xs text-gray-400">Bàn ăn</p>
                      <p className="mt-1 font-semibold text-gray-700">
                        {getTableName(selectedOrder)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <FiCalendar className="mt-1 shrink-0 text-[#a67c52]" size={18} />
                    <div>
                      <p className="text-xs text-gray-400">Thời gian tạo</p>
                      <p className="mt-1 font-semibold text-gray-700">
                        {formatDate(getOrderDate(selectedOrder))}
                      </p>
                    </div>
                  </div>

                  <div className="sm:col-span-2">
                    <p className="mb-2 text-xs text-gray-400">
                      Trạng thái đơn hàng
                    </p>
                    <StatusBadge status={getOrderStatus(selectedOrder)} />
                  </div>
                </div>

                {/* DANH SÁCH MÓN */}
                <div>
                  <div className="mb-3 flex items-center gap-2">
                    <FiFileText className="text-[#a67c52]" size={18} />
                    <h3 className="font-bold text-[#5c4033]">
                      Chi tiết món gọi
                    </h3>
                  </div>

                  {detailItems.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-[#e8dfd4] py-8 text-center text-sm text-gray-400">
                      Backend chưa trả về danh sách món trong đơn hàng.
                    </div>
                  ) : (
                    <div className="overflow-x-auto rounded-xl border border-[#eee5d9]">
                      <table className="w-full min-w-[500px] text-sm">
                        <thead className="bg-[#f8f5ef] text-xs text-[#806b5b]">
                          <tr>
                            <th className="px-4 py-3 text-left">Tên món</th>
                            <th className="px-4 py-3 text-center">Số lượng</th>
                            <th className="px-4 py-3 text-right">Đơn giá</th>
                            <th className="px-4 py-3 text-right">Thành tiền</th>
                          </tr>
                        </thead>

                        <tbody className="divide-y divide-[#f0ebe4]">
                          {detailItems.map((item, index) => (
                            <tr key={item?.id ?? item?.chi_tiet_id ?? index}>
                              <td className="px-4 py-3">
                                <p className="font-medium text-gray-700">
                                  {getItemName(item)}
                                </p>

                                {item?.ghi_chu && (
                                  <p className="mt-1 text-xs text-gray-400">
                                    Ghi chú: {item.ghi_chu}
                                  </p>
                                )}
                              </td>

                              <td className="px-4 py-3 text-center text-gray-600">
                                {getItemQuantity(item)}
                              </td>

                              <td className="px-4 py-3 text-right text-gray-600">
                                {formatCurrency(getItemPrice(item))}
                              </td>

                              <td className="px-4 py-3 text-right font-semibold text-[#6b4b3e]">
                                {formatCurrency(
                                  getItemQuantity(item) * getItemPrice(item)
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* CHI TIẾT THANH TOÁN */}
                <PaymentDetails order={selectedOrder} />

                {/* GHI CHÚ */}
                <div className="rounded-xl border border-[#eee5d9] p-4">
                  <p className="text-xs text-gray-400">
                    Ghi chú đơn hàng
                  </p>

                  <p className="mt-1 text-sm text-gray-700">
                    {selectedOrder?.ghi_chu || "Không có ghi chú"}
                  </p>
                </div>

                {/* ĐÓNG */}
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={closeDetail}
                    className="rounded-xl bg-[#6b4b3e] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#50372d]"
                  >
                    Đóng
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
