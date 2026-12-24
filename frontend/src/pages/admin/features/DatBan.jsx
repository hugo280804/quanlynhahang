import { useCallback, useEffect, useMemo, useState } from "react";
import {
  FiCalendar,
  FiClock,
  FiUsers,
  FiSearch,
  FiRefreshCw,
  FiEye,
  FiCheckCircle,
  FiXCircle,
  FiMapPin,
  FiPhone,
  FiMail,
  FiCoffee,
  FiX,
  FiGrid,
  FiClipboard,
  FiAlertCircle,
  FiUser,
  FiChevronDown,
  FiDollarSign,
  FiTrash2,
} from "react-icons/fi";

import {
  layDanhSachDatBan,
  layChiTietDatBan,
  capNhatTrangThaiDatBan,
  xoaNhieuDatBan,
} from "../../../services/datBanService";

// ======================================================
// 1. HÀM HỖ TRỢ ĐỊNH DẠNG DỮ LIỆU
// ======================================================

// Định dạng ngày theo múi giờ Việt Nam
const formatNgay = (value) => {
  if (!value) return "--/--/----";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return String(value).slice(0, 10);
  }

  return date.toLocaleDateString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
  });
};

// Định dạng giờ theo múi giờ Việt Nam
const formatGio = (value) => {
  if (!value) return "--:--";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return String(value).slice(11, 16);
  }

  return date.toLocaleTimeString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
};

// Định dạng tiền Việt Nam
const formatTien = (value) =>
  Number(value || 0).toLocaleString("vi-VN") + "đ";

// ======================================================
// 2. HÀM KIỂM TRA ID VÀ ĐIỀU KIỆN XÓA
// ======================================================

// Chuẩn hóa và kiểm tra ID đặt bàn
const layIdDatBan = (item) => {
  const id = Number(item?.id);

  return Number.isSafeInteger(id) && id > 0 ? id : null;
};

// Chỉ cho phép xóa đơn đã hủy hoặc hoàn thành
const duDieuKienXoa = (item) => {
  return (
    ["da_huy", "hoan_thanh"].includes(item?.trang_thai) &&
    layIdDatBan(item) !== null
  );
};

// ======================================================
// 3. CẤU HÌNH TRẠNG THÁI ĐẶT BÀN
// ======================================================

