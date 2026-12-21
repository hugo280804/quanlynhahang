
import staffApi from "../../../../services/staffApi";
import khuyenMaiApi from "../../../../services/khuyenMaiApi";
import {
  layDanhSachDatBan,
  capNhatTrangThaiDatBan,
} from "../../../../services/datBanService";
import {
  DEFAULT_RESTAURANT_INFO,
  DEFAULT_BANK_INFO,
} from "../utils/thanhToanUtils";

const SERVER_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

const SETTINGS_URL = SERVER_URL.endsWith("/api")
  ? `${SERVER_URL}/cai-dat`
  : `${SERVER_URL}/api/cai-dat`;

// =============================================
// LẤY CÀI ĐẶT THU NGÂN
// =============================================

export const fetchStaffSettings = async () => {
  const token = sessionStorage.getItem("token");

  const response = await fetch(`${SETTINGS_URL}/thu-ngan`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  if (!response.ok) {
    throw new Error(`Không tải được cài đặt (${response.status})`);
  }

  const result = await response.json();
  const data = result?.data || result || {};
  const nh = data.nha_hang || {};
  const bank = data.ngan_hang || {};

  return {
    restaurant: {
      name: String(
        nh.ten_nha_hang || DEFAULT_RESTAURANT_INFO.name
      ).toUpperCase(),
      address: nh.dia_chi || "",
      phone: nh.so_dien_thoai || "",
      email: nh.email || "",
    },
    bank: {
      bankId: String(bank.ma_ngan_hang || "").trim().toUpperCase(),
      accountNo: String(bank.so_tai_khoan || "").replace(/\s/g, ""),
      accountName: String(bank.ten_tai_khoan || "")
        .trim()
        .toUpperCase(),
      template: DEFAULT_BANK_INFO.template,
    },
  };
};

// =============================================
// HÓA ĐƠN CHỜ THANH TOÁN
// =============================================

export const getPendingInvoices = () =>
  staffApi.getPendingInvoices();

// =============================================
// LỊCH SỬ HÓA ĐƠN ĐÃ THANH TOÁN
// =============================================

export const getPaidInvoices = () =>
  staffApi.getPaidInvoices();

// =============================================
// DANH SÁCH ĐƠN HÀNG
// =============================================

export const getOrders = () =>
  staffApi.getOrders();

// =============================================
// KHUYẾN MÃI
// =============================================

export const getPromos = () =>
  khuyenMaiApi.getAll();

// =============================================
// TẠO HÓA ĐƠN
// =============================================

export const createInvoice = (orderId, payload) =>
  staffApi.createInvoice(orderId, payload);

// =============================================
// THANH TOÁN HÓA ĐƠN
// =============================================

export const payInvoice = (invoiceId, payload) =>
  staffApi.pay(invoiceId, payload);

// =============================================
// ĐẶT BÀN
// =============================================

export const getBookings = () =>
  layDanhSachDatBan();

export const updateBookingStatus = (bookingId, status) =>
  capNhatTrangThaiDatBan(bookingId, status);

// =============================================
// CHI TIẾT HÓA ĐƠN
// =============================================

export const getInvoiceById = (invoiceId) =>
  staffApi.getInvoiceById(invoiceId);
// =============================================
// KIỂM TRA KHUYẾN MÃI VIP
// =============================================

export const checkCustomerPromotion = (invoiceId, payload) =>
  staffApi.checkCustomerPromotion(invoiceId, payload);