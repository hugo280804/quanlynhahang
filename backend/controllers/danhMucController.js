// ======================================================
// 1. IMPORT CÁC MODULE
// ======================================================

const DanhMucModel = require("../models/danhMucModel");
const ghiNhatKy = require("../utils/ghiNhatKy");

// ======================================================
// 2. CẤU HÌNH VÀ KIỂM TRA DỮ LIỆU
// ======================================================

// Các trạng thái hợp lệ của danh mục
const STATUSES = ["hoat_dong", "ngung_hoat_dong"];

// ------------------------------------------------------
// 2.1. Kiểm tra dữ liệu danh mục
// ------------------------------------------------------

function validate(data) {
  // Kiểm tra tên danh mục
  if (typeof data.ten !== "string" || !data.ten.trim()) {
    return "Tên danh mục không được để trống.";
  }

  // Kiểm tra độ dài tên danh mục
  if (data.ten.trim().length > 100) {
    return "Tên danh mục tối đa 100 ký tự.";
  }

  // Kiểm tra kiểu dữ liệu mô tả
  if (data.mo_ta != null && typeof data.mo_ta !== "string") {
    return "Mô tả danh mục không hợp lệ.";
  }

  // Kiểm tra thứ tự hiển thị
  const order = Number(data.thu_tu ?? 0);

  if (!Number.isInteger(order) || order < 0) {
    return "Thứ tự phải là số nguyên không âm.";
  }

  // Kiểm tra trạng thái danh mục
  if (
    data.trang_thai !== undefined &&
    !STATUSES.includes(data.trang_thai)
  ) {
    return "Trạng thái danh mục không hợp lệ.";
  }

  return null;
}

// ------------------------------------------------------
// 2.2. Xử lý lỗi trùng dữ liệu và lỗi máy chủ
// ------------------------------------------------------

function handleDuplicate(res, error) {
  // Tên danh mục đã tồn tại
  if (error.code === "ER_DUP_ENTRY") {
    return res.status(409).json({
      success: false,
      message: "Tên danh mục đã tồn tại.",
    });
  }

  // Ghi lỗi vào console để phục vụ kiểm tra
  console.error("Lỗi danh mục:", error);

  return res.status(500).json({
    success: false,
    message: "Có lỗi xảy ra khi xử lý danh mục.",
  });
}

// ======================================================
// 3. KHAI BÁO DANH MỤC CONTROLLER
// ======================================================

