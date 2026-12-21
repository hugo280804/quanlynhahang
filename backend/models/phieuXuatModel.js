const db = require("../config/database");
const { HttpError, genCode } = require("../utils/helpers");
const thongBaoModel = require("./thongBaoModel");
const MonAnModel = require("./monAnModel");

const LY_DO = [
  "che_bien",
  "hu_hong",
  "het_han",
  "dieu_chinh",
  "khac",
];

// Chỉ hai lý do này được phép xuất lô đã hết hạn
const LY_DO_XUAT_HET_HAN = ["het_han", "hu_hong"];

const round3 = (n) => Math.round(Number(n) * 1000) / 1000;

// Gắn chi tiết nguyên liệu (kèm lô nhập) vào phiếu xuất
async function attachItems(headers) {
  if (!headers.length) return headers;

  const [items] = await db.query(
    `SELECT
        c.*,
        n.ten AS nguyen_lieu_ten,
        n.don_vi,
        pn.ma_phieu AS ma_phieu_nhap,
        cn.han_su_dung AS han_su_dung
     FROM chi_tiet_phieu_xuat c
     JOIN nguyen_lieu n
       ON n.id = c.nguyen_lieu_id
     LEFT JOIN chi_tiet_phieu_nhap cn
       ON cn.id = c.chi_tiet_nhap_id
     LEFT JOIN phieu_nhap_kho pn
       ON pn.id = cn.phieu_nhap_id
     WHERE c.phieu_xuat_id IN (?)
     ORDER BY c.id ASC`,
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
    console.error(
      "Lỗi tạo thông báo nguyên liệu sắp hết:",
      error
    );
  }
}

// Danh sách phiếu xuất
exports.list = async () => {
  const [rows] = await db.query(
    `SELECT *
     FROM phieu_xuat_kho
     ORDER BY id DESC
     LIMIT 100`
  );

  return attachItems(rows);
};

// Chi tiết phiếu xuất
exports.get = async (id) => {
  const [rows] = await db.query(
    `SELECT *
     FROM phieu_xuat_kho
     WHERE id = ?`,
    [id]
  );

  return rows.length
    ? (await attachItems(rows))[0]
    : null;
};

