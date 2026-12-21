const datBanModel = require("../models/datBanModel");
const thongBaoModel = require("../models/thongBaoModel");

// =============================================
// LẤY ID KHÁCH HÀNG TỪ TOKEN
// =============================================

const layKhachHangId = (req) => {
  const id = Number(
    req.user?.khach_hang_id ??
      req.user?.khachHangId ??
      req.user?.id ??
      req.khachHang?.khach_hang_id ??
      req.khachHang?.id ??
      req.khach_hang?.khach_hang_id ??
      req.khach_hang?.id
  );

  return Number.isInteger(id) && id >= 1
    ? id
    : null;
};

// =============================================
// 1. TẠO ĐẶT BÀN
// =============================================

const taoDatBan = async (req, res) => {
  try {
    const {
      hoTen,
      soDienThoai,
      email,
      ngay,
      gio,
      soKhach,
      khuVuc,
      ghiChu,
      banId,
      items,
    } = req.body || {};

    // Kiểm tra thông tin bắt buộc.
    if (
      !hoTen?.trim() ||
      !soDienThoai?.trim() ||
      !ngay ||
      !gio ||
      soKhach === undefined ||
      soKhach === null ||
      soKhach === ""
    ) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng nhập đầy đủ thông tin đặt bàn.",
      });
    }

    // Kiểm tra số điện thoại.
    if (
      !/^[0-9+\s().-]{9,20}$/.test(
        soDienThoai.trim()
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Số điện thoại không hợp lệ.",
      });
    }

    // Kiểm tra định dạng ngày giờ.
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(ngay) ||
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(gio)
    ) {
      return res.status(400).json({
        success: false,
        message: "Ngày hoặc giờ đặt bàn không hợp lệ.",
      });
    }

    // Kiểm tra ngày thực tế.
    const [nam, thang, ngayTrongThang] = ngay
      .split("-")
      .map(Number);

    const ngayHopLe = new Date(
      Date.UTC(
        nam,
        thang - 1,
        ngayTrongThang
      )
    );

    if (
      ngayHopLe.getUTCFullYear() !== nam ||
      ngayHopLe.getUTCMonth() !== thang - 1 ||
      ngayHopLe.getUTCDate() !== ngayTrongThang
    ) {
      return res.status(400).json({
        success: false,
        message: "Ngày đặt bàn không tồn tại.",
      });
    }

    // Lấy quy định đặt bàn từ Admin.
    const quyDinh =
      await datBanModel.layQuyDinhDatBan();

    // Kiểm tra số khách theo cấu hình.
    if (
      !Number.isInteger(Number(soKhach)) ||
      Number(soKhach) < 1 ||
      Number(soKhach) > quyDinh.so_khach_toi_da
    ) {
      return res.status(400).json({
        success: false,
        message: `Số khách phải từ 1 đến ${quyDinh.so_khach_toi_da}.`,
      });
    }

    // Kiểm tra email.
    const emailValue = String(email || "").trim();

    if (
      emailValue &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailValue)
    ) {
      return res.status(400).json({
        success: false,
        message: "Email không hợp lệ.",
      });
    }

    // Kiểm tra ghi chú.
    if (
      ghiChu &&
      String(ghiChu).length > 255
    ) {
      return res.status(400).json({
        success: false,
        message: "Ghi chú không được vượt quá 255 ký tự.",
      });
    }

    // Kiểm tra danh sách món/combo.
    const danhSachMon =
      items === undefined ? [] : items;

    if (!Array.isArray(danhSachMon)) {
      return res.status(400).json({
        success: false,
        message: "Danh sách món/combo không hợp lệ.",
      });
    }

    if (danhSachMon.length > 50) {
      return res.status(400).json({
        success: false,
        message: "Mỗi lượt đặt bàn tối đa 50 dòng món/combo.",
      });
    }

    // Không nhận ID khách hàng từ body.
    // Chỉ lấy ID khách hàng từ token đã xác thực.
    // Tiền cọc luôn do model tính từ giá trong database.
    const data = {
      hoTen: hoTen.trim(),
      soDienThoai: soDienThoai.trim(),
      email: emailValue,
      ngay,
      gio,
      soKhach: Number(soKhach),
      khuVuc,
      ghiChu,
      banId,
      khach_hang_id: layKhachHangId(req),
    };

    // Tạo đặt bàn trong database.
    const ketQua = await datBanModel.taoDatBan(
      data,
      danhSachMon
    );

    // Lấy ID đặt bàn từ kết quả model.
    const datBanId =
      ketQua?.id ??
      ketQua?.dat_ban_id ??
      ketQua?.datBanId ??
      ketQua?.insertId ??
      ketQua?.data?.id ??
      null;

    // Tạo thông báo đặt bàn mới.
    // Lỗi thông báo không ảnh hưởng đến việc đặt bàn.
    try {
      const canCoc = Number(ketQua?.tien_coc) > 0;

      await thongBaoModel.createIfEnabled({
        tieu_de: "Đặt bàn mới",
        noi_dung:
          `Khách hàng ${data.hoTen} vừa đặt bàn ngày ${data.ngay} ` +
          `lúc ${data.gio}, số lượng ${data.soKhach} khách.` +
          (canCoc
            ? ` Cần cọc ${Number(
                ketQua.tien_coc
              ).toLocaleString("vi-VN")} ₫ (mã ${
                ketQua.ma_dat_ban
              }).`
            : ""),
        loai: "dat_ban_moi",
        tham_chieu_id: datBanId,
      });
    } catch (notificationError) {
      console.error(
        "Lỗi tạo thông báo đặt bàn mới:",
        notificationError
      );
    }

    return res.status(201).json({
      success: true,
      message:
        "Đặt bàn thành công. Vui lòng chờ nhà hàng xác nhận.",
      data: ketQua,
    });
  } catch (error) {
    console.error("Lỗi tạo đặt bàn:", error);

    return res.status(error.statusCode || 400).json({
      success: false,
      message:
        error.message || "Không thể tạo đặt bàn.",
    });
  }
};

