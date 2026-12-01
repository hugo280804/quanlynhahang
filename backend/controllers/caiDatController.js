
const model = require("../models/caiDatModel");
const bcrypt = require("bcryptjs");

const NHOM_CAI_DAT = {
  nha_hang: [
    "ten_nha_hang",
    "dia_chi",
    "so_dien_thoai",
    "email",
    "gio_mo_cua",
    "gio_dong_cua",
    "logo",
  ],

thanh_toan: [
  "tien_te",
  "phu_thu",
  "ma_ngan_hang",
  "so_tai_khoan",
  "ten_tai_khoan",
],

  dat_ban: [
  "thoi_gian_giu_ban",
  "thoi_gian_dat_truoc",
  "so_khach_toi_da",
  "phan_tram_dat_coc",
  "cho_phep_huy_dat_ban",
],
};

const getNhanVienId = (req) =>
  req.user?.nhan_vien_id ??
  req.user?.id ??
  null;
const TEN_NHOM = {
  nha_hang: "nhà hàng",
  thanh_toan: "thanh toán",
  dat_ban: "đặt bàn",
};


// Ghi nhật ký
async function ghiNhatKy(
  req,
  hanhDong,
  doiTuong,
  doiTuongId,
  chiTiet
) {
  try {
    await model.createLog({
      nhan_vien_id: getNhanVienId(req),
      hanh_dong: hanhDong,
      doi_tuong: doiTuong,
      doi_tuong_id: doiTuongId || null,
      chi_tiet: chiTiet,
      dia_chi_ip: req.ip || null,
    });
  } catch (error) {
    console.error("Ghi nhật ký thất bại:", error.message);
  }
}

// Lấy dữ liệu cài đặt
exports.getSettings = async (req, res) => {
  try {
    const [settings, taxes, notifications] = await Promise.all([
      model.getSettings(),
      model.getTaxes(),
      model.getNotifications(),
    ]);

    res.json({
      success: true,
      settings,
      taxes,
      notifications,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Không thể tải cài đặt",
    });
  }
};

// Cập nhật cài đặt
exports.updateSettings = async (req, res) => {
  try {
    const { nhom, duLieu } = req.body;

    const allowedKeys = NHOM_CAI_DAT[nhom];

    if (
      !allowedKeys ||
      !duLieu ||
      typeof duLieu !== "object" ||
      Array.isArray(duLieu)
    ) {
      return res.status(400).json({
        success: false,
        message: "Dữ liệu không hợp lệ",
      });
    }

    for (const key of Object.keys(duLieu)) {
      if (!allowedKeys.includes(key)) {
        return res.status(400).json({
          success: false,
          message: `Không được phép cập nhật ${key}`,
        });
      }
    }

    const numericKeys = [
      "phu_thu",
      "thoi_gian_giu_ban",
      "thoi_gian_dat_truoc",
      "so_khach_toi_da",
      "phan_tram_dat_coc",
    ];

    for (const key of numericKeys) {
      if (duLieu[key] !== undefined) {
        const value = Number(duLieu[key]);

        if (
          !Number.isFinite(value) ||
          value < 0 ||
          (key === "so_khach_toi_da" && value < 1)
        ) {
          return res.status(400).json({
            success: false,
            message: `${key} không hợp lệ`,
          });
        }
      }
      if (duLieu.phan_tram_dat_coc !== undefined) {
  const phanTram = Number(duLieu.phan_tram_dat_coc);

  if (
    !Number.isFinite(phanTram) ||
    phanTram < 0 ||
    phanTram > 100
  ) {
    return res.status(400).json({
      success: false,
      message: "Phần trăm đặt cọc phải từ 0 đến 100",
    });
  }
}
    }

    if (
      duLieu.ten_nha_hang !== undefined &&
      !String(duLieu.ten_nha_hang).trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Tên nhà hàng không được để trống",
      });
    }

    if (
      duLieu.email &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(duLieu.email)
    ) {
      return res.status(400).json({
        success: false,
        message: "Email không hợp lệ",
      });
    }

    await model.updateSettings(nhom, duLieu);

    await ghiNhatKy(
      req,
      "CAP_NHAT",
      "CAI_DAT",
      null,
      `Cập nhật cấu hình nhóm ${TEN_NHOM[nhom] || nhom}`
    );

    res.json({
      success: true,
      message: "Lưu cài đặt thành công",
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Không thể lưu cài đặt",
    });
  }
};

