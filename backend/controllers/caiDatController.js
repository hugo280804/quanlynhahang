// ======================================================
// 1. IMPORT MODULE
// ======================================================

const model = require("../models/caiDatModel");
const bcrypt = require("bcryptjs");

// ======================================================
// 2. CẤU HÌNH NHÓM CÀI ĐẶT
// ======================================================

// Các khóa dữ liệu được phép cập nhật theo từng nhóm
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

// Tên hiển thị của từng nhóm cài đặt
const TEN_NHOM = {
  nha_hang: "nhà hàng",
  thanh_toan: "thanh toán",
  dat_ban: "đặt bàn",
};

// ======================================================
// 3. HÀM HỖ TRỢ
// ======================================================

// Lấy ID nhân viên từ thông tin xác thực
const getNhanVienId = (req) =>
  req.user?.nhan_vien_id ??
  req.user?.id ??
  null;

// ------------------------------------------------------
// 3.1. GHI NHẬT KÝ HOẠT ĐỘNG
// ------------------------------------------------------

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

// ======================================================
// 4. QUẢN LÝ CÀI ĐẶT HỆ THỐNG
// ======================================================

// ------------------------------------------------------
// 4.1. LẤY TOÀN BỘ CÀI ĐẶT
// ------------------------------------------------------

exports.getSettings = async (req, res) => {
  try {
    // Lấy cài đặt, cấu hình thuế và thông báo song song
    const [settings, taxes, notifications] = await Promise.all([
      model.getSettings(),
      model.getTaxes(),
      model.getNotifications(),
    ]);

    return res.json({
      success: true,
      settings,
      taxes,
      notifications,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Không thể tải cài đặt",
    });
  }
};

// ------------------------------------------------------
// 4.2. CẬP NHẬT CÀI ĐẶT THEO NHÓM
// ------------------------------------------------------

exports.updateSettings = async (req, res) => {
  try {
    const { nhom, duLieu } = req.body;

    // Lấy danh sách khóa được phép cập nhật
    const allowedKeys = NHOM_CAI_DAT[nhom];

    // Kiểm tra nhóm và cấu trúc dữ liệu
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

    // Chỉ cho phép cập nhật các khóa thuộc nhóm tương ứng
    for (const key of Object.keys(duLieu)) {
      if (!allowedKeys.includes(key)) {
        return res.status(400).json({
          success: false,
          message: `Không được phép cập nhật ${key}`,
        });
      }
    }

    // Kiểm tra các trường dữ liệu dạng số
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
    }

    // Kiểm tra phần trăm đặt cọc từ 0 đến 100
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

    // Kiểm tra tên nhà hàng
    if (
      duLieu.ten_nha_hang !== undefined &&
      !String(duLieu.ten_nha_hang).trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Tên nhà hàng không được để trống",
      });
    }

    // Kiểm tra định dạng email
    if (
      duLieu.email &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(duLieu.email)
    ) {
      return res.status(400).json({
        success: false,
        message: "Email không hợp lệ",
      });
    }

    // Cập nhật dữ liệu cài đặt
    await model.updateSettings(nhom, duLieu);

    // Ghi nhật ký cập nhật cài đặt
    await ghiNhatKy(
      req,
      "CAP_NHAT",
      "CAI_DAT",
      null,
      `Cập nhật cấu hình nhóm ${TEN_NHOM[nhom] || nhom}`
    );

    return res.json({
      success: true,
      message: "Lưu cài đặt thành công",
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Không thể lưu cài đặt",
    });
  }
};

// ======================================================
// 5. QUẢN LÝ CẤU HÌNH THUẾ
// ======================================================

// ------------------------------------------------------
// 5.1. CẬP NHẬT VAT
// ------------------------------------------------------

exports.updateTax = async (req, res) => {
  try {
    const { id, ten, ty_le, dang_ap_dung } = req.body;

    // Kiểm tra thông tin thuế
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

    // Cập nhật cấu hình thuế
    await model.updateTax({
      id,
      ten: ten.trim(),
      ty_le: Number(ty_le),
      dang_ap_dung: Number(dang_ap_dung),
    });

    // Ghi nhật ký cập nhật thuế
    await ghiNhatKy(
      req,
      "CAP_NHAT",
      "CAU_HINH_THUE",
      id,
      `Cập nhật ${ten}: ${ty_le}%`
    );

    return res.json({
      success: true,
      message: "Cập nhật VAT thành công",
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Không thể cập nhật VAT",
    });
  }
};

