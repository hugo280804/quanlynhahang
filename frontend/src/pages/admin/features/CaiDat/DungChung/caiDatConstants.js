
import {
  FiHome,
  FiDollarSign,
  FiBell,
  FiCalendar,
  FiLock,
  FiActivity,
  FiDatabase,
} from "react-icons/fi";

export const defaultRestaurant = {
  ten_nha_hang: "Cơm Việt",
  dia_chi: "",
  so_dien_thoai: "",
  email: "",
  gio_mo_cua: "09:00",
  gio_dong_cua: "22:00",
  logo: "",
};

export const defaultBooking = {
  thoi_gian_giu_ban: 15,
  thoi_gian_dat_truoc: 30,
  so_khach_toi_da: 20,
  phan_tram_dat_coc: 0,
  cho_phep_huy_dat_ban: "1",
};

export const defaultPayment = {
  tien_te: "VND",
  phu_thu: 0,
  ma_ngan_hang: "",
  so_tai_khoan: "",
  ten_tai_khoan: "",
};

export const defaultTax = {
  id: "",
  ten: "VAT",
  ty_le: 8,
  dang_ap_dung: 1,
};

export const tabs = [
  { id: "nha-hang", label: "Thông tin nhà hàng", icon: FiHome },
  { id: "thue", label: "Thuế và thanh toán", icon: FiDollarSign },
  { id: "thong-bao", label: "Cài đặt thông báo", icon: FiBell },
  { id: "dat-ban", label: "Quy định đặt bàn", icon: FiCalendar },
  { id: "mat-khau", label: "Đổi mật khẩu", icon: FiLock },
  { id: "nhat-ky", label: "Nhật ký hệ thống", icon: FiActivity },
  { id: "sao-luu", label: "Sao lưu dữ liệu", icon: FiDatabase },
];
