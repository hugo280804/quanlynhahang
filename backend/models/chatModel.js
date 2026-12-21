
const db = require("../config/database");

const chatModel = {
  // Lấy thông tin nhân viên đang hoạt động
  async getNhanVien(nhanVienId) {
    const [rows] = await db.query(
      `
      SELECT id, ho_ten, anh_dai_dien, trang_thai
      FROM nhan_vien
      WHERE id = ?
        AND trang_thai = 'hoat_dong'
      LIMIT 1
      `,
      [nhanVienId]
    );

    return rows[0] || null;
  },

  // Lấy lịch sử tin nhắn
  async getTinNhan(limit = 50, beforeId = null) {
    const safeLimit = Math.min(
      Math.max(Number(limit) || 50, 1),
      100
    );

    const params = [];
    let condition = "";

    if (beforeId) {
      condition = "WHERE t.id < ?";
      params.push(beforeId);
    }

    params.push(safeLimit);

    const [rows] = await db.query(
      `
      SELECT
        t.id,
        t.nguoi_gui_id,
        t.noi_dung,
        t.created_at,
        nv.ho_ten,
        nv.anh_dai_dien
      FROM chat_tin_nhan t
      JOIN nhan_vien nv
        ON nv.id = t.nguoi_gui_id
      ${condition}
      ORDER BY t.id DESC
      LIMIT ?
      `,
      params
    );

    return rows.reverse();
  },

  // Gửi tin nhắn
  async guiTinNhan(nhanVienId, noiDung) {
    const noiDungHopLe = String(noiDung || "").trim();

    if (!noiDungHopLe) {
      throw new Error("Vui lòng nhập nội dung tin nhắn.");
    }

    if (noiDungHopLe.length > 5000) {
      throw new Error("Tin nhắn không được vượt quá 5000 ký tự.");
    }

    const nhanVien = await this.getNhanVien(nhanVienId);

    if (!nhanVien) {
      throw new Error("Tài khoản không tồn tại hoặc đã ngừng hoạt động.");
    }

    const [result] = await db.query(
      `
      INSERT INTO chat_tin_nhan
        (nguoi_gui_id, noi_dung)
      VALUES (?, ?)
      `,
      [nhanVienId, noiDungHopLe]
    );

    const [rows] = await db.query(
      `
      SELECT
        t.id,
        t.nguoi_gui_id,
        t.noi_dung,
        t.created_at,
        nv.ho_ten,
        nv.anh_dai_dien
      FROM chat_tin_nhan t
      JOIN nhan_vien nv
        ON nv.id = t.nguoi_gui_id
      WHERE t.id = ?
      LIMIT 1
      `,
      [result.insertId]
    );

    return rows[0];
  },

  // Đánh dấu đã đọc các tin nhắn của người khác
  async danhDauDaDoc(nhanVienId) {
    await db.query(
      `
      INSERT IGNORE INTO chat_da_doc
        (tin_nhan_id, nhan_vien_id)
      SELECT
        t.id,
        ?
      FROM chat_tin_nhan t
      WHERE t.nguoi_gui_id <> ?
      `,
      [nhanVienId, nhanVienId]
    );

    return true;
  },
  // Đếm số tin nhắn chưa đọc của nhân viên
async demTinNhanChuaDoc(nhanVienId) {
  const [rows] = await db.query(
    `
    SELECT COUNT(*) AS so_luong
    FROM chat_tin_nhan t
    LEFT JOIN chat_da_doc d
      ON d.tin_nhan_id = t.id
      AND d.nhan_vien_id = ?
    WHERE t.nguoi_gui_id <> ?
      AND d.id IS NULL
    `,
    [nhanVienId, nhanVienId]
  );

  return Number(rows[0]?.so_luong || 0);
},
};

module.exports = chatModel;
