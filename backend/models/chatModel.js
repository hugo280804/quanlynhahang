const db = require("../config/database");

// =====================================================
// 1. QUẢN LÝ THÔNG TIN NHÂN VIÊN
// =====================================================

// 1.1. Lấy thông tin nhân viên đang hoạt động
async function getNhanVien(nhanVienId) {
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
}

// =====================================================
// 2. QUẢN LÝ TIN NHẮN
// =====================================================

// 2.1. Lấy lịch sử tin nhắn có phân trang
async function getTinNhan(limit = 50, beforeId = null) {
  // Giới hạn số tin nhắn mỗi lần tải từ 1 đến 100
  const safeLimit = Math.min(
    Math.max(Number(limit) || 50, 1),
    100
  );

  const params = [];
  let condition = "";

  // Chỉ lấy tin nhắn có ID nhỏ hơn beforeId khi tải tin cũ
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

  // Đảo thứ tự để hiển thị tin nhắn từ cũ đến mới
  return rows.reverse();
}

// 2.2. Gửi tin nhắn
async function guiTinNhan(nhanVienId, noiDung) {
  const noiDungHopLe = String(noiDung || "").trim();

  // Kiểm tra nội dung tin nhắn
  if (!noiDungHopLe) {
    throw new Error("Vui lòng nhập nội dung tin nhắn.");
  }

  if (noiDungHopLe.length > 5000) {
    throw new Error("Tin nhắn không được vượt quá 5000 ký tự.");
  }

  // Kiểm tra nhân viên có tồn tại và đang hoạt động
  const nhanVien = await getNhanVien(nhanVienId);

  if (!nhanVien) {
    throw new Error("Tài khoản không tồn tại hoặc đã ngừng hoạt động.");
  }

  // Lưu tin nhắn vào cơ sở dữ liệu
  const [result] = await db.query(
    `
    INSERT INTO chat_tin_nhan
      (nguoi_gui_id, noi_dung)
    VALUES (?, ?)
    `,
    [nhanVienId, noiDungHopLe]
  );

  // Lấy lại tin nhắn vừa gửi kèm thông tin người gửi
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
}

// =====================================================
// 3. QUẢN LÝ TRẠNG THÁI ĐỌC TIN NHẮN
// =====================================================

// 3.1. Đánh dấu đã đọc các tin nhắn của nhân viên khác
async function danhDauDaDoc(nhanVienId) {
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
}

// 3.2. Đếm số tin nhắn chưa đọc của nhân viên
async function demTinNhanChuaDoc(nhanVienId) {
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
}

// =====================================================
// 4. KHAI BÁO VÀ XUẤT CHAT MODEL
// =====================================================

const chatModel = {
  getNhanVien,
  getTinNhan,
  guiTinNhan,
  danhDauDaDoc,
  demTinNhanChuaDoc,
};

module.exports = chatModel;