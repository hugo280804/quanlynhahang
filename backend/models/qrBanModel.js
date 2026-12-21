
const db = require("../config/database");
const crypto = require("crypto");

const staffModel = require("./staffModel");
const comboModel = require("./comboModel");
const hoaDonModel = require("./hoaDonModel");

function taoQrToken() {
  return crypto.randomBytes(32).toString("hex");
}

// =====================================================
// TẠO TOKEN QR CHO BÀN
// =====================================================

async function taoTokenChoBan(banId) {
  const id = Number(banId);

  if (!Number.isInteger(id) || id < 1) {
    throw new Error("ID bàn không hợp lệ.");
  }

  const token = taoQrToken();

  const [result] = await db.execute(
    `UPDATE ban_an
     SET qr_token = ?
     WHERE id = ?`,
    [token, id]
  );

  if (!result.affectedRows) {
    throw new Error("Không tìm thấy bàn ăn.");
  }

  return token;
}

// =====================================================
// LẤY THÔNG TIN BÀN THEO TOKEN
// =====================================================

async function getTableByToken(token, connection = db) {
  const [rows] = await connection.execute(
    `SELECT
       b.id,
       b.ma_ban,
       b.suc_chua,
       b.trang_thai,
       kv.ten AS ten_khu_vuc
     FROM ban_an b
     LEFT JOIN khu_vuc kv ON kv.id = b.khu_vuc_id
     WHERE b.qr_token = ?
     LIMIT 1`,
    [token]
  );

  return rows[0] || null;
}

// =====================================================
// LẤY BÀN VÀ ĐƠN ĐANG MỞ
// =====================================================

async function getQrInfo(token) {
  const connection = await db.getConnection();

  try {
    const ban = await getTableByToken(token, connection);

    if (!ban) {
      throw new Error("Mã QR không hợp lệ.");
    }

    if (ban.trang_thai === "bao_tri") {
      throw new Error("Bàn hiện đang bảo trì.");
    }

  const [orders] = await connection.execute(
    `SELECT
      id,
      nhan_vien_id,
      trang_thai,
      ghi_chu
    FROM don_goi_mon
    WHERE ban_id = ?
      AND trang_thai = 'dang_mo'
    ORDER BY id DESC
    LIMIT 1
    FOR UPDATE`,
    [ban.id]
  );

    return {
      ban: {
        ma_ban: ban.ma_ban,
        ten_khu_vuc: ban.ten_khu_vuc,
        suc_chua: ban.suc_chua,
      },
      co_don_dang_mo: orders.length > 0,
    };
  } finally {
    connection.release();
  }
}

// =====================================================
// LẤY THỰC ĐƠN
// =====================================================

async function getMenu() {
  const [monAn, combo] = await Promise.all([
    staffModel.getDishes(),
    comboModel.getAll({ trang_thai: "dang_ban" }),
  ]);

  const comboHopLe = combo.filter((item) => {
    return (
      Array.isArray(item.mon_an) &&
      item.mon_an.length > 0 &&
      item.mon_an.every(
        (mon) => mon.trang_thai_mon === "dang_ban"
      )
    );
  });

  return {
    mon_an: monAn,
    combo: comboHopLe,
  };
}

// =====================================================
// THÊM MÓN VÀO ĐƠN ĐANG MỞ BẰNG QR
// =====================================================

