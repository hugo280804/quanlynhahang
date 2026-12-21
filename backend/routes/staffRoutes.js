
const express = require("express");
const router = express.Router();

const controller = require("../controllers/staffController");

const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");

const uploadAvatar = require("../middleware/uploadAvatar");

// =====================================================
// MIDDLEWARE PHÂN QUYỀN
// =====================================================

// Tất cả nhân viên được truy cập nghiệp vụ phục vụ
const nhanVien = [
  authenticateToken,
  authorizeRoles("ADMIN", "PHUC_VU", "BEP"),
];

// Chỉ Admin và nhân viên bếp được truy cập chức năng bếp
const chiBep = [
  authenticateToken,
  authorizeRoles("ADMIN", "BEP"),
];

// Admin, bếp và phục vụ được cập nhật trạng thái món
const capNhatTrangThaiMon = [
  authenticateToken,
  authorizeRoles("ADMIN", "BEP", "PHUC_VU"),
];

// =====================================================
// DỮ LIỆU DÙNG CHUNG CHO NHÂN VIÊN
// =====================================================

router.get(
  "/ban-an",
  ...nhanVien,
  controller.getTables
);

router.get(
  "/mon-an",
  ...nhanVien,
  controller.getDishes
);

router.get(
  "/khu-vuc",
  ...nhanVien,
  controller.getAreas
);

// =====================================================
// QUẢN LÝ ĐƠN GỌI MÓN
// =====================================================
// Xóa nhiều đơn gọi món - chỉ Admin
router.delete(
  "/don-hang/xoa-nhieu",
  authenticateToken,
  authorizeRoles("ADMIN"),
  controller.deleteMany
);
router.get(
  "/don-hang",
  ...nhanVien,
  controller.getOrders
);

router.get(
  "/don-hang/:id",
  ...nhanVien,
  controller.getOrderById
);

router.post(
  "/don-hang",
  ...nhanVien,
  controller.createOrder
);

// Cập nhật ghi chú đơn hàng
router.put(
  "/don-goi-mon/:id/ghi-chu",
  ...nhanVien,
  controller.updateOrderNote
);

// =====================================================
// CHI TIẾT MÓN
// =====================================================

// Thêm món vào đơn
router.post(
  "/don-hang/:id/mon",
  ...nhanVien,
  controller.addItem
);

// Chỉnh sửa món
router.put(
  "/chi-tiet/:itemId",
  ...nhanVien,
  controller.updateItem
);

// Xóa món
router.delete(
  "/chi-tiet/:itemId",
  ...nhanVien,
  controller.deleteItem
);

// =====================================================
// GỬI BẾP VÀ CẬP NHẬT TRẠNG THÁI MÓN
// =====================================================

// Gửi món xuống bếp
router.post(
  "/don-hang/:id/gui-bep",
  ...nhanVien,
  controller.sendToKitchen
);

// Cập nhật trạng thái món gọi tại bàn
router.put(
  "/chi-tiet/:itemId/trang-thai",
  ...capNhatTrangThaiMon,
  controller.updateKitchenStatus
);

// =====================================================
// CHUYỂN BÀN VÀ GỘP ĐƠN
// =====================================================

// Chuyển bàn
router.put(
  "/don-hang/:id/chuyen-ban",
  ...nhanVien,
  controller.transferTable
);

// Gộp đơn
router.post(
  "/don-hang/gop-ban",
  ...nhanVien,
  controller.mergeOrders
);

// =====================================================
// HÓA ĐƠN VÀ THANH TOÁN
// =====================================================

// Tạo hóa đơn
router.post(
  "/don-hang/:id/hoa-don",
  ...nhanVien,
  controller.createInvoice
);

// Danh sách hóa đơn chờ thanh toán
router.get(
  "/hoa-don/cho-thanh-toan",
  ...nhanVien,
  controller.getPendingInvoices
);

// =====================================================
// COMBO
// =====================================================

// Danh sách combo đang kinh doanh
router.get(
  "/combo",
  ...nhanVien,
  controller.getCombos
);

// Thêm combo vào đơn gọi món
router.post(
  "/don-hang/:id/combo",
  ...nhanVien,
  controller.addCombo
);

// =====================================================
// NGHIỆP VỤ BẾP - ĐƠN GỌI MÓN TẠI BÀN
// =====================================================

// Lấy danh sách món cần chế biến
router.get(
  "/bep/mon",
  ...chiBep,
  controller.getKitchenItems
);

// =====================================================
// NGHIỆP VỤ BẾP - MÓN KHÁCH ĐẶT TRƯỚC
// =====================================================

// Lấy danh sách đơn đặt bàn có món đặt trước
router.get(
  "/bep/dat-ban-mon",
  ...chiBep,
  controller.getBookingKitchenItems
);

// Cập nhật trạng thái chế biến món đặt trước
router.put(
  "/dat-ban-chi-tiet/:itemId/trang-thai",
  ...capNhatTrangThaiMon,
  controller.updateBookingKitchenStatus
);

// =====================================================
// HỒ SƠ NHÂN VIÊN
// =====================================================

// Lấy hồ sơ
router.get(
  "/profile",
  authenticateToken,
  controller.getProfile
);

// Cập nhật thông tin cá nhân
router.put(
  "/profile",
  authenticateToken,
  controller.updateProfile
);

// Đổi mật khẩu
router.put(
  "/change-password",
  authenticateToken,
  controller.changePassword
);

// Cập nhật ảnh đại diện
router.put(
  "/profile/avatar",
  authenticateToken,
  uploadAvatar.single("anh_dai_dien"),
  controller.updateAvatar
);

// =====================================================
// EXPORT
// =====================================================

module.exports = router;
