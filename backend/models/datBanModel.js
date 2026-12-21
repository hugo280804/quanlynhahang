const db = require("../config/database");
const LoiDatBan = require("../utils/loiDatBan");

// =============================================
// 1. HÀM HỖ TRỢ ĐỌC CẤU TRÚC BẢNG
// =============================================

const danhSachCot = async (connection, bang) => {
  const [rows] = await connection.query(
    `SHOW COLUMNS FROM \`${bang}\``
  );

  return rows.map((row) => row.Field);
};

const chonCot = (columns, candidates, label) => {
  const found = candidates.find((column) =>
    columns.includes(column)
  );

  if (!found) {
    throw new Error(
      `Không tìm thấy cột ${label} trong bảng combo.`
    );
  }

  return found;
};

// =============================================
// 2. HẰNG SỐ
// =============================================

// Thời lượng sử dụng bàn mặc định: 120 phút
const THOI_LUONG_PHUT = 120;

// =============================================
// 3. ĐỌC QUY ĐỊNH ĐẶT BÀN TỪ CÀI ĐẶT ADMIN
// =============================================

const layQuyDinhDatBan = async (connection = db) => {
  // Quy định đặt bàn (nhóm dat_ban) và thông tin nhận tiền
  // đã có sẵn trong Cài đặt Admin (nhóm thanh_toan).
  const [rows] = await connection.query(`
    SELECT ma_cai_dat, gia_tri
    FROM cai_dat_he_thong
    WHERE (
      nhom_cai_dat = 'dat_ban'
      AND ma_cai_dat IN (
        'thoi_gian_giu_ban',
        'thoi_gian_dat_truoc',
        'so_khach_toi_da',
        'cho_phep_huy_dat_ban',
        'phan_tram_dat_coc'
      )
    ) OR (
      nhom_cai_dat = 'thanh_toan'
      AND ma_cai_dat IN (
        'ma_ngan_hang',
        'so_tai_khoan',
        'ten_tai_khoan'
      )
    )
  `);

  const settings = {};

  rows.forEach((row) => {
    settings[row.ma_cai_dat] = row.gia_tri;
  });

  const quyDinh = {
    thoi_gian_giu_ban: Number(
      settings.thoi_gian_giu_ban ?? 15
    ),

    thoi_gian_dat_truoc: Number(
      settings.thoi_gian_dat_truoc ?? 30
    ),

    so_khach_toi_da: Number(
      settings.so_khach_toi_da ?? 20
    ),

    cho_phep_huy_dat_ban: Number(
      settings.cho_phep_huy_dat_ban ?? 1
    ),

    // 0 = tắt đặt cọc
    phan_tram_dat_coc: Number(
      settings.phan_tram_dat_coc ?? 0
    ),

    // Thông tin nhận tiền cọc (không bắt buộc).
    ngan_hang_ma: String(settings.ma_ngan_hang ?? "").trim(),
    so_tai_khoan_coc: String(
      settings.so_tai_khoan ?? ""
    ).trim(),
    ten_chu_tai_khoan_coc: String(
      settings.ten_tai_khoan ?? ""
    ).trim(),
  };

  // Nếu bật đặt cọc thì thời gian chờ cọc phải ít nhất 1 phút,
  // nếu không đơn sẽ hết hạn ngay khi vừa tạo.
  const toiThieuGiuBan =
    quyDinh.phan_tram_dat_coc > 0 ? 1 : 0;

  if (
    !Number.isInteger(quyDinh.thoi_gian_giu_ban) ||
    quyDinh.thoi_gian_giu_ban < toiThieuGiuBan
  ) {
    throw new LoiDatBan(
      "Thời gian giữ bàn trong cài đặt không hợp lệ.",
      500
    );
  }

  if (
    !Number.isInteger(quyDinh.thoi_gian_dat_truoc) ||
    quyDinh.thoi_gian_dat_truoc < 0
  ) {
    throw new LoiDatBan(
      "Thời gian đặt trước trong cài đặt không hợp lệ.",
      500
    );
  }

  if (
    !Number.isInteger(quyDinh.so_khach_toi_da) ||
    quyDinh.so_khach_toi_da < 1
  ) {
    throw new LoiDatBan(
      "Số khách tối đa trong cài đặt không hợp lệ.",
      500
    );
  }

  if (
    ![0, 1].includes(
      quyDinh.cho_phep_huy_dat_ban
    )
  ) {
    throw new LoiDatBan(
      "Cấu hình cho phép hủy đặt bàn không hợp lệ.",
      500
    );
  }

  if (
    Number.isNaN(quyDinh.phan_tram_dat_coc) ||
    quyDinh.phan_tram_dat_coc < 0 ||
    quyDinh.phan_tram_dat_coc > 100
  ) {
    throw new LoiDatBan(
      "Phần trăm đặt cọc trong cài đặt không hợp lệ.",
      500
    );
  }

  return quyDinh;
};

// =============================================
// 4. KIỂM TRA SỐ KHÁCH THEO CÀI ĐẶT ADMIN
// =============================================

const kiemTraSoKhach = async (
  value,
  connection = db
) => {
  const quyDinh = await layQuyDinhDatBan(connection);
  const so = Number(value);

  if (
    !Number.isInteger(so) ||
    so < 1 ||
    so > quyDinh.so_khach_toi_da
  ) {
    throw new LoiDatBan(
      `Số khách phải từ 1 đến ${quyDinh.so_khach_toi_da}.`,
      400
    );
  }

  return so;
};

// =============================================
// 5. LẤY GIỜ PHỤC VỤ TỪ CÀI ĐẶT ADMIN
// =============================================

const layGioDatBan = async (connection = db) => {
  const [rows] = await connection.query(`
    SELECT ma_cai_dat, gia_tri
    FROM cai_dat_he_thong
    WHERE nhom_cai_dat = 'nha_hang'
      AND ma_cai_dat IN (
        'gio_mo_cua',
        'gio_dong_cua'
      )
  `);

  const settings = {};

  rows.forEach((row) => {
    settings[row.ma_cai_dat] = row.gia_tri;
  });

  const gioMo = String(
    settings.gio_mo_cua || ""
  ).trim();

  const gioDong = String(
    settings.gio_dong_cua || ""
  ).trim();

  if (!gioMo || !gioDong) {
    throw new LoiDatBan(
      "Chưa cấu hình giờ mở cửa và giờ đóng cửa trong Cài đặt Admin.",
      500
    );
  }

  return {
    gioMo,
    gioDong,
  };
};