// ======================================================
// 6. QUẢN LÝ THÔNG BÁO
// ======================================================

// ------------------------------------------------------
// 6.1. BẬT / TẮT THÔNG BÁO
// ------------------------------------------------------

exports.updateNotification = async (req, res) => {
  try {
    const { id, kich_hoat } = req.body;

    // Kiểm tra ID và trạng thái kích hoạt
    if (
      !Number.isInteger(Number(id)) ||
      ![0, 1].includes(Number(kich_hoat))
    ) {
      return res.status(400).json({
        success: false,
        message: "Dữ liệu không hợp lệ",
      });
    }

    // Cập nhật trạng thái thông báo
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

    // Ghi nhật ký thay đổi trạng thái thông báo
    await ghiNhatKy(
      req,
      "CAP_NHAT",
      "THONG_BAO",
      id,
      `Cập nhật trạng thái thông báo: ${kich_hoat}`
    );

    return res.json({
      success: true,
      message: "Cập nhật thông báo thành công",
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Không thể cập nhật thông báo",
    });
  }
};

// ======================================================
// 7. QUẢN LÝ LOGO NHÀ HÀNG
// ======================================================

// ------------------------------------------------------
// 7.1. TẢI LÊN LOGO
// ------------------------------------------------------

exports.uploadLogo = async (req, res) => {
  try {
    // Kiểm tra file logo
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng chọn logo",
      });
    }

    // Tạo đường dẫn logo sau khi upload
    const logo = `/uploads/logo/${req.file.filename}`;

    // Cập nhật đường dẫn logo trong cơ sở dữ liệu
    await model.updateLogo(logo);

    // Ghi nhật ký cập nhật logo
    await ghiNhatKy(
      req,
      "CAP_NHAT",
      "LOGO_NHA_HANG",
      null,
      "Cập nhật logo nhà hàng"
    );

    return res.json({
      success: true,
      message: "Cập nhật logo thành công",
      logo,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Upload logo thất bại",
    });
  }
};

// ======================================================
// 8. QUẢN LÝ MẬT KHẨU NHÂN VIÊN
// ======================================================

// ------------------------------------------------------
// 8.1. ĐỔI MẬT KHẨU NHÂN VIÊN
// ------------------------------------------------------

exports.changePassword = async (req, res) => {
  try {
    // Lấy ID nhân viên đang đăng nhập
    const nhanVienId = Number(getNhanVienId(req));

    const {
      mat_khau_cu,
      mat_khau_moi,
      xac_nhan,
    } = req.body || {};

    // Kiểm tra tài khoản nhân viên
    if (!Number.isInteger(nhanVienId) || nhanVienId <= 0) {
      return res.status(401).json({
        success: false,
        message: "Không xác định được tài khoản nhân viên",
      });
    }

    // Kiểm tra các trường mật khẩu
    if (!mat_khau_cu || !mat_khau_moi || !xac_nhan) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng nhập đầy đủ thông tin",
      });
    }

    // Kiểm tra độ dài mật khẩu mới
    if (
      typeof mat_khau_moi !== "string" ||
      mat_khau_moi.length < 8
    ) {
      return res.status(400).json({
        success: false,
        message: "Mật khẩu mới phải có ít nhất 8 ký tự",
      });
    }

    // Kiểm tra mật khẩu xác nhận
    if (mat_khau_moi !== xac_nhan) {
      return res.status(400).json({
        success: false,
        message: "Xác nhận mật khẩu không khớp",
      });
    }

    // Lấy thông tin nhân viên
    const employee = await model.getEmployeeById(nhanVienId);

    if (!employee || !employee.mat_khau_hash) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy tài khoản hoặc mật khẩu chưa được thiết lập",
      });
    }

    // So sánh mật khẩu hiện tại với mật khẩu đã mã hóa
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

    // Mã hóa mật khẩu mới trước khi lưu
    const hash = await bcrypt.hash(mat_khau_moi, 12);

    await model.updatePassword(nhanVienId, hash);

    // Ghi nhật ký đổi mật khẩu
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

