// ======================================================
// 1. IMPORT MODEL VÀ CÁC THƯ VIỆN
// ======================================================

const bcrypt = require("bcryptjs");
const model = require("../models/nhanVienModel");
const ghiNhatKy = require("../utils/ghiNhatKy");

// ======================================================
// 2. KHAI BÁO CÁC GIÁ TRỊ HỢP LỆ
// ======================================================

// ------------------------------------------------------
// 2.1. Các trạng thái nhân viên
// ------------------------------------------------------

const validStatus = [
  "hoat_dong",
  "ngung_hoat_dong",
  "bi_khoa",
];

// ------------------------------------------------------
// 2.2. Các giới tính hợp lệ
// ------------------------------------------------------

const validGender = ["nam", "nu", "khac"];

// ======================================================
// 3. LẤY DANH SÁCH NHÂN VIÊN
// ======================================================

const getAll = async (req, res) => {
  try {
    // --------------------------------------------------
    // 3.1. Xử lý phân trang
    // --------------------------------------------------

    const page = Math.max(1, Number(req.query.page) || 1);

    const limit = Math.min(
      100,
      Math.max(1, Number(req.query.limit) || 10)
    );

    // --------------------------------------------------
    // 3.2. Lấy danh sách theo điều kiện tìm kiếm và lọc
    // --------------------------------------------------

    const result = await model.getAll({
      search: String(req.query.search || "").trim(),
      vai_tro_id: req.query.vai_tro_id || "",
      trang_thai: req.query.trang_thai || "",
      page,
      limit,
    });

    // --------------------------------------------------
    // 3.3. Trả về danh sách và thông tin phân trang
    // --------------------------------------------------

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

// ======================================================
// 4. LẤY CHI TIẾT NHÂN VIÊN
// ======================================================

const getById = async (req, res) => {
  try {
    // --------------------------------------------------
    // 4.1. Tìm nhân viên theo ID
    // --------------------------------------------------

    const employee = await model.getById(req.params.id);

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy nhân viên.",
      });
    }

    // --------------------------------------------------
    // 4.2. Trả về thông tin nhân viên
    // --------------------------------------------------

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

// ======================================================
// 5. LẤY DANH SÁCH VAI TRÒ
// ======================================================

const getRoles = async (req, res) => {
  try {
    // --------------------------------------------------
    // 5.1. Lấy danh sách vai trò từ model
    // --------------------------------------------------

    const roles = await model.getRoles();

    // --------------------------------------------------
    // 5.2. Trả về danh sách vai trò
    // --------------------------------------------------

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

// ======================================================
// 6. THÊM NHÂN VIÊN
// ======================================================

const create = async (req, res) => {
  try {
    // --------------------------------------------------
    // 6.1. LẤY DỮ LIỆU TỪ REQUEST
    // --------------------------------------------------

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

    // --------------------------------------------------
    // 6.2. KIỂM TRA CÁC TRƯỜNG BẮT BUỘC
    // --------------------------------------------------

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

    // --------------------------------------------------
    // 6.3. KIỂM TRA ĐỘ DÀI MẬT KHẨU
    // --------------------------------------------------

    if (mat_khau.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Mật khẩu phải có ít nhất 8 ký tự.",
      });
    }

    // --------------------------------------------------
    // 6.4. KIỂM TRA GIỚI TÍNH VÀ TRẠNG THÁI
    // --------------------------------------------------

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

    // --------------------------------------------------
    // 6.5. KIỂM TRA VAI TRÒ TỒN TẠI
    // --------------------------------------------------

    const roleExists = (await model.getRoles()).some(
      (role) => Number(role.id) === Number(vai_tro_id)
    );

    if (!roleExists) {
      return res.status(400).json({
        success: false,
        message: "Vai trò không tồn tại.",
      });
    }

    // --------------------------------------------------
    // 6.6. KIỂM TRA TÊN ĐĂNG NHẬP VÀ EMAIL TRÙNG LẶP
    // --------------------------------------------------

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

    // --------------------------------------------------
    // 6.7. MÃ HÓA MẬT KHẨU
    // --------------------------------------------------

    const mat_khau_hash = await bcrypt.hash(mat_khau, 12);

    // --------------------------------------------------
    // 6.8. LƯU THÔNG TIN NHÂN VIÊN
    // --------------------------------------------------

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

    // --------------------------------------------------
    // 6.9. GHI NHẬT KÝ THÊM NHÂN VIÊN
    // --------------------------------------------------

    await ghiNhatKy(
      req,
      "THEM_MOI",
      "NHAN_VIEN",
      id,
      `Thêm nhân viên ${ho_ten.trim()} (${ten_dang_nhap.trim()})`
    );

    // --------------------------------------------------
    // 6.10. TRẢ VỀ KẾT QUẢ
    // --------------------------------------------------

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

// ======================================================
// 7. CẬP NHẬT THÔNG TIN NHÂN VIÊN
// ======================================================

const update = async (req, res) => {
  try {
    // --------------------------------------------------
    // 7.1. KIỂM TRA ID NHÂN VIÊN
    // --------------------------------------------------

    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "ID nhân viên không hợp lệ.",
      });
    }

    // --------------------------------------------------
    // 7.2. KIỂM TRA NHÂN VIÊN TỒN TẠI
    // --------------------------------------------------

    const oldEmployee = await model.getById(id);

    if (!oldEmployee) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy nhân viên.",
      });
    }

    // --------------------------------------------------
    // 7.3. LẤY DỮ LIỆU CẬP NHẬT
    // --------------------------------------------------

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

    // --------------------------------------------------
    // 7.4. KIỂM TRA CÁC TRƯỜNG BẮT BUỘC
    // --------------------------------------------------

    if (!ho_ten?.trim() || !ten_dang_nhap?.trim() || !vai_tro_id) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng nhập họ tên, tài khoản và vai trò.",
      });
    }

    // --------------------------------------------------
    // 7.5. KIỂM TRA GIỚI TÍNH VÀ TRẠNG THÁI
    // --------------------------------------------------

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

    // --------------------------------------------------
    // 7.6. KIỂM TRA VAI TRÒ TỒN TẠI
    // --------------------------------------------------

    const roles = await model.getRoles();

    if (!roles.some((role) => Number(role.id) === Number(vai_tro_id))) {
      return res.status(400).json({
        success: false,
        message: "Vai trò không tồn tại.",
      });
    }

    // --------------------------------------------------
    // 7.7. KIỂM TRA TÊN ĐĂNG NHẬP TRÙNG LẶP
    // --------------------------------------------------

    const duplicateUsername = await model.getByUsername(
      ten_dang_nhap.trim()
    );

    if (duplicateUsername && Number(duplicateUsername.id) !== id) {
      return res.status(409).json({
        success: false,
        message: "Tên đăng nhập đã được sử dụng.",
      });
    }

    // --------------------------------------------------
    // 7.8. KIỂM TRA EMAIL TRÙNG LẶP
    // --------------------------------------------------

    const duplicateEmail = await model.getByEmail(email?.trim(), id);

    if (duplicateEmail) {
      return res.status(409).json({
        success: false,
        message: "Email đã được sử dụng.",
      });
    }

    // --------------------------------------------------
    // 7.9. CẬP NHẬT THÔNG TIN NHÂN VIÊN
    // --------------------------------------------------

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

    // --------------------------------------------------
    // 7.10. GHI NHẬT KÝ CẬP NHẬT NHÂN VIÊN
    // --------------------------------------------------

    await ghiNhatKy(
      req,
      "CAP_NHAT",
      "NHAN_VIEN",
      id,
      `Cập nhật thông tin nhân viên ${oldEmployee.ho_ten} thành ${ho_ten.trim()}`
    );

    // --------------------------------------------------
    // 7.11. TRẢ VỀ KẾT QUẢ
    // --------------------------------------------------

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

