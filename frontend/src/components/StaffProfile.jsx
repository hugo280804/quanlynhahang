
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import {
  FiUser,
  FiX,
  FiEdit2,
  FiLock,
  FiPhone,
  FiMail,
  FiMapPin,
  FiCalendar,
  FiBriefcase,
  FiShield,
  FiCheckCircle,
  FiLoader,
  FiCamera,
  FiUpload,
  FiImage,
  FiMessageCircle,
} from "react-icons/fi";

import ChatNoiBo from "../pages/chat/ChatNoiBo";
import api from "../services/api";

const MAX_AVATAR_SIZE = 3 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

const emptyPassword = {
  mat_khau_hien_tai: "",
  mat_khau_moi: "",
  xac_nhan_mat_khau: "",
};

const initialForm = {
  ho_ten: "",
  so_dien_thoai: "",
  email: "",
  dia_chi: "",
  gioi_tinh: "khac",
  ngay_sinh: "",
};

// =====================================================
// LẤY THÔNG TIN NHÂN VIÊN TỪ SESSION STORAGE
// =====================================================

const getStoredEmployee = () => {
  try {
    return JSON.parse(sessionStorage.getItem("nhan_vien") || "{}");
  } catch {
    return {};
  }
};

// =====================================================
// LƯU THÔNG TIN NHÂN VIÊN VÀO SESSION STORAGE
// =====================================================

const saveStoredEmployee = (data) => {
  try {
    const oldUser = getStoredEmployee();

    const updatedUser = {
      ...oldUser,
      id: data.id ?? oldUser.id,
      ho_ten: data.ho_ten ?? oldUser.ho_ten,
      ten_dang_nhap: data.ten_dang_nhap ?? oldUser.ten_dang_nhap,
      vai_tro: data.vai_tro ?? oldUser.vai_tro,
      ten_vai_tro: data.ten_vai_tro ?? oldUser.ten_vai_tro,
      anh_dai_dien:
        data.anh_dai_dien !== undefined
          ? data.anh_dai_dien
          : oldUser.anh_dai_dien || null,
    };

    sessionStorage.setItem("nhan_vien", JSON.stringify(updatedUser));

    if (updatedUser.id != null) {
      sessionStorage.setItem("nhan_vien_id", String(updatedUser.id));
    }

    return updatedUser;
  } catch {
    return getStoredEmployee();
  }
};

// =====================================================
// ĐỊNH DẠNG NGÀY
// =====================================================

const formatDate = (value) => {
  if (!value) return "Chưa cập nhật";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Chưa cập nhật";

  return date.toLocaleDateString("vi-VN");
};

