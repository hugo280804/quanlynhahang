class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

const round3 = (n) => Math.round(n * 1000) / 1000;

const genCode = (prefix) => `${prefix}${Date.now()}`;


// Kiểm tra ngày YYYY-MM-DD, không bị lệch múi giờ
function validDate(value) {
  if (typeof value !== "string") return false;

  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const [year, month, day] = value.split("-").map(Number);

  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}


function parseNhapItems(items) {
  if (!Array.isArray(items) || !items.length) {
    throw new HttpError(400, "Phiếu phải có ít nhất 1 dòng");
  }

  return items.map((it) => {
    const nguyen_lieu_id = Number(it.nguyen_lieu_id);
    const so_luong = Number(it.so_luong);
    const don_gia = Number(it.don_gia ?? 0);

    const so_lo = String(it.so_lo || "").trim() || null;

    const ngay_san_xuat =
      it.ngay_san_xuat?.trim?.() || null;

    const han_su_dung =
      it.han_su_dung?.trim?.() || null;

    if (
      !Number.isInteger(nguyen_lieu_id) ||
      nguyen_lieu_id <= 0 ||
      !Number.isFinite(so_luong) ||
      so_luong <= 0 ||
      !Number.isFinite(don_gia) ||
      don_gia < 0
    ) {
      throw new HttpError(
        400,
        "Nguyên liệu, số lượng hoặc đơn giá không hợp lệ"
      );
    }

    // Chỉ kiểm tra khi người dùng có nhập hạn sử dụng
    if (han_su_dung && !validDate(han_su_dung)) {
      throw new HttpError(
        400,
        `Hạn sử dụng không hợp lệ: ${han_su_dung}`
      );
    }

    // Chỉ kiểm tra khi người dùng có nhập ngày sản xuất
    if (ngay_san_xuat && !validDate(ngay_san_xuat)) {
      throw new HttpError(
        400,
        `Ngày sản xuất không hợp lệ: ${ngay_san_xuat}`
      );
    }

    if (
      ngay_san_xuat &&
      han_su_dung &&
      han_su_dung <= ngay_san_xuat
    ) {
      throw new HttpError(
        400,
        "Hạn sử dụng phải sau ngày sản xuất"
      );
    }

    return {
      nguyen_lieu_id,
      so_luong,
      don_gia,
      so_lo,
      ngay_san_xuat,
      han_su_dung,
    };
  });
}

// Phiếu xuất / định mức: gộp các dòng trùng nguyên liệu
function parseQtyItems(items) {
  if (!Array.isArray(items) || !items.length) {
    throw new HttpError(400, "Phải có ít nhất 1 nguyên liệu");
  }

  const map = new Map();

  for (const it of items) {
    const id = Number(it.nguyen_lieu_id);
    const sl = Number(it.so_luong);

    if (!id || !(sl > 0)) {
      throw new HttpError(
        400,
        "Nguyên liệu hoặc số lượng không hợp lệ"
      );
    }

    map.set(id, round3((map.get(id) || 0) + sl));
  }

  return [...map].map(([nguyen_lieu_id, so_luong]) => ({
    nguyen_lieu_id,
    so_luong,
  }));
}

module.exports = {
  HttpError,
  asyncHandler,
  round3,
  genCode,
  parseNhapItems,
  parseQtyItems,
};