async function addQrItems(token, data = {}) {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    // Khóa bàn để tránh thao tác đồng thời.
    const [tables] = await connection.execute(
      `SELECT
         id,
         ma_ban,
         trang_thai
       FROM ban_an
       WHERE qr_token = ?
       LIMIT 1
       FOR UPDATE`,
      [token]
    );

    if (!tables.length) {
      throw new Error("Mã QR không hợp lệ.");
    }

    const ban = tables[0];

    if (ban.trang_thai === "bao_tri") {
      throw new Error("Bàn hiện đang bảo trì.");
    }

    // Lấy đơn đang mở.
    const [orders] = await connection.execute(
      `SELECT id, trang_thai, ghi_chu
       FROM don_goi_mon
       WHERE ban_id = ?
         AND trang_thai = 'dang_mo'
       ORDER BY id DESC
       LIMIT 1
       FOR UPDATE`,
      [ban.id]
    );

    if (!orders.length) {
      throw new Error(
        "Bàn chưa có đơn gọi món đang mở. Vui lòng liên hệ nhân viên."
      );
    }

    const order = orders[0];
    const orderId = order.id;

    const items = Array.isArray(data.mon_an)
      ? data.mon_an
      : [];

    const combos = Array.isArray(data.combo)
      ? data.combo
      : [];

    if (!items.length && !combos.length) {
      throw new Error("Vui lòng chọn ít nhất một món.");
    }

    // Gom ghi chú món lẻ và combo vào ghi_chu của đơn.
    const ghiChuMoi = [
      ...items.map((item) => item.ghi_chu),
      ...combos.map((item) => item.ghi_chu),
    ]
      .map((value) => String(value || "").trim())
      .filter(Boolean);

    if (ghiChuMoi.length > 0) {
      const ghiChuCu = String(order.ghi_chu || "").trim();

      const ghiChuTong = [
        ghiChuCu,
        ...ghiChuMoi,
      ]
        .filter(Boolean)
        .join("; ");

      await connection.execute(
        `UPDATE don_goi_mon
         SET ghi_chu = ?
         WHERE id = ?`,
        [ghiChuTong, orderId]
      );
    }

    let soMonThem = 0;

    // -------------------------------------------------
    // THÊM MÓN LẺ
    // -------------------------------------------------

    for (const item of items) {
      const monId = Number(item.mon_an_id);
      const soLuong = Number(item.so_luong);

      if (
        !Number.isInteger(monId) ||
        monId < 1 ||
        !Number.isInteger(soLuong) ||
        soLuong < 1 ||
        soLuong > 50
      ) {
        throw new Error("Thông tin món ăn không hợp lệ.");
      }

      const [dishes] = await connection.execute(
        `SELECT id, gia
         FROM mon_an
         WHERE id = ?
           AND trang_thai = 'dang_ban'
         LIMIT 1
         FOR UPDATE`,
        [monId]
      );

      if (!dishes.length) {
        throw new Error(
          `Món ID ${monId} hiện không còn kinh doanh.`
        );
      }

      await connection.execute(
        `INSERT INTO chi_tiet_goi_mon
          (
            don_goi_mon_id,
            mon_an_id,
            combo_id,
            chi_tiet_dat_ban_id,
            so_luong,
            don_gia,
            trang_thai,
            gio_chuyen_bep
          )
         VALUES (?, ?, NULL, NULL, ?, ?, 'cho_che_bien', NOW())`,
        [
          orderId,
          monId,
          soLuong,
          dishes[0].gia,
        ]
      );

      soMonThem += soLuong;
    }

    // -------------------------------------------------
    // THÊM COMBO
    // -------------------------------------------------

    for (const item of combos) {
      const comboId = Number(item.combo_id);
      const soLuong = Number(item.so_luong);

      if (
        !Number.isInteger(comboId) ||
        comboId < 1 ||
        !Number.isInteger(soLuong) ||
        soLuong < 1 ||
        soLuong > 20
      ) {
        throw new Error("Thông tin combo không hợp lệ.");
      }

      const [comboRows] = await connection.execute(
        `SELECT id, gia
         FROM combo
         WHERE id = ?
           AND trang_thai = 'dang_ban'
         LIMIT 1
         FOR UPDATE`,
        [comboId]
      );

      if (!comboRows.length) {
        throw new Error(
          `Combo ID ${comboId} hiện không còn kinh doanh.`
        );
      }

      const [details] = await connection.execute(
        `SELECT
           ct.mon_an_id,
           ct.so_luong,
           m.trang_thai
         FROM chi_tiet_combo ct
         INNER JOIN mon_an m ON m.id = ct.mon_an_id
         WHERE ct.combo_id = ?
         ORDER BY ct.id ASC`,
        [comboId]
      );

      if (!details.length) {
        throw new Error("Combo chưa có món thành phần.");
      }

      if (
        details.some(
          (mon) => mon.trang_thai !== "dang_ban"
        )
      ) {
        throw new Error(
          "Combo có món thành phần đã ngừng bán."
        );
      }

      for (let i = 0; i < details.length; i++) {
        const mon = details[i];

        await connection.execute(
          `INSERT INTO chi_tiet_goi_mon
            (
              don_goi_mon_id,
              mon_an_id,
              combo_id,
              so_luong,
              don_gia,
              trang_thai
            )
           VALUES (?, ?, ?, ?, ?, 'cho_che_bien')`,
          [
            orderId,
            mon.mon_an_id,
            comboRows[0].id,
            Number(mon.so_luong) * soLuong,
            i === 0
              ? Number(comboRows[0].gia)
              : 0,
          ]
        );

        soMonThem += Number(mon.so_luong) * soLuong;
      }
    }

    // -------------------------------------------------
    // ĐỒNG BỘ HÓA ĐƠN SAU KHI KHÁCH GỌI MÓN QR
    // -------------------------------------------------

    await hoaDonModel.createForOrder(
      orderId,
      order.nhan_vien_id,
      undefined,
      connection
    );

    // Chỉ commit khi cả việc thêm món và đồng bộ hóa đơn
    // đều thành công.
    await connection.commit();

    return {
      don_goi_mon_id: orderId,
      ma_ban: ban.ma_ban,
      so_mon_them: soMonThem,
      message: "Đã gửi món đến bếp và cập nhật hóa đơn.",
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

// =====================================================
// LẤY ĐƠN GỌI MÓN QR
// =====================================================

async function getQrOrder(token) {
  const connection = await db.getConnection();

  try {
    const ban = await getTableByToken(token, connection);

    if (!ban) {
      throw new Error("Mã QR không hợp lệ.");
    }

    if (ban.trang_thai === "bao_tri") {
      throw new Error("Bàn hiện đang bảo trì.");
    }

    const [orders] = await connection.execute(
      `SELECT
         id,
         ma_don,
         so_khach,
         gio_mo,
         trang_thai,
         ghi_chu
       FROM don_goi_mon
       WHERE ban_id = ?
         AND trang_thai = 'dang_mo'
       ORDER BY id DESC
       LIMIT 1`,
      [ban.id]
    );

    if (!orders.length) {
      return {
        co_don_dang_mo: false,
        don_hang: null,
        chi_tiet: [],
        tong_tien: 0,
      };
    }

    const order = orders[0];

    const [details] = await connection.execute(
      `SELECT
         ct.id,
         ct.mon_an_id,
         ct.combo_id,
         ct.so_luong,
         ct.don_gia,
         ct.trang_thai,
         ma.ten AS ten_mon,
         cb.ten AS ten_combo
       FROM chi_tiet_goi_mon ct
       LEFT JOIN mon_an ma
         ON ma.id = ct.mon_an_id
       LEFT JOIN combo cb
         ON cb.id = ct.combo_id
       WHERE ct.don_goi_mon_id = ?
       ORDER BY ct.id ASC`,
      [order.id]
    );

    const tongTien = details.reduce(
      (sum, item) =>
        sum +
        Number(item.so_luong || 0) *
        Number(item.don_gia || 0),
      0
    );

    return {
      co_don_dang_mo: true,
      don_hang: {
        ...order,
        ghi_chu: order.ghi_chu || "",
      },
      chi_tiet: details.map((item) => ({
        id: item.id,
        mon_an_id: item.mon_an_id,
        combo_id: item.combo_id,
        ten_mon: item.ten_mon,
        ten_combo: item.ten_combo,
        so_luong: Number(item.so_luong || 0),
        don_gia: Number(item.don_gia || 0),
        thanh_tien:
          Number(item.so_luong || 0) *
          Number(item.don_gia || 0),
        trang_thai: item.trang_thai,
      })),
      tong_tien: tongTien,
    };
  } finally {
    connection.release();
  }
}

module.exports = {
  taoTokenChoBan,
  getTableByToken,
  getQrInfo,
  getMenu,
  addQrItems,
  getQrOrder,
};
