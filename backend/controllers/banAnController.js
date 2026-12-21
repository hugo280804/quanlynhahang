
const BanAn = require("../models/banAnModel");
const ghiNhatKy = require("../utils/ghiNhatKy");

const VALID_STATUSES = [
  "trong",
  "dang_phuc_vu",
  "da_dat",
  "bao_tri",
];

function validateBan(data) {
  const { khu_vuc_id, ma_ban, suc_chua, trang_thai } = data;

  if (
    khu_vuc_id === undefined ||
    khu_vuc_id === null ||
    khu_vuc_id === "" ||
    !Number.isInteger(Number(khu_vuc_id)) ||
    Number(khu_vuc_id) <= 0
  ) {
    return "Khu vực không hợp lệ";
  }

  if (!ma_ban || !String(ma_ban).trim()) {
    return "Mã bàn không được để trống";
  }

  if (
    suc_chua === undefined ||
    suc_chua === null ||
    suc_chua === "" ||
    !Number.isInteger(Number(suc_chua)) ||
    Number(suc_chua) <= 0
  ) {
    return "Sức chứa phải là số nguyên lớn hơn 0";
  }

  if (!VALID_STATUSES.includes(trang_thai)) {
    return "Trạng thái bàn không hợp lệ";
  }

  return null;
}

const banAnController = {
  // GET /api/ban-an
  async getAll(req, res) {
    try {
      const { search = "", status = "" } = req.query;
      const data = await BanAn.getAll({ search, status });

      return res.json({
        success: true,
        data,
      });
    } catch (error) {
      console.error("Lỗi lấy danh sách bàn:", error);
      return res.status(500).json({
        success: false,
        message: "Không thể lấy danh sách bàn ăn",
      });
    }
  },

  // GET /api/ban-an/:id
  async getById(req, res) {
    try {
      const id = Number(req.params.id);

      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
          success: false,
          message: "ID bàn không hợp lệ",
        });
      }

      const data = await BanAn.getById(id);

      if (!data) {
        return res.status(404).json({
          success: false,
          message: "Không tìm thấy bàn ăn",
        });
      }

      return res.json({ success: true, data });
    } catch (error) {
      console.error("Lỗi lấy thông tin bàn:", error);
      return res.status(500).json({
        success: false,
        message: "Không thể lấy thông tin bàn",
      });
    }
  },

  // POST /api/ban-an
  async create(req, res) {
    try {
      const errorMessage = validateBan(req.body);

      if (errorMessage) {
        return res.status(400).json({
          success: false,
          message: errorMessage,
        });
      }

      const data = await BanAn.create({
        khu_vuc_id: Number(req.body.khu_vuc_id),
        ma_ban: String(req.body.ma_ban).trim(),
        suc_chua: Number(req.body.suc_chua),
        trang_thai: req.body.trang_thai,
        ghi_chu: req.body.ghi_chu || null,
      });

      await ghiNhatKy(
        req,
        "THEM_MOI",
        "BAN_AN",
        data?.id || data?.ban_an_id || null,
        `Thêm bàn ${String(req.body.ma_ban).trim()}`
      );

      return res.status(201).json({
        success: true,
        message: "Thêm bàn ăn thành công",
        data,
      });
    } catch (error) {
      if (error.code === "ER_DUP_ENTRY") {
        return res.status(409).json({
          success: false,
          message: "Mã bàn đã tồn tại",
        });
      }

      if (error.code === "ER_NO_REFERENCED_ROW_2") {
        return res.status(400).json({
          success: false,
          message: "Khu vực không tồn tại",
        });
      }

      console.error("Lỗi thêm bàn:", error);
      return res.status(500).json({
        success: false,
        message: "Không thể thêm bàn ăn",
      });
    }
  },

  // PUT /api/ban-an/:id
  async update(req, res) {
    try {
      const id = Number(req.params.id);

      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
          success: false,
          message: "ID bàn không hợp lệ",
        });
      }

      const errorMessage = validateBan(req.body);

      if (errorMessage) {
        return res.status(400).json({
          success: false,
          message: errorMessage,
        });
      }

      const data = await BanAn.update(id, {
        khu_vuc_id: Number(req.body.khu_vuc_id),
        ma_ban: String(req.body.ma_ban).trim(),
        suc_chua: Number(req.body.suc_chua),
        trang_thai: req.body.trang_thai,
        ghi_chu: req.body.ghi_chu || null,
      });

      if (!data) {
        return res.status(404).json({
          success: false,
          message: "Không tìm thấy bàn ăn",
        });
      }

      await ghiNhatKy(
        req,
        "CAP_NHAT",
        "BAN_AN",
        id,
        `Cập nhật thông tin bàn ${String(req.body.ma_ban).trim()}`
      );

      return res.json({
        success: true,
        message: "Cập nhật bàn ăn thành công",
        data,
      });
    } catch (error) {
      if (error.code === "ER_DUP_ENTRY") {
        return res.status(409).json({
          success: false,
          message: "Mã bàn đã tồn tại",
        });
      }

      if (error.code === "ER_NO_REFERENCED_ROW_2") {
        return res.status(400).json({
          success: false,
          message: "Khu vực không tồn tại",
        });
      }

      console.error("Lỗi cập nhật bàn:", error);
      return res.status(500).json({
        success: false,
        message: "Không thể cập nhật bàn ăn",
      });
    }
  },

  // DELETE /api/ban-an/:id
  async delete(req, res) {
    try {
      const id = Number(req.params.id);

      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
          success: false,
          message: "ID bàn không hợp lệ",
        });
      }

      const deleted = await BanAn.delete(id);

      if (!deleted) {
        return res.status(404).json({
          success: false,
          message: "Không tìm thấy bàn ăn",
        });
      }

      await ghiNhatKy(
        req,
        "XOA",
        "BAN_AN",
        id,
        `Xóa bàn có ID ${id}`
      );

      return res.json({
        success: true,
        message: "Xóa bàn ăn thành công",
      });
    } catch (error) {
      if (
        error.code === "ER_ROW_IS_REFERENCED_2" ||
        error.code === "ER_ROW_IS_REFERENCED"
      ) {
        return res.status(409).json({
          success: false,
          message: "Bàn đang được dữ liệu khác sử dụng, không thể xóa",
        });
      }

      console.error("Lỗi xóa bàn:", error);
      return res.status(500).json({
        success: false,
        message: "Không thể xóa bàn ăn",
      });
    }
  },
};

module.exports = banAnController;
