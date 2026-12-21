const express = require("express");
const router = express.Router();

const datBanController = require("../controllers/datBanController");
const khachHangAuth = require("../middleware/khachHangAuthMiddleware");

// Đổi đường dẫn cho khớp tên file chứa authenticateToken/authorizeRoles.
const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");

// Quản lý đặt bàn: admin và nhân viên phục vụ. Bếp không cần xem.
const VAI_TRO_NHAN_VIEN = ["ADMIN", "PHUC_VU","BEP"];

const chiNhanVien = [
  authenticateToken,
  authorizeRoles(...VAI_TRO_NHAN_VIEN),
];
// Chỉ ADMIN được xóa đặt bàn
const chiAdmin = [
  authenticateToken,
  authorizeRoles("ADMIN"),
];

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

// Các route cố định
router.get("/du-lieu", datBanController.layDuLieu);
// Kiểm tra trạng thái thanh toán tiền cọc
router.get(
  "/trang-thai-coc/:ma_dat_ban",
  datBanController.layTrangThaiCoc
);

// Danh sách bàn còn trống / đã có lịch theo ngày giờ
router.get("/ban-trong", datBanController.layBanTrong);

router.get(
  "/lich-su",
  khachHangAuth,
  datBanController.layDatBanTheoKhachHang
);

// Tra cứu bằng số điện thoại - không cần đăng nhập
router.post(
  "/tra-cuu",
  datBanController.traCuuDatBan
);
router.patch("/:id/xac-nhan-coc", chiNhanVien, datBanController.xacNhanDaCoc);
// Tạo đặt bàn
router.post("/", khachHangTuyChon, datBanController.taoDatBan);

// Xóa nhiều đặt bàn - chỉ ADMIN
router.delete(
  "/xoa-nhieu",
  chiAdmin,
  datBanController.xoaNhieuDatBan
);
// Nhân viên (đặt cuối, sau các route cố định)
router.get("/", chiNhanVien, datBanController.layTatCaDatBan);
router.get("/:id", chiNhanVien, datBanController.layChiTietDatBan);

router.patch("/:id/trang-thai", chiNhanVien, datBanController.capNhatTrangThai);
router.put("/:id/trang-thai", chiNhanVien, datBanController.capNhatTrangThai);
router.get(
  "/quy-dinh",
  datBanController.layQuyDinhDatBan
);

router.patch(
  "/:id/khach-hang-huy",
  khachHangAuth,
  datBanController.khachHangHuyDatBan
);

module.exports = router;