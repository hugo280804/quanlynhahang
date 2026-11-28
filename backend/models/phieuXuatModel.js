const db = require("../config/database");
const { HttpError, genCode } = require("../utils/helpers");
const thongBaoModel = require("./thongBaoModel");

const LY_DO = [
  "che_bien",
  "hu_hong",
  "het_han",
  "dieu_chinh",
  "khac",
];

const round3 = (n) => Math.round(Number(n) * 1000) / 1000;

// Gắn danh sách nguyên liệu (kèm lô) vào phiếu xuất
async function attachItems(headers) {
  if (!headers.length) return headers;

  const [items] = await db.query(
    `SELECT
        c.*,
        n.ten AS nguyen_lieu_ten,
        n.don_vi,
        l.so_lo,
        l.han_su_dung
     FROM chi_tiet_phieu_xuat c
     JOIN nguyen_lieu n ON n.id = c.nguyen_lieu_id
     LEFT JOIN lo_nguyen_lieu l ON l.id = c.lo_id
     WHERE c.phieu_xuat_id IN (?)`,
    [headers.map((h) => h.id)]
  );

  return headers.map((h) => ({
    ...h,
    items: items.filter(
      (i) => Number(i.phieu_xuat_id) === Number(h.id)
    ),
  }));
}

// Tạo thông báo nguyên liệu sắp hết
async function taoThongBaoNguyenLieuSapHet(nguyenLieu) {
  try {
    await thongBaoModel.createIfEnabled({
      tieu_de: `Cảnh báo nguyên liệu: ${nguyenLieu.ten}`,
      noi_dung:
        `Nguyên liệu ${nguyenLieu.ten} hiện còn ` +
        `${nguyenLieu.so_luong_ton} ${nguyenLieu.don_vi}, ` +
        `đạt mức tồn tối thiểu ${nguyenLieu.ton_toi_thieu} ${nguyenLieu.don_vi}.`,
      loai: "nguyen_lieu_sap_het",
      tham_chieu_id: nguyenLieu.id,
    });
  } catch (error) {
    // Không để lỗi thông báo làm ảnh hưởng phiếu xuất đã thành công
    console.error("Lỗi tạo thông báo nguyên liệu sắp hết:", error);
  }
}

// Lấy danh sách phiếu xuất
exports.list = async () => {
  const [rows] = await db.query(
    `SELECT *
     FROM phieu_xuat_kho
     ORDER BY id DESC
     LIMIT 100`
  );

  return attachItems(rows);
};

// Lấy chi tiết phiếu xuất
exports.get = async (id) => {
  const [rows] = await db.query(
    `SELECT *
     FROM phieu_xuat_kho
     WHERE id = ?`,
    [id]
  );

  return rows.length ? (await attachItems(rows))[0] : null;
};