// Cập nhật VAT
exports.updateTax = async (req, res) => {
  try {
    const { id, ten, ty_le, dang_ap_dung } = req.body;

    if (
      !ten?.trim() ||
      !Number.isFinite(Number(ty_le)) ||
      Number(ty_le) < 0 ||
      Number(ty_le) > 100 ||
      ![0, 1].includes(Number(dang_ap_dung))
    ) {
      return res.status(400).json({
        success: false,
        message: "Thông tin thuế không hợp lệ",
      });
    }

    await model.updateTax({
      id,
      ten: ten.trim(),
      ty_le: Number(ty_le),
      dang_ap_dung: Number(dang_ap_dung),
    });

    await ghiNhatKy(
      req,
      "CAP_NHAT",
      "CAU_HINH_THUE",
      id,
      `Cập nhật ${ten}: ${ty_le}%`
    );

    res.json({
      success: true,
      message: "Cập nhật VAT thành công",
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Không thể cập nhật VAT",
    });
  }
};

// Bật tắt thông báo
exports.updateNotification = async (req, res) => {
  try {
    const { id, kich_hoat } = req.body;

    if (
      !Number.isInteger(Number(id)) ||
      ![0, 1].includes(Number(kich_hoat))
    ) {
      return res.status(400).json({
        success: false,
        message: "Dữ liệu không hợp lệ",
      });
    }

    const affected = await model.updateNotification(
      Number(id),
      Number(kich_hoat)
    );

    if (!affected) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy thông báo",
      });
    }

    await ghiNhatKy(
      req,
      "CAP_NHAT",
      "THONG_BAO",
      id,
      `Cập nhật trạng thái thông báo: ${kich_hoat}`
    );

    res.json({
      success: true,
      message: "Cập nhật thông báo thành công",
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Không thể cập nhật thông báo",
    });
  }
};

// Upload logo
exports.uploadLogo = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng chọn logo",
      });
    }

    const logo = `/uploads/logo/${req.file.filename}`;

    await model.updateLogo(logo);

    await ghiNhatKy(
      req,
      "CAP_NHAT",
      "LOGO_NHA_HANG",
      null,
      "Cập nhật logo nhà hàng"
    );

    res.json({
      success: true,
      message: "Cập nhật logo thành công",
      logo,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Upload logo thất bại",
    });
  }
};

// Đổi mật khẩu

// Đổi mật khẩu nhân viên
exports.changePassword = async (req, res) => {
  try {
    const nhanVienId = Number(getNhanVienId(req));

    const {
      mat_khau_cu,
      mat_khau_moi,
      xac_nhan,
    } = req.body || {};

    if (!Number.isInteger(nhanVienId) || nhanVienId <= 0) {
      return res.status(401).json({
        success: false,
        message: "Không xác định được tài khoản nhân viên",
      });
    }

    if (!mat_khau_cu || !mat_khau_moi || !xac_nhan) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng nhập đầy đủ thông tin",
      });
    }

    if (
      typeof mat_khau_moi !== "string" ||
      mat_khau_moi.length < 8
    ) {
      return res.status(400).json({
        success: false,
        message: "Mật khẩu mới phải có ít nhất 8 ký tự",
      });
    }

    if (mat_khau_moi !== xac_nhan) {
      return res.status(400).json({
        success: false,
        message: "Xác nhận mật khẩu không khớp",
      });
    }

    const employee = await model.getEmployeeById(nhanVienId);

    if (!employee || !employee.mat_khau_hash) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy tài khoản hoặc mật khẩu chưa được thiết lập",
      });
    }

    // Database sử dụng mat_khau_hash
    const match = await bcrypt.compare(
      mat_khau_cu,
      employee.mat_khau_hash
    );

    if (!match) {
      return res.status(400).json({
        success: false,
        message: "Mật khẩu hiện tại không chính xác",
      });
    }

    const hash = await bcrypt.hash(mat_khau_moi, 12);

    await model.updatePassword(nhanVienId, hash);

    await ghiNhatKy(
      req,
      "DOI_MAT_KHAU",
      "NHAN_VIEN",
      nhanVienId,
      "Thay đổi mật khẩu tài khoản"
    );

    return res.json({
      success: true,
      message: "Đổi mật khẩu thành công",
    });
  } catch (error) {
    console.error("LỖI ĐỔI MẬT KHẨU:", error);

    return res.status(500).json({
      success: false,
      message: "Không thể đổi mật khẩu",
    });
  }
};

// Nhật ký hoạt động
exports.getLogs = async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(
      50,
      Math.max(1, Number(req.query.limit) || 10)
    );

    const search = String(req.query.search || "").trim();
    const hanh_dong = String(req.query.hanh_dong || "").trim();

    const result = await model.getLogs({
      page,
      limit,
      search,
      hanh_dong,
    });

    res.json({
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
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Không thể tải nhật ký",
    });
  }
};

