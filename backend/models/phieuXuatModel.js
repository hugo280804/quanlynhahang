const db = require("../config/database");
const { HttpError, genCode } = require("../utils/helpers");
const thongBaoModel = require("./thongBaoModel");
const MonAnModel = require("./monAnModel");

// ==========================================
// 1. CẤU HÌNH LÝ DO XUẤT KHO
// ==========================================

// Các lý do được phép sử dụng khi tạo phiếu xuất.
const LY_DO = [
  "che_bien",
  "hu_hong",
  "het_han",
  "dieu_chinh",
  "khac",
];

// Chỉ hai lý do này được phép xuất các lô đã hết hạn.
const LY_DO_XUAT_HET_HAN = ["het_han", "hu_hong"];

// Làm tròn số lượng đến 3 chữ số thập phân.
const round3 = (n) => Math.round(Number(n) * 1000) / 1000;

// ==========================================
// 2. GẮN CHI TIẾT NGUYÊN LIỆU VÀO PHIẾU XUẤT
// ==========================================

// Lấy chi tiết nguyên liệu kèm thông tin lô nhập cho từng phiếu xuất.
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

// ==========================================
// 3. TẠO THÔNG BÁO NGUYÊN LIỆU SẮP HẾT
// ==========================================

// Tạo thông báo khi số lượng nguyên liệu chạm hoặc xuống dưới mức tồn tối thiểu.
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

// ==========================================
// 4. LẤY DANH SÁCH PHIẾU XUẤT
// ==========================================

// Lấy tối đa 100 phiếu xuất gần nhất, kèm chi tiết nguyên liệu.
exports.list = async () => {
  const [rows] = await db.query(
    `SELECT *
     FROM phieu_xuat_kho
     ORDER BY id DESC
     LIMIT 100`
  );

  return attachItems(rows);
};

// ==========================================
// 5. LẤY CHI TIẾT PHIẾU XUẤT
// ==========================================

// Lấy thông tin phiếu xuất theo ID, kèm danh sách nguyên liệu.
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

// ==========================================
// 6. TẠO PHIẾU XUẤT KHO
// ==========================================

// Dữ liệu items:
// [{ nguyen_lieu_id, so_luong, chi_tiet_nhap_id? }]
//
// - Có chi_tiet_nhap_id: trừ đúng lô được chọn.
// - Không có: tự chọn lô có hạn sử dụng gần nhất (FEFO),
//   tự động tách thành nhiều dòng nếu cần.
//
// LƯU Ý:
// Tồn kho (so_luong_ton) và số lượng còn của lô (so_luong_con)
// do trigger trg_ct_xuat_sau_them cập nhật.
// Không cập nhật lại ở đây để tránh trừ tồn kho hai lần.

