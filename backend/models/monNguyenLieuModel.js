
const db = require('../config/database');
const { HttpError, round3 } = require('../utils/helpers');
const phieuXuat = require('./phieuXuatModel');
const MonAnModel = require('./monAnModel');

// GIẢ ĐỊNH: bảng mon_an có cột id, ten, gia.
const SELECT_MON = 'SELECT id, ten, gia FROM mon_an';

const DINH_MUC_SQL = `
  SELECT d.mon_an_id, d.nguyen_lieu_id, d.so_luong,
         n.ten AS nguyen_lieu_ten, n.don_vi,
         n.so_luong_ton, n.gia_nhap
  FROM dinh_muc_mon d
  JOIN nguyen_lieu n ON n.id = d.nguyen_lieu_id
`;

function enrich(mon, dinhMuc) {
  const gia_von = round3(
    dinhMuc.reduce(
      (t, d) => t + d.so_luong * d.gia_nhap,
      0
    )
  );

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
// LẤY DANH SÁCH MÓN ĂN
// ==========================================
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
// LẤY CHI TIẾT MÓN ĂN
// ==========================================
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
// THIẾT LẬP ĐỊNH MỨC NGUYÊN LIỆU
// ==========================================
exports.setDinhMuc = async (monId, items) => {
  if (!(await exports.get(monId))) {
    throw new HttpError(404, 'Không tìm thấy món');
  }

  const conn = await db.getConnection();

  try {
    await conn.beginTransaction();

    await conn.query(
      'DELETE FROM dinh_muc_mon WHERE mon_an_id = ?',
      [monId]
    );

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

    await conn.commit();
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }

  // Cập nhật trạng thái món theo định mức mới
  await MonAnModel.capNhatTrangThaiTheoKho(monId);

  return exports.get(monId);
};

// ==========================================
// CHẾ BIẾN MÓN ĂN
// ==========================================
exports.cheBien = async (
  monId,
  soPhan,
  nhan_vien_id
) => {
  const mon = await exports.get(monId);

  if (!mon) {
    throw new HttpError(404, 'Không tìm thấy món');
  }

  if (!mon.dinh_muc.length) {
    throw new HttpError(
      400,
      'Món chưa có định mức nguyên liệu'
    );
  }

  // Tạo phiếu xuất và trừ nguyên liệu
  const result = await phieuXuat.create({
    nhan_vien_id,
    ly_do: 'che_bien',
    ghi_chu: `Chế biến ${soPhan} phần ${mon.ten}`,
    items: mon.dinh_muc.map((d) => ({
      nguyen_lieu_id: d.nguyen_lieu_id,
      so_luong: round3(d.so_luong * soPhan),
    })),
  });

  // Đồng bộ trạng thái sau khi trừ kho thành công
  await MonAnModel.capNhatTrangThaiTheoKho(monId);

  return result;
};
