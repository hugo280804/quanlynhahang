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
  FiTrash2,
} from "react-icons/fi";

// =====================================================
// 1. CẤU HÌNH API VÀ PHÂN TRANG
// =====================================================

const API_BASE = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/+$/, "");

const ORDER_API = `${API_BASE}/staff/don-hang`;
const PAGE_SIZE = 8;

// =====================================================
// 2. CẤU HÌNH TRẠNG THÁI ĐƠN HÀNG
// =====================================================

// Danh sách trạng thái dùng trong bộ lọc
const STATUS_OPTIONS = [
  { value: "", label: "Tất cả trạng thái" },
  { value: "chua_gui", label: "Chưa gửi bếp" },
  { value: "cho_che_bien", label: "Chờ chế biến" },
  { value: "dang_che_bien", label: "Đang chế biến" },
  { value: "hoan_thanh", label: "Hoàn thành" },
  { value: "da_phuc_vu", label: "Đã phục vụ" },
  { value: "da_huy", label: "Đã hủy" },
  { value: "da_thanh_toan", label: "Đã thanh toán" },
];

// Cấu hình nhãn, màu sắc và biểu tượng của từng trạng thái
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
// 3. HÀM TIỆN ÍCH ĐỊNH DẠNG
// =====================================================

// Định dạng số tiền theo đơn vị VND
const formatCurrency = (value) => {
  return Number(value || 0).toLocaleString("vi-VN", {
    style: "currency",
    currency: "VND",
  });
};

// Chuyển dữ liệu ngày giờ thành đối tượng Date hợp lệ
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

// Định dạng ngày giờ hiển thị trên giao diện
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

// =====================================================
// 4. HÀM LẤY VÀ CHUẨN HÓA THÔNG TIN ĐƠN HÀNG
// =====================================================

// Lấy ID đơn hàng từ các trường dữ liệu có thể có
const getOrderId = (order) =>
  order?.id ??
  order?.don_hang_id ??
  order?.don_id ??
  order?.ma_don_hang ??
  null;

// Kiểm tra ID đơn hàng có hợp lệ hay không
const isValidOrderId = (id) => {
  if (id === null || id === undefined || id === "") {
    return false;
  }

  const numericId = Number(id);

  return (
    Number.isSafeInteger(numericId) &&
    numericId > 0
  );
};

// Chuẩn hóa trạng thái về chữ thường
const normalizeStatus = (status) =>
  String(status || "").trim().toLowerCase();

// Lấy mã đơn hàng để hiển thị
const getOrderCode = (order) =>
  order?.ma_don_hang ??
  order?.ma_don ??
  order?.ma_don_goi_mon ??
  (getOrderId(order)
    ? `DH${String(getOrderId(order)).padStart(3, "0")}`
    : "—");

// Lấy tên khách hàng
const getCustomerName = (order) =>
  order?.ten_khach ??
  order?.ho_ten ??
  order?.ten_khach_hang ??
  order?.khach_hang?.ho_ten ??
  "Khách tại bàn";

// Lấy số điện thoại khách hàng
const getCustomerPhone = (order) =>
  order?.so_dien_thoai ??
  order?.khach_hang?.so_dien_thoai ??
  "";

// Lấy tên nhân viên phục vụ
const getEmployeeName = (order) =>
  order?.ten_nhan_vien ??
  order?.nhan_vien?.ho_ten ??
  "Chưa xác định";

// Lấy tên hoặc mã bàn
const getTableName = (order) =>
  order?.ma_ban ??
  order?.ten_ban ??
  order?.ban_an?.ma_ban ??
  order?.ban?.ma_ban ??
  "Chưa xác định";

// Lấy trạng thái đơn hàng
const getOrderStatus = (order) =>
  order?.trang_thai ??
  order?.trang_thai_don ??
  order?.trang_thai_don_hang ??
  "";

// Lấy tổng tiền đơn hàng
const getOrderTotal = (order) =>
  Number(
    order?.tong_tien ??
      order?.hoa_don?.tong_tien ??
      order?.tong_tien_mon ??
      order?.tam_tinh ??
      0
  );

// Lấy thời gian tạo đơn hàng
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

// Lấy danh sách món ăn trong đơn hàng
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

// Lấy tên món ăn hoặc combo
const getItemName = (item) =>
  item?.ten_mon ??
  item?.ten_mon_an ??
  item?.mon_an?.ten_mon ??
  item?.ten_combo ??
  item?.combo?.ten_combo ??
  item?.ten ??
  "Món ăn";