// =============================================
// 6. HÀM TÍNH GIỜ SANG PHÚT
// =============================================

const doiGioSangPhut = (value) => {
  if (!/^\d{2}:\d{2}$/.test(String(value || ""))) {
    return null;
  }

  const [gio, phut] = value.split(":").map(Number);

  if (
    !Number.isInteger(gio) ||
    !Number.isInteger(phut) ||
    gio < 0 ||
    gio > 23 ||
    phut < 0 ||
    phut > 59
  ) {
    return null;
  }

  return gio * 60 + phut;
};

// =============================================
// 7. SQL XÁC ĐỊNH GIỜ KẾT THÚC ĐẶT BÀN
// =============================================

const GIO_KET_THUC_SQL = (alias) => `
  COALESCE(
    ${alias}.thoi_gian_ket_thuc,
    DATE_ADD(
      ${alias}.thoi_gian_dat,
      INTERVAL ${THOI_LUONG_PHUT} MINUTE
    )
  )
`;

// =============================================
// 8. KIỂM TRA NGÀY GIỜ ĐẶT BÀN
// =============================================

const kiemTraThoiGianDat = async (
  ngay,
  gio,
  connection = db
) => {
  const ngayStr = String(ngay || "").trim();
  const gioStr = String(gio || "").trim();

  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(ngayStr) ||
    !/^\d{2}:\d{2}$/.test(gioStr)
  ) {
    throw new LoiDatBan(
      "Ngày hoặc giờ không hợp lệ.",
      400
    );
  }

  const [nam, thang, ngayTrongThang] = ngayStr
    .split("-")
    .map(Number);

  const [gioDat, phutDat] = gioStr
    .split(":")
    .map(Number);

  const ngayHopLe = new Date(
    Date.UTC(
      nam,
      thang - 1,
      ngayTrongThang
    )
  );

  if (
    ngayHopLe.getUTCFullYear() !== nam ||
    ngayHopLe.getUTCMonth() !== thang - 1 ||
    ngayHopLe.getUTCDate() !== ngayTrongThang ||
    gioDat < 0 ||
    gioDat > 23 ||
    phutDat < 0 ||
    phutDat > 59
  ) {
    throw new LoiDatBan(
      "Ngày hoặc giờ không hợp lệ.",
      400
    );
  }

  // Lấy giờ phục vụ
  const { gioMo, gioDong } = await layGioDatBan(
    connection
  );

  const batDau = doiGioSangPhut(gioMo);
  const ketThuc = doiGioSangPhut(gioDong);

  if (
    batDau === null ||
    ketThuc === null ||
    ketThuc <= batDau
  ) {
    throw new LoiDatBan(
      "Giờ phục vụ trong Cài đặt Admin không hợp lệ.",
      500
    );
  }

  const tongPhut = gioDat * 60 + phutDat;

  if (
    tongPhut < batDau ||
    tongPhut + 30 > ketThuc ||
    (phutDat !== 0 && phutDat !== 30)
  ) {
    throw new LoiDatBan(
      `Giờ đặt bàn phải từ ${gioMo} đến ${gioDong}, mỗi 30 phút.`,
      400
    );
  }

  // Kiểm tra thời gian hiện tại theo múi giờ Việt Nam
  const thoiDiemDat = Date.parse(
    `${ngayStr}T${gioStr}:00+07:00`
  );

  if (
    !Number.isFinite(thoiDiemDat) ||
    thoiDiemDat < Date.now()
  ) {
    throw new LoiDatBan(
      "Thời gian đặt bàn phải từ hiện tại trở đi.",
      400
    );
  }

  // Kiểm tra số ngày được phép đặt trước
  const quyDinh = await layQuyDinhDatBan(
    connection
  );

  // Hôm nay theo múi giờ Việt Nam, dạng YYYY-MM-DD
  const homNay = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(new Date());

  // Ngày cuối cùng được phép đặt (tính theo ngày, không tính theo giờ)
  const ngayCuoi = new Date(`${homNay}T00:00:00Z`);

  ngayCuoi.setUTCDate(
    ngayCuoi.getUTCDate() + quyDinh.thoi_gian_dat_truoc
  );

  if (ngayStr > ngayCuoi.toISOString().slice(0, 10)) {
    throw new LoiDatBan(
      `Chỉ nhận đặt trước tối đa ${quyDinh.thoi_gian_dat_truoc} ngày.`,
      400
    );
  }

  return `${ngayStr} ${gioStr}:00`;
};

// =============================================
// 9. LẤY DỮ LIỆU KHU VỰC, MÓN ĂN, COMBO
// =============================================

const layDuLieu = async () => {
  const [khuVuc] = await db.query(
    `SELECT id, ten
     FROM khu_vuc
     WHERE trang_thai = 'hoat_dong'
     ORDER BY ten`
  );

  const [monAn] = await db.query(
    `SELECT id, ten, gia, hinh_anh
     FROM mon_an
     WHERE trang_thai = 'dang_ban'
     ORDER BY ten`
  );

  const cotCombo = await danhSachCot(
    db,
    "combo"
  );

  const cotTen = chonCot(
    cotCombo,
    ["ten_combo", "ten", "ten_goi"],
    "tên combo"
  );

  const cotGia = chonCot(
    cotCombo,
    ["gia", "gia_combo", "gia_ban"],
    "giá combo"
  );

  const cotTrangThai = cotCombo.includes("trang_thai")
    ? "trang_thai"
    : null;

  let sqlCombo = `
    SELECT
      id,
      \`${cotTen}\` AS ten,
      \`${cotGia}\` AS gia
      ${
        cotTrangThai
          ? `, \`${cotTrangThai}\` AS trang_thai`
          : ""
      }
    FROM combo
  `;

  if (cotTrangThai) {
    sqlCombo += `
      WHERE \`${cotTrangThai}\` IN (
        'dang_ban',
        'dang_hoat_dong',
        'hoat_dong',
        'con_hang',
        'active'
      )
    `;
  }

  sqlCombo += " ORDER BY ten";

  const [combo] = await db.query(sqlCombo);

  return {
    khuVuc,
    monAn,
    combo,
  };
};


// =============================================
// 10. KIỂM TRA LỊCH TRÙNG VÀ BÀN ĐANG SỬ DỤNG
// =============================================