// Sao lưu database
exports.backupDatabase = async (req, res) => {
  const { spawn } = require("child_process");
  const fs = require("fs");
  const path = require("path");
  const { pipeline } = require("stream/promises");
  const { once } = require("events");

  let filePath = null;

  try {
    // Đường dẫn mysqldump của WampServer
    const MYSQLDUMP_PATH =
      process.env.MYSQLDUMP_PATH ||
      "C:\\wamp64\\bin\\mysql\\mysql8.4.7\\bin\\mysqldump.exe";

    // Kiểm tra mysqldump có tồn tại không
    if (!fs.existsSync(MYSQLDUMP_PATH)) {
      throw new Error(
        `Không tìm thấy mysqldump tại: ${MYSQLDUMP_PATH}`
      );
    }

    // Thư mục lưu file sao lưu
    const backupDir = path.join(__dirname, "../backups");

    if (!fs.existsSync(backupDir)) {
      fs.mkdirSync(backupDir, { recursive: true });
    }

    // Tạo tên file
    const filename = `nhahang-${Date.now()}.sql`;
    filePath = path.join(backupDir, filename);

    // Thông tin kết nối database
    const env = {
      ...process.env,
      MYSQL_PWD: process.env.DB_PASSWORD || "",
    };

    const args = [
      "-h",
      process.env.DB_HOST || "localhost",

      "-P",
      String(process.env.DB_PORT || 3306),

      "-u",
      process.env.DB_USER || "root",

      "--single-transaction",
      "--no-tablespaces",

      process.env.DB_NAME || "nhahang_db",
    ];

    // Chạy mysqldump
    const child = spawn(MYSQLDUMP_PATH, args, {
      env,
      windowsHide: true,
      stdio: ["ignore", "pipe", "pipe"],
    });

    let errorText = "";

    child.stderr.on("data", (data) => {
      errorText += data.toString();
    });

    // Ghi dữ liệu xuất ra thành file SQL
    const output = fs.createWriteStream(filePath, {
      mode: 0o600,
    });

    const closePromise = once(child, "close");
    const outputPromise = pipeline(child.stdout, output);

    const [closeInfo] = await Promise.all([
      closePromise,
      outputPromise,
    ]);

    const [code, signal] = closeInfo;

    // Kiểm tra kết quả sao lưu
    if (code !== 0) {
      throw new Error(
        errorText || `mysqldump thoát với mã ${code}, signal: ${signal}`
      );
    }

    // Kiểm tra file có dữ liệu
    const stats = fs.statSync(filePath);

    if (stats.size === 0) {
      throw new Error("File sao lưu không có dữ liệu");
    }

    // Ghi nhật ký
    await ghiNhatKy(
      req,
      "SAO_LUU",
      "CO_SO_DU_LIEU",
      null,
      `Sao lưu database thành công: ${filename}`
    );

    // Trả file cho Admin tải xuống
    return res.download(filePath, filename, (error) => {
      if (error) {
        console.error("Lỗi tải file sao lưu:", error);

        if (!res.headersSent) {
          res.status(500).json({
            success: false,
            message: "Tạo bản sao lưu thành công nhưng tải file thất bại",
          });
        }
      }
    });
  } catch (error) {
    console.error("LỖI SAO LƯU DATABASE:", error);

    // Xóa file lỗi nếu có
    if (filePath && fs.existsSync(filePath)) {
      try {
        fs.unlinkSync(filePath);
      } catch (unlinkError) {
        console.error("Không thể xóa file sao lưu lỗi:", unlinkError);
      }
    }

    if (!res.headersSent) {
      return res.status(500).json({
        success: false,
        message: "Không thể sao lưu dữ liệu",
        error: error.message,
      });
    }
  }
};
// Lấy thông tin công khai cho website
// Lấy thông tin công khai cho website
exports.getPublicSettings = async (req, res) => {
  try {
    const settings = await model.getPublicSettings();

    return res.json({
      success: true,
      data: {
        nha_hang: settings.nha_hang,
        dat_ban: settings.dat_ban,
      },
    });
  } catch (error) {
    console.error("LỖI GET PUBLIC SETTINGS:", error);

    return res.status(500).json({
      success: false,
      message: "Không thể lấy thông tin cài đặt công khai",
    });
  }
};
// Lấy cài đặt nhà hàng và ngân hàng cho thu ngân
exports.getCashierSettings = async (req, res) => {
  try {
    const data = await model.getCashierSettings();

    return res.json({
      success: true,
      data,
    });
  } catch (error) {
    console.error("Lỗi lấy cài đặt thu ngân:", error);

    return res.status(500).json({
      success: false,
      message: "Không lấy được cài đặt.",
    });
  }
};