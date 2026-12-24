// ======================================================
// 1. IMPORT MODEL VÀ THƯ VIỆN
// ======================================================

const staffModel = require("../models/staffModel");
const donGoiMonModel = require("../models/donGoiMonModel");
const chiTietModel = require("../models/chiTietGoiMonModel");
const hoaDonModel = require("../models/hoaDonModel");
const comboModel = require("../models/comboModel");
const thongBaoModel = require("../models/thongBaoModel");

const bcrypt = require("bcryptjs");

// ======================================================
// 2. HÀM HỖ TRỢ XỬ LÝ CHUNG
// ======================================================

// ------------------------------------------------------
// 2.1. Xử lý lỗi và trả về phản hồi cho client
// ------------------------------------------------------

function handleError(res, error) {
  console.error(error);

  res.status(400).json({
    success: false,
    message: error.message || "Có lỗi xảy ra.",
  });
}

// ------------------------------------------------------
// 2.2. Tạo thông báo trong hệ thống
// ------------------------------------------------------

async function taoThongBao(data) {
  try {
    await thongBaoModel.createIfEnabled(data);
  } catch (error) {
    console.error("Lỗi tạo thông báo:", error);
  }
}

// ======================================================
// 3. LẤY DỮ LIỆU PHỤC VỤ NHÂN VIÊN
// ======================================================

// ------------------------------------------------------
// 3.1. Lấy danh sách bàn ăn
// ------------------------------------------------------

exports.getTables = async (req, res) => {
  try {
    const data = await staffModel.getTables();

    res.json({
      success: true,
      data,
    });
  } catch (error) {
    handleError(res, error);
  }
};

// ------------------------------------------------------
// 3.2. Lấy danh sách món ăn
// ------------------------------------------------------

exports.getDishes = async (req, res) => {
  try {
    const data = await staffModel.getDishes();

    res.json({
      success: true,
      data,
    });
  } catch (error) {
    handleError(res, error);
  }
};

// ------------------------------------------------------
// 3.3. Lấy danh sách khu vực
// ------------------------------------------------------

exports.getAreas = async (req, res) => {
  try {
    const data = await staffModel.getAreas();

    res.json({
      success: true,
      data,
    });
  } catch (error) {
    handleError(res, error);
  }
};

// ======================================================
// 4. QUẢN LÝ ĐƠN GỌI MÓN
// ======================================================

// ------------------------------------------------------
// 4.1. Lấy danh sách đơn gọi món kèm chi tiết
// ------------------------------------------------------

exports.getOrders = async (req, res) => {
  try {
    // Lấy danh sách đơn.
    const orders = await donGoiMonModel.getAll();

    // Lấy chi tiết từng đơn, bao gồm món gọi thêm
    // và món khách đã đặt trước.
    const data = await Promise.all(
      orders.map(async (order) => {
        const detail = await donGoiMonModel.getById(order.id);

        return {
          ...order,
          ...(detail || {}),
        };
      })
    );

    return res.json({
      success: true,
      data,
    });
  } catch (error) {
    handleError(res, error);
  }
};

// ------------------------------------------------------
// 4.2. Lấy chi tiết đơn gọi món theo ID
// ------------------------------------------------------

exports.getOrderById = async (req, res) => {
  try {
    const data = await donGoiMonModel.getById(req.params.id);

    if (!data) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy đơn hàng.",
      });
    }

    res.json({
      success: true,
      data,
    });
  } catch (error) {
    handleError(res, error);
  }
};

// ------------------------------------------------------
// 4.3. Tạo đơn gọi món mới
// ------------------------------------------------------

exports.createOrder = async (req, res) => {
  try {
    const data = await donGoiMonModel.create(req.body);

    // Gửi thông báo khi có đơn hàng mới.
    await taoThongBao({
      tieu_de: `Đơn hàng mới ${data.ma_don}`,
      noi_dung: `Bàn ${data.ma_ban || data.ban_id} vừa được tạo đơn gọi món.`,
      loai: "don_hang_moi",
      tham_chieu_id: data.id,
    });

    res.status(201).json({
      success: true,
      data,
    });
  } catch (error) {
    handleError(res, error);
  }
};

