// ======================================================
// 1. IMPORT MODEL
// ======================================================

const thongKeModel = require("../models/thongKeModel");

// ======================================================
// 2. CÁC HÀM HỖ TRỢ XỬ LÝ NGÀY VÀ DỮ LIỆU
// ======================================================

// 2.1. Kiểm tra ngày có đúng định dạng YYYY-MM-DD và hợp lệ.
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

// 2.2. Lấy ngày hiện tại theo múi giờ Việt Nam.
function getTodayVietnam() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

// 2.3. Lấy ngày đầu tiên của tháng từ ngày được truyền vào.
function getFirstDayOfMonth(dateString) {
  return `${dateString.slice(0, 7)}-01`;
}

// 2.4. Lấy tháng kế tiếp theo định dạng YYYY-MM.
function getNextMonth(dateString) {
  const [year, month] = dateString
    .slice(0, 7)
    .split("-")
    .map(Number);

  const nextYear = month === 12 ? year + 1 : year;
  const nextMonth = month === 12 ? 1 : month + 1;

  return `${nextYear}-${String(nextMonth).padStart(2, "0")}`;
}

// 2.5. Chuyển giá trị sang kiểu Number, mặc định bằng 0.
function toNumber(value) {
  return Number(value) || 0;
}

// 2.6. Chuẩn hóa ngày về định dạng YYYY-MM-DD.
function chuanHoaNgay(value) {
  if (value instanceof Date) {
    const year = value.getFullYear();
    const month = String(value.getMonth() + 1).padStart(2, "0");
    const day = String(value.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  }

  return String(value ?? "").slice(0, 10);
}

// ======================================================
// 3. LẤY DỮ LIỆU THỐNG KÊ
// ======================================================

exports.getThongKe = async (req, res) => {
  try {
    // 3.1. Xác định khoảng thời gian thống kê.
    const today = getTodayVietnam();

    const tu_ngay =
      req.query.tu_ngay || getFirstDayOfMonth(today);

    const den_ngay =
      req.query.den_ngay || today;

    // 3.2. Kiểm tra định dạng và tính hợp lệ của ngày.
    if (!isValidDate(tu_ngay) || !isValidDate(den_ngay)) {
      return res.status(400).json({
        success: false,
        message: "Ngày bắt đầu hoặc ngày kết thúc không hợp lệ.",
      });
    }

    // 3.3. Kiểm tra ngày bắt đầu không được lớn hơn ngày kết thúc.
    if (tu_ngay > den_ngay) {
      return res.status(400).json({
        success: false,
        message: "Ngày bắt đầu không được lớn hơn ngày kết thúc.",
      });
    }

    // 3.4. Xác định khoảng tháng phục vụ thống kê doanh thu.
    const tu_thang = tu_ngay.slice(0, 7);
    const den_thang = getNextMonth(den_ngay);

    // 3.5. Lấy đồng thời các dữ liệu thống kê từ Model.
    const [
      doanhThuNgay,
      doanhThuThang,
      monBanChay,
      donHang,
      giaVonTheoNgay,
    ] = await Promise.all([
      thongKeModel.getDoanhThuNgay(tu_ngay, den_ngay),
      thongKeModel.getDoanhThuThang(tu_thang, den_thang),
      thongKeModel.getMonBanChay(),
      thongKeModel.getDanhSachDonHang(tu_ngay, den_ngay),
      thongKeModel.getLoiNhuanTheoNgay(tu_ngay, den_ngay),
    ]);

    // ==================================================
    // 4. TỔNG HỢP DOANH THU
    // ==================================================

    // 4.1. Tính tổng số hóa đơn, tiền hàng, giảm giá, thuế,
    // phụ thu và doanh thu trong khoảng thời gian đã chọn.
    const tongQuan = doanhThuNgay.reduce(
      (result, row) => {
        result.so_hoa_don += toNumber(row.so_hoa_don);
        result.tong_tien_hang += toNumber(row.tong_tien_hang);
        result.tong_giam_gia += toNumber(row.tong_giam_gia);
        result.tong_thue += toNumber(row.tong_thue);
        result.doanh_thu += toNumber(row.doanh_thu);

        // Phụ thu được lấy từ dữ liệu do Model cung cấp.
        result.tong_phu_thu += toNumber(row.tong_phu_thu);

        return result;
      },
      {
        so_hoa_don: 0,
        tong_tien_hang: 0,
        tong_giam_gia: 0,
        tong_thue: 0,
        tong_phu_thu: 0,
        doanh_thu: 0,
      }
    );

    // ==================================================
    // 5. XỬ LÝ GIÁ VỐN THEO NGÀY
    // ==================================================

    // 5.1. Tạo Map để tra cứu giá vốn theo từng ngày.
    const mapGiaVon = new Map();

    giaVonTheoNgay.forEach((row) => {
      const ngay = chuanHoaNgay(row.ngay);
      mapGiaVon.set(ngay, toNumber(row.gia_von));
    });

    // ==================================================
    // 6. TÍNH DOANH THU THUẦN VÀ LỢI NHUẬN THEO NGÀY
    // ==================================================

    // 6.1. Kết hợp doanh thu và giá vốn của từng ngày.
    const loiNhuanNgay = doanhThuNgay.map((row) => {
      const ngay = chuanHoaNgay(row.ngay);

      // Doanh thu thuần = Tiền hàng - Giảm giá.
      const doanhThuThuan =
        toNumber(row.tong_tien_hang) -
        toNumber(row.tong_giam_gia);

      // Lấy giá vốn tương ứng với ngày thống kê.
      const giaVon = mapGiaVon.get(ngay) ?? 0;

      return {
        ngay,
        so_hoa_don: toNumber(row.so_hoa_don),
        doanh_thu_thuan: doanhThuThuan,
        gia_von: giaVon,
        loi_nhuan: doanhThuThuan - giaVon,
      };
    });

    // ==================================================
    // 7. TỔNG HỢP LỢI NHUẬN
    // ==================================================

    // 7.1. Tính tổng hóa đơn, doanh thu thuần, giá vốn
    // và lợi nhuận trong toàn bộ khoảng thời gian.
    const tongQuanLoiNhuan = loiNhuanNgay.reduce(
      (result, row) => {
        result.so_hoa_don += row.so_hoa_don;
        result.doanh_thu_thuan += row.doanh_thu_thuan;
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

    // ==================================================
    // 8. TÍNH TỶ LỆ LỢI NHUẬN
    // ==================================================

    // 8.1. Tính tỷ lệ lợi nhuận trên doanh thu thuần (%).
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

    // ==================================================
    // 9. TRẢ KẾT QUẢ THỐNG KÊ
    // ==================================================

    return res.status(200).json({
      success: true,
      message: "Lấy dữ liệu thống kê thành công.",
      data: {
        // 9.1. Khoảng thời gian được chọn.
        bo_loc: {
          tu_ngay,
          den_ngay,
        },

        // 9.2. Dữ liệu tổng quan doanh thu và lợi nhuận.
        tong_quan: tongQuan,
        tong_quan_loi_nhuan: tongQuanLoiNhuan,

        // 9.3. Dữ liệu thống kê chi tiết.
        doanh_thu_ngay: doanhThuNgay,
        doanh_thu_thang: doanhThuThang,
        loi_nhuan_theo_ngay: loiNhuanNgay,
        mon_ban_chay: monBanChay,
        don_hang: donHang,
      },
    });
  } catch (error) {
    // 9.4. Xử lý lỗi trong quá trình thống kê.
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