const coLichTrung = async (
  connection,
  banId,
  thoiGianDat
) => {
  const [rows] = await connection.execute(
    `SELECT b.id
     FROM ban_an b
     WHERE b.id = ?
       AND (
         -- 1. Có lịch đặt bàn đang hoạt động bị trùng giờ
         EXISTS (
           SELECT 1
           FROM dat_ban d
           WHERE d.ban_id = b.id
             AND d.trang_thai IN (
               'cho_xac_nhan',
               'da_xac_nhan'
             )
             AND d.thoi_gian_dat <
                 DATE_ADD(
                   ?,
                   INTERVAL ${THOI_LUONG_PHUT} MINUTE
                 )
             AND ${GIO_KET_THUC_SQL("d")} > ?
         )

         -- 2. Bàn hiện đang phục vụ khách
         OR b.trang_thai = 'dang_phuc_vu'

         -- 3. Bàn còn đơn gọi món đang mở
         OR EXISTS (
           SELECT 1
           FROM don_goi_mon dg
           WHERE dg.ban_id = b.id
             AND dg.trang_thai = 'dang_mo'
         )
       )
     LIMIT 1
     FOR UPDATE`,
    [
      banId,
      thoiGianDat,
      thoiGianDat,
    ]
  );

  return rows.length > 0;
};

// =============================================
// 11. LẤY BÀN THEO THỜI GIAN
// =============================================



const layBanTheoThoiGian = async ({
  khuVucId,
  soKhach,
  ngay,
  gio,
}) => {
  const so = await kiemTraSoKhach(soKhach);

  const thoiGianDat = await kiemTraThoiGianDat(
    ngay,
    gio
  );

  const kv = khuVucId
    ? Number(khuVucId)
    : null;

  if (
    khuVucId &&
    !Number.isInteger(kv)
  ) {
    throw new LoiDatBan(
      "Khu vực không hợp lệ.",
      400
    );
  }

  const [rows] = await db.execute(
    `SELECT
        b.id,
        b.ma_ban,
        b.suc_chua,
        b.ghi_chu,
        b.khu_vuc_id,
        k.ten AS ten_khu_vuc,

        (
          -- 1. Lịch đặt bàn đang hoạt động bị trùng giờ
          EXISTS (
            SELECT 1
            FROM dat_ban d
            WHERE d.ban_id = b.id
              AND d.trang_thai IN (
                'cho_xac_nhan',
                'da_xac_nhan'
              )
              AND d.thoi_gian_dat <
                  DATE_ADD(
                    ?,
                    INTERVAL ${THOI_LUONG_PHUT} MINUTE
                  )
              AND ${GIO_KET_THUC_SQL("d")} > ?
          )

          -- 2. Bàn đang phục vụ
          OR b.trang_thai = 'dang_phuc_vu'

          -- 3. Bàn còn đơn gọi món mở
          OR EXISTS (
            SELECT 1
            FROM don_goi_mon dg
            WHERE dg.ban_id = b.id
              AND dg.trang_thai = 'dang_mo'
          )
        ) AS da_co_lich

     FROM ban_an b

     INNER JOIN khu_vuc k
       ON k.id = b.khu_vuc_id

     WHERE b.suc_chua >= ?
       AND (? IS NULL OR b.khu_vuc_id = ?)
       AND b.trang_thai <> 'bao_tri'
       AND k.trang_thai = 'hoat_dong'

     ORDER BY
       k.ten ASC,
       b.suc_chua ASC,
       b.ma_ban ASC`,
    [
      thoiGianDat,
      thoiGianDat,
      so,
      kv,
      kv,
    ]
  );

  return rows.map((row) => ({
    ...row,
    da_co_lich: Boolean(row.da_co_lich),
    con_trong: !Boolean(row.da_co_lich),
  }));
};


// =============================================
// 12. TỰ XẾP BÀN KHI KHÁCH KHÔNG CHỌN BÀN
// =============================================

const timBanPhuHop = async (
  connection,
  khuVucId,
  soKhach,
  thoiGianDat
) => {
  const [cacBan] = await connection.execute(
    `SELECT
        id,
        ma_ban,
        suc_chua,
        khu_vuc_id
     FROM ban_an
     WHERE suc_chua >= ?
       AND (? IS NULL OR khu_vuc_id = ?)
       AND trang_thai <> 'bao_tri'
     ORDER BY suc_chua ASC, id ASC
     FOR UPDATE`,
    [
      soKhach,
      khuVucId,
      khuVucId,
    ]
  );

  for (const ban of cacBan) {
    if (
      !(await coLichTrung(
        connection,
        ban.id,
        thoiGianDat
      ))
    ) {
      return ban;
    }
  }

  return null;
};

// =============================================
// 13. KIỂM TRA BÀN KHÁCH ĐÃ CHỌN
// =============================================

const kiemTraBanDuocChon = async (
  connection,
  banId,
  soKhach,
  khuVucId,
  thoiGianDat
) => {
  const [rows] = await connection.execute(
    `SELECT
        id,
        ma_ban,
        suc_chua,
        khu_vuc_id,
        trang_thai
     FROM ban_an
     WHERE id = ?
     LIMIT 1
     FOR UPDATE`,
    [banId]
  );

  if (!rows.length) {
    throw new LoiDatBan(
      "Bàn đã chọn không tồn tại.",
      404
    );
  }

  const ban = rows[0];

  if (ban.trang_thai === "bao_tri") {
    throw new LoiDatBan(
      `Bàn ${ban.ma_ban} đang bảo trì.`,
      409
    );
  }

  if (ban.suc_chua < soKhach) {
    throw new LoiDatBan(
      `Bàn ${ban.ma_ban} không đủ chỗ cho ${soKhach} người.`,
      400
    );
  }

  if (
    khuVucId &&
    Number(ban.khu_vuc_id) !== Number(khuVucId)
  ) {
    throw new LoiDatBan(
      "Bàn không thuộc khu vực đã chọn.",
      400
    );
  }

  if (
    await coLichTrung(
      connection,
      ban.id,
      thoiGianDat
    )
  ) {
    throw new LoiDatBan(
      `Bàn ${ban.ma_ban} vừa có người đặt. Vui lòng chọn bàn khác.`,
      409
    );
  }

  return ban;
};

