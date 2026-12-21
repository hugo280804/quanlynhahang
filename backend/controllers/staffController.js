const staffModel = require("../models/staffModel");
const donGoiMonModel = require("../models/donGoiMonModel");
const chiTietModel = require("../models/chiTietGoiMonModel");
const hoaDonModel = require("../models/hoaDonModel");
const comboModel = require("../models/comboModel");
const thongBaoModel = require("../models/thongBaoModel");
const bcrypt = require("bcryptjs");
function handleError(res, error) {
  console.error(error);

  res.status(400).json({
    success: false,
    message: error.message || "Có lỗi xảy ra.",
  });
}
async function taoThongBao(data) {
  try {
    await thongBaoModel.createIfEnabled(data);
  } catch (error) {
    console.error("Lỗi tạo thông báo:", error);
  }
}
exports.getTables = async (req, res) => {
  try {
    const data = await staffModel.getTables();
    res.json({ success: true, data });
  } catch (error) {
    handleError(res, error);
  }
};

exports.getDishes = async (req, res) => {
  try {
    const data = await staffModel.getDishes();
    res.json({ success: true, data });
  } catch (error) {
    handleError(res, error);
  }
};

exports.getAreas = async (req, res) => {
  try {
    const data = await staffModel.getAreas();
    res.json({ success: true, data });
  } catch (error) {
    handleError(res, error);
  }
};

exports.getOrders = async (req, res) => {
  try {
    // Lấy danh sách đơn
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

exports.getOrderById = async (req, res) => {
  try {
    const data = await donGoiMonModel.getById(req.params.id);

    if (!data) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy đơn hàng.",
      });
    }

    res.json({ success: true, data });
  } catch (error) {
    handleError(res, error);
  }
};

exports.createOrder = async (req, res) => {
  try {
    const data = await donGoiMonModel.create(req.body);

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

exports.addItem = async (req, res) => {
  try {
    const id = await chiTietModel.addItem(req.params.id, req.body);
    res.status(201).json({ success: true, data: { id } });
  } catch (error) {
    handleError(res, error);
  }
};

exports.updateItem = async (req, res) => {
  try {
    const data = await chiTietModel.updateItem(req.params.itemId, req.body);
    res.json({ success: true, data });
  } catch (error) {
    handleError(res, error);
  }
};

exports.deleteItem = async (req, res) => {
  try {
    await chiTietModel.deleteItem(req.params.itemId);
    res.json({ success: true, message: "Đã xóa món khỏi đơn." });
  } catch (error) {
    handleError(res, error);
  }
};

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


exports.updateKitchenStatus = async (req, res) => {
  try {
    const itemId = Number(req.params.itemId);
    const nhanVienId = Number(req.user?.nhan_vien_id);
    const trangThai = req.body?.trang_thai;

    if (!Number.isInteger(itemId) || itemId < 1) {
      return res.status(400).json({
        success: false,
        message: "ID chi tiết món ăn không hợp lệ.",
      });
    }

    if (!Number.isInteger(nhanVienId) || nhanVienId < 1) {
      return res.status(401).json({
        success: false,
        message: "Không xác định được nhân viên đang đăng nhập.",
      });
    }

    if (
      !["cho_che_bien", "dang_che_bien", "hoan_thanh",
        "da_phuc_vu", "da_huy"].includes(trangThai)
    ) {
      return res.status(400).json({
        success: false,
        message: "Trạng thái món không hợp lệ.",
      });
    }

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
    console.error("Lỗi cập nhật trạng thái món bếp:", {
      message: error.message,
      code: error.code,
      sqlMessage: error.sqlMessage,
      itemId: req.params.itemId,
      user: req.user,
    });

    const isDatabaseError =
      Boolean(error.code?.startsWith("ER_")) ||
      Boolean(error.sqlMessage);

    return res.status(isDatabaseError ? 500 : 400).json({
      success: false,
      message: error.message || "Không thể cập nhật trạng thái món.",
    });
  }
};

exports.transferTable = async (req, res) => {
  try {
    const data = await donGoiMonModel.transferTable(
      req.params.id,
      req.body.ban_id_moi
    );

    res.json({ success: true, data });
  } catch (error) {
    handleError(res, error);
  }
};

exports.mergeOrders = async (req, res) => {
  try {
    const data = await donGoiMonModel.mergeOrders(
      req.body.don_nguon_id,
      req.body.don_dich_id
    );

    res.json({ success: true, data });
  } catch (error) {
    handleError(res, error);
  }
};

exports.createInvoice = async (req, res) => {
  try {
    const {
      nguoi_lap_id,
      ty_le_thue = 10,
      khuyen_mai_id,
    } = req.body;

    const data = await hoaDonModel.createForOrder(
      req.params.id,
      nguoi_lap_id,
      ty_le_thue,
      null,
      khuyen_mai_id
    );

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
exports.getPendingInvoices = async (req, res) => {
  try {
    const data = await hoaDonModel.getPending();
    res.json({ success: true, data });
  } catch (error) {
    handleError(res, error);
  }
};
exports.getProfile = async (req, res) => {
  try {
    const id = req.user?.nhan_vien_id;

    if (!id) {
      return res.status(401).json({
        success: false,
        message: "Không xác định được tài khoản đăng nhập.",
      });
    }

    const data = await staffModel.getProfile(id);

    if (!data) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy hồ sơ nhân viên.",
      });
    }

    res.json({ success: true, data });
  } catch (error) {
    handleError(res, error);
  }
};

// Cập nhật thông tin cá nhân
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

    if (!id) {
      return res.status(401).json({
        success: false,
        message: "Phiên đăng nhập không hợp lệ.",
      });
    }

    if (typeof ho_ten !== "string" || !ho_ten.trim()) {
      return res.status(400).json({
        success: false,
        message: "Họ tên không được để trống.",
      });
    }

    if (
      email &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      return res.status(400).json({
        success: false,
        message: "Địa chỉ email không hợp lệ.",
      });
    }

    if (
      so_dien_thoai &&
      !/^[0-9+().\-\s]{8,20}$/.test(so_dien_thoai)
    ) {
      return res.status(400).json({
        success: false,
        message: "Số điện thoại không hợp lệ.",
      });
    }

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

    if (ngay_sinh) {
      const date = new Date(`${ngay_sinh}T00:00:00`);

      let ngaySinhFormatted = null;

      if (ngay_sinh) {
        const ngaySinhText = String(ngay_sinh).trim();
        let year, month, day;

        // Nhận định dạng DD/MM/YYYY, ví dụ 28/08/2004
        const vnMatch = ngaySinhText.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);

        // Nhận định dạng YYYY-MM-DD, ví dụ 2004-08-28
        const isoMatch = ngaySinhText.match(/^(\d{4})-(\d{2})-(\d{2})$/);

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

        // Kiểm tra ngày tháng có tồn tại thật hay không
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

        // Không cho phép ngày sinh ở tương lai
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const birthDate = new Date(year, month - 1, day);

        if (birthDate > today) {
          return res.status(400).json({
            success: false,
            message: "Ngày sinh không được ở tương lai.",
          });
        }

        // Chuẩn hóa để MySQL lưu đúng DATE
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

    const exists = await staffModel.getProfile(id);

    if (!exists) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy hồ sơ nhân viên.",
      });
    }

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

