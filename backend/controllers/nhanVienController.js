
const bcrypt = require("bcryptjs");
const model = require("../models/nhanVienModel");
const ghiNhatKy = require("../utils/ghiNhatKy");

const validStatus = [
  "hoat_dong",
  "ngung_hoat_dong",
  "bi_khoa",
];

const validGender = ["nam", "nu", "khac"];

// ==============================
// DANH SÁCH NHÂN VIÊN
// ==============================
const getAll = async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(
      100,
      Math.max(1, Number(req.query.limit) || 10)
    );

    const result = await model.getAll({
      search: String(req.query.search || "").trim(),
      vai_tro_id: req.query.vai_tro_id || "",
      trang_thai: req.query.trang_thai || "",
      page,
      limit,
    });

    return res.json({
      success: true,
      data: result.data,
      pagination: {
        page,
        limit,
        total: result.total,
        totalPages: Math.ceil(result.total / limit),
      },
    });
  } catch (error) {
    console.error("getAll employees:", error);

    return res.status(500).json({
      success: false,
      message: "Không thể lấy danh sách nhân viên.",
    });
  }
};

// ==============================
// CHI TIẾT NHÂN VIÊN
// ==============================
const getById = async (req, res) => {
  try {
    const employee = await model.getById(req.params.id);

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy nhân viên.",
      });
    }

    return res.json({
      success: true,
      data: employee,
    });
  } catch (error) {
    console.error("getById employee:", error);

    return res.status(500).json({
      success: false,
      message: "Không thể lấy thông tin nhân viên.",
    });
  }
};

// ==============================
// DANH SÁCH VAI TRÒ
// ==============================
const getRoles = async (req, res) => {
  try {
    const roles = await model.getRoles();

    return res.json({
      success: true,
      data: roles,
    });
  } catch (error) {
    console.error("getRoles:", error);

    return res.status(500).json({
      success: false,
      message: "Không thể lấy danh sách vai trò.",
    });
  }
};

// ==============================
// THÊM NHÂN VIÊN
// ==============================
const create = async (req, res) => {
  try {
    const {
      vai_tro_id,
      ho_ten,
      ten_dang_nhap,
      mat_khau,
      so_dien_thoai,
      email,
      dia_chi,
      gioi_tinh,
      ngay_sinh,
      ngay_vao_lam,
      trang_thai,
    } = req.body || {};

    if (
      !ho_ten?.trim() ||
      !ten_dang_nhap?.trim() ||
      !mat_khau ||
      !vai_tro_id
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Vui lòng nhập họ tên, tài khoản, mật khẩu và vai trò.",
      });
    }

    if (mat_khau.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Mật khẩu phải có ít nhất 8 ký tự.",
      });
    }

    if (!validGender.includes(gioi_tinh || "khac")) {
      return res.status(400).json({
        success: false,
        message: "Giới tính không hợp lệ.",
      });
    }

    if (!validStatus.includes(trang_thai || "hoat_dong")) {
      return res.status(400).json({
        success: false,
        message: "Trạng thái không hợp lệ.",
      });
    }

    const roleExists = (await model.getRoles()).some(
      (role) => Number(role.id) === Number(vai_tro_id)
    );

    if (!roleExists) {
      return res.status(400).json({
        success: false,
        message: "Vai trò không tồn tại.",
      });
    }

    if (await model.getByUsername(ten_dang_nhap.trim())) {
      return res.status(409).json({
        success: false,
        message: "Tên đăng nhập đã được sử dụng.",
      });
    }

    if (email && await model.getByEmail(email.trim())) {
      return res.status(409).json({
        success: false,
        message: "Email đã được sử dụng.",
      });
    }

    const mat_khau_hash = await bcrypt.hash(mat_khau, 12);

    const id = await model.create({
      vai_tro_id,
      ho_ten: ho_ten.trim(),
      ten_dang_nhap: ten_dang_nhap.trim(),
      mat_khau_hash,
      so_dien_thoai: so_dien_thoai || null,
      email: email?.trim() || null,
      dia_chi: dia_chi || null,
      gioi_tinh: gioi_tinh || "khac",
      ngay_sinh: ngay_sinh || null,
      ngay_vao_lam: ngay_vao_lam || null,
      trang_thai: trang_thai || "hoat_dong",
    });

    // Ghi nhật ký sau khi thêm thành công
    await ghiNhatKy(
      req,
      "THEM_MOI",
      "NHAN_VIEN",
      id,
      `Thêm nhân viên ${ho_ten.trim()} (${ten_dang_nhap.trim()})`
    );

    return res.status(201).json({
      success: true,
      message: "Thêm nhân viên thành công.",
      data: { id },
    });
  } catch (error) {
    console.error("create employee:", error);

    return res.status(500).json({
      success: false,
      message: "Không thể thêm nhân viên.",
    });
  }
};

