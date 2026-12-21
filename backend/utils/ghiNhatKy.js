
const model = require("../models/caiDatModel");

const getNhanVienId = (req) => {
  return (
    req.user?.nhan_vien_id ??
    req.user?.id ??
    req.nhan_vien?.id ??
    req.nhanVien?.id ??
    null
  );
};

async function ghiNhatKy(
  req,
  hanhDong,
  doiTuong,
  doiTuongId = null,
  chiTiet = ""
) {
  try {
    await model.createLog({
      nhan_vien_id: getNhanVienId(req),
      hanh_dong: hanhDong,
      doi_tuong: doiTuong,
      doi_tuong_id: doiTuongId,
      chi_tiet: chiTiet,
      dia_chi_ip: req.ip || null,
    });
  } catch (error) {
    console.error("Ghi nhật ký thất bại:", error);
  }
}

module.exports = ghiNhatKy;