// ------------------------------------------------------
// 4.4. Thêm món ăn vào đơn gọi món
// ------------------------------------------------------

exports.addItem = async (req, res) => {
  try {
    const id = await chiTietModel.addItem(
      req.params.id,
      req.body
    );

    res.status(201).json({
      success: true,
      data: { id },
    });
  } catch (error) {
    handleError(res, error);
  }
};

// ------------------------------------------------------
// 4.5. Cập nhật món ăn trong đơn
// ------------------------------------------------------

exports.updateItem = async (req, res) => {
  try {
    const data = await chiTietModel.updateItem(
      req.params.itemId,
      req.body
    );

    res.json({
      success: true,
      data,
    });
  } catch (error) {
    handleError(res, error);
  }
};

// ------------------------------------------------------
// 4.6. Xóa món ăn khỏi đơn
// ------------------------------------------------------

exports.deleteItem = async (req, res) => {
  try {
    await chiTietModel.deleteItem(req.params.itemId);

    res.json({
      success: true,
      message: "Đã xóa món khỏi đơn.",
    });
  } catch (error) {
    handleError(res, error);
  }
};

// ------------------------------------------------------
// 4.7. Cập nhật ghi chú đơn gọi món
// ------------------------------------------------------

exports.updateOrderNote = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { ghi_chu } = req.body || {};

    // Kiểm tra ID đơn hàng.
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "ID đơn hàng không hợp lệ.",
      });
    }

    // Kiểm tra kiểu dữ liệu ghi chú.
    if (
      ghi_chu !== null &&
      ghi_chu !== undefined &&
      typeof ghi_chu !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Ghi chú phải là chuỗi ký tự.",
      });
    }

    const data = await chiTietModel.updateOrderNote(
      id,
      ghi_chu ?? ""
    );

    return res.json({
      success: true,
      message: "Cập nhật ghi chú thành công.",
      data,
    });
  } catch (error) {
    console.error("Lỗi cập nhật ghi chú:", error);

    return res.status(error.status || 500).json({
      success: false,
      message: error.message || "Không thể cập nhật ghi chú.",
    });
  }
};

// ======================================================
// 5. CHUYỂN BÀN VÀ GỘP ĐƠN
// ======================================================

// ------------------------------------------------------
// 5.1. Chuyển đơn gọi món sang bàn khác
// ------------------------------------------------------

exports.transferTable = async (req, res) => {
  try {
    const data = await donGoiMonModel.transferTable(
      req.params.id,
      req.body.ban_id_moi
    );

    res.json({
      success: true,
      data,
    });
  } catch (error) {
    handleError(res, error);
  }
};

// ------------------------------------------------------
// 5.2. Gộp hai đơn gọi món
// ------------------------------------------------------

exports.mergeOrders = async (req, res) => {
  try {
    const data = await donGoiMonModel.mergeOrders(
      req.body.don_nguon_id,
      req.body.don_dich_id
    );

    res.json({
      success: true,
      data,
    });
  } catch (error) {
    handleError(res, error);
  }
};

// ======================================================
// 6. QUẢN LÝ HÓA ĐƠN
// ======================================================

// ------------------------------------------------------
// 6.1. Lập hóa đơn từ đơn gọi món
// ------------------------------------------------------

exports.createInvoice = async (req, res) => {
  try {
    const {
      nguoi_lap_id,
      ty_le_thue = 10,
      khuyen_mai_id,
    } = req.body;

    // Tạo hóa đơn cho đơn gọi món.
    const data = await hoaDonModel.createForOrder(
      req.params.id,
      nguoi_lap_id,
      ty_le_thue,
      null,
      khuyen_mai_id
    );

    // Lấy thông tin đơn hàng để tạo thông báo.
    const order = await donGoiMonModel.getById(req.params.id);

    await taoThongBao({
      tieu_de: `Đơn ${order?.ma_don || req.params.id} chờ thanh toán`,
      noi_dung: `Bàn ${order?.ma_ban || order?.ban_id || "không xác định"} đã được lập hóa đơn và đang chờ thanh toán.`,
      loai: "hoa_don_moi",
      tham_chieu_id: Number(req.params.id),
    });

    res.status(201).json({
      success: true,
      data,
    });
  } catch (error) {
    handleError(res, error);
  }
};