// =============================================
// 14. TẠO YÊU CẦU ĐẶT BÀN VÀ CHI TIẾT MÓN
// =============================================

const taoDatBan = async (data, items = []) => {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    if (
      !data.ngay ||
      !data.gio ||
      !data.hoTen ||
      !data.soDienThoai
    ) {
      throw new LoiDatBan(
        "Vui lòng nhập đầy đủ thông tin đặt bàn.",
        400
      );
    }

    const soKhach = await kiemTraSoKhach(
      data.soKhach,
      connection
    );

    // Xác định khu vực
    let khuVucId = null;

    if (
      data.khuVuc &&
      data.khuVuc !== "Không yêu cầu" &&
      data.khuVuc !== "khong_yeu_cau"
    ) {
      const [areas] = await connection.execute(
        `SELECT id
         FROM khu_vuc
         WHERE ten = ?
           AND trang_thai = 'hoat_dong'
         LIMIT 1`,
        [data.khuVuc]
      );

      if (!areas.length) {
        throw new LoiDatBan(
          "Khu vực không tồn tại hoặc đã ngừng hoạt động.",
          400
        );
      }

      khuVucId = areas[0].id;
    }

    // Tạo mã đặt bàn
    const maDatBan =
      "DB" +
      Date.now().toString().slice(-10) +
      Math.floor(100 + Math.random() * 900);

    // Xác định khách hàng từ token
    const khachHangId =
      data.khach_hang_id &&
      Number(data.khach_hang_id) > 0
        ? Number(data.khach_hang_id)
        : null;

    // Kiểm tra ngày giờ
    const thoiGianDat = await kiemTraThoiGianDat(
      data.ngay,
      data.gio,
      connection
    );

    // Bàn khách chọn hoặc tự xếp bàn
    let banPhuHop = null;

    const banIdChon = data.banId
      ? Number(data.banId)
      : null;

    if (
      data.banId &&
      !Number.isInteger(banIdChon)
    ) {
      throw new LoiDatBan(
        "Bàn đã chọn không hợp lệ.",
        400
      );
    }

    if (banIdChon) {
      banPhuHop = await kiemTraBanDuocChon(
        connection,
        banIdChon,
        soKhach,
        khuVucId,
        thoiGianDat
      );

      khuVucId = banPhuHop.khu_vuc_id;
    } else {
      banPhuHop = await timBanPhuHop(
        connection,
        khuVucId,
        soKhach,
        thoiGianDat
      );
    }

    const banId = banPhuHop
      ? banPhuHop.id
      : null;

    // Lưu thông tin đặt bàn
    const [result] = await connection.execute(
      `INSERT INTO dat_ban (
        ma_dat_ban,
        khach_hang_id,
        ten_khach,
        so_dien_thoai,
        email,
        khu_vuc_id,
        ban_id,
        thoi_gian_dat,
        so_nguoi,
        ghi_chu,
        trang_thai,
        thoi_gian_ket_thuc
      ) VALUES (
        ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
        'cho_xac_nhan',
        DATE_ADD(
          ?,
          INTERVAL ${THOI_LUONG_PHUT} MINUTE
        )
      )`,
      [
        maDatBan,
        khachHangId,
        data.hoTen.trim(),
        data.soDienThoai.trim(),
        data.email?.trim() || null,
        khuVucId,
        banId,
        thoiGianDat,
        soKhach,
        data.ghiChu?.trim() || null,
        thoiGianDat,
      ]
    );

    const datBanId = result.insertId;

    // Tổng tiền món/combo, dùng để tính tiền cọc.
    let tongTienMon = 0;

    // Lưu chi tiết món ăn và combo
    for (const item of items) {
      const soLuong = Number(item.so_luong);

      if (
        !Number.isInteger(soLuong) ||
        soLuong < 1 ||
        soLuong > 99
      ) {
        throw new LoiDatBan(
          "Số lượng món/combo phải từ 1 đến 99.",
          400
        );
      }

      let monAnId = null;
      let comboId = null;
      let tenMon = "";
      let donGia = 0;

      // MÓN ĂN
      if (item.loai === "mon_an") {
        const [rows] = await connection.execute(
          `SELECT id, ten, gia
           FROM mon_an
           WHERE id = ?
             AND trang_thai = 'dang_ban'
           LIMIT 1`,
          [Number(item.id)]
        );

        if (!rows.length) {
          throw new LoiDatBan(
            `Món ăn ID ${item.id} không còn được bán.`,
            400
          );
        }

        monAnId = rows[0].id;
        tenMon = rows[0].ten;
        donGia = Number(rows[0].gia);
      }

      // COMBO
      else if (item.loai === "combo") {
        const cotCombo = await danhSachCot(
          connection,
          "combo"
        );

        const cotTen = chonCot(
          cotCombo,
          ["ten_combo", "ten", "ten_goi"],
          "tên combo"
        );

        const cotGia = chonCot(
          cotCombo,
          ["gia", "gia_combo", "gia_ban"],
          "giá combo"
        );

        const cotTrangThai = cotCombo.includes("trang_thai")
          ? "trang_thai"
          : null;

        const sql = `
          SELECT
            id,
            \`${cotTen}\` AS ten,
            \`${cotGia}\` AS gia
          FROM combo
          WHERE id = ?
          ${
            cotTrangThai
              ? `AND \`${cotTrangThai}\` IN (
                  'dang_ban',
                  'dang_hoat_dong',
                  'hoat_dong',
                  'con_hang',
                  'active'
                )`
              : ""
          }
          LIMIT 1
        `;

        const [rows] = await connection.execute(
          sql,
          [Number(item.id)]
        );

        if (!rows.length) {
          throw new LoiDatBan(
            `Combo ID ${item.id} không tồn tại hoặc không hoạt động.`,
            400
          );
        }

        comboId = rows[0].id;
        tenMon = rows[0].ten;
        donGia = Number(rows[0].gia);
      } else {
        throw new LoiDatBan(
          "Loại sản phẩm không hợp lệ.",
          400
        );
      }

      // Lưu chi tiết đặt bàn
      await connection.execute(
        `INSERT INTO chi_tiet_dat_ban (
          dat_ban_id,
          mon_an_id,
          combo_id,
          ten_mon,
          don_gia,
          so_luong,
          thanh_tien
        ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          datBanId,
          monAnId,
          comboId,
          tenMon,
          donGia,
          soLuong,
          donGia * soLuong,
        ]
      );

      tongTienMon += donGia * soLuong;
    }

    // Tính tiền cọc theo % cấu hình Admin.
    // Số tiền luôn do backend tính, không nhận từ frontend.
    const quyDinh = await layQuyDinhDatBan(connection);
    const phanTram = quyDinh.phan_tram_dat_coc;
    const tienCoc = Math.round(
      (tongTienMon * phanTram) / 100
    );
    const canCoc = tienCoc > 0;

    await connection.execute(
      `UPDATE dat_ban
       SET tong_tien_mon = ?,
           phan_tram_coc = ?,
           tien_coc = ?,
           trang_thai_coc = ?,
           han_thanh_toan = ${
             canCoc
               ? "DATE_ADD(NOW(), INTERVAL ? MINUTE)"
               : "NULL"
           }
       WHERE id = ?`,
      canCoc
        ? [
            tongTienMon,
            phanTram,
            tienCoc,
            "cho_thanh_toan",
            quyDinh.thoi_gian_giu_ban,
            datBanId,
          ]
        : [
            tongTienMon,
            0,
            0,
            "khong_yeu_cau",
            datBanId,
          ]
    );

    await connection.commit();

    return {
      id: datBanId,
      ma_dat_ban: maDatBan,
      ban_id: banId,
      ma_ban: banPhuHop
        ? banPhuHop.ma_ban
        : null,
      trang_thai: "cho_xac_nhan",
      tong_tien_mon: tongTienMon,
      phan_tram_coc: canCoc ? phanTram : 0,
      tien_coc: tienCoc,
      trang_thai_coc: canCoc
        ? "cho_thanh_toan"
        : "khong_yeu_cau",
      thanh_toan:
        canCoc && quyDinh.so_tai_khoan_coc
          ? {
              ngan_hang: quyDinh.ngan_hang_ma,
              so_tai_khoan: quyDinh.so_tai_khoan_coc,
              chu_tai_khoan: quyDinh.ten_chu_tai_khoan_coc,
            }
          : null,
      thong_bao: canCoc
        ? `Vui lòng đặt cọc ${tienCoc.toLocaleString(
            "vi-VN"
          )} ₫ trong ${quyDinh.thoi_gian_giu_ban} phút để giữ bàn.`
        : banPhuHop
        ? `Bàn ${banPhuHop.ma_ban} đã được giữ chỗ. Vui lòng chờ nhân viên xác nhận.`
        : "Yêu cầu đã được ghi nhận. Nhân viên sẽ sắp xếp bàn phù hợp.",
    };
  } catch (error) {
    try {
      await connection.rollback();
    } catch {
      // Giữ lỗi gốc
    }

    throw error;
  } finally {
    connection.release();
  }
};

