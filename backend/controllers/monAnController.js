
const MonAnModel = require("../models/monAnModel");
const ghiNhatKy = require("../utils/ghiNhatKy");

const STATUSES = [
  "dang_ban",
  "het_mon",
  "ngung_kinh_doanh",
];

function validate(data) {
  const categoryId = Number(data.danh_muc_id);
  const price = Number(data.gia);

  if (
    data.danh_muc_id === undefined ||
    data.danh_muc_id === "" ||
    !Number.isInteger(categoryId) ||
    categoryId <= 0
  ) {
    return "Vui lòng chọn danh mục hợp lệ.";
  }

  if (typeof data.ten !== "string" || !data.ten.trim()) {
    return "Tên món ăn không được để trống.";
  }

  if (data.ten.trim().length > 150) {
    return "Tên món ăn tối đa 150 ký tự.";
  }

  if (
    data.gia === undefined ||
    data.gia === null ||
    data.gia === "" ||
    !Number.isFinite(price) ||
    price < 0 ||
    price > 9999999999.99
  ) {
    return "Giá món ăn không hợp lệ.";
  }

  if (
    data.mo_ta != null &&
    typeof data.mo_ta !== "string"
  ) {
    return "Mô tả không hợp lệ.";
  }

  if (
    data.don_vi_tinh != null &&
    (typeof data.don_vi_tinh !== "string" ||
      data.don_vi_tinh.length > 30)
  ) {
    return "Đơn vị tính tối đa 30 ký tự.";
  }

  if (
    data.hinh_anh != null &&
    (typeof data.hinh_anh !== "string" ||
      data.hinh_anh.length > 255)
  ) {
    return "Đường dẫn hình ảnh không hợp lệ.";
  }

  if (
    data.trang_thai !== undefined &&
    !STATUSES.includes(data.trang_thai)
  ) {
    return "Trạng thái món ăn không hợp lệ.";
  }

  return null;
}