// ==============================
// CẬP NHẬT NHÂN VIÊN
// ==============================
const update = async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "ID nhân viên không hợp lệ.",
      });
    }

    const oldEmployee = await model.getById(id);

    if (!oldEmployee) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy nhân viên.",
      });
    }

    const {
      vai_tro_id,
      ho_ten,
      ten_dang_nhap,
      so_dien_thoai,
      email,
      dia_chi,
      gioi_tinh,
      ngay_sinh,
      ngay_vao_lam,
      trang_thai,
    } = req.body || {};

    if (!ho_ten?.trim() || !ten_dang_nhap?.trim() || !vai_tro_id) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng nhập họ tên, tài khoản và vai trò.",
      });
    }

    if (!validGender.includes(gioi_tinh || "khac")) {
      return res.status(400).json({
        success: false,
        message: "Giới tính không hợp lệ.",
      });
    }

    if (!validStatus.includes(trang_thai)) {
      return res.status(400).json({
        success: false,
        message: "Trạng thái không hợp lệ.",
      });
    }

    const roles = await model.getRoles();

    if (!roles.some((role) => Number(role.id) === Number(vai_tro_id))) {
      return res.status(400).json({
        success: false,
        message: "Vai trò không tồn tại.",
      });
    }

    const duplicateUsername = await model.getByUsername(
      ten_dang_nhap.trim()
    );

    if (duplicateUsername && Number(duplicateUsername.id) !== id) {
      return res.status(409).json({
        success: false,
        message: "Tên đăng nhập đã được sử dụng.",
      });
    }

    const duplicateEmail = await model.getByEmail(email?.trim(), id);

    if (duplicateEmail) {
      return res.status(409).json({
        success: false,
        message: "Email đã được sử dụng.",
      });
    }

    await model.update(id, {
      vai_tro_id,
      ho_ten: ho_ten.trim(),
      ten_dang_nhap: ten_dang_nhap.trim(),
      so_dien_thoai: so_dien_thoai || null,
      email: email?.trim() || null,
      dia_chi: dia_chi || null,
      gioi_tinh: gioi_tinh || "khac",
      ngay_sinh: ngay_sinh || null,
      ngay_vao_lam: ngay_vao_lam || null,
      trang_thai,
    });

    // Ghi nhật ký sau khi cập nhật thành công
    await ghiNhatKy(
      req,
      "CAP_NHAT",
      "NHAN_VIEN",
      id,
      `Cập nhật thông tin nhân viên ${oldEmployee.ho_ten} thành ${ho_ten.trim()}`
    );

    return res.json({
      success: true,
      message: "Cập nhật nhân viên thành công.",
    });
  } catch (error) {
    console.error("update employee:", error);

    return res.status(500).json({
      success: false,
      message: "Không thể cập nhật nhân viên.",
    });
  }
};

// ==============================
// ĐỔI MẬT KHẨU
// ==============================
const changePassword = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { mat_khau_moi, xac_nhan_mat_khau } = req.body || {};

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "ID nhân viên không hợp lệ.",
      });
    }

    if (
      typeof mat_khau_moi !== "string" ||
      mat_khau_moi.length < 8
    ) {
      return res.status(400).json({
        success: false,
        message: "Mật khẩu mới phải có ít nhất 8 ký tự.",
      });
    }

    if (mat_khau_moi !== xac_nhan_mat_khau) {
      return res.status(400).json({
        success: false,
        message: "Mật khẩu xác nhận không khớp.",
      });
    }

    const employee = await model.getById(id);

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy nhân viên.",
      });
    }

    const passwordHash = await bcrypt.hash(mat_khau_moi, 12);

    await model.updatePassword(id, passwordHash);

    // Không ghi mật khẩu vào nhật ký
    await ghiNhatKy(
      req,
      "DOI_MAT_KHAU",
      "NHAN_VIEN",
      id,
      `Đổi mật khẩu cho nhân viên ${employee.ho_ten}`
    );

    return res.json({
      success: true,
      message: "Đổi mật khẩu thành công.",
    });
  } catch (error) {
    console.error("changePassword:", error);

    return res.status(500).json({
      success: false,
      message: "Không thể đổi mật khẩu.",
    });
  }
};

// ==============================
// CẬP NHẬT TRẠNG THÁI
// ==============================
const updateStatus = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { trang_thai } = req.body || {};

    if (!validStatus.includes(trang_thai)) {
      return res.status(400).json({
        success: false,
        message: "Trạng thái không hợp lệ.",
      });
    }

    const employee = await model.getById(id);

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy nhân viên.",
      });
    }

    await model.updateStatus(id, trang_thai);

    // Ghi nhật ký sau khi cập nhật thành công
    await ghiNhatKy(
      req,
      "CAP_NHAT",
      "NHAN_VIEN",
      id,
      `Cập nhật trạng thái nhân viên ${employee.ho_ten} từ ${employee.trang_thai} thành ${trang_thai}`
    );

    return res.json({
      success: true,
      message: "Cập nhật trạng thái thành công.",
    });
  } catch (error) {
    console.error("updateStatus:", error);

    return res.status(500).json({
      success: false,
      message: "Không thể cập nhật trạng thái.",
    });
  }
};

// ==============================
// XÓA NHÂN VIÊN
// ==============================
const remove = async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "ID nhân viên không hợp lệ.",
      });
    }

    if (Number(req.user?.nhan_vien_id) === id) {
      return res.status(400).json({
        success: false,
        message: "Không thể tự xóa tài khoản đang đăng nhập.",
      });
    }

    const employee = await model.getById(id);

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy nhân viên.",
      });
    }

    try {
      await model.remove(id);
    } catch (error) {
      if (error.code === "ER_ROW_IS_REFERENCED_2") {
        return res.status(409).json({
          success: false,
          message:
            "Nhân viên đã phát sinh dữ liệu, hãy ngừng hoạt động thay vì xóa.",
        });
      }

      throw error;
    }

    // Ghi nhật ký sau khi xóa thành công
    await ghiNhatKy(
      req,
      "XOA",
      "NHAN_VIEN",
      id,
      `Xóa nhân viên ${employee.ho_ten} (${employee.ten_dang_nhap})`
    );

    return res.json({
      success: true,
      message: "Xóa nhân viên thành công.",
    });
  } catch (error) {
    console.error("remove employee:", error);

    return res.status(500).json({
      success: false,
      message: "Không thể xóa nhân viên.",
    });
  }
};

module.exports = {
  getAll,
  getById,
  getRoles,
  create,
  update,
  changePassword,
  updateStatus,
  remove,
};
