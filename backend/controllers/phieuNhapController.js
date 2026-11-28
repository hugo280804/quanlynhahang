const model = require("../models/phieuNhapModel");
const {
  HttpError,
  asyncHandler,
  parseNhapItems,
} = require("../utils/helpers");

const nhanVienId = (req) =>
  Number(
    req.get("x-nhan-vien-id") ||
    req.body.nhan_vien_id ||
    process.env.DEFAULT_NHAN_VIEN_ID ||
    1
  );

exports.list = asyncHandler(async (req, res) => {
  res.json(await model.list());
});

exports.get = asyncHandler(async (req, res) => {
  const p = await model.get(req.params.id);

  if (!p) {
    throw new HttpError(404, "Không tìm thấy phiếu nhập");
  }

  res.json(p);
});

exports.create = asyncHandler(async (req, res) => {
  const items = parseNhapItems(req.body.items);

  if (!items.length) {
    throw new HttpError(400, "Phiếu nhập phải có nguyên liệu");
  }

  // Kiểm tra thông tin hạn sử dụng từng nguyên liệu
  for (const item of items) {
    if (!item.han_su_dung) {
      throw new HttpError(
        400,
        "Vui lòng nhập hạn sử dụng cho từng nguyên liệu"
      );
    }

    if (
      item.ngay_san_xuat &&
      item.han_su_dung <= item.ngay_san_xuat
    ) {
      throw new HttpError(
        400,
        "Hạn sử dụng phải sau ngày sản xuất"
      );
    }
  }

  const p = await model.create({
    nha_cung_cap_id: req.body.nha_cung_cap_id,
    nhan_vien_id: nhanVienId(req),
    ghi_chu: req.body.ghi_chu,
    items,
  });

  res.status(201).json(p);
});