// =============================================
// 2. LẤY DỮ LIỆU KHU VỰC, MÓN ĂN, COMBO
// =============================================

const layDuLieu = async (req, res) => {
  try {
    const data = await datBanModel.layDuLieu();

    return res.json({
      success: true,
      data,
    });
  } catch (error) {
    console.error(
      "Lỗi lấy dữ liệu đặt bàn:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Không thể tải khu vực, món ăn và combo.",
    });
  }
};

// =============================================
// 3. LẤY QUY ĐỊNH ĐẶT BÀN
// =============================================

const layQuyDinhDatBan = async (req, res) => {
  try {
    const data =
      await datBanModel.layQuyDinhDatBan();

    return res.json({
      success: true,
      data,
    });
  } catch (error) {
    console.error(
      "Lỗi lấy quy định đặt bàn:",
      error
    );

    return res.status(error.statusCode || 500).json({
      success: false,
      message:
        error.message || "Không thể lấy quy định đặt bàn.",
    });
  }
};

// =============================================
// 4. DANH SÁCH BÀN THEO NGÀY GIỜ
// =============================================

const layBanTrong = async (req, res) => {
  try {
    const {
      khu_vuc_id,
      so_khach,
      ngay,
      gio,
    } = req.query;

    const data =
      await datBanModel.layBanTheoThoiGian({
        khuVucId: khu_vuc_id || null,
        soKhach: so_khach,
        ngay,
        gio,
      });

    return res.json({
      success: true,
      data,
    });
  } catch (error) {
    if (!error.statusCode) {
      console.error(
        "Lỗi lấy danh sách bàn:",
        error
      );
    }

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode
        ? error.message
        : "Không thể tải danh sách bàn.",
    });
  }
};

// =============================================
// 5. LẤY CHI TIẾT ĐẶT BÀN
// =============================================

const layChiTietDatBan = async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (
      !Number.isInteger(id) ||
      id < 1
    ) {
      return res.status(400).json({
        success: false,
        message: "ID đặt bàn không hợp lệ.",
      });
    }

    const data =
      await datBanModel.layChiTietDatBan(id);

    if (!data) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy đặt bàn.",
      });
    }

    return res.json({
      success: true,
      data,
    });
  } catch (error) {
    console.error(
      "Lỗi lấy chi tiết đặt bàn:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Không thể lấy chi tiết đặt bàn.",
    });
  }
};

