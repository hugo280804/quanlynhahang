import { useCallback, useEffect, useMemo, useState } from "react";
import {
  FiHome,
  FiSettings,
  FiBell,
  FiLock,
  FiActivity,
  FiDatabase,
  FiSave,
  FiUpload,
  FiRefreshCw,
  FiSearch,
  FiCheckCircle,
  FiAlertCircle,
  FiClock,
  FiCalendar,
  FiDollarSign,
  FiShield,
  FiFileText,
  FiDownload,
  FiPhone,
  FiMail,
  FiMapPin,
  FiImage,
  FiEye,
  FiEyeOff,
  FiChevronLeft,
  FiChevronRight,
  FiCreditCard,
} from "react-icons/fi";

// ======================================
// CẤU HÌNH API
// ======================================
const SERVER_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

const API_URL = SERVER_URL.endsWith("/api")
  ? `${SERVER_URL}/cai-dat`
  : `${SERVER_URL}/api/cai-dat`;

const getToken = () => sessionStorage.getItem("token");

const defaultRestaurant = {
  ten_nha_hang: "Cơm Việt",
  dia_chi: "",
  so_dien_thoai: "",
  email: "",
  gio_mo_cua: "08:00",
  gio_dong_cua: "22:00",
  logo: "",
};

const defaultBooking = {
  thoi_gian_giu_ban: 15,
  thoi_gian_dat_truoc: 30,
  so_khach_toi_da: 20,
  phan_tram_dat_coc: 0,
  cho_phep_huy_dat_ban: "1",
};

const defaultPayment = {
  tien_te: "VND",
  phu_thu: 0,
  ma_ngan_hang: "",
  so_tai_khoan: "",
  ten_tai_khoan: "",
};

// ======================================
// DỊCH TÊN THÔNG BÁO
// ======================================
const getNotificationName = (item) => {
  const names = {
    don_hang_moi: "Đơn hàng mới",
    dat_ban_moi: "Đặt bàn mới",
    don_hang_hoan_thanh: "Đơn hàng hoàn thành",
    nguyen_lieu_sap_het: "Nguyên liệu sắp hết",
  };

  return (
    item.ten ||
    item.tieu_de ||
    names[item.ma_thong_bao] ||
    item.ma_thong_bao ||
    "Thông báo hệ thống"
  );
};

const getNotificationDescription = (item) => {
  const descriptions = {
    don_hang_moi: "Thông báo khi nhà hàng nhận được đơn hàng mới.",
    dat_ban_moi: "Thông báo khi có khách hàng đặt bàn mới.",
    don_hang_hoan_thanh: "Thông báo khi đơn hàng được hoàn thành.",
    nguyen_lieu_sap_het:
      "Thông báo khi số lượng nguyên liệu trong kho sắp hết.",
  };

  return (
    item.mo_ta ||
    descriptions[item.ma_thong_bao] ||
    "Cấu hình nhận thông báo hệ thống."
  );
};

const tabs = [
  { id: "nha-hang", label: "Thông tin nhà hàng", icon: FiHome },
  { id: "thue", label: "Thuế và thanh toán", icon: FiDollarSign },
  { id: "thong-bao", label: "Thông báo", icon: FiBell },
  { id: "dat-ban", label: "Quy định đặt bàn", icon: FiCalendar },
  { id: "mat-khau", label: "Đổi mật khẩu", icon: FiLock },
  { id: "nhat-ky", label: "Nhật ký hệ thống", icon: FiActivity },
  { id: "sao-luu", label: "Sao lưu dữ liệu", icon: FiDatabase },
];

// ======================================
// HÀM HỖ TRỢ
// ======================================
const formatDate = (date) => {
  if (!date) return "—";

  const value = new Date(date);

  if (Number.isNaN(value.getTime())) return "—";

  return value.toLocaleString("vi-VN");
};

const getErrorMessage = (error) =>
  error?.message || "Đã xảy ra lỗi. Vui lòng thử lại.";

const getLogoUrl = (logo) => {
  if (!logo) return "";

  if (
    logo.startsWith("http://") ||
    logo.startsWith("https://") ||
    logo.startsWith("blob:")
  ) {
    return logo;
  }

  const baseUrl = SERVER_URL.replace(/\/api$/, "");

  return `${baseUrl}${logo.startsWith("/") ? "" : "/"}${logo}`;
};

const getArray = (...values) =>
  values.find(Array.isArray) || [];