// =============================================
// 15. LẤY CHI TIẾT ĐẶT BÀN
// =============================================

const layChiTietDatBan = async (id) => {
  const [datBan] = await db.execute(
    `SELECT
        d.*,
        k.ten AS ten_khu_vuc,
        b.ma_ban
     FROM dat_ban d
     LEFT JOIN khu_vuc k
       ON k.id = d.khu_vuc_id
     LEFT JOIN ban_an b
       ON b.id = d.ban_id
     WHERE d.id = ?
     LIMIT 1`,
    [id]
  );

  if (!datBan.length) {
    return null;
  }

  const [chiTiet] = await db.execute(
    `SELECT
        id,
        mon_an_id,
        combo_id,
        ten_mon,
        don_gia,
        so_luong,
        thanh_tien
     FROM chi_tiet_dat_ban
     WHERE dat_ban_id = ?
     ORDER BY id`,
    [id]
  );

  return {
    ...datBan[0],
    chi_tiet: chiTiet,
  };
};

// =============================================
// 16. LẤY LỊCH SỬ ĐẶT BÀN KHÁCH HÀNG
// =============================================

const layDatBanTheoKhachHang = async (id) => {
  const [rows] = await db.execute(
    `SELECT
        d.*,
        k.ten AS ten_khu_vuc,
        b.ma_ban
     FROM dat_ban d
     LEFT JOIN khu_vuc k
       ON k.id = d.khu_vuc_id
     LEFT JOIN ban_an b
       ON b.id = d.ban_id
     WHERE d.khach_hang_id = ?
     ORDER BY d.ngay_tao DESC`,
    [id]
  );

  return rows;
};

// =============================================
// 17. LẤY TẤT CẢ ĐẶT BÀN
// =============================================

const layTatCaDatBan = async ({
  trangThai,
  ngay,
} = {}) => {
  const dieuKien = [];
  const thamSo = [];

  if (trangThai) {
    dieuKien.push("d.trang_thai = ?");
    thamSo.push(trangThai);
  }

  if (ngay) {
    dieuKien.push("DATE(d.thoi_gian_dat) = ?");
    thamSo.push(ngay);
  }

  const where = dieuKien.length
    ? `WHERE ${dieuKien.join(" AND ")}`
    : "";

  const [rows] = await db.query(
    `SELECT
       d.*,
       k.ten AS ten_khu_vuc,
       b.ma_ban,
       b.suc_chua
     FROM dat_ban d
     LEFT JOIN khu_vuc k
       ON k.id = d.khu_vuc_id
     LEFT JOIN ban_an b
       ON b.id = d.ban_id
     ${where}
     ORDER BY d.thoi_gian_dat DESC`,
    thamSo
  );

  return rows;
};

// =============================================
// 18. TRA CỨU ĐẶT BÀN BẰNG SỐ ĐIỆN THOẠI
// =============================================