// ======================================================
// 8. ĐỔI MẬT KHẨU NHÂN VIÊN
// ======================================================

const changePassword = async (req, res) => {
  try {
    // --------------------------------------------------
    // 8.1. LẤY ID VÀ THÔNG TIN MẬT KHẨU
    // --------------------------------------------------

    const id = Number(req.params.id);
    const { mat_khau_moi, xac_nhan_mat_khau } = req.body || {};

    // --------------------------------------------------
    // 8.2. KIỂM TRA ID NHÂN VIÊN
    // --------------------------------------------------

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "ID nhân viên không hợp lệ.",
      });
    }

    // --------------------------------------------------
    // 8.3. KIỂM TRA MẬT KHẨU MỚI
    // --------------------------------------------------

    if (
      typeof mat_khau_moi !== "string" ||
      mat_khau_moi.length < 8
    ) {
      return res.status(400).json({
        success: false,
        message: "Mật khẩu mới phải có ít nhất 8 ký tự.",
      });
    }

    // --------------------------------------------------
    // 8.4. KIỂM TRA MẬT KHẨU XÁC NHẬN
    // --------------------------------------------------

    if (mat_khau_moi !== xac_nhan_mat_khau) {
      return res.status(400).json({
        success: false,
        message: "Mật khẩu xác nhận không khớp.",
      });
    }

    // --------------------------------------------------
    // 8.5. KIỂM TRA NHÂN VIÊN TỒN TẠI
    // --------------------------------------------------

    const employee = await model.getById(id);

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy nhân viên.",
      });
    }

    // --------------------------------------------------
    // 8.6. MÃ HÓA VÀ CẬP NHẬT MẬT KHẨU
    // --------------------------------------------------

    const passwordHash = await bcrypt.hash(mat_khau_moi, 12);

    await model.updatePassword(id, passwordHash);

    // --------------------------------------------------
    // 8.7. GHI NHẬT KÝ ĐỔI MẬT KHẨU
    // --------------------------------------------------

    // Không ghi mật khẩu vào nhật ký.
    await ghiNhatKy(
      req,
      "DOI_MAT_KHAU",
      "NHAN_VIEN",
      id,
      `Đổi mật khẩu cho nhân viên ${employee.ho_ten}`
    );

    // --------------------------------------------------
    // 8.8. TRẢ VỀ KẾT QUẢ
    // --------------------------------------------------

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