// ------------------------------------------------------
// 6.2. Lấy danh sách hóa đơn đang chờ thanh toán
// ------------------------------------------------------

exports.getPendingInvoices = async (req, res) => {
  try {
    const data = await hoaDonModel.getPending();

    res.json({
      success: true,
      data,
    });
  } catch (error) {
    handleError(res, error);
  }
};

// ======================================================
// 7. QUẢN LÝ TRẠNG THÁI MÓN TẠI BẾP
// ======================================================

// ------------------------------------------------------
// 7.1. Gửi món xuống bếp chế biến
// ------------------------------------------------------

exports.sendToKitchen = async (req, res) => {
  try {
    const count = await chiTietModel.sendToKitchen(req.params.id);

    res.json({
      success: true,
      message: `Đã gửi ${count} món xuống bếp.`,
    });
  } catch (error) {
    handleError(res, error);
  }
};

// ------------------------------------------------------
// 7.2. Cập nhật trạng thái chế biến món ăn
// ------------------------------------------------------

exports.updateKitchenStatus = async (req, res) => {
  try {
    const itemId = Number(req.params.itemId);
    const nhanVienId = Number(req.user?.nhan_vien_id);
    const trangThai = req.body?.trang_thai;

    // Kiểm tra ID chi tiết món ăn.
    if (!Number.isInteger(itemId) || itemId < 1) {
      return res.status(400).json({
        success: false,
        message: "ID chi tiết món ăn không hợp lệ.",
      });
    }

    // Kiểm tra nhân viên đăng nhập.
    if (!Number.isInteger(nhanVienId) || nhanVienId < 1) {
      return res.status(401).json({
        success: false,
        message: "Không xác định được nhân viên đang đăng nhập.",
      });
    }

    // Kiểm tra trạng thái món ăn.
    if (
      ![
        "cho_che_bien",
        "dang_che_bien",
        "hoan_thanh",
        "da_phuc_vu",
        "da_huy",
      ].includes(trangThai)
    ) {
      return res.status(400).json({
        success: false,
        message: "Trạng thái món không hợp lệ.",
      });
    }

    // Cập nhật trạng thái món tại bếp.
    await chiTietModel.updateKitchenStatus(
      itemId,
      trangThai,
      nhanVienId
    );

    return res.json({
      success: true,
      message: "Đã cập nhật trạng thái món thành công.",
    });
  } catch (error) {
    // Ghi nhận thông tin lỗi để kiểm tra.
    console.error("Lỗi cập nhật trạng thái món bếp:", {
      message: error.message,
      code: error.code,
      sqlMessage: error.sqlMessage,
      itemId: req.params.itemId,
      user: req.user,
    });

    // Phân biệt lỗi cơ sở dữ liệu và lỗi nghiệp vụ.
    const isDatabaseError =
      Boolean(error.code?.startsWith("ER_")) ||
      Boolean(error.sqlMessage);

    return res.status(isDatabaseError ? 500 : 400).json({
      success: false,
      message: error.message || "Không thể cập nhật trạng thái món.",
    });
  }
};

// ------------------------------------------------------
// 7.3. Lấy danh sách món cần chế biến tại bếp
// ------------------------------------------------------

exports.getKitchenItems = async (req, res) => {
  try {
    const data = await chiTietModel.getKitchenItems();

    res.json({
      success: true,
      data,
    });
  } catch (error) {
    handleError(res, error);
  }
};

// ======================================================
// 8. QUẢN LÝ MÓN ĂN ĐẶT TRƯỚC
// ======================================================

// ------------------------------------------------------
// 8.1. Lấy danh sách món đặt trước cần xử lý tại bếp
// ------------------------------------------------------