// =============================================
// 6. LẤY LỊCH SỬ ĐẶT BÀN KHÁCH HÀNG
// =============================================

const layDatBanTheoKhachHang = async (req, res) => {
  try {
    const khachHangId = layKhachHangId(req);

    if (!khachHangId) {
      return res.status(401).json({
        success: false,
        message:
          "Không xác định được khách hàng đăng nhập. Vui lòng đăng nhập lại.",
      });
    }

    const data =
      await datBanModel.layDatBanTheoKhachHang(
        khachHangId
      );

    const lichSu = await Promise.all(
      data.map(async (datBan) => {
        const chiTiet =
          await datBanModel.layChiTietDatBan(
            datBan.id
          );

        return {
          ...datBan,
          chi_tiet: chiTiet?.chi_tiet || [],
        };
      })
    );

    return res.status(200).json({
      success: true,
      data: lichSu,
    });
  } catch (error) {
    console.error(
      "Lỗi lấy lịch sử đặt bàn:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Không thể lấy lịch sử đặt bàn.",
    });
  }
};

// =============================================
// 7. LẤY TẤT CẢ ĐẶT BÀN CHO ADMIN/NHÂN VIÊN
// =============================================

const layTatCaDatBan = async (req, res) => {
  try {
    const {
      trang_thai,
      ngay,
    } = req.query;

    const data =
      await datBanModel.layTatCaDatBan({
        trangThai: trang_thai || undefined,
        ngay: ngay || undefined,
      });

    return res.json({
      success: true,
      data,
    });
  } catch (error) {
    console.error(
      "Lỗi lấy danh sách đặt bàn:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Không thể tải danh sách đặt bàn.",
    });
  }
};

// =============================================
// 8. TRA CỨU ĐẶT BÀN BẰNG SỐ ĐIỆN THOẠI
// =============================================

const traCuuDatBan = async (req, res) => {
  try {
    const soDienThoai = String(
      req.body?.so_dien_thoai || ""
    ).replace(/\D/g, "");

    if (!/^\d{9,11}$/.test(soDienThoai)) {
      return res.status(400).json({
        success: false,
        message:
          "Vui lòng nhập số điện thoại hợp lệ.",
      });
    }

    const data =
      await datBanModel.traCuuDatBanTheoSoDienThoai(
        soDienThoai
      );

    return res.status(200).json({
      success: true,
      message: data.length
        ? "Tìm thấy đơn đặt bàn."
        : "Không tìm thấy đơn đặt bàn.",
      data,
    });
  } catch (error) {
    console.error(
      "Lỗi tra cứu đặt bàn:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Không thể tra cứu đặt bàn.",
    });
  }
};

// =============================================
// 9. KHÁCH HÀNG TỰ HỦY ĐẶT BÀN
// =============================================

const khachHangHuyDatBan = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const khachHangId = layKhachHangId(req);

    if (
      !Number.isInteger(id) ||
      id < 1
    ) {
      return res.status(400).json({
        success: false,
        message: "ID đặt bàn không hợp lệ.",
      });
    }

    if (!khachHangId) {
      return res.status(401).json({
        success: false,
        message:
          "Không xác định được khách hàng đăng nhập. Vui lòng đăng nhập lại.",
      });
    }

    const data =
      await datBanModel.khachHangHuyDatBan(
        id,
        khachHangId
      );

    return res.json({
      success: true,
      message: "Hủy đặt bàn thành công.",
      data,
    });
  } catch (error) {
    console.error(
      "Lỗi khách hàng hủy đặt bàn:",
      error
    );

    return res.status(error.statusCode || 500).json({
      success: false,
      message:
        error.message || "Không thể hủy đặt bàn.",
    });
  }
};

// =============================================
// 10. ADMIN/NHÂN VIÊN CẬP NHẬT TRẠNG THÁI
// =============================================

