const express = require("express");
const router = express.Router();

// =====================================================
// 1. IMPORT CONTROLLER VÀ MIDDLEWARE
// =====================================================

// Controller xử lý nghiệp vụ dành cho nhân viên.
const controller = require("../controllers/staffController");

// Middleware xác thực đăng nhập và phân quyền.
const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");

// Middleware tải ảnh đại diện nhân viên.
const uploadAvatar = require("../middleware/uploadAvatar");

// =====================================================
// 2. CẤU HÌNH MIDDLEWARE PHÂN QUYỀN
// =====================================================

// 2.1. Tất cả nhân viên được truy cập nghiệp vụ phục vụ.
const nhanVien = [
  authenticateToken,
  authorizeRoles("ADMIN", "PHUC_VU", "BEP"),
];

// 2.2. Chỉ Admin và nhân viên bếp được truy cập chức năng bếp.
const chiBep = [
  authenticateToken,
  authorizeRoles("ADMIN", "BEP"),
];

// 2.3. Admin, bếp và phục vụ được cập nhật trạng thái món.
const capNhatTrangThaiMon = [
  authenticateToken,
  authorizeRoles("ADMIN", "BEP", "PHUC_VU"),
];

// =====================================================
// 3. API DỮ LIỆU DÙNG CHUNG CHO NHÂN VIÊN
// =====================================================

// 3.1. Lấy danh sách bàn ăn.
router.get(
  "/ban-an",
  ...nhanVien,
  controller.getTables
);

// 3.2. Lấy danh sách món ăn.
router.get(
  "/mon-an",
  ...nhanVien,
  controller.getDishes
);

// 3.3. Lấy danh sách khu vực nhà hàng.
router.get(
  "/khu-vuc",
  ...nhanVien,
  controller.getAreas
);

// =====================================================
// 4. API QUẢN LÝ ĐƠN GỌI MÓN
// =====================================================

// 4.1. Xóa nhiều đơn gọi món (chỉ Admin).
router.delete(
  "/don-hang/xoa-nhieu",
  authenticateToken,
  authorizeRoles("ADMIN"),
  controller.deleteMany
);

// 4.2. Lấy danh sách đơn gọi món.
router.get(
  "/don-hang",
  ...nhanVien,
  controller.getOrders
);

// 4.3. Lấy thông tin chi tiết đơn gọi món theo ID.
router.get(
  "/don-hang/:id",
  ...nhanVien,
  controller.getOrderById
);

// 4.4. Tạo đơn gọi món mới.
router.post(
  "/don-hang",
  ...nhanVien,
  controller.createOrder
);

// 4.5. Cập nhật ghi chú đơn gọi món.
router.put(
  "/don-goi-mon/:id/ghi-chu",
  ...nhanVien,
  controller.updateOrderNote
);

// =====================================================
// 5. API QUẢN LÝ CHI TIẾT MÓN ĂN
// =====================================================

// 5.1. Thêm món ăn vào đơn gọi món.
router.post(
  "/don-hang/:id/mon",
  ...nhanVien,
  controller.addItem
);

// 5.2. Chỉnh sửa thông tin món ăn trong đơn.
router.put(
  "/chi-tiet/:itemId",
  ...nhanVien,
  controller.updateItem
);

// 5.3. Xóa món ăn khỏi đơn gọi món.
router.delete(
  "/chi-tiet/:itemId",
  ...nhanVien,
  controller.deleteItem
);

// =====================================================
// 6. API GỬI BẾP VÀ CẬP NHẬT TRẠNG THÁI MÓN
// =====================================================

// 6.1. Gửi các món trong đơn xuống bộ phận bếp.
router.post(
  "/don-hang/:id/gui-bep",
  ...nhanVien,
  controller.sendToKitchen
);

// 6.2. Cập nhật trạng thái chế biến món gọi tại bàn.
router.put(
  "/chi-tiet/:itemId/trang-thai",
  ...capNhatTrangThaiMon,
  controller.updateKitchenStatus
);

// =====================================================
// 7. API CHUYỂN BÀN VÀ GỘP ĐƠN
// =====================================================

// 7.1. Chuyển đơn gọi món sang bàn khác.
router.put(
  "/don-hang/:id/chuyen-ban",
  ...nhanVien,
  controller.transferTable
);

// 7.2. Gộp các đơn gọi món.
router.post(
  "/don-hang/gop-ban",
  ...nhanVien,
  controller.mergeOrders
);

// =====================================================
// 8. API HÓA ĐƠN VÀ THANH TOÁN
// =====================================================

// 8.1. Tạo hóa đơn từ đơn gọi món.
router.post(
  "/don-hang/:id/hoa-don",
  ...nhanVien,
  controller.createInvoice
);

// 8.2. Lấy danh sách hóa đơn đang chờ thanh toán.
router.get(
  "/hoa-don/cho-thanh-toan",
  ...nhanVien,
  controller.getPendingInvoices
);

// =====================================================
// 9. API QUẢN LÝ COMBO
// =====================================================

// 9.1. Lấy danh sách combo đang kinh doanh.
router.get(
  "/combo",
  ...nhanVien,
  controller.getCombos
);

// 9.2. Thêm combo vào đơn gọi món.
router.post(
  "/don-hang/:id/combo",
  ...nhanVien,
  controller.addCombo
);

// =====================================================
// 10. API NGHIỆP VỤ BẾP - ĐƠN GỌI MÓN TẠI BÀN
// =====================================================

// 10.1. Lấy danh sách món cần chế biến tại bếp.
router.get(
  "/bep/mon",
  ...chiBep,
  controller.getKitchenItems
);

// =====================================================
// 11. API NGHIỆP VỤ BẾP - MÓN KHÁCH ĐẶT TRƯỚC
// =====================================================

// 11.1. Lấy danh sách đơn đặt bàn có món đặt trước.
router.get(
  "/bep/dat-ban-mon",
  ...chiBep,
  controller.getBookingKitchenItems
);

// 11.2. Cập nhật trạng thái chế biến món đặt trước.
router.put(
  "/dat-ban-chi-tiet/:itemId/trang-thai",
  ...capNhatTrangThaiMon,
  controller.updateBookingKitchenStatus
);

// =====================================================
// 12. API HỒ SƠ NHÂN VIÊN
// =====================================================

// 12.1. Lấy thông tin hồ sơ nhân viên đang đăng nhập.
router.get(
  "/profile",
  authenticateToken,
  controller.getProfile
);

// 12.2. Cập nhật thông tin cá nhân.
router.put(
  "/profile",
  authenticateToken,
  controller.updateProfile
);

// 12.3. Đổi mật khẩu tài khoản nhân viên.
router.put(
  "/change-password",
  authenticateToken,
  controller.changePassword
);

// 12.4. Cập nhật ảnh đại diện nhân viên.
router.put(
  "/profile/avatar",
  authenticateToken,
  uploadAvatar.single("anh_dai_dien"),
  controller.updateAvatar
);

// =====================================================
// 13. EXPORT ROUTER
// =====================================================

module.exports = router;