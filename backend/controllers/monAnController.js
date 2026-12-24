// ======================================================
// 1. IMPORT MODEL VÀ TIỆN ÍCH
// ======================================================

const MonAnModel = require("../models/monAnModel");
const ghiNhatKy = require("../utils/ghiNhatKy");

// ======================================================
// 2. KHAI BÁO CÁC GIÁ TRỊ HỢP LỆ
// ======================================================

// Các trạng thái món ăn được hệ thống hỗ trợ.
const STATUSES = [
  "dang_ban",
  "het_mon",
  "ngung_kinh_doanh",
];

// ======================================================
// 3. HÀM KIỂM TRA DỮ LIỆU MÓN ĂN
// ======================================================

// ------------------------------------------------------
// 3.1. Kiểm tra dữ liệu đầu vào trước khi thêm hoặc cập nhật
// ------------------------------------------------------

function validate(data) {
  const categoryId = Number(data.danh_muc_id);
  const price = Number(data.gia);

  // Kiểm tra danh mục món ăn.
  if (
    data.danh_muc_id === undefined ||
    data.danh_muc_id === "" ||
    !Number.isInteger(categoryId) ||
    categoryId <= 0
  ) {
    return "Vui lòng chọn danh mục hợp lệ.";
  }

  // Kiểm tra tên món ăn.
  if (typeof data.ten !== "string" || !data.ten.trim()) {
    return "Tên món ăn không được để trống.";
  }

  if (data.ten.trim().length > 150) {
    return "Tên món ăn tối đa 150 ký tự.";
  }

  // Kiểm tra giá món ăn.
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

  // Kiểm tra mô tả.
  if (
    data.mo_ta != null &&
    typeof data.mo_ta !== "string"
  ) {
    return "Mô tả không hợp lệ.";
  }

  // Kiểm tra đơn vị tính.
  if (
    data.don_vi_tinh != null &&
    (typeof data.don_vi_tinh !== "string" ||
      data.don_vi_tinh.length > 30)
  ) {
    return "Đơn vị tính tối đa 30 ký tự.";
  }

  // Kiểm tra đường dẫn hình ảnh.
  if (
    data.hinh_anh != null &&
    (typeof data.hinh_anh !== "string" ||
      data.hinh_anh.length > 255)
  ) {
    return "Đường dẫn hình ảnh không hợp lệ.";
  }

  // Kiểm tra trạng thái món ăn.
  if (
    data.trang_thai !== undefined &&
    !STATUSES.includes(data.trang_thai)
  ) {
    return "Trạng thái món ăn không hợp lệ.";
  }

  return null;
}

// ======================================================
// 4. KHỞI TẠO MON AN CONTROLLER
// ======================================================