// Lấy số lượng món
const getItemQuantity = (item) =>
  Number(item?.so_luong ?? item?.quantity ?? 1);

// Lấy đơn giá món
const getItemPrice = (item) =>
  Number(
    item?.don_gia ??
      item?.gia_ban ??
      item?.gia ??
      item?.thanh_tien ??
      0
  );

// =====================================================
// 5. KIỂM TRA ĐIỀU KIỆN XÓA ĐƠN HÀNG
// =====================================================

// Chỉ cho phép chọn đơn đã hủy hoặc đã thanh toán
// Đồng thời đơn hàng phải có ID hợp lệ
const isDeletableOrder = (order) => {
  const status = normalizeStatus(getOrderStatus(order));
  const id = getOrderId(order);

  return (
    ["da_huy", "da_thanh_toan"].includes(status) &&
    isValidOrderId(id)
  );
};

// =====================================================
// 6. COMPONENT HIỂN THỊ TRẠNG THÁI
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
// 7. COMPONENT THẺ THỐNG KÊ
// =====================================================

function StatCard({ title, value, icon: Icon, description }) {
  return (
    <div className="rounded-2xl border border-[#eee5d9] bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500">
            {title}
          </p>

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
// 8. COMPONENT CHI TIẾT THANH TOÁN
// =====================================================

function PaymentDetails({ order }) {
  const invoice = order?.hoa_don;

  // Trường hợp đơn hàng chưa có hóa đơn
  if (!invoice) {
    return (
      <div className="rounded-xl border border-[#e8ded2] bg-[#fffaf3] p-4">
        <h3 className="mb-4 flex items-center gap-2 text-lg font-bold text-[#5c4033]">
          <FiDollarSign className="text-[#a67c52]" />
          Chi tiết thanh toán
        </h3>

        <div className="flex justify-between gap-3 text-sm">
          <span className="text-gray-600">
            Tổng tiền món tạm tính
          </span>

          <span className="font-bold text-[#6b4b3e]">
            {formatCurrency(order?.tam_tinh ?? getOrderTotal(order))}
          </span>
        </div>

        <p className="mt-3 text-xs text-amber-700">
          Đơn hàng chưa có hóa đơn. Khuyến mãi, phụ thu và thuế sẽ
          được cập nhật khi hóa đơn được tạo.
        </p>
      </div>
    );
  }

  // Lấy các khoản tiền từ hóa đơn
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
      <h3 className="mb-4 flex items-center gap-2 text-lg font-bold text-[#5c4033]">
        <FiDollarSign className="text-[#a67c52]" />
        Chi tiết thanh toán
      </h3>

      {/* Mã hóa đơn */}
      {invoice.ma_hoa_don && (
        <p className="mb-3 text-xs text-gray-500">
          Mã hóa đơn:{" "}
          <span className="font-semibold text-[#8b654b]">
            {invoice.ma_hoa_don}
          </span>
        </p>
      )}

      {/* Các khoản cấu thành hóa đơn */}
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

      {/* Tổng kết thanh toán */}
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
// 9. COMPONENT CHÍNH QUẢN LÝ ĐƠN HÀNG
// =====================================================

export default function DonHang() {
  // ---------------------------------------------------
  // 9.1. KHAI BÁO STATE
  // ---------------------------------------------------

  // Danh sách và trạng thái tải dữ liệu
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Bộ lọc đơn hàng
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");

  // Phân trang
  const [currentPage, setCurrentPage] = useState(1);

  // Chi tiết đơn hàng
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");

  // Chọn và xóa nhiều đơn hàng
  const [selectedOrderIds, setSelectedOrderIds] = useState([]);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteMessage, setDeleteMessage] = useState(null);

  // ---------------------------------------------------
  // 9.2. CẤU HÌNH XÁC THỰC API
  // ---------------------------------------------------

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

  // ---------------------------------------------------
  // 9.3. LẤY DANH SÁCH ĐƠN HÀNG
  // ---------------------------------------------------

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

  // Tự động tải dữ liệu khi component được khởi tạo
  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  // ---------------------------------------------------
  // 9.4. LỌC ĐƠN HÀNG
  // ---------------------------------------------------

  const filteredOrders = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return orders.filter((order) => {
      const orderCode = String(getOrderCode(order)).toLowerCase();
      const customerName = String(getCustomerName(order)).toLowerCase();
      const tableName = String(getTableName(order)).toLowerCase();
      const phone = String(getCustomerPhone(order)).toLowerCase();
      const employeeName = String(getEmployeeName(order)).toLowerCase();

      // Kiểm tra từ khóa tìm kiếm
      const matchesSearch =
        !keyword ||
        orderCode.includes(keyword) ||
        customerName.includes(keyword) ||
        tableName.includes(keyword) ||
        phone.includes(keyword) ||
        employeeName.includes(keyword);

      // Kiểm tra trạng thái
      const matchesStatus =
        !statusFilter || getOrderStatus(order) === statusFilter;

      // Kiểm tra ngày tạo đơn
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

  // ---------------------------------------------------
  // 9.5. THỐNG KÊ ĐƠN HÀNG
  // ---------------------------------------------------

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

  // ---------------------------------------------------
  // 9.6. PHÂN TRANG
  // ---------------------------------------------------

  const totalPages = Math.max(
    1,
    Math.ceil(filteredOrders.length / PAGE_SIZE)
  );

  const safePage = Math.min(currentPage, totalPages);

  const paginatedOrders = filteredOrders.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  // Đưa về trang đầu khi thay đổi điều kiện lọc
  useEffect(() => {
    setCurrentPage(1);
  }, [search, statusFilter, dateFilter]);

  // ---------------------------------------------------
  // 9.7. XỬ LÝ CHỌN NHIỀU ĐƠN HÀNG
  // ---------------------------------------------------

  // Lấy ID các đơn đủ điều kiện xóa trên trang hiện tại
  const selectablePageIds = useMemo(() => {
    return paginatedOrders
      .filter((order) => isDeletableOrder(order))
      .map((order) => String(getOrderId(order)));
  }, [paginatedOrders]);

  // Kiểm tra đã chọn toàn bộ đơn đủ điều kiện trên trang chưa
  const isAllPageSelected =
    selectablePageIds.length > 0 &&
    selectablePageIds.every((id) =>
      selectedOrderIds.includes(id)
    );

  // Kiểm tra có chọn một phần đơn trên trang hay không
  const isSomePageSelected =
    selectablePageIds.some((id) =>
      selectedOrderIds.includes(id)
    );

  // Chọn hoặc bỏ chọn một đơn hàng
  const handleSelectOrder = (id) => {
    if (!isValidOrderId(id) || deleteLoading) {
      return;
    }

    const normalizedId = String(Number(id));

    setSelectedOrderIds((prev) =>
      prev.includes(normalizedId)
        ? prev.filter((item) => item !== normalizedId)
        : [...prev, normalizedId]
    );
  };

  // Chọn hoặc bỏ chọn tất cả đơn đủ điều kiện trên trang
  const handleSelectAllOrders = () => {
    if (deleteLoading || selectablePageIds.length === 0) {
      return;
    }

    if (isAllPageSelected) {
      setSelectedOrderIds((prev) =>
        prev.filter((id) => !selectablePageIds.includes(id))
      );
    } else {
      setSelectedOrderIds((prev) =>
        [...new Set([...prev, ...selectablePageIds])]
      );
    }
  };

  // Bỏ chọn toàn bộ đơn hàng
  const handleClearSelection = () => {
    if (deleteLoading) return;

    setSelectedOrderIds([]);
  };

  // ---------------------------------------------------
  // 9.8. XỬ LÝ XÓA NHIỀU ĐƠN HÀNG
  // ---------------------------------------------------

  const handleDeleteMany = async () => {
    if (selectedOrderIds.length === 0 || deleteLoading) {
      return;
    }

    // Xác nhận trước khi thực hiện xóa
    const confirmed = window.confirm(
      `Bạn có chắc chắn muốn xóa ${selectedOrderIds.length} đơn hàng đã chọn không?\n\n` +
        "Chỉ những đơn đủ điều kiện mới được xóa. Các đơn có dữ liệu liên kết hoặc lịch sử sẽ được giữ nguyên."
    );

    if (!confirmed) return;

    try {
      setDeleteLoading(true);
      setDeleteMessage(null);

      // Chuẩn hóa danh sách ID trước khi gửi API
      const ids = selectedOrderIds
        .map(Number)
        .filter(
          (id) => Number.isSafeInteger(id) && id > 0
        );

      if (ids.length === 0) {
        throw new Error("Không có ID đơn hàng hợp lệ để xóa.");
      }

      const authConfig = getAuthConfig();

      // Gửi yêu cầu xóa nhiều đơn hàng
      const response = await axios.delete(
        `${ORDER_API}/xoa-nhieu`,
        {
          ...authConfig,
          headers: {
            ...authConfig.headers,
            "Content-Type": "application/json",
          },
          data: { ids },
        }
      );

      const result = response.data?.data;

      if (!result || !Array.isArray(result.ketQua)) {
        throw new Error(
          response.data?.message ||
            "Máy chủ không trả về kết quả xóa hợp lệ."
        );
      }

      // Lọc các đơn thực sự xóa thành công
      const deletedIds = result.ketQua
        .filter((item) => item.success)
        .map((item) => String(item.id));

      const failedResults = result.ketQua.filter(
        (item) => !item.success
      );

      // Cập nhật danh sách, chỉ loại bỏ đơn xóa thành công
      if (deletedIds.length > 0) {
        setOrders((prev) =>
          prev.filter(
            (order) =>
              !deletedIds.includes(String(getOrderId(order)))
          )
        );
      }

      // Bỏ chọn các đơn đã được xử lý
      const processedIds = ids.map(String);

      setSelectedOrderIds((prev) =>
        prev.filter((id) => !processedIds.includes(id))
      );

      // Đóng modal nếu đơn đang xem đã bị xóa
      if (
        selectedOrder &&
        deletedIds.includes(String(getOrderId(selectedOrder)))
      ) {
        setSelectedOrder(null);
        setDetailError("");
      }

      // Xác định loại thông báo theo kết quả xóa
      setDeleteMessage({
        type:
          deletedIds.length === result.ketQua.length
            ? "success"
            : deletedIds.length > 0
              ? "warning"
              : "error",
        daXoa: deletedIds.length,
        thatBai: failedResults.length,
        ketQua: result.ketQua,
      });
    } catch (err) {
      console.error("Lỗi xóa nhiều đơn hàng:", err);

      setDeleteMessage({
        type: "error",
        message:
          err.response?.data?.message ||
          err.message ||
          "Không thể xóa các đơn hàng đã chọn.",
      });
    } finally {
      setDeleteLoading(false);
    }
  };

  // ---------------------------------------------------
  // 9.9. XEM CHI TIẾT ĐƠN HÀNG
  // ---------------------------------------------------

  const handleViewDetail = async (order) => {
    const id = getOrderId(order);

    setSelectedOrder(null);
    setDetailError("");

    // Kiểm tra ID trước khi gọi API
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

      // Nếu API lỗi, sử dụng dữ liệu có sẵn trong danh sách
      setSelectedOrder(order);

      setDetailError(
        err.response?.data?.message ||
          "Không tải được chi tiết từ máy chủ. Đang hiển thị dữ liệu danh sách."
      );
    } finally {
      setDetailLoading(false);
    }
  };

  // Đóng modal chi tiết đơn hàng
  const closeDetail = () => {
    setSelectedOrder(null);
    setDetailError("");
  };

  // ---------------------------------------------------
  // 9.10. ĐẶT LẠI BỘ LỌC
  // ---------------------------------------------------

  const resetFilters = () => {
    setSearch("");
    setStatusFilter("");
    setDateFilter("");
    setCurrentPage(1);
  };

  // Danh sách món của đơn hàng đang xem
  const detailItems = selectedOrder
    ? getOrderItems(selectedOrder)
    : [];

  // =====================================================
  // 10. GIAO DIỆN CHÍNH
  // =====================================================

  return (
    <div className="min-h-screen bg-[#faf8f4] p-4 md:p-6">
      <div className="mx-auto max-w-[1500px] space-y-6">

        {/* 10.1. TIÊU ĐỀ VÀ NÚT LÀM MỚI */}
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
            disabled={loading || deleteLoading}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#6b4b3e] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#50372d] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <FiRefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            Làm mới dữ liệu
          </button>
        </div>

        {/* 10.2. THÔNG BÁO LỖI TẢI DỮ LIỆU */}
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

        {/* 10.3. CÁC THẺ THỐNG KÊ */}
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

        {/* 10.4. BỘ LỌC VÀ TÌM KIẾM */}
        <div className="rounded-2xl border border-[#eee5d9] bg-white p-4 shadow-sm md:p-5">
          <div className="mb-4 flex items-center gap-2 text-[#5c4033]">
            <FiFilter size={18} />

            <h2 className="font-semibold">
              Tìm kiếm và lọc đơn hàng
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-[1.5fr_1fr_1fr_auto]">
            {/* Tìm kiếm theo thông tin đơn hàng */}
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

            {/* Lọc theo trạng thái */}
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

            {/* Lọc theo ngày */}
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

            {/* Xóa điều kiện lọc */}
            <button
              type="button"
              onClick={resetFilters}
              className="rounded-xl border border-[#e8dfd4] px-4 py-3 text-sm font-medium text-[#765642] transition hover:bg-[#f5f1ea]"
            >
              Xóa bộ lọc
            </button>
          </div>
        </div>

        {/* 10.5. THÔNG BÁO KẾT QUẢ XÓA NHIỀU */}
        {deleteMessage && (
          <div
            className={`rounded-xl border p-4 ${
              deleteMessage.type === "success"
                ? "border-green-200 bg-green-50"
                : deleteMessage.type === "warning"
                  ? "border-amber-200 bg-amber-50"
                  : "border-red-200 bg-red-50"
            }`}
          >
            <div className="flex items-start gap-3">
              {deleteMessage.type === "success" ? (
                <FiCheckCircle
                  className="mt-0.5 shrink-0 text-green-600"
                  size={20}
                />
              ) : deleteMessage.type === "warning" ? (
                <FiAlertCircle
                  className="mt-0.5 shrink-0 text-amber-600"
                  size={20}
                />
              ) : (
                <FiXCircle
                  className="mt-0.5 shrink-0 text-red-600"
                  size={20}
                />
              )}

              <div className="min-w-0 flex-1">
                <p
                  className={`font-semibold ${
                    deleteMessage.type === "success"
                      ? "text-green-800"
                      : deleteMessage.type === "warning"
                        ? "text-amber-800"
                        : "text-red-800"
                  }`}
                >
                  {deleteMessage.message ||
                    `Đã xóa ${deleteMessage.daXoa} đơn hàng; ${deleteMessage.thatBai} đơn không thể xóa.`}
                </p>

                {/* Hiển thị kết quả chi tiết từng đơn */}
                {deleteMessage.ketQua?.length > 0 && (
                  <div className="mt-3 space-y-2">
                    {deleteMessage.ketQua.map((item, index) => (
                      <div
                        key={`${item.id}-${index}`}
                        className="flex flex-col gap-1 text-sm sm:flex-row sm:items-center sm:justify-between"
                      >
                        <span className="font-medium text-gray-700">
                          {item.ma_don || `Đơn hàng #${item.id}`}
                        </span>

                        <span
                          className={
                            item.success
                              ? "text-green-700"
                              : "text-red-700"
                          }
                        >
                          {item.success
                            ? "Đã xóa thành công"
                            : item.message || "Không đủ điều kiện xóa"}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Đóng thông báo */}
              <button
                type="button"
                onClick={() => setDeleteMessage(null)}
                className="shrink-0 rounded-lg p-1 text-gray-500 transition hover:bg-black/5"
                aria-label="Đóng thông báo"
              >
                <FiX size={18} />
              </button>
            </div>
          </div>
        )}

        {/* 10.6. DANH SÁCH ĐƠN HÀNG */}
        <div className="overflow-hidden rounded-2xl border border-[#eee5d9] bg-white shadow-sm">

          {/* Tiêu đề danh sách */}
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

          {/* 10.7. THANH THAO TÁC CHỌN NHIỀU */}
          {selectedOrderIds.length > 0 && (
            <div className="flex flex-wrap items-center gap-3 border-b border-[#eadfce] bg-[#fffaf3] p-4">
              <span className="text-sm font-semibold text-[#5c4033]">
                Đã chọn {selectedOrderIds.length} đơn hàng
              </span>

              {/* Xóa các đơn đã chọn */}
              <button
                type="button"
                onClick={handleDeleteMany}
                disabled={deleteLoading}
                className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <FiTrash2 />

                {deleteLoading ? "Đang xóa..." : "Xóa đã chọn"}
              </button>

              {/* Bỏ chọn các đơn */}
              <button
                type="button"
                onClick={handleClearSelection}
                disabled={deleteLoading}
                className="rounded-lg border border-[#d8c6b2] bg-white px-4 py-2 text-sm font-medium text-[#5c4033] hover:bg-[#f5f1ea]"
              >
                Bỏ chọn tất cả
              </button>
            </div>
          )}

          {/* 10.8. TRẠNG THÁI TẢI VÀ DANH SÁCH */}
          {loading ? (
            // Đang tải dữ liệu
            <div className="flex flex-col items-center justify-center py-20 text-gray-400">
              <FiRefreshCw className="mb-3 animate-spin" size={28} />

              <p className="text-sm">
                Đang tải danh sách đơn hàng...
              </p>
            </div>
          ) : paginatedOrders.length === 0 ? (
            // Không có đơn hàng phù hợp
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
              {/* 10.9. BẢNG HIỂN THỊ ĐƠN HÀNG */}
              <div className="overflow-x-auto">
                <table className="w-full min-w-[1150px] text-left text-sm">
                  <thead className="bg-[#f8f5ef] text-xs uppercase text-[#806b5b]">
                    <tr>
                      {/* Checkbox chọn tất cả */}
                      <th className="w-12 px-4 py-4 text-center">
                        <input
                          type="checkbox"
                          checked={isAllPageSelected}
                          ref={(element) => {
                            if (element) {
                              element.indeterminate =
                                isSomePageSelected && !isAllPageSelected;
                            }
                          }}
                          onChange={handleSelectAllOrders}
                          disabled={
                            selectablePageIds.length === 0 ||
                            deleteLoading
                          }
                          title="Chọn tất cả đơn đã hủy hoặc đã thanh toán trên trang này"
                          aria-label="Chọn tất cả đơn đủ điều kiện trên trang này"
                          className="h-4 w-4 cursor-pointer rounded border-gray-300 accent-[#8b654b] disabled:cursor-not-allowed disabled:opacity-40"
                        />
                      </th>

                      <th className="px-5 py-4 font-semibold">
                        Mã đơn
                      </th>

                      <th className="px-5 py-4 font-semibold">
                        Khách hàng
                      </th>

                      <th className="px-5 py-4 font-semibold">
                        Nhân viên phục vụ
                      </th>

                      <th className="px-5 py-4 font-semibold">
                        Bàn
                      </th>

                      <th className="px-5 py-4 font-semibold">
                        Thời gian
                      </th>

                      <th className="px-5 py-4 text-right font-semibold">
                        Tổng hóa đơn
                      </th>

                      <th className="px-5 py-4 font-semibold">
                        Trạng thái
                      </th>

                      <th className="px-5 py-4 text-center font-semibold">
                        Thao tác
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-[#f0ebe4]">
                    {paginatedOrders.map((order, index) => {
                      const id = getOrderId(order);

                      const status = normalizeStatus(
                        getOrderStatus(order)
                      );

                      const isSelectable = isDeletableOrder(order);

                      const normalizedId = isValidOrderId(id)
                        ? String(Number(id))
                        : "";

                      const isSelected =
                        isSelectable &&
                        selectedOrderIds.includes(normalizedId);

                      return (
                        <tr
                          key={id ?? index}
                          className={`transition ${
                            isSelected
                              ? "bg-[#fff8ed]"
                              : "hover:bg-[#fffdfa]"
                          }`}
                        >
                          {/* Checkbox chọn từng đơn */}
                          <td className="px-4 py-4 text-center">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => handleSelectOrder(id)}
                              disabled={!isSelectable || deleteLoading}
                              title={
                                isSelectable
                                  ? "Chọn đơn hàng này"
                                  : "Chỉ có thể chọn đơn đã hủy hoặc đã thanh toán có ID hợp lệ"
                              }
                              aria-label={`Chọn ${getOrderCode(order)}`}
                              className="h-4 w-4 cursor-pointer rounded border-gray-300 accent-[#8b654b] disabled:cursor-not-allowed disabled:opacity-30"
                            />
                          </td>

                          {/* Mã đơn hàng */}
                          <td className="px-5 py-4">
                            <span className="font-bold text-[#8b654b]">
                              {getOrderCode(order)}
                            </span>
                          </td>

                          {/* Thông tin khách hàng */}
                          <td className="px-5 py-4">
                            <p className="font-semibold text-gray-700">
                              {getCustomerName(order)}
                            </p>

                            <p className="mt-1 text-xs text-gray-400">
                              {getCustomerPhone(order) ||
                                "Chưa có số điện thoại"}
                            </p>
                          </td>

                          {/* Nhân viên phục vụ */}
                          <td className="px-5 py-4">
                            <span className="inline-flex items-center gap-2 text-gray-600">
                              <FiUser
                                size={14}
                                className="shrink-0 text-[#a67c52]"
                              />

                              {getEmployeeName(order)}
                            </span>
                          </td>

                          {/* Bàn ăn */}
                          <td className="px-5 py-4">
                            <span className="inline-flex items-center gap-1.5 text-gray-600">
                              <FiMapPin
                                size={14}
                                className="text-[#a67c52]"
                              />

                              {getTableName(order)}
                            </span>
                          </td>

                          {/* Thời gian tạo đơn */}
                          <td className="px-5 py-4 text-gray-500">
                            <span className="inline-flex items-center gap-2 whitespace-nowrap">
                              <FiClock
                                className="shrink-0 text-[#a67c52]"
                                size={14}
                              />

                              {formatDate(getOrderDate(order))}
                            </span>
                          </td>

                          {/* Tổng tiền đơn hàng */}
                          <td className="px-5 py-4 text-right font-bold text-[#6b4b3e]">
                            {formatCurrency(getOrderTotal(order))}
                          </td>

                          {/* Trạng thái đơn hàng */}
                          <td className="px-5 py-4">
                            <StatusBadge status={status} />
                          </td>

                          {/* Nút xem chi tiết */}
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

              {/* 10.10. GHI CHÚ VỀ ĐIỀU KIỆN XÓA */}
              <div className="border-t border-[#eee5d9] bg-[#fffdfa] px-5 py-3">
                <p className="text-xs text-gray-500">
                  <span className="font-semibold text-[#8b654b]">
                    Lưu ý:
                  </span>{" "}
                  Checkbox chỉ khả dụng với đơn hàng có trạng thái{" "}
                  <span className="font-semibold text-[#8b654b]">
                    Đã hủy
                  </span>{" "}
                  hoặc{" "}
                  <span className="font-semibold text-[#8b654b]">
                    Đã thanh toán
                  </span>
                  , đồng thời phải có ID hợp lệ. Đơn hàng còn dữ liệu liên kết
                  không thể xóa để đảm bảo an toàn dữ liệu.
                </p>
              </div>

              {/* 10.11. ĐIỀU HƯỚNG PHÂN TRANG */}
              <div className="flex flex-col items-center justify-between gap-3 border-t border-[#eee5d9] px-5 py-4 sm:flex-row">
                <p className="text-xs text-gray-500">
                  Trang {safePage} / {totalPages}
                </p>

                <div className="flex items-center gap-2">
                  {/* Trang trước */}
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

                  {/* Các số trang */}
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
                      <span
                        key={page}
                        className="flex items-center gap-2"
                      >
                        {/* Hiển thị dấu ba chấm khi có khoảng cách trang */}
                        {index > 0 &&
                          page - pages[index - 1] > 1 && (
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

                  {/* Trang tiếp theo */}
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
          11. MODAL CHI TIẾT ĐƠN HÀNG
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

            {/* 11.1. HEADER MODAL */}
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

            {/* 11.2. TRẠNG THÁI ĐANG TẢI CHI TIẾT */}
            {detailLoading ? (
              <div className="flex flex-col items-center justify-center py-24 text-gray-400">
                <FiRefreshCw
                  className="mb-3 animate-spin"
                  size={28}
                />

                <p className="text-sm">
                  Đang tải chi tiết đơn hàng...
                </p>
              </div>
            ) : selectedOrder ? (
              <div className="max-h-[calc(92vh-75px)] space-y-5 overflow-y-auto p-5 md:p-6">

                {/* 11.3. THÔNG BÁO LỖI CHI TIẾT */}
                {detailError && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-700">
                    {detailError}
                  </div>
                )}

                {/* 11.4. THÔNG TIN CHUNG ĐƠN HÀNG */}
                <div className="grid grid-cols-1 gap-4 rounded-xl bg-[#faf8f4] p-4 sm:grid-cols-2">

                  {/* Khách hàng */}
                  <div className="flex items-start gap-3">
                    <FiUser
                      className="mt-1 shrink-0 text-[#a67c52]"
                      size={18}
                    />

                    <div>
                      <p className="text-xs text-gray-400">
                        Khách hàng
                      </p>

                      <p className="mt-1 font-semibold text-gray-700">
                        {getCustomerName(selectedOrder)}
                      </p>
                    </div>
                  </div>

                  {/* Số điện thoại */}
                  <div className="flex items-start gap-3">
                    <FiPhone
                      className="mt-1 shrink-0 text-[#a67c52]"
                      size={18}
                    />

                    <div>
                      <p className="text-xs text-gray-400">
                        Số điện thoại
                      </p>

                      <p className="mt-1 font-semibold text-gray-700">
                        {getCustomerPhone(selectedOrder) ||
                          "Chưa có số điện thoại"}
                      </p>
                    </div>
                  </div>

                  {/* Nhân viên phục vụ */}
                  <div className="flex items-start gap-3">
                    <FiUser
                      className="mt-1 shrink-0 text-[#a67c52]"
                      size={18}
                    />

                    <div>
                      <p className="text-xs text-gray-400">
                        Nhân viên phục vụ
                      </p>

                      <p className="mt-1 font-semibold text-gray-700">
                        {getEmployeeName(selectedOrder)}
                      </p>
                    </div>
                  </div>

                  {/* Bàn ăn */}
                  <div className="flex items-start gap-3">
                    <FiMapPin
                      className="mt-1 shrink-0 text-[#a67c52]"
                      size={18}
                    />

                    <div>
                      <p className="text-xs text-gray-400">
                        Bàn ăn
                      </p>

                      <p className="mt-1 font-semibold text-gray-700">
                        {getTableName(selectedOrder)}
                      </p>
                    </div>
                  </div>

                  {/* Thời gian tạo */}
                  <div className="flex items-start gap-3">
                    <FiCalendar
                      className="mt-1 shrink-0 text-[#a67c52]"
                      size={18}
                    />

                    <div>
                      <p className="text-xs text-gray-400">
                        Thời gian tạo
                      </p>

                      <p className="mt-1 font-semibold text-gray-700">
                        {formatDate(getOrderDate(selectedOrder))}
                      </p>
                    </div>
                  </div>

                  {/* Trạng thái đơn */}
                  <div className="sm:col-span-2">
                    <p className="mb-2 text-xs text-gray-400">
                      Trạng thái đơn hàng
                    </p>

                    <StatusBadge
                      status={getOrderStatus(selectedOrder)}
                    />
                  </div>
                </div>

                {/* 11.5. DANH SÁCH MÓN ĐÃ GỌI */}
                <div>
                  <div className="mb-3 flex items-center gap-2">
                    <FiFileText
                      className="text-[#a67c52]"
                      size={18}
                    />

                    <h3 className="font-bold text-[#5c4033]">
                      Chi tiết món gọi
                    </h3>
                  </div>

                  {/* Trường hợp không có dữ liệu món */}
                  {detailItems.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-[#e8dfd4] py-8 text-center text-sm text-gray-400">
                      Backend chưa trả về danh sách món trong đơn hàng.
                    </div>
                  ) : (
                    <div className="overflow-x-auto rounded-xl border border-[#eee5d9]">
                      <table className="w-full min-w-[500px] text-sm">
                        <thead className="bg-[#f8f5ef] text-xs text-[#806b5b]">
                          <tr>
                            <th className="px-4 py-3 text-left">
                              Tên món
                            </th>

                            <th className="px-4 py-3 text-center">
                              Số lượng
                            </th>

                            <th className="px-4 py-3 text-right">
                              Đơn giá
                            </th>

                            <th className="px-4 py-3 text-right">
                              Thành tiền
                            </th>
                          </tr>
                        </thead>

                        <tbody className="divide-y divide-[#f0ebe4]">
                          {detailItems.map((item, index) => (
                            <tr
                              key={
                                item?.id ??
                                item?.chi_tiet_id ??
                                index
                              }
                            >
                              {/* Tên món và ghi chú */}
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

                              {/* Số lượng */}
                              <td className="px-4 py-3 text-center text-gray-600">
                                {getItemQuantity(item)}
                              </td>

                              {/* Đơn giá */}
                              <td className="px-4 py-3 text-right text-gray-600">
                                {formatCurrency(getItemPrice(item))}
                              </td>

                              {/* Thành tiền */}
                              <td className="px-4 py-3 text-right font-semibold text-[#6b4b3e]">
                                {formatCurrency(
                                  getItemQuantity(item) *
                                    getItemPrice(item)
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* 11.6. CHI TIẾT THANH TOÁN */}
                <PaymentDetails order={selectedOrder} />

                {/* 11.7. GHI CHÚ ĐƠN HÀNG */}
                <div className="rounded-xl border border-[#eee5d9] p-4">
                  <p className="text-xs text-gray-400">
                    Ghi chú đơn hàng
                  </p>

                  <p className="mt-1 text-sm text-gray-700">
                    {selectedOrder?.ghi_chu || "Không có ghi chú"}
                  </p>
                </div>

                {/* 11.8. NÚT ĐÓNG MODAL */}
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