const capNhatTrangThai = async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (
      !Number.isInteger(id) ||
      id < 1
    ) {
      return res.status(400).json({
        success: false,
        message: "ID đặt bàn không hợp lệ.",
      });
    }

    const trangThai =
      req.body?.trang_thai ??
      req.body?.trangThai;

    const lyDoHuy = String(
      req.body?.ly_do_huy ??
      req.body?.lyDoHuy ??
      ""
    )
      .trim()
      .slice(0, 255) || null;

    const data =
      await datBanModel.capNhatTrangThai(
        id,
        trangThai,
        {
          nguoiXuLyId: req.user?.id ?? null,
          lyDoHuy,
        }
      );

    return res.json({
      success: true,
      message: "Cập nhật trạng thái thành công.",
      data,
    });
  } catch (error) {
    if (!error.statusCode) {
      console.error(
        "Lỗi cập nhật trạng thái đặt bàn:",
        error
      );
    }

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode
        ? error.message
        : "Không thể cập nhật trạng thái đặt bàn.",
    });
  }
};

// =============================================
// 11. ADMIN/NHÂN VIÊN XÁC NHẬN ĐÃ NHẬN CỌC
// =============================================

const xacNhanDaCoc = async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (
      !Number.isInteger(id) ||
      id < 1
    ) {
      return res.status(400).json({
        success: false,
        message: "ID đặt bàn không hợp lệ.",
      });
    }

    const data = await datBanModel.xacNhanDaCoc(
      id,
      req.user?.id ?? null
    );

    return res.json({
      success: true,
      message: "Đã xác nhận nhận cọc.",
      data,
    });
  } catch (error) {
    if (!error.statusCode) {
      console.error(
        "Lỗi xác nhận đặt cọc:",
        error
      );
    }

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode
        ? error.message
        : "Không thể xác nhận đặt cọc.",
    });
  }
};

// =============================================
// 12. KHÁCH HỎI TRẠNG THÁI CỌC THEO MÃ ĐẶT BÀN
// =============================================
const layTrangThaiCoc = async (req, res) => {
  try {
    const ma = String(
      req.params.ma_dat_ban || ""
    ).trim().toUpperCase();

    if (!/^DB\d{13}$/.test(ma)) {
      return res.status(400).json({
        success: false,
        message: "Mã đặt bàn không hợp lệ.",
      });
    }

    const data = await datBanModel.layTrangThaiCoc(ma);

    if (!data) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy đặt bàn.",
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        trang_thai: data.trang_thai,
        trang_thai_coc: data.trang_thai_coc,
        han_thanh_toan: data.han_thanh_toan,
      },
    });
  } catch (error) {
    console.error(
      "Lỗi lấy trạng thái cọc:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Không thể lấy trạng thái đặt cọc.",
    });
  }
};
// =============================================
// 13. ADMIN XÓA NHIỀU ĐẶT BÀN
// =============================================

const xoaNhieuDatBan = async (req, res) => {
  try {
    const { ids } = req.body || {};

    // Kiểm tra danh sách ID
    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng chọn ít nhất một đặt bàn.",
      });
    }

    if (ids.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Chỉ được xóa tối đa 100 đặt bàn mỗi lần.",
      });
    }

    // Kiểm tra ID
    const danhSachId = ids.map(Number);

    if (
      danhSachId.some(
        (id) => !Number.isSafeInteger(id) || id <= 0
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Danh sách ID đặt bàn không hợp lệ.",
      });
    }

    // Gọi Model xử lý xóa
    const data = await datBanModel.xoaNhieuDatBan(
      danhSachId
    );

    return res.status(200).json({
      success: true,
      message: `Đã xóa ${data.daXoa}/${data.tongSo} đặt bàn.`,
      data,
    });
  } catch (error) {
    console.error("Lỗi xóa nhiều đặt bàn:", error);

    return res.status(error.statusCode || 500).json({
      success: false,
      message:
        error.message || "Không thể xóa đặt bàn.",
    });
  }
};
// =============================================
// EXPORT
// =============================================


module.exports = {
  taoDatBan,
  layDuLieu,
  layQuyDinhDatBan,
  layBanTrong,
  layChiTietDatBan,
  layDatBanTheoKhachHang,
  layTatCaDatBan,
  traCuuDatBan,
  khachHangHuyDatBan,
  capNhatTrangThai,
  xacNhanDaCoc,
  layTrangThaiCoc,
  xoaNhieuDatBan,
};