// Đổi mật khẩu
exports.changePassword = async (req, res) => {
  try {
    const id = req.user?.nhan_vien_id;
    const {
      mat_khau_hien_tai,
      mat_khau_moi,
      xac_nhan_mat_khau,
    } = req.body || {};

    if (!id) {
      return res.status(401).json({
        success: false,
        message: "Phiên đăng nhập không hợp lệ.",
      });
    }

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

    if (mat_khau_moi.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Mật khẩu mới phải có ít nhất 8 ký tự.",
      });
    }

    if (mat_khau_moi !== xac_nhan_mat_khau) {
      return res.status(400).json({
        success: false,
        message: "Mật khẩu xác nhận không khớp.",
      });
    }

    if (mat_khau_hien_tai === mat_khau_moi) {
      return res.status(400).json({
        success: false,
        message: "Mật khẩu mới phải khác mật khẩu hiện tại.",
      });
    }

    const account = await staffModel.getPasswordHash(id);

    if (!account) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy tài khoản.",
      });
    }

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

    const passwordHash = await bcrypt.hash(mat_khau_moi, 12);

    await staffModel.updatePassword(id, passwordHash);

    res.json({
      success: true,
      message: "Đổi mật khẩu thành công.",
    });
  } catch (error) {
    handleError(res, error);
  }
};
// Cập nhật ảnh đại diện của nhân viên đang đăng nhập
exports.updateAvatar = async (req, res) => {
  try {
    const id = req.user?.nhan_vien_id;

    if (!id) {
      return res.status(401).json({
        success: false,
        message: "Phiên đăng nhập không hợp lệ.",
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng chọn ảnh đại diện.",
      });
    }

    const avatarPath =
      `/uploads/nhan-vien/${req.file.filename}`;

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
// Lấy combo đang kinh doanh cho nhân viên gọi món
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
// Thêm combo vào đơn gọi món

exports.addCombo = async (req, res) => {
  try {
    const orderId = Number(req.params.id);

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

    // Trường hợp chuyển combo đã đặt trước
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
      // Trường hợp thêm combo thông thường
      const comboId = Number(combo_id);
      const quantity = Number(so_luong);

      if (!Number.isInteger(comboId) || comboId < 1) {
        return res.status(400).json({
          success: false,
          message: "Vui lòng chọn combo hợp lệ.",
        });
      }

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



exports.updateOrderNote = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { ghi_chu } = req.body || {};

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "ID đơn hàng không hợp lệ.",
      });
    }

    if (ghi_chu !== null && ghi_chu !== undefined &&
        typeof ghi_chu !== "string") {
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
exports.getBookingKitchenItems = async (req, res) => {
  try {
    const data = await chiTietModel.getBookingKitchenItems();
    return res.json({ success: true, data });
  } catch (error) {
    return handleError(res, error);
  }
};


exports.updateBookingKitchenStatus = async (req, res) => {
  try {
    // Hỗ trợ cả route :itemId và :id
    const id = Number(req.params.itemId ?? req.params.id);
    const nhanVienId = Number(req.user?.nhan_vien_id);

    const trangThai = req.body?.trang_thai;

    if (!Number.isInteger(id) || id < 1) {
      return res.status(400).json({
        success: false,
        message: "ID món đặt trước không hợp lệ.",
      });
    }

    if (!Number.isInteger(nhanVienId) || nhanVienId < 1) {
      return res.status(401).json({
        success: false,
        message: "Không xác định được nhân viên đăng nhập.",
      });
    }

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
// =====================================================
// XÓA NHIỀU ĐƠN GỌI MÓN
// Chỉ ADMIN được phép thực hiện.
// =====================================================

exports.deleteMany = async (req, res) => {
  try {
    const { ids } = req.body || {};

    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng chọn ít nhất một đơn hàng.",
      });
    }

    if (ids.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Chỉ được xóa tối đa 100 đơn hàng mỗi lần.",
      });
    }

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

    // Gọi đúng model đã import ở đầu file.
    const data = await donGoiMonModel.deleteMany(danhSachId);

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