// =====================================================
// 1. IMPORT
// =====================================================
const db = require("../config/database");
const hoaDonModel = require("./hoaDonModel");
const { genCode } = require("../utils/helpers");
const thongBaoModel = require("./thongBaoModel");

// =====================================================
// 2. THÊM, SỬA VÀ XÓA MÓN TRONG ĐƠN GỌI MÓN
// =====================================================

// 2.1. Thêm món ăn vào đơn
async function addItem(orderId, data) {
  if (data?.chi_tiet_dat_ban_id) {
    return addPreorderDishToOrder(orderId, data);
  }

  const { mon_an_id, so_luong = 1 } = data;

  if (
    !mon_an_id ||
    !Number.isInteger(Number(so_luong)) ||
    Number(so_luong) < 1
  ) {
    throw new Error("Món ăn hoặc số lượng không hợp lệ.");
  }

  const [orders] = await db.query(
    `SELECT id FROM don_goi_mon
     WHERE id = ? AND trang_thai = 'dang_mo'`,
    [orderId]
  );

  if (!orders.length) {
    throw new Error("Đơn không tồn tại hoặc đã đóng.");
  }

  const [dishes] = await db.query(
    `SELECT id, gia FROM mon_an
     WHERE id = ? AND trang_thai = 'dang_ban'`,
    [mon_an_id]
  );

  if (!dishes.length) {
    throw new Error("Món ăn không tồn tại hoặc đã ngừng bán.");
  }

  const [result] = await db.query(
    `INSERT INTO chi_tiet_goi_mon
      (don_goi_mon_id, mon_an_id, so_luong, don_gia, trang_thai)
     VALUES (?, ?, ?, ?, 'chua_gui')`,
    [orderId, mon_an_id, Number(so_luong), dishes[0].gia]
  );

  return result.insertId;
}

// 2.2. Cập nhật số lượng món trong đơn
async function updateItem(id, data) {
  const [items] = await db.query(
    `SELECT ct.*, d.trang_thai AS trang_thai_don
     FROM chi_tiet_goi_mon ct
     JOIN don_goi_mon d ON d.id = ct.don_goi_mon_id
     WHERE ct.id = ?`,
    [id]
  );

  if (!items.length) {
    throw new Error("Không tìm thấy món trong đơn.");
  }

  if (items[0].trang_thai_don !== "dang_mo") {
    throw new Error("Đơn đã đóng.");
  }

  if (items[0].trang_thai !== "chua_gui") {
    throw new Error(
      "Món đã gửi bếp nên không thể sửa tại bước này."
    );
  }

  const so_luong =
    data.so_luong === undefined
      ? Number(items[0].so_luong)
      : Number(data.so_luong);

  if (!Number.isInteger(so_luong) || so_luong < 1) {
    throw new Error("Số lượng phải là số nguyên lớn hơn 0.");
  }

  await db.query(
    `UPDATE chi_tiet_goi_mon
     SET so_luong = ?
     WHERE id = ?`,
    [so_luong, id]
  );

  return { id, so_luong };
}

// 2.3. Xóa món chưa gửi bếp khỏi đơn
async function deleteItem(id) {
  const [items] = await db.query(
    `SELECT ct.*, d.trang_thai AS trang_thai_don
     FROM chi_tiet_goi_mon ct
     JOIN don_goi_mon d ON d.id = ct.don_goi_mon_id
     WHERE ct.id = ?`,
    [id]
  );

  if (!items.length) {
    throw new Error("Không tìm thấy món.");
  }

  if (items[0].trang_thai_don !== "dang_mo") {
    throw new Error("Đơn đã đóng.");
  }

  if (items[0].trang_thai !== "chua_gui") {
    throw new Error("Chỉ được xóa món chưa gửi bếp.");
  }

  await db.query(
    "DELETE FROM chi_tiet_goi_mon WHERE id = ?",
    [id]
  );

  return true;
}

// =====================================================
// 3. XỬ LÝ GỬI MÓN VÀ QUẢN LÝ CHẾ BIẾN TẠI BẾP
// =====================================================

// 3.1. Gửi các món mới xuống bếp
async function sendToKitchen(orderId, nguoiLapId = null) {
  const [items] = await db.query(
    `SELECT ct.id
     FROM chi_tiet_goi_mon ct
     JOIN don_goi_mon d ON d.id = ct.don_goi_mon_id
     WHERE ct.don_goi_mon_id = ?
       AND d.trang_thai = 'dang_mo'
       AND ct.trang_thai = 'chua_gui'`,
    [orderId]
  );

  if (!items.length) {
    throw new Error("Không có món mới để gửi bếp.");
  }

  await db.query(
    `UPDATE chi_tiet_goi_mon
     SET trang_thai = 'cho_che_bien',
         gio_chuyen_bep = NOW(),
         dot_gui_bep = COALESCE(dot_gui_bep, 1)
     WHERE don_goi_mon_id = ?
       AND trang_thai = 'chua_gui'`,
    [orderId]
  );

  // Tạo hoặc đồng bộ hóa đơn.
  // Lỗi hóa đơn không làm ảnh hưởng việc gửi bếp.
  try {
    await hoaDonModel.createForOrder(orderId, nguoiLapId);
  } catch (err) {
    console.error(
      "Không tạo được hóa đơn cho đơn",
      orderId,
      err.message
    );
  }

  return items.length;
}