const traCuuDatBanTheoSoDienThoai = async (
  soDienThoai
) => {
  const [rows] = await db.execute(
    `
    SELECT
      d.id,
      d.ma_dat_ban,
      d.ten_khach,
      d.so_dien_thoai,
      d.thoi_gian_dat,
      d.so_nguoi,

      k.ten AS ten_khu_vuc,
      b.ma_ban,

      d.trang_thai,
      d.tien_coc,
      d.phan_tram_coc,
      d.trang_thai_coc,
      d.thoi_gian_thanh_toan_coc,

      (
        SELECT JSON_ARRAYAGG(
          JSON_OBJECT(
            'mon_an_id', ct.mon_an_id,
            'combo_id', ct.combo_id,
            'ten_mon', ct.ten_mon,
            'don_gia', ct.don_gia,
            'so_luong', ct.so_luong,
            'thanh_tien', ct.thanh_tien
          )
        )
        FROM chi_tiet_dat_ban ct
        WHERE ct.dat_ban_id = d.id
      ) AS chi_tiet_mon,

      (
        SELECT COALESCE(SUM(ct.thanh_tien), 0)
        FROM chi_tiet_dat_ban ct
        WHERE ct.dat_ban_id = d.id
      ) AS tong_tien

    FROM dat_ban d

    LEFT JOIN khu_vuc k
      ON k.id = d.khu_vuc_id

    LEFT JOIN ban_an b
      ON b.id = d.ban_id

    WHERE REGEXP_REPLACE(
      d.so_dien_thoai,
      '[^0-9]',
      ''
    ) = ?

    ORDER BY d.ngay_tao DESC
    LIMIT 20
    `,
    [soDienThoai]
  );

  return rows;
};

// =============================================
// 19. KHÁCH HÀNG TỰ HỦY ĐẶT BÀN
// =============================================

const khachHangHuyDatBan = async (
  id,
  khachHangId
) => {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const quyDinh = await layQuyDinhDatBan(
      connection
    );

    if (quyDinh.cho_phep_huy_dat_ban !== 1) {
      throw new LoiDatBan(
        "Nhà hàng hiện không cho phép khách hàng tự hủy đặt bàn. Vui lòng liên hệ nhân viên.",
        403
      );
    }

    const [rows] = await connection.execute(
      `SELECT
         id,
         khach_hang_id,
         trang_thai
       FROM dat_ban
       WHERE id = ?
       LIMIT 1
       FOR UPDATE`,
      [id]
    );

    if (!rows.length) {
      throw new LoiDatBan(
        "Không tìm thấy đặt bàn.",
        404
      );
    }

    const datBan = rows[0];

    if (
      Number(datBan.khach_hang_id) !==
      Number(khachHangId)
    ) {
      throw new LoiDatBan(
        "Bạn không có quyền hủy đặt bàn này.",
        403
      );
    }

    if (
      !["cho_xac_nhan", "da_xac_nhan"].includes(
        datBan.trang_thai
      )
    ) {
      throw new LoiDatBan(
        "Đặt bàn này không thể hủy.",
        409
      );
    }

    await connection.execute(
      `UPDATE dat_ban
       SET trang_thai = 'da_huy',
           nguoi_xu_ly_id = NULL,
           ly_do_huy = ?
       WHERE id = ?`,
      [
        "Khách hàng tự hủy đặt bàn.",
        id,
      ]
    );

    await connection.commit();

    return {
      id,
      trang_thai: "da_huy",
    };
  } catch (error) {
    try {
      await connection.rollback();
    } catch {
      // Giữ lỗi gốc
    }

    throw error;
  } finally {
    connection.release();
  }
};

// =============================================
// 20. CẬP NHẬT TRẠNG THÁI ĐẶT BÀN ADMIN/NHÂN VIÊN
// =============================================

const CHUYEN_TRANG_THAI = {
  cho_xac_nhan: [
    "da_xac_nhan",
    "da_huy",
  ],

  da_xac_nhan: [
    "hoan_thanh",
    "da_huy",
  ],

  da_huy: [],
  hoan_thanh: [],
};

const capNhatTrangThai = async (
  id,
  trangThaiMoi,
  {
    nguoiXuLyId = null,
    lyDoHuy = null,
  } = {}
) => {
  if (
    ![
      "da_xac_nhan",
      "da_huy",
      "hoan_thanh",
    ].includes(trangThaiMoi)
  ) {
    throw new LoiDatBan(
      "Trạng thái không hợp lệ.",
      400
    );
  }

  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const [rows] = await connection.execute(
      `SELECT id, trang_thai, trang_thai_coc
       FROM dat_ban
       WHERE id = ?
       LIMIT 1
       FOR UPDATE`,
      [id]
    );

    if (!rows.length) {
      throw new LoiDatBan(
        "Không tìm thấy đặt bàn.",
        404
      );
    }

    const hienTai = rows[0].trang_thai;

    if (
      !(CHUYEN_TRANG_THAI[hienTai] || []).includes(
        trangThaiMoi
      )
    ) {
      throw new LoiDatBan(
        "Đơn đã được xử lý hoặc không thể chuyển sang trạng thái này.",
        409
      );
    }

    // Đơn yêu cầu cọc phải được cọc xong mới được xác nhận.
    if (
      trangThaiMoi === "da_xac_nhan" &&
      rows[0].trang_thai_coc === "cho_thanh_toan"
    ) {
      throw new LoiDatBan(
        "Khách chưa đặt cọc, chưa thể xác nhận đơn.",
        409
      );
    }

    await connection.execute(
      `UPDATE dat_ban
       SET trang_thai = ?,
           nguoi_xu_ly_id = ?,
           ly_do_huy = ?
       WHERE id = ?`,
      [
        trangThaiMoi,
        nguoiXuLyId,
        trangThaiMoi === "da_huy"
          ? lyDoHuy
          : null,
        id,
      ]
    );

    await connection.commit();

    return {
      id,
      trang_thai: trangThaiMoi,
    };
  } catch (error) {
    try {
      await connection.rollback();
    } catch {
      // Giữ lỗi gốc
    }

    throw error;
  } finally {
    connection.release();
  }
};

// =============================================
// 21. XÁC NHẬN ĐÃ NHẬN TIỀN CỌC (NHÂN VIÊN)
// =============================================

const xacNhanDaCoc = async (
  id,
  nguoiXuLyId = null
) => {
  const [result] = await db.execute(
    `UPDATE dat_ban
     SET trang_thai_coc = 'da_thanh_toan',
         thoi_gian_thanh_toan_coc = NOW(),
         nguoi_xu_ly_id = ?
     WHERE id = ?
       AND trang_thai = 'cho_xac_nhan'
       AND trang_thai_coc = 'cho_thanh_toan'
       AND han_thanh_toan >= NOW()`,
    [nguoiXuLyId, id]
  );

  if (!result.affectedRows) {
    throw new LoiDatBan(
      "Không thể xác nhận cọc: đơn không tồn tại, đã xử lý hoặc đã quá hạn thanh toán.",
      409
    );
  }

  return {
    id,
    trang_thai_coc: "da_thanh_toan",
  };
};