// Tạo phiếu xuất kho
// items: [{ nguyen_lieu_id, so_luong, chi_tiet_nhap_id? }]
// - Có chi_tiet_nhap_id: trừ đúng lô đó.
// - Không có: tự chọn lô hạn gần nhất (FEFO), tách thành nhiều dòng nếu cần.
// Tồn kho (so_luong_ton) và số còn của lô (so_luong_con) do trigger
// trg_ct_xuat_sau_them cập nhật, KHÔNG cập nhật lại ở đây để tránh trừ hai lần.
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
    throw new HttpError(
      400,
      "Phiếu xuất phải có ít nhất một nguyên liệu"
    );
  }

  const choPhepHetHan = LY_DO_XUAT_HET_HAN.includes(ly_do);
  const conn = await db.getConnection();

  try {
    await conn.beginTransaction();

    // 1. Chuẩn hóa dữ liệu xuất
    const dongXuat = [];

    for (const item of items) {
      const nguyenLieuId = Number(item.nguyen_lieu_id);
      const soLuong = Number(item.so_luong);
      const loId =
        item.chi_tiet_nhap_id == null || item.chi_tiet_nhap_id === ""
          ? null
          : Number(item.chi_tiet_nhap_id);

      if (
        !Number.isInteger(nguyenLieuId) ||
        nguyenLieuId <= 0 ||
        !Number.isFinite(soLuong) ||
        soLuong <= 0
      ) {
        throw new HttpError(
          400,
          "Nguyên liệu hoặc số lượng xuất không hợp lệ"
        );
      }

      if (loId !== null && (!Number.isInteger(loId) || loId <= 0)) {
        throw new HttpError(400, "Lô nhập không hợp lệ");
      }

      dongXuat.push({
        nguyenLieuId,
        soLuong: round3(soLuong),
        loId,
      });
    }

    // 2. Gộp số lượng theo nguyên liệu
    const tongTheoNguyenLieu = new Map();

    for (const d of dongXuat) {
      tongTheoNguyenLieu.set(
        d.nguyenLieuId,
        round3(
          (tongTheoNguyenLieu.get(d.nguyenLieuId) || 0) +
          d.soLuong
        )
      );
    }

    const tonKhoTruoc = [];
    const loTheoNguyenLieu = new Map();

    // 3. Khóa và kiểm tra tồn kho, đồng thời khóa các lô còn hàng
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
          `Không đủ tồn kho: ${nguyenLieu.ten}. ` +
          `Hiện còn ${nguyenLieu.so_luong_ton} ${nguyenLieu.don_vi}`
        );
      }

      tonKhoTruoc.push(nguyenLieu);

      // Các lô còn hàng, hạn gần nhất trước
      const [lots] = await conn.query(
        `SELECT
            id,
            so_luong_con,
            (han_su_dung IS NOT NULL AND han_su_dung < CURDATE()) AS het_han
         FROM chi_tiet_phieu_nhap
         WHERE nguyen_lieu_id = ?
           AND so_luong_con > 0
         ORDER BY han_su_dung IS NULL, han_su_dung, id
         FOR UPDATE`,
        [nguyenLieuId]
      );

      loTheoNguyenLieu.set(
        nguyenLieuId,
        lots.map((l) => ({
          id: Number(l.id),
          con: Number(l.so_luong_con),
          hetHan: Boolean(Number(l.het_han)),
        }))
      );
    }

    const tenNguyenLieu = (id) =>
      tonKhoTruoc.find((n) => Number(n.id) === Number(id))?.ten ||
      "nguyên liệu";

    // 4. Phân bổ vào từng lô
    const chiTiet = [];

    // 4a. Dòng đã chọn lô cụ thể
    for (const d of dongXuat.filter((x) => x.loId !== null)) {
      const lot = (loTheoNguyenLieu.get(d.nguyenLieuId) || []).find(
        (l) => l.id === d.loId
      );

      if (!lot) {
        throw new HttpError(
          400,
          `Lô đã chọn của ${tenNguyenLieu(d.nguyenLieuId)} không còn hàng hoặc không đúng nguyên liệu`
        );
      }

      if (lot.hetHan && !choPhepHetHan) {
        throw new HttpError(
          400,
          `Lô của ${tenNguyenLieu(d.nguyenLieuId)} đã hết hạn. ` +
          `Chỉ được xuất với lý do hết hạn hoặc hư hỏng`
        );
      }

      if (lot.con < d.soLuong) {
        throw new HttpError(
          400,
          `Lô của ${tenNguyenLieu(d.nguyenLieuId)} chỉ còn ${lot.con}`
        );
      }

      lot.con = round3(lot.con - d.soLuong);
      chiTiet.push([d.nguyenLieuId, lot.id, d.soLuong]);
    }

    // 4b. Dòng tự động: lô hạn gần nhất trước (bỏ lô hết hạn nếu lý do không cho phép)
    for (const d of dongXuat.filter((x) => x.loId === null)) {
      let canXuat = d.soLuong;
      const lots = loTheoNguyenLieu.get(d.nguyenLieuId) || [];

      for (const lot of lots) {
        if (canXuat <= 0) break;
        if (lot.con <= 0) continue;
        if (lot.hetHan && !choPhepHetHan) continue;

        const lay = round3(Math.min(lot.con, canXuat));
        lot.con = round3(lot.con - lay);
        canXuat = round3(canXuat - lay);
        chiTiet.push([d.nguyenLieuId, lot.id, lay]);
      }

      if (canXuat > 0) {
        throw new HttpError(
          400,
          `Không đủ hàng còn hạn của ${tenNguyenLieu(d.nguyenLieuId)} ` +
          `(thiếu ${canXuat}). Hãy kiểm tra các lô hoặc đồng bộ lại tồn kho`
        );
      }
    }

    // 5. Tạo phiếu xuất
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

    // 6. Thêm chi tiết phiếu xuất (trigger tự trừ tồn kho và số còn của lô)
    await conn.query(
      `INSERT INTO chi_tiet_phieu_xuat
        (phieu_xuat_id, nguyen_lieu_id, chi_tiet_nhap_id, so_luong)
       VALUES ?`,
      [
        chiTiet.map(([nguyenLieuId, loId, soLuong]) => [
          header.insertId,
          nguyenLieuId,
          loId,
          soLuong,
        ]),
      ]
    );

    // 7. Lấy tồn kho sau khi xuất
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

      // Chỉ cảnh báo khi tồn kho vừa chạm hoặc xuống dưới mức tối thiểu
      if (
        tonTruoc > Number(truoc.ton_toi_thieu) &&
        tonSau <= mucToiThieu
      ) {
        danhSachCanhBao.push(sau);
      }
    }

    // 8. Hoàn tất giao dịch
    // 8. Hoàn tất giao dịch
      await conn.commit();

      // 9. Đồng bộ trạng thái món ăn sau khi xuất kho
      await MonAnModel.capNhatTrangThaiTheoKho();

      // 10. Tạo thông báo sau khi xuất kho thành công
      for (const nguyenLieu of danhSachCanhBao) {
        await taoThongBaoNguyenLieuSapHet(nguyenLieu);
      }

      return exports.get(header.insertId);

    // 9. Tạo thông báo sau khi xuất kho thành công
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