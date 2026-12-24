const db = require("../config/database");
const { HttpError, genCode } = require("../utils/helpers");
const MonAnModel = require("./monAnModel");

// ==========================================
// 1. GẮN CHI TIẾT NGUYÊN LIỆU VÀO PHIẾU NHẬP
// ==========================================

// Lấy danh sách nguyên liệu thuộc các phiếu nhập và gắn vào từng phiếu.
async function attachItems(headers) {
  if (!headers.length) return headers;

  const [items] = await db.query(
    `SELECT
        c.*,
        n.ten AS nguyen_lieu_ten,
        n.don_vi
     FROM chi_tiet_phieu_nhap c
     JOIN nguyen_lieu n
       ON n.id = c.nguyen_lieu_id
     WHERE c.phieu_nhap_id IN (?)
     ORDER BY c.id ASC`,
    [headers.map(h => h.id)]
  );

  return headers.map(h => ({
    ...h,
    items: items.filter(
      i => Number(i.phieu_nhap_id) === Number(h.id)
    )
  }));
}

// ==========================================
// 2. LẤY DANH SÁCH PHIẾU NHẬP
// ==========================================

// Lấy tối đa 100 phiếu nhập gần nhất, sắp xếp theo ID giảm dần.
exports.list = async () => {
  const [rows] = await db.query(
    `SELECT *
     FROM phieu_nhap_kho
     ORDER BY id DESC
     LIMIT 100`
  );

  return attachItems(rows);
};

// ==========================================
// 3. LẤY CHI TIẾT PHIẾU NHẬP
// ==========================================

// Lấy thông tin phiếu nhập theo ID, kèm danh sách nguyên liệu.
exports.get = async id => {
  const [rows] = await db.query(
    `SELECT *
     FROM phieu_nhap_kho
     WHERE id = ?`,
    [id]
  );

  return rows.length
    ? (await attachItems(rows))[0]
    : null;
};

// ==========================================
// 4. KIỂM TRA ĐỊNH DẠNG NGÀY
// ==========================================