exports.getBookingKitchenItems = async (req, res) => {
  try {
    const data = await chiTietModel.getBookingKitchenItems();

    return res.json({
      success: true,
      data,
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// ------------------------------------------------------
// 8.2. Cập nhật trạng thái chế biến món đặt trước
// ------------------------------------------------------

exports.updateBookingKitchenStatus = async (req, res) => {
  try {
    // Hỗ trợ cả route :itemId và :id.
    const id = Number(req.params.itemId ?? req.params.id);
    const nhanVienId = Number(req.user?.nhan_vien_id);

    const trangThai = req.body?.trang_thai;

    // Kiểm tra ID món đặt trước.
    if (!Number.isInteger(id) || id < 1) {
      return res.status(400).json({
        success: false,
        message: "ID món đặt trước không hợp lệ.",
      });
    }

    // Kiểm tra nhân viên đăng nhập.
    if (!Number.isInteger(nhanVienId) || nhanVienId < 1) {
      return res.status(401).json({
        success: false,
        message: "Không xác định được nhân viên đăng nhập.",
      });
    }

    // Kiểm tra trạng thái món đặt trước.
    if (
      ![
        "dang_che_bien",
        "hoan_thanh",
        "da_phuc_vu",
      ].includes(trangThai)
    ) {
      return res.status(400).json({
        success: false,
        message: "Trạng thái món đặt trước không hợp lệ.",
      });
    }

    // Cập nhật trạng thái món đặt trước.
    const data = await chiTietModel.updateBookingKitchenStatus(
      id,
      trangThai,
      nhanVienId
    );

    return res.json({
      success: true,
      message: "Đã cập nhật trạng thái món đặt trước.",
      data,
    });
  } catch (error) {
    // Phân biệt lỗi cơ sở dữ liệu và lỗi nghiệp vụ.
    const isDatabaseError =
      Boolean(error.code?.startsWith("ER_")) ||
      Boolean(error.sqlMessage);

    console.error("Lỗi cập nhật món đặt trước:", {
      message: error.message,
      code: error.code,
      sqlMessage: error.sqlMessage,
      itemId: req.params.itemId ?? req.params.id,
      trangThai: req.body?.trang_thai,
    });

    return res.status(isDatabaseError ? 500 : 400).json({
      success: false,
      message: error.message || "Không thể cập nhật món đặt trước.",
    });
  }
};

// ======================================================
// 9. QUẢN LÝ HỒ SƠ NHÂN VIÊN
// ======================================================

// ------------------------------------------------------
// 9.1. Lấy thông tin hồ sơ nhân viên đang đăng nhập
// ------------------------------------------------------

exports.getProfile = async (req, res) => {
  try {
    const id = req.user?.nhan_vien_id;

    // Kiểm tra tài khoản đăng nhập.
    if (!id) {
      return res.status(401).json({
        success: false,
        message: "Không xác định được tài khoản đăng nhập.",
      });
    }

    const data = await staffModel.getProfile(id);

    // Kiểm tra hồ sơ nhân viên.
    if (!data) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy hồ sơ nhân viên.",
      });
    }

    res.json({
      success: true,
      data,
    });
  } catch (error) {
    handleError(res, error);
  }
};

// ------------------------------------------------------
// 9.2. Cập nhật thông tin cá nhân
// ------------------------------------------------------

exports.updateProfile = async (req, res) => {
  try {
    const id = req.user?.nhan_vien_id;

    const {
      ho_ten,
      so_dien_thoai,
      email,
      dia_chi,
      gioi_tinh,
      ngay_sinh,
    } = req.body || {};

    // Kiểm tra phiên đăng nhập.
    if (!id) {
      return res.status(401).json({
        success: false,
        message: "Phiên đăng nhập không hợp lệ.",
      });
    }

    // Kiểm tra họ tên.
    if (typeof ho_ten !== "string" || !ho_ten.trim()) {
      return res.status(400).json({
        success: false,
        message: "Họ tên không được để trống.",
      });
    }

    // Kiểm tra định dạng email.
    if (
      email &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      return res.status(400).json({
        success: false,
        message: "Địa chỉ email không hợp lệ.",
      });
    }

    // Kiểm tra định dạng số điện thoại.
    if (
      so_dien_thoai &&
      !/^[0-9+().\-\s]{8,20}$/.test(so_dien_thoai)
    ) {
      return res.status(400).json({
        success: false,
        message: "Số điện thoại không hợp lệ.",
      });
    }

    // Kiểm tra giới tính.
    if (
      gioi_tinh &&
      !["nam", "nu", "khac"].includes(
        String(gioi_tinh).toLowerCase()
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Giới tính không hợp lệ.",
      });
    }

    // --------------------------------------------------
    // 9.2.1. Kiểm tra và chuẩn hóa ngày sinh
    // --------------------------------------------------

    if (ngay_sinh) {
      const date = new Date(`${ngay_sinh}T00:00:00`);

      let ngaySinhFormatted = null;

      if (ngay_sinh) {
        const ngaySinhText = String(ngay_sinh).trim();

        let year, month, day;

        // Nhận định dạng DD/MM/YYYY, ví dụ 28/08/2004.
        const vnMatch = ngaySinhText.match(
          /^(\d{2})\/(\d{2})\/(\d{4})$/
        );

        // Nhận định dạng YYYY-MM-DD, ví dụ 2004-08-28.
        const isoMatch = ngaySinhText.match(
          /^(\d{4})-(\d{2})-(\d{2})$/
        );

        if (vnMatch) {
          day = Number(vnMatch[1]);
          month = Number(vnMatch[2]);
          year = Number(vnMatch[3]);
        } else if (isoMatch) {
          year = Number(isoMatch[1]);
          month = Number(isoMatch[2]);
          day = Number(isoMatch[3]);
        } else {
          return res.status(400).json({
            success: false,
            message: "Ngày sinh phải có định dạng DD/MM/YYYY hoặc YYYY-MM-DD.",
          });
        }

        // Kiểm tra ngày tháng có tồn tại thật hay không.
        const date = new Date(Date.UTC(year, month - 1, day));

        const validDate =
          date.getUTCFullYear() === year &&
          date.getUTCMonth() === month - 1 &&
          date.getUTCDate() === day;

        if (!validDate) {
          return res.status(400).json({
            success: false,
            message: "Ngày sinh không hợp lệ.",
          });
        }

        // Không cho phép ngày sinh ở tương lai.
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const birthDate = new Date(year, month - 1, day);

        if (birthDate > today) {
          return res.status(400).json({
            success: false,
            message: "Ngày sinh không được ở tương lai.",
          });
        }

        // Chuẩn hóa để MySQL lưu đúng DATE.
        ngaySinhFormatted = [
          year,
          String(month).padStart(2, "0"),
          String(day).padStart(2, "0"),
        ].join("-");
      }

      if (date > new Date()) {
        return res.status(400).json({
          success: false,
          message: "Ngày sinh không được ở tương lai.",
        });
      }
    }

    // --------------------------------------------------
    // 9.2.2. Kiểm tra hồ sơ nhân viên tồn tại
    // --------------------------------------------------

    const exists = await staffModel.getProfile(id);

    if (!exists) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy hồ sơ nhân viên.",
      });
    }

    // --------------------------------------------------
    // 9.2.3. Cập nhật thông tin cá nhân
    // --------------------------------------------------

    await staffModel.updateProfile(id, {
      ho_ten: ho_ten.trim(),
      so_dien_thoai: so_dien_thoai?.trim() || null,
      email: email?.trim() || null,
      dia_chi: dia_chi?.trim() || null,
      gioi_tinh: gioi_tinh
        ? gioi_tinh.toLowerCase()
        : null,
      ngay_sinh: ngay_sinh || null,
    });

    // --------------------------------------------------
    // 9.2.4. Lấy lại thông tin sau khi cập nhật
    // --------------------------------------------------

    const data = await staffModel.getProfile(id);

    res.json({
      success: true,
      message: "Cập nhật thông tin thành công.",
      data,
    });
  } catch (error) {
    handleError(res, error);
  }
};