const MonAnController = {
  // ==========================================
  // LẤY DANH SÁCH MÓN ĂN
  // ==========================================
  async getAll(req, res) {
    try {
      const {
        search = "",
        danh_muc_id = "",
        trang_thai = "",
      } = req.query;

      if (
        danh_muc_id !== "" &&
        (!Number.isInteger(Number(danh_muc_id)) ||
          Number(danh_muc_id) <= 0)
      ) {
        return res.status(400).json({
          success: false,
          message: "ID danh mục không hợp lệ.",
        });
      }

      if (trang_thai && !STATUSES.includes(trang_thai)) {
        return res.status(400).json({
          success: false,
          message: "Trạng thái lọc không hợp lệ.",
        });
      }

      const data = await MonAnModel.getAll({
        search: String(search),
        danh_muc_id,
        trang_thai,
      });

      return res.json({
        success: true,
        data,
      });
    } catch (error) {
      console.error("Lấy danh sách món ăn:", error);

      return res.status(500).json({
        success: false,
        message: "Không thể lấy danh sách món ăn.",
      });
    }
  },

  // ==========================================
  // LẤY CHI TIẾT MÓN ĂN
  // ==========================================
  async getById(req, res) {
    try {
      const id = Number(req.params.id);

      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
          success: false,
          message: "ID món ăn không hợp lệ.",
        });
      }

      const data = await MonAnModel.getById(id);

      if (!data) {
        return res.status(404).json({
          success: false,
          message: "Không tìm thấy món ăn.",
        });
      }

      return res.json({
        success: true,
        data,
      });
    } catch (error) {
      console.error("Lấy chi tiết món ăn:", error);

      return res.status(500).json({
        success: false,
        message: "Không thể lấy thông tin món ăn.",
      });
    }
  },

  // ==========================================
  // THÊM MÓN ĂN
  // ==========================================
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
        danh_muc_id: Number(req.body.danh_muc_id),
        ten: req.body.ten.trim(),
        gia: Number(req.body.gia),
        don_vi_tinh: req.body.don_vi_tinh || "phan",
        trang_thai: req.body.trang_thai || "dang_ban",
      };

      if (!STATUSES.includes(data.trang_thai)) {
        return res.status(400).json({
          success: false,
          message: "Trạng thái món ăn không hợp lệ.",
        });
      }

      if (
        !(await MonAnModel.categoryExists(data.danh_muc_id))
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Danh mục không tồn tại hoặc đã ngừng hoạt động.",
        });
      }

      const result = await MonAnModel.create(data);

      // Lấy ID món ăn vừa tạo
      const monAnId =
        result?.id ??
        result?.mon_an_id ??
        result?.insertId ??
        null;

      // Ghi nhật ký
      await ghiNhatKy(
        req,
        "THEM_MOI",
        "MON_AN",
        monAnId,
        `Thêm món ăn ${data.ten}`
      );

      return res.status(201).json({
        success: true,
        message: "Thêm món ăn thành công.",
        data: result,
      });
    } catch (error) {
      console.error("Thêm món ăn:", error);

      return res.status(500).json({
        success: false,
        message: "Không thể thêm món ăn.",
      });
    }
  },

  // ==========================================
  // CẬP NHẬT MÓN ĂN
  // ==========================================
  async update(req, res) {
    try {
      const id = Number(req.params.id);

      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
          success: false,
          message: "ID món ăn không hợp lệ.",
        });
      }

      const errorMessage = validate(req.body);

      if (errorMessage) {
        return res.status(400).json({
          success: false,
          message: errorMessage,
        });
      }

      const current = await MonAnModel.getById(id);

      if (!current) {
        return res.status(404).json({
          success: false,
          message: "Không tìm thấy món ăn.",
        });
      }

      const data = {
        ...req.body,
        danh_muc_id: Number(req.body.danh_muc_id),
        ten: req.body.ten.trim(),
        gia: Number(req.body.gia),
        don_vi_tinh: req.body.don_vi_tinh || "phan",
        trang_thai: req.body.trang_thai || "dang_ban",
      };

      if (!STATUSES.includes(data.trang_thai)) {
        return res.status(400).json({
          success: false,
          message: "Trạng thái món ăn không hợp lệ.",
        });
      }

      const categoryExists =
        await MonAnModel.categoryExists(data.danh_muc_id);

      if (
        !categoryExists &&
        Number(current.danh_muc_id) !== data.danh_muc_id
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Danh mục không tồn tại hoặc đã ngừng hoạt động.",
        });
      }

      const result = await MonAnModel.update(id, data);

      // Ghi nhật ký
      await ghiNhatKy(
        req,
        "CAP_NHAT",
        "MON_AN",
        id,
        `Cập nhật món ăn ${current.ten} thành ${data.ten}`
      );

      return res.json({
        success: true,
        message: "Cập nhật món ăn thành công.",
        data: result,
      });
    } catch (error) {
      console.error("Cập nhật món ăn:", error);

      return res.status(500).json({
        success: false,
        message: "Không thể cập nhật món ăn.",
      });
    }
  },

  // ==========================================
  // XÓA MÓN ĂN
  // ==========================================
  async delete(req, res) {
    try {
      const id = Number(req.params.id);

      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
          success: false,
          message: "ID món ăn không hợp lệ.",
        });
      }

      const current = await MonAnModel.getById(id);

      if (!current) {
        return res.status(404).json({
          success: false,
          message: "Không tìm thấy món ăn.",
        });
      }

      const deleted = await MonAnModel.delete(id);

      if (!deleted) {
        return res.status(404).json({
          success: false,
          message: "Món ăn không tồn tại hoặc đã bị xóa.",
        });
      }

      // Ghi nhật ký sau khi xóa thành công
      await ghiNhatKy(
        req,
        "XOA",
        "MON_AN",
        id,
        `Xóa món ăn ${current.ten}`
      );

      return res.json({
        success: true,
        message: "Xóa món ăn thành công.",
      });
    } catch (error) {
      console.error("Xóa món ăn:", error);

      if (
        error.code === "ER_ROW_IS_REFERENCED_2" ||
        error.code === "ER_ROW_IS_REFERENCED"
      ) {
        return res.status(409).json({
          success: false,
          message:
            "Không thể xóa món ăn đã được sử dụng trong dữ liệu khác. Hãy chuyển trạng thái sang ngừng kinh doanh.",
        });
      }

      return res.status(500).json({
        success: false,
        message: "Không thể xóa món ăn.",
      });
    }
  },
};

module.exports = MonAnController;
