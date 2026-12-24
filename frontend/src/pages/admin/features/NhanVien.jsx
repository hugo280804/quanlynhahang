
import { useCallback, useEffect, useState } from "react";
import axios from "axios";

import {
  FiUsers,
  FiPlus,
  FiSearch,
  FiEdit2,
  FiTrash2,
  FiLock,
  FiUnlock,
  FiKey,
  FiX,
  FiChevronLeft,
  FiChevronRight,
  FiRefreshCw,
} from "react-icons/fi";


// ======================================================
// 2. CẤU HÌNH API
// ======================================================

// API_URL trong .env nên có dạng:
// VITE_API_URL=http://localhost:5000/api

const API_URL = `${
  String(
    import.meta.env.VITE_API_URL || "http://localhost:5000/api"
  ).replace(/\/$/, "")
}/nhanvien`;

// Cấu hình xác thực cho các request API
const getConfig = () => ({
  headers: {
    Authorization: `Bearer ${sessionStorage.getItem("token")}`,
  },
});


// ======================================================
// 3. DỮ LIỆU MẶC ĐỊNH VÀ CẤU HÌNH
// ======================================================

// Dữ liệu mặc định của form nhân viên
const EMPTY_FORM = {
  ho_ten: "",
  ten_dang_nhap: "",
  mat_khau: "",
  vai_tro_id: "",
  so_dien_thoai: "",
  email: "",
  dia_chi: "",
  gioi_tinh: "khac",
  ngay_sinh: "",
  ngay_vao_lam: "",
  trang_thai: "hoat_dong",
};

// Nhãn hiển thị trạng thái nhân viên
const STATUS_LABEL = {
  hoat_dong: "Đang hoạt động",
  ngung_hoat_dong: "Ngừng hoạt động",
  bi_khoa: "Bị khóa",
};


// ======================================================
// 4. HÀM TIỆN ÍCH
// ======================================================

// Chuẩn hóa ngày về định dạng YYYY-MM-DD
const formatDate = (value) => {
  if (!value) return "—";

  return String(value).slice(0, 10);
};

// Chuyển ngày sang định dạng hiển thị tiếng Việt
const formatDateDisplay = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return formatDate(value);
  }

  return date.toLocaleDateString("vi-VN");
};

// Hiển thị số điện thoại
const formatPhone = (value) => value || "—";


// ======================================================
// 5. COMPONENT QUẢN LÝ NHÂN VIÊN
// ======================================================

