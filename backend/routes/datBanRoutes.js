const express = require("express");
const router = express.Router();

// =====================================================
// 1. IMPORT CONTROLLER VÀ MIDDLEWARE
// =====================================================

// Controller xử lý các chức năng đặt bàn.
const datBanController = require("../controllers/datBanController");

// Middleware xác thực khách hàng.
const khachHangAuth = require("../middleware/khachHangAuthMiddleware");

// Middleware xác thực và phân quyền nhân viên.
const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");

// =====================================================
// 2. KHAI BÁO QUYỀN TRUY CẬP
// =====================================================

// 2.1. Các vai trò nhân viên được phép quản lý đặt bàn.
const VAI_TRO_NHAN_VIEN = ["ADMIN", "PHUC_VU", "BEP"];

// 2.2. Middleware dành cho nhân viên được phân quyền.
const chiNhanVien = [
  authenticateToken,
  authorizeRoles(...VAI_TRO_NHAN_VIEN),
];

// 2.3. Middleware chỉ dành cho Admin.
const chiAdmin = [
  authenticateToken,
  authorizeRoles("ADMIN"),
];

// =====================================================
// 3. MIDDLEWARE XÁC THỰC KHÁCH HÀNG TÙY CHỌN
// =====================================================

// Cho phép khách hàng đặt bàn mà không cần đăng nhập.
// Nếu có thông tin Authorization thì thực hiện xác thực khách hàng.
const khachHangTuyChon = (req, res, next) => {
  if (!req.headers.authorization) return next();

  const resGia = {
    status() {
      return resGia;
    },
    json() {
      return next();
    },
    send() {
      return next();
    },
  };

  return khachHangAuth(req, resGia, next);
};

// =====================================================
// 4. API LẤY DỮ LIỆU VÀ QUY ĐỊNH ĐẶT BÀN
// =====================================================

// 4.1. Lấy dữ liệu phục vụ chức năng đặt bàn.
router.get("/du-lieu", datBanController.layDuLieu);

// 4.2. Lấy quy định đặt bàn.
router.get(
  "/quy-dinh",
  datBanController.layQuyDinhDatBan
);

// 4.3. Lấy danh sách bàn trống theo ngày giờ.
router.get("/ban-trong", datBanController.layBanTrong);

// =====================================================
// 5. API TRA CỨU VÀ LỊCH SỬ ĐẶT BÀN
// =====================================================

// 5.1. Kiểm tra trạng thái thanh toán tiền cọc.
router.get(
  "/trang-thai-coc/:ma_dat_ban",
  datBanController.layTrangThaiCoc
);

// 5.2. Lấy lịch sử đặt bàn của khách hàng đã đăng nhập.
router.get(
  "/lich-su",
  khachHangAuth,
  datBanController.layDatBanTheoKhachHang
);

// 5.3. Tra cứu thông tin đặt bàn bằng số điện thoại.
router.post(
  "/tra-cuu",
  datBanController.traCuuDatBan
);

// =====================================================
// 6. API KHÁCH HÀNG ĐẶT VÀ HỦY BÀN
// =====================================================

// 6.1. Tạo đặt bàn mới, cho phép khách hàng chưa đăng nhập.
router.post("/", khachHangTuyChon, datBanController.taoDatBan);

// 6.2. Khách hàng hủy đặt bàn.
router.patch(
  "/:id/khach-hang-huy",
  khachHangAuth,
  datBanController.khachHangHuyDatBan
);

// =====================================================
// 7. API NHÂN VIÊN QUẢN LÝ ĐẶT BÀN
// =====================================================

// 7.1. Lấy danh sách tất cả đặt bàn.
router.get("/", chiNhanVien, datBanController.layTatCaDatBan);

// 7.2. Lấy thông tin chi tiết đặt bàn theo ID.
router.get("/:id", chiNhanVien, datBanController.layChiTietDatBan);

// 7.3. Xác nhận khách hàng đã thanh toán tiền cọc.
router.patch(
  "/:id/xac-nhan-coc",
  chiNhanVien,
  datBanController.xacNhanDaCoc
);

// 7.4. Cập nhật trạng thái đặt bàn bằng phương thức PATCH.
router.patch("/:id/trang-thai", chiNhanVien, datBanController.capNhatTrangThai);

// 7.5. Cập nhật trạng thái đặt bàn bằng phương thức PUT.
router.put("/:id/trang-thai", chiNhanVien, datBanController.capNhatTrangThai);

// =====================================================
// 8. API ADMIN XÓA ĐẶT BÀN
// =====================================================

// 8.1. Xóa nhiều đặt bàn cùng lúc.
router.delete(
  "/xoa-nhieu",
  chiAdmin,
  datBanController.xoaNhieuDatBan
);

// =====================================================
// 9. EXPORT ROUTER
// =====================================================

module.exports = router;