// ------------------------------------------------------
// 9.3. Đổi mật khẩu nhân viên
// ------------------------------------------------------

exports.changePassword = async (req, res) => {
  try {
    const id = req.user?.nhan_vien_id;

    const {
      mat_khau_hien_tai,
      mat_khau_moi,
      xac_nhan_mat_khau,
    } = req.body || {};

    // Kiểm tra phiên đăng nhập.
    if (!id) {
      return res.status(401).json({
        success: false,
        message: "Phiên đăng nhập không hợp lệ.",
      });
    }

    // Kiểm tra các trường mật khẩu.
    if (
      !mat_khau_hien_tai ||
      !mat_khau_moi ||
      !xac_nhan_mat_khau
    ) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng nhập đầy đủ thông tin mật khẩu.",
      });
    }

    // Kiểm tra độ dài mật khẩu mới.
    if (mat_khau_moi.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Mật khẩu mới phải có ít nhất 8 ký tự.",
      });
    }

    // Kiểm tra mật khẩu xác nhận.
    if (mat_khau_moi !== xac_nhan_mat_khau) {
      return res.status(400).json({
        success: false,
        message: "Mật khẩu xác nhận không khớp.",
      });
    }

    // Không cho phép sử dụng lại mật khẩu hiện tại.
    if (mat_khau_hien_tai === mat_khau_moi) {
      return res.status(400).json({
        success: false,
        message: "Mật khẩu mới phải khác mật khẩu hiện tại.",
      });
    }

    // Lấy mật khẩu đã mã hóa trong cơ sở dữ liệu.
    const account = await staffModel.getPasswordHash(id);

    if (!account) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy tài khoản.",
      });
    }

    // Đối chiếu mật khẩu hiện tại.
    const valid = await bcrypt.compare(
      mat_khau_hien_tai,
      account.mat_khau_hash
    );

    if (!valid) {
      return res.status(400).json({
        success: false,
        message: "Mật khẩu hiện tại không chính xác.",
      });
    }

    // Mã hóa mật khẩu mới.
    const passwordHash = await bcrypt.hash(mat_khau_moi, 12);

    // Cập nhật mật khẩu trong cơ sở dữ liệu.
    await staffModel.updatePassword(id, passwordHash);

    res.json({
      success: true,
      message: "Đổi mật khẩu thành công.",
    });
  } catch (error) {
    handleError(res, error);
  }
};

