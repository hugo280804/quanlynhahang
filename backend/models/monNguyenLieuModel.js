const db = require("../config/database");
const { HttpError, round3 } = require("../utils/helpers");
const phieuXuat = require("./phieuXuatModel");
const MonAnModel = require("./monAnModel");

// ==========================================
// 1. CẤU HÌNH TRUY VẤN VÀ DỮ LIỆU
// ==========================================

// Truy vấn thông tin cơ bản của món ăn.
const SELECT_MON = "SELECT id, ten, gia FROM mon_an";

// Truy vấn định mức và thông tin nguyên liệu của từng món ăn.
const DINH_MUC_SQL = `
  SELECT d.mon_an_id, d.nguyen_lieu_id, d.so_luong,
         n.ten AS nguyen_lieu_ten, n.don_vi,
         n.so_luong_ton, n.gia_nhap
  FROM dinh_muc_mon d
  JOIN nguyen_lieu n ON n.id = d.nguyen_lieu_id
`;

// ==========================================
// 2. HÀM TÍNH TOÁN VÀ BỔ SUNG THÔNG TIN
// ==========================================

// Tính giá vốn và số phần có thể chế biến từ lượng nguyên liệu hiện có.
function enrich(mon, dinhMuc) {
  // Tính tổng giá vốn dựa trên định mức và giá nhập nguyên liệu.
  const gia_von = round3(
    dinhMuc.reduce(
      (t, d) => t + d.so_luong * d.gia_nhap,
      0
    )
  );

  // Xác định số phần tối đa có thể chế biến theo nguyên liệu giới hạn nhất.
  const so_phan_lam_duoc = dinhMuc.length
    ? Math.floor(
        Math.min(
          ...dinhMuc.map(
            (d) => d.so_luong_ton / d.so_luong
          )
        ) + 1e-9
      )
    : 0;

  return {
    ...mon,
    dinh_muc: dinhMuc,
    gia_von,
    so_phan_lam_duoc,
  };
}

// ==========================================
// 3. LẤY DANH SÁCH MÓN ĂN
// ==========================================

// Lấy toàn bộ món ăn kèm định mức nguyên liệu, giá vốn và số phần chế biến được.
exports.all = async () => {
  const [mon] = await db.query(
    `${SELECT_MON} ORDER BY ten`
  );

  const [dm] = await db.query(DINH_MUC_SQL);

  return mon.map((m) =>
    enrich(
      m,
      dm.filter((d) => d.mon_an_id === m.id)
    )
  );
};

// ==========================================
// 4. LẤY CHI TIẾT MÓN ĂN
// ==========================================

// Lấy thông tin món ăn và danh sách định mức nguyên liệu theo ID.
exports.get = async (id) => {
  const [mon] = await db.query(
    `${SELECT_MON} WHERE id = ?`,
    [id]
  );

  if (!mon[0]) return null;

  const [dm] = await db.query(
    `${DINH_MUC_SQL} WHERE d.mon_an_id = ?`,
    [id]
  );

  return enrich(mon[0], dm);
};

// ==========================================
// 5. THIẾT LẬP ĐỊNH MỨC NGUYÊN LIỆU
// ==========================================

// Thay thế toàn bộ định mức nguyên liệu của một món ăn.
exports.setDinhMuc = async (monId, items) => {
  // Kiểm tra món ăn có tồn tại hay không.
  if (!(await exports.get(monId))) {
    throw new HttpError(404, "Không tìm thấy món");
  }

  const conn = await db.getConnection();

  try {
    // Bắt đầu giao dịch cập nhật định mức.
    await conn.beginTransaction();

    // Xóa toàn bộ định mức nguyên liệu hiện tại.
    await conn.query(
      "DELETE FROM dinh_muc_mon WHERE mon_an_id = ?",
      [monId]
    );

    // Thêm lại danh sách định mức mới nếu có dữ liệu.
    if (items.length > 0) {
      await conn.query(
        `INSERT INTO dinh_muc_mon
         (mon_an_id, nguyen_lieu_id, so_luong)
         VALUES ?`,
        [
          items.map((i) => [
            monId,
            i.nguyen_lieu_id,
            i.so_luong,
          ]),
        ]
      );
    }

    // Xác nhận giao dịch khi cập nhật thành công.
    await conn.commit();
  } catch (e) {
    // Hoàn tác nếu xảy ra lỗi.
    await conn.rollback();
    throw e;
  } finally {
    // Giải phóng kết nối database.
    conn.release();
  }

  // Đồng bộ trạng thái món ăn theo định mức mới.
  await MonAnModel.capNhatTrangThaiTheoKho(monId);

  return exports.get(monId);
};

// ==========================================
// 6. CHẾ BIẾN MÓN ĂN
// ==========================================

// Tạo phiếu xuất kho để trừ nguyên liệu theo số phần cần chế biến.
exports.cheBien = async (
  monId,
  soPhan,
  nhan_vien_id
) => {
  // Lấy thông tin món ăn và định mức nguyên liệu.
  const mon = await exports.get(monId);

  if (!mon) {
    throw new HttpError(404, "Không tìm thấy món");
  }

  // Kiểm tra món ăn đã được thiết lập định mức hay chưa.
  if (!mon.dinh_muc.length) {
    throw new HttpError(
      400,
      "Món chưa có định mức nguyên liệu"
    );
  }

  // Tạo phiếu xuất kho và tính lượng nguyên liệu cần sử dụng.
  const result = await phieuXuat.create({
    nhan_vien_id,
    ly_do: "che_bien",
    ghi_chu: `Chế biến ${soPhan} phần ${mon.ten}`,
    items: mon.dinh_muc.map((d) => ({
      nguyen_lieu_id: d.nguyen_lieu_id,
      so_luong: round3(d.so_luong * soPhan),
    })),
  });

  // Đồng bộ trạng thái món ăn sau khi xuất kho thành công.
  await MonAnModel.capNhatTrangThaiTheoKho(monId);

  return result;
};