export default function EmployeeManagement() {

  // ----------------------------------------------------
  // 5.1. STATE DỮ LIỆU
  // ----------------------------------------------------

  const [employees, setEmployees] = useState([]);
  const [roles, setRoles] = useState([]);

  // Trạng thái tải và lưu dữ liệu
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // ----------------------------------------------------
  // 5.2. STATE TÌM KIẾM VÀ BỘ LỌC
  // ----------------------------------------------------

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [sortOrder, setSortOrder]= useState("asc");

  // ----------------------------------------------------
  // 5.3. STATE PHÂN TRANG
  // ----------------------------------------------------

  const [page, setPage] = useState(1);

  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  });

  // ----------------------------------------------------
  // 5.4. STATE MODAL VÀ NHÂN VIÊN ĐƯỢC CHỌN
  // ----------------------------------------------------

  // create | edit | password | null
  const [modal, setModal] = useState(null);
  const [selected, setSelected] = useState(null);

  // Form thêm / sửa nhân viên
  const [form, setForm] = useState(EMPTY_FORM);

  // Form đổi mật khẩu
  const [passwordForm, setPasswordForm] = useState({
    mat_khau_moi: "",
    xac_nhan_mat_khau: "",
  });

  // ----------------------------------------------------
  // 5.5. STATE THÔNG BÁO
  // ----------------------------------------------------

  const [toast, setToast] = useState({
    message: "",
    type: "success",
  });


  // ====================================================
  // 6. QUẢN LÝ THÔNG BÁO
  // ====================================================

  const notify = (message, type = "success") => {
    setToast({ message, type });

    window.clearTimeout(window.toastTimer);

    window.toastTimer = window.setTimeout(() => {
      setToast({ message: "", type: "success" });
    }, 3000);
  };


  // ====================================================
  // 7. LẤY DANH SÁCH NHÂN VIÊN
  // ====================================================

  const fetchEmployees = useCallback(async () => {
    try {
      setLoading(true);

      const response = await axios.get(API_URL, {
        ...getConfig(),
        params: {
          search,
          vai_tro_id: roleFilter,
          trang_thai: statusFilter,
          page,
          limit: 10,
        },
      });

      setEmployees(response.data?.data || []);

      setPagination(
        response.data?.pagination || {
          page: 1,
          limit: 10,
          total: 0,
          totalPages: 0,
        }
      );
    } catch (error) {
      console.error("Lỗi tải nhân viên:", error);

      notify(
        error.response?.data?.message ||
          "Không thể tải danh sách nhân viên.",
        "error"
      );
    } finally {
      setLoading(false);
    }
  }, [search, roleFilter, statusFilter, page]);


  // ====================================================
  // 8. LẤY DANH SÁCH VAI TRÒ
  // ====================================================

  const fetchRoles = async () => {
    try {
      const response = await axios.get(
        `${API_URL}/vai-tro`,
        getConfig()
      );

      setRoles(response.data?.data || []);
    } catch (error) {
      console.error("Lỗi tải vai trò:", error);

      notify("Không thể tải danh sách vai trò.", "error");
    }
  };


  // ====================================================
  // 9. KHỞI TẠO DỮ LIỆU
  // ====================================================

  // Lấy danh sách vai trò khi component được khởi tạo
  useEffect(() => {
    fetchRoles();
  }, []);

  // Tự động tải lại nhân viên khi thay đổi tìm kiếm,
  // bộ lọc hoặc trang hiện tại
  useEffect(() => {
    fetchEmployees();
  }, [fetchEmployees]);


  // ====================================================
  // 10. MỞ VÀ ĐÓNG CÁC MODAL
  // ====================================================

  // ----------------------------------------------------
  // 10.1. Mở form thêm nhân viên
  // ----------------------------------------------------

  const openCreate = () => {
    setSelected(null);

    setForm({
      ...EMPTY_FORM,
      vai_tro_id: roles[0]?.id || "",
    });

    setModal("create");
  };

  // ----------------------------------------------------
  // 10.2. Mở form chỉnh sửa nhân viên
  // ----------------------------------------------------

  const openEdit = (employee) => {
    setSelected(employee);

    setForm({
      ho_ten: employee.ho_ten || "",
      ten_dang_nhap: employee.ten_dang_nhap || "",
      vai_tro_id: employee.vai_tro_id || "",
      so_dien_thoai: employee.so_dien_thoai || "",
      email: employee.email || "",
      dia_chi: employee.dia_chi || "",
      gioi_tinh: employee.gioi_tinh || "khac",
      ngay_sinh: formatDate(employee.ngay_sinh) === "—"
        ? ""
        : formatDate(employee.ngay_sinh),
      ngay_vao_lam: formatDate(employee.ngay_vao_lam) === "—"
        ? ""
        : formatDate(employee.ngay_vao_lam),
      trang_thai: employee.trang_thai || "hoat_dong",
    });

    setModal("edit");
  };

  // ----------------------------------------------------
  // 10.3. Mở form đổi mật khẩu
  // ----------------------------------------------------

  const openPassword = (employee) => {
    setSelected(employee);

    setPasswordForm({
      mat_khau_moi: "",
      xac_nhan_mat_khau: "",
    });

    setModal("password");
  };

  // ----------------------------------------------------
  // 10.4. Đóng modal và đặt lại dữ liệu form
  // ----------------------------------------------------

  const closeModal = () => {
    if (saving) return;

    setModal(null);
    setSelected(null);
    setForm(EMPTY_FORM);

    setPasswordForm({
      mat_khau_moi: "",
      xac_nhan_mat_khau: "",
    });
  };


  // ====================================================
  // 11. XỬ LÝ FORM NHÂN VIÊN
  // ====================================================

  // ----------------------------------------------------
  // 11.1. Cập nhật dữ liệu khi nhập form
  // ----------------------------------------------------

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // ----------------------------------------------------
  // 11.2. Thêm mới hoặc cập nhật nhân viên
  // ----------------------------------------------------

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Kiểm tra thông tin bắt buộc
    if (!form.ho_ten.trim() || !form.ten_dang_nhap.trim()) {
      notify("Vui lòng nhập họ tên và tên đăng nhập.", "error");
      return;
    }

    if (!form.vai_tro_id) {
      notify("Vui lòng chọn vai trò nhân viên.", "error");
      return;
    }

    // Kiểm tra mật khẩu khi tạo tài khoản mới
    if (modal === "create" && form.mat_khau.length < 8) {
      notify("Mật khẩu phải có ít nhất 8 ký tự.", "error");
      return;
    }

    try {
      setSaving(true);

      // Chuẩn hóa dữ liệu trước khi gửi API
      const payload = {
        ...form,
        ho_ten: form.ho_ten.trim(),
        ten_dang_nhap: form.ten_dang_nhap.trim(),
        vai_tro_id: Number(form.vai_tro_id),
        so_dien_thoai: form.so_dien_thoai.trim() || null,
        email: form.email.trim() || null,
        dia_chi: form.dia_chi.trim() || null,
        ngay_sinh: form.ngay_sinh || null,
        ngay_vao_lam: form.ngay_vao_lam || null,
      };

      // Thêm nhân viên mới
      if (modal === "create") {
        await axios.post(API_URL, payload, getConfig());

        notify("Thêm nhân viên thành công.");
      } else {
        // Không gửi mật khẩu khi cập nhật thông tin
        delete payload.mat_khau;

        await axios.put(
          `${API_URL}/${selected.id}`,
          payload,
          getConfig()
        );

        notify("Cập nhật nhân viên thành công.");
      }

      closeModal();
      fetchEmployees();
    } catch (error) {
      notify(
        error.response?.data?.message ||
          "Có lỗi xảy ra khi lưu nhân viên.",
        "error"
      );
    } finally {
      setSaving(false);
    }
  };


  // ====================================================
  // 12. ĐỔI MẬT KHẨU NHÂN VIÊN
  // ====================================================

  const handleChangePassword = async (e) => {
    e.preventDefault();

    const { mat_khau_moi, xac_nhan_mat_khau } = passwordForm;

    // Kiểm tra độ dài mật khẩu
    if (mat_khau_moi.length < 8) {
      notify("Mật khẩu mới phải có ít nhất 8 ký tự.", "error");
      return;
    }

    // Kiểm tra mật khẩu xác nhận
    if (mat_khau_moi !== xac_nhan_mat_khau) {
      notify("Mật khẩu xác nhận không khớp.", "error");
      return;
    }

    try {
      setSaving(true);

      await axios.put(
        `${API_URL}/${selected.id}/mat-khau`,
        {
          mat_khau_moi,
          xac_nhan_mat_khau,
        },
        getConfig()
      );

      notify("Đổi mật khẩu thành công.");

      closeModal();
    } catch (error) {
      notify(
        error.response?.data?.message ||
          "Không thể đổi mật khẩu.",
        "error"
      );
    } finally {
      setSaving(false);
    }
  };


  // ====================================================
  // 13. KHÓA / MỞ KHÓA TÀI KHOẢN
  // ====================================================

  const handleToggleStatus = async (employee) => {
    const isActive = employee.trang_thai === "hoat_dong";

    const newStatus = isActive
      ? "ngung_hoat_dong"
      : "hoat_dong";

    const action = isActive ? "ngừng hoạt động" : "mở khóa";

    // Xác nhận trước khi thay đổi trạng thái
    if (
      !window.confirm(
        `Bạn có chắc muốn ${action} nhân viên ${employee.ho_ten}?`
      )
    ) {
      return;
    }

    try {
      await axios.patch(
        `${API_URL}/${employee.id}/trang-thai`,
        { trang_thai: newStatus },
        getConfig()
      );

      notify(
        isActive
          ? "Đã ngừng hoạt động tài khoản."
          : "Đã mở khóa tài khoản."
      );

      fetchEmployees();
    } catch (error) {
      notify(
        error.response?.data?.message ||
          "Không thể cập nhật trạng thái.",
        "error"
      );
    }
  };


  // ====================================================
  // 14. XÓA NHÂN VIÊN
  // ====================================================

  const handleDelete = async (employee) => {
    // Xác nhận thao tác xóa
    const confirmed = window.confirm(
      `Bạn có chắc muốn xóa nhân viên "${employee.ho_ten}"?\nThao tác này không thể hoàn tác.`
    );

    if (!confirmed) return;

    try {
      await axios.delete(
        `${API_URL}/${employee.id}`,
        getConfig()
      );

      notify("Xóa nhân viên thành công.");

      // Nếu xóa nhân viên cuối cùng của trang,
      // chuyển về trang trước đó
      if (employees.length === 1 && page > 1) {
        setPage((prev) => prev - 1);
      } else {
        fetchEmployees();
      }
    } catch (error) {
      notify(
        error.response?.data?.message ||
          "Không thể xóa nhân viên.",
        "error"
      );
    }
  };


  // ====================================================
  // 15. THỐNG KÊ NHÂN VIÊN TRÊN TRANG HIỆN TẠI
  // ====================================================

  const activeCount = employees.filter(
    (item) => item.trang_thai === "hoat_dong"
  ).length;

  const inactiveCount = employees.filter(
    (item) => item.trang_thai !== "hoat_dong"
  ).length;

  const sortdEmployees = [...employees].sort((a,b) => {
    const roleA =a.ten_vai_tro || "";
    const roleB =b.ten_vai_tro || "";

    return sortOrder == "asc"
    ? roleA.localeCompare(roleB, "vi")
    : roleB.localeCompare(roleB, "vi");

  });
  // ====================================================
  // 16. GIAO DIỆN CHÍNH
  // ====================================================

  return (
    <div className="min-h-screen space-y-6 bg-[#f8f5ef] p-4 md:p-6">

      {/* ------------------------------------------------
          16.1. THÔNG BÁO
      ------------------------------------------------ */}

      {toast.message && (
        <div
          className={`fixed right-5 top-5 z-[100] flex max-w-sm items-center gap-3 rounded-xl px-5 py-3 text-sm font-medium text-white shadow-xl ${
            toast.type === "error"
              ? "bg-red-600"
              : "bg-[#5c4033]"
          }`}
        >
          <span>{toast.message}</span>

          <button onClick={() => setToast({ message: "", type: "success" })}>
            <FiX />
          </button>
        </div>
      )}


      {/* ------------------------------------------------
          16.2. TIÊU ĐỀ VÀ NÚT THÊM NHÂN VIÊN
      ------------------------------------------------ */}

      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#5c4033] text-white">
              <FiUsers size={24} />
            </div>

            <div>
              <h1 className="text-2xl font-bold text-[#5c4033]">
                Quản lý nhân viên
              </h1>

              <p className="mt-1 text-sm text-[#9b806b]">
                Quản lý tài khoản và thông tin nhân sự nhà hàng
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="flex items-center justify-center gap-2 rounded-xl bg-[#5c4033] px-5 py-3 text-sm font-semibold text-white shadow-md transition hover:bg-[#76513f]"
        >
          <FiPlus size={19} />
          Thêm nhân viên
        </button>
      </div>


      {/* ------------------------------------------------
          16.3. THỐNG KÊ NHÂN VIÊN
      ------------------------------------------------ */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">

        {/* Tổng số nhân viên */}

        <div className="rounded-2xl border border-[#eadfce] bg-white p-5 shadow-sm">
          <p className="text-sm text-[#9b806b]">Tổng nhân viên</p>

          <p className="mt-2 text-3xl font-bold text-[#5c4033]">
            {pagination.total}
          </p>
        </div>

        {/* Số nhân viên đang hoạt động */}

        <div className="rounded-2xl border border-[#eadfce] bg-white p-5 shadow-sm">
          <p className="text-sm text-[#9b806b]">Đang hoạt động</p>

          <p className="mt-2 text-3xl font-bold text-emerald-600">
            {activeCount}
          </p>

          <p className="mt-1 text-xs text-[#a67c52]">
            Trong trang hiện tại
          </p>
        </div>

        {/* Số nhân viên ngừng hoạt động hoặc bị khóa */}

        <div className="rounded-2xl border border-[#eadfce] bg-white p-5 shadow-sm">
          <p className="text-sm text-[#9b806b]">Ngừng hoạt động / Bị khóa</p>

          <p className="mt-2 text-3xl font-bold text-red-500">
            {inactiveCount}
          </p>

          <p className="mt-1 text-xs text-[#a67c52]">
            Trong trang hiện tại
          </p>
        </div>
      </div>


      {/* ------------------------------------------------
          16.4. TÌM KIẾM VÀ BỘ LỌC
      ------------------------------------------------ */}

      <div className="rounded-2xl border border-[#eadfce] bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">

          {/* Tìm kiếm nhân viên */}

          <div className="relative md:col-span-2">
            <FiSearch
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#a67c52]"
              size={19}
            />

            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Tìm tên, tài khoản, số điện thoại..."
              className="w-full rounded-xl border border-[#e8dccb] bg-[#fffdf9] py-3 pl-10 pr-4 text-sm outline-none transition focus:border-[#a67c52] focus:ring-2 focus:ring-[#c8a97e]/20"
            />
          </div>

          {/* Lọc theo vai trò */}

          <select
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-[#e8dccb] bg-[#fffdf9] px-3 py-3 text-sm text-[#5c4033] outline-none focus:border-[#a67c52]"
          >
            <option value="">Tất cả vai trò</option>

            {roles.map((role) => (
              <option key={role.id} value={role.id}>
                {role.ten}
              </option>
            ))}
          </select>
          <select value={sortOrder} onChange={(e) => setSortOrder(e.target.value)}>
            <option value={"asc"}>Vai trò A-Z</option>
            <option value={"desc"}>Vai trò Z-A</option>

          </select>
          {/* Lọc theo trạng thái */}

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-[#e8dccb] bg-[#fffdf9] px-3 py-3 text-sm text-[#5c4033] outline-none focus:border-[#a67c52]"
          >
            <option value="">Tất cả trạng thái</option>
            <option value="hoat_dong">Đang hoạt động</option>
            <option value="ngung_hoat_dong">Ngừng hoạt động</option>
            <option value="bi_khoa">Bị khóa</option>
          </select>
        </div>

        {/* Xóa toàn bộ bộ lọc */}

        <div className="mt-3 flex justify-end">
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setRoleFilter("");
              setStatusFilter("");
              setPage(1);
            }}
            className="flex items-center gap-2 text-sm font-medium text-[#8b6c54] hover:text-[#5c4033]"
          >
            <FiRefreshCw size={15} />
            Xóa bộ lọc
          </button>
        </div>
      </div>


      {/* ------------------------------------------------
          16.5. BẢNG DANH SÁCH NHÂN VIÊN
      ------------------------------------------------ */}

      <div className="overflow-hidden rounded-2xl border border-[#eadfce] bg-white shadow-sm">

        {/* Tiêu đề bảng và nút tải lại */}

        <div className="flex items-center justify-between border-b border-[#eadfce] px-5 py-4">
          <div>
            <h2 className="font-bold text-[#5c4033]">
              Danh sách nhân viên
            </h2>

            <p className="mt-1 text-xs text-[#a67c52]">
              Tìm thấy {pagination.total} nhân viên
            </p>
          </div>

          <button
            type="button"
            onClick={fetchEmployees}
            className="rounded-lg p-2 text-[#8b6c54] transition hover:bg-[#f8f1e7]"
            title="Tải lại"
          >
            <FiRefreshCw size={18} />
          </button>
        </div>

        {/* Nội dung bảng */}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1050px] text-left text-sm">

            {/* Tiêu đề cột */}

            <thead className="bg-[#f8f1e7] text-xs uppercase text-[#806b5a]">
              <tr>
                <th className="px-5 py-4">Nhân viên</th>
                <th className="px-4 py-4">Tài khoản</th>
                <th className="px-4 py-4">Liên hệ</th>
                <th className="px-4 py-4">Vai trò</th>
                <th className="px-4 py-4">Ngày vào làm</th>
                <th className="px-4 py-4">Trạng thái</th>
                <th className="px-4 py-4 text-center">Thao tác</th>
              </tr>
            </thead>

            {/* Dữ liệu nhân viên */}

            <tbody className="divide-y divide-[#f0e8dd]">

              {/* Trạng thái đang tải */}

              {loading ? (
                <tr>
                  <td
                    colSpan="7"
                    className="px-5 py-14 text-center text-[#a67c52]"
                  >
                    Đang tải danh sách nhân viên...
                  </td>
                </tr>

              // Không có nhân viên phù hợp
              ) : employees.length === 0 ? (
                <tr>
                  <td
                    colSpan="7"
                    className="px-5 py-14 text-center text-[#a67c52]"
                  >
                    <FiUsers className="mx-auto mb-3" size={32} />
                    Không tìm thấy nhân viên.
                  </td>
                </tr>

              // Hiển thị danh sách nhân viên
              ) : (
                sortdEmployees.map((employee) => (
                  <tr
                    key={employee.id}
                    className="transition hover:bg-[#fffdf9]"
                  >

                    {/* Thông tin nhân viên và ảnh đại diện */}

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        {employee.anh_dai_dien ? (
                          <img
                            src={
                              employee.anh_dai_dien.startsWith("http")
                                ? employee.anh_dai_dien
                                : `${
                                    String(
                                      import.meta.env.VITE_API_URL || ""
                                    ).replace(/\/api\/?$/, "")
                                  }${employee.anh_dai_dien.startsWith("/") ? "" : "/"}${employee.anh_dai_dien}`
                            }
                            alt={employee.ho_ten}
                            className="h-11 w-11 rounded-full object-cover"
                          />
                        ) : (
                          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#f1e6d7] font-bold text-[#5c4033]">
                            {employee.ho_ten?.charAt(0)?.toUpperCase() || "N"}
                          </div>
                        )}

                        <div>
                          <p className="font-semibold text-[#5c4033]">
                            {employee.ho_ten}
                          </p>

                          <p className="mt-1 text-xs text-[#a67c52]">
                            NV{String(employee.id).padStart(3, "0")}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Tên tài khoản */}

                    <td className="px-4 py-4">
                      <span className="font-medium text-[#5c4033]">
                        {employee.ten_dang_nhap}
                      </span>
                    </td>

                    {/* Thông tin liên hệ */}

                    <td className="px-4 py-4">
                      <p className="text-[#5c4033]">
                        {formatPhone(employee.so_dien_thoai)}
                      </p>

                      <p className="mt-1 text-xs text-[#a67c52]">
                        {employee.email || "Chưa có email"}
                      </p>
                    </td>

                    {/* Vai trò nhân viên */}

                    <td className="px-4 py-4">
                      <span className="inline-flex rounded-lg bg-[#f8f1e7] px-3 py-1.5 text-xs font-semibold text-[#76513f]">
                        {employee.ten_vai_tro || employee.vai_tro}
                      </span>
                    </td>

                    {/* Ngày vào làm */}

                    <td className="px-4 py-4 text-[#806b5a]">
                      {formatDateDisplay(employee.ngay_vao_lam)}
                    </td>

                    {/* Trạng thái tài khoản */}

                    <td className="px-4 py-4">
                      <span
                        className={`inline-flex rounded-full px-3 py-1.5 text-xs font-semibold ${
                          employee.trang_thai === "hoat_dong"
                            ? "bg-emerald-50 text-emerald-700"
                            : employee.trang_thai === "bi_khoa"
                              ? "bg-red-50 text-red-700"
                              : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {STATUS_LABEL[employee.trang_thai] ||
                          employee.trang_thai}
                      </span>
                    </td>

                    {/* Các thao tác quản lý nhân viên */}

                    <td className="px-4 py-4">
                      <div className="flex items-center justify-center gap-1">

                        {/* Chỉnh sửa thông tin */}

                        <button
                          type="button"
                          onClick={() => openEdit(employee)}
                          title="Sửa thông tin"
                          className="rounded-lg p-2 text-blue-600 transition hover:bg-blue-50"
                        >
                          <FiEdit2 size={17} />
                        </button>

                        {/* Đổi mật khẩu */}

                        <button
                          type="button"
                          onClick={() => openPassword(employee)}
                          title="Đổi mật khẩu"
                          className="rounded-lg p-2 text-amber-600 transition hover:bg-amber-50"
                        >
                          <FiKey size={17} />
                        </button>

                        {/* Khóa hoặc mở khóa tài khoản */}

                        <button
                          type="button"
                          onClick={() => handleToggleStatus(employee)}
                          title={
                            employee.trang_thai === "hoat_dong"
                              ? "Ngừng hoạt động"
                              : "Mở khóa tài khoản"
                          }
                          className={`rounded-lg p-2 transition ${
                            employee.trang_thai === "hoat_dong"
                              ? "text-orange-600 hover:bg-orange-50"
                              : "text-emerald-600 hover:bg-emerald-50"
                          }`}
                        >
                          {employee.trang_thai === "hoat_dong" ? (
                            <FiLock size={17} />
                          ) : (
                            <FiUnlock size={17} />
                          )}
                        </button>

                        {/* Xóa nhân viên */}

                        <button
                          type="button"
                          onClick={() => handleDelete(employee)}
                          title="Xóa nhân viên"
                          className="rounded-lg p-2 text-red-600 transition hover:bg-red-50"
                        >
                          <FiTrash2 size={17} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>


        {/* ------------------------------------------------
            16.6. PHÂN TRANG
        ------------------------------------------------ */}

        <div className="flex flex-col items-center justify-between gap-3 border-t border-[#eadfce] px-5 py-4 sm:flex-row">
          <p className="text-xs text-[#9b806b]">
            Trang {pagination.page || 1} / {pagination.totalPages || 1}
            {" · "}
            Tổng {pagination.total} nhân viên
          </p>

          <div className="flex items-center gap-2">

            {/* Trang trước */}

            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((prev) => Math.max(1, prev - 1))}
              className="rounded-lg border border-[#e8dccb] p-2 text-[#5c4033] transition hover:bg-[#f8f1e7] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <FiChevronLeft size={18} />
            </button>

            {/* Trang hiện tại */}

            <span className="min-w-8 text-center text-sm font-semibold text-[#5c4033]">
              {page}
            </span>

            {/* Trang tiếp theo */}

            <button
              type="button"
              disabled={
                page >= (pagination.totalPages || 1) || loading
              }
              onClick={() =>
                setPage((prev) =>
                  Math.min(pagination.totalPages || 1, prev + 1)
                )
              }
              className="rounded-lg border border-[#e8dccb] p-2 text-[#5c4033] transition hover:bg-[#f8f1e7] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <FiChevronRight size={18} />
            </button>
          </div>
        </div>
      </div>


      {/* ==================================================
          17. MODAL THÊM / CẬP NHẬT NHÂN VIÊN
      ================================================== */}

      {(modal === "create" || modal === "edit") && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-black/40 p-3 sm:p-5">
          <div className="my-auto w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-2xl">

            {/* Tiêu đề modal */}

            <div className="flex items-center justify-between border-b border-[#eadfce] bg-[#fffaf3] px-5 py-4">
              <div>
                <h2 className="text-lg font-bold text-[#5c4033]">
                  {modal === "create"
                    ? "Thêm nhân viên mới"
                    : "Cập nhật nhân viên"}
                </h2>

                <p className="mt-1 text-xs text-[#a67c52]">
                  Nhập đầy đủ thông tin nhân viên
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                className="rounded-lg p-2 text-[#806b5a] hover:bg-[#f1e6d7]"
              >
                <FiX size={21} />
              </button>
            </div>

            {/* Form thông tin nhân viên */}

            <form onSubmit={handleSubmit} className="space-y-5 p-5">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">

                {/* Họ tên */}

                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-[#5c4033]">
                    Họ và tên <span className="text-red-500">*</span>
                  </label>

                  <input
                    name="ho_ten"
                    value={form.ho_ten}
                    onChange={handleChange}
                    required
                    maxLength={100}
                    placeholder="Nhập họ và tên"
                    className="w-full rounded-xl border border-[#e8dccb] px-4 py-3 text-sm outline-none focus:border-[#a67c52]"
                  />
                </div>

                {/* Tên đăng nhập */}

                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-[#5c4033]">
                    Tên đăng nhập <span className="text-red-500">*</span>
                  </label>

                  <input
                    name="ten_dang_nhap"
                    value={form.ten_dang_nhap}
                    onChange={handleChange}
                    required
                    maxLength={50}
                    placeholder="Nhập tên đăng nhập"
                    className="w-full rounded-xl border border-[#e8dccb] px-4 py-3 text-sm outline-none focus:border-[#a67c52]"
                  />
                </div>

                {/* Mật khẩu - chỉ hiển thị khi thêm mới */}

                {modal === "create" && (
                  <div>
                    <label className="mb-1.5 block text-sm font-semibold text-[#5c4033]">
                      Mật khẩu <span className="text-red-500">*</span>
                    </label>

                    <input
                      type="password"
                      name="mat_khau"
                      value={form.mat_khau}
                      onChange={handleChange}
                      required
                      minLength={8}
                      placeholder="Tối thiểu 8 ký tự"
                      className="w-full rounded-xl border border-[#e8dccb] px-4 py-3 text-sm outline-none focus:border-[#a67c52]"
                    />
                  </div>
                )}

                {/* Vai trò */}

                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-[#5c4033]">
                    Vai trò <span className="text-red-500">*</span>
                  </label>

                  <select
                    name="vai_tro_id"
                    value={form.vai_tro_id}
                    onChange={handleChange}
                    required
                    className="w-full rounded-xl border border-[#e8dccb] bg-white px-4 py-3 text-sm outline-none focus:border-[#a67c52]"
                  >
                    <option value="">-- Chọn vai trò --</option>

                    {roles.map((role) => (
                      <option key={role.id} value={role.id}>
                        {role.ten} ({role.ma})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Số điện thoại */}

                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-[#5c4033]">
                    Số điện thoại
                  </label>

                  <input
                    name="so_dien_thoai"
                    value={form.so_dien_thoai}
                    onChange={handleChange}
                    maxLength={20}
                    placeholder="Nhập số điện thoại"
                    className="w-full rounded-xl border border-[#e8dccb] px-4 py-3 text-sm outline-none focus:border-[#a67c52]"
                  />
                </div>

                {/* Email */}

                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-[#5c4033]">
                    Email
                  </label>

                  <input
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={handleChange}
                    maxLength={100}
                    placeholder="example@gmail.com"
                    className="w-full rounded-xl border border-[#e8dccb] px-4 py-3 text-sm outline-none focus:border-[#a67c52]"
                  />
                </div>

                {/* Giới tính */}

                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-[#5c4033]">
                    Giới tính
                  </label>

                  <select
                    name="gioi_tinh"
                    value={form.gioi_tinh}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-[#e8dccb] bg-white px-4 py-3 text-sm outline-none focus:border-[#a67c52]"
                  >
                    <option value="nam">Nam</option>
                    <option value="nu">Nữ</option>
                    <option value="khac">Khác</option>
                  </select>
                </div>

                {/* Ngày sinh */}

                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-[#5c4033]">
                    Ngày sinh
                  </label>

                  <input
                    type="date"
                    name="ngay_sinh"
                    value={form.ngay_sinh}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-[#e8dccb] px-4 py-3 text-sm outline-none focus:border-[#a67c52]"
                  />
                </div>

                {/* Ngày vào làm */}

                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-[#5c4033]">
                    Ngày vào làm
                  </label>

                  <input
                    type="date"
                    name="ngay_vao_lam"
                    value={form.ngay_vao_lam}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-[#e8dccb] px-4 py-3 text-sm outline-none focus:border-[#a67c52]"
                  />
                </div>

                {/* Địa chỉ */}

                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-[#5c4033]">
                    Địa chỉ
                  </label>

                  <input
                    name="dia_chi"
                    value={form.dia_chi}
                    onChange={handleChange}
                    maxLength={255}
                    placeholder="Nhập địa chỉ"
                    className="w-full rounded-xl border border-[#e8dccb] px-4 py-3 text-sm outline-none focus:border-[#a67c52]"
                  />
                </div>

                {/* Trạng thái */}

                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-[#5c4033]">
                    Trạng thái
                  </label>

                  <select
                    name="trang_thai"
                    value={form.trang_thai}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-[#e8dccb] bg-white px-4 py-3 text-sm outline-none focus:border-[#a67c52]"
                  >
                    <option value="hoat_dong">Đang hoạt động</option>
                    <option value="ngung_hoat_dong">Ngừng hoạt động</option>
                    <option value="bi_khoa">Bị khóa</option>
                  </select>
                </div>
              </div>

              {/* Nút thao tác form */}

              <div className="flex flex-col-reverse justify-end gap-3 border-t border-[#eadfce] pt-4 sm:flex-row">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="rounded-xl border border-[#e8dccb] px-5 py-3 text-sm font-semibold text-[#806b5a] hover:bg-[#fffaf3]"
                >
                  Hủy
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#5c4033] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#76513f] disabled:opacity-60"
                >
                  {saving
                    ? "Đang lưu..."
                    : modal === "create"
                      ? "Thêm nhân viên"
                      : "Lưu thay đổi"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}


      {/* ==================================================
          18. MODAL ĐỔI MẬT KHẨU
      ================================================== */}

      {modal === "password" && selected && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">

            {/* Tiêu đề modal */}

            <div className="flex items-center justify-between border-b border-[#eadfce] bg-[#fffaf3] px-5 py-4">
              <div>
                <h2 className="text-lg font-bold text-[#5c4033]">
                  Đổi mật khẩu
                </h2>

                <p className="mt-1 text-xs text-[#a67c52]">
                  Nhân viên: {selected.ho_ten}
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                className="rounded-lg p-2 text-[#806b5a] hover:bg-[#f1e6d7]"
              >
                <FiX size={21} />
              </button>
            </div>

            {/* Form đổi mật khẩu */}

            <form
              onSubmit={handleChangePassword}
              className="space-y-4 p-5"
            >

              {/* Mật khẩu mới */}

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-[#5c4033]">
                  Mật khẩu mới
                </label>

                <input
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={passwordForm.mat_khau_moi}
                  onChange={(e) =>
                    setPasswordForm((prev) => ({
                      ...prev,
                      mat_khau_moi: e.target.value,
                    }))
                  }
                  placeholder="Nhập mật khẩu mới"
                  className="w-full rounded-xl border border-[#e8dccb] px-4 py-3 text-sm outline-none focus:border-[#a67c52]"
                />
              </div>

              {/* Xác nhận mật khẩu */}

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-[#5c4033]">
                  Xác nhận mật khẩu
                </label>

                <input
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={passwordForm.xac_nhan_mat_khau}
                  onChange={(e) =>
                    setPasswordForm((prev) => ({
                      ...prev,
                      xac_nhan_mat_khau: e.target.value,
                    }))
                  }
                  placeholder="Nhập lại mật khẩu mới"
                  className="w-full rounded-xl border border-[#e8dccb] px-4 py-3 text-sm outline-none focus:border-[#a67c52]"
                />
              </div>

              {/* Lưu ý về mật khẩu */}

              <p className="rounded-xl bg-[#f8f1e7] p-3 text-xs leading-5 text-[#806b5a]">
                Mật khẩu mới phải có ít nhất 8 ký tự. Hệ thống sẽ mã hóa
                mật khẩu trước khi lưu vào cơ sở dữ liệu.
              </p>

              {/* Nút thao tác */}

              <div className="flex justify-end gap-3 border-t border-[#eadfce] pt-4">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="rounded-xl border border-[#e8dccb] px-5 py-3 text-sm font-semibold text-[#806b5a]"
                >
                  Hủy
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-2 rounded-xl bg-[#5c4033] px-5 py-3 text-sm font-semibold text-white hover:bg-[#76513f] disabled:opacity-60"
                >
                  <FiKey size={16} />

                  {saving ? "Đang cập nhật..." : "Đổi mật khẩu"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}