// ------------------------------------------------------
// 9.4. Cập nhật ảnh đại diện nhân viên
// ------------------------------------------------------

exports.updateAvatar = async (req, res) => {
  try {
    const id = req.user?.nhan_vien_id;

    // Kiểm tra phiên đăng nhập.
    if (!id) {
      return res.status(401).json({
        success: false,
        message: "Phiên đăng nhập không hợp lệ.",
      });
    }

    // Kiểm tra ảnh được tải lên.
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng chọn ảnh đại diện.",
      });
    }

    // Tạo đường dẫn ảnh đại diện.
    const avatarPath =
      `/uploads/nhan-vien/${req.file.filename}`;

    // Cập nhật ảnh đại diện.
    const updated = await staffModel.updateAvatar(
      id,
      avatarPath
    );

    if (!updated) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy nhân viên.",
      });
    }

    // Lấy lại hồ sơ sau khi cập nhật ảnh.
    const profile = await staffModel.getProfile(id);

    return res.json({
      success: true,
      message: "Cập nhật ảnh đại diện thành công.",
      data: profile,
    });
  } catch (error) {
    console.error("Lỗi cập nhật ảnh đại diện:", error);

    return res.status(500).json({
      success: false,
      message: "Không thể cập nhật ảnh đại diện.",
    });
  }
};

// ======================================================
// 10. QUẢN LÝ COMBO TRONG CHỨC NĂNG GỌI MÓN
// ======================================================

// ------------------------------------------------------
// 10.1. Lấy danh sách combo đang kinh doanh
// ------------------------------------------------------

exports.getCombos = async (req, res) => {
  try {
    const data = await comboModel.getAll({
      trang_thai: "dang_ban",
    });

    console.log(
      "Dữ liệu combo từ model:",
      JSON.stringify(data, null, 2)
    );

    res.json({
      success: true,
      data,
    });
  } catch (error) {
    handleError(res, error);
  }
};

// ------------------------------------------------------
// 10.2. Thêm combo vào đơn gọi món
// ------------------------------------------------------