// Kiểm tra ngày có đúng định dạng YYYY-MM-DD và là ngày hợp lệ hay không.
function isValidDate(value) {
  if (typeof value !== "string") return false;

  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

// ==========================================
// 5. TẠO PHIẾU NHẬP KHO
// ==========================================

// LƯU Ý:
// Số lượng tồn (so_luong_ton), giá nhập gần nhất (gia_nhap) và
// tổng tiền phiếu (tong_tien) do trigger trg_ct_nhap_sau_them tự cập nhật
// khi INSERT vào chi_tiet_phieu_nhap.
// Không cập nhật lại ở đây để tránh bị tính hai lần.

exports.create = async ({
  nhan_vien_id,
  ghi_chu,
  items
}) => {
  const conn = await db.getConnection();

  try {
    await conn.beginTransaction();

    // 5.1. Kiểm tra danh sách nguyên liệu nhập.
    if (!Array.isArray(items) || !items.length) {
      throw new HttpError(400, "Phiếu nhập chưa có nguyên liệu");
    }

    // 5.2. Chuẩn hóa và kiểm tra dữ liệu từng nguyên liệu.
    const danhSach = items.map(item => {
      const nguyenLieuId = Number(item.nguyen_lieu_id);
      const soLuong = Number(item.so_luong);
      const donGia = Number(item.don_gia || 0);
      const hanSuDung = item.han_su_dung || null;

      if (!Number.isInteger(nguyenLieuId) || nguyenLieuId <= 0) {
        throw new HttpError(400, "Nguyên liệu không hợp lệ");
      }

      if (!Number.isFinite(soLuong) || soLuong <= 0) {
        throw new HttpError(400, "Số lượng nhập không hợp lệ");
      }

      if (!Number.isFinite(donGia) || donGia < 0) {
        throw new HttpError(400, "Đơn giá không hợp lệ");
      }

      if (hanSuDung && !isValidDate(hanSuDung)) {
        throw new HttpError(400, "Hạn sử dụng không hợp lệ");
      }

      return {
        nguyen_lieu_id: nguyenLieuId,
        so_luong: soLuong,
        don_gia: donGia,
        han_su_dung: hanSuDung
      };
    });

    // 5.3. Kiểm tra nguyên liệu tồn tại và khóa các dòng dữ liệu.
    const ids = [
      ...new Set(danhSach.map(i => i.nguyen_lieu_id))
    ];

    const [found] = await conn.query(
      `SELECT id
       FROM nguyen_lieu
       WHERE id IN (?)
       FOR UPDATE`,
      [ids]
    );

    if (found.length !== ids.length) {
      throw new HttpError(400, "Có nguyên liệu không tồn tại");
    }

    // 5.4. Tạo thông tin phiếu nhập.
    const [header] = await conn.query(
      `INSERT INTO phieu_nhap_kho
        (ma_phieu, nhan_vien_id, ghi_chu)
       VALUES (?, ?, ?)`,
      [
        genCode("PN"),
        nhan_vien_id,
        ghi_chu || null
      ]
    );

    // 5.5. Lưu chi tiết từng nguyên liệu nhập kho.
    // Mỗi dòng tương ứng với một lô nhập có hạn sử dụng riêng.
    // Trigger trg_ct_nhap_sau_them tự cập nhật tồn kho và tổng tiền.
    for (const item of danhSach) {
      await conn.query(
        `INSERT INTO chi_tiet_phieu_nhap
          (
            phieu_nhap_id,
            nguyen_lieu_id,
            so_luong,
            don_gia,
            han_su_dung
          )
         VALUES (?, ?, ?, ?, ?)`,
        [
          header.insertId,
          item.nguyen_lieu_id,
          item.so_luong,
          item.don_gia,
          item.han_su_dung
        ]
      );
    }

    // 5.6. Hoàn tất giao dịch nhập kho.
    await conn.commit();

    await conn.commit();

    // 5.7. Đồng bộ trạng thái món ăn sau khi nhập nguyên liệu.
    await MonAnModel.capNhatTrangThaiTheoKho();

    return exports.get(header.insertId);
  } catch (error) {
    // Hoàn tác giao dịch nếu phát sinh lỗi.
    await conn.rollback();
    throw error;
  } finally {
    // Giải phóng kết nối sau khi xử lý.
    conn.release();
  }
};

// ==========================================
// 6. LỊCH SỬ NHẬP THEO NGUYÊN LIỆU
// ==========================================

exports.lichSuNhap = async (nguyenLieuId) => {
  // 6.1. Kiểm tra ID nguyên liệu.
  const id = Number(nguyenLieuId);

  if (!Number.isInteger(id) || id <= 0) {
    throw new HttpError(400, "ID nguyên liệu không hợp lệ");
  }

  // 6.2. Kiểm tra nguyên liệu có tồn tại hay không.
  const [nguyenLieu] = await db.query(
    `SELECT id, ten, don_vi
     FROM nguyen_lieu
     WHERE id = ?`,
    [id]
  );

  if (!nguyenLieu.length) {
    throw new HttpError(404, "Không tìm thấy nguyên liệu");
  }

  // 6.3. Lấy lịch sử nhập và số lượng còn lại của từng lô.
  const [rows] = await db.query(
    `SELECT
        pn.id AS phieu_nhap_id,
        pn.ma_phieu,
        pn.ngay_nhap,
        pn.ghi_chu,

        ct.id AS chi_tiet_id,
        ct.nguyen_lieu_id,
        ct.so_luong,
        ct.so_luong_con,
        ct.don_gia,
        ct.han_su_dung,

        (ct.so_luong * ct.don_gia) AS thanh_tien,

        nl.ten AS nguyen_lieu_ten,
        nl.don_vi

     FROM chi_tiet_phieu_nhap ct

     INNER JOIN phieu_nhap_kho pn
       ON pn.id = ct.phieu_nhap_id

     INNER JOIN nguyen_lieu nl
       ON nl.id = ct.nguyen_lieu_id

     WHERE ct.nguyen_lieu_id = ?

     ORDER BY pn.id DESC, ct.id DESC`,
    [id]
  );

  // 6.4. Chuẩn hóa số lượng nhập, còn lại và đã xuất của từng lô.
  const lichSu = rows.map(item => {
    const soLuongNhap = Number(item.so_luong || 0);
    const soLuongCon = Math.max(
      0,
      Number(item.so_luong_con || 0)
    );

    return {
      ...item,
      so_luong: soLuongNhap,
      so_luong_con: soLuongCon,
      so_luong_da_xuat: Math.max(
        0,
        soLuongNhap - soLuongCon
      ),
      da_xuat_het: soLuongCon <= 0
    };
  });

  // 6.5. Tổng hợp số liệu lịch sử nhập nguyên liệu.
  return {
    nguyen_lieu: nguyenLieu[0],

    // Tổng số dòng nhập trong toàn bộ lịch sử.
    tong_so_lan_nhap: lichSu.length,

    // Tổng lượng nguyên liệu đã nhập.
    tong_so_luong_nhap: lichSu.reduce(
      (sum, item) => sum + item.so_luong,
      0
    ),

    // Số lô hiện vẫn còn nguyên liệu.
    tong_so_lo_con_hang: lichSu.filter(
      item => item.so_luong_con > 0
    ).length,

    // Danh sách chi tiết từng lần nhập.
    lich_su: lichSu
  };
};