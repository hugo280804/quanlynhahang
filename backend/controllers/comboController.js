
const ComboModel = require("../models/comboModel");
const ghiNhatKy = require("../utils/ghiNhatKy");

const VALID_STATUSES = ["dang_ban", "ngung_kinh_doanh"];

function validateCombo(body) {
  const {
    ma_combo,
    ten,
    gia,
    trang_thai = "dang_ban",
    mon_an,
  } = body;

  if (!String(ma_combo || "").trim()) {
    return "Vui lòng nhập mã combo.";
  }

  if (!String(ten || "").trim()) {
    return "Vui lòng nhập tên combo.";
  }

  if (
    gia === "" ||
    gia === null ||
    gia === undefined ||
    !Number.isFinite(Number(gia)) ||
    Number(gia) < 0
  ) {
    return "Giá combo không hợp lệ.";
  }

  if (!VALID_STATUSES.includes(trang_thai)) {
    return "Trạng thái combo không hợp lệ.";
  }

  if (!Array.isArray(mon_an) || mon_an.length === 0) {
    return "Combo phải có ít nhất một món ăn.";
  }

  const seen = new Set();

  for (const item of mon_an) {
    const id = Number(item.mon_an_id);
    const quantity = Number(item.so_luong);

    if (!Number.isInteger(id) || id <= 0) {
      return "Món ăn không hợp lệ.";
    }

    if (
      !Number.isInteger(quantity) ||
      quantity <= 0 ||
      quantity > 65535
    ) {
      return "Số lượng mỗi món phải là số nguyên dương.";
    }

    if (seen.has(id)) {
      return "Không được chọn trùng món ăn.";
    }

    seen.add(id);
  }

  return null;
}

function handleError(res, error) {
  if (error.code === "ER_DUP_ENTRY") {
    return res.status(409).json({
      success: false,
      message: "Mã combo đã tồn tại.",
    });
  }

  if (error.code === "ER_NO_REFERENCED_ROW_2") {
    return res.status(400).json({
      success: false,
      message: "Món ăn được chọn không tồn tại.",
    });
  }

  return res.status(error.status || 500).json({
    success: false,
    message: error.status ? error.message : "Lỗi máy chủ.",
  });
}

const ComboController = {
  // Lấy danh sách combo
  async getAll(req, res) {
    try {
      const data = await ComboModel.getAll({
        search: req.query.search || "",
        trang_thai: req.query.trang_thai || "",
      });

      return res.json({
        success: true,
        data,
      });
    } catch (error) {
      return handleError(res, error);
    }
  },

  // Lấy danh sách món ăn có thể thêm vào combo
  async getAvailableDishes(req, res) {
    try {
      const data = await ComboModel.getAvailableDishes();

      return res.json({
        success: true,
        data,
      });
    } catch (error) {
      return handleError(res, error);
    }
  },

  // Lấy combo theo ID
  async getById(req, res) {
    try {
      const id = Number(req.params.id);

      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
          success: false,
          message: "ID combo không hợp lệ.",
        });
      }

      const data = await ComboModel.getById(id);

      if (!data) {
        return res.status(404).json({
          success: false,
          message: "Không tìm thấy combo.",
        });
      }

      return res.json({
        success: true,
        data,
      });
    } catch (error) {
      return handleError(res, error);
    }
  },

  // Thêm combo
  async create(req, res) {
    try {
      const message = validateCombo(req.body);

      if (message) {
        return res.status(400).json({
          success: false,
          message,
        });
      }

      const data = await ComboModel.create(req.body);

      // Ghi nhật ký sau khi thêm thành công
      const comboId =
        data?.id ??
        data?.combo_id ??
        data?.insertId ??
        null;

      await ghiNhatKy(
        req,
        "THEM_MOI",
        "COMBO",
        comboId,
        `Thêm combo ${String(req.body.ma_combo).trim()} - ${String(
          req.body.ten
        ).trim()}`
      );

      return res.status(201).json({
        success: true,
        message: "Thêm combo thành công.",
        data,
      });
    } catch (error) {
      return handleError(res, error);
    }
  },

  // Cập nhật combo
  async update(req, res) {
    try {
      const id = Number(req.params.id);

      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
          success: false,
          message: "ID combo không hợp lệ.",
        });
      }

      const message = validateCombo(req.body);

      if (message) {
        return res.status(400).json({
          success: false,
          message,
        });
      }

      const existing = await ComboModel.getById(id);

      if (!existing) {
        return res.status(404).json({
          success: false,
          message: "Không tìm thấy combo.",
        });
      }

      const data = await ComboModel.update(id, req.body);

      // Ghi nhật ký sau khi cập nhật thành công
      await ghiNhatKy(
        req,
        "CAP_NHAT",
        "COMBO",
        id,
        `Cập nhật combo ${String(req.body.ma_combo).trim()} - ${String(
          req.body.ten
        ).trim()}`
      );

      return res.json({
        success: true,
        message: "Cập nhật combo thành công.",
        data,
      });
    } catch (error) {
      return handleError(res, error);
    }
  },

  // Xóa combo
  async delete(req, res) {
    try {
      const id = Number(req.params.id);

      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
          success: false,
          message: "ID combo không hợp lệ.",
        });
      }

      // Lấy thông tin trước khi xóa để ghi nhật ký
      const existing = await ComboModel.getById(id);

      if (!existing) {
        return res.status(404).json({
          success: false,
          message: "Không tìm thấy combo.",
        });
      }

      const deleted = await ComboModel.delete(id);

      if (!deleted) {
        return res.status(404).json({
          success: false,
          message: "Không tìm thấy combo.",
        });
      }

      // Ghi nhật ký sau khi xóa thành công
      await ghiNhatKy(
        req,
        "XOA",
        "COMBO",
        id,
        `Xóa combo ${existing.ma_combo || ""} - ${
          existing.ten || existing.ten_combo || ""
        }`
      );

      return res.json({
        success: true,
        message: "Xóa combo thành công.",
      });
    } catch (error) {
      return handleError(res, error);
    }
  },
};

module.exports = ComboController;
