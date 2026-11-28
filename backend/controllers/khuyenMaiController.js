const KhuyenMai = require("../models/khuyenMaiModel");

const TRANG_THAI_HOP_LE = [
  "nhap",
  "dang_ap_dung",
  "tam_dung",
  "het_han",
  "da_huy",
];

const isValidId = (id) =>
  /^\d+$/.test(String(id)) && Number(id) > 0;

const validateData = (data) => {
  const required = [
    "ma",
    "ten",
    "loai_giam",
    "gia_tri_giam",
    "bat_dau",
    "ket_thuc",
  ];

  for (const field of required) {
    if (
      data[field] === undefined ||
      data[field] === null ||
      String(data[field]).trim() === ""
    ) {
      return `Vui lòng nhập ${field}.`;
    }
  }

  if (String(data.ma).trim().length > 30) {
    return "Mã khuyến mãi tối đa 30 ký tự.";
  }

  if (String(data.ten).trim().length > 150) {
    return "Tên khuyến mãi tối đa 150 ký tự.";
  }

  if (
    data.mo_ta != null &&
    String(data.mo_ta).length > 255
  ) {
    return "Mô tả tối đa 255 ký tự.";
  }

  if (!["phan_tram", "co_dinh"].includes(data.loai_giam)) {
    return "Loại giảm không hợp lệ.";
  }

  const value = Number(data.gia_tri_giam);

  if (!Number.isFinite(value) || value <= 0) {
    return "Giá trị giảm phải lớn hơn 0.";
  }

  if (data.loai_giam === "phan_tram" && value > 100) {
    return "Mức giảm phần trăm không được vượt quá 100%.";
  }

  const numericFields = [
    "giam_toi_da",
    "don_toi_thieu",
    "gioi_han_su_dung",
  ];

  for (const field of numericFields) {
    if (
      data[field] !== undefined &&
      data[field] !== null &&
      data[field] !== ""
    ) {
      const number = Number(data[field]);

      if (!Number.isFinite(number) || number < 0) {
        return `${field} phải là số không âm.`;
      }

      if (
        field === "gioi_han_su_dung" &&
        !Number.isInteger(number)
      ) {
        return "Giới hạn sử dụng phải là số nguyên.";
      }
    }
  }

  if (
    data.loai_giam === "co_dinh" &&
    data.giam_toi_da !== undefined &&
    data.giam_toi_da !== null &&
    data.giam_toi_da !== ""
  ) {
    return "Không nhập giảm tối đa khi giảm theo số tiền cố định.";
  }

  const start = new Date(data.bat_dau);
  const end = new Date(data.ket_thuc);

  if (
    Number.isNaN(start.getTime()) ||
    Number.isNaN(end.getTime()) ||
    end <= start
  ) {
    return "Ngày kết thúc phải sau ngày bắt đầu.";
  }

  if (
    data.trang_thai &&
    !TRANG_THAI_HOP_LE.includes(data.trang_thai)
  ) {
    return "Trạng thái khuyến mãi không hợp lệ.";
  }

  return null;
};

const handleError = (res, error) => {
  console.error("Lỗi khuyến mãi:", error);

  if (error.code === "ER_DUP_ENTRY") {
    return res.status(409).json({
      success: false,
      message: "Mã khuyến mãi đã tồn tại.",
    });
  }

  if (
    error.code === "ER_NO_REFERENCED_ROW_2" ||
    error.code === "ER_ROW_IS_REFERENCED_2"
  ) {
    return res.status(400).json({
      success: false,
      message: "Lỗi liên kết dữ liệu. Hãy kiểm tra nhân viên hoặc dữ liệu đang sử dụng khuyến mãi.",
    });
  }

  return res.status(500).json({
    success: false,
    message: "Lỗi máy chủ khi xử lý khuyến mãi.",
    detail: error.sqlMessage || error.message,
  });
};

exports.getAll = async (req, res) => {
  try {
    const data = await KhuyenMai.getAll({
      search: req.query.search || "",
      trang_thai: req.query.trang_thai || "",
    });

    return res.json({ success: true, data });
  } catch (error) {
    return handleError(res, error);
  }
};

exports.getById = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "ID khuyến mãi không hợp lệ.",
      });
    }

    const data = await KhuyenMai.getById(req.params.id);

    if (!data) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy khuyến mãi.",
      });
    }

    return res.json({ success: true, data });
  } catch (error) {
    return handleError(res, error);
  }
};

exports.create = async (req, res) => {
  try {
    const errorMessage = validateData(req.body || {});

    if (errorMessage) {
      return res.status(400).json({
        success: false,
        message: errorMessage,
      });
    }

    const data = await KhuyenMai.create({
      ...req.body,
      ma: String(req.body.ma).trim(),
      ten: String(req.body.ten).trim(),
      trang_thai: req.body.trang_thai || "nhap",
    });

    return res.status(201).json({
      success: true,
      message: "Thêm khuyến mãi thành công.",
      data,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

exports.update = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "ID khuyến mãi không hợp lệ.",
      });
    }

    const oldData = await KhuyenMai.getById(req.params.id);

    if (!oldData) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy khuyến mãi.",
      });
    }

    const errorMessage = validateData(req.body || {});

    if (errorMessage) {
      return res.status(400).json({
        success: false,
        message: errorMessage,
      });
    }

    const data = await KhuyenMai.update(req.params.id, {
      ...req.body,
      ma: String(req.body.ma).trim(),
      ten: String(req.body.ten).trim(),
      trang_thai: req.body.trang_thai || "nhap",
    });

    return res.json({
      success: true,
      message: "Cập nhật khuyến mãi thành công.",
      data,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

exports.remove = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "ID khuyến mãi không hợp lệ.",
      });
    }

    const oldData = await KhuyenMai.getById(req.params.id);

    if (!oldData) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy khuyến mãi.",
      });
    }

    await KhuyenMai.delete(req.params.id);

    return res.json({
      success: true,
      message: "Xóa khuyến mãi thành công.",
    });
  } catch (error) {
    return handleError(res, error);
  }
};