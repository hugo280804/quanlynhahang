
const DanhMucModel = require("../models/danhMucModel");
const ghiNhatKy = require("../utils/ghiNhatKy");

const STATUSES = ["hoat_dong", "ngung_hoat_dong"];

function validate(data) {
  if (typeof data.ten !== "string" || !data.ten.trim()) {
    return "Tên danh mục không được để trống.";
  }

  if (data.ten.trim().length > 100) {
    return "Tên danh mục tối đa 100 ký tự.";
  }

  if (data.mo_ta != null && typeof data.mo_ta !== "string") {
    return "Mô tả danh mục không hợp lệ.";
  }

  const order = Number(data.thu_tu ?? 0);

  if (!Number.isInteger(order) || order < 0) {
    return "Thứ tự phải là số nguyên không âm.";
  }

  if (
    data.trang_thai !== undefined &&
    !STATUSES.includes(data.trang_thai)
  ) {
    return "Trạng thái danh mục không hợp lệ.";
  }

  return null;
}

function handleDuplicate(res, error) {
  if (error.code === "ER_DUP_ENTRY") {
    return res.status(409).json({
      success: false,
      message: "Tên danh mục đã tồn tại.",
    });
  }

  console.error("Lỗi danh mục:", error);

  return res.status(500).json({
    success: false,
    message: "Có lỗi xảy ra khi xử lý danh mục.",
  });
}

const DanhMucController = {
  // Lấy danh sách danh mục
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

  // Lấy danh mục theo ID
  async getById(req, res) {
    try {
      const id = Number(req.params.id);

      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
          success: false,
          message: "ID danh mục không hợp lệ.",
        });
      }

      const data = await DanhMucModel.getById(id);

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

  // Thêm danh mục
  async create(req, res) {
    try {
      const errorMessage = validate(req.body);

      if (errorMessage) {
        return res.status(400).json({
          success: false,
          message: errorMessage,
        });
      }

      const data = {
        ...req.body,
        ten: req.body.ten.trim(),
        trang_thai: req.body.trang_thai || "hoat_dong",
        thu_tu: Number(req.body.thu_tu ?? 0),
      };

      if (!STATUSES.includes(data.trang_thai)) {
        return res.status(400).json({
          success: false,
          message: "Trạng thái danh mục không hợp lệ.",
        });
      }

      const result = await DanhMucModel.create(data);

      // Ghi nhật ký sau khi thêm thành công
      const danhMucId =
        result?.id ??
        result?.danh_muc_id ??
        result?.insertId ??
        null;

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

  // Cập nhật danh mục
  async update(req, res) {
    try {
      const id = Number(req.params.id);

      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
          success: false,
          message: "ID danh mục không hợp lệ.",
        });
      }

      const errorMessage = validate(req.body);

      if (errorMessage) {
        return res.status(400).json({
          success: false,
          message: errorMessage,
        });
      }

      const current = await DanhMucModel.getById(id);

      if (!current) {
        return res.status(404).json({
          success: false,
          message: "Không tìm thấy danh mục.",
        });
      }

      const data = {
        ...req.body,
        ten: req.body.ten.trim(),
        trang_thai: req.body.trang_thai || "hoat_dong",
        thu_tu: Number(req.body.thu_tu ?? 0),
      };

      if (!STATUSES.includes(data.trang_thai)) {
        return res.status(400).json({
          success: false,
          message: "Trạng thái danh mục không hợp lệ.",
        });
      }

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

  // Xóa danh mục
  async delete(req, res) {
    try {
      const id = Number(req.params.id);

      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
          success: false,
          message: "ID danh mục không hợp lệ.",
        });
      }

      const category = await DanhMucModel.getById(id);

      if (!category) {
        return res.status(404).json({
          success: false,
          message: "Không tìm thấy danh mục.",
        });
      }

      const count = await DanhMucModel.countDishes(id);

      if (count > 0) {
        return res.status(409).json({
          success: false,
          message: `Không thể xóa vì danh mục còn ${count} món ăn.`,
        });
      }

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

module.exports = DanhMucController;