const MonAnController = {
  // --------------------------------------------------
  // 4.1. LẤY DANH SÁCH MÓN ĂN
  // --------------------------------------------------
  // GET /api/mon-an
  // Hỗ trợ tìm kiếm, lọc theo danh mục và trạng thái.
  // --------------------------------------------------

  async getAll(req, res) {
    try {
      const {
        search = "",
        danh_muc_id = "",
        trang_thai = "",
      } = req.query;

      // Kiểm tra ID danh mục khi có yêu cầu lọc.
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

      // Kiểm tra trạng thái lọc.
      if (trang_thai && !STATUSES.includes(trang_thai)) {
        return res.status(400).json({
          success: false,
          message: "Trạng thái lọc không hợp lệ.",
        });
      }

      // Truy vấn danh sách món ăn theo điều kiện.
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

  // --------------------------------------------------
  // 4.2. LẤY CHI TIẾT MÓN ĂN
  // --------------------------------------------------
  // GET /api/mon-an/:id
  // --------------------------------------------------

  async getById(req, res) {
    try {
      const id = Number(req.params.id);

      // Kiểm tra ID món ăn.
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
          success: false,
          message: "ID món ăn không hợp lệ.",
        });
      }

      // Lấy thông tin món ăn theo ID.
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

  // --------------------------------------------------
  // 4.3. THÊM MÓN ĂN
  // --------------------------------------------------
  // POST /api/mon-an
  // --------------------------------------------------

  async create(req, res) {
    try {
      // Kiểm tra dữ liệu đầu vào.
      const errorMessage = validate(req.body);

      if (errorMessage) {
        return res.status(400).json({
          success: false,
          message: errorMessage,
        });
      }

      // Chuẩn hóa dữ liệu trước khi lưu.
      const data = {
        ...req.body,
        danh_muc_id: Number(req.body.danh_muc_id),
        ten: req.body.ten.trim(),
        gia: Number(req.body.gia),
        don_vi_tinh: req.body.don_vi_tinh || "phan",
        trang_thai: req.body.trang_thai || "dang_ban",
      };

      // Kiểm tra trạng thái món ăn sau khi gán giá trị mặc định.
      if (!STATUSES.includes(data.trang_thai)) {
        return res.status(400).json({
          success: false,
          message: "Trạng thái món ăn không hợp lệ.",
        });
      }

      // Kiểm tra danh mục có tồn tại và đang hoạt động.
      if (
        !(await MonAnModel.categoryExists(data.danh_muc_id))
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Danh mục không tồn tại hoặc đã ngừng hoạt động.",
        });
      }

      // Thêm món ăn vào database.
      const result = await MonAnModel.create(data);

      // Lấy ID món ăn vừa tạo.
      const monAnId =
        result?.id ??
        result?.mon_an_id ??
        result?.insertId ??
        null;

      // Ghi nhật ký sau khi thêm thành công.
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

  // --------------------------------------------------
  // 4.4. CẬP NHẬT MÓN ĂN
  // --------------------------------------------------
  // PUT /api/mon-an/:id
  // --------------------------------------------------

  async update(req, res) {
    try {
      const id = Number(req.params.id);

      // Kiểm tra ID món ăn.
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
          success: false,
          message: "ID món ăn không hợp lệ.",
        });
      }

      // Kiểm tra dữ liệu cập nhật.
      const errorMessage = validate(req.body);

      if (errorMessage) {
        return res.status(400).json({
          success: false,
          message: errorMessage,
        });
      }

      // Kiểm tra món ăn có tồn tại không.
      const current = await MonAnModel.getById(id);

      if (!current) {
        return res.status(404).json({
          success: false,
          message: "Không tìm thấy món ăn.",
        });
      }

      // Chuẩn hóa dữ liệu cập nhật.
      const data = {
        ...req.body,
        danh_muc_id: Number(req.body.danh_muc_id),
        ten: req.body.ten.trim(),
        gia: Number(req.body.gia),
        don_vi_tinh: req.body.don_vi_tinh || "phan",
        trang_thai: req.body.trang_thai || "dang_ban",
      };

      // Kiểm tra trạng thái món ăn.
      if (!STATUSES.includes(data.trang_thai)) {
        return res.status(400).json({
          success: false,
          message: "Trạng thái món ăn không hợp lệ.",
        });
      }

      // Kiểm tra danh mục mới có tồn tại và đang hoạt động không.
      const categoryExists =
        await MonAnModel.categoryExists(data.danh_muc_id);

      // Cho phép giữ nguyên danh mục hiện tại nếu danh mục đó
      // không còn thỏa điều kiện categoryExists.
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

      // Cập nhật thông tin món ăn.
      const result = await MonAnModel.update(id, data);

      // Ghi nhật ký sau khi cập nhật thành công.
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

  // --------------------------------------------------
  // 4.5. XÓA MÓN ĂN
  // --------------------------------------------------
  // DELETE /api/mon-an/:id
  // --------------------------------------------------

  async delete(req, res) {
    try {
      const id = Number(req.params.id);

      // Kiểm tra ID món ăn.
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
          success: false,
          message: "ID món ăn không hợp lệ.",
        });
      }

      // Kiểm tra món ăn có tồn tại không.
      const current = await MonAnModel.getById(id);

      if (!current) {
        return res.status(404).json({
          success: false,
          message: "Không tìm thấy món ăn.",
        });
      }

      // Thực hiện xóa món ăn.
      const deleted = await MonAnModel.delete(id);

      if (!deleted) {
        return res.status(404).json({
          success: false,
          message: "Món ăn không tồn tại hoặc đã bị xóa.",
        });
      }

      // Ghi nhật ký sau khi xóa thành công.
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

      // Xử lý trường hợp món ăn đang được dữ liệu khác tham chiếu.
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

// ======================================================
// 5. EXPORT CONTROLLER
// ======================================================

module.exports = MonAnController;