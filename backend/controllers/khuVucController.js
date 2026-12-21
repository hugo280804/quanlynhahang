
const KhuVuc = require("../models/khuVucModel");
const ghiNhatKy = require("../utils/ghiNhatKy");

const KhuVucController = {
  // ==========================================
  // LẤY DANH SÁCH KHU VỰC
  // ==========================================
  async getAll(req, res) {
    try {
      const data = await KhuVuc.getAll();

      return res.status(200).json({
        success: true,
        data,
      });
    } catch (error) {
      console.error("Lỗi lấy danh sách khu vực:", error);

      return res.status(500).json({
        success: false,
        message: "Không thể lấy danh sách khu vực.",
      });
    }
  },

  // ==========================================
  // LẤY KHU VỰC THEO ID
  // ==========================================
  async getById(req, res) {
    try {
      const data = await KhuVuc.getById(req.params.id);

      if (!data) {
        return res.status(404).json({
          success: false,
          message: "Không tìm thấy khu vực.",
        });
      }

      return res.status(200).json({
        success: true,
        data,
      });
    } catch (error) {
      console.error("Lỗi lấy khu vực:", error);

      return res.status(500).json({
        success: false,
        message: "Không thể lấy thông tin khu vực.",
      });
    }
  },

  // ==========================================
  // THÊM KHU VỰC
  // ==========================================
  async create(req, res) {
    try {
      const { ten, mo_ta } = req.body;

      if (!ten || !ten.trim()) {
        return res.status(400).json({
          success: false,
          message: "Tên khu vực không được để trống.",
        });
      }

      const tenKhuVuc = ten.trim();
      const moTa = mo_ta?.trim() || "";

      const id = await KhuVuc.create({
        ten: tenKhuVuc,
        mo_ta: moTa,
      });

      // Ghi nhật ký sau khi thêm thành công
      await ghiNhatKy(
        req,
        "THEM_MOI",
        "KHU_VUC",
        id,
        `Thêm khu vực ${tenKhuVuc}`
      );

      return res.status(201).json({
        success: true,
        message: "Thêm khu vực thành công.",
        data: {
          id,
          ten: tenKhuVuc,
          mo_ta: moTa,
        },
      });
    } catch (error) {
      console.error("Lỗi thêm khu vực:", error);

      return res.status(500).json({
        success: false,
        message: "Không thể thêm khu vực.",
      });
    }
  },

  // ==========================================
  // CẬP NHẬT KHU VỰC
  // ==========================================
  async update(req, res) {
    try {
      const { ten, mo_ta } = req.body;
      const { id } = req.params;

      if (!ten || !ten.trim()) {
        return res.status(400).json({
          success: false,
          message: "Tên khu vực không được để trống.",
        });
      }

      const existing = await KhuVuc.getById(id);

      if (!existing) {
        return res.status(404).json({
          success: false,
          message: "Không tìm thấy khu vực.",
        });
      }

      const tenMoi = ten.trim();
      const moTaMoi = mo_ta?.trim() || "";

      await KhuVuc.update(id, {
        ten: tenMoi,
        mo_ta: moTaMoi,
      });

      // Ghi nhật ký sau khi cập nhật thành công
      await ghiNhatKy(
        req,
        "CAP_NHAT",
        "KHU_VUC",
        id,
        `Cập nhật khu vực ${existing.ten} thành ${tenMoi}`
      );

      return res.status(200).json({
        success: true,
        message: "Cập nhật khu vực thành công.",
      });
    } catch (error) {
      console.error("Lỗi cập nhật khu vực:", error);

      return res.status(500).json({
        success: false,
        message: "Không thể cập nhật khu vực.",
      });
    }
  },

  // ==========================================
  // XÓA KHU VỰC
  // ==========================================
  async delete(req, res) {
    try {
      const { id } = req.params;

      // Kiểm tra khu vực có tồn tại không
      const khuVuc = await KhuVuc.getById(id);

      if (!khuVuc) {
        return res.status(404).json({
          success: false,
          message: "Không tìm thấy khu vực.",
        });
      }

      // Thực hiện xóa
      await KhuVuc.delete(id);

      // Ghi nhật ký sau khi xóa thành công
      await ghiNhatKy(
        req,
        "XOA",
        "KHU_VUC",
        id,
        `Xóa khu vực ${khuVuc.ten}`
      );

      return res.status(200).json({
        success: true,
        message: "Xóa khu vực thành công.",
      });
    } catch (error) {
      console.error("Lỗi xóa khu vực:", error);

      // Lỗi do dữ liệu đang được bảng khác tham chiếu
      if (
        error.code === "ER_ROW_IS_REFERENCED_2" ||
        error.code === "ER_ROW_IS_REFERENCED"
      ) {
        return res.status(409).json({
          success: false,
          message:
            "Không thể xóa khu vực này vì đang có bàn ăn hoặc dữ liệu khác liên kết. Vui lòng chuyển hoặc xóa dữ liệu liên quan trước.",
        });
      }

      return res.status(500).json({
        success: false,
        message: "Có lỗi xảy ra khi xóa khu vực.",
      });
    }
  },
};

module.exports = KhuVucController;