// 3.2. Cập nhật trạng thái chế biến và tự động xuất nguyên liệu
async function updateKitchenStatus(
  id,
  trang_thai,
  nhan_vien_id = null
) {
  const allowed = [
    "cho_che_bien",
    "dang_che_bien",
    "hoan_thanh",
    "da_phuc_vu",
    "da_huy",
  ];

  if (!allowed.includes(trang_thai)) {
    throw new Error("Trạng thái món không hợp lệ.");
  }

  const conn = await db.getConnection();
  const danhSachCanhBao = [];

  try {
    await conn.beginTransaction();

    // Lấy thông tin món và khóa dòng dữ liệu để xử lý đồng thời.
    const [items] = await conn.query(
      `SELECT
          ct.id,
          ct.mon_an_id,
          ct.so_luong,
          ct.trang_thai,
          ct.dau_bep_id,
          m.ten AS ten_mon
       FROM chi_tiet_goi_mon ct
       JOIN mon_an m ON m.id = ct.mon_an_id
       WHERE ct.id = ?
       FOR UPDATE`,
      [id]
    );

    if (!items.length) {
      throw new Error("Không tìm thấy món trong đơn.");
    }

    const mon = items[0];

    // Nếu trạng thái giống nhau, vẫn cho phép bổ sung đầu bếp
    // khi món đang chế biến nhưng chưa có dau_bep_id.
    if (
      mon.trang_thai === trang_thai &&
      !(
        trang_thai === "dang_che_bien" &&
        !mon.dau_bep_id
      )
    ) {
      await conn.commit();
      return true;
    }

    // Xác định thời điểm bắt đầu chế biến.
    const batDauCheBien =
      trang_thai === "dang_che_bien" &&
      (
        mon.trang_thai === "cho_che_bien" ||
        (
          mon.trang_thai === "dang_che_bien" &&
          !mon.dau_bep_id
        )
      );

    if (batDauCheBien) {
      // Kiểm tra nhân viên bếp đang đăng nhập.
      if (
        !Number.isInteger(Number(nhan_vien_id)) ||
        Number(nhan_vien_id) < 1
      ) {
        throw new Error(
          "Không xác định được nhân viên bếp đang đăng nhập."
        );
      }

      const [nhanViens] = await conn.query(
        `SELECT id
         FROM nhan_vien
         WHERE id = ?
         LIMIT 1`,
        [nhan_vien_id]
      );

      if (!nhanViens.length) {
        throw new Error("Nhân viên bếp không tồn tại.");
      }

      // Kiểm tra phiếu xuất đã tồn tại để tránh trừ kho hai lần.
      const [existing] = await conn.query(
        `SELECT id
         FROM phieu_xuat_kho
         WHERE chi_tiet_goi_mon_id = ?
         LIMIT 1`,
        [id]
      );

      if (!existing.length) {
        // Lấy định mức nguyên liệu của món ăn.
        const [dinhMuc] = await conn.query(
          `SELECT
              dm.nguyen_lieu_id,
              dm.so_luong,
              nl.ten AS nguyen_lieu_ten
           FROM dinh_muc_mon dm
           LEFT JOIN nguyen_lieu nl
             ON nl.id = dm.nguyen_lieu_id
           WHERE dm.mon_an_id = ?
           ORDER BY dm.nguyen_lieu_id`,
          [mon.mon_an_id]
        );

        if (!dinhMuc.length) {
          throw new Error(
            `Món "${mon.ten_mon}" chưa được khai báo định mức nguyên liệu.`
          );
        }

        const soPhan = Number(mon.so_luong);

        if (!Number.isInteger(soPhan) || soPhan < 1) {
          throw new Error("Số lượng món không hợp lệ.");
        }

        // Gộp các nguyên liệu trùng nhau trong định mức.
        const nguyenLieuMap = new Map();

        for (const dm of dinhMuc) {
          if (!dm.nguyen_lieu_ten) {
            throw new Error(
              "Có nguyên liệu trong định mức không tồn tại."
            );
          }

          const dinhMucSoLuong = Number(dm.so_luong);

          if (
            !Number.isFinite(dinhMucSoLuong) ||
            dinhMucSoLuong <= 0
          ) {
            throw new Error(
              `Định mức nguyên liệu "${dm.nguyen_lieu_ten}" không hợp lệ.`
            );
          }

          const soLuongCan = Number(
            (dinhMucSoLuong * soPhan).toFixed(3)
          );

          const key = Number(dm.nguyen_lieu_id);
          const current = nguyenLieuMap.get(key);

          if (current) {
            current.so_luong = Number(
              (current.so_luong + soLuongCan).toFixed(3)
            );
          } else {
            nguyenLieuMap.set(key, {
              nguyen_lieu_id: key,
              so_luong: soLuongCan,
            });
          }
        }

        // Sắp xếp nguyên liệu theo ID để khóa theo thứ tự cố định.
        const nguyenLieuXuat = [...nguyenLieuMap.values()].sort(
          (a, b) => a.nguyen_lieu_id - b.nguyen_lieu_id
        );

        const tonKhoTruoc = new Map();

        // Kiểm tra và khóa từng nguyên liệu trước khi xuất kho.
        for (const nl of nguyenLieuXuat) {
          const [rows] = await conn.query(
            `SELECT
                id,
                ten,
                don_vi,
                so_luong_ton,
                ton_toi_thieu,
                trang_thai
             FROM nguyen_lieu
             WHERE id = ?
             FOR UPDATE`,
            [nl.nguyen_lieu_id]
          );

          if (
            !rows.length ||
            rows[0].trang_thai !== "hoat_dong"
          ) {
            throw new Error(
              "Nguyên liệu không tồn tại hoặc đã ngừng hoạt động."
            );
          }

          const nguyenLieu = rows[0];
          const tonHienTai = Number(nguyenLieu.so_luong_ton);

          if (tonHienTai < nl.so_luong) {
            throw new Error(
              `Không đủ tồn kho nguyên liệu "${nguyenLieu.ten}". ` +
              `Cần ${nl.so_luong}, hiện còn ${tonHienTai}.`
            );
          }

          tonKhoTruoc.set(nl.nguyen_lieu_id, {
            ten: nguyenLieu.ten,
            ton_truoc: tonHienTai,
          });
        }

        // Tạo phiếu xuất kho phục vụ chế biến.
        const [header] = await conn.query(
          `INSERT INTO phieu_xuat_kho
           (
             ma_phieu,
             nhan_vien_id,
             ly_do,
             ghi_chu,
             chi_tiet_goi_mon_id
           )
           VALUES (?, ?, 'che_bien', ?, ?)`,
          [
            genCode("PX"),
            Number(nhan_vien_id),
            `Chế biến ${soPhan} phần ${mon.ten_mon}`,
            id,
          ]
        );

        const phieuXuatId = header.insertId;
        const chiTietXuat = [];

        // Phân bổ nguyên liệu theo FEFO: ưu tiên lô hết hạn trước.
        for (const nl of nguyenLieuXuat) {
          let canXuat = Number(nl.so_luong);

          const [lots] = await conn.query(
            `SELECT
                id,
                so_luong_con,
                han_su_dung
             FROM chi_tiet_phieu_nhap
             WHERE nguyen_lieu_id = ?
               AND so_luong_con > 0
               AND (
                 han_su_dung IS NULL
                 OR han_su_dung >= CURDATE()
               )
             ORDER BY
               han_su_dung IS NULL,
               han_su_dung ASC,
               id ASC
             FOR UPDATE`,
            [nl.nguyen_lieu_id]
          );

          for (const lot of lots) {
            if (canXuat <= 0) break;

            const conLai = Number(lot.so_luong_con);
            const lay = Number(
              Math.min(conLai, canXuat).toFixed(3)
            );

            if (lay <= 0) continue;

            chiTietXuat.push([
              phieuXuatId,
              nl.nguyen_lieu_id,
              Number(lot.id),
              lay,
            ]);

            canXuat = Number((canXuat - lay).toFixed(3));
          }

          if (canXuat > 0) {
            throw new Error(
              `Không đủ nguyên liệu còn hạn "${nl.nguyen_lieu_id}". ` +
              `Còn thiếu ${canXuat}. Vui lòng kiểm tra các lô nhập.`
            );
          }
        }

        // Ghi chi tiết phiếu xuất theo từng lô nhập.
        if (chiTietXuat.length) {
          await conn.query(
            `INSERT INTO chi_tiet_phieu_xuat
             (
               phieu_xuat_id,
               nguyen_lieu_id,
               chi_tiet_nhap_id,
               so_luong
             )
             VALUES ?`,
            [chiTietXuat]
          );
        }

        // Kiểm tra tồn kho sau khi trigger cập nhật số lượng.
        for (const nl of nguyenLieuXuat) {
          const [rows] = await conn.query(
            `SELECT
                id,
                ten,
                don_vi,
                so_luong_ton,
                ton_toi_thieu
             FROM nguyen_lieu
             WHERE id = ?`,
            [nl.nguyen_lieu_id]
          );

          if (!rows.length) continue;

          const sau = rows[0];
          const truoc = tonKhoTruoc.get(nl.nguyen_lieu_id);
          const tonSau = Number(sau.so_luong_ton);
          const tonToiThieu = Number(sau.ton_toi_thieu);

          // Ghi nhận nguyên liệu vừa chạm ngưỡng tồn tối thiểu.
          if (
            truoc &&
            truoc.ton_truoc > tonToiThieu &&
            tonSau <= tonToiThieu
          ) {
            danhSachCanhBao.push({
              id: sau.id,
              ten: sau.ten,
              don_vi: sau.don_vi,
              ton_kho: tonSau,
              ton_toi_thieu: tonToiThieu,
            });
          }
        }
      }
    }

    // Cập nhật trạng thái và thông tin đầu bếp.
    if (batDauCheBien) {
      await conn.query(
        `UPDATE chi_tiet_goi_mon
         SET
           trang_thai = 'dang_che_bien',
           dau_bep_id = COALESCE(dau_bep_id, ?),
           gio_bat_dau_che_bien = COALESCE(
             gio_bat_dau_che_bien,
             NOW()
           )
         WHERE id = ?`,
        [Number(nhan_vien_id), id]
      );
    } else {
      await conn.query(
        `UPDATE chi_tiet_goi_mon
         SET
           trang_thai = ?,
           gio_hoan_thanh = CASE
             WHEN ? = 'hoan_thanh'
             THEN COALESCE(gio_hoan_thanh, NOW())
             ELSE gio_hoan_thanh
           END,
           gio_phuc_vu = CASE
             WHEN ? = 'da_phuc_vu'
             THEN COALESCE(gio_phuc_vu, NOW())
             ELSE gio_phuc_vu
           END
         WHERE id = ?`,
        [trang_thai, trang_thai, trang_thai, id]
      );
    }

    await conn.commit();

    // Tạo thông báo sau khi giao dịch xuất kho đã commit.
    for (const nl of danhSachCanhBao) {
      try {
        await thongBaoModel.createIfEnabled({
          tieu_de: "Nguyên liệu sắp hết",
          noi_dung:
            `Nguyên liệu "${nl.ten}" hiện còn ${nl.ton_kho} ${nl.don_vi}, ` +
            `mức tồn tối thiểu là ${nl.ton_toi_thieu} ${nl.don_vi}.`,
          loai: "nguyen_lieu_sap_het",
          tham_chieu_id: nl.id,
        });
      } catch (error) {
        console.error(
          "Lỗi tạo thông báo nguyên liệu:",
          error
        );
      }
    }

    return true;
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}

// =====================================================
// 4. QUẢN LÝ COMBO TRONG ĐƠN GỌI MÓN
// =====================================================

// 4.1. Thêm combo vào đơn
async function addCombo(orderId, data) {
  if (data?.chi_tiet_dat_ban_id) {
    return addPreorderComboToOrder(orderId, data);
  }

  const {
    combo_id,
    so_luong = 1,
  } = data;

  const qty = Number(so_luong);

  if (!combo_id || !Number.isInteger(qty) || qty < 1) {
    throw new Error("Combo hoặc số lượng không hợp lệ.");
  }

  const conn = await db.getConnection();

  try {
    await conn.beginTransaction();

    const [orders] = await conn.query(
      `SELECT id FROM don_goi_mon
       WHERE id = ? AND trang_thai = 'dang_mo'
       FOR UPDATE`,
      [orderId]
    );

    if (!orders.length) {
      throw new Error("Đơn không tồn tại hoặc đã đóng.");
    }

    const [combos] = await conn.query(
      `SELECT id, gia
       FROM combo
       WHERE id = ? AND trang_thai = 'dang_ban'`,
      [combo_id]
    );

    if (!combos.length) {
      throw new Error("Combo không tồn tại hoặc đã ngừng bán.");
    }

    const [items] = await conn.query(
      `SELECT
          cc.mon_an_id,
          cc.so_luong,
          m.trang_thai
       FROM chi_tiet_combo cc
       JOIN mon_an m ON m.id = cc.mon_an_id
       WHERE cc.combo_id = ?`,
      [combo_id]
    );

    if (!items.length) {
      throw new Error("Combo chưa có món thành phần.");
    }

    if (items.some((i) => i.trang_thai !== "dang_ban")) {
      throw new Error(
        "Combo có món thành phần đã ngừng bán."
      );
    }

    // Dòng đầu tiên mang giá combo, các dòng còn lại có giá 0.
    for (let i = 0; i < items.length; i++) {
      await conn.query(
        `INSERT INTO chi_tiet_goi_mon
          (
            don_goi_mon_id,
            mon_an_id,
            combo_id,
            so_luong,
            don_gia,
            trang_thai
          )
         VALUES (?, ?, ?, ?, ?, 'chua_gui')`,
        [
          orderId,
          items[i].mon_an_id,
          combos[0].id,
          items[i].so_luong * qty,
          i === 0
            ? Number(combos[0].gia) / qty
            : 0,
        ]
      );
    }

    await conn.commit();

    return { combo_id: combos[0].id };
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}

// =====================================================
// 5. LẤY DANH SÁCH MÓN CHO MÀN HÌNH BẾP
// =====================================================

// 5.1. Lấy các món đang chờ, đang chế biến và đã hoàn thành
async function getKitchenItems() {
  const [rows] = await db.query(`
    SELECT
      ct.id,
      ct.don_goi_mon_id,
      ct.mon_an_id,
      ct.so_luong,
      ct.don_gia,
      ct.trang_thai,
      ct.gio_chuyen_bep,
      ct.gio_bat_dau_che_bien,
      ct.gio_hoan_thanh,
      ct.gio_phuc_vu,
      ct.dau_bep_id,
      ct.dot_gui_bep,

      nv.ho_ten AS ten_dau_bep,

      d.ma_don,
      d.ban_id,
      d.trang_thai AS trang_thai_don,
      d.gio_mo,
      d.ghi_chu,

      b.ma_ban,
      kv.ten AS ten_khu_vuc,

      m.ten AS ten_mon,
      m.hinh_anh,
      m.don_vi_tinh

    FROM chi_tiet_goi_mon ct

    INNER JOIN don_goi_mon d
      ON d.id = ct.don_goi_mon_id

    INNER JOIN mon_an m
      ON m.id = ct.mon_an_id

    LEFT JOIN nhan_vien nv
      ON nv.id = ct.dau_bep_id

    LEFT JOIN ban_an b
      ON b.id = d.ban_id

    LEFT JOIN khu_vuc kv
      ON kv.id = b.khu_vuc_id

    WHERE
      ct.trang_thai IN (
        'cho_che_bien',
        'dang_che_bien',
        'hoan_thanh',
        'da_phuc_vu'
      )
      AND (
        d.trang_thai = 'dang_mo'
        OR ct.trang_thai IN ('hoan_thanh', 'da_phuc_vu')
      )

    ORDER BY
      CASE
        WHEN ct.trang_thai = 'cho_che_bien' THEN 1
        WHEN ct.trang_thai = 'dang_che_bien' THEN 2
        WHEN ct.trang_thai IN ('hoan_thanh', 'da_phuc_vu') THEN 3
        ELSE 4
      END,
      ct.gio_chuyen_bep DESC,
      ct.id DESC
  `);

  return rows;
}

// =====================================================
// 6. CẬP NHẬT GHI CHÚ ĐƠN HÀNG
// =====================================================

// 6.1. Cập nhật ghi chú của đơn gọi món
async function updateOrderNote(orderId, ghi_chu) {
  const [orders] = await db.query(
    `SELECT id, trang_thai
     FROM don_goi_mon
     WHERE id = ?`,
    [orderId]
  );

  if (!orders.length) {
    throw new Error("Không tìm thấy đơn hàng.");
  }

  if (orders[0].trang_thai !== "dang_mo") {
    throw new Error(
      "Đơn hàng đã đóng, không thể sửa ghi chú."
    );
  }

  const noiDung = String(ghi_chu ?? "").trim();

  await db.query(
    `UPDATE don_goi_mon
     SET ghi_chu = ?
     WHERE id = ?`,
    [noiDung, orderId]
  );

  return {
    id: Number(orderId),
    ghi_chu: noiDung,
  };
}

// =====================================================
// 7. HẰNG SỐ TRẠNG THÁI MÓN ĐẶT TRƯỚC
// =====================================================

const TRANG_THAI_DAT_TRUOC = {
  CHO: "cho_che_bien",
  DANG: "dang_che_bien",
  XONG: "hoan_thanh",
  DA_PHUC_VU: "da_phuc_vu",
  DA_HUY: "da_huy",
  DA_CHUYEN: "da_chuyen_don",
};

// =====================================================
// 8. XỬ LÝ ĐỊNH MỨC NGUYÊN LIỆU CHO MÓN ĐẶT TRƯỚC
// =====================================================

// 8.1. Lấy định mức nguyên liệu của món ăn hoặc combo
async function layDinhMucDatTruoc(conn, item) {
  const soPhan = Number(item.so_luong);

  if (!Number.isInteger(soPhan) || soPhan < 1) {
    throw new Error("Số lượng món đặt trước không hợp lệ.");
  }

  let rows = [];

  // Trường hợp đặt trước món ăn riêng lẻ.
  if (item.mon_an_id) {
    const [recipe] = await conn.query(
      `SELECT
          dm.nguyen_lieu_id,
          dm.so_luong AS dinh_muc,
          nl.ten AS nguyen_lieu_ten
       FROM dinh_muc_mon dm
       LEFT JOIN nguyen_lieu nl
         ON nl.id = dm.nguyen_lieu_id
       WHERE dm.mon_an_id = ?
       ORDER BY dm.nguyen_lieu_id`,
      [item.mon_an_id]
    );

    if (!recipe.length) {
      throw new Error(
        `Món "${item.ten_mon}" chưa có định mức nguyên liệu.`
      );
    }

    if (recipe.some((r) => !r.nguyen_lieu_ten)) {
      throw new Error(
        `Định mức món "${item.ten_mon}" có nguyên liệu không tồn tại.`
      );
    }

    rows = recipe.map((r) => ({
      nguyen_lieu_id: Number(r.nguyen_lieu_id),
      so_luong: Number(
        (Number(r.dinh_muc) * soPhan).toFixed(3)
      ),
      nguyen_lieu_ten: r.nguyen_lieu_ten,
    }));
  }

  // Trường hợp đặt trước combo.
  else if (item.combo_id) {
    const [components] = await conn.query(
      `SELECT cc.mon_an_id, cc.so_luong, m.ten
       FROM chi_tiet_combo cc
       JOIN mon_an m ON m.id = cc.mon_an_id
       WHERE cc.combo_id = ?`,
      [item.combo_id]
    );

    if (!components.length) {
      throw new Error(
        `Combo "${item.ten_mon}" chưa có món thành phần.`
      );
    }

    // Kiểm tra các món thành phần đã có định mức nguyên liệu chưa.
    const [missing] = await conn.query(
      `SELECT m.ten
       FROM chi_tiet_combo cc
       JOIN mon_an m ON m.id = cc.mon_an_id
       WHERE cc.combo_id = ?
         AND NOT EXISTS (
           SELECT 1
           FROM dinh_muc_mon dm
           WHERE dm.mon_an_id = cc.mon_an_id
         )`,
      [item.combo_id]
    );

    if (missing.length) {
      throw new Error(
        `Combo "${item.ten_mon}" có món chưa khai báo định mức: ` +
        `${missing.map((x) => x.ten).join(", ")}.`
      );
    }

    // Tổng hợp định mức nguyên liệu từ tất cả món trong combo.
    const [recipe] = await conn.query(
      `SELECT
          dm.nguyen_lieu_id,
          SUM(dm.so_luong * cc.so_luong) AS dinh_muc_combo,
          nl.ten AS nguyen_lieu_ten
       FROM chi_tiet_combo cc
       JOIN dinh_muc_mon dm
         ON dm.mon_an_id = cc.mon_an_id
       LEFT JOIN nguyen_lieu nl
         ON nl.id = dm.nguyen_lieu_id
       WHERE cc.combo_id = ?
       GROUP BY dm.nguyen_lieu_id, nl.ten
       ORDER BY dm.nguyen_lieu_id`,
      [item.combo_id]
    );

    if (
      !recipe.length ||
      recipe.some((r) => !r.nguyen_lieu_ten)
    ) {
      throw new Error(
        `Không lấy được đầy đủ định mức nguyên liệu của combo "${item.ten_mon}".`
      );
    }

    rows = recipe.map((r) => ({
      nguyen_lieu_id: Number(r.nguyen_lieu_id),
      so_luong: Number(
        (Number(r.dinh_muc_combo) * soPhan).toFixed(3)
      ),
      nguyen_lieu_ten: r.nguyen_lieu_ten,
    }));
  } else {
    throw new Error(
      "Chi tiết đặt trước không có món ăn hoặc combo hợp lệ."
    );
  }

  // Kiểm tra định mức phải là số dương hợp lệ.
  for (const row of rows) {
    if (
      !Number.isFinite(row.so_luong) ||
      row.so_luong <= 0
    ) {
      throw new Error(
        `Định mức nguyên liệu của món "${item.ten_mon}" không hợp lệ.`
      );
    }
  }

  // Gộp các nguyên liệu trùng nhau.
  const map = new Map();

  for (const row of rows) {
    const id = Number(row.nguyen_lieu_id);
    const current = map.get(id);

    if (current) {
      current.so_luong = Number(
        (current.so_luong + row.so_luong).toFixed(3)
      );
    } else {
      map.set(id, { ...row });
    }
  }

  return [...map.values()].sort(
    (a, b) => a.nguyen_lieu_id - b.nguyen_lieu_id
  );
}

// =====================================================
// 9. TẠO PHIẾU XUẤT KHO CHO MÓN ĐẶT TRƯỚC
// TỰ ĐỘNG PHÂN BỔ LÔ THEO FEFO
// =====================================================

// 9.1. Tạo phiếu xuất và phân bổ nguyên liệu theo lô nhập
async function taoPhieuXuatDatTruoc(conn, item, nhanVienId) {
  if (
    !Number.isInteger(Number(nhanVienId)) ||
    Number(nhanVienId) < 1
  ) {
    throw new Error(
      "Không xác định được nhân viên thực hiện chế biến."
    );
  }

  // Kiểm tra phiếu xuất đã tồn tại để tránh trừ kho hai lần.
  const [existing] = await conn.query(
    `SELECT id
     FROM phieu_xuat_kho
     WHERE chi_tiet_dat_ban_id = ?
     LIMIT 1`,
    [item.id]
  );

  if (existing.length) return [];

  const nguyenLieuXuat = await layDinhMucDatTruoc(conn, item);

  if (!nguyenLieuXuat.length) {
    throw new Error(
      `Không có nguyên liệu để xuất cho món "${item.ten_mon}".`
    );
  }

  const tonTruoc = new Map();
  const loTheoNguyenLieu = new Map();

  // 9.1.1. Khóa nguyên liệu và kiểm tra tồn kho.
  for (const nl of nguyenLieuXuat) {
    const [rows] = await conn.query(
      `SELECT
          id,
          ten,
          don_vi,
          so_luong_ton,
          ton_toi_thieu,
          trang_thai
       FROM nguyen_lieu
       WHERE id = ?
       FOR UPDATE`,
      [nl.nguyen_lieu_id]
    );

    if (
      !rows.length ||
      rows[0].trang_thai !== "hoat_dong"
    ) {
      throw new Error(
        `Nguyên liệu "${nl.nguyen_lieu_ten}" không tồn tại hoặc đã ngừng hoạt động.`
      );
    }

    const nguyenLieu = rows[0];
    const tonHienTai = Number(nguyenLieu.so_luong_ton);

    if (tonHienTai < nl.so_luong) {
      throw new Error(
        `Không đủ tồn kho nguyên liệu "${nguyenLieu.ten}". ` +
        `Cần ${nl.so_luong} ${nguyenLieu.don_vi}, ` +
        `hiện còn ${tonHienTai} ${nguyenLieu.don_vi}.`
      );
    }

    tonTruoc.set(Number(nl.nguyen_lieu_id), {
      ton: tonHienTai,
      ten: nguyenLieu.ten,
      don_vi: nguyenLieu.don_vi,
      min: Number(nguyenLieu.ton_toi_thieu),
    });

    // 9.1.2. Lấy và khóa các lô còn hàng, ưu tiên hạn gần nhất.
    const [lots] = await conn.query(
      `SELECT
          id,
          so_luong_con,
          han_su_dung
       FROM chi_tiet_phieu_nhap
       WHERE nguyen_lieu_id = ?
         AND so_luong_con > 0
         AND (
           han_su_dung IS NULL
           OR han_su_dung >= CURDATE()
         )
       ORDER BY
         han_su_dung IS NULL,
         han_su_dung ASC,
         id ASC
       FOR UPDATE`,
      [nl.nguyen_lieu_id]
    );

    loTheoNguyenLieu.set(
      Number(nl.nguyen_lieu_id),
      lots.map((lot) => ({
        id: Number(lot.id),
        con: Number(lot.so_luong_con),
      }))
    );
  }

  // 9.1.3. Tạo phiếu xuất kho.
  const [header] = await conn.query(
    `INSERT INTO phieu_xuat_kho
      (
        ma_phieu,
        nhan_vien_id,
        ly_do,
        ghi_chu,
        chi_tiet_dat_ban_id
      )
     VALUES (?, ?, 'che_bien', ?, ?)`,
    [
      genCode("PX"),
      Number(nhanVienId),
      `Chế biến trước ${item.so_luong} phần ${item.ten_mon} (đặt bàn ${item.dat_ban_id})`,
      item.id,
    ]
  );

  const phieuXuatId = header.insertId;

  // 9.1.4. Phân bổ số lượng xuất vào từng lô.
  // Mỗi dòng lưu chi_tiet_nhap_id để truy xuất mã lô.
  const chiTietXuat = [];

  for (const nl of nguyenLieuXuat) {
    let canXuat = Number(nl.so_luong);

    const lots =
      loTheoNguyenLieu.get(Number(nl.nguyen_lieu_id)) || [];

    for (const lot of lots) {
      if (canXuat <= 0) break;
      if (lot.con <= 0) continue;

      const lay = Number(
        Math.min(lot.con, canXuat).toFixed(3)
      );

      if (lay <= 0) continue;

      chiTietXuat.push([
        phieuXuatId,
        Number(nl.nguyen_lieu_id),
        lot.id,
        lay,
      ]);

      // Cập nhật số lượng còn trong bộ nhớ để tránh phân bổ trùng.
      lot.con = Number((lot.con - lay).toFixed(3));
      canXuat = Number((canXuat - lay).toFixed(3));
    }

    if (canXuat > 0) {
      throw new Error(
        `Không đủ nguyên liệu còn hạn "${nl.nguyen_lieu_ten}". ` +
        `Còn thiếu ${canXuat}. Vui lòng kiểm tra các lô nhập.`
      );
    }
  }

  // 9.1.5. Ghi chi tiết xuất kèm ID lô nhập.
  // Trigger trg_ct_xuat_sau_them tự trừ tồn kho và số lượng còn của lô.
  if (chiTietXuat.length) {
    await conn.query(
      `INSERT INTO chi_tiet_phieu_xuat
        (
          phieu_xuat_id,
          nguyen_lieu_id,
          chi_tiet_nhap_id,
          so_luong
        )
       VALUES ?`,
      [chiTietXuat]
    );
  }

  // 9.1.6. Đọc tồn kho sau khi trigger đã cập nhật.
  const warnings = [];

  for (const nl of nguyenLieuXuat) {
    const [afterRows] = await conn.query(
      `SELECT
          id,
          ten,
          don_vi,
          so_luong_ton,
          ton_toi_thieu
       FROM nguyen_lieu
       WHERE id = ?`,
      [nl.nguyen_lieu_id]
    );

    if (!afterRows.length) continue;

    const after = afterRows[0];
    const before = tonTruoc.get(Number(nl.nguyen_lieu_id));
    const stockAfter = Number(after.so_luong_ton);
    const minimum = Number(after.ton_toi_thieu);

    // Ghi nhận nguyên liệu vừa chạm ngưỡng tồn tối thiểu.
    if (
      before &&
      before.ton > minimum &&
      stockAfter <= minimum
    ) {
      warnings.push({
        id: after.id,
        ten: after.ten,
        don_vi: after.don_vi,
        ton_kho: stockAfter,
        ton_toi_thieu: minimum,
      });
    }
  }

  return warnings;
}

// =====================================================
// 10. LẤY DANH SÁCH MÓN ĐẶT TRƯỚC CHO MÀN HÌNH BẾP
// =====================================================

// 10.1. Lấy danh sách đặt bàn và nhóm các món theo đơn
async function getBookingKitchenItems() {
  const [rows] = await db.query(
    `SELECT
       d.id AS dat_ban_id,
       d.ma_dat_ban,
       d.ten_khach,
       d.so_dien_thoai,
       d.thoi_gian_dat,
       d.so_nguoi,
       d.ghi_chu,
       d.trang_thai AS trang_thai_dat_ban,

       b.ma_ban,
       kv.ten AS ten_khu_vuc,

       ct.id AS chi_tiet_dat_ban_id,
       ct.mon_an_id,
       ct.combo_id,
       ct.ten_mon,
       ct.so_luong,
       ct.don_gia,
       ct.trang_thai,
       ct.gio_bat_dau_che_bien,
       ct.gio_hoan_thanh

     FROM dat_ban d

     JOIN chi_tiet_dat_ban ct
       ON ct.dat_ban_id = d.id

     LEFT JOIN ban_an b
       ON b.id = d.ban_id

     LEFT JOIN khu_vuc kv
       ON kv.id = d.khu_vuc_id

     WHERE d.trang_thai IN ('da_xac_nhan', 'hoan_thanh')
       AND ct.trang_thai IN (
         'cho_che_bien',
         'dang_che_bien',
         'hoan_thanh'
       )
       AND NOT EXISTS (
         SELECT 1
         FROM chi_tiet_goi_mon ctgm
         WHERE ctgm.chi_tiet_dat_ban_id = ct.id
       )

     ORDER BY d.thoi_gian_dat ASC, ct.id ASC`
  );

  // Nhóm các món theo mã đặt bàn.
  const map = new Map();

  for (const row of rows) {
    const bookingId = Number(row.dat_ban_id);

    if (!map.has(bookingId)) {
      map.set(bookingId, {
        id: bookingId,
        ma_dat_ban: row.ma_dat_ban,
        ten_khach: row.ten_khach,
        so_dien_thoai: row.so_dien_thoai,
        thoi_gian_dat: row.thoi_gian_dat,
        so_nguoi: row.so_nguoi,
        ghi_chu: row.ghi_chu,
        trang_thai: row.trang_thai_dat_ban,
        ma_ban: row.ma_ban,
        ten_khu_vuc: row.ten_khu_vuc,
        chi_tiet: [],
      });
    }

    // Thêm món vào danh sách chi tiết của đơn đặt bàn.
    map.get(bookingId).chi_tiet.push({
      id: Number(row.chi_tiet_dat_ban_id),
      chi_tiet_dat_ban_id: Number(row.chi_tiet_dat_ban_id),
      mon_an_id: row.mon_an_id,
      combo_id: row.combo_id,
      ten_mon: row.ten_mon,
      so_luong: Number(row.so_luong),
      don_gia: Number(row.don_gia),
      trang_thai: row.trang_thai,
      gio_bat_dau_che_bien: row.gio_bat_dau_che_bien,
      gio_hoan_thanh: row.gio_hoan_thanh,
    });
  }

  return [...map.values()];
}

// =====================================================
// 11. CẬP NHẬT TRẠNG THÁI MÓN ĐẶT TRƯỚC TẠI BẾP
// =====================================================

// 11.1. Cập nhật trạng thái và xử lý xuất nguyên liệu
async function updateBookingKitchenStatus(
  id,
  trangThai,
  nhanVienId = null
) {
  if (
    ![
      TRANG_THAI_DAT_TRUOC.DANG,
      TRANG_THAI_DAT_TRUOC.XONG,
      TRANG_THAI_DAT_TRUOC.DA_PHUC_VU,
    ].includes(trangThai)
  ) {
    throw new Error(
      "Trạng thái món đặt trước không hợp lệ."
    );
  }

  const conn = await db.getConnection();
  let warnings = [];

  try {
    await conn.beginTransaction();

    // Lấy thông tin món đặt trước và khóa dòng dữ liệu.
    const [rows] = await conn.query(
      `SELECT
          ct.*,
          d.trang_thai AS trang_thai_dat_ban
       FROM chi_tiet_dat_ban ct
       JOIN dat_ban d ON d.id = ct.dat_ban_id
       WHERE ct.id = ?
       FOR UPDATE`,
      [id]
    );

    if (!rows.length) {
      throw new Error("Không tìm thấy món đặt trước.");
    }

    const item = rows[0];

    // Chỉ xử lý món thuộc đơn đặt bàn đã được xác nhận.
    if (
      !["da_xac_nhan", "hoan_thanh"].includes(
        item.trang_thai_dat_ban
      )
    ) {
      throw new Error(
        "Chỉ được chế biến món sau khi đơn đặt bàn đã được xác nhận."
      );
    }

    if (
      item.trang_thai ===
      TRANG_THAI_DAT_TRUOC.DA_CHUYEN
    ) {
      throw new Error(
        "Món đã được chuyển vào đơn gọi món tại bàn."
      );
    }

    if (
      item.trang_thai ===
      TRANG_THAI_DAT_TRUOC.DA_HUY
    ) {
      throw new Error("Món đặt trước đã bị hủy.");
    }

    // 11.1.1. Bắt đầu chế biến món đặt trước.
    if (trangThai === TRANG_THAI_DAT_TRUOC.DANG) {
      const employeeId = Number(nhanVienId);

      if (
        !Number.isInteger(employeeId) ||
        employeeId < 1
      ) {
        throw new Error(
          "Không xác định được nhân viên bếp đang đăng nhập."
        );
      }

      if (
        ![
          TRANG_THAI_DAT_TRUOC.CHO,
          TRANG_THAI_DAT_TRUOC.DANG,
        ].includes(item.trang_thai)
      ) {
        throw new Error(
          "Chỉ món đang chờ mới có thể bắt đầu chế biến."
        );
      }

      // Kiểm tra nhân viên tồn tại.
      const [employees] = await conn.query(
        `SELECT id
         FROM nhan_vien
         WHERE id = ?
         LIMIT 1`,
        [employeeId]
      );

      if (!employees.length) {
        throw new Error(
          "Nhân viên bếp không tồn tại."
        );
      }

      // Tạo phiếu xuất kho nếu chưa tồn tại.
      warnings = await taoPhieuXuatDatTruoc(
        conn,
        item,
        employeeId
      );

      // Ghi nhận đầu bếp ngay khi bắt đầu chế biến.
      await conn.query(
        `UPDATE chi_tiet_dat_ban
         SET
           trang_thai = 'dang_che_bien',
           dau_bep_id = COALESCE(dau_bep_id, ?),
           gio_bat_dau_che_bien = COALESCE(
             gio_bat_dau_che_bien,
             NOW()
           )
         WHERE id = ?`,
        [employeeId, id]
      );
    }

    // 11.1.2. Hoàn thành chế biến.
    else if (trangThai === TRANG_THAI_DAT_TRUOC.XONG) {
      if (
        item.trang_thai ===
        TRANG_THAI_DAT_TRUOC.XONG
      ) {
        await conn.commit();

        return {
          id: Number(id),
          trang_thai: TRANG_THAI_DAT_TRUOC.XONG,
          already_done: true,
        };
      }

      if (
        item.trang_thai !==
        TRANG_THAI_DAT_TRUOC.DANG
      ) {
        throw new Error(
          "Món phải ở trạng thái Đang chế biến trước khi hoàn thành."
        );
      }

      await conn.query(
        `UPDATE chi_tiet_dat_ban
         SET
           trang_thai = 'hoan_thanh',
           gio_hoan_thanh = COALESCE(
             gio_hoan_thanh,
             NOW()
           )
         WHERE id = ?`,
        [id]
      );
    }

    // 11.1.3. Xác nhận món đã được phục vụ.
    else if (
      trangThai === TRANG_THAI_DAT_TRUOC.DA_PHUC_VU
    ) {
      if (
        item.trang_thai ===
        TRANG_THAI_DAT_TRUOC.DA_PHUC_VU
      ) {
        await conn.commit();

        return {
          id: Number(id),
          trang_thai: TRANG_THAI_DAT_TRUOC.DA_PHUC_VU,
          already_done: true,
        };
      }

      if (
        item.trang_thai !==
        TRANG_THAI_DAT_TRUOC.XONG
      ) {
        throw new Error(
          "Chỉ món đã hoàn thành chế biến mới được xác nhận đã phục vụ."
        );
      }

      await conn.query(
        `UPDATE chi_tiet_dat_ban
         SET trang_thai = 'da_phuc_vu'
         WHERE id = ?`,
        [id]
      );
    }

    await conn.commit();

    // Tạo thông báo sau khi giao dịch đã commit.
    for (const nl of warnings) {
      try {
        await thongBaoModel.createIfEnabled({
          tieu_de: "Nguyên liệu sắp hết",
          noi_dung:
            `Nguyên liệu "${nl.ten}" hiện còn ${nl.ton_kho} ${nl.don_vi}, ` +
            `mức tồn tối thiểu là ${nl.ton_toi_thieu} ${nl.don_vi}.`,
          loai: "nguyen_lieu_sap_het",
          tham_chieu_id: nl.id,
        });
      } catch (error) {
        console.error(
          "Lỗi tạo thông báo nguyên liệu đặt trước:",
          error
        );
      }
    }

    return {
      id: Number(id),
      trang_thai: trangThai,
    };
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}

// =====================================================
// 12. CHUẨN BỊ DỮ LIỆU MÓN ĐẶT TRƯỚC ĐỂ CHUYỂN VÀO ĐƠN
// =====================================================

// 12.1. Kiểm tra và lấy thông tin nguồn đặt trước
async function layNguonDatTruocDeChuyen(
  conn,
  orderId,
  preorderDetailId
) {
  const [orders] = await conn.query(
    `SELECT id, dat_ban_id, trang_thai
     FROM don_goi_mon
     WHERE id = ?
     FOR UPDATE`,
    [orderId]
  );

  if (
    !orders.length ||
    orders[0].trang_thai !== "dang_mo"
  ) {
    throw new Error(
      "Đơn gọi món không tồn tại hoặc đã đóng."
    );
  }

  const [items] = await conn.query(
    `SELECT
        ct.*,
        d.trang_thai AS trang_thai_dat_ban
     FROM chi_tiet_dat_ban ct
     JOIN dat_ban d ON d.id = ct.dat_ban_id
     WHERE ct.id = ?
     FOR UPDATE`,
    [preorderDetailId]
  );

  if (!items.length) {
    throw new Error("Không tìm thấy dòng món đặt trước.");
  }

  const source = items[0];

  // Kiểm tra đơn gọi món có thuộc đúng đơn đặt bàn hay không.
  if (
    Number(orders[0].dat_ban_id) !==
    Number(source.dat_ban_id)
  ) {
    throw new Error(
      "Đơn gọi món chưa được liên kết với đúng đơn đặt bàn."
    );
  }

  // Kiểm tra trạng thái đơn đặt bàn.
  if (
    !["da_xac_nhan", "hoan_thanh"].includes(
      source.trang_thai_dat_ban
    )
  ) {
    throw new Error(
      "Đơn đặt bàn chưa xác nhận hoặc đã bị hủy."
    );
  }

  // Không cho phép chuyển món đã hủy hoặc đã chuyển trước đó.
  if (
    [
      TRANG_THAI_DAT_TRUOC.DA_HUY,
      TRANG_THAI_DAT_TRUOC.DA_CHUYEN,
    ].includes(source.trang_thai)
  ) {
    throw new Error(
      "Món đặt trước đã bị hủy hoặc đã được chuyển vào đơn gọi món."
    );
  }

  // Kiểm tra món đã được liên kết với đơn gọi món chưa.
  const [linked] = await conn.query(
    `SELECT id
     FROM chi_tiet_goi_mon
     WHERE chi_tiet_dat_ban_id = ?
     LIMIT 1`,
    [preorderDetailId]
  );

  if (linked.length) {
    throw new Error(
      "Món đặt trước đã được thêm vào đơn gọi món trước đó."
    );
  }

  // Kiểm tra phiếu xuất kho để xác định trạng thái cần chuyển.
  const [issues] = await conn.query(
    `SELECT id
     FROM phieu_xuat_kho
     WHERE chi_tiet_dat_ban_id = ?
     LIMIT 1`,
    [preorderDetailId]
  );

  let copiedStatus =
    source.trang_thai || TRANG_THAI_DAT_TRUOC.CHO;

  if (
    issues.length &&
    copiedStatus === TRANG_THAI_DAT_TRUOC.CHO
  ) {
    copiedStatus = TRANG_THAI_DAT_TRUOC.DANG;
  }

  if (
    [
      TRANG_THAI_DAT_TRUOC.DANG,
      TRANG_THAI_DAT_TRUOC.XONG,
    ].includes(copiedStatus) &&
    !issues.length
  ) {
    throw new Error(
      "Món được đánh dấu đã chế biến nhưng chưa có phiếu xuất kho. " +
      "Vui lòng kiểm tra dữ liệu trước khi chuyển đơn."
    );
  }

  return {
    source,
    order: orders[0],
    copiedStatus,
  };
}

// =====================================================
// 13. CHUYỂN MÓN ĐẶT TRƯỚC VÀO ĐƠN GỌI MÓN
// =====================================================

// 13.1. Thêm món ăn đặt trước vào đơn gọi món
async function addPreorderDishToOrder(orderId, data) {
  const conn = await db.getConnection();

  try {
    await conn.beginTransaction();

    const preorderId = Number(
      data.chi_tiet_dat_ban_id
    );

    const { source, copiedStatus } =
      await layNguonDatTruocDeChuyen(
        conn,
        orderId,
        preorderId
      );

    if (!source.mon_an_id || source.combo_id) {
      throw new Error(
        "Dòng đặt trước này là combo, hãy dùng API thêm combo."
      );
    }

    const [result] = await conn.query(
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
       VALUES (?, ?, NULL, ?, ?, ?, ?, NOW())`,
      [
        orderId,
        source.mon_an_id,
        preorderId,
        source.so_luong,
        source.don_gia,
        copiedStatus,
      ]
    );

    // Chuyển trạng thái món đặt trước sau khi thêm vào đơn gọi món.
    if (
      !String(source.trang_thai || "").trim() ||
      source.trang_thai === TRANG_THAI_DAT_TRUOC.CHO
    ) {
      await conn.query(
        `UPDATE chi_tiet_dat_ban
         SET trang_thai = 'da_chuyen_don'
         WHERE id = ?`,
        [preorderId]
      );
    }

    await conn.commit();

    return result.insertId;
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}

// 13.2. Thêm combo đặt trước vào đơn gọi món
async function addPreorderComboToOrder(orderId, data) {
  const conn = await db.getConnection();

  try {
    await conn.beginTransaction();

    const preorderId = Number(
      data.chi_tiet_dat_ban_id
    );

    const { source, copiedStatus } =
      await layNguonDatTruocDeChuyen(
        conn,
        orderId,
        preorderId
      );

    if (!source.combo_id || source.mon_an_id) {
      throw new Error(
        "Dòng đặt trước này không phải combo."
      );
    }

    // Lấy danh sách món thành phần của combo.
    const [components] = await conn.query(
      `SELECT
          cc.mon_an_id,
          cc.so_luong,
          m.trang_thai
       FROM chi_tiet_combo cc
       JOIN mon_an m ON m.id = cc.mon_an_id
       WHERE cc.combo_id = ?`,
      [source.combo_id]
    );

    if (!components.length) {
      throw new Error(
        "Combo đặt trước không có món thành phần."
      );
    }

    if (
      components.some(
        (x) => x.trang_thai !== "dang_ban"
      )
    ) {
      throw new Error(
        "Combo có món thành phần đã ngừng bán."
      );
    }

    // Tạo các dòng món thành phần tương ứng với số lượng combo.
    const soLuongCombo = Number(source.so_luong);

    const values = components.map(
      (component, index) => [
        orderId,
        component.mon_an_id,
        source.combo_id,
        preorderId,
        Number(component.so_luong) * soLuongCombo,
        index === 0 ? Number(source.don_gia) : 0,
        copiedStatus,
        new Date(),
      ]
    );

    await conn.query(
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
       VALUES ?`,
      [values]
    );

    // Đánh dấu món đặt trước đã được chuyển vào đơn gọi món.
    const currentStatus = String(
      source.trang_thai || ""
    ).trim();

    if (
      currentStatus === "" ||
      currentStatus === TRANG_THAI_DAT_TRUOC.CHO
    ) {
      await conn.query(
        `UPDATE chi_tiet_dat_ban
         SET trang_thai = ?
         WHERE id = ?`,
        [
          TRANG_THAI_DAT_TRUOC.DA_CHUYEN,
          preorderId,
        ]
      );
    }

    await conn.commit();

    return {
      combo_id: source.combo_id,
      chi_tiet_dat_ban_id: preorderId,
      so_mon: values.length,
    };
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}

// =====================================================
// 14. EXPORT
// =====================================================

module.exports = {
  addItem,
  updateItem,
  deleteItem,
  sendToKitchen,
  updateKitchenStatus,
  addCombo,
  getKitchenItems,
  updateOrderNote,
  getBookingKitchenItems,
  updateBookingKitchenStatus,
};