// =============================================
// 22. HỦY ĐƠN QUÁ HẠN CỌC ĐỂ NHẢ BÀN
// =============================================

const huyDonQuaHanCoc = async () => {
  const [result] = await db.execute(
    `UPDATE dat_ban
     SET trang_thai = 'da_huy',
         trang_thai_coc = 'het_han',
         ly_do_huy = 'Quá hạn đặt cọc.'
     WHERE trang_thai = 'cho_xac_nhan'
       AND trang_thai_coc = 'cho_thanh_toan'
       AND han_thanh_toan < NOW()`
  );

  return result.affectedRows;
};

// =============================================
// 23. GHI NHẬN TIỀN CỌC TỪ WEBHOOK NGÂN HÀNG (SePay)
// =============================================

// Mã đặt bàn có dạng DB + 13 chữ số (ví dụ DB5683790198955).
// Ngân hàng có thể đổi chữ hoa/thường hoặc chèn khoảng trắng nên
// chuẩn hóa nội dung trước khi tìm.
const timMaDatBan = (giaoDich) => {
  const nguon = `${giaoDich.code || ""} ${giaoDich.content || ""}`
    .toUpperCase()
    .replace(/\s+/g, "");

  const khop = nguon.match(/DB\d{13}/);

  return khop ? khop[0] : null;
};

const ghiNhanThanhToanCoc = async (giaoDich) => {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const soTien = Number(giaoDich.transferAmount);

    if (!Number.isFinite(soTien) || soTien <= 0) {
      throw new Error("Số tiền giao dịch không hợp lệ.");
    }

    // 1. Chống xử lý trùng giao dịch SePay
    const [chen] = await connection.execute(
      `INSERT IGNORE INTO giao_dich_coc (
         sepay_id,
         so_tien,
         noi_dung,
         ngay_giao_dich,
         ket_qua,
         du_lieu_goc
       ) VALUES (?, ?, ?, ?, 'dang_xu_ly', ?)`,
      [
        Number(giaoDich.id),
        soTien,
        String(giaoDich.content || "").slice(0, 500),
        giaoDich.transactionDate || null,
        JSON.stringify(giaoDich),
      ]
    );

    if (!chen.affectedRows) {
      await connection.rollback();
      return { trung: true };
    }

    const giaoDichId = chen.insertId;
    const maDatBan = timMaDatBan(giaoDich);

    let ketQua = "khong_khop_ma";
    let datBanId = null;
    let tienCoc = 0;

    // 2. Tìm đơn đặt bàn theo mã DB
    if (maDatBan) {
      const [rows] = await connection.execute(
        `SELECT
           id,
           tien_coc,
           trang_thai,
           trang_thai_coc,
           han_thanh_toan
         FROM dat_ban
         WHERE ma_dat_ban = ?
         LIMIT 1
         FOR UPDATE`,
        [maDatBan]
      );

      if (rows.length > 0) {
        const don = rows[0];

        datBanId = don.id;
        tienCoc = Number(don.tien_coc || 0);

        // 3. Kiểm tra đơn đã thanh toán trước đó
        if (don.trang_thai_coc === "da_thanh_toan") {
          ketQua = "da_xu_ly";
        }

        // 4. Kiểm tra trạng thái đơn và tiền cọc
        else if (
          don.trang_thai_coc !== "cho_thanh_toan" ||
          don.trang_thai === "da_huy"
        ) {
          ketQua = "don_het_han";
        }

        // 5. Kiểm tra số tiền chuyển khoản
        else if (soTien < tienCoc) {
          ketQua = "thieu_tien";
        }

        // 6. Kiểm tra thời hạn thanh toán
        else if (
          don.han_thanh_toan &&
          new Date(don.han_thanh_toan).getTime() < Date.now()
        ) {
          ketQua = "don_het_han";
        }

        // 7. Đủ điều kiện: thanh toán cọc và tự động xác nhận đơn
        else {
          const [capNhat] = await connection.execute(
            `UPDATE dat_ban
             SET
               trang_thai_coc = 'da_thanh_toan',
               thoi_gian_thanh_toan_coc = NOW(),
               trang_thai = 'da_xac_nhan'
             WHERE id = ?
               AND trang_thai_coc = 'cho_thanh_toan'
               AND trang_thai = 'cho_xac_nhan'
               AND (
                 han_thanh_toan IS NULL
                 OR han_thanh_toan >= NOW()
               )`,
            [don.id]
          );

          ketQua =
            capNhat.affectedRows > 0
              ? "khop"
              : "don_het_han";
        }
      }
    }

    // 8. Lưu kết quả xử lý giao dịch
    await connection.execute(
      `UPDATE giao_dich_coc
       SET
         ket_qua = ?,
         dat_ban_id = ?,
         ma_dat_ban = ?
       WHERE id = ?`,
      [ketQua, datBanId, maDatBan, giaoDichId]
    );

    await connection.commit();

    return {
      trung: false,
      ketQua,
      datBanId,
      maDatBan,
      soTien,
      tienCoc,
    };
  } catch (error) {
    try {
      await connection.rollback();
    } catch {
      // Giữ lỗi gốc
    }

    throw error;
  } finally {
    connection.release();
  }
};

// =============================================
// 24. TRẠNG THÁI CỌC (FRONTEND HỎI LẠI ĐỊNH KỲ)
// =============================================

const layTrangThaiCoc = async (maDatBan) => {
  const [rows] = await db.execute(
    `SELECT trang_thai, trang_thai_coc, han_thanh_toan
     FROM dat_ban
     WHERE ma_dat_ban = ?
     LIMIT 1`,
    [maDatBan]
  );

  return rows[0] || null;
};


// =============================================
// 25. XÓA NHIỀU ĐẶT BÀN (CHỈ XÓA ĐƠN AN TOÀN)
// =============================================