// ======================================
// COMPONENT CHÍNH
// ======================================
export default function CaiDat() {
  const [activeTab, setActiveTab] = useState("nha-hang");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [message, setMessage] = useState({
    type: "",
    text: "",
  });

  const [restaurant, setRestaurant] = useState(defaultRestaurant);
  const [booking, setBooking] = useState(defaultBooking);
  const [payment, setPayment] = useState(defaultPayment);

  const [taxes, setTaxes] = useState([]);
  const [notifications, setNotifications] = useState([]);

  const [taxForm, setTaxForm] = useState({
    id: "",
    ten: "VAT",
    ty_le: 8,
    dang_ap_dung: 1,
  });

  const [passwordForm, setPasswordForm] = useState({
    mat_khau_hien_tai: "",
    mat_khau_moi: "",
    xac_nhan_mat_khau: "",
  });

  const [showPassword, setShowPassword] = useState({
    current: false,
    new: false,
    confirm: false,
  });

  // Nhật ký
  const [logs, setLogs] = useState([]);
  const [logSearch, setLogSearch] = useState("");
  const [logAction, setLogAction] = useState("");
  const [logPage, setLogPage] = useState(1);
  const [logTotalPages, setLogTotalPages] = useState(1);
  const [logLoading, setLogLoading] = useState(false);

  // Logo
  const [logoPreview, setLogoPreview] = useState("");
  const [logoFile, setLogoFile] = useState(null);

  // Sao lưu
  const [backupLoading, setBackupLoading] = useState(false);

  // ======================================
  // API REQUEST
  // ======================================
  const apiRequest = useCallback(async (url, options = {}) => {
    const token = getToken();

    const headers = {
      ...(options.body instanceof FormData
        ? {}
        : { "Content-Type": "application/json" }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    };

    const response = await fetch(`${API_URL}${url}`, {
      ...options,
      headers,
    });

    const contentType =
      response.headers.get("content-type") || "";

    let result;

    if (contentType.includes("application/json")) {
      result = await response.json();
    } else {
      result = await response.text();
    }

    if (!response.ok) {
      const errorMessage =
        typeof result === "string"
          ? result
          : result?.message ||
            result?.error ||
            result?.errors?.[0]?.message ||
            `Yêu cầu thất bại (${response.status})`;

      throw new Error(errorMessage);
    }

    if (
      result &&
      typeof result === "object" &&
      result.success === false
    ) {
      throw new Error(
        result.message || "Yêu cầu không thành công."
      );
    }

    return result;
  }, []);

  // ======================================
  // THÔNG BÁO
  // ======================================
  const showMessage = useCallback((type, text) => {
    setMessage({ type, text });

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }, []);

  // ======================================
  // TẢI CẤU HÌNH
  // ======================================
  const loadSettings = useCallback(async () => {
    setLoading(true);

    try {
      const result = await apiRequest("");

      const data = result?.data || result || {};

      const settingData =
        data.settings ||
        data.cai_dat ||
        data.caiDat ||
        data;

      const restaurantData =
        settingData.nha_hang ||
        data.nha_hang ||
        {};

      const bookingData =
        settingData.dat_ban ||
        data.dat_ban ||
        {};

      const paymentData =
        settingData.thanh_toan ||
        data.thanh_toan ||
        {};

      setRestaurant({
        ...defaultRestaurant,
        ...restaurantData,
        ten_nha_hang:
          restaurantData.ten_nha_hang ||
          defaultRestaurant.ten_nha_hang,
        gio_mo_cua:
          restaurantData.gio_mo_cua ||
          defaultRestaurant.gio_mo_cua,
        gio_dong_cua:
          restaurantData.gio_dong_cua ||
          defaultRestaurant.gio_dong_cua,
      });

      // Giá trị từ database ghi đè lên giá trị mặc định.
      setBooking({
        ...defaultBooking,
        ...bookingData,
      });

      setPayment({
        ...defaultPayment,
        ...paymentData,
        tien_te: "VND",
      });

      const taxList = getArray(
        data.taxes,
        data.thue,
        settingData.taxes,
        settingData.thue
      );

      setTaxes(taxList);

      const notificationList = getArray(
        data.notifications,
        data.thong_bao,
        settingData.notifications,
        settingData.thong_bao
      );

      setNotifications(notificationList);

      if (taxList.length > 0) {
        const activeTax =
          taxList.find(
            (item) => Number(item.dang_ap_dung) === 1
          ) || taxList[0];

        setTaxForm({
          id: activeTax.id,
          ten: activeTax.ten || "VAT",
          ty_le: activeTax.ty_le ?? 8,
          dang_ap_dung: Number(activeTax.dang_ap_dung),
        });
      }

      const logo = restaurantData.logo || "";

      setLogoPreview(logo);
      setLogoFile(null);
    } catch (error) {
      showMessage("error", getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [apiRequest, showMessage]);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  // ======================================
  // LƯU CẤU HÌNH CHUNG
  // ======================================
  const saveSettings = async (nhom, duLieu) => {
    setSaving(true);

    try {
      await apiRequest("", {
        method: "PUT",
        body: JSON.stringify({ nhom, duLieu }),
      });

      showMessage("success", "Lưu cài đặt thành công!");

      await loadSettings();
    } catch (error) {
      showMessage("error", getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  // ======================================
  // LƯU THÔNG TIN NHÀ HÀNG
  // ======================================
  const handleSaveRestaurant = async (e) => {
    e.preventDefault();

    const duLieuHopLe = {
      ten_nha_hang: String(
        restaurant.ten_nha_hang || ""
      ).trim(),
      dia_chi: String(restaurant.dia_chi || "").trim(),
      so_dien_thoai: String(
        restaurant.so_dien_thoai || ""
      ).trim(),
      email: String(restaurant.email || "").trim(),
      gio_mo_cua: restaurant.gio_mo_cua,
      gio_dong_cua: restaurant.gio_dong_cua,
    };

    if (!duLieuHopLe.ten_nha_hang) {
      showMessage("error", "Vui lòng nhập tên nhà hàng.");
      return;
    }

    if (
      duLieuHopLe.gio_mo_cua &&
      duLieuHopLe.gio_dong_cua &&
      duLieuHopLe.gio_mo_cua >= duLieuHopLe.gio_dong_cua
    ) {
      showMessage(
        "error",
        "Giờ đóng cửa phải sau giờ mở cửa."
      );
      return;
    }

    await saveSettings("nha_hang", duLieuHopLe);
  };

  // ======================================
  // LƯU QUY ĐỊNH ĐẶT BÀN
  // ======================================
  const handleSaveBooking = async (e) => {
    e.preventDefault();

    const duLieuHopLe = {
      thoi_gian_giu_ban: Number(
        booking.thoi_gian_giu_ban
      ),
      thoi_gian_dat_truoc: Number(
        booking.thoi_gian_dat_truoc
      ),
      so_khach_toi_da: Number(
        booking.so_khach_toi_da
      ),
      phan_tram_dat_coc: Number(
        booking.phan_tram_dat_coc
      ),
      cho_phep_huy_dat_ban: String(
        booking.cho_phep_huy_dat_ban
      ),
    };

    if (
      !Number.isInteger(duLieuHopLe.thoi_gian_giu_ban) ||
      duLieuHopLe.thoi_gian_giu_ban < 1
    ) {
      showMessage(
        "error",
        "Thời gian chờ đặt cọc phải là số nguyên từ 1 phút trở lên."
      );
      return;
    }

    if (
      !Number.isInteger(duLieuHopLe.thoi_gian_dat_truoc) ||
      duLieuHopLe.thoi_gian_dat_truoc < 0
    ) {
      showMessage(
        "error",
        "Thời gian đặt trước phải là số nguyên từ 0 trở lên."
      );
      return;
    }

    if (
      !Number.isInteger(duLieuHopLe.so_khach_toi_da) ||
      duLieuHopLe.so_khach_toi_da < 1
    ) {
      showMessage(
        "error",
        "Số khách tối đa phải là số nguyên từ 1 trở lên."
      );
      return;
    }

    if (
      !Number.isFinite(duLieuHopLe.phan_tram_dat_coc) ||
      duLieuHopLe.phan_tram_dat_coc < 0 ||
      duLieuHopLe.phan_tram_dat_coc > 100
    ) {
      showMessage(
        "error",
        "Phần trăm đặt cọc phải nằm trong khoảng từ 0 đến 100."
      );
      return;
    }

    // Bật đặt cọc mà chưa có tài khoản nhận tiền thì khách
    // không biết chuyển khoản vào đâu.
    if (
      duLieuHopLe.phan_tram_dat_coc > 0 &&
      !String(payment.so_tai_khoan || "").trim()
    ) {
      showMessage(
        "error",
        "Hãy nhập tài khoản ngân hàng ở mục Thuế và thanh toán trước khi bật đặt cọc."
      );
      return;
    }

    await saveSettings("dat_ban", duLieuHopLe);
  };

  // ======================================
  // LƯU THANH TOÁN (PHỤ THU + TÀI KHOẢN NGÂN HÀNG)
  // ======================================
  const handleSavePayment = async (e) => {
    e.preventDefault();

    const duLieuHopLe = {
      phu_thu: Number(payment.phu_thu),
      ma_ngan_hang: String(payment.ma_ngan_hang || "")
        .trim()
        .toUpperCase(),
      so_tai_khoan: String(payment.so_tai_khoan || "")
        .trim()
        .replace(/\s/g, ""),
      ten_tai_khoan: String(payment.ten_tai_khoan || "")
        .trim()
        .toUpperCase(),
    };

    if (
      !Number.isFinite(duLieuHopLe.phu_thu) ||
      duLieuHopLe.phu_thu < 0 ||
      duLieuHopLe.phu_thu > 100
    ) {
      showMessage(
        "error",
        "Phụ thu phải nằm trong khoảng từ 0 đến 100%."
      );
      return;
    }

    if (
      duLieuHopLe.so_tai_khoan &&
      (!duLieuHopLe.ma_ngan_hang || !duLieuHopLe.ten_tai_khoan)
    ) {
      showMessage(
        "error",
        "Vui lòng nhập đầy đủ mã ngân hàng và tên chủ tài khoản."
      );
      return;
    }

    await saveSettings("thanh_toan", duLieuHopLe);
  };

  // ======================================
  // CẬP NHẬT THUẾ
  // ======================================
  const handleSaveTax = async (e) => {
    e.preventDefault();

    setSaving(true);

    try {
      await apiRequest("/thue", {
        method: "PUT",
        body: JSON.stringify({
          ...taxForm,
          ty_le: Number(taxForm.ty_le),
          dang_ap_dung: Number(taxForm.dang_ap_dung),
        }),
      });

      showMessage("success", "Cập nhật thuế thành công!");

      await loadSettings();
    } catch (error) {
      showMessage("error", getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  // ======================================
  // CẬP NHẬT THÔNG BÁO
  // ======================================
  const handleNotificationChange = async (item, checked) => {
    try {
      await apiRequest("/thong-bao", {
        method: "PUT",
        body: JSON.stringify({
          id: item.id,
          kich_hoat: checked ? 1 : 0,
        }),
      });

      setNotifications((prev) =>
        prev.map((notification) =>
          notification.id === item.id
            ? {
                ...notification,
                kich_hoat: checked ? 1 : 0,
              }
            : notification
        )
      );

      showMessage(
        "success",
        "Đã cập nhật cài đặt thông báo."
      );
    } catch (error) {
      showMessage("error", getErrorMessage(error));
    }
  };

  // ======================================
  // UPLOAD LOGO
  // ======================================
  const handleLogoChange = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      showMessage("error", "Vui lòng chọn file hình ảnh.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      showMessage(
        "error",
        "Dung lượng ảnh không được vượt quá 5MB."
      );
      return;
    }

    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
  };

  const handleUploadLogo = async () => {
    if (!logoFile) {
      showMessage(
        "error",
        "Vui lòng chọn ảnh logo trước."
      );
      return;
    }

    const formData = new FormData();
    formData.append("logo", logoFile);

    setSaving(true);

    try {
      const result = await apiRequest("/logo", {
        method: "POST",
        body: formData,
      });

      const data = result?.data || result || {};

      if (data.logo) {
        setLogoPreview(data.logo);

        setRestaurant((prev) => ({
          ...prev,
          logo: data.logo,
        }));
      }

      setLogoFile(null);

      showMessage(
        "success",
        "Cập nhật logo thành công!"
      );

      await loadSettings();
    } catch (error) {
      showMessage("error", getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  // ======================================
  // ĐỔI MẬT KHẨU
  // ======================================
  const handleChangePassword = async (e) => {
    e.preventDefault();

    if (passwordForm.mat_khau_moi.length < 8) {
      showMessage(
        "error",
        "Mật khẩu mới phải có ít nhất 8 ký tự."
      );
      return;
    }

    if (
      passwordForm.mat_khau_moi !==
      passwordForm.xac_nhan_mat_khau
    ) {
      showMessage(
        "error",
        "Xác nhận mật khẩu không khớp."
      );
      return;
    }

    setSaving(true);

    try {
      // Tên trường đồng bộ với caiDatController.js
      await apiRequest("/doi-mat-khau", {
        method: "PUT",
        body: JSON.stringify({
          mat_khau_cu: passwordForm.mat_khau_hien_tai,
          mat_khau_moi: passwordForm.mat_khau_moi,
          xac_nhan: passwordForm.xac_nhan_mat_khau,
        }),
      });

      setPasswordForm({
        mat_khau_hien_tai: "",
        mat_khau_moi: "",
        xac_nhan_mat_khau: "",
      });

      showMessage(
        "success",
        "Đổi mật khẩu thành công!"
      );
    } catch (error) {
      showMessage("error", getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  // ======================================
  // NHẬT KÝ HỆ THỐNG
  // ======================================
  const loadLogs = useCallback(async () => {
    setLogLoading(true);

    try {
      const params = new URLSearchParams({
        page: String(logPage),
        limit: "10",
        search: logSearch,
        hanh_dong: logAction,
      });

      const response = await apiRequest(
        `/nhat-ky?${params.toString()}`
      );

      // apiRequest hiện trả JSON trực tiếp
      const result = response?.data?.success !== undefined
        ? response.data
        : response;

      // Backend getLogs trả data là mảng
      const logsData = Array.isArray(result?.data)
        ? result.data
        : Array.isArray(result?.data?.logs)
          ? result.data.logs
          : Array.isArray(result?.data?.rows)
            ? result.data.rows
            : [];

      setLogs(logsData);

      setLogTotalPages(
        Math.max(
          1,
          Number(result?.pagination?.totalPages || 1)
        )
      );
    } catch (error) {
      console.error(
        "Lỗi tải nhật ký hệ thống:",
        error
      );

      setLogs([]);
      setLogTotalPages(1);

      showMessage(
        "error",
        getErrorMessage(error)
      );
    } finally {
      setLogLoading(false);
    }
  }, [
    apiRequest,
    logPage,
    logSearch,
    logAction,
    showMessage,
  ]);

  // Tự động tải nhật ký khi mở tab hoặc thay đổi bộ lọc
  useEffect(() => {
    if (activeTab === "nhat-ky") {
      loadLogs();
    }
  }, [activeTab, loadLogs]);

  // ======================================
  // SAO LƯU DATABASE
  // ======================================
  const handleBackup = async () => {
    setBackupLoading(true);

    try {
      const response = await fetch(
        `${API_URL}/sao-luu`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${getToken()}`,
          },
        }
      );

      if (!response.ok) {
        let errorMessage =
          "Không thể sao lưu dữ liệu.";

        try {
          const error = await response.json();
          errorMessage =
            error.message || errorMessage;
        } catch {
          // Không có nội dung JSON
        }

        throw new Error(errorMessage);
      }

      const blob = await response.blob();

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = `nhahang-backup-${new Date()
        .toISOString()
        .slice(0, 10)}.sql`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);

      showMessage(
        "success",
        "Đã tải file sao lưu cơ sở dữ liệu."
      );
    } catch (error) {
      showMessage("error", getErrorMessage(error));
    } finally {
      setBackupLoading(false);
    }
  };

  // ======================================
  // DỮ LIỆU TÍNH TOÁN
  // ======================================
  const activeTax = useMemo(
    () =>
      taxes.find(
        (item) => Number(item.dang_ap_dung) === 1
      ),
    [taxes]
  );

  const inputClass =
    "w-full rounded-xl border border-[#e7dfd4] bg-white px-4 py-3 text-sm text-[#5c4033] outline-none transition focus:border-[#a67c52] focus:ring-2 focus:ring-[#c8a97e]/20";

  const labelClass =
    "mb-2 block text-sm font-semibold text-[#5c4033]";

  const buttonClass =
    "inline-flex items-center justify-center gap-2 rounded-xl bg-[#5c4033] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#76533f] disabled:cursor-not-allowed disabled:opacity-50";

  const cardClass =
    "rounded-2xl border border-[#eee5da] bg-white p-5 shadow-sm sm:p-6";

  const updateRestaurant = (key, value) => {
    setRestaurant((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const updateBooking = (key, value) => {
    setBooking((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const updatePayment = (key, value) => {
    setPayment((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  // ======================================
  // LOADING
  // ======================================
  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-[#8b725e]">
          <FiRefreshCw className="animate-spin text-3xl" />
          <p className="text-sm">Đang tải cài đặt...</p>
        </div>
      </div>
    );
  }

  // ======================================
  // GIAO DIỆN
  // ======================================
  return (
    <div className="min-h-screen bg-[#f8f5ef] p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">

        {/* HEADER */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm text-[#a67c52]">
              <FiSettings />
              <span>Quản trị hệ thống</span>
            </div>

            <h1 className="text-2xl font-bold text-[#5c4033] sm:text-3xl">
              Cài đặt hệ thống
            </h1>

            <p className="mt-2 text-sm text-[#927d6b]">
              Quản lý thông tin, cấu hình và hoạt động của nhà hàng.
            </p>
          </div>

          <button
            type="button"
            onClick={loadSettings}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#dfd2c2] bg-white px-4 py-3 text-sm font-semibold text-[#76533f] transition hover:bg-[#f5eee5]"
          >
            <FiRefreshCw />
            Làm mới dữ liệu
          </button>
        </div>

        {/* THÔNG BÁO */}
        {message.text && (
          <div
            className={`flex items-center justify-between gap-3 rounded-xl border p-4 ${
              message.type === "success"
                ? "border-green-200 bg-green-50 text-green-700"
                : "border-red-200 bg-red-50 text-red-700"
            }`}
          >
            <div className="flex items-center gap-2 text-sm font-medium">
              {message.type === "success" ? (
                <FiCheckCircle className="shrink-0 text-lg" />
              ) : (
                <FiAlertCircle className="shrink-0 text-lg" />
              )}
              {message.text}
            </div>

            <button
              type="button"
              onClick={() =>
                setMessage({ type: "", text: "" })
              }
              className="text-lg"
            >
              ×
            </button>
          </div>
        )}

        {/* LAYOUT */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">

          {/* SIDEBAR */}
          <aside className="h-fit rounded-2xl border border-[#eee5da] bg-white p-3 shadow-sm">
            <div className="px-3 py-3">
              <p className="text-xs font-bold uppercase tracking-wider text-[#b19a82]">
                Danh mục cài đặt
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-1">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;

                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(tab.id);
                      setMessage({ type: "", text: "" });
                    }}
                    className={`flex items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium transition ${
                      active
                        ? "bg-[#5c4033] text-white shadow-sm"
                        : "text-[#765f4e] hover:bg-[#f7f1e9]"
                    }`}
                  >
                    <Icon className="shrink-0 text-lg" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* CONTENT */}
          <main className="min-w-0 space-y-6">

            {/* THÔNG TIN NHÀ HÀNG */}
            {activeTab === "nha-hang" && (
              <>
                <div className={cardClass}>
                  <div className="mb-6">
                    <h2 className="text-lg font-bold text-[#5c4033]">
                      <FiHome className="mr-2 inline" />
                      Thông tin nhà hàng
                    </h2>

                    <p className="mt-1 text-sm text-[#927d6b]">
                      Cập nhật thông tin hiển thị của nhà hàng.
                    </p>
                  </div>

                  <form onSubmit={handleSaveRestaurant}>
                    <div className="grid gap-5 md:grid-cols-2">
                      <div className="md:col-span-2">
                        <label className={labelClass}>
                          Tên nhà hàng *
                        </label>

                        <input
                          required
                          className={inputClass}
                          value={restaurant.ten_nha_hang}
                          onChange={(e) =>
                            updateRestaurant(
                              "ten_nha_hang",
                              e.target.value
                            )
                          }
                          placeholder="Nhập tên nhà hàng"
                        />
                      </div>

                      <div className="md:col-span-2">
                        <label className={labelClass}>
                          <FiMapPin className="mr-1 inline" />
                          Địa chỉ
                        </label>

                        <input
                          className={inputClass}
                          value={restaurant.dia_chi}
                          onChange={(e) =>
                            updateRestaurant(
                              "dia_chi",
                              e.target.value
                            )
                          }
                          placeholder="Nhập địa chỉ nhà hàng"
                        />
                      </div>

                      <div>
                        <label className={labelClass}>
                          <FiPhone className="mr-1 inline" />
                          Số điện thoại
                        </label>

                        <input
                          className={inputClass}
                          value={restaurant.so_dien_thoai}
                          onChange={(e) =>
                            updateRestaurant(
                              "so_dien_thoai",
                              e.target.value
                            )
                          }
                          placeholder="Nhập số điện thoại"
                        />
                      </div>

                      <div>
                        <label className={labelClass}>
                          <FiMail className="mr-1 inline" />
                          Email
                        </label>

                        <input
                          type="email"
                          className={inputClass}
                          value={restaurant.email}
                          onChange={(e) =>
                            updateRestaurant(
                              "email",
                              e.target.value
                            )
                          }
                          placeholder="example@gmail.com"
                        />
                      </div>

                      <div>
                        <label className={labelClass}>
                          <FiClock className="mr-1 inline" />
                          Giờ mở cửa
                        </label>

                        <input
                          type="time"
                          className={inputClass}
                          value={restaurant.gio_mo_cua}
                          onChange={(e) =>
                            updateRestaurant(
                              "gio_mo_cua",
                              e.target.value
                            )
                          }
                        />
                      </div>

                      <div>
                        <label className={labelClass}>
                          <FiClock className="mr-1 inline" />
                          Giờ đóng cửa
                        </label>

                        <input
                          type="time"
                          className={inputClass}
                          value={restaurant.gio_dong_cua}
                          onChange={(e) =>
                            updateRestaurant(
                              "gio_dong_cua",
                              e.target.value
                            )
                          }
                        />
                      </div>
                    </div>

                    <div className="mt-6 flex justify-end border-t border-[#f0e9df] pt-5">
                      <button
                        type="submit"
                        disabled={saving}
                        className={buttonClass}
                      >
                        <FiSave />
                        {saving ? "Đang lưu..." : "Lưu thông tin"}
                      </button>
                    </div>
                  </form>
                </div>

                {/* LOGO */}
                <div className={cardClass}>
                  <h2 className="mb-2 text-lg font-bold text-[#5c4033]">
                    <FiImage className="mr-2 inline" />
                    Logo nhà hàng
                  </h2>

                  <p className="mb-5 text-sm text-[#927d6b]">
                    Chọn hình ảnh logo cho nhà hàng. Dung lượng tối đa 5MB.
                  </p>

                  <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
                    <div className="flex h-32 w-32 items-center justify-center overflow-hidden rounded-2xl border border-dashed border-[#cdbba6] bg-[#faf7f2]">
                      {logoPreview ? (
                        <img
                          src={getLogoUrl(logoPreview)}
                          alt="Logo nhà hàng"
                          className="h-full w-full object-contain p-2"
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.style.display = "none";
                          }}
                        />
                      ) : (
                        <div className="text-center text-[#b19a82]">
                          <FiImage className="mx-auto text-3xl" />
                          <span className="mt-2 block text-xs">
                            Chưa có logo
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="space-y-3">
                      <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#dfd2c2] bg-white px-4 py-3 text-sm font-semibold text-[#76533f] hover:bg-[#f7f1e9]">
                        <FiUpload />
                        Chọn hình ảnh

                        <input
                          type="file"
                          accept="image/*"
                          hidden
                          onChange={handleLogoChange}
                        />
                      </label>

                      {logoFile && (
                        <p className="text-sm text-[#927d6b]">
                          Đã chọn: {logoFile.name}
                        </p>
                      )}

                      <div>
                        <button
                          type="button"
                          disabled={!logoFile || saving}
                          onClick={handleUploadLogo}
                          className={buttonClass}
                        >
                          <FiSave />
                          {saving ? "Đang tải lên..." : "Tải logo lên"}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* THUẾ VÀ THANH TOÁN */}
            {activeTab === "thue" && (
              <>
                <div className={cardClass}>
                  <h2 className="text-lg font-bold text-[#5c4033]">
                    <FiDollarSign className="mr-2 inline" />
                    Cấu hình thuế
                  </h2>

                  <p className="mt-1 text-sm text-[#927d6b]">
                    Quản lý mức thuế áp dụng cho hóa đơn.
                  </p>

                  <div className="mt-5 rounded-xl bg-[#faf6ef] p-4">
                    <p className="text-sm text-[#927d6b]">
                      Mức thuế hiện đang áp dụng
                    </p>

                    <p className="mt-1 text-3xl font-bold text-[#8c6344]">
                      {activeTax
                        ? `${Number(activeTax.ty_le).toLocaleString("vi-VN")}%`
                        : "Chưa thiết lập"}
                    </p>

                    {activeTax && (
                      <p className="mt-1 text-sm text-[#927d6b]">
                        {activeTax.ten}
                      </p>
                    )}
                  </div>

                  <form
                    onSubmit={handleSaveTax}
                    className="mt-6 space-y-5"
                  >
                    <div className="grid gap-5 md:grid-cols-2">
                      <div>
                        <label className={labelClass}>
                          Tên loại thuế
                        </label>

                        <input
                          required
                          className={inputClass}
                          value={taxForm.ten}
                          onChange={(e) =>
                            setTaxForm((prev) => ({
                              ...prev,
                              ten: e.target.value,
                            }))
                          }
                          placeholder="VAT"
                        />
                      </div>

                      <div>
                        <label className={labelClass}>
                          Tỷ lệ thuế (%)
                        </label>

                        <input
                          type="number"
                          min="0"
                          max="100"
                          step="0.01"
                          required
                          className={inputClass}
                          value={taxForm.ty_le}
                          onChange={(e) =>
                            setTaxForm((prev) => ({
                              ...prev,
                              ty_le: e.target.value,
                            }))
                          }
                        />
                      </div>
                    </div>

                    <label className="flex items-center gap-3 rounded-xl border border-[#eee5da] p-4">
                      <input
                        type="checkbox"
                        checked={
                          Number(taxForm.dang_ap_dung) === 1
                        }
                        onChange={(e) =>
                          setTaxForm((prev) => ({
                            ...prev,
                            dang_ap_dung: e.target.checked ? 1 : 0,
                          }))
                        }
                        className="h-4 w-4 accent-[#8c6344]"
                      />

                      <span className="text-sm font-medium text-[#5c4033]">
                        Áp dụng mức thuế này
                      </span>
                    </label>

                    <div className="flex justify-end border-t border-[#f0e9df] pt-5">
                      <button
                        type="submit"
                        disabled={saving}
                        className={buttonClass}
                      >
                        <FiSave />
                        {saving ? "Đang lưu..." : "Lưu cấu hình thuế"}
                      </button>
                    </div>
                  </form>
                </div>

                {/* DANH SÁCH THUẾ */}
                <div className={cardClass}>
                  <h2 className="mb-4 text-lg font-bold text-[#5c4033]">
                    Danh sách thuế
                  </h2>

                  {taxes.length === 0 ? (
                    <p className="py-6 text-center text-sm text-[#927d6b]">
                      Chưa có dữ liệu thuế.
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[500px] text-left text-sm">
                        <thead>
                          <tr className="border-b border-[#eee5da] text-[#927d6b]">
                            <th className="px-3 py-3">Tên thuế</th>
                            <th className="px-3 py-3">Tỷ lệ</th>
                            <th className="px-3 py-3">Trạng thái</th>
                            <th className="px-3 py-3">Cập nhật</th>
                          </tr>
                        </thead>

                        <tbody>
                          {taxes.map((tax) => (
                            <tr
                              key={tax.id}
                              className="border-b border-[#f3eee7] last:border-0"
                            >
                              <td className="px-3 py-4 font-semibold text-[#5c4033]">
                                {tax.ten}
                              </td>

                              <td className="px-3 py-4">
                                {tax.ty_le}%
                              </td>

                              <td className="px-3 py-4">
                                {Number(tax.dang_ap_dung) === 1 ? (
                                  <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700">
                                    Đang áp dụng
                                  </span>
                                ) : (
                                  <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-500">
                                    Không áp dụng
                                  </span>
                                )}
                              </td>

                              <td className="px-3 py-4 text-[#927d6b]">
                                {formatDate(tax.ngay_cap_nhat)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* THANH TOÁN */}
                <div className={cardClass}>
                  <h2 className="text-lg font-bold text-[#5c4033]">
                    <FiCreditCard className="mr-2 inline" />
                    Cấu hình thanh toán
                  </h2>

                  <p className="mt-1 text-sm text-[#927d6b]">
                    Thiết lập phụ thu cho hóa đơn và tài khoản ngân hàng nhận
                    tiền chuyển khoản.
                  </p>

                  <form
                    onSubmit={handleSavePayment}
                    className="mt-5 space-y-5"
                  >
                    <div className="grid gap-5 md:grid-cols-2">
                      <div>
                        <label className={labelClass}>
                          Đơn vị tiền tệ
                        </label>

                        <input
                          type="text"
                          value="VND - Việt Nam đồng"
                          disabled
                          className={`${inputClass} cursor-not-allowed bg-gray-100`}
                        />

                        <p className="mt-2 text-xs text-[#927d6b]">
                          Đơn vị tiền tệ mặc định, không được phép thay đổi.
                        </p>
                      </div>

                      <div>
                        <label className={labelClass}>
                          Phụ thu (%)
                        </label>

                        <input
                          type="number"
                          min="0"
                          max="100"
                          step="0.01"
                          className={inputClass}
                          value={payment.phu_thu}
                          onChange={(e) =>
                            updatePayment(
                              "phu_thu",
                              e.target.value
                            )
                          }
                        />
                      </div>
                    </div>

                    {/* TÀI KHOẢN NGÂN HÀNG */}
                    <div className="rounded-xl border border-[#eee5da] bg-[#fdfbf8] p-4 sm:p-5">
                      <div className="mb-4">
                        <h3 className="font-bold text-[#5c4033]">
                          Tài khoản ngân hàng nhận tiền
                        </h3>

                        <p className="mt-1 text-xs leading-5 text-[#927d6b]">
                          Dùng để tạo mã QR VietQR trên trang thanh toán và
                          trang đặt cọc khi đặt bàn. Để trống nếu chưa muốn
                          dùng QR.
                        </p>
                      </div>

                      <div className="grid gap-5 md:grid-cols-2">
                        <div>
                          <label className={labelClass}>
                            Mã ngân hàng (VietQR)
                          </label>

                          <input
                            className={`${inputClass} uppercase placeholder:normal-case`}
                            value={payment.ma_ngan_hang || ""}
                            onChange={(e) =>
                              updatePayment(
                                "ma_ngan_hang",
                                e.target.value
                              )
                            }
                            placeholder="Ví dụ: VCB"
                          />

                          <p className="mt-2 text-xs text-[#a18b76]">
                            Lấy trường "code" tại api.vietqr.io/v2/banks
                            (VCB, MB, ACB, TCB, BIDV...).
                          </p>
                        </div>

                        <div>
                          <label className={labelClass}>
                            Số tài khoản
                          </label>

                          <input
                            inputMode="numeric"
                            className={inputClass}
                            value={payment.so_tai_khoan || ""}
                            onChange={(e) =>
                              updatePayment(
                                "so_tai_khoan",
                                e.target.value
                              )
                            }
                            placeholder="Nhập số tài khoản"
                          />

                          <p className="mt-2 text-xs text-[#a18b76]">
                            Chỉ gồm chữ số, không có dấu cách.
                          </p>
                        </div>

                        <div className="md:col-span-2">
                          <label className={labelClass}>
                            Tên chủ tài khoản
                          </label>

                          <input
                            className={`${inputClass} uppercase placeholder:normal-case`}
                            value={payment.ten_tai_khoan || ""}
                            onChange={(e) =>
                              updatePayment(
                                "ten_tai_khoan",
                                e.target.value
                              )
                            }
                            placeholder="Ví dụ: NGUYEN VAN A"
                          />

                          <p className="mt-2 text-xs text-[#a18b76]">
                            Viết không dấu, đúng với tên chủ tài khoản tại
                            ngân hàng.
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="flex justify-end border-t border-[#f0e9df] pt-5">
                      <button
                        type="submit"
                        disabled={saving}
                        className={buttonClass}
                      >
                        <FiSave />
                        {saving ? "Đang lưu..." : "Lưu thanh toán"}
                      </button>
                    </div>
                  </form>
                </div>
              </>
            )}

            {/* THÔNG BÁO */}
            {activeTab === "thong-bao" && (
              <div className={cardClass}>
                <h2 className="text-lg font-bold text-[#5c4033]">
                  <FiBell className="mr-2 inline" />
                  Cài đặt thông báo
                </h2>

                <p className="mt-1 text-sm text-[#927d6b]">
                  Bật hoặc tắt các loại thông báo trong hệ thống.
                </p>

                <div className="mt-6 space-y-3">
                  {notifications.length === 0 ? (
                    <div className="rounded-xl bg-[#faf6ef] p-6 text-center">
                      <FiBell className="mx-auto mb-3 text-3xl text-[#b19a82]" />

                      <p className="font-medium text-[#76533f]">
                        Chưa có cấu hình thông báo
                      </p>

                      <p className="mt-1 text-sm text-[#927d6b]">
                        Hãy kiểm tra dữ liệu bảng cai_dat_thong_bao trong cơ sở dữ liệu.
                      </p>
                    </div>
                  ) : (
                    notifications.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-4 rounded-xl border border-[#eee5da] p-4 transition hover:bg-[#fdfbf8]"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-[#5c4033]">
                            {getNotificationName(item)}
                          </p>

                          <p className="mt-1 text-sm text-[#927d6b]">
                            {getNotificationDescription(item)}
                          </p>
                        </div>

                        <label className="relative inline-flex shrink-0 cursor-pointer items-center">
                          <input
                            type="checkbox"
                            className="peer sr-only"
                            checked={
                              Number(item.kich_hoat) === 1
                            }
                            onChange={(e) =>
                              handleNotificationChange(
                                item,
                                e.target.checked
                              )
                            }
                          />

                          <div className="h-6 w-11 rounded-full bg-gray-200 transition peer-checked:bg-[#8c6344] peer-focus:ring-4 peer-focus:ring-[#c8a97e]/20 after:absolute after:left-[3px] after:top-[3px] after:h-[18px] after:w-[18px] after:rounded-full after:bg-white after:transition peer-checked:after:translate-x-5" />
                        </label>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* QUY ĐỊNH ĐẶT BÀN */}
            {activeTab === "dat-ban" && (
              <div className={cardClass}>
                <h2 className="text-lg font-bold text-[#5c4033]">
                  <FiCalendar className="mr-2 inline" />
                  Quy định đặt bàn
                </h2>

                <p className="mt-1 text-sm text-[#927d6b]">
                  Thiết lập các quy định dành cho khách hàng khi đặt bàn.
                </p>

                <form
                  onSubmit={handleSaveBooking}
                  className="mt-6 space-y-5"
                >
                  <div className="grid gap-5 md:grid-cols-2">
                    <div>
                      <label className={labelClass}>
                        Thời gian chờ đặt cọc (phút)
                      </label>

                      <input
                        type="number"
                        min="1"
                        step="1"
                        required
                        className={inputClass}
                        value={booking.thoi_gian_giu_ban}
                        onChange={(e) =>
                          updateBooking(
                            "thoi_gian_giu_ban",
                            e.target.value
                          )
                        }
                      />

                      <p className="mt-2 text-xs text-[#a18b76]">
                        Khách phải chuyển cọc trong thời gian này, nếu không
                        đơn sẽ tự hủy. Chỉ áp dụng khi bật đặt cọc.
                      </p>
                    </div>

                    <div>
                      <label className={labelClass}>
                        Thời gian đặt trước (ngày)
                      </label>

                      <input
                        type="number"
                        min="0"
                        step="1"
                        required
                        className={inputClass}
                        value={booking.thoi_gian_dat_truoc}
                        onChange={(e) =>
                          updateBooking(
                            "thoi_gian_dat_truoc",
                            e.target.value
                          )
                        }
                      />

                      <p className="mt-2 text-xs text-[#a18b76]">
                        Số ngày khách có thể đặt trước.
                      </p>
                    </div>

                    <div>
                      <label className={labelClass}>
                        Số khách tối đa mỗi lượt đặt
                      </label>

                      <input
                        type="number"
                        min="1"
                        step="1"
                        required
                        className={inputClass}
                        value={booking.so_khach_toi_da}
                        onChange={(e) =>
                          updateBooking(
                            "so_khach_toi_da",
                            e.target.value
                          )
                        }
                      />
                    </div>

                    <div>
                      <label className={labelClass}>
                        Đặt cọc (% giá trị món)
                      </label>

                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="1"
                        required
                        className={inputClass}
                        value={booking.phan_tram_dat_coc}
                        onChange={(e) =>
                          updateBooking(
                            "phan_tram_dat_coc",
                            e.target.value
                          )
                        }
                      />

                      <p className="mt-2 text-xs text-[#a18b76]">
                        Nhập 0 để tắt đặt cọc. Tiền cọc tính trên món/combo
                        khách chọn trước và được trừ vào hóa đơn khi dùng
                        bữa.
                      </p>
                    </div>
                  </div>

                  {Number(booking.phan_tram_dat_coc) > 0 &&
                    !String(payment.so_tai_khoan || "").trim() && (
                      <div className="flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
                        <FiAlertCircle className="mt-0.5 shrink-0 text-lg text-amber-600" />

                        <p className="text-sm leading-6 text-amber-700">
                          Bạn chưa nhập tài khoản ngân hàng nhận tiền. Hãy
                          nhập ở mục "Thuế và thanh toán" để khách biết
                          chuyển khoản cọc vào đâu.
                        </p>
                      </div>
                    )}

                  <label className="flex items-center gap-3 rounded-xl border border-[#eee5da] p-4">
                    <input
                      type="checkbox"
                      checked={
                        String(booking.cho_phep_huy_dat_ban) === "1"
                      }
                      onChange={(e) =>
                        updateBooking(
                          "cho_phep_huy_dat_ban",
                          e.target.checked ? "1" : "0"
                        )
                      }
                      className="h-4 w-4 accent-[#8c6344]"
                    />

                    <div>
                      <p className="text-sm font-semibold text-[#5c4033]">
                        Cho phép khách hàng hủy đặt bàn
                      </p>

                      <p className="mt-1 text-xs text-[#927d6b]">
                        Khách hàng được phép gửi yêu cầu hủy đặt bàn.
                      </p>
                    </div>
                  </label>

                  <div className="flex justify-end border-t border-[#f0e9df] pt-5">
                    <button
                      type="submit"
                      disabled={saving}
                      className={buttonClass}
                    >
                      <FiSave />
                      {saving ? "Đang lưu..." : "Lưu quy định"}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* ĐỔI MẬT KHẨU */}
            {activeTab === "mat-khau" && (
              <div className={cardClass}>
                <div className="mb-6">
                  <h2 className="text-lg font-bold text-[#5c4033]">
                    <FiShield className="mr-2 inline" />
                    Đổi mật khẩu quản trị
                  </h2>

                  <p className="mt-1 text-sm text-[#927d6b]">
                    Thay đổi mật khẩu đăng nhập tài khoản quản trị viên.
                  </p>
                </div>

                <form
                  onSubmit={handleChangePassword}
                  className="max-w-xl space-y-5"
                >
                  {[
                    {
                      key: "mat_khau_hien_tai",
                      label: "Mật khẩu hiện tại",
                      show: "current",
                    },
                    {
                      key: "mat_khau_moi",
                      label: "Mật khẩu mới",
                      show: "new",
                    },
                    {
                      key: "xac_nhan_mat_khau",
                      label: "Xác nhận mật khẩu mới",
                      show: "confirm",
                    },
                  ].map((field) => (
                    <div key={field.key}>
                      <label className={labelClass}>
                        {field.label}
                      </label>

                      <div className="relative">
                        <input
                          required
                          type={
                            showPassword[field.show]
                              ? "text"
                              : "password"
                          }
                          className={`${inputClass} pr-12`}
                          value={passwordForm[field.key]}
                          onChange={(e) =>
                            setPasswordForm((prev) => ({
                              ...prev,
                              [field.key]: e.target.value,
                            }))
                          }
                          placeholder={`Nhập ${field.label.toLowerCase()}`}
                        />

                        <button
                          type="button"
                          onClick={() =>
                            setShowPassword((prev) => ({
                              ...prev,
                              [field.show]: !prev[field.show],
                            }))
                          }
                          className="absolute right-4 top-1/2 -translate-y-1/2 text-[#927d6b]"
                        >
                          {showPassword[field.show] ? (
                            <FiEyeOff />
                          ) : (
                            <FiEye />
                          )}
                        </button>
                      </div>

                      {field.key === "mat_khau_moi" && (
                        <p className="mt-2 text-xs text-[#a18b76]">
                          Mật khẩu mới cần có ít nhất 8 ký tự.
                        </p>
                      )}
                    </div>
                  ))}

                  <div className="border-t border-[#f0e9df] pt-5">
                    <button
                      type="submit"
                      disabled={saving}
                      className={buttonClass}
                    >
                      <FiLock />
                      {saving ? "Đang cập nhật..." : "Đổi mật khẩu"}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* NHẬT KÝ HỆ THỐNG */}
            {activeTab === "nhat-ky" && (
              <div className={cardClass}>
                <div className="mb-5">
                  <h2 className="text-lg font-bold text-[#5c4033]">
                    <FiActivity className="mr-2 inline" />
                    Nhật ký hoạt động
                  </h2>

                  <p className="mt-1 text-sm text-[#927d6b]">
                    Theo dõi các thao tác được thực hiện trong hệ thống.
                  </p>
                </div>

                {/* SEARCH */}
                <div className="mb-5 grid gap-3 md:grid-cols-[1fr_220px_auto]">
                  <div className="relative">
                    <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-[#a18b76]" />

                    <input
                      className={`${inputClass} pl-11`}
                      placeholder="Tìm kiếm hoạt động..."
                      value={logSearch}
                      onChange={(e) => {
                        setLogSearch(e.target.value);
                        setLogPage(1);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          setLogPage(1);
                          loadLogs();
                        }
                      }}
                    />
                  </div>

                  <select
                    className={inputClass}
                    value={logAction}
                    onChange={(e) => {
                      setLogAction(e.target.value);
                      setLogPage(1);
                    }}
                  >
                    <option value="">Tất cả hành động</option>
                    <option value="CAP_NHAT">Cập nhật</option>
                    <option value="THEM">Thêm mới</option>
                    <option value="XOA">Xóa</option>
                    <option value="DANG_NHAP">Đăng nhập</option>
                    <option value="DANG_XUAT">Đăng xuất</option>
                    <option value="DOI_MAT_KHAU">Đổi mật khẩu</option>
                    <option value="SAO_LUU">Sao lưu dữ liệu</option>
                  </select>

                  <button
                    type="button"
                    onClick={() => {
                      if (logPage !== 1) {
                        setLogPage(1);
                      } else {
                        loadLogs();
                      }
                    }}
                    disabled={logLoading}
                    className={buttonClass}
                  >
                    <FiSearch />
                    Tìm kiếm
                  </button>
                </div>

                {/* TABLE */}
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[750px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-[#eee5da] bg-[#faf7f2] text-xs uppercase text-[#927d6b]">
                        <th className="px-4 py-4">Nhân viên</th>
                        <th className="px-4 py-4">Hành động</th>
                        <th className="px-4 py-4">Đối tượng</th>
                        <th className="px-4 py-4">Chi tiết</th>
                        <th className="px-4 py-4">Thời gian</th>
                      </tr>
                    </thead>

                    <tbody>
                      {logLoading ? (
                        <tr>
                          <td
                            colSpan="5"
                            className="py-10 text-center text-[#927d6b]"
                          >
                            <FiRefreshCw className="mx-auto mb-2 animate-spin text-xl" />
                            Đang tải nhật ký...
                          </td>
                        </tr>
                      ) : logs.length === 0 ? (
                        <tr>
                          <td
                            colSpan="5"
                            className="py-10 text-center text-[#927d6b]"
                          >
                            <FiFileText className="mx-auto mb-2 text-3xl" />
                            Chưa có nhật ký hoạt động.
                          </td>
                        </tr>
                      ) : (
                        logs.map((log) => (
                          <tr
                            key={log.id}
                            className="border-b border-[#f3eee7] hover:bg-[#fdfbf8]"
                          >
                            <td className="px-4 py-4 font-medium text-[#5c4033]">
                              {log.ho_ten ||
                                log.ten_nhan_vien ||
                                "Hệ thống"}
                            </td>

                            <td className="px-4 py-4">
                              <span className="rounded-lg bg-[#f5eee5] px-2 py-1 text-xs font-semibold text-[#8c6344]">
                                {{
                                  CAP_NHAT: "Cập nhật",
                                  THEM: "Thêm mới",
                                  XOA: "Xóa",
                                  DANG_NHAP: "Đăng nhập",
                                  DANG_XUAT: "Đăng xuất",
                                  SAO_LUU: "Sao lưu",
                                }[log.hanh_dong] || log.hanh_dong || "—"}
                              </span>
                            </td>

                            <td className="px-4 py-4 text-[#765f4e]">
                              {{
                                THONG_BAO: "Cài đặt thông báo",
                                CAI_DAT: "Cài đặt hệ thống",
                                LOGO_NHA_HANG: "Logo nhà hàng",
                                CAU_HINH_THUE: "Cấu hình thuế",
                                CO_SO_DU_LIEU: "Cơ sở dữ liệu",
                              }[log.doi_tuong] || log.doi_tuong || "—"}
                            </td>

                            <td className="max-w-[250px] px-4 py-4 text-[#927d6b]">
                              <p className="line-clamp-2">
                                {(() => {
                                  const detail = log.chi_tiet || "";

                                  if (
                                    detail.includes(
                                      "Cập nhật trạng thái thông báo: 1"
                                    )
                                  ) {
                                    return "Cập nhật trạng thái thông báo: Đã bật thông báo";
                                  }

                                  if (
                                    detail.includes(
                                      "Cập nhật trạng thái thông báo: 0"
                                    )
                                  ) {
                                    return "Cập nhật trạng thái thông báo: Đã tắt thông báo";
                                  }

                                  return detail || "—";
                                })()}
                              </p>
                            </td>

                            <td className="whitespace-nowrap px-4 py-4 text-[#927d6b]">
                              {formatDate(log.ngay_tao)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {/* PAGINATION */}
                <div className="mt-5 flex flex-col items-center justify-between gap-3 border-t border-[#f0e9df] pt-5 sm:flex-row">
                  <p className="text-sm text-[#927d6b]">
                    Trang {logPage} / {logTotalPages}
                  </p>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={
                        logPage <= 1 || logLoading
                      }
                      onClick={() =>
                        setLogPage((prev) =>
                          Math.max(1, prev - 1)
                        )
                      }
                      className="rounded-lg border border-[#dfd2c2] p-2 text-[#76533f] disabled:opacity-40"
                    >
                      <FiChevronLeft />
                    </button>

                    <button
                      type="button"
                      disabled={
                        logPage >= logTotalPages ||
                        logLoading
                      }
                      onClick={() =>
                        setLogPage((prev) =>
                          Math.min(logTotalPages, prev + 1)
                        )
                      }
                      className="rounded-lg border border-[#dfd2c2] p-2 text-[#76533f] disabled:opacity-40"
                    >
                      <FiChevronRight />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* SAO LƯU DỮ LIỆU */}
            {activeTab === "sao-luu" && (
              <div className={cardClass}>
                <h2 className="text-lg font-bold text-[#5c4033]">
                  <FiDatabase className="mr-2 inline" />
                  Sao lưu cơ sở dữ liệu
                </h2>

                <p className="mt-1 text-sm text-[#927d6b]">
                  Tạo bản sao lưu cơ sở dữ liệu nhà hàng để lưu trữ dự phòng.
                </p>

                <div className="mt-6 rounded-2xl border border-[#e9ddce] bg-[#faf6ef] p-5">
                  <div className="flex items-start gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#eadcc9] text-2xl text-[#8c6344]">
                      <FiDatabase />
                    </div>

                    <div>
                      <h3 className="font-bold text-[#5c4033]">
                        Sao lưu dữ liệu nhà hàng
                      </h3>

                      <p className="mt-1 text-sm leading-6 text-[#927d6b]">
                        Hệ thống sẽ tạo một file SQL chứa dữ liệu cơ sở dữ liệu.
                        Bạn có thể lưu file này để sử dụng khi cần thiết.
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 border-t border-[#e9ddce] pt-5">
                    <button
                      type="button"
                      onClick={handleBackup}
                      disabled={backupLoading}
                      className={buttonClass}
                    >
                      {backupLoading ? (
                        <FiRefreshCw className="animate-spin" />
                      ) : (
                        <FiDownload />
                      )}

                      {backupLoading
                        ? "Đang sao lưu..."
                        : "Tải bản sao lưu"}
                    </button>
                  </div>
                </div>

                <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4">
                  <div className="flex gap-3">
                    <FiAlertCircle className="mt-0.5 shrink-0 text-lg text-amber-600" />

                    <div>
                      <p className="font-semibold text-amber-800">
                        Lưu ý khi sao lưu
                      </p>

                      <p className="mt-1 text-sm leading-6 text-amber-700">
                        File sao lưu có thể chứa thông tin nghiệp vụ và dữ liệu
                        khách hàng. Hãy lưu trữ ở nơi an toàn, không chia sẻ
                        công khai. Chức năng hiện tại chỉ hỗ trợ tạo bản sao lưu,
                        chưa hỗ trợ khôi phục dữ liệu.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

          </main>
        </div>
      </div>
    </div>
  );
}