const dateInputValue = (value) => {
  if (!value) return "";

  if (typeof value === "string") {
    const match = value.match(/^\d{4}-\d{2}-\d{2}/);
    if (match) return match[0];
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
};

// =====================================================
// XỬ LÝ ĐƯỜNG DẪN ẢNH ĐẠI DIỆN
// =====================================================

const getAvatarUrl = (path) => {
  if (!path || typeof path !== "string") return "";

  if (/^https?:\/\//i.test(path)) return path;

  const apiBase = api.defaults.baseURL || "/api";
  const serverBase = apiBase.replace(/\/api\/?$/, "");

  return `${serverBase}/${path.replace(/^\/+/, "")}`;
};

// =====================================================
// COMPONENT HỒ SƠ NHÂN VIÊN
// =====================================================

export default function StaffProfile() {
  const fileInputRef = useRef(null);
  const previewUrlRef = useRef("");

  // Trạng thái modal và tab
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState("profile");

  // Trạng thái chat nội bộ
  const [chatOpen, setChatOpen] = useState(false);

  // Dữ liệu hồ sơ
  const [profile, setProfile] = useState(null);

  const [storedAvatar, setStoredAvatar] = useState(
    () => getStoredEmployee().anh_dai_dien || ""
  );

  // Dữ liệu form
  const [form, setForm] = useState(initialForm);
  const [password, setPassword] = useState(emptyPassword);

  // Trạng thái xử lý
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  // Trạng thái ảnh đại diện
  const [previewUrl, setPreviewUrl] = useState("");
  const [avatarFailed, setAvatarFailed] = useState(false);

  // Thông báo
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // =====================================================
  // QUẢN LÝ ẢNH XEM TRƯỚC
  // =====================================================

  const clearPreview = useCallback(() => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = "";
    }

    setPreviewUrl("");
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

  // =====================================================
  // TẢI HỒ SƠ NHÂN VIÊN
  // =====================================================

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await api.get("/staff/profile");
      const data = response.data?.data;

      if (!data) {
        throw new Error("Không nhận được dữ liệu hồ sơ.");
      }

      setProfile(data);
      setStoredAvatar(data.anh_dai_dien || "");
      setAvatarFailed(false);

      setForm({
        ho_ten: data.ho_ten || "",
        so_dien_thoai: data.so_dien_thoai || "",
        email: data.email || "",
        dia_chi: data.dia_chi || "",
        gioi_tinh: data.gioi_tinh || "khac",
        ngay_sinh: dateInputValue(data.ngay_sinh),
      });

      saveStoredEmployee(data);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Không thể tải thông tin nhân viên."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  // =====================================================
  // MỞ / ĐÓNG MODAL HỒ SƠ
  // =====================================================

  const showModal = () => {
    clearPreview();
    setMessage("");
    setError("");
    setTab("profile");
    setOpen(true);
  };

  const closeModal = () => {
    clearPreview();
    setOpen(false);
    setMessage("");
    setError("");
    setPassword(emptyPassword);
  };

  // =====================================================
  // CẬP NHẬT ẢNH ĐẠI DIỆN
  // =====================================================

  const handleAvatarSelect = async (event) => {
    const file = event.target.files?.[0];

    event.target.value = "";

    if (!file) return;

    setError("");
    setMessage("");

    if (!ALLOWED_TYPES.includes(file.type)) {
      setError("Chỉ chấp nhận ảnh JPG, PNG hoặc WEBP.");
      return;
    }

    if (file.size > MAX_AVATAR_SIZE) {
      setError("Ảnh đại diện không được vượt quá 3 MB.");
      return;
    }

    clearPreview();

    const localPreview = URL.createObjectURL(file);
    previewUrlRef.current = localPreview;
    setPreviewUrl(localPreview);

    setAvatarFailed(false);

    const formData = new FormData();
    formData.append("anh_dai_dien", file);

    setUploadingAvatar(true);

    try {
      const response = await api.put(
        "/staff/profile/avatar",
        formData
      );

      const data = response.data?.data;

      if (data) {
        setProfile((previous) => ({
          ...(previous || {}),
          ...data,
        }));

        const oldUser = getStoredEmployee();

        const avatar =
          data.anh_dai_dien ?? oldUser.anh_dai_dien ?? "";

        setStoredAvatar(avatar);

        saveStoredEmployee({
          ...oldUser,
          ...data,
          anh_dai_dien: avatar,
        });
      } else {
        await loadProfile();
      }

      clearPreview();

      setMessage(
        response.data?.message ||
          "Cập nhật ảnh đại diện thành công."
      );
    } catch (err) {
      clearPreview();

      setError(
        err.response?.data?.message ||
          "Không thể tải ảnh lên. Vui lòng thử lại."
      );
    } finally {
      setUploadingAvatar(false);
    }
  };

  // =====================================================
  // CẬP NHẬT HỒ SƠ
  // =====================================================

  const handleProfileSave = async (event) => {
    event.preventDefault();

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await api.put("/staff/profile", form);
      const data = response.data?.data;

      if (data) {
        setProfile((previous) => ({
          ...(previous || {}),
          ...data,
        }));

        setForm({
          ho_ten: data.ho_ten || "",
          so_dien_thoai: data.so_dien_thoai || "",
          email: data.email || "",
          dia_chi: data.dia_chi || "",
          gioi_tinh: data.gioi_tinh || "khac",
          ngay_sinh: dateInputValue(data.ngay_sinh),
        });

        const avatar =
          data.anh_dai_dien ??
          profile?.anh_dai_dien ??
          storedAvatar;

        setStoredAvatar(avatar || "");

        saveStoredEmployee({
          ...data,
          anh_dai_dien: avatar || null,
        });
      }

      setMessage(
        response.data?.message ||
          "Cập nhật thông tin thành công."
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Không thể cập nhật thông tin."
      );
    } finally {
      setSaving(false);
    }
  };

  // =====================================================
  // ĐỔI MẬT KHẨU
  // =====================================================

  const handlePasswordChange = async (event) => {
    event.preventDefault();

    if (password.mat_khau_moi !== password.xac_nhan_mat_khau) {
      setError("Mật khẩu mới và xác nhận mật khẩu không khớp.");
      return;
    }

    if (password.mat_khau_moi.length < 8) {
      setError("Mật khẩu mới phải có ít nhất 8 ký tự.");
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await api.put(
        "/staff/change-password",
        password
      );

      setMessage(
        response.data?.message || "Đổi mật khẩu thành công."
      );

      setPassword(emptyPassword);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Không thể đổi mật khẩu."
      );
    } finally {
      setSaving(false);
    }
  };

  // =====================================================
  // STYLE
  // =====================================================

  const fieldClass =
    "mt-1.5 w-full rounded-xl border border-[#e7ded1] bg-white px-3.5 py-3 text-sm text-[#49372c] outline-none transition placeholder:text-[#b4a79a] focus:border-[#a67c52] focus:ring-2 focus:ring-[#c8a97e]/20";

  const labelClass = "text-sm font-medium text-[#665449]";

  const avatarUrl = getAvatarUrl(
    previewUrl ||
      profile?.anh_dai_dien ||
      storedAvatar
  );

  // =====================================================
  // COMPONENT THÔNG TIN
  // =====================================================

  const InfoItem = ({ icon: Icon, label, value }) => (
    <div className="flex min-w-0 items-start gap-3 rounded-xl border border-[#eee5da] bg-[#fffdf9] p-3.5">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#f5eee4] text-[#8d6848]">
        <Icon size={17} />
      </div>

      <div className="min-w-0">
        <p className="text-xs text-[#948579]">{label}</p>

        <p className="mt-1 break-words text-sm font-medium text-[#49372c]">
          {value || "Chưa cập nhật"}
        </p>
      </div>
    </div>
  );

  // =====================================================
  // COMPONENT AVATAR
  // =====================================================

  const Avatar = ({ size = "large" }) => (
    <div
      className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-full border-4 border-white bg-[#ead8c0] text-[#805b3d] shadow-sm ${
        size === "small" ? "h-10 w-10" : "h-20 w-20"
      }`}
    >
      {avatarUrl && !avatarFailed ? (
        <img
          src={avatarUrl}
          alt="Ảnh đại diện nhân viên"
          className="h-full w-full object-cover"
          onError={() => setAvatarFailed(true)}
        />
      ) : (
        <FiUser size={size === "small" ? 20 : 34} />
      )}
    </div>
  );

  // =====================================================
  // GIAO DIỆN
  // =====================================================

  return (
    <>
      {/* NÚT HỒ SƠ NHÂN VIÊN */}

      <button
        type="button"
        onClick={showModal}
        className="flex w-full items-center gap-3 rounded-xl p-3 text-left transition hover:bg-[#f5eee4]"
      >
        <Avatar size="small" />

        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-[#49372c]">
            {profile?.ho_ten ||
              getStoredEmployee().ho_ten ||
              "Tài khoản của tôi"}
          </p>

          <p className="mt-0.5 text-xs text-[#948579]">
            Hồ sơ và mật khẩu
          </p>
        </div>

        <FiEdit2
          className="shrink-0 text-[#a67c52]"
          size={16}
        />
      </button>

      {/* NÚT CHAT CỐ ĐỊNH BÊN PHẢI MÀN HÌNH */}

     

      {/* CỬA SỔ CHAT NỘI BỘ */}

      {chatOpen && (
        <div className="fixed inset-0 z-[120] bg-[#261b14]/60 p-2 backdrop-blur-sm sm:p-4">
          <div className="mx-auto flex h-full max-w-6xl flex-col">
            <div className="flex shrink-0 justify-end py-2">
              <button
                type="button"
                onClick={() => setChatOpen(false)}
                className="flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-[#5c4033] shadow-lg transition hover:bg-[#f5eee4]"
              >
                <FiX size={18} />
                Đóng chat
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-hidden rounded-2xl">
              <ChatNoiBo />
            </div>
          </div>
        </div>
      )}

      {/* =================================================
          MODAL HỒ SƠ NHÂN VIÊN
          SỬ DỤNG CREATEPORTAL ĐỂ HIỂN THỊ TRÊN SIDEBAR
      ================================================= */}

      {open &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#261b14]/55 p-3 backdrop-blur-[3px] sm:p-6"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) {
                closeModal();
              }
            }}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="staff-profile-title"
              className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-[#fffaf3] shadow-2xl"
            >
              {/* HEADER */}

              <header className="flex items-center justify-between border-b border-[#e9dfd2] bg-white px-5 py-4 sm:px-7">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#f1e4d2] text-[#805b3d]">
                    <FiUser size={22} />
                  </div>

                  <div>
                    <h2
                      id="staff-profile-title"
                      className="text-lg font-bold text-[#49372c]"
                    >
                      Tài khoản nhân viên
                    </h2>

                    <p className="text-xs text-[#948579]">
                      Quản lý hồ sơ cá nhân của bạn
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={closeModal}
                  aria-label="Đóng"
                  className="rounded-lg p-2 text-[#8b7b6e] transition hover:bg-[#f5eee4] hover:text-[#49372c]"
                >
                  <FiX size={21} />
                </button>
              </header>

              {/* TABS */}

              <div className="flex gap-2 border-b border-[#e9dfd2] bg-white px-5 sm:px-7">
                <button
                  type="button"
                  onClick={() => {
                    setTab("profile");
                    setError("");
                    setMessage("");
                  }}
                  className={`flex items-center gap-2 border-b-2 px-3 py-3 text-sm font-semibold transition ${
                    tab === "profile"
                      ? "border-[#a67c52] text-[#805b3d]"
                      : "border-transparent text-[#948579] hover:text-[#49372c]"
                  }`}
                >
                  <FiUser size={16} />
                  Thông tin cá nhân
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setTab("password");
                    setError("");
                    setMessage("");
                  }}
                  className={`flex items-center gap-2 border-b-2 px-3 py-3 text-sm font-semibold transition ${
                    tab === "password"
                      ? "border-[#a67c52] text-[#805b3d]"
                      : "border-transparent text-[#948579] hover:text-[#49372c]"
                  }`}
                >
                  <FiLock size={16} />
                  Đổi mật khẩu
                </button>
              </div>

              {/* NỘI DUNG */}

              <div className="flex-1 overflow-y-auto p-5 sm:p-7">
                {error && (
                  <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {error}
                  </div>
                )}

                {message && (
                  <div className="mb-4 flex items-start gap-2 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
                    <FiCheckCircle className="mt-0.5 shrink-0" />
                    {message}
                  </div>
                )}

                {loading && !profile ? (
                  <div className="flex min-h-48 items-center justify-center gap-3 text-sm text-[#8d6848]">
                    <FiLoader className="animate-spin" size={20} />
                    Đang tải hồ sơ...
                  </div>
                ) : !profile ? (
                  <div className="py-10 text-center text-sm text-[#8b7b6e]">
                    Chưa tải được dữ liệu hồ sơ.

                    <button
                      type="button"
                      onClick={loadProfile}
                      className="ml-2 font-semibold text-[#8d6848] underline"
                    >
                      Thử lại
                    </button>
                  </div>
                ) : tab === "profile" ? (
                  <>
                    {/* THÔNG TIN NHÂN VIÊN */}

                    <div className="mb-6 flex flex-col gap-4 rounded-2xl border border-[#e8d8c3] bg-gradient-to-r from-[#f7eee1] to-[#fffaf3] p-4 sm:flex-row sm:items-center">
                      <div className="relative shrink-0 self-start">
                        <Avatar />

                        <button
                          type="button"
                          disabled={uploadingAvatar}
                          onClick={() => fileInputRef.current?.click()}
                          className="absolute bottom-0 right-0 flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-[#805b3d] text-white shadow-md transition hover:bg-[#674a32] disabled:opacity-60"
                          title="Thêm hoặc đổi ảnh đại diện"
                          aria-label="Thêm hoặc đổi ảnh đại diện"
                        >
                          {uploadingAvatar ? (
                            <FiLoader className="animate-spin" size={16} />
                          ) : (
                            <FiCamera size={17} />
                          )}
                        </button>

                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="hidden"
                          onChange={handleAvatarSelect}
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <h3 className="text-xl font-bold text-[#49372c]">
                          {profile.ho_ten}
                        </h3>

                        <p className="mt-1 text-sm text-[#8d6848]">
                          {profile.ten_vai_tro ||
                            profile.vai_tro ||
                            "Nhân viên"}
                        </p>

                        <p className="mt-1 text-xs text-[#948579]">
                          Mã nhân viên: NV
                          {String(profile.id).padStart(3, "0")}
                        </p>

                        <button
                          type="button"
                          disabled={uploadingAvatar}
                          onClick={() => fileInputRef.current?.click()}
                          className="mt-3 inline-flex items-center gap-2 rounded-lg border border-[#dfc8a9] bg-white px-3 py-2 text-xs font-semibold text-[#805b3d] transition hover:bg-[#f7eee1] disabled:opacity-60"
                        >
                          {uploadingAvatar ? (
                            <FiLoader className="animate-spin" size={14} />
                          ) : avatarUrl ? (
                            <FiImage size={14} />
                          ) : (
                            <FiUpload size={14} />
                          )}

                          {uploadingAvatar
                            ? "Đang tải ảnh..."
                            : avatarUrl
                              ? "Đổi ảnh đại diện"
                              : "Thêm ảnh đại diện"}
                        </button>

                        <p className="mt-2 text-[11px] text-[#948579]">
                          JPG, PNG hoặc WEBP · Tối đa 3 MB
                        </p>
                      </div>

                      <span className="w-fit rounded-full border border-green-200 bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-700">
                        {profile.trang_thai === "hoat_dong"
                          ? "Đang hoạt động"
                          : profile.trang_thai || "Chưa cập nhật"}
                      </span>
                    </div>

                    <h3 className="mb-3 text-sm font-bold text-[#49372c]">
                      Thông tin tài khoản
                    </h3>

                    <div className="mb-6 grid gap-3 sm:grid-cols-2">
                      <InfoItem
                        icon={FiUser}
                        label="Tên đăng nhập"
                        value={profile.ten_dang_nhap}
                      />

                      <InfoItem
                        icon={FiShield}
                        label="Vai trò"
                        value={profile.ten_vai_tro || profile.vai_tro}
                      />

                      <InfoItem
                        icon={FiBriefcase}
                        label="Ngày vào làm"
                        value={formatDate(profile.ngay_vao_lam)}
                      />

                      <InfoItem
                        icon={FiCalendar}
                        label="Ngày sinh"
                        value={formatDate(profile.ngay_sinh)}
                      />
                    </div>

                    {/* FORM CẬP NHẬT */}

                    <form onSubmit={handleProfileSave}>
                      <h3 className="mb-3 text-sm font-bold text-[#49372c]">
                        Chỉnh sửa thông tin cá nhân
                      </h3>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <label className={labelClass}>
                          Họ và tên *
                          <input
                            required
                            maxLength={100}
                            className={fieldClass}
                            value={form.ho_ten}
                            onChange={(e) =>
                              setForm({
                                ...form,
                                ho_ten: e.target.value,
                              })
                            }
                            placeholder="Nhập họ và tên"
                          />
                        </label>

                        <label className={labelClass}>
                          Số điện thoại
                          <span className="relative block">
                            <FiPhone className="absolute left-3 top-1/2 -translate-y-1/2 text-[#a99887]" />

                            <input
                              className={`${fieldClass} pl-9`}
                              maxLength={20}
                              value={form.so_dien_thoai}
                              onChange={(e) =>
                                setForm({
                                  ...form,
                                  so_dien_thoai: e.target.value,
                                })
                              }
                              placeholder="Nhập số điện thoại"
                            />
                          </span>
                        </label>

                        <label className={labelClass}>
                          Email
                          <span className="relative block">
                            <FiMail className="absolute left-3 top-1/2 -translate-y-1/2 text-[#a99887]" />

                            <input
                              type="email"
                              maxLength={150}
                              className={`${fieldClass} pl-9`}
                              value={form.email}
                              onChange={(e) =>
                                setForm({
                                  ...form,
                                  email: e.target.value,
                                })
                              }
                              placeholder="email@example.com"
                            />
                          </span>
                        </label>

                        <label className={labelClass}>
                          Giới tính
                          <select
                            className={fieldClass}
                            value={form.gioi_tinh}
                            onChange={(e) =>
                              setForm({
                                ...form,
                                gioi_tinh: e.target.value,
                              })
                            }
                          >
                            <option value="nam">Nam</option>
                            <option value="nu">Nữ</option>
                            <option value="khac">Khác</option>
                          </select>
                        </label>

                        <label className={labelClass}>
                          Ngày sinh
                          <input
                            type="date"
                            className={fieldClass}
                            max={dateInputValue(new Date())}
                            value={form.ngay_sinh}
                            onChange={(e) =>
                              setForm({
                                ...form,
                                ngay_sinh: e.target.value,
                              })
                            }
                          />
                        </label>

                        <label className={labelClass}>
                          Địa chỉ
                          <span className="relative block">
                            <FiMapPin className="absolute left-3 top-1/2 -translate-y-1/2 text-[#a99887]" />

                            <input
                              maxLength={255}
                              className={`${fieldClass} pl-9`}
                              value={form.dia_chi}
                              onChange={(e) =>
                                setForm({
                                  ...form,
                                  dia_chi: e.target.value,
                                })
                              }
                              placeholder="Nhập địa chỉ"
                            />
                          </span>
                        </label>
                      </div>

                      <div className="mt-6 flex justify-end">
                        <button
                          type="submit"
                          disabled={saving || uploadingAvatar}
                          className="flex items-center gap-2 rounded-xl bg-[#805b3d] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#674a32] disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {saving && (
                            <FiLoader
                              className="animate-spin"
                              size={16}
                            />
                          )}
                          Lưu thay đổi
                        </button>
                      </div>
                    </form>
                  </>
                ) : (
                  /* FORM ĐỔI MẬT KHẨU */

                  <form
                    onSubmit={handlePasswordChange}
                    className="mx-auto max-w-lg"
                  >
                    <div className="mb-6 rounded-2xl border border-[#e8d8c3] bg-[#f7eee1] p-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-[#805b3d]">
                          <FiLock size={21} />
                        </div>

                        <div>
                          <h3 className="font-bold text-[#49372c]">
                            Bảo mật tài khoản
                          </h3>

                          <p className="mt-1 text-xs leading-5 text-[#8b7b6e]">
                            Sử dụng mật khẩu mới có ít nhất 8 ký tự.
                          </p>
                        </div>
                      </div>
                    </div>

                    {[
                      ["mat_khau_hien_tai", "Mật khẩu hiện tại"],
                      ["mat_khau_moi", "Mật khẩu mới"],
                      ["xac_nhan_mat_khau", "Xác nhận mật khẩu mới"],
                    ].map(([key, label]) => (
                      <label
                        key={key}
                        className={`${labelClass} mb-4 block`}
                      >
                        {label}

                        <input
                          required
                          type="password"
                          autoComplete="current-password"
                          minLength={
                            key === "mat_khau_hien_tai"
                              ? undefined
                              : 8
                          }
                          className={fieldClass}
                          value={password[key]}
                          onChange={(e) =>
                            setPassword({
                              ...password,
                              [key]: e.target.value,
                            })
                          }
                          placeholder={`Nhập ${label.toLowerCase()}`}
                        />
                      </label>
                    ))}

                    <div className="mt-6 flex justify-end">
                      <button
                        type="submit"
                        disabled={saving}
                        className="flex items-center gap-2 rounded-xl bg-[#805b3d] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#674a32] disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {saving && (
                          <FiLoader
                            className="animate-spin"
                            size={16}
                          />
                        )}
                        Đổi mật khẩu
                      </button>
                    </div>
                  </form>
                )}
              </div>

              {/* FOOTER */}

              <footer className="flex justify-end border-t border-[#e9dfd2] bg-white px-5 py-3 sm:px-7">
                <button
                  type="button"
                  onClick={closeModal}
                  className="rounded-xl border border-[#e7ded1] px-4 py-2.5 text-sm font-semibold text-[#665449] transition hover:bg-[#f8f2e9]"
                >
                  Đóng
                </button>
              </footer>
            </section>
          </div>,
          document.body
        )}
    </>
  );
}