exports.create = async ({
  nhan_vien_id,
  ly_do,
  ghi_chu,
  items,
}) => {
  // 6.1. Kiểm tra lý do và danh sách nguyên liệu xuất.
  if (!LY_DO.includes(ly_do)) {
    throw new HttpError(400, "Lý do xuất không hợp lệ");
  }

  if (!Array.isArray(items) || items.length === 0) {
    throw new HttpError(
      400,
      "Phiếu xuất phải có ít nhất một nguyên liệu"
    );
  }

  // Xác định lý do có được phép xuất lô hết hạn hay không.
  const choPhepHetHan = LY_DO_XUAT_HET_HAN.includes(ly_do);
  const conn = await db.getConnection();

  try {
    await conn.beginTransaction();

    // ------------------------------------------
    // 6.2. CHUẨN HÓA DỮ LIỆU XUẤT
    // ------------------------------------------

    const dongXuat = [];

    for (const item of items) {
      const nguyenLieuId = Number(item.nguyen_lieu_id);
      const soLuong = Number(item.so_luong);
      const loId =
        item.chi_tiet_nhap_id == null || item.chi_tiet_nhap_id === ""
          ? null
          : Number(item.chi_tiet_nhap_id);

      // Kiểm tra ID nguyên liệu và số lượng xuất.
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

      // Kiểm tra ID lô nhập nếu người dùng có chọn lô cụ thể.
      if (loId !== null && (!Number.isInteger(loId) || loId <= 0)) {
        throw new HttpError(400, "Lô nhập không hợp lệ");
      }

      dongXuat.push({
        nguyenLieuId,
        soLuong: round3(soLuong),
        loId,
      });
    }

    // ------------------------------------------
    // 6.3. GỘP SỐ LƯỢNG THEO NGUYÊN LIỆU
    // ------------------------------------------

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

    // ------------------------------------------
    // 6.4. KIỂM TRA VÀ KHÓA TỒN KHO, CÁC LÔ NHẬP
    // ------------------------------------------

    for (const [nguyenLieuId, tongXuat] of tongTheoNguyenLieu) {
      // Khóa dòng nguyên liệu để tránh cập nhật tồn kho đồng thời.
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

      // Kiểm tra tổng số lượng xuất không vượt quá tồn kho.
      if (Number(nguyenLieu.so_luong_ton) < tongXuat) {
        throw new HttpError(
          400,
          `Không đủ tồn kho: ${nguyenLieu.ten}. ` +
          `Hiện còn ${nguyenLieu.so_luong_ton} ${nguyenLieu.don_vi}`
        );
      }

      tonKhoTruoc.push(nguyenLieu);

      // Lấy các lô còn hàng, ưu tiên lô có hạn sử dụng gần nhất.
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

      // Lưu danh sách lô và số lượng còn lại để phân bổ xuất kho.
      loTheoNguyenLieu.set(
        nguyenLieuId,
        lots.map((l) => ({
          id: Number(l.id),
          con: Number(l.so_luong_con),
          hetHan: Boolean(Number(l.het_han)),
        }))
      );
    }

    // Hàm lấy tên nguyên liệu phục vụ hiển thị thông báo lỗi.
    const tenNguyenLieu = (id) =>
      tonKhoTruoc.find((n) => Number(n.id) === Number(id))?.ten ||
      "nguyên liệu";

    // ------------------------------------------
    // 6.5. PHÂN BỔ SỐ LƯỢNG XUẤT VÀO TỪNG LÔ
    // ------------------------------------------

    const chiTiet = [];

    // 6.5.1. Xử lý các dòng đã chọn lô nhập cụ thể.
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

      // Không cho phép xuất lô hết hạn nếu lý do không phù hợp.
      if (lot.hetHan && !choPhepHetHan) {
        throw new HttpError(
          400,
          `Lô của ${tenNguyenLieu(d.nguyenLieuId)} đã hết hạn. ` +
          `Chỉ được xuất với lý do hết hạn hoặc hư hỏng`
        );
      }

      // Kiểm tra số lượng còn lại trong lô được chọn.
      if (lot.con < d.soLuong) {
        throw new HttpError(
          400,
          `Lô của ${tenNguyenLieu(d.nguyenLieuId)} chỉ còn ${lot.con}`
        );
      }

      // Cập nhật số lượng còn trong dữ liệu phân bổ tạm thời.
      lot.con = round3(lot.con - d.soLuong);
      chiTiet.push([d.nguyenLieuId, lot.id, d.soLuong]);
    }

    // 6.5.2. Xử lý các dòng tự động chọn lô theo nguyên tắc FEFO.
    // Ưu tiên lô gần hết hạn, bỏ qua lô hết hạn nếu lý do không cho phép.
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

      // Báo lỗi nếu các lô đủ điều kiện không đáp ứng số lượng cần xuất.
      if (canXuat > 0) {
        throw new HttpError(
          400,
          `Không đủ hàng còn hạn của ${tenNguyenLieu(d.nguyenLieuId)} ` +
          `(thiếu ${canXuat}). Hãy kiểm tra các lô hoặc đồng bộ lại tồn kho`
        );
      }
    }

    // ------------------------------------------
    // 6.6. TẠO PHIẾU XUẤT
    // ------------------------------------------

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

    // ------------------------------------------
    // 6.7. THÊM CHI TIẾT PHIẾU XUẤT
    // Trigger tự trừ tồn kho và số lượng còn của từng lô.
    // ------------------------------------------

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

    // ------------------------------------------
    // 6.8. LẤY TỒN KHO SAU KHI XUẤT
    // ------------------------------------------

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

    // So sánh tồn kho trước và sau khi xuất để xác định nguyên liệu cần cảnh báo.
    for (const truoc of tonKhoTruoc) {
      const sau = tonKhoSau.find(
        (item) => Number(item.id) === Number(truoc.id)
      );

      if (!sau) continue;

      const tonTruoc = Number(truoc.so_luong_ton);
      const tonSau = Number(sau.so_luong_ton);
      const mucToiThieu = Number(sau.ton_toi_thieu);

      // Chỉ cảnh báo khi tồn kho vừa chạm hoặc xuống dưới mức tối thiểu.
      if (
        tonTruoc > Number(truoc.ton_toi_thieu) &&
        tonSau <= mucToiThieu
      ) {
        danhSachCanhBao.push(sau);
      }
    }

    // ------------------------------------------
    // 6.9. HOÀN TẤT GIAO DỊCH
    // ------------------------------------------

    await conn.commit();

    // ------------------------------------------
    // 6.10. ĐỒNG BỘ TRẠNG THÁI MÓN ĂN
    // ------------------------------------------

    // Cập nhật trạng thái món ăn dựa trên số lượng nguyên liệu sau xuất kho.
    await MonAnModel.capNhatTrangThaiTheoKho();

    // ------------------------------------------
    // 6.11. TẠO THÔNG BÁO NGUYÊN LIỆU SẮP HẾT
    // ------------------------------------------

    // Gửi thông báo cho các nguyên liệu vừa chạm hoặc xuống dưới mức tồn tối thiểu.
    for (const nguyenLieu of danhSachCanhBao) {
      await taoThongBaoNguyenLieuSapHet(nguyenLieu);
    }

    // Trả về phiếu xuất vừa tạo, kèm chi tiết nguyên liệu.
    return exports.get(header.insertId);

  } catch (error) {
    // Hoàn tác giao dịch nếu xảy ra lỗi trước khi hoàn tất.
    await conn.rollback();
    throw error;
  } finally {
    // Giải phóng kết nối sau khi xử lý.
    conn.release();
  }
};