exports.addCombo = async (req, res) => {
  try {
    const orderId = Number(req.params.id);

    // Kiểm tra ID đơn hàng.
    if (!Number.isInteger(orderId) || orderId < 1) {
      return res.status(400).json({
        success: false,
        message: "ID đơn hàng không hợp lệ.",
      });
    }

    const {
      chi_tiet_dat_ban_id,
      combo_id,
      so_luong = 1,
      ghi_chu = "",
    } = req.body || {};

    let data;

    // --------------------------------------------------
    // 10.2.1. Trường hợp chuyển combo đã đặt trước
    // --------------------------------------------------

    if (chi_tiet_dat_ban_id !== undefined) {
      const preorderId = Number(chi_tiet_dat_ban_id);

      if (!Number.isInteger(preorderId) || preorderId < 1) {
        return res.status(400).json({
          success: false,
          message: "ID chi tiết đặt bàn không hợp lệ.",
        });
      }

      data = await chiTietModel.addCombo(orderId, {
        chi_tiet_dat_ban_id: preorderId,
        ghi_chu: String(ghi_chu || "").trim(),
      });
    } else {
      // ------------------------------------------------
      // 10.2.2. Trường hợp thêm combo thông thường
      // ------------------------------------------------

      const comboId = Number(combo_id);
      const quantity = Number(so_luong);

      // Kiểm tra ID combo.
      if (!Number.isInteger(comboId) || comboId < 1) {
        return res.status(400).json({
          success: false,
          message: "Vui lòng chọn combo hợp lệ.",
        });
      }

      // Kiểm tra số lượng combo.
      if (!Number.isInteger(quantity) || quantity < 1) {
        return res.status(400).json({
          success: false,
          message: "Số lượng combo phải lớn hơn 0.",
        });
      }

      data = await chiTietModel.addCombo(orderId, {
        combo_id: comboId,
        so_luong: quantity,
        ghi_chu: String(ghi_chu || "").trim(),
      });
    }

    // --------------------------------------------------
    // 10.2.3. Trả về kết quả xử lý combo
    // --------------------------------------------------

    return res.status(201).json({
      success: true,
      message: "Đã xử lý combo thành công.",
      data,
    });
  } catch (error) {
    console.error("Lỗi thêm/chuyển combo:", error);

    return res.status(400).json({
      success: false,
      message: error.message || "Không thể xử lý combo.",
    });
  }
};

// ======================================================
// 11. XÓA NHIỀU ĐƠN GỌI MÓN
// ======================================================
// Chỉ ADMIN được phép thực hiện theo phân quyền route.
// ======================================================

exports.deleteMany = async (req, res) => {
  try {
    const { ids } = req.body || {};

    // --------------------------------------------------
    // 11.1. Kiểm tra danh sách ID
    // --------------------------------------------------

    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng chọn ít nhất một đơn hàng.",
      });
    }

    // --------------------------------------------------
    // 11.2. Giới hạn số lượng đơn được xóa mỗi lần
    // --------------------------------------------------

    if (ids.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Chỉ được xóa tối đa 100 đơn hàng mỗi lần.",
      });
    }

    // --------------------------------------------------
    // 11.3. Chuẩn hóa và kiểm tra ID
    // --------------------------------------------------

    const danhSachId = ids.map(Number);

    if (
      danhSachId.some(
        (id) => !Number.isSafeInteger(id) || id <= 0
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Danh sách ID đơn hàng không hợp lệ.",
      });
    }

    // --------------------------------------------------
    // 11.4. Thực hiện xóa nhiều đơn gọi món
    // --------------------------------------------------

    const data = await donGoiMonModel.deleteMany(danhSachId);

    // --------------------------------------------------
    // 11.5. Trả về kết quả xóa
    // --------------------------------------------------

    return res.status(200).json({
      success: true,
      message: `Đã xóa ${data.daXoa}/${data.tongSo} đơn hàng.`,
      data,
    });
  } catch (error) {
    console.error("Lỗi xóa nhiều đơn gọi món:", error);

    const isDatabaseError =
      Boolean(error.code?.startsWith("ER_")) ||
      Boolean(error.sqlMessage);

    return res.status(isDatabaseError ? 500 : 400).json({
      success: false,
      message: error.message || "Không thể xóa đơn hàng.",
    });
  }
};