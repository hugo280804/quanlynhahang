const db = require('../config/database');
const { HttpError, round3 } = require('../utils/helpers');
const phieuXuat = require('./phieuXuatModel');

// GIẢ ĐỊNH: bảng mon_an có cột id, ten, gia. Nếu tên cột khác (vd gia_ban) thì sửa SELECT_MON.
const SELECT_MON = 'SELECT id, ten, gia FROM mon_an';

const DINH_MUC_SQL = `
  SELECT d.mon_an_id, d.nguyen_lieu_id, d.so_luong,
         n.ten AS nguyen_lieu_ten, n.don_vi, n.so_luong_ton, n.gia_nhap
    FROM dinh_muc_mon d JOIN nguyen_lieu n ON n.id = d.nguyen_lieu_id`;

function enrich(mon, dinhMuc) {
  const gia_von = round3(dinhMuc.reduce((t, d) => t + d.so_luong * d.gia_nhap, 0));
  const so_phan_lam_duoc = dinhMuc.length
    ? Math.floor(Math.min(...dinhMuc.map((d) => d.so_luong_ton / d.so_luong)) + 1e-9)
    : 0;
  return { ...mon, dinh_muc: dinhMuc, gia_von, so_phan_lam_duoc };
}

exports.all = async () => {
  const [mon] = await db.query(`${SELECT_MON} ORDER BY ten`);
  const [dm] = await db.query(DINH_MUC_SQL);
  return mon.map((m) => enrich(m, dm.filter((d) => d.mon_an_id === m.id)));
};

exports.get = async (id) => {
  const [mon] = await db.query(`${SELECT_MON} WHERE id=?`, [id]);
  if (!mon[0]) return null;
  const [dm] = await db.query(`${DINH_MUC_SQL} WHERE d.mon_an_id=?`, [id]);
  return enrich(mon[0], dm);
};

exports.setDinhMuc = async (monId, items) => {
  if (!(await exports.get(monId))) throw new HttpError(404, 'Không tìm thấy món');
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    await conn.query('DELETE FROM dinh_muc_mon WHERE mon_an_id=?', [monId]);
    await conn.query(
      'INSERT INTO dinh_muc_mon (mon_an_id, nguyen_lieu_id, so_luong) VALUES ?',
      [items.map((i) => [monId, i.nguyen_lieu_id, i.so_luong])]
    );
    await conn.commit();
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
  return exports.get(monId);
};

// Chế biến N phần = tạo phiếu xuất lý do che_bien theo định mức
exports.cheBien = async (monId, soPhan, nhan_vien_id) => {
  const mon = await exports.get(monId);
  if (!mon) throw new HttpError(404, 'Không tìm thấy món');
  if (!mon.dinh_muc.length) throw new HttpError(400, 'Món chưa có định mức nguyên liệu');
  return phieuXuat.create({
    nhan_vien_id,
    ly_do: 'che_bien',
    ghi_chu: `Chế biến ${soPhan} phần ${mon.ten}`,
    items: mon.dinh_muc.map((d) => ({ nguyen_lieu_id: d.nguyen_lieu_id, so_luong: round3(d.so_luong * soPhan) })),
  });
};