const TRANG_THAI = {
  cho_xac_nhan: {
    ten: "Chờ xác nhận",
    mau: "bg-amber-50 text-amber-700 border-amber-200",
  },
  da_xac_nhan: {
    ten: "Đã xác nhận",
    mau: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  da_huy: {
    ten: "Đã hủy",
    mau: "bg-red-50 text-red-700 border-red-200",
  },
  hoan_thanh: {
    ten: "Hoàn thành",
    mau: "bg-blue-50 text-blue-700 border-blue-200",
  },
};

// ======================================================
// 4. COMPONENT HIỂN THỊ TRẠNG THÁI ĐẶT BÀN
// ======================================================

function TrangThaiBadge({ status }) {
  const item = TRANG_THAI[status] || {
    ten: status || "Không xác định",
    mau: "bg-gray-100 text-gray-600 border-gray-200",
  };

  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full border px-3 py-1 text-xs font-semibold ${item.mau}`}
    >
      {item.ten}
    </span>
  );
}

// ======================================================
// 5. COMPONENT HIỂN THỊ TRẠNG THÁI TIỀN CỌC
// ======================================================

function TrangThaiCocBadge({ status, tienCoc }) {
  // Không yêu cầu đặt cọc
  if (Number(tienCoc || 0) <= 0) {
    return (
      <span className="inline-flex whitespace-nowrap rounded-full border border-gray-200 bg-gray-50 px-3 py-1 text-xs font-semibold text-gray-500">
        Không yêu cầu cọc
      </span>
    );
  }

  // Tiền cọc đã được thanh toán
  if (status === "da_thanh_toan") {
    return (
      <span className="inline-flex whitespace-nowrap items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
        <FiCheckCircle size={13} />
        Đã thanh toán
      </span>
    );
  }

  // Tiền cọc đã hết hạn
  if (status === "het_han") {
    return (
      <span className="inline-flex whitespace-nowrap rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-semibold text-red-700">
        Hết hạn cọc
      </span>
    );
  }

  // Các trạng thái còn lại
  return (
    <span className="inline-flex whitespace-nowrap rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
      Chờ thanh toán
    </span>
  );
}

// ======================================================
// 6. COMPONENT HIỂN THỊ THÔNG TIN TIỀN CỌC
// ======================================================

function ThongTinTienCoc({ data }) {
  const tienCoc = Number(data?.tien_coc || 0);

  return (
    <div className="rounded-xl border border-[#eee4d8] bg-[#fffaf3] p-4">
      <div className="mb-3 flex items-center gap-2">
        <FiDollarSign className="text-[#a67c52]" size={19} />
        <h3 className="font-bold text-[#5c4033]">
          Thông tin đặt cọc
        </h3>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <p className="text-xs text-gray-500">
            Số tiền cần đặt cọc
          </p>
          <p className="mt-1 text-lg font-bold text-[#8b6848]">
            {formatTien(tienCoc)}
          </p>
        </div>

        <div>
          <p className="text-xs text-gray-500">
            Tỷ lệ đặt cọc
          </p>
          <p className="mt-1 font-semibold text-gray-800">
            {Number(data?.phan_tram_coc || 0)}%
          </p>
        </div>

        <div>
          <p className="text-xs text-gray-500">
            Trạng thái thanh toán
          </p>
          <div className="mt-2">
            <TrangThaiCocBadge
              status={data?.trang_thai_coc}
              tienCoc={tienCoc}
            />
          </div>
        </div>

        {data?.thoi_gian_thanh_toan_coc && (
          <div>
            <p className="text-xs text-gray-500">
              Thời gian thanh toán
            </p>
            <p className="mt-1 text-sm font-semibold text-emerald-700">
              {formatNgay(data.thoi_gian_thanh_toan_coc)}{" "}
              {formatGio(data.thoi_gian_thanh_toan_coc)}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

// ======================================================
// 7. COMPONENT MODAL CHI TIẾT ĐẶT BÀN
// ======================================================

function ModalChiTiet({ data, onClose }) {
  if (!data) return null;

  // Hỗ trợ nhiều tên thuộc tính dữ liệu chi tiết
  const chiTiet =
    data.chi_tiet ||
    data.chiTiet ||
    data.danh_sach_mon ||
    [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 7.1. TIÊU ĐỀ MODAL */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#eee4d8] bg-[#fffaf3] px-6 py-4">
          <div>
            <p className="text-sm text-[#987b60]">
              Thông tin đơn đặt bàn
            </p>
            <h2 className="mt-1 text-xl font-bold text-[#5c4033]">
              {data.ma_dat_ban || `DB${data.id}`}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-gray-500 hover:bg-[#f1e8dc]"
          >
            <FiX size={21} />
          </button>
        </div>

        <div className="space-y-6 p-6">
          {/* 7.2. THÔNG TIN KHÁCH HÀNG */}
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-bold text-[#5c4033]">
              Thông tin khách hàng
            </h3>
            <TrangThaiBadge status={data.trang_thai} />
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="flex gap-3">
              <FiUser className="mt-1 text-[#a67c52]" size={18} />
              <div>
                <p className="text-xs text-gray-500">
                  Tên khách hàng
                </p>
                <p className="font-semibold text-gray-800">
                  {data.ten_khach || "Chưa có thông tin"}
                </p>
              </div>
            </div>

            <div className="flex gap-3">
              <FiPhone className="mt-1 text-[#a67c52]" size={18} />
              <div>
                <p className="text-xs text-gray-500">
                  Số điện thoại
                </p>
                <p className="font-semibold text-gray-800">
                  {data.so_dien_thoai || "--"}
                </p>
              </div>
            </div>

            <div className="flex gap-3">
              <FiMail className="mt-1 text-[#a67c52]" size={18} />
              <div>
                <p className="text-xs text-gray-500">Email</p>
                <p className="break-all font-semibold text-gray-800">
                  {data.email || "--"}
                </p>
              </div>
            </div>

            <div className="flex gap-3">
              <FiCalendar className="mt-1 text-[#a67c52]" size={18} />
              <div>
                <p className="text-xs text-gray-500">Ngày đặt</p>
                <p className="font-semibold text-gray-800">
                  {formatNgay(data.thoi_gian_dat)}
                </p>
              </div>
            </div>

            <div className="flex gap-3">
              <FiClock className="mt-1 text-[#a67c52]" size={18} />
              <div>
                <p className="text-xs text-gray-500">Giờ đặt</p>
                <p className="font-semibold text-gray-800">
                  {formatGio(data.thoi_gian_dat)}
                </p>
              </div>
            </div>

            <div className="flex gap-3">
              <FiUsers className="mt-1 text-[#a67c52]" size={18} />
              <div>
                <p className="text-xs text-gray-500">
                  Số lượng khách
                </p>
                <p className="font-semibold text-gray-800">
                  {data.so_nguoi || 0} người
                </p>
              </div>
            </div>

            <div className="flex gap-3">
              <FiMapPin className="mt-1 text-[#a67c52]" size={18} />
              <div>
                <p className="text-xs text-gray-500">Khu vực</p>
                <p className="font-semibold text-gray-800">
                  {data.ten_khu_vuc || "Chưa chọn"}
                </p>
              </div>
            </div>

            <div className="flex gap-3">
              <FiGrid className="mt-1 text-[#a67c52]" size={18} />
              <div>
                <p className="text-xs text-gray-500">Bàn</p>
                <p className="font-semibold text-gray-800">
                  {data.ma_ban || "Chưa xếp bàn"}
                </p>
              </div>
            </div>
          </div>

          {/* 7.3. THÔNG TIN TIỀN CỌC */}
          <ThongTinTienCoc data={data} />

          {/* 7.4. GHI CHÚ VÀ LÝ DO HỦY */}
          <div className="rounded-xl bg-[#faf6f0] p-4">
            <h3 className="mb-2 text-sm font-bold text-[#5c4033]">
              Ghi chú của khách
            </h3>
            <p className="text-sm text-gray-600">
              {data.ghi_chu || "Không có ghi chú."}
            </p>
          </div>

          {data.ly_do_huy && (
            <div className="rounded-xl bg-red-50 p-4">
              <h3 className="mb-1 text-sm font-bold text-red-700">
                Lý do hủy
              </h3>
              <p className="text-sm text-red-600">
                {data.ly_do_huy}
              </p>
            </div>
          )}

          {/* 7.5. DANH SÁCH MÓN ĂN VÀ COMBO ĐẶT TRƯỚC */}
          <div>
            <h3 className="mb-3 flex items-center gap-2 font-bold text-[#5c4033]">
              <FiCoffee />
              Món ăn / Combo đặt trước
            </h3>

            {chiTiet.length > 0 ? (
              <div className="overflow-hidden rounded-xl border border-[#eee4d8]">
                {chiTiet.map((item, index) => (
                  <div
                    key={item.id || index}
                    className="flex items-center justify-between gap-3 border-b border-[#eee4d8] p-3 last:border-0"
                  >
                    <div>
                      <p className="font-medium text-gray-800">
                        {item.ten_mon ||
                          item.ten_combo ||
                          item.ten ||
                          "Sản phẩm"}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        Số lượng: {item.so_luong || 1}
                      </p>
                    </div>

                    <p className="whitespace-nowrap text-sm font-semibold text-[#8b6848]">
                      {formatTien(
                        Number(item.don_gia || item.gia || 0) *
                          Number(item.so_luong || 1)
                      )}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="rounded-xl bg-gray-50 p-4 text-sm text-gray-500">
                Khách chưa đặt trước món ăn hoặc combo.
              </p>
            )}
          </div>
        </div>

        {/* 7.6. NÚT ĐÓNG MODAL */}
        <div className="border-t border-[#eee4d8] p-5 text-right">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-[#5c4033] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#765440]"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}

// ======================================================
// 8. COMPONENT TRANG QUẢN LÝ ĐẶT BÀN
// ======================================================

export default function QuanLyDatBan() {
  // ======================================================
  // 8.1. KHAI BÁO STATE
  // ======================================================

  // Dữ liệu đặt bàn và trạng thái tải dữ liệu
  const [danhSach, setDanhSach] = useState([]);
  const [dangTai, setDangTai] = useState(true);
  const [loi, setLoi] = useState("");

  // Tìm kiếm, lọc và xem chi tiết
  const [tuKhoa, setTuKhoa] = useState("");
  const [boLoc, setBoLoc] = useState("tat_ca");
  const [chiTiet, setChiTiet] = useState(null);
  const [dangXuLy, setDangXuLy] = useState(null);

  // Phân trang
  const [trangHienTai, setTrangHienTai] = useState(1);
  const [soLuongMoiTrang, setSoLuongMoiTrang] = useState(10);

  // Chọn và xóa nhiều đơn đặt bàn
  const [danhSachDaChon, setDanhSachDaChon] = useState([]);
  const [dangXoaNhieu, setDangXoaNhieu] = useState(false);

  // ======================================================
  // 9. TẢI DANH SÁCH ĐẶT BÀN
  // ======================================================

  const taiDanhSach = useCallback(async (hienThiLoading = true) => {
    try {
      if (hienThiLoading) setDangTai(true);
      setLoi("");

      const data = await layDanhSachDatBan();
      setDanhSach(Array.isArray(data) ? data : []);
    } catch (error) {
      setLoi(error.message || "Không thể tải danh sách đặt bàn.");
    } finally {
      if (hienThiLoading) setDangTai(false);
    }
  }, []);

  // Tải dữ liệu khi component được khởi tạo
  useEffect(() => {
    taiDanhSach();
  }, [taiDanhSach]);

  // Tự động làm mới danh sách mỗi 5 giây
  useEffect(() => {
    const timer = setInterval(() => {
      taiDanhSach(false);
    }, 5000);

    return () => clearInterval(timer);
  }, [taiDanhSach]);

  // ======================================================
  // 10. ĐỒNG BỘ DỮ LIỆU MODAL CHI TIẾT
  // ======================================================

  useEffect(() => {
    if (!chiTiet?.id) return;

    const itemMoi = danhSach.find(
      (item) => Number(item.id) === Number(chiTiet.id)
    );

    if (itemMoi) {
      setChiTiet((prev) => ({
        ...prev,
        trang_thai: itemMoi.trang_thai,
        tien_coc: itemMoi.tien_coc,
        phan_tram_coc: itemMoi.phan_tram_coc,
        trang_thai_coc: itemMoi.trang_thai_coc,
        thoi_gian_thanh_toan_coc:
          itemMoi.thoi_gian_thanh_toan_coc,
      }));
    } else {
      setChiTiet(null);
    }
  }, [danhSach, chiTiet?.id]);

  // ======================================================
  // 11. TÍNH TOÁN THỐNG KÊ ĐẶT BÀN
  // ======================================================

  const thongKe = useMemo(
    () => ({
      tatCa: danhSach.length,
      choXacNhan: danhSach.filter(
        (item) => item.trang_thai === "cho_xac_nhan"
      ).length,
      daXacNhan: danhSach.filter(
        (item) => item.trang_thai === "da_xac_nhan"
      ).length,
      daHuy: danhSach.filter(
        (item) => item.trang_thai === "da_huy"
      ).length,
    }),
    [danhSach]
  );

  // ======================================================
  // 12. TÌM KIẾM VÀ LỌC ĐẶT BÀN
  // ======================================================

  const danhSachLoc = useMemo(() => {
    const keyword = tuKhoa.trim().toLowerCase();

    return danhSach.filter((item) => {
      const ma = String(
        item.ma_dat_ban || item.id || ""
      ).toLowerCase();

      const ten = String(
        item.ten_khach || ""
      ).toLowerCase();

      const sdt = String(
        item.so_dien_thoai || ""
      );

      // Tìm theo mã đặt bàn, tên khách hoặc số điện thoại
      const khopTuKhoa =
        !keyword ||
        ma.includes(keyword) ||
        ten.includes(keyword) ||
        sdt.includes(keyword);

      // Lọc theo trạng thái
      const khopTrangThai =
        boLoc === "tat_ca" ||
        item.trang_thai === boLoc;

      return khopTuKhoa && khopTrangThai;
    });
  }, [danhSach, tuKhoa, boLoc]);

  // ======================================================
  // 13. PHÂN TRANG DANH SÁCH
  // ======================================================

  // Tổng số trang
  const tongSoTrang = Math.ceil(
    danhSachLoc.length / soLuongMoiTrang
  );

  // Lấy dữ liệu theo trang hiện tại
  const danhSachPhanTrang = useMemo(() => {
    const batDau =
      (trangHienTai - 1) * soLuongMoiTrang;

    return danhSachLoc.slice(
      batDau,
      batDau + soLuongMoiTrang
    );
  }, [danhSachLoc, trangHienTai, soLuongMoiTrang]);

  // Xác định vị trí bản ghi đầu tiên và cuối cùng
  const viTriBatDau =
    danhSachLoc.length === 0
      ? 0
      : (trangHienTai - 1) * soLuongMoiTrang + 1;

  const viTriKetThuc = Math.min(
    trangHienTai * soLuongMoiTrang,
    danhSachLoc.length
  );

  // Đưa về trang đầu khi thay đổi điều kiện lọc
  useEffect(() => {
    setTrangHienTai(1);
  }, [tuKhoa, boLoc, soLuongMoiTrang]);

  // Đảm bảo trang hiện tại không vượt quá tổng số trang
  useEffect(() => {
    if (trangHienTai > Math.max(1, tongSoTrang)) {
      setTrangHienTai(Math.max(1, tongSoTrang));
    }
  }, [trangHienTai, tongSoTrang]);

  // ======================================================
  // 14. CHỌN NHIỀU ĐƠN ĐẶT BÀN
  // ======================================================

  // Lấy ID hợp lệ của các đơn đủ điều kiện xóa trên trang hiện tại
  const idsTrangHienTai = useMemo(
    () =>
      danhSachPhanTrang
        .filter(duDieuKienXoa)
        .map(layIdDatBan)
        .filter((id) => id !== null)
        .map(String),
    [danhSachPhanTrang]
  );

  // Kiểm tra tất cả đơn đủ điều kiện trên trang đã được chọn
  const tatCaTrangDuocChon =
    idsTrangHienTai.length > 0 &&
    idsTrangHienTai.every((id) =>
      danhSachDaChon.includes(id)
    );

  // Kiểm tra trạng thái chọn một phần
  const motPhanTrangDuocChon =
    idsTrangHienTai.some((id) =>
      danhSachDaChon.includes(id)
    );

  // Chọn hoặc bỏ chọn một đơn đặt bàn
  const chonMotDatBan = (id, checked) => {
    const idNumber = Number(id);

    if (
      !Number.isSafeInteger(idNumber) ||
      idNumber <= 0 ||
      dangXoaNhieu
    ) {
      return;
    }

    const normalizedId = String(idNumber);

    setDanhSachDaChon((prev) =>
      checked
        ? [...new Set([...prev, normalizedId])]
        : prev.filter((item) => item !== normalizedId)
    );
  };

  // Chọn hoặc bỏ chọn tất cả đơn trên trang hiện tại
  const chonTatCaTrang = () => {
    if (dangXoaNhieu || idsTrangHienTai.length === 0) {
      return;
    }

    if (tatCaTrangDuocChon) {
      setDanhSachDaChon((prev) =>
        prev.filter((id) => !idsTrangHienTai.includes(id))
      );
    } else {
      setDanhSachDaChon((prev) =>
        [...new Set([...prev, ...idsTrangHienTai])]
      );
    }
  };

  // Đồng bộ danh sách được chọn khi dữ liệu thay đổi
  useEffect(() => {
    const idsHopLe = new Set(
      danhSach
        .filter(duDieuKienXoa)
        .map(layIdDatBan)
        .filter((id) => id !== null)
        .map(String)
    );

    setDanhSachDaChon((prev) =>
      prev.filter((id) => idsHopLe.has(id))
    );
  }, [danhSach]);

  // ======================================================
  // 15. XỬ LÝ XÓA NHIỀU ĐƠN ĐẶT BÀN
  // ======================================================

  const xuLyXoaNhieu = async () => {
    if (!danhSachDaChon.length || dangXoaNhieu) return;

    const soLuong = danhSachDaChon.length;

    // Xác nhận trước khi xóa
    const dongY = window.confirm(
      `Bạn có chắc chắn muốn xóa ${soLuong} đơn đặt bàn đã chọn?\n\nChỉ những đơn đã hủy hoặc hoàn thành mới đủ điều kiện xóa. Dữ liệu có giao dịch liên quan sẽ được giữ lại.`
    );

    if (!dongY) return;

    try {
      setDangXoaNhieu(true);
      setLoi("");

      // Chuẩn hóa danh sách ID trước khi gửi API
      const ids = danhSachDaChon
        .map(Number)
        .filter(
          (id) => Number.isSafeInteger(id) && id > 0
        );

      if (ids.length === 0) {
        throw new Error("Không có ID đặt bàn hợp lệ để xóa.");
      }

      // Gọi API xóa nhiều đơn đặt bàn
      const result = await xoaNhieuDatBan(ids);

      const ketQua = result?.data?.ketQua || [];

      // Lấy danh sách ID xóa thành công
      const idsDaXoa = ketQua
        .filter((item) => item.success)
        .map((item) => String(item.id));

      // Cập nhật danh sách sau khi xóa
      setDanhSach((prev) =>
        prev.filter(
          (item) => !idsDaXoa.includes(String(layIdDatBan(item)))
        )
      );

      // Bỏ chọn các đơn đã xử lý thành công
      setDanhSachDaChon((prev) =>
        prev.filter((id) => !idsDaXoa.includes(id))
      );

      const daXoa = Number(result?.data?.daXoa || 0);
      const thatBai = Number(result?.data?.thatBai || 0);

      // Thông báo kết quả xóa
      if (thatBai > 0) {
        const lyDo = ketQua
          .filter((item) => !item.success)
          .map((item) => `${item.id}: ${item.message}`)
          .join("\n");

        window.alert(
          `Đã xóa ${daXoa}/${soLuong} đơn đặt bàn.\n\n${thatBai} đơn không thể xóa:\n${lyDo}`
        );
      } else {
        window.alert(`Đã xóa thành công ${daXoa} đơn đặt bàn.`);
      }

      // Tải lại danh sách sau khi xóa
      await taiDanhSach(false);
    } catch (error) {
      setLoi(error.message || "Không thể xóa đặt bàn đã chọn.");
    } finally {
      setDangXoaNhieu(false);
    }
  };

  // ======================================================
  // 16. XEM CHI TIẾT ĐƠN ĐẶT BÀN
  // ======================================================

  const xemChiTiet = async (item) => {
    try {
      const data = await layChiTietDatBan(item.id);
      const ketQua = data?.data || data;

      // Kết hợp dữ liệu danh sách và dữ liệu chi tiết
      setChiTiet({
        ...item,
        ...ketQua,
      });
    } catch (error) {
      window.alert(error.message || "Không thể xem chi tiết.");
    }
  };

  // ======================================================
  // 17. CẬP NHẬT TRẠNG THÁI ĐẶT BÀN
  // ======================================================

  const xuLyTrangThai = async (item, trangThaiMoi) => {
    const ma = item.ma_dat_ban || `DB${item.id}`;

    // Xác nhận thao tác với người dùng
    const noiDung =
      trangThaiMoi === "da_xac_nhan"
        ? `Bạn có chắc muốn xác nhận đơn ${ma}?`
        : `Bạn có chắc muốn hủy đơn ${ma}?`;

    if (!window.confirm(noiDung)) return;

    try {
      setDangXuLy(item.id);

      // Gọi API cập nhật trạng thái
      await capNhatTrangThaiDatBan(
        item.id,
        trangThaiMoi
      );

      // Tải lại danh sách sau khi cập nhật
      await taiDanhSach();

      // Đồng bộ trạng thái trong modal nếu đang mở
      if (chiTiet?.id === item.id) {
        setChiTiet((prev) =>
          prev
            ? { ...prev, trang_thai: trangThaiMoi }
            : null
        );
      }

      window.alert("Cập nhật trạng thái thành công.");
    } catch (error) {
      window.alert(
        error.message || "Không thể cập nhật trạng thái."
      );
    } finally {
      setDangXuLy(null);
    }
  };

  // ======================================================
  // 18. GIAO DIỆN TRANG QUẢN LÝ ĐẶT BÀN
  // ======================================================

  return (
    <div className="min-h-screen bg-[#f7f4ef] p-4 md:p-6 lg:p-8">
      <div className="mx-auto max-w-[1500px] space-y-6">

        {/* 18.1. TIÊU ĐỀ VÀ NÚT LÀM MỚI */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm text-[#a67c52]">
              <FiClipboard />
              <span>Quản lý nhà hàng / Đặt bàn</span>
            </div>

            <h1 className="text-2xl font-bold text-[#5c4033] md:text-3xl">
              Quản lý đơn đặt bàn
            </h1>

            <p className="mt-2 text-sm text-gray-500">
              Theo dõi và xử lý yêu cầu đặt bàn của khách hàng.
            </p>
          </div>

          <button
            type="button"
            onClick={() => taiDanhSach()}
            disabled={dangTai || dangXoaNhieu}
            className="flex items-center gap-2 rounded-xl border border-[#d9c7b3] bg-white px-4 py-3 text-sm font-semibold text-[#76563b] shadow-sm transition hover:bg-[#fffaf3] disabled:opacity-60"
          >
            <FiRefreshCw
              className={dangTai ? "animate-spin" : ""}
            />
            Làm mới
          </button>
        </div>

        {/* 18.2. CÁC THẺ THỐNG KÊ */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            {
              ten: "Tổng đơn đặt bàn",
              so: thongKe.tatCa,
              icon: <FiClipboard size={23} />,
              mau: "text-[#98724d] bg-[#f5eee5]",
            },
            {
              ten: "Chờ xác nhận",
              so: thongKe.choXacNhan,
              icon: <FiClock size={23} />,
              mau: "text-amber-600 bg-amber-50",
            },
            {
              ten: "Đã xác nhận",
              so: thongKe.daXacNhan,
              icon: <FiCheckCircle size={23} />,
              mau: "text-emerald-600 bg-emerald-50",
            },
            {
              ten: "Đã hủy",
              so: thongKe.daHuy,
              icon: <FiXCircle size={23} />,
              mau: "text-red-600 bg-red-50",
            },
          ].map((item) => (
            <div
              key={item.ten}
              className="rounded-2xl border border-[#eee4d8] bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">
                    {item.ten}
                  </p>

                  <p className="mt-2 text-3xl font-bold text-[#5c4033]">
                    {item.so}
                  </p>
                </div>

                <div className={`rounded-xl p-3 ${item.mau}`}>
                  {item.icon}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* 18.3. KHU VỰC DANH SÁCH ĐẶT BÀN */}
        <div className="overflow-hidden rounded-2xl border border-[#eee4d8] bg-white shadow-sm">

          {/* 18.3.1. TÌM KIẾM VÀ LỌC */}
          <div className="border-b border-[#eee4d8] p-5">
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
              <div>
                <h2 className="text-lg font-bold text-[#5c4033]">
                  Danh sách đặt bàn
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  Có {danhSachLoc.length} đơn đặt bàn
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                {/* Tìm theo mã, tên khách hoặc số điện thoại */}
                <div className="relative">
                  <FiSearch
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                    size={18}
                  />

                  <input
                    type="text"
                    value={tuKhoa}
                    onChange={(e) => setTuKhoa(e.target.value)}
                    placeholder="Tìm mã, tên, số điện thoại..."
                    className="w-full rounded-xl border border-[#e7ded3] py-3 pl-10 pr-4 text-sm outline-none transition focus:border-[#a67c52] sm:w-72"
                  />
                </div>

                {/* Lọc theo trạng thái */}
                <div className="relative">
                  <select
                    value={boLoc}
                    onChange={(e) => setBoLoc(e.target.value)}
                    className="w-full appearance-none rounded-xl border border-[#e7ded3] bg-white py-3 pl-4 pr-10 text-sm outline-none focus:border-[#a67c52]"
                  >
                    <option value="tat_ca">Tất cả trạng thái</option>
                    <option value="cho_xac_nhan">Chờ xác nhận</option>
                    <option value="da_xac_nhan">Đã xác nhận</option>
                    <option value="da_huy">Đã hủy</option>
                    <option value="hoan_thanh">Hoàn thành</option>
                  </select>

                  <FiChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
                </div>
              </div>
            </div>

            {/* 18.3.2. THANH CÔNG CỤ XÓA NHIỀU */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#eee4d8] bg-[#fffaf3] p-3">
              <div className="flex items-center gap-2 text-sm text-[#76563b]">
                <span>
                  Đã chọn{" "}
                  <strong className="text-[#5c4033]">
                    {danhSachDaChon.length}
                  </strong>{" "}
                  đơn đặt bàn
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="hidden text-xs text-gray-500 sm:inline">
                  Chỉ xóa đơn đã hủy hoặc hoàn thành
                </span>

                <button
                  type="button"
                  onClick={() => setDanhSachDaChon([])}
                  disabled={
                    danhSachDaChon.length === 0 ||
                    dangXoaNhieu
                  }
                  className="rounded-lg border border-[#d9c7b3] bg-white px-3 py-2 text-sm font-medium text-[#76563b] transition hover:bg-[#f5eee5] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Bỏ chọn
                </button>

                <button
                  type="button"
                  onClick={xuLyXoaNhieu}
                  disabled={
                    danhSachDaChon.length === 0 ||
                    dangXoaNhieu
                  }
                  className="flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {dangXoaNhieu ? (
                    <FiRefreshCw className="animate-spin" />
                  ) : (
                    <FiTrash2 />
                  )}

                  {dangXoaNhieu
                    ? "Đang xóa..."
                    : `Xóa đã chọn (${danhSachDaChon.length})`}
                </button>
              </div>
            </div>
          </div>

          {/* 18.3.3. THÔNG BÁO LỖI */}
          {loi && (
            <div className="m-5 flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <FiAlertCircle size={20} />
              <span>{loi}</span>

              <button
                type="button"
                onClick={() => taiDanhSach()}
                className="ml-auto font-semibold underline"
              >
                Thử lại
              </button>
            </div>
          )}

          {/* 18.3.4. BẢNG DANH SÁCH ĐẶT BÀN */}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1350px] text-left">
              <thead>
                <tr className="bg-[#faf6f0] text-xs uppercase tracking-wide text-[#8b7158]">
                  {/* Checkbox chọn tất cả */}
                  <th className="w-14 px-5 py-4 text-center">
                    <input
                      type="checkbox"
                      checked={tatCaTrangDuocChon}
                      ref={(element) => {
                        if (element) {
                          element.indeterminate =
                            motPhanTrangDuocChon &&
                            !tatCaTrangDuocChon;
                        }
                      }}
                      onChange={chonTatCaTrang}
                      disabled={
                        idsTrangHienTai.length === 0 ||
                        dangXoaNhieu
                      }
                      title="Chọn tất cả đơn đủ điều kiện trên trang này"
                      aria-label="Chọn tất cả đơn đủ điều kiện trên trang này"
                      className="h-4 w-4 cursor-pointer rounded border-gray-300 accent-[#8b654b] disabled:cursor-not-allowed disabled:opacity-40"
                    />
                  </th>

                  <th className="px-5 py-4">Mã đặt bàn</th>
                  <th className="px-5 py-4">Khách hàng</th>
                  <th className="px-5 py-4">Thời gian</th>
                  <th className="px-5 py-4">Số người</th>
                  <th className="px-5 py-4">Khu vực / Bàn</th>
                  <th className="px-5 py-4">Trạng thái</th>
                  <th className="px-5 py-4">Tiền cọc</th>
                  <th className="px-5 py-4">Trạng thái cọc</th>
                  <th className="px-5 py-4 text-center">Thao tác</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#f0e9e0]">
                {/* Trạng thái đang tải */}
                {dangTai ? (
                  <tr>
                    <td
                      colSpan="10"
                      className="py-16 text-center text-gray-500"
                    >
                      <FiRefreshCw
                        className="mx-auto mb-3 animate-spin"
                        size={24}
                      />
                      Đang tải danh sách đặt bàn...
                    </td>
                  </tr>
                ) : danhSachLoc.length === 0 ? (
                  /* Không có dữ liệu phù hợp */
                  <tr>
                    <td colSpan="10" className="py-16 text-center">
                      <FiClipboard
                        className="mx-auto mb-3 text-gray-300"
                        size={38}
                      />

                      <p className="font-semibold text-gray-600">
                        Không tìm thấy đơn đặt bàn
                      </p>

                      <p className="mt-1 text-sm text-gray-400">
                        Thử thay đổi từ khóa hoặc bộ lọc.
                      </p>
                    </td>
                  </tr>
                ) : (
                  /* Hiển thị danh sách đơn đặt bàn */
                  danhSachPhanTrang.map((item) => {
                    const id = layIdDatBan(item);
                    const duocChon = duDieuKienXoa(item);

                    const daChon =
                      duocChon &&
                      danhSachDaChon.includes(String(id));

                    return (
                      <tr
                        key={item.id}
                        className={`transition ${
                          daChon
                            ? "bg-[#fff8ed]"
                            : "hover:bg-[#fffdf9]"
                        }`}
                      >
                        {/* CHECKBOX CHỌN ĐƠN ĐẶT BÀN */}
                        <td className="px-5 py-4 text-center">
                          <input
                            type="checkbox"
                            checked={Boolean(daChon)}
                            onChange={(e) =>
                              chonMotDatBan(
                                id,
                                e.target.checked
                              )
                            }
                            disabled={
                              !duocChon || dangXoaNhieu
                            }
                            title={
                              duocChon
                                ? "Chọn đơn đặt bàn này"
                                : "Chỉ có thể chọn đơn đã hủy hoặc hoàn thành có ID hợp lệ"
                            }
                            aria-label={`Chọn ${item.ma_dat_ban || `DB${item.id}`}`}
                            className="h-4 w-4 cursor-pointer rounded border-gray-300 accent-[#8b654b] disabled:cursor-not-allowed disabled:opacity-30"
                          />
                        </td>

                        {/* MÃ ĐẶT BÀN */}
                        <td className="px-5 py-4">
                          <p className="font-bold text-[#8b6848]">
                            {item.ma_dat_ban || `DB${item.id}`}
                          </p>
                        </td>

                        {/* THÔNG TIN KHÁCH HÀNG */}
                        <td className="px-5 py-4">
                          <p className="font-semibold text-gray-800">
                            {item.ten_khach || "Khách hàng"}
                          </p>

                          <p className="mt-1 flex items-center gap-1 text-xs text-gray-500">
                            <FiPhone size={12} />
                            {item.so_dien_thoai || "--"}
                          </p>
                        </td>

                        {/* THỜI GIAN ĐẶT */}
                        <td className="px-5 py-4">
                          <p className="flex items-center gap-2 text-sm font-medium text-gray-700">
                            <FiCalendar className="text-[#a67c52]" />
                            {formatNgay(item.thoi_gian_dat)}
                          </p>

                          <p className="mt-1 flex items-center gap-2 text-xs text-gray-500">
                            <FiClock />
                            {formatGio(item.thoi_gian_dat)}
                          </p>
                        </td>

                        {/* SỐ LƯỢNG KHÁCH */}
                        <td className="px-5 py-4">
                          <span className="flex items-center gap-2 text-sm text-gray-700">
                            <FiUsers className="text-[#a67c52]" />
                            {item.so_nguoi || 0} người
                          </span>
                        </td>

                        {/* KHU VỰC VÀ BÀN */}
                        <td className="px-5 py-4">
                          <p className="text-sm font-medium text-gray-700">
                            {item.ten_khu_vuc || "Chưa chọn"}
                          </p>

                          <p className="mt-1 text-xs text-gray-500">
                            {item.ma_ban || "Chưa xếp bàn"}
                          </p>
                        </td>

                        {/* TRẠNG THÁI ĐẶT BÀN */}
                        <td className="px-5 py-4">
                          <TrangThaiBadge
                            status={item.trang_thai}
                          />
                        </td>

                        {/* SỐ TIỀN CỌC */}
                        <td className="px-5 py-4">
                          <p className="font-bold text-[#8b6848]">
                            {formatTien(item.tien_coc)}
                          </p>

                          {Number(item.tien_coc || 0) > 0 && (
                            <p className="mt-1 text-xs text-gray-500">
                              {Number(item.phan_tram_coc || 0)}% giá trị món
                            </p>
                          )}
                        </td>

                        {/* TRẠNG THÁI THANH TOÁN CỌC */}
                        <td className="px-5 py-4">
                          <TrangThaiCocBadge
                            status={item.trang_thai_coc}
                            tienCoc={item.tien_coc}
                          />

                          {item.trang_thai_coc === "da_thanh_toan" &&
                            item.thoi_gian_thanh_toan_coc && (
                              <p className="mt-1 text-xs text-gray-500">
                                {formatNgay(
                                  item.thoi_gian_thanh_toan_coc
                                )}{" "}
                                {formatGio(
                                  item.thoi_gian_thanh_toan_coc
                                )}
                              </p>
                            )}
                        </td>

                        {/* CÁC THAO TÁC VỚI ĐƠN ĐẶT BÀN */}
                        <td className="px-5 py-4">
                          <div className="flex items-center justify-center gap-2">
                            {/* Xem chi tiết */}
                            <button
                              type="button"
                              title="Xem chi tiết"
                              onClick={() => xemChiTiet(item)}
                              className="rounded-lg bg-[#f5eee5] p-2 text-[#8b6848] transition hover:bg-[#eadac8]"
                            >
                              <FiEye size={17} />
                            </button>

                            {/* Chỉ hiển thị xác nhận và hủy khi đang chờ xác nhận */}
                            {item.trang_thai === "cho_xac_nhan" && (
                              <>
                                <button
                                  type="button"
                                  title="Xác nhận"
                                  disabled={dangXuLy === item.id}
                                  onClick={() =>
                                    xuLyTrangThai(
                                      item,
                                      "da_xac_nhan"
                                    )
                                  }
                                  className="rounded-lg bg-emerald-50 p-2 text-emerald-600 transition hover:bg-emerald-100 disabled:opacity-50"
                                >
                                  <FiCheckCircle size={17} />
                                </button>

                                <button
                                  type="button"
                                  title="Hủy đặt bàn"
                                  disabled={dangXuLy === item.id}
                                  onClick={() =>
                                    xuLyTrangThai(
                                      item,
                                      "da_huy"
                                    )
                                  }
                                  className="rounded-lg bg-red-50 p-2 text-red-600 transition hover:bg-red-100 disabled:opacity-50"
                                >
                                  <FiXCircle size={17} />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* 18.3.5. GHI CHÚ ĐIỀU KIỆN CHỌN VÀ XÓA */}
          <div className="border-t border-[#eee4d8] bg-[#fffdfa] px-5 py-3">
            <p className="text-xs text-gray-500">
              <span className="font-semibold text-[#8b654b]">
                Lưu ý:
              </span>{" "}
              Checkbox chỉ khả dụng với đơn đặt bàn có trạng thái{" "}
              <span className="font-semibold text-[#8b654b]">
                Đã hủy
              </span>{" "}
              hoặc{" "}
              <span className="font-semibold text-[#8b654b]">
                Hoàn thành
              </span>
              , đồng thời phải có ID hợp lệ.
            </p>
          </div>

          {/* 18.3.6. ĐIỀU KHIỂN PHÂN TRANG */}
          {!dangTai && danhSachLoc.length > 0 && (
            <div className="flex flex-col gap-4 border-t border-[#eee4d8] px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
              {/* Thông tin số lượng bản ghi */}
              <div className="flex flex-wrap items-center gap-3 text-sm text-gray-500">
                <span>
                  Hiển thị{" "}
                  <strong className="text-[#5c4033]">
                    {viTriBatDau}–{viTriKetThuc}
                  </strong>{" "}
                  trong tổng số{" "}
                  <strong className="text-[#5c4033]">
                    {danhSachLoc.length}
                  </strong>{" "}
                  đơn
                </span>

                {/* Chọn số lượng bản ghi mỗi trang */}
                <div className="flex items-center gap-2">
                  <span>Hiển thị:</span>

                  <select
                    value={soLuongMoiTrang}
                    onChange={(e) => {
                      setSoLuongMoiTrang(Number(e.target.value));
                      setTrangHienTai(1);
                    }}
                    className="rounded-lg border border-[#e7ded3] bg-white px-3 py-2 text-sm font-medium text-[#5c4033] outline-none focus:border-[#a67c52]"
                  >
                    <option value={10}>10</option>
                    <option value={20}>20</option>
                    <option value={50}>50</option>
                  </select>

                  <span>đơn / trang</span>
                </div>
              </div>

              {/* Các nút chuyển trang */}
              {tongSoTrang > 1 && (
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {/* Trang đầu */}
                  <button
                    type="button"
                    onClick={() => setTrangHienTai(1)}
                    disabled={trangHienTai === 1}
                    title="Trang đầu"
                    className="rounded-lg border border-[#e7ded3] bg-white px-3 py-2 text-sm font-medium text-[#76563b] transition hover:bg-[#fffaf3] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    «
                  </button>

                  {/* Trang trước */}
                  <button
                    type="button"
                    onClick={() =>
                      setTrangHienTai((prev) =>
                        Math.max(1, prev - 1)
                      )
                    }
                    disabled={trangHienTai === 1}
                    className="rounded-lg border border-[#e7ded3] bg-white px-3 py-2 text-sm font-medium text-[#76563b] transition hover:bg-[#fffaf3] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Trước
                  </button>

                  {/* Danh sách số trang */}
                  {Array.from(
                    { length: tongSoTrang },
                    (_, index) => index + 1
                  )
                    .filter(
                      (page) =>
                        page === 1 ||
                        page === tongSoTrang ||
                        Math.abs(page - trangHienTai) <= 1
                    )
                    .reduce((result, page, index, array) => {
                      if (
                        index > 0 &&
                        page - array[index - 1] > 1
                      ) {
                        result.push("...");
                      }

                      result.push(page);
                      return result;
                    }, [])
                    .map((page, index) =>
                      page === "..." ? (
                        <span
                          key={`dots-${index}`}
                          className="px-1 text-gray-400"
                        >
                          ...
                        </span>
                      ) : (
                        <button
                          type="button"
                          key={page}
                          onClick={() => setTrangHienTai(page)}
                          className={`min-w-10 rounded-lg border px-3 py-2 text-sm font-semibold transition ${
                            trangHienTai === page
                              ? "border-[#5c4033] bg-[#5c4033] text-white shadow-sm"
                              : "border-[#e7ded3] bg-white text-[#76563b] hover:bg-[#fffaf3]"
                          }`}
                        >
                          {page}
                        </button>
                      )
                    )}

                  {/* Trang sau */}
                  <button
                    type="button"
                    onClick={() =>
                      setTrangHienTai((prev) =>
                        Math.min(tongSoTrang, prev + 1)
                      )
                    }
                    disabled={trangHienTai === tongSoTrang}
                    className="rounded-lg border border-[#e7ded3] bg-white px-3 py-2 text-sm font-medium text-[#76563b] transition hover:bg-[#fffaf3] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Sau
                  </button>

                  {/* Trang cuối */}
                  <button
                    type="button"
                    onClick={() => setTrangHienTai(tongSoTrang)}
                    disabled={trangHienTai === tongSoTrang}
                    title="Trang cuối"
                    className="rounded-lg border border-[#e7ded3] bg-white px-3 py-2 text-sm font-medium text-[#76563b] transition hover:bg-[#fffaf3] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    »
                  </button>
                </div>
              )}

              {/* Thông tin hệ thống */}
              <span className="text-center text-xs text-gray-400">
                Cơm Việt · Hệ thống quản lý nhà hàng
              </span>
            </div>
          )}
        </div>
      </div>

      {/* 18.4. MODAL HIỂN THỊ CHI TIẾT ĐẶT BÀN */}
      {chiTiet && (
        <ModalChiTiet
          data={chiTiet}
          onClose={() => setChiTiet(null)}
        />
      )}
    </div>
  );
}