// ======================================================
// 9. CẬP NHẬT TRẠNG THÁI NHÂN VIÊN
// ======================================================

const updateStatus = async (req, res) => {
  try {
    // --------------------------------------------------
    // 9.1. LẤY ID VÀ TRẠNG THÁI MỚI
    // --------------------------------------------------

    const id = Number(req.params.id);
    const { trang_thai } = req.body || {};

    // --------------------------------------------------
    // 9.2. KIỂM TRA TRẠNG THÁI HỢP LỆ
    // --------------------------------------------------

    if (!validStatus.includes(trang_thai)) {
      return res.status(400).json({
        success: false,
        message: "Trạng thái không hợp lệ.",
      });
    }

    // --------------------------------------------------
    // 9.3. KIỂM TRA NHÂN VIÊN TỒN TẠI
    // --------------------------------------------------

    const employee = await model.getById(id);

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy nhân viên.",
      });
    }

    // --------------------------------------------------
    // 9.4. CẬP NHẬT TRẠNG THÁI
    // --------------------------------------------------

    await model.updateStatus(id, trang_thai);

    // --------------------------------------------------
    // 9.5. GHI NHẬT KÝ CẬP NHẬT TRẠNG THÁI
    // --------------------------------------------------

    await ghiNhatKy(
      req,
      "CAP_NHAT",
      "NHAN_VIEN",
      id,
      `Cập nhật trạng thái nhân viên ${employee.ho_ten} từ ${employee.trang_thai} thành ${trang_thai}`
    );

    // --------------------------------------------------
    // 9.6. TRẢ VỀ KẾT QUẢ
    // --------------------------------------------------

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

// ======================================================
// 10. XÓA NHÂN VIÊN
// ======================================================

const remove = async (req, res) => {
  try {
    // --------------------------------------------------
    // 10.1. KIỂM TRA ID NHÂN VIÊN
    // --------------------------------------------------

    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "ID nhân viên không hợp lệ.",
      });
    }

    // --------------------------------------------------
    // 10.2. KIỂM TRA KHÔNG TỰ XÓA TÀI KHOẢN ĐANG ĐĂNG NHẬP
    // --------------------------------------------------

    if (Number(req.user?.nhan_vien_id) === id) {
      return res.status(400).json({
        success: false,
        message: "Không thể tự xóa tài khoản đang đăng nhập.",
      });
    }

    // --------------------------------------------------
    // 10.3. KIỂM TRA NHÂN VIÊN TỒN TẠI
    // --------------------------------------------------

    const employee = await model.getById(id);

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy nhân viên.",
      });
    }

    // --------------------------------------------------
    // 10.4. THỰC HIỆN XÓA NHÂN VIÊN
    // --------------------------------------------------

    try {
      await model.remove(id);
    } catch (error) {
      // Không cho xóa nếu nhân viên đã phát sinh dữ liệu liên quan.
      if (error.code === "ER_ROW_IS_REFERENCED_2") {
        return res.status(409).json({
          success: false,
          message:
            "Nhân viên đã phát sinh dữ liệu, hãy ngừng hoạt động thay vì xóa.",
        });
      }

      throw error;
    }

    // --------------------------------------------------
    // 10.5. GHI NHẬT KÝ XÓA NHÂN VIÊN
    // --------------------------------------------------

    await ghiNhatKy(
      req,
      "XOA",
      "NHAN_VIEN",
      id,
      `Xóa nhân viên ${employee.ho_ten} (${employee.ten_dang_nhap})`
    );

    // --------------------------------------------------
    // 10.6. TRẢ VỀ KẾT QUẢ
    // --------------------------------------------------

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

// ======================================================
// 11. EXPORT CÁC HÀM CONTROLLER
// ======================================================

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