const xoaNhieuDatBan = async (ids) => {
  if (!Array.isArray(ids) || ids.length === 0) {
    throw new LoiDatBan(
      "Vui lòng chọn ít nhất một đặt bàn.",
      400
    );
  }

  const danhSachId = [...new Set(ids.map(Number))];

  if (
    danhSachId.some(
      (id) => !Number.isSafeInteger(id) || id <= 0
    )
  ) {
    throw new LoiDatBan(
      "Danh sách ID đặt bàn không hợp lệ.",
      400
    );
  }

  if (danhSachId.length > 100) {
    throw new LoiDatBan(
      "Chỉ được xóa tối đa 100 đặt bàn mỗi lần.",
      400
    );
  }

  const connection = await db.getConnection();
  const ketQua = [];

  try {
    for (const id of danhSachId) {
      try {
        await connection.beginTransaction();

        // 1. Khóa bản ghi đặt bàn
        const [rows] = await connection.execute(
          `SELECT id, ma_dat_ban, trang_thai,
                  trang_thai_coc, phan_tram_coc
           FROM dat_ban
           WHERE id = ?
           LIMIT 1
           FOR UPDATE`,
          [id]
        );

        if (!rows.length) {
          throw new LoiDatBan(
            "Đặt bàn không tồn tại.",
            404
          );
        }

        const datBan = rows[0];

        // 2. Chỉ cho phép xóa đặt bàn đã hủy hoặc hoàn thành
        if (
          !["da_huy", "hoan_thanh"].includes(
            datBan.trang_thai
          )
        ) {
          throw new LoiDatBan(
            "Chỉ được xóa đặt bàn đã hủy hoặc hoàn thành.",
            409
          );
        }

        // 3. Kiểm tra đơn gọi món
        const [donGoiMon] = await connection.execute(
          `SELECT id
           FROM don_goi_mon
           WHERE dat_ban_id = ?
           LIMIT 1`,
          [id]
        );

        if (donGoiMon.length > 0) {
          throw new LoiDatBan(
            "Không thể xóa vì đặt bàn đã có đơn gọi món.",
            409
          );
        }

        // 4. Chỉ kiểm tra giao dịch cọc thực tế.
        // Không chặn chỉ vì trạng thái là khong_yeu_cau.
        const [giaoDichCoc] = await connection.execute(
          `SELECT id
           FROM giao_dich_coc
           WHERE dat_ban_id = ?
              OR ma_dat_ban = ?
           LIMIT 1`,
          [id, datBan.ma_dat_ban]
        );

        if (giaoDichCoc.length > 0) {
          throw new LoiDatBan(
            "Không thể xóa vì đặt bàn đã phát sinh giao dịch cọc.",
            409
          );
        }

        // 5. Kiểm tra hóa đơn
        const [hoaDon] = await connection.execute(
          `SELECT id
           FROM hoa_don
           WHERE dat_ban_id = ?
           LIMIT 1`,
          [id]
        );

        if (hoaDon.length > 0) {
          throw new LoiDatBan(
            "Không thể xóa vì đặt bàn đã phát sinh hóa đơn.",
            409
          );
        }

        // 6. Kiểm tra các chi tiết đặt bàn đã được sử dụng
        const [chiTietLienQuan] = await connection.execute(
          `SELECT
             ct.id,

             EXISTS (
               SELECT 1
               FROM chi_tiet_goi_mon cg
               WHERE cg.chi_tiet_dat_ban_id = ct.id
             ) AS co_chi_tiet_goi_mon,

             EXISTS (
               SELECT 1
               FROM hoa_don_chi_tiet hd
               WHERE hd.chi_tiet_dat_ban_id = ct.id
             ) AS co_chi_tiet_hoa_don,

             EXISTS (
               SELECT 1
               FROM phieu_xuat_kho px
               WHERE px.chi_tiet_dat_ban_id = ct.id
             ) AS co_phieu_xuat_kho

           FROM chi_tiet_dat_ban ct
           WHERE ct.dat_ban_id = ?`,
          [id]
        );

        const coGoiMon = chiTietLienQuan.some(
          (item) => Boolean(item.co_chi_tiet_goi_mon)
        );

        const coHoaDonChiTiet = chiTietLienQuan.some(
          (item) => Boolean(item.co_chi_tiet_hoa_don)
        );

        const coPhieuXuat = chiTietLienQuan.some(
          (item) => Boolean(item.co_phieu_xuat_kho)
        );

        if (coGoiMon) {
          throw new LoiDatBan(
            "Không thể xóa vì chi tiết đặt bàn đã liên kết với chi tiết gọi món.",
            409
          );
        }

        if (coHoaDonChiTiet) {
          throw new LoiDatBan(
            "Không thể xóa vì chi tiết đặt bàn đã liên kết với hóa đơn.",
            409
          );
        }

        if (coPhieuXuat) {
          throw new LoiDatBan(
            "Không thể xóa vì chi tiết đặt bàn đã liên kết với phiếu xuất kho.",
            409
          );
        }

        // 7. Xóa chi tiết đặt bàn khi không còn liên kết
        await connection.execute(
          `DELETE FROM chi_tiet_dat_ban
           WHERE dat_ban_id = ?`,
          [id]
        );

        // 8. Xóa đặt bàn
        const [result] = await connection.execute(
          `DELETE FROM dat_ban
           WHERE id = ?
             AND trang_thai IN ('da_huy', 'hoan_thanh')`,
          [id]
        );

        if (!result.affectedRows) {
          throw new LoiDatBan(
            "Đặt bàn đã thay đổi hoặc không thể xóa.",
            409
          );
        }

        await connection.commit();

        ketQua.push({
          id,
          ma_dat_ban: datBan.ma_dat_ban,
          success: true,
          message: "Đã xóa đặt bàn thành công.",
        });

      } catch (error) {
        try {
          await connection.rollback();
        } catch (rollbackError) {
          console.error(
            "Lỗi rollback đặt bàn:",
            rollbackError
          );
        }

        ketQua.push({
          id,
          success: false,
          message:
            error.message || "Không thể xóa đặt bàn.",
        });
      }
    }

    const daXoa = ketQua.filter(
      (item) => item.success
    ).length;

    return {
      tongSo: danhSachId.length,
      daXoa,
      thatBai: danhSachId.length - daXoa,
      ketQua,
    };

  } finally {
    connection.release();
  }
};


module.exports = {
  layDuLieu,
  layBanTheoThoiGian,
  taoDatBan,
  layChiTietDatBan,
  layDatBanTheoKhachHang,
  layTatCaDatBan,
  traCuuDatBanTheoSoDienThoai,
  capNhatTrangThai,
  layGioDatBan,
  layQuyDinhDatBan,
  khachHangHuyDatBan,
  xacNhanDaCoc,
  huyDonQuaHanCoc,
  ghiNhanThanhToanCoc,
  layTrangThaiCoc,
  xoaNhieuDatBan,
};