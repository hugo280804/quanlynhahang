
const db = require("../config/database");
const hoaDonModel = require("./hoaDonModel");
const { genCode } = require("../utils/helpers");
const thongBaoModel = require("./thongBaoModel");

// =====================================================
// THÊM MÓN VÀO ĐƠN
// =====================================================
async function addItem(orderId, data) {
  if (data?.chi_tiet_dat_ban_id) {
  return addPreorderDishToOrder(orderId, data);
}
  const { mon_an_id, so_luong = 1, ghi_chu = "" } = data;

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
      (don_goi_mon_id, mon_an_id, so_luong, don_gia, ghi_chu, trang_thai)
     VALUES (?, ?, ?, ?, ?, 'chua_gui')`,
    [orderId, mon_an_id, Number(so_luong), dishes[0].gia, ghi_chu]
  );

  return result.insertId;
}

// =====================================================
// CẬP NHẬT MÓN
// =====================================================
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

  const ghi_chu =
    data.ghi_chu === undefined
      ? items[0].ghi_chu
      : data.ghi_chu;

  if (!Number.isInteger(so_luong) || so_luong < 1) {
    throw new Error("Số lượng phải là số nguyên lớn hơn 0.");
  }

  await db.query(
    `UPDATE chi_tiet_goi_mon
     SET so_luong = ?, ghi_chu = ?
     WHERE id = ?`,
    [so_luong, ghi_chu, id]
  );

  return { id, so_luong, ghi_chu };
}

// =====================================================
// XÓA MÓN
// =====================================================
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
// GỬI MÓN XUỐNG BẾP
// =====================================================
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

// =====================================================
// CẬP NHẬT TRẠNG THÁI MÓN BẾP
// TỰ ĐỘNG TRỪ NGUYÊN LIỆU VÀ TẠO THÔNG BÁO
// =====================================================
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

  // Danh sách nguyên liệu vừa chuyển xuống dưới mức tối thiểu.
  const danhSachCanhBao = [];

  try {
    await conn.beginTransaction();

    // Khóa chi tiết món để tránh hai yêu cầu cùng trừ kho.
    const [items] = await conn.query(
      `SELECT
          ct.id,
          ct.mon_an_id,
          ct.so_luong,
          ct.trang_thai,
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

    // Nếu đã ở trạng thái yêu cầu thì không xử lý lại.
    if (mon.trang_thai === trang_thai) {
      await conn.commit();
      return true;
    }

    // Chỉ trừ kho khi chuyển từ chờ chế biến sang đang chế biến.
    const batDauCheBien =
      mon.trang_thai === "cho_che_bien" &&
      trang_thai === "dang_che_bien";

    if (batDauCheBien) {
      // Kiểm tra món đã có phiếu xuất chế biến chưa.
      const [existing] = await conn.query(
        `SELECT id
         FROM phieu_xuat_kho
         WHERE chi_tiet_goi_mon_id = ?
         LIMIT 1`,
        [id]
      );

      if (!existing.length) {
        // Lấy định mức nguyên liệu của món.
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

        // Gộp nguyên liệu trùng nhau.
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

          const current = nguyenLieuMap.get(
            Number(dm.nguyen_lieu_id)
          );

          if (current) {
            current.so_luong = Number(
              (current.so_luong + soLuongCan).toFixed(3)
            );
          } else {
            nguyenLieuMap.set(Number(dm.nguyen_lieu_id), {
              nguyen_lieu_id: Number(dm.nguyen_lieu_id),
              so_luong: soLuongCan,
            });
          }
        }

        const nguyenLieuXuat = [...nguyenLieuMap.values()].sort(
          (a, b) =>
            Number(a.nguyen_lieu_id) -
            Number(b.nguyen_lieu_id)
        );

        // Khóa nguyên liệu theo thứ tự ID để hạn chế deadlock.
        const tonKhoTruoc = new Map();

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
          const tonHienTai = Number(
            nguyenLieu.so_luong_ton
          );

          if (tonHienTai < nl.so_luong) {
            throw new Error(
              `Không đủ tồn kho nguyên liệu "${nguyenLieu.ten}". ` +
              `Cần ${nl.so_luong}, hiện còn ${tonHienTai}.`
            );
          }

          tonKhoTruoc.set(Number(nl.nguyen_lieu_id), {
            ten: nguyenLieu.ten,
            ton_truoc: tonHienTai,
          });
        }

        // Tạo phiếu xuất chế biến.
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
            nhan_vien_id,
            `Chế biến ${soPhan} phần ${mon.ten_mon}`,
            id,
          ]
        );

        const phieuXuatId = header.insertId;

        // Trigger trg_ct_xuat_sau_them tự động trừ tồn kho.
        await conn.query(
          `INSERT INTO chi_tiet_phieu_xuat
            (phieu_xuat_id, nguyen_lieu_id, so_luong)
           VALUES ?`,
          [
            nguyenLieuXuat.map((nl) => [
              phieuXuatId,
              nl.nguyen_lieu_id,
              nl.so_luong,
            ]),
          ]
        );

        // Đọc tồn kho sau khi trigger đã trừ nguyên liệu.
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
          const truoc = tonKhoTruoc.get(
            Number(nl.nguyen_lieu_id)
          );

          const tonSau = Number(sau.so_luong_ton);
          const tonToiThieu = Number(sau.ton_toi_thieu);

          // Chỉ cảnh báo khi vừa chuyển từ trên ngưỡng xuống dưới ngưỡng.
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

    // Cập nhật trạng thái món trong cùng transaction.
    await conn.query(
      `UPDATE chi_tiet_goi_mon
       SET trang_thai = ?
       WHERE id = ?`,
      [trang_thai, id]
    );

    await conn.commit();

    // Tạo thông báo sau khi transaction thành công.
    // Lỗi thông báo không làm ảnh hưởng việc cập nhật trạng thái bếp.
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
// THÊM COMBO VÀO ĐƠN
// =====================================================
async function addCombo(orderId, data) {
  if (data?.chi_tiet_dat_ban_id) {
  return addPreorderComboToOrder(orderId, data);
}
  const {
    combo_id,
    so_luong = 1,
    ghi_chu = "",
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

    // Dòng đầu mang giá combo, các dòng sau giá 0.
    for (let i = 0; i < items.length; i++) {
      await conn.query(
        `INSERT INTO chi_tiet_goi_mon
          (
            don_goi_mon_id,
            mon_an_id,
            combo_id,
            so_luong,
            don_gia,
            ghi_chu,
            trang_thai
          )
         VALUES (?, ?, ?, ?, ?, ?, 'chua_gui')`,
        [
          orderId,
          items[i].mon_an_id,
          combos[0].id,
          items[i].so_luong * qty,
          i === 0
            ? Number(combos[0].gia) / qty
            : 0,
          ghi_chu,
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
// LẤY DANH SÁCH MÓN CHO BẾP
// =====================================================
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
      ct.dot_gui_bep,

      d.ma_don,
      d.ban_id,
      d.ghi_chu AS ghi_chu_don_hang,
      d.trang_thai AS trang_thai_don,
      d.gio_mo,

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
    LEFT JOIN ban_an b
      ON b.id = d.ban_id
    LEFT JOIN khu_vuc kv
      ON kv.id = b.khu_vuc_id

    WHERE d.trang_thai = 'dang_mo'
      AND ct.trang_thai IN (
        'cho_che_bien',
        'dang_che_bien',
        'hoan_thanh'
      )

    ORDER BY
      CASE ct.trang_thai
        WHEN 'cho_che_bien' THEN 1
        WHEN 'dang_che_bien' THEN 2
        WHEN 'hoan_thanh' THEN 3
        ELSE 4
      END,
      ct.gio_chuyen_bep ASC,
      ct.id ASC
  `);

  return rows;
}

// =====================================================
// CẬP NHẬT GHI CHÚ ĐƠN HÀNG
// =====================================================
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
const TRANG_THAI_DAT_TRUOC = {
  CHO: "cho_che_bien",
  DANG: "dang_che_bien",
  XONG: "hoan_thanh",
  DA_PHUC_VU: "da_phuc_vu",
  DA_HUY: "da_huy",
  DA_CHUYEN: "da_chuyen_don",
};
// Lấy định mức nguyên liệu cho một dòng đặt trước (món lẻ hoặc combo).
async function layDinhMucDatTruoc(conn, item) {
  const soPhan = Number(item.so_luong);
  if (!Number.isInteger(soPhan) || soPhan < 1) {
    throw new Error("Số lượng món đặt trước không hợp lệ.");
  }

  let rows = [];

  if (item.mon_an_id) {
    const [recipe] = await conn.query(
      `SELECT dm.nguyen_lieu_id,
              dm.so_luong AS dinh_muc,
              nl.ten AS nguyen_lieu_ten
       FROM dinh_muc_mon dm
       LEFT JOIN nguyen_lieu nl ON nl.id = dm.nguyen_lieu_id
       WHERE dm.mon_an_id = ?
       ORDER BY dm.nguyen_lieu_id`,
      [item.mon_an_id]
    );

    if (!recipe.length) {
      throw new Error(`Món "${item.ten_mon}" chưa có định mức nguyên liệu.`);
    }

    if (recipe.some((r) => !r.nguyen_lieu_ten)) {
      throw new Error(`Định mức món "${item.ten_mon}" có nguyên liệu không tồn tại.`);
    }

    rows = recipe.map((r) => ({
      nguyen_lieu_id: Number(r.nguyen_lieu_id),
      so_luong: Number((Number(r.dinh_muc) * soPhan).toFixed(3)),
      nguyen_lieu_ten: r.nguyen_lieu_ten,
    }));
  } else if (item.combo_id) {
    const [components] = await conn.query(
      `SELECT cc.mon_an_id, cc.so_luong, m.ten
       FROM chi_tiet_combo cc
       JOIN mon_an m ON m.id = cc.mon_an_id
       WHERE cc.combo_id = ?`,
      [item.combo_id]
    );

    if (!components.length) {
      throw new Error(`Combo "${item.ten_mon}" chưa có món thành phần.`);
    }

    const [missing] = await conn.query(
      `SELECT m.ten
       FROM chi_tiet_combo cc
       JOIN mon_an m ON m.id = cc.mon_an_id
       WHERE cc.combo_id = ?
         AND NOT EXISTS (
           SELECT 1 FROM dinh_muc_mon dm WHERE dm.mon_an_id = cc.mon_an_id
         )`,
      [item.combo_id]
    );

    if (missing.length) {
      throw new Error(
        `Combo "${item.ten_mon}" có món chưa khai báo định mức: ${missing.map((x) => x.ten).join(", ")}.`
      );
    }

    const [recipe] = await conn.query(
      `SELECT dm.nguyen_lieu_id,
              SUM(dm.so_luong * cc.so_luong) AS dinh_muc_combo,
              nl.ten AS nguyen_lieu_ten
       FROM chi_tiet_combo cc
       JOIN dinh_muc_mon dm ON dm.mon_an_id = cc.mon_an_id
       LEFT JOIN nguyen_lieu nl ON nl.id = dm.nguyen_lieu_id
       WHERE cc.combo_id = ?
       GROUP BY dm.nguyen_lieu_id, nl.ten
       ORDER BY dm.nguyen_lieu_id`,
      [item.combo_id]
    );

    if (!recipe.length || recipe.some((r) => !r.nguyen_lieu_ten)) {
      throw new Error(`Không lấy được đầy đủ định mức nguyên liệu của combo "${item.ten_mon}".`);
    }

    rows = recipe.map((r) => ({
      nguyen_lieu_id: Number(r.nguyen_lieu_id),
      so_luong: Number((Number(r.dinh_muc_combo) * soPhan).toFixed(3)),
      nguyen_lieu_ten: r.nguyen_lieu_ten,
    }));
  } else {
    throw new Error("Chi tiết đặt trước không có món ăn hoặc combo hợp lệ.");
  }

  // Chặn định mức 0/âm/không phải số trước khi tạo phiếu xuất.
  for (const row of rows) {
    if (!Number.isFinite(row.so_luong) || row.so_luong <= 0) {
      throw new Error(`Định mức nguyên liệu của món \"${item.ten_mon}\" không hợp lệ.`);
    }
  }

  // Gộp nguyên liệu trùng nhau để mỗi nguyên liệu chỉ có một dòng xuất.
  const map = new Map();
  for (const row of rows) {
    const id = Number(row.nguyen_lieu_id);
    const current = map.get(id);
    if (current) {
      current.so_luong = Number((current.so_luong + row.so_luong).toFixed(3));
    } else {
      map.set(id, { ...row });
    }
  }
  return [...map.values()].sort((a, b) => a.nguyen_lieu_id - b.nguyen_lieu_id);
}

// Ghi phiếu xuất theo chi_tiet_dat_ban_id. UNIQUE KEY ở phieu_xuat_kho
// cộng với khóa FOR UPDATE trên chi tiết đặt bàn ngăn xuất kho hai lần.
async function taoPhieuXuatDatTruoc(conn, item, nhanVienId) {
  if (!Number.isInteger(Number(nhanVienId)) || Number(nhanVienId) < 1) {
    throw new Error("Không xác định được nhân viên thực hiện chế biến.");
  }

  const [existing] = await conn.query(
    `SELECT id FROM phieu_xuat_kho
     WHERE chi_tiet_dat_ban_id = ?
     LIMIT 1`,
    [item.id]
  );
  if (existing.length) return [];

  const nguyenLieuXuat = await layDinhMucDatTruoc(conn, item);
  if (!nguyenLieuXuat.length) {
    throw new Error(`Không có nguyên liệu để xuất cho món "${item.ten_mon}".`);
  }

  const tonTruoc = new Map();

  // Khóa tồn kho theo thứ tự ID, kiểm tra đủ tất cả trước khi tạo phiếu.
  for (const nl of nguyenLieuXuat) {
    const [rows] = await conn.query(
      `SELECT id, ten, don_vi, so_luong_ton, ton_toi_thieu, trang_thai
       FROM nguyen_lieu
       WHERE id = ?
       FOR UPDATE`,
      [nl.nguyen_lieu_id]
    );

    if (!rows.length || rows[0].trang_thai !== "hoat_dong") {
      throw new Error(`Nguyên liệu "${nl.nguyen_lieu_ten}" không tồn tại hoặc đã ngừng hoạt động.`);
    }

    const stock = Number(rows[0].so_luong_ton);
    if (stock < nl.so_luong) {
      throw new Error(
        `Không đủ tồn kho nguyên liệu "${rows[0].ten}". Cần ${nl.so_luong} ${rows[0].don_vi}, hiện còn ${stock} ${rows[0].don_vi}.`
      );
    }

    tonTruoc.set(nl.nguyen_lieu_id, {
      ton: stock,
      ten: rows[0].ten,
      don_vi: rows[0].don_vi,
      min: Number(rows[0].ton_toi_thieu),
    });
  }

  const [header] = await conn.query(
    `INSERT INTO phieu_xuat_kho
      (ma_phieu, nhan_vien_id, ly_do, ghi_chu, chi_tiet_dat_ban_id)
     VALUES (?, ?, 'che_bien', ?, ?)`,
    [
      genCode("PX"),
      Number(nhanVienId),
      `Chế biến trước ${item.so_luong} phần ${item.ten_mon} (đặt bàn ${item.dat_ban_id})`,
      item.id,
    ]
  );

  // Trigger trg_ct_xuat_sau_them hiện tại tự động trừ tồn kho.
  await conn.query(
    `INSERT INTO chi_tiet_phieu_xuat (phieu_xuat_id, nguyen_lieu_id, so_luong)
     VALUES ?`,
    [nguyenLieuXuat.map((nl) => [header.insertId, nl.nguyen_lieu_id, nl.so_luong])]
  );

  const warnings = [];
  for (const nl of nguyenLieuXuat) {
    const [afterRows] = await conn.query(
      `SELECT id, ten, don_vi, so_luong_ton, ton_toi_thieu
       FROM nguyen_lieu WHERE id = ?`,
      [nl.nguyen_lieu_id]
    );
    if (!afterRows.length) continue;
    const after = afterRows[0];
    const before = tonTruoc.get(nl.nguyen_lieu_id);
    const stockAfter = Number(after.so_luong_ton);
    const minimum = Number(after.ton_toi_thieu);
    if (before && before.ton > minimum && stockAfter <= minimum) {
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
     JOIN chi_tiet_dat_ban ct ON ct.dat_ban_id = d.id
     LEFT JOIN ban_an b ON b.id = d.ban_id
     LEFT JOIN khu_vuc kv ON kv.id = d.khu_vuc_id
     WHERE d.trang_thai IN ('da_xac_nhan', 'hoan_thanh')
       AND ct.trang_thai IN ('cho_che_bien', 'dang_che_bien', 'hoan_thanh')
       AND NOT EXISTS (
         SELECT 1
         FROM chi_tiet_goi_mon ctgm
         WHERE ctgm.chi_tiet_dat_ban_id = ct.id
       )
     ORDER BY d.thoi_gian_dat ASC, ct.id ASC`
  );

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

async function updateBookingKitchenStatus(id, trangThai, nhanVienId = null) {
  if (
  ![
    TRANG_THAI_DAT_TRUOC.DANG,
    TRANG_THAI_DAT_TRUOC.XONG,
    TRANG_THAI_DAT_TRUOC.DA_PHUC_VU,
  ].includes(trangThai)
) {
  throw new Error("Trạng thái món đặt trước không hợp lệ.");
}
  const conn = await db.getConnection();
  let warnings = [];

  try {
    await conn.beginTransaction();

    const [rows] = await conn.query(
      `SELECT ct.*,
              d.trang_thai AS trang_thai_dat_ban
       FROM chi_tiet_dat_ban ct
       JOIN dat_ban d ON d.id = ct.dat_ban_id
       WHERE ct.id = ?
       FOR UPDATE`,
      [id]
    );

    if (!rows.length) throw new Error("Không tìm thấy món đặt trước.");
    const item = rows[0];

    if (!["da_xac_nhan", "hoan_thanh"].includes(item.trang_thai_dat_ban)) {
      throw new Error("Chỉ được chế biến món sau khi đơn đặt bàn đã được xác nhận.");
    }
    if (item.trang_thai === TRANG_THAI_DAT_TRUOC.DA_CHUYEN) {
      throw new Error("Món đã được chuyển vào đơn gọi món tại bàn.");
    }
    if (item.trang_thai === TRANG_THAI_DAT_TRUOC.DA_HUY) {
      throw new Error("Món đặt trước đã bị hủy.");
    }
    // Xác nhận món đặt trước đã được mang ra phục vụ.
if (trangThai === TRANG_THAI_DAT_TRUOC.DA_PHUC_VU) {
  if (item.trang_thai === TRANG_THAI_DAT_TRUOC.DA_PHUC_VU) {
    await conn.commit();

    return {
      id: Number(id),
      trang_thai: TRANG_THAI_DAT_TRUOC.DA_PHUC_VU,
      already_done: true,
    };
  }

  if (item.trang_thai !== TRANG_THAI_DAT_TRUOC.XONG) {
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

  await conn.commit();

  return {
    id: Number(id),
    trang_thai: TRANG_THAI_DAT_TRUOC.DA_PHUC_VU,
  };
}
    if (trangThai === TRANG_THAI_DAT_TRUOC.DANG) {
      if (![TRANG_THAI_DAT_TRUOC.CHO, TRANG_THAI_DAT_TRUOC.DANG].includes(item.trang_thai)) {
        throw new Error("Chỉ món đang chờ mới có thể bắt đầu chế biến.");
      }

      // Idempotent: nếu nút bị bấm lại hoặc request gửi lại, UNIQUE KEY
      // chi_tiet_dat_ban_id bảo đảm phiếu xuất chỉ có một.
      warnings = await taoPhieuXuatDatTruoc(conn, item, nhanVienId);
      await conn.query(
        `UPDATE chi_tiet_dat_ban
         SET trang_thai = 'dang_che_bien',
             gio_bat_dau_che_bien = COALESCE(gio_bat_dau_che_bien, NOW()),
             dau_bep_id = COALESCE(?, dau_bep_id)
         WHERE id = ?`,
        [Number(nhanVienId) || null, id]
      );
    } else {
      if (item.trang_thai === TRANG_THAI_DAT_TRUOC.XONG) {
        await conn.commit();
        return { id: Number(id), trang_thai: TRANG_THAI_DAT_TRUOC.XONG, already_done: true };
      }
      if (item.trang_thai !== TRANG_THAI_DAT_TRUOC.DANG) {
        throw new Error("Món phải ở trạng thái Đang chế biến trước khi hoàn thành.");
      }

      await conn.query(
        `UPDATE chi_tiet_dat_ban
         SET trang_thai = 'hoan_thanh', gio_hoan_thanh = NOW()
         WHERE id = ?`,
        [id]
      );
    }

    await conn.commit();

    // Thông báo được tạo sau commit; lỗi thông báo không hoàn tác phiếu xuất.
    for (const nl of warnings) {
      try {
        await thongBaoModel.createIfEnabled({
          tieu_de: "Nguyên liệu sắp hết",
          noi_dung: `Nguyên liệu "${nl.ten}" hiện còn ${nl.ton_kho} ${nl.don_vi}, mức tồn tối thiểu là ${nl.ton_toi_thieu} ${nl.don_vi}.`,
          loai: "nguyen_lieu_sap_het",
          tham_chieu_id: nl.id,
        });
      } catch (error) {
        console.error("Lỗi tạo thông báo nguyên liệu đặt trước:", error);
      }
    }

    return { id: Number(id), trang_thai: trangThai };
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}

// Chuẩn bị dữ liệu liên kết khi nhân viên đưa món đặt trước vào đơn gọi món.
async function layNguonDatTruocDeChuyen(conn, orderId, preorderDetailId) {
  const [orders] = await conn.query(
    `SELECT id, dat_ban_id, trang_thai
     FROM don_goi_mon WHERE id = ? FOR UPDATE`,
    [orderId]
  );
  if (!orders.length || orders[0].trang_thai !== "dang_mo") {
    throw new Error("Đơn gọi món không tồn tại hoặc đã đóng.");
  }

  const [items] = await conn.query(
    `SELECT ct.*, d.trang_thai AS trang_thai_dat_ban
     FROM chi_tiet_dat_ban ct
     JOIN dat_ban d ON d.id = ct.dat_ban_id
     WHERE ct.id = ?
     FOR UPDATE`,
    [preorderDetailId]
  );
  if (!items.length) throw new Error("Không tìm thấy dòng món đặt trước.");
  const source = items[0];

  if (Number(orders[0].dat_ban_id) !== Number(source.dat_ban_id)) {
    throw new Error("Đơn gọi món chưa được liên kết với đúng đơn đặt bàn.");
  }
  if (!["da_xac_nhan", "hoan_thanh"].includes(source.trang_thai_dat_ban)) {
    throw new Error("Đơn đặt bàn chưa xác nhận hoặc đã bị hủy.");
  }
  if ([TRANG_THAI_DAT_TRUOC.DA_HUY, TRANG_THAI_DAT_TRUOC.DA_CHUYEN].includes(source.trang_thai)) {
    throw new Error("Món đặt trước đã bị hủy hoặc đã được chuyển vào đơn gọi món.");
  }

  const [linked] = await conn.query(
    `SELECT id FROM chi_tiet_goi_mon
     WHERE chi_tiet_dat_ban_id = ?
     LIMIT 1`,
    [preorderDetailId]
  );
  if (linked.length) throw new Error("Món đặt trước đã được thêm vào đơn gọi món trước đó.");

  const [issues] = await conn.query(
    `SELECT id FROM phieu_xuat_kho
     WHERE chi_tiet_dat_ban_id = ? LIMIT 1`,
    [preorderDetailId]
  );

  let copiedStatus = source.trang_thai || TRANG_THAI_DAT_TRUOC.CHO;
  if (issues.length && copiedStatus === TRANG_THAI_DAT_TRUOC.CHO) {
    // Tự đồng bộ nếu phiếu xuất đã có nhưng trạng thái bị lệch.
    copiedStatus = TRANG_THAI_DAT_TRUOC.DANG;
  }
  if ([TRANG_THAI_DAT_TRUOC.DANG, TRANG_THAI_DAT_TRUOC.XONG].includes(copiedStatus) && !issues.length) {
    throw new Error("Món được đánh dấu đã chế biến nhưng chưa có phiếu xuất kho. Vui lòng kiểm tra dữ liệu trước khi chuyển đơn.");
  }

  return { source, order: orders[0], copiedStatus };
}

async function addPreorderDishToOrder(orderId, data) {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const preorderId = Number(data.chi_tiet_dat_ban_id);
    const { source, copiedStatus } = await layNguonDatTruocDeChuyen(conn, orderId, preorderId);

    if (!source.mon_an_id || source.combo_id) {
      throw new Error("Dòng đặt trước này là combo, hãy dùng API thêm combo.");
    }

    const [result] = await conn.query(
      `INSERT INTO chi_tiet_goi_mon
        (don_goi_mon_id, mon_an_id, combo_id, chi_tiet_dat_ban_id,
         so_luong, don_gia, ghi_chu, trang_thai, gio_chuyen_bep)
       VALUES (?, ?, NULL, ?, ?, ?, ?, ?, NOW())`,
      [
        orderId,
        source.mon_an_id,
        preorderId,
        source.so_luong,
        source.don_gia,
        String(data.ghi_chu || "").trim(),
        copiedStatus,
      ]
    );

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

async function addPreorderComboToOrder(orderId, data) {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const preorderId = Number(data.chi_tiet_dat_ban_id);
    const { source, copiedStatus } = await layNguonDatTruocDeChuyen(conn, orderId, preorderId);

    if (!source.combo_id || source.mon_an_id) {
      throw new Error("Dòng đặt trước này không phải combo.");
    }

    const [components] = await conn.query(
      `SELECT cc.mon_an_id, cc.so_luong, m.trang_thai
       FROM chi_tiet_combo cc
       JOIN mon_an m ON m.id = cc.mon_an_id
       WHERE cc.combo_id = ?`,
      [source.combo_id]
    );
    if (!components.length) throw new Error("Combo đặt trước không có món thành phần.");
    if (components.some((x) => x.trang_thai !== "dang_ban")) {
      throw new Error("Combo có món thành phần đã ngừng bán.");
    }

    const soLuongCombo = Number(source.so_luong);
    const values = components.map((component, index) => [
      orderId,
      component.mon_an_id,
      source.combo_id,
      preorderId,
      Number(component.so_luong) * soLuongCombo,
      index === 0 ? Number(source.don_gia) : 0,
      String(data.ghi_chu || "").trim(),
      copiedStatus,
    ]);

    await conn.query(
      `INSERT INTO chi_tiet_goi_mon
        (don_goi_mon_id, mon_an_id, combo_id, chi_tiet_dat_ban_id,
         so_luong, don_gia, ghi_chu, trang_thai, gio_chuyen_bep)
       VALUES ?`,
      [values.map((v) => [...v, new Date()])]
    );

   const currentStatus = String(source.trang_thai || "").trim();

if (
  currentStatus === "" ||
  currentStatus === TRANG_THAI_DAT_TRUOC.CHO
) {
  await conn.query(
    `UPDATE chi_tiet_dat_ban
     SET trang_thai = ?
     WHERE id = ?`,
    [TRANG_THAI_DAT_TRUOC.DA_CHUYEN, preorderId]
  );
}

    await conn.commit();
    return { combo_id: source.combo_id, chi_tiet_dat_ban_id: preorderId, so_mon: values.length };
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}

// =====================================================
// EXPORT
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