// ======================================================
// 9. QUẢN LÝ NHẬT KÝ HOẠT ĐỘNG
// ======================================================

// ------------------------------------------------------
// 9.1. LẤY DANH SÁCH NHẬT KÝ
// ------------------------------------------------------

exports.getLogs = async (req, res) => {
  try {
    // Phân trang và giới hạn số lượng bản ghi
    const page = Math.max(1, Number(req.query.page) || 1);

    const limit = Math.min(
      50,
      Math.max(1, Number(req.query.limit) || 10)
    );

    // Lấy điều kiện tìm kiếm và lọc
    const search = String(req.query.search || "").trim();
    const hanh_dong = String(req.query.hanh_dong || "").trim();

    // Truy vấn nhật ký từ model
    const result = await model.getLogs({
      page,
      limit,
      search,
      hanh_dong,
    });

    return res.json({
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

    return res.status(500).json({
      success: false,
      message: "Không thể tải nhật ký",
    });
  }
};

// ======================================================
// 10. SAO LƯU CƠ SỞ DỮ LIỆU
// ======================================================

// ------------------------------------------------------
// 10.1. TẠO VÀ TẢI FILE SAO LƯU DATABASE
// ------------------------------------------------------

exports.backupDatabase = async (req, res) => {
  // Import các module phục vụ quá trình sao lưu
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

    // Tạo thư mục lưu file sao lưu nếu chưa tồn tại
    const backupDir = path.join(__dirname, "../backups");

    if (!fs.existsSync(backupDir)) {
      fs.mkdirSync(backupDir, { recursive: true });
    }

    // Tạo tên file sao lưu theo thời gian
    const filename = `nhahang-${Date.now()}.sql`;
    filePath = path.join(backupDir, filename);

    // Chuẩn bị thông tin kết nối database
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

    // Khởi chạy tiến trình mysqldump
    const child = spawn(MYSQLDUMP_PATH, args, {
      env,
      windowsHide: true,
      stdio: ["ignore", "pipe", "pipe"],
    });

    let errorText = "";

    // Thu thập thông báo lỗi từ mysqldump
    child.stderr.on("data", (data) => {
      errorText += data.toString();
    });

    // Tạo file SQL để ghi dữ liệu sao lưu
    const output = fs.createWriteStream(filePath, {
      mode: 0o600,
    });

    // Chờ tiến trình hoàn tất và ghi dữ liệu ra file
    const closePromise = once(child, "close");
    const outputPromise = pipeline(child.stdout, output);

    const [closeInfo] = await Promise.all([
      closePromise,
      outputPromise,
    ]);

    const [code, signal] = closeInfo;

    // Kiểm tra mã kết thúc của tiến trình
    if (code !== 0) {
      throw new Error(
        errorText || `mysqldump thoát với mã ${code}, signal: ${signal}`
      );
    }

    // Kiểm tra file sao lưu có dữ liệu
    const stats = fs.statSync(filePath);

    if (stats.size === 0) {
      throw new Error("File sao lưu không có dữ liệu");
    }

    // Ghi nhật ký sao lưu thành công
    await ghiNhatKy(
      req,
      "SAO_LUU",
      "CO_SO_DU_LIEU",
      null,
      `Sao lưu database thành công: ${filename}`
    );

    // Trả file SQL để Admin tải xuống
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

    // Xóa file sao lưu nếu quá trình tạo file thất bại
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

// ======================================================
// 11. CÀI ĐẶT CÔNG KHAI CHO WEBSITE
// ======================================================

// ------------------------------------------------------
// 11.1. LẤY THÔNG TIN CÔNG KHAI
// ------------------------------------------------------

exports.getPublicSettings = async (req, res) => {
  try {
    // Lấy thông tin nhà hàng và đặt bàn được phép công khai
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

// ======================================================
// 12. CÀI ĐẶT DÀNH CHO THU NGÂN
// ======================================================

// ------------------------------------------------------
// 12.1. LẤY THÔNG TIN NHÀ HÀNG VÀ NGÂN HÀNG
// ------------------------------------------------------

exports.getCashierSettings = async (req, res) => {
  try {
    // Lấy thông tin phục vụ chức năng thanh toán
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