const DanhMucController = {
  // ----------------------------------------------------
  // 3.1. Lấy danh sách danh mục
  // ----------------------------------------------------

  async getAll(req, res) {
    try {
      const data = await DanhMucModel.getAll();

      return res.json({
        success: true,
        data,
      });
    } catch (error) {
      return handleDuplicate(res, error);
    }
  },

  // ----------------------------------------------------
  // 3.2. Lấy thông tin danh mục theo ID
  // ----------------------------------------------------

  async getById(req, res) {
    try {
      const id = Number(req.params.id);

      // Kiểm tra ID danh mục
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
          success: false,
          message: "ID danh mục không hợp lệ.",
        });
      }

      const data = await DanhMucModel.getById(id);

      // Kiểm tra danh mục có tồn tại hay không
      if (!data) {
        return res.status(404).json({
          success: false,
          message: "Không tìm thấy danh mục.",
        });
      }

      return res.json({
        success: true,
        data,
      });
    } catch (error) {
      return handleDuplicate(res, error);
    }
  },

  // ----------------------------------------------------
  // 3.3. Thêm danh mục mới
  // ----------------------------------------------------

  async create(req, res) {
    try {
      // Kiểm tra dữ liệu đầu vào
      const errorMessage = validate(req.body);

      if (errorMessage) {
        return res.status(400).json({
          success: false,
          message: errorMessage,
        });
      }

      // Chuẩn hóa dữ liệu trước khi lưu

      const data = {
        ...req.body,
        ten: req.body.ten.trim(),
        mo_ta: req.body.mo_ta ?? current.mo_ta,
        trang_thai: req.body.trang_thai ?? current.trang_thai,
        thu_tu: req.body.thu_tu ?? current.thu_tu,
      };

      // Kiểm tra lại trạng thái sau khi chuẩn hóa
      if (!STATUSES.includes(data.trang_thai)) {
        return res.status(400).json({
          success: false,
          message: "Trạng thái danh mục không hợp lệ.",
        });
      }

      // Thêm danh mục vào cơ sở dữ liệu
      const result = await DanhMucModel.create(data);

      // Xác định ID danh mục vừa thêm
      const danhMucId =
        result?.id ??
        result?.danh_muc_id ??
        result?.insertId ??
        null;

      // Ghi nhật ký sau khi thêm thành công
      await ghiNhatKy(
        req,
        "THEM_MOI",
        "DANH_MUC",
        danhMucId,
        `Thêm danh mục ${data.ten}`
      );

      return res.status(201).json({
        success: true,
        message: "Thêm danh mục thành công.",
        data: result,
      });
    } catch (error) {
      // Xử lý lỗi trùng tên danh mục
      if (error.code === "ER_DUP_ENTRY") {
        return handleDuplicate(res, error);
      }

      console.error("Thêm danh mục:", error);

      return res.status(500).json({
        success: false,
        message: "Không thể thêm danh mục.",
      });
    }
  },

  // ----------------------------------------------------
  // 3.4. Cập nhật thông tin danh mục
  // ----------------------------------------------------

  async update(req, res) {
    try {
      const id = Number(req.params.id);

      // Kiểm tra ID danh mục
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
          success: false,
          message: "ID danh mục không hợp lệ.",
        });
      }

      // Kiểm tra dữ liệu cập nhật
      const errorMessage = validate(req.body);

      if (errorMessage) {
        return res.status(400).json({
          success: false,
          message: errorMessage,
        });
      }

      // Kiểm tra danh mục hiện tại có tồn tại hay không
      const current = await DanhMucModel.getById(id);

      if (!current) {
        return res.status(404).json({
          success: false,
          message: "Không tìm thấy danh mục.",
        });
      }

      // Chuẩn hóa dữ liệu cập nhật
      const data = {
        ...req.body,
        ten: req.body.ten.trim(),
        trang_thai: req.body.trang_thai || "hoat_dong",
        thu_tu: Number(req.body.thu_tu ?? 0),
      };

      // Kiểm tra lại trạng thái sau khi chuẩn hóa
      if (!STATUSES.includes(data.trang_thai)) {
        return res.status(400).json({
          success: false,
          message: "Trạng thái danh mục không hợp lệ.",
        });
      }

      // Cập nhật danh mục trong cơ sở dữ liệu
      const result = await DanhMucModel.update(id, data);

      // Ghi nhật ký sau khi cập nhật thành công
      await ghiNhatKy(
        req,
        "CAP_NHAT",
        "DANH_MUC",
        id,
        `Cập nhật danh mục ${current.ten} thành ${data.ten}`
      );

      return res.json({
        success: true,
        message: "Cập nhật danh mục thành công.",
        data: result,
      });
    } catch (error) {
      // Xử lý lỗi trùng tên danh mục
      if (error.code === "ER_DUP_ENTRY") {
        return handleDuplicate(res, error);
      }

      console.error("Cập nhật danh mục:", error);

      return res.status(500).json({
        success: false,
        message: "Không thể cập nhật danh mục.",
      });
    }
  },

  // ----------------------------------------------------
  // 3.5. Xóa danh mục
  // ----------------------------------------------------

  async delete(req, res) {
    try {
      const id = Number(req.params.id);

      // Kiểm tra ID danh mục
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
          success: false,
          message: "ID danh mục không hợp lệ.",
        });
      }

      // Lấy thông tin danh mục trước khi xóa
      const category = await DanhMucModel.getById(id);

      if (!category) {
        return res.status(404).json({
          success: false,
          message: "Không tìm thấy danh mục.",
        });
      }

      // Kiểm tra số lượng món ăn thuộc danh mục
      const count = await DanhMucModel.countDishes(id);

      // Không cho phép xóa danh mục đang có món ăn
      if (count > 0) {
        return res.status(409).json({
          success: false,
          message: `Không thể xóa vì danh mục còn ${count} món ăn.`,
        });
      }

      // Thực hiện xóa danh mục
      await DanhMucModel.delete(id);

      // Ghi nhật ký sau khi xóa thành công
      await ghiNhatKy(
        req,
        "XOA",
        "DANH_MUC",
        id,
        `Xóa danh mục ${category.ten}`
      );

      return res.json({
        success: true,
        message: "Xóa danh mục thành công.",
      });
    } catch (error) {
      // Xử lý lỗi trùng dữ liệu
      if (error.code === "ER_DUP_ENTRY") {
        return handleDuplicate(res, error);
      }

      console.error("Xóa danh mục:", error);

      return res.status(500).json({
        success: false,
        message: "Không thể xóa danh mục.",
      });
    }
  },
};

// ======================================================
// 4. EXPORT CONTROLLER
// ======================================================

module.exports = DanhMucController;