// Tạo phiếu xuất kho
//
// Mỗi dòng items: { nguyen_lieu_id, so_luong, lo_id? }
//  - Có lo_id : trừ đúng lô đó (dùng cho hàng hư hỏng / hết hạn theo lô).
//  - Không có : trừ theo FEFO, lô hết hạn sớm nhất trước.
//
// Mỗi lô bị trừ sinh ra một dòng chi_tiet_phieu_xuat có lo_id.
// Trigger trg_ct_xuat_sau_them vẫn tự trừ nguyen_lieu.so_luong_ton cho từng dòng.
// Code này chỉ trừ lo_nguyen_lieu.so_luong_con.
exports.create = async ({
  nhan_vien_id,
  ly_do,
  ghi_chu,
  items,
}) => {
  if (!LY_DO.includes(ly_do)) {
    throw new HttpError(400, "Lý do xuất không hợp lệ");
  }

  if (!Array.isArray(items) || items.length === 0) {
    throw new HttpError(400, "Phiếu xuất phải có ít nhất một nguyên liệu");
  }

  const conn = await db.getConnection();

  try {
    await conn.beginTransaction();

    // 1) Chuẩn hóa và kiểm tra từng dòng (KHÔNG gộp dòng, vì mỗi dòng có thể là một lô khác nhau)
    const dongXuat = [];

    for (const item of items) {
      const nguyenLieuId = Number(item.nguyen_lieu_id);
      const soLuong = Number(item.so_luong);
      const loId = item.lo_id ? Number(item.lo_id) : null;

      if (
        !Number.isInteger(nguyenLieuId) ||
        nguyenLieuId <= 0 ||
        !Number.isFinite(soLuong) ||
        soLuong <= 0 ||
        (loId !== null && (!Number.isInteger(loId) || loId <= 0))
      ) {
        throw new HttpError(
          400,
          "Nguyên liệu, lô hoặc số lượng xuất không hợp lệ"
        );
      }

      dongXuat.push({ nguyenLieuId, soLuong: round3(soLuong), loId });
    }

    // 2) Tổng xuất theo nguyên liệu để kiểm tra tồn kho
    const tongTheoNguyenLieu = new Map();

    for (const d of dongXuat) {
      tongTheoNguyenLieu.set(
        d.nguyenLieuId,
        round3((tongTheoNguyenLieu.get(d.nguyenLieuId) || 0) + d.soLuong)
      );
    }

    const tonKhoTruoc = [];

    // Khóa dòng nguyên liệu và kiểm tra tồn kho
    for (const [nguyenLieuId, tongXuat] of tongTheoNguyenLieu) {
      const [rows] = await conn.query(
        `SELECT
            id,
            ten,
            don_vi,
            so_luong_ton,
            ton_toi_thieu
         FROM nguyen_lieu
         WHERE id = ?
           AND trang_thai = 'hoat_dong'
         FOR UPDATE`,
        [nguyenLieuId]
      );

      if (!rows.length) {
        throw new HttpError(
          400,
          "Có nguyên liệu không tồn tại hoặc đã ngừng hoạt động"
        );
      }

      const nguyenLieu = rows[0];

      if (Number(nguyenLieu.so_luong_ton) < tongXuat) {
        throw new HttpError(
          400,
          `Không đủ tồn kho: ${nguyenLieu.ten}`
        );
      }

      tonKhoTruoc.push(nguyenLieu);
    }

    // 3) Tạo phiếu xuất
    const [header] = await conn.query(
      `INSERT INTO phieu_xuat_kho
        (ma_phieu, nhan_vien_id, ly_do, ghi_chu)
       VALUES (?, ?, ?, ?)`,
      [
        genCode("PX"),
        nhan_vien_id,
        ly_do,
        ghi_chu || null,
      ]
    );

    // 4) Phân bổ vào từng lô
    const chiTiet = []; // [phieu_xuat_id, nguyen_lieu_id, lo_id, so_luong]

    // 4a) Dòng chọn lô cụ thể: xử lý trước để FEFO bên dưới thấy số còn lại mới
    for (const d of dongXuat.filter((x) => x.loId)) {
      const [lo] = await conn.query(
        `SELECT l.id, l.so_lo, l.so_luong_con
           FROM lo_nguyen_lieu l
           JOIN chi_tiet_phieu_nhap c
             ON c.id = l.chi_tiet_phieu_nhap_id
          WHERE l.id = ?
            AND c.nguyen_lieu_id = ?
          FOR UPDATE`,
        [d.loId, d.nguyenLieuId]
      );

      if (!lo.length) {
        throw new HttpError(400, "Lô không tồn tại hoặc không thuộc nguyên liệu đã chọn");
      }

      const con = round3(lo[0].so_luong_con);

      if (con < d.soLuong) {
        throw new HttpError(
          400,
          `Lô ${lo[0].so_lo || `#${lo[0].id}`} chỉ còn ${con}, không đủ để xuất ${d.soLuong}`
        );
      }

      await conn.query(
        "UPDATE lo_nguyen_lieu SET so_luong_con = so_luong_con - ? WHERE id = ?",
        [d.soLuong, d.loId]
      );

      chiTiet.push([header.insertId, d.nguyenLieuId, d.loId, d.soLuong]);
    }

    // 4b) Dòng không chọn lô: FEFO, hết hạn sớm nhất trước (lô không có hạn xếp cuối)
    for (const d of dongXuat.filter((x) => !x.loId)) {
      let can = d.soLuong;

      const [lots] = await conn.query(
        `SELECT l.id, l.so_luong_con
           FROM lo_nguyen_lieu l
           JOIN chi_tiet_phieu_nhap c
             ON c.id = l.chi_tiet_phieu_nhap_id
          WHERE c.nguyen_lieu_id = ?
            AND l.so_luong_con > 0
          ORDER BY l.han_su_dung IS NULL, l.han_su_dung ASC, l.id ASC
          FOR UPDATE`,
        [d.nguyenLieuId]
      );

      for (const lot of lots) {
        if (can <= 0) break;

        const lay = Math.min(round3(lot.so_luong_con), can);

        await conn.query(
          "UPDATE lo_nguyen_lieu SET so_luong_con = so_luong_con - ? WHERE id = ?",
          [lay, lot.id]
        );

        chiTiet.push([header.insertId, d.nguyenLieuId, lot.id, lay]);
        can = round3(can - lay);
      }

      // Tồn kho đủ nhưng các lô không đủ (hàng cũ chưa có lô): ghi phần còn lại không gắn lô
      if (can > 0) {
        chiTiet.push([header.insertId, d.nguyenLieuId, null, can]);
      }
    }

    // 5) Thêm chi tiết. Trigger sẽ tự động trừ tồn kho.
    await conn.query(
      `INSERT INTO chi_tiet_phieu_xuat
        (phieu_xuat_id, nguyen_lieu_id, lo_id, so_luong)
       VALUES ?`,
      [chiTiet]
    );

    // 6) Đọc tồn kho sau khi trigger chạy
    const [tonKhoSau] = await conn.query(
      `SELECT
          id,
          ten,
          don_vi,
          so_luong_ton,
          ton_toi_thieu
       FROM nguyen_lieu
       WHERE id IN (?)`,
      [[...tongTheoNguyenLieu.keys()]]
    );

    const danhSachCanhBao = [];

    for (const truoc of tonKhoTruoc) {
      const sau = tonKhoSau.find(
        (item) => Number(item.id) === Number(truoc.id)
      );

      if (!sau) continue;

      const tonTruoc = Number(truoc.so_luong_ton);
      const tonSau = Number(sau.so_luong_ton);
      const mucToiThieu = Number(sau.ton_toi_thieu);

      // Chỉ cảnh báo khi vừa chuyển từ trên mức tối thiểu
      // xuống bằng hoặc thấp hơn mức tối thiểu.
      if (
        tonTruoc > Number(truoc.ton_toi_thieu) &&
        tonSau <= mucToiThieu
      ) {
        danhSachCanhBao.push(sau);
      }
    }

    // Hoàn tất xuất kho
    await conn.commit();

    // Tạo thông báo sau khi transaction thành công
    for (const nguyenLieu of danhSachCanhBao) {
      await taoThongBaoNguyenLieuSapHet(nguyenLieu);
    }

    return exports.get(header.insertId);
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
};