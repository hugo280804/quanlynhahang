
const DanhMucModel = require("../models/danhMucModel");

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
  async getAll(req, res) {
    try {
      const data = await DanhMucModel.getAll();

      res.json({ success: true, data });
    } catch (error) {
      handleDuplicate(res, error);
    }
  },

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

      res.json({ success: true, data });
    } catch (error) {
      handleDuplicate(res, error);
    }
  },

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

      res.status(201).json({
        success: true,
        message: "Thêm danh mục thành công.",
        data: result,
      });
    } catch (error) {
      if (error.code === "ER_DUP_ENTRY") {
        return handleDuplicate(res, error);
      }

      console.error("Thêm danh mục:", error);
      res.status(500).json({
        success: false,
        message: "Không thể thêm danh mục.",
      });
    }
  },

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

      res.json({
        success: true,
        message: "Cập nhật danh mục thành công.",
        data: result,
      });
    } catch (error) {
      if (error.code === "ER_DUP_ENTRY") {
        return handleDuplicate(res, error);
      }

      console.error("Cập nhật danh mục:", error);
      res.status(500).json({
        success: false,
        message: "Không thể cập nhật danh mục.",
      });
    }
  },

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

      res.json({
        success: true,
        message: "Xóa danh mục thành công.",
      });
    } catch (error) {
      if (error.code === "ER_DUP_ENTRY") {
        return handleDuplicate(res, error);
      }

      console.error("Xóa danh mục:", error);
      res.status(500).json({
        success: false,
        message: "Không thể xóa danh mục.",
      });
    }
  },
};

module.exports = DanhMucController;
