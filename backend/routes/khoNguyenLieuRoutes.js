const router = require("express").Router();

// =====================================================
// 1. IMPORT CONTROLLER
// =====================================================

// Controller quản lý nguyên liệu.
const nl = require("../controllers/nguyenLieuController");

// Controller quản lý phiếu nhập kho.
const pn = require("../controllers/phieuNhapController");

// Controller quản lý phiếu xuất kho.
const px = require("../controllers/phieuXuatController");

// Controller quản lý nguyên liệu và định mức món ăn.
const mon = require("../controllers/monNguyenLieuController");

// =====================================================
// 2. API QUẢN LÝ NGUYÊN LIỆU
// =====================================================

// 2.1. Lấy danh sách nguyên liệu.
router.get("/nguyen-lieu", nl.list);

// 2.2. Thêm nguyên liệu mới.
router.post("/nguyen-lieu", nl.create);

// 2.3. Cập nhật thông tin nguyên liệu.
router.put("/nguyen-lieu/:id", nl.update);

// 2.4. Xóa nguyên liệu.
router.delete("/nguyen-lieu/:id", nl.remove);

// 2.5. Lấy lịch sử nhập kho theo nguyên liệu.
router.get("/nguyen-lieu/:id/lich-su-nhap", pn.lichSuNhap);

// =====================================================
// 3. API QUẢN LÝ PHIẾU NHẬP KHO
// =====================================================

// 3.1. Lấy danh sách phiếu nhập kho.
router.get("/phieu-nhap", pn.list);

// 3.2. Lấy thông tin chi tiết phiếu nhập kho theo ID.
router.get("/phieu-nhap/:id", pn.get);

// 3.3. Tạo phiếu nhập kho mới.
router.post("/phieu-nhap", pn.create);

// =====================================================
// 4. API QUẢN LÝ PHIẾU XUẤT KHO
// =====================================================

// 4.1. Lấy danh sách phiếu xuất kho.
router.get("/phieu-xuat", px.list);

// 4.2. Lấy thông tin chi tiết phiếu xuất kho theo ID.
router.get("/phieu-xuat/:id", px.get);

// 4.3. Tạo phiếu xuất kho mới.
router.post("/phieu-xuat", px.create);

// =====================================================
// 5. API QUẢN LÝ ĐỊNH MỨC VÀ CHẾ BIẾN MÓN ĂN
// =====================================================

// 5.1. Lấy danh sách món ăn.
router.get("/mon-an", mon.list);

// 5.2. Lấy thông tin món ăn theo ID.
router.get("/mon-an/:id", mon.get);

// 5.3. Thiết lập định mức nguyên liệu cho món ăn.
router.put("/mon-an/:id/dinh-muc", mon.setDinhMuc);

// 5.4. Thực hiện chế biến món ăn và xử lý nguyên liệu.
router.post("/mon-an/:id/che-bien", mon.cheBien);

// =====================================================
// 6. EXPORT ROUTER
// =====================================================

module.exports = router;