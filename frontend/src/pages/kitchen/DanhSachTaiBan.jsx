// ======================================================
// 1. IMPORT THƯ VIỆN VÀ COMPONENT
// ======================================================

import { FiAlertCircle } from "react-icons/fi";

import {
  API_COLUMNS,
  TRANG_THAI,
  normalizeStatus,
} from "./bepUtils";

import TheDonBep from "./TheDonBep";

// ======================================================
// 2. CẤU HÌNH CỘT TRẠNG THÁI KHÁC
// ======================================================

// Cột dành cho các đơn không xác định được trạng thái chế biến.
const COT_KHAC = {
  key: "__khac",
  title: "Chưa xác định trạng thái",
  icon: FiAlertCircle,
};

// ======================================================
// 3. XÁC ĐỊNH TRẠNG THÁI CHUNG CỦA ĐƠN HÀNG
// ======================================================

// Xác định trạng thái đại diện của đơn dựa trên trạng thái các món.
const getTrangThaiDon = (don) => {
  const items = Array.isArray(don?.items)
    ? don.items
    : [];

  // Đơn không có món được xếp vào nhóm chưa xác định trạng thái.
  if (items.length === 0) return "__khac";

  // Chuẩn hóa trạng thái của từng món trong đơn.
  const statuses = items.map((item) =>
    normalizeStatus(
      item?._trangThai || item?.trang_thai
    )
  );

  // Tất cả món đã hoàn thành thì đơn được xem là hoàn thành.
  if (
    statuses.every(
      (status) =>
        status === TRANG_THAI.HOAN_THANH
    )
  ) {
    return TRANG_THAI.HOAN_THANH;
  }

  // Có ít nhất một món đang chế biến thì đơn thuộc nhóm đang chế biến.
  if (
    statuses.some(
      (status) =>
        status === TRANG_THAI.DANG_LAM
    )
  ) {
    return TRANG_THAI.DANG_LAM;
  }

  // Có ít nhất một món chờ chế biến thì đơn thuộc nhóm chờ chế biến.
  if (
    statuses.some(
      (status) => status === TRANG_THAI.CHO
    )
  ) {
    return TRANG_THAI.CHO;
  }

  // Các trường hợp còn lại được xếp vào nhóm chưa xác định.
  return "__khac";
};

// ======================================================
// 4. DANH SÁCH ĐƠN GỌI MÓN TẠI BÀN
// ======================================================

export default function DanhSachTaiBan({
  // Danh sách đơn gọi món tại bàn
  donHang = [],

  // Trạng thái đang được chọn để lọc
  boLoc = "all",

  // Mã đơn đang trong quá trình cập nhật
  donDangCapNhat,

  // Hàm xử lý cập nhật trạng thái đơn
  onCapNhat,
}) {

  // ====================================================
  // 5. XÁC ĐỊNH CÁC CỘT TRẠNG THÁI HỢP LỆ
  // ====================================================

  // Lấy danh sách khóa trạng thái từ cấu hình API_COLUMNS.
  const cacKeyCot = API_COLUMNS.map(
    (column) => column.key
  );

  // Gắn trạng thái chung cho từng đơn hàng.
  const donCoTrangThai = donHang.map((don) => ({
    don,
    trangThai: getTrangThaiDon(don),
  }));

  // ====================================================
  // 6. LỌC DANH SÁCH ĐƠN THEO TRẠNG THÁI
  // ====================================================

  // Nếu chọn tất cả thì giữ nguyên danh sách.
  // Ngược lại, chỉ lấy các đơn có trạng thái tương ứng.
  const danhSachLoc =
    boLoc === "all"
      ? donCoTrangThai
      : donCoTrangThai.filter(
          (item) => item.trangThai === boLoc
        );

  // ====================================================
  // 7. XÁC ĐỊNH CÁC CỘT CẦN HIỂN THỊ
  // ====================================================

  // Khi xem tất cả, hiển thị các cột trạng thái hợp lệ
  // và thêm cột dành cho đơn chưa xác định trạng thái.
  const cotHienThi =
    boLoc === "all"
      ? [...API_COLUMNS, COT_KHAC]
      : [
          ...API_COLUMNS.filter(
            (column) => column.key === boLoc
          ),
          ...(boLoc === "__khac"
            ? [COT_KHAC]
            : []),
        ];

  // ====================================================
  // 8. NHÓM ĐƠN HÀNG THEO TỪNG CỘT TRẠNG THÁI
  // ====================================================

  // Gắn danh sách đơn tương ứng với từng cột.
  // Chỉ giữ lại những cột có đơn hàng.
  const cotCoDon = cotHienThi
    .map((column) => ({
      column,
      orders: danhSachLoc
        .filter((item) =>
          column.key === COT_KHAC.key
            ? !cacKeyCot.includes(item.trangThai)
            : item.trangThai === column.key
        )
        .map((item) => item.don),
    }))
    .filter(
      (group) => group.orders.length > 0
    );

  // ====================================================
  // 9. TÍNH TỔNG SỐ ĐƠN ĐANG HIỂN THỊ
  // ====================================================

  // Cộng số lượng đơn của tất cả các cột có dữ liệu.
  const tongDonHienThi = cotCoDon.reduce(
    (sum, group) =>
      sum + group.orders.length,
    0
  );

  // ====================================================
  // 10. HIỂN THỊ DANH SÁCH ĐƠN GỌI MÓN
  // ====================================================

  return (
    <section className="space-y-5">

      {/* ==================================================
          10.1. HIỂN THỊ CÁC NHÓM ĐƠN THEO TRẠNG THÁI
      ================================================== */}

      {cotCoDon.map(({ column, orders }) => {
        // Lấy biểu tượng tương ứng với từng trạng thái.
        const Icon = column.icon;

        return (
          <div
            key={column.key}
            className="space-y-3"
          >

            {/* Tiêu đề cột và số lượng đơn hàng */}
            <h3 className="flex items-center gap-2 text-sm font-bold text-[#5c4033]">
              {Icon && <Icon size={15} />}

              {column.title}

              <span className="rounded-full bg-[#f1e5d5] px-2 py-0.5 text-xs text-[#79563d]">
                {orders.length} đơn
              </span>
            </h3>

            {/* Danh sách thẻ đơn gọi món trong từng trạng thái */}
            <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-2">
              {orders.map((don, index) => (
                <TheDonBep
                  key={
                    don.key ||
                    don._id ||
                    don.id ||
                    index
                  }
                  don={don}
                  dangCapNhat={
                    donDangCapNhat === don.key
                  }
                  onCapNhat={onCapNhat}
                />
              ))}
            </div>
          </div>
        );
      })}

      {/* ==================================================
          10.2. TRẠNG THÁI RỖNG KHI KHÔNG CÓ ĐƠN
      ================================================== */}

      {tongDonHienThi === 0 && (
        <div className="rounded-2xl border border-[#e9dfd2] bg-white px-5 py-12 text-center shadow-sm">
          <FiAlertCircle
            size={30}
            className="mx-auto text-[#c8a97e]"
          />

          <p className="mt-3 font-semibold text-[#5c4033]">
            Không có đơn gọi món
          </p>

          <p className="mt-2 text-sm text-stone-500">
            Không tìm thấy đơn nào trong trạng thái
            hoặc khoảng thời gian đã chọn.
          </p>
        </div>
      )}
    </section>
  );
}