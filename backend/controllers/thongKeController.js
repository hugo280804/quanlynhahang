
const thongKeModel = require("../models/thongKeModel");

// ==============================
// KIỂM TRA NGÀY HỢP LỆ
// ==============================
function isValidDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) {
    return false;
  }

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

// ==============================
// LẤY NGÀY HIỆN TẠI VIỆT NAM
// ==============================
function getTodayVietnam() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

// ==============================
// LẤY NGÀY ĐẦU THÁNG
// ==============================
function getFirstDayOfMonth(dateString) {
  return `${dateString.slice(0, 7)}-01`;
}

// ==============================
// LẤY THÁNG KẾ TIẾP
// ==============================
function getNextMonth(dateString) {
  const [year, month] = dateString
    .slice(0, 7)
    .split("-")
    .map(Number);

  const nextYear = month === 12 ? year + 1 : year;
  const nextMonth = month === 12 ? 1 : month + 1;

  return `${nextYear}-${String(nextMonth).padStart(2, "0")}`;
}

// ==============================
// CHUYỂN SANG NUMBER
// ==============================
function toNumber(value) {
  return Number(value) || 0;
}

// ==============================
// API: LẤY THỐNG KÊ
// GET /api/thong-ke
// ==============================
exports.getThongKe = async (req, res) => {
  try {
    const today = getTodayVietnam();

    const tu_ngay =
      req.query.tu_ngay || getFirstDayOfMonth(today);

    const den_ngay =
      req.query.den_ngay || today;

    // ==============================
    // KIỂM TRA NGÀY
    // ==============================
    if (!isValidDate(tu_ngay) || !isValidDate(den_ngay)) {
      return res.status(400).json({
        success: false,
        message: "Ngày bắt đầu hoặc ngày kết thúc không hợp lệ.",
      });
    }

    // ==============================
    // KIỂM TRA KHOẢNG NGÀY
    // ==============================
    if (tu_ngay > den_ngay) {
      return res.status(400).json({
        success: false,
        message: "Ngày bắt đầu không được lớn hơn ngày kết thúc.",
      });
    }

    const tu_thang = tu_ngay.slice(0, 7);
    const den_thang = getNextMonth(den_ngay);

    // ==============================
    // LẤY DỮ LIỆU TỪ MODEL
    // ==============================
    const [
      doanhThuNgay,
      doanhThuThang,
      monBanChay,
      donHang,
      giaVonTheoNgay,
    ] = await Promise.all([
      thongKeModel.getDoanhThuNgay(
        tu_ngay,
        den_ngay
      ),

      thongKeModel.getDoanhThuThang(
        tu_thang,
        den_thang
      ),

      thongKeModel.getMonBanChay(),

      thongKeModel.getDanhSachDonHang(),

      thongKeModel.getLoiNhuanTheoNgay(
        tu_ngay,
        den_ngay
      ),
    ]);

    // ==============================
    // 1. TỔNG QUAN DOANH THU
    // LẤY TRỰC TIẾP TỪ VIEW
    // ==============================
    const tongQuan = doanhThuNgay.reduce(
      (result, row) => {
        result.so_hoa_don += toNumber(row.so_hoa_don);

        result.tong_tien_hang += toNumber(
          row.tong_tien_hang
        );

        result.tong_giam_gia += toNumber(
          row.tong_giam_gia
        );

        result.tong_thue += toNumber(
          row.tong_thue
        );

        result.doanh_thu += toNumber(
          row.doanh_thu
        );

        return result;
      },
      {
        so_hoa_don: 0,
        tong_tien_hang: 0,
        tong_giam_gia: 0,
        tong_thue: 0,
        doanh_thu: 0,
      }
    );

    // ==============================
    // 2. TẠO MAP GIÁ VỐN THEO NGÀY
    // ==============================
    const mapGiaVon = new Map();

    giaVonTheoNgay.forEach((row) => {
      const ngay = String(row.ngay).slice(0, 10);

      mapGiaVon.set(
        ngay,
        toNumber(row.gia_von)
      );
    });

    // ==============================
    // 3. DOANH THU THUẦN + GIÁ VỐN
    // DOANH THU THUẦN = TIỀN HÀNG - GIẢM GIÁ
    // ==============================
    const loiNhuanNgay = doanhThuNgay.map((row) => {
      const ngay = String(row.ngay).slice(0, 10);

      const doanhThuThuan =
        toNumber(row.tong_tien_hang) -
        toNumber(row.tong_giam_gia);

      const giaVon = mapGiaVon.get(ngay) || 0;

      return {
        ngay,

        so_hoa_don: toNumber(row.so_hoa_don),

        doanh_thu_thuan: doanhThuThuan,

        gia_von: giaVon,

        loi_nhuan: doanhThuThuan - giaVon,
      };
    });

    // ==============================
    // 4. TỔNG QUAN LỢI NHUẬN
    // ==============================
    const tongQuanLoiNhuan = loiNhuanNgay.reduce(
      (result, row) => {
        result.so_hoa_don += row.so_hoa_don;

        result.doanh_thu_thuan +=
          row.doanh_thu_thuan;

        result.gia_von += row.gia_von;

        result.loi_nhuan += row.loi_nhuan;

        return result;
      },
      {
        so_hoa_don: 0,
        doanh_thu_thuan: 0,
        gia_von: 0,
        loi_nhuan: 0,
      }
    );

    // ==============================
    // 5. TỶ LỆ LỢI NHUẬN
    // ==============================
    tongQuanLoiNhuan.ty_le_loi_nhuan =
      tongQuanLoiNhuan.doanh_thu_thuan > 0
        ? Number(
            (
              (tongQuanLoiNhuan.loi_nhuan /
                tongQuanLoiNhuan.doanh_thu_thuan) *
              100
            ).toFixed(2)
          )
        : 0;

    // ==============================
    // 6. TRẢ KẾT QUẢ
    // ==============================
    return res.status(200).json({
      success: true,

      message: "Lấy dữ liệu thống kê thành công.",

      data: {
        bo_loc: {
          tu_ngay,
          den_ngay,
        },

        tong_quan: tongQuan,

        tong_quan_loi_nhuan: tongQuanLoiNhuan,

        doanh_thu_ngay: doanhThuNgay,

        doanh_thu_thang: doanhThuThang,

        loi_nhuan_theo_ngay: loiNhuanNgay,

        mon_ban_chay: monBanChay,

        don_hang: donHang,
      },
    });
  } catch (error) {
    console.error("Lỗi thống kê:", error);

    return res.status(500).json({
      success: false,

      message: "Không thể lấy dữ liệu thống kê.",

      error:
        process.env.NODE_ENV === "development"
          ? error.message
          : undefined,
    });
  }
};
