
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

router.get("/ban-an", controller.getTables);

router.get("/mon-an", controller.getDishes);

router.get("/khu-vuc", controller.getAreas);

// =====================================================
// QUẢN LÝ ĐƠN GỌI MÓN
// =====================================================

router.get("/don-hang", controller.getOrders);

router.get("/don-hang/:id", controller.getOrderById);

router.post("/don-hang", controller.createOrder);

// Cập nhật ghi chú đơn hàng
router.put(
  "/don-goi-mon/:id/ghi-chu",
  controller.updateOrderNote
);

// =====================================================
// CHI TIẾT MÓN
// =====================================================

// Thêm món vào đơn
router.post(
  "/don-hang/:id/mon",
  controller.addItem
);

// Chỉnh sửa món
router.put(
  "/chi-tiet/:itemId",
  controller.updateItem
);

// Xóa món
router.delete(
  "/chi-tiet/:itemId",
  controller.deleteItem
);

// =====================================================
// GỬI BẾP VÀ CẬP NHẬT TRẠNG THÁI MÓN
// =====================================================

// Gửi món xuống bếp
router.post(
  "/don-hang/:id/gui-bep",
  controller.sendToKitchen
);

// Cập nhật trạng thái món gọi tại bàn
// ADMIN, BEP và PHUC_VU được truy cập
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
  controller.transferTable
);

// Gộp đơn
router.post(
  "/don-hang/gop-ban",
  controller.mergeOrders
);

// =====================================================
// HÓA ĐƠN VÀ THANH TOÁN
// =====================================================

// Tạo hóa đơn
router.post(
  "/don-hang/:id/hoa-don",
  controller.createInvoice
);

// Danh sách hóa đơn chờ thanh toán
router.get(
  "/hoa-don/cho-thanh-toan",
  controller.getPendingInvoices
);

// =====================================================
// COMBO
// =====================================================

// Danh sách combo đang kinh doanh
router.get(
  "/combo",
  controller.getCombos
);

// Thêm combo vào đơn gọi món
router.post(
  "/don-hang/:id/combo",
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
// router.put(
//   "/dat-ban-chi-tiet/:itemId/trang-thai",
//   ...chiBep,
//   controller.updateBookingKitchenStatus
// );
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
