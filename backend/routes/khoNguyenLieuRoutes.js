const router = require('express').Router();
const nl = require('../controllers/nguyenLieuController');
const ncc = require('../controllers/nhaCungCapController');
const pn = require('../controllers/phieuNhapController');
const px = require('../controllers/phieuXuatController');
const mon = require('../controllers/monNguyenLieuController');


router.get('/nguyen-lieu', nl.list);
router.post('/nguyen-lieu', nl.create);
router.put('/nguyen-lieu/:id', nl.update);
router.delete('/nguyen-lieu/:id', nl.remove);

router.get('/nha-cung-cap', ncc.list);
router.post('/nha-cung-cap', ncc.create);

router.get('/phieu-nhap', pn.list);
router.get('/phieu-nhap/:id', pn.get);
router.post('/phieu-nhap', pn.create);

router.get('/phieu-xuat', px.list);
router.get('/phieu-xuat/:id', px.get);
router.post('/phieu-xuat', px.create);

router.get('/mon-an', mon.list);
router.get('/mon-an/:id', mon.get);
router.put('/mon-an/:id/dinh-muc', mon.setDinhMuc);
router.post('/mon-an/:id/che-bien', mon.cheBien);

module.exports = router;
