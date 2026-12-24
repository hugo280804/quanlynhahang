import { useCallback, useEffect, useMemo, useState } from "react";
import KetQuaDatBan from "./KetQuaDatBan";
import {
  FiArrowLeft,
  FiArrowRight,
  FiCheckCircle,
  FiCoffee,
  FiMinus,
  FiPlus,
  FiRefreshCw,
  FiSearch,
  FiShoppingBag,
  FiX,
} from "react-icons/fi";
import { docGioMon, luuGioMon } from "../../utils/gioMon";

// ======================================================
// CẤU HÌNH ĐỊA CHỈ API
// ======================================================

// Lấy URL máy chủ từ biến môi trường; nếu chưa cấu hình thì dùng máy chủ local.
// Xóa dấu "/" ở cuối để tránh tạo URL có hai dấu gạch chéo liên tiếp.
const SERVER_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

// Đảm bảo đường dẫn API luôn kết thúc bằng "/api".
const API_URL = SERVER_URL.endsWith("/api")
  ? SERVER_URL
  : `${SERVER_URL}/api`;

// ======================================================
// HÀM HỖ TRỢ NGÀY, GIỜ VÀ ĐỊNH DẠNG TIỀN
// ======================================================

// Chuyển số tiền sang định dạng Việt Nam, có dấu phân cách hàng nghìn.
const formatTien = (gia) =>
  Number(gia || 0).toLocaleString("vi-VN") + " ₫";

// Lấy ngày hiện tại theo định dạng YYYY-MM-DD để dùng cho input date.
const layNgayHomNay = () => {
  const ngay = new Date();
  const nam = ngay.getFullYear();
  const thang = String(ngay.getMonth() + 1).padStart(2, "0");
  const ngayTrongThang = String(ngay.getDate()).padStart(2, "0");

  return `${nam}-${thang}-${ngayTrongThang}`;
};

// Tính ngày tối đa mà khách được phép đặt dựa trên số ngày Admin cấu hình.
const layNgayToiDa = (soNgay) => {
  // Không tính ngày tối đa nếu cấu hình không tồn tại hoặc không hợp lệ.
  if (
    soNgay === null ||
    soNgay === undefined ||
    !Number.isInteger(Number(soNgay)) ||
    Number(soNgay) < 0
  ) {
    return "";
  }

  const ngay = new Date();
  ngay.setHours(0, 0, 0, 0);
  ngay.setDate(ngay.getDate() + Number(soNgay));

  const nam = ngay.getFullYear();
  const thang = String(ngay.getMonth() + 1).padStart(2, "0");
  const ngayTrongThang = String(ngay.getDate()).padStart(2, "0");

  return `${nam}-${thang}-${ngayTrongThang}`;
};

// Chuyển chuỗi giờ HH:mm thành tổng số phút tính từ 00:00.
// Trả về null nếu định dạng giờ hoặc phút không hợp lệ.
const doiGioThanhPhut = (gio) => {
  if (!/^\d{2}:\d{2}$/.test(String(gio || ""))) return null;

  const [h, m] = gio.split(":").map(Number);

  if (h > 23 || m > 59) return null;

  return h * 60 + m;
};

// Tạo các khung giờ đặt bàn, mỗi khung cách nhau 30 phút,
// dựa trên giờ mở cửa và giờ đóng cửa do Admin cấu hình.
const taoKhungGio = (gioMoCua, gioDongCua) => {
  const batDau = doiGioThanhPhut(gioMoCua);
  const ketThuc = doiGioThanhPhut(gioDongCua);

  // Không tạo khung giờ nếu cấu hình giờ không hợp lệ.
  if (
    batDau === null ||
    ketThuc === null ||
    ketThuc <= batDau
  ) {
    return [];
  }

  const danhSach = [];

  // Chỉ thêm khung giờ nếu còn đủ 30 phút trước giờ đóng cửa.
  for (let phut = batDau; phut + 30 <= ketThuc; phut += 30) {
    const h = String(Math.floor(phut / 60)).padStart(2, "0");
    const m = String(phut % 60).padStart(2, "0");

    danhSach.push(`${h}:${m}`);
  }

  return danhSach;
};

// ======================================================
// NHẬN DIỆN THÔNG TIN TÀI KHOẢN KHÁCH HÀNG
// ======================================================

// Các khóa có thể chứa thông tin tài khoản trong sessionStorage/localStorage.
const KHOA_TAI_KHOAN = [
  "khach_hang",
  "khachHang",
  "token_khach_hang",
  "user",
  "nguoi_dung",
  "nguoiDung",
  "customer",
  "userInfo",
  "currentUser",
  "profile",
  "auth",
];

// Danh sách tên trường có thể đại diện cho họ tên khách hàng.
const TEN_KEYS = [
  "ho_ten",
  "hoTen",
  "ten_khach_hang",
  "tenKhachHang",
  "fullName",
  "full_name",
  "ten",
  "name",
  "username",
];

// Danh sách tên trường có thể đại diện cho số điện thoại.
const SDT_KEYS = [
  "so_dien_thoai",
  "soDienThoai",
  "sdt",
  "dien_thoai",
  "dienThoai",
  "phone",
  "phoneNumber",
];

// Danh sách tên trường email được hỗ trợ.
const EMAIL_KEYS = ["email"];

// Đọc giá trị đầu tiên hợp lệ trong object theo danh sách khóa được cung cấp.
const layTruong = (obj, keys) => {
  if (!obj || typeof obj !== "object") return "";

  for (const key of keys) {
    const value = obj[key];

    if (
      value !== undefined &&
      value !== null &&
      String(value).trim() !== "" &&
      value !== "null" &&
      value !== "undefined"
    ) {
      return String(value).trim();
    }
  }

  return "";
};

// Chuyển chuỗi JSON thành object; trả về null nếu dữ liệu không phải JSON hợp lệ.
const docDuLieu = (value) => {
  if (!value) return null;

  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
};

// Tìm object chứa thông tin khách hàng trong dữ liệu có thể lồng nhiều cấp.
// Giới hạn độ sâu tìm kiếm để tránh duyệt cấu trúc dữ liệu quá sâu.
const timDoiTuongKhach = (data, depth = 0) => {
  if (!data || typeof data !== "object" || depth > 6) {
    return null;
  }

  // Nếu tìm thấy ít nhất một trường nhận diện thì xem đây là dữ liệu khách hàng.
  if (
    layTruong(data, TEN_KEYS) ||
    layTruong(data, SDT_KEYS) ||
    layTruong(data, EMAIL_KEYS)
  ) {
    return data;
  }

  // Một số ứng dụng lưu hồ sơ trong các thuộc tính con có tên khác nhau.
  const cacKhoaCon = [
    "data",
    "user",
    "khach_hang",
    "khachHang",
    "customer",
    "profile",
    "nguoi_dung",
    "nguoiDung",
    "userInfo",
    "currentUser",
    "result",
    "account",
  ];

  for (const key of cacKhoaCon) {
    const ketQua = timDoiTuongKhach(data[key], depth + 1);
    if (ketQua) return ketQua;
  }

  return null;
};

// Tìm thông tin khách hàng trong sessionStorage trước, sau đó localStorage.
// Nếu không tìm thấy theo các khóa phổ biến thì duyệt các mục lưu trữ còn lại.
const layThongTinKhach = () => {
  if (typeof window === "undefined") return null;

  let cacKho = [];

  try {
    cacKho = [window.sessionStorage, window.localStorage];
  } catch {
    return null;
  }

  // Ưu tiên các khóa tài khoản đã biết.
  for (const kho of cacKho) {
    for (const khoa of KHOA_TAI_KHOAN) {
      try {
        const data = docDuLieu(kho.getItem(khoa));
        const khach = timDoiTuongKhach(data);

        if (khach) return khach;
      } catch {
        // Bỏ qua dữ liệu không đọc được.
      }
    }
  }

  // Dự phòng: kiểm tra các khóa khác nếu ứng dụng dùng tên khóa riêng.
  for (const kho of cacKho) {
    try {
      for (let i = 0; i < kho.length; i += 1) {
        const khoa = kho.key(i);
        if (!khoa) continue;

        const data = docDuLieu(kho.getItem(khoa));
        const khach = timDoiTuongKhach(data);

        if (khach) return khach;
      }
    } catch {
      // Bỏ qua nếu storage không khả dụng.
    }
  }

  return null;
};

// Chuẩn hóa dữ liệu tài khoản về cùng một cấu trúc để điền vào biểu mẫu.
const chuanHoaKhach = (khach) => {
  if (!khach) return null;

  const hoTen = layTruong(khach, TEN_KEYS);
  const soDienThoai = layTruong(khach, SDT_KEYS);
  const email = layTruong(khach, EMAIL_KEYS);

  // Không tạo hồ sơ nếu không có bất kỳ thông tin nhận diện nào.
  if (!hoTen && !soDienThoai && !email) return null;

  return {
    id:
      khach.id ??
      khach.khach_hang_id ??
      khach.khachHangId ??
      khach.customer_id ??
      null,
    hoTen,
    soDienThoai,
    email,
  };
};

// ======================================================
// HẰNG SỐ VÀ GIAO DIỆN DÙNG CHUNG
// ======================================================

// Tên các bước trong quy trình đặt bàn gồm 5 giai đoạn.
const CAC_BUOC = [
  "Dịch vụ",
  "Thời gian",
  "Chọn bàn",
  "Thông tin",
  "Hoàn tất",
];

// Class Tailwind dùng chung cho các trường nhập liệu.
const inputClass =
  "w-full rounded-lg border border-[#d9cdbd] bg-white px-4 py-3 text-base outline-none transition focus:border-[#8b2635] focus:ring-2 focus:ring-[#8b2635]/15";

// ======================================================
// COMPONENT CHÍNH: QUY TRÌNH ĐẶT BÀN
// ======================================================

export default function DatBan() {
  // Xác định bước hiện tại của quy trình đặt bàn, bắt đầu từ bước 1.
  const [buoc, setBuoc] = useState(1);

  // Đọc thông tin khách hàng đã đăng nhập từ bộ nhớ trình duyệt khi khởi tạo.
  const [khachDangNhap, setKhachDangNhap] = useState(() =>
    chuanHoaKhach(layThongTinKhach())
  );

  // Dữ liệu biểu mẫu đặt bàn: thông tin liên hệ, lịch đến và yêu cầu của khách.
  const [form, setForm] = useState({
    hoTen: "",
    soDienThoai: "",
    email: "",
    ngay: layNgayHomNay(),
    gio: "",
    soKhach: "2",
    khuVuc: "Không yêu cầu",
    ghiChu: "",
  });

  // ------------------------------------------------------
  // TRẠNG THÁI CẤU HÌNH NHÀ HÀNG
  // ------------------------------------------------------

  // Giờ hoạt động lấy từ cài đặt Admin; giá trị ban đầu dùng trong lúc tải dữ liệu.
  const [gioMoCua, setGioMoCua] = useState("09:00");
  const [gioDongCua, setGioDongCua] = useState("22:00");
  const [dangTaiGio, setDangTaiGio] = useState(true);

  // Thời gian đặt trước tối đa do Admin quy định.
  const [soNgayDatTruocToiDa, setSoNgayDatTruocToiDa] =
    useState(null);
  const [dangTaiQuyDinh, setDangTaiQuyDinh] = useState(true);
  const [loiQuyDinh, setLoiQuyDinh] = useState("");

  // Tỷ lệ đặt cọc do Admin cấu hình; giá trị 0 nghĩa là không yêu cầu đặt cọc.
  const [phanTramCoc, setPhanTramCoc] = useState(0);

  // Số lượng khách tối đa trong một lượt đặt bàn.
  const [soKhachToiDa, setSoKhachToiDa] = useState(20);

  // Tính ngày cuối cùng khách có thể chọn dựa trên số ngày đặt trước tối đa.
  const ngayToiDa = useMemo(
    () => layNgayToiDa(soNgayDatTruocToiDa),
    [soNgayDatTruocToiDa]
  );

  // Lưu thời điểm hiện tại để cập nhật trạng thái khóa các khung giờ đã qua.
  const [thoiGianHienTai, setThoiGianHienTai] = useState(Date.now());

  // Tạo danh sách khung giờ dựa trên giờ mở cửa và đóng cửa hiện tại.
  const khungGio = useMemo(
    () => taoKhungGio(gioMoCua, gioDongCua),
    [gioMoCua, gioDongCua]
  );

  // Cập nhật đồng hồ mỗi 30 giây để các giờ đã qua được tự động khóa.
  useEffect(() => {
    const interval = setInterval(() => {
      setThoiGianHienTai(Date.now());
    }, 30000);

    // Dọn dẹp interval khi component bị tháo khỏi giao diện.
    return () => clearInterval(interval);
  }, []);

  // Tải cấu hình công khai của nhà hàng: giờ hoạt động, đặt trước,
  // tỷ lệ đặt cọc và số khách tối đa.
  useEffect(() => {
    let isMounted = true;

    const taiCaiDat = async () => {
      try {
        const response = await fetch(
          `${API_URL}/cai-dat/cong-khai`
        );

        const result = await response.json();

        // Báo lỗi nếu máy chủ trả về HTTP không thành công hoặc dữ liệu thất bại.
        if (!response.ok || result.success === false) {
          throw new Error(
            result.message || "Không thể tải cài đặt nhà hàng."
          );
        }

        const data = result.data || {};

        const nhaHang = data.nha_hang || {};
        const quyDinhDatBan = data.dat_ban || {};

        const giaTriSoNgay =
          quyDinhDatBan.thoi_gian_dat_truoc;

        const soNgay = Number(giaTriSoNgay);

        // Bắt buộc cấu hình thời gian đặt trước phải là số nguyên không âm.
        if (
          giaTriSoNgay === null ||
          giaTriSoNgay === undefined ||
          String(giaTriSoNgay).trim() === "" ||
          !Number.isInteger(soNgay) ||
          soNgay < 0
        ) {
          throw new Error(
            "Nhà hàng chưa cấu hình thời gian đặt trước hợp lệ."
          );
        }

        if (isMounted) {
          setSoNgayDatTruocToiDa(soNgay);
          setLoiQuyDinh("");

          // Tỷ lệ đặt cọc chỉ dùng để hiển thị dự kiến;
          // số tiền chính thức vẫn do backend tính toán.
          const pt = Number(quyDinhDatBan.phan_tram_dat_coc);
          setPhanTramCoc(
            Number.isFinite(pt) && pt > 0 && pt <= 100 ? pt : 0
          );

          // Cập nhật giới hạn khách và điều chỉnh lựa chọn hiện tại nếu vượt giới hạn.
          const sk = Number(quyDinhDatBan.so_khach_toi_da);

          if (Number.isInteger(sk) && sk >= 1) {
            setSoKhachToiDa(sk);

            setForm((prev) =>
              Number(prev.soKhach) > sk
                ? { ...prev, soKhach: String(sk) }
                : prev
            );
          }

          // Chỉ ghi đè giờ mặc định nếu giờ lấy từ máy chủ hợp lệ.
          const gioMo = nhaHang.gio_mo_cua;
          const gioDong = nhaHang.gio_dong_cua;

          if (doiGioThanhPhut(gioMo) !== null) {
            setGioMoCua(gioMo);
          }

          if (doiGioThanhPhut(gioDong) !== null) {
            setGioDongCua(gioDong);
          }
        }
      } catch (error) {
        console.error("Lỗi tải cài đặt nhà hàng:", error);

        if (isMounted) {
          setSoNgayDatTruocToiDa(null);
          setLoiQuyDinh(error.message);
        }
      } finally {
        // Kết thúc trạng thái tải để giao diện hiển thị dữ liệu hoặc thông báo lỗi.
        if (isMounted) {
          setDangTaiGio(false);
          setDangTaiQuyDinh(false);
        }
      }
    };

    taiCaiDat();

    // Ngăn cập nhật state nếu component đã bị tháo trong lúc gọi API.
    return () => {
      isMounted = false;
    };
  }, []);

  // Nếu cấu hình giờ hoạt động thay đổi khiến giờ đã chọn không còn hợp lệ,
  // tự động xóa lựa chọn cũ để khách phải chọn lại.
  useEffect(() => {
    if (form.gio && !khungGio.includes(form.gio)) {
      setForm((prev) => ({ ...prev, gio: "" }));
    }
  }, [khungGio, form.gio]);

  // ------------------------------------------------------
  // ĐỒNG BỘ THÔNG TIN TÀI KHOẢN KHÁCH HÀNG
  // ------------------------------------------------------

  // Đọc lại hồ sơ tài khoản và điền các trường còn trống/thông tin tương ứng.
  const capNhatTaiKhoan = useCallback(() => {
    const khach = chuanHoaKhach(layThongTinKhach());

    setKhachDangNhap(khach);

    if (khach) {
      setForm((prev) => ({
        ...prev,
        hoTen: khach.hoTen || prev.hoTen,
        soDienThoai: khach.soDienThoai || prev.soDienThoai,
        email: khach.email || prev.email,
      }));
    }
  }, []);

  // Đồng bộ hồ sơ khi component mở, khi storage thay đổi hoặc khi cửa sổ được focus.
  useEffect(() => {
    capNhatTaiKhoan();

    const xuLyCapNhat = () => capNhatTaiKhoan();

    window.addEventListener("khach-hang-cap-nhat", xuLyCapNhat);
    window.addEventListener("storage", xuLyCapNhat);
    window.addEventListener("focus", xuLyCapNhat);

    // Gỡ các event listener khi component không còn hoạt động.
    return () => {
      window.removeEventListener("khach-hang-cap-nhat", xuLyCapNhat);
      window.removeEventListener("storage", xuLyCapNhat);
      window.removeEventListener("focus", xuLyCapNhat);
    };
  }, [capNhatTaiKhoan]);

  // ------------------------------------------------------
  // DỮ LIỆU KHU VỰC, THỰC ĐƠN VÀ GIỎ MÓN
  // ------------------------------------------------------

  // Danh sách khu vực, món ăn và combo được lấy từ máy chủ.
  const [khuVucList, setKhuVucList] = useState([]);
  const [monAnList, setMonAnList] = useState([]);
  const [comboList, setComboList] = useState([]);

  // Khởi tạo giỏ món từ trang Thực đơn để giữ lại các món khách đã chọn trước đó.
  const [danhSachDaChon, setDanhSachDaChon] = useState(() =>
    docGioMon()
  );
  const [tuKhoa, setTuKhoa] = useState("");
  const [loaiHienThi, setLoaiHienThi] = useState("mon_an");

  // Mỗi khi giỏ món thay đổi, lưu lại để đồng bộ với trang Thực đơn.
  useEffect(() => {
    luuGioMon(danhSachDaChon);
  }, [danhSachDaChon]);

  // Trạng thái tải dữ liệu, gửi yêu cầu, thông báo lỗi và kết quả đặt bàn.
  const [dangTai, setDangTai] = useState(true);
  const [dangGui, setDangGui] = useState(false);
  const [loi, setLoi] = useState("");
  const [ketQuaDatBan, setKetQuaDatBan] = useState(null);

  // Trạng thái thanh toán tiền cọc; được cập nhật khi máy chủ ghi nhận giao dịch.
  const [trangThaiCoc, setTrangThaiCoc] = useState(null);

  // Danh sách bàn phù hợp và bàn khách đang chọn.
  const [danhSachBan, setDanhSachBan] = useState([]);
  const [banDuocChon, setBanDuocChon] = useState(null);
  const [dangTaiBan, setDangTaiBan] = useState(false);

  // Khi thay đổi số khách, khu vực, ngày hoặc giờ, bàn đã chọn không còn được bảo đảm
  // phù hợp nên xóa lựa chọn và danh sách bàn cũ.
  useEffect(() => {
    setBanDuocChon(null);
    setDanhSachBan([]);
  }, [form.soKhach, form.khuVuc, form.ngay, form.gio]);

  // ------------------------------------------------------
  // THEO DÕI TRẠNG THÁI ĐẶT CỌC
  // ------------------------------------------------------

  // Ở bước 5, nếu đơn có tiền cọc thì định kỳ hỏi máy chủ mỗi 5 giây
  // để nhận trạng thái thanh toán mới nhất.
  useEffect(() => {
    if (
      buoc !== 5 ||
      !(Number(ketQuaDatBan?.tien_coc) > 0) ||
      !ketQuaDatBan?.ma_dat_ban
    ) {
      return undefined;
    }

    setTrangThaiCoc("cho_thanh_toan");

    let daDung = false;

    const kiemTra = async () => {
      try {
        const response = await fetch(
          `${API_URL}/dat-ban/trang-thai-coc/${encodeURIComponent(
            ketQuaDatBan.ma_dat_ban
          )}`
        );

        const result = await response.json().catch(() => ({}));

        // Bỏ qua phản hồi nếu effect đã dừng hoặc API trả về dữ liệu không hợp lệ.
        if (daDung || !response.ok || result.success !== true) return;

        const tt = result.data?.trang_thai_coc;

        if (tt) setTrangThaiCoc(tt);

        // Dừng polling khi trạng thái không còn là chờ thanh toán.
        if (tt && tt !== "cho_thanh_toan") {
          clearInterval(timer);
        }
      } catch {
        // Lỗi mạng tạm thời: thử lại ở lần kiểm tra tiếp theo.
      }
    };

    const timer = setInterval(kiemTra, 5000);
    // Kiểm tra ngay một lần, không cần đợi đủ 5 giây đầu tiên.
    kiemTra();

    return () => {
      daDung = true;
      clearInterval(timer);
    };
  }, [buoc, ketQuaDatBan]);

  // ------------------------------------------------------
  // TẢI DỮ LIỆU BAN ĐẦU CHO TRANG ĐẶT BÀN
  // ------------------------------------------------------

  // Lấy khu vực, món ăn và combo từ API để hiển thị trong bước chọn dịch vụ.
  const taiDuLieu = useCallback(async () => {
    setDangTai(true);

    try {
      const response = await fetch(`${API_URL}/dat-ban/du-lieu`);
      const result = await response.json();

      if (!response.ok || result.success !== true) {
        throw new Error(
          result.message || "Không thể tải dữ liệu đặt bàn."
        );
      }

      const data = result.data || {};

      // Kiểm tra kiểu dữ liệu trước khi đưa vào state.
      setKhuVucList(Array.isArray(data.khuVuc) ? data.khuVuc : []);
      setMonAnList(Array.isArray(data.monAn) ? data.monAn : []);
      setComboList(Array.isArray(data.combo) ? data.combo : []);
    } catch (error) {
      console.error("Lỗi tải dữ liệu đặt bàn:", error);
      setLoi(
        "Không tải được dữ liệu nhà hàng. Vui lòng kiểm tra kết nối máy chủ."
      );
    } finally {
      setDangTai(false);
    }
  }, []);

  // Gọi API tải dữ liệu khi component được khởi tạo.
  useEffect(() => {
    taiDuLieu();
  }, [taiDuLieu]);

  // Cập nhật một trường trong form dựa trên name/value của input.
  const capNhatForm = (event) => {
    const { name, value } = event.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));

    // Xóa thông báo lỗi cũ sau khi khách thay đổi dữ liệu.
    setLoi("");
  };

  // Ghi nhận khung giờ khách vừa chọn.
  const chonGio = (gio) => {
    setForm((prev) => ({ ...prev, gio }));
    setLoi("");
  };

  // Kiểm tra một khung giờ có nằm trước thời điểm hiện tại hay không.
  const gioDaQua = (gio) => {
    if (!form.ngay || !gio) return false;

    const thoiGianDat = new Date(
      `${form.ngay}T${gio}:00`
    ).getTime();

    return thoiGianDat <= thoiGianHienTai;
  };

  // Lọc danh sách món ăn hoặc combo theo từ khóa tìm kiếm.
  const danhSachMon = useMemo(() => {
    const nguon =
      loaiHienThi === "mon_an" ? monAnList : comboList;
    const k = tuKhoa.trim().toLowerCase();

    return nguon.filter((item) =>
      String(item.ten || item.ten_combo || "")
        .toLowerCase()
        .includes(k)
    );
  }, [loaiHienThi, monAnList, comboList, tuKhoa]);

  // Chỉ lấy các món/combo có số lượng lớn hơn 0 trong giỏ.
  const cacMonDaChon = useMemo(
    () =>
      Object.values(danhSachDaChon).filter(
        (item) => item.so_luong > 0
      ),
    [danhSachDaChon]
  );

  // Tính tổng số lượng món và combo khách đã chọn.
  const tongSoLuong = useMemo(
    () =>
      cacMonDaChon.reduce(
        (tong, item) => tong + item.so_luong,
        0
      ),
    [cacMonDaChon]
  );

  // Tính tổng tiền tạm tính của các món/combo trong giỏ.
  const tongTien = useMemo(
    () =>
      cacMonDaChon.reduce(
        (tong, item) =>
          tong + Number(item.gia || 0) * item.so_luong,
        0
      ),
    [cacMonDaChon]
  );

  // Tính tiền cọc dự kiến để hiển thị cho khách.
  // Đây không phải số tiền chính thức; backend sẽ tự tính khi tạo đặt bàn.
  const tienCoc = useMemo(
    () => Math.round((tongTien * phanTramCoc) / 100),
    [tongTien, phanTramCoc]
  );

  // Tăng/giảm số lượng món hoặc combo trong giỏ.
  const capNhatSoLuong = (item, loai, thayDoi) => {
    const id = Number(item.id);
    const key = `${loai}-${id}`;

    setDanhSachDaChon((prev) => {
      // Không cho số lượng giảm xuống dưới 0.
      const soLuongMoi = Math.max(
        0,
        (prev[key]?.so_luong || 0) + thayDoi
      );

      const next = { ...prev };

      // Xóa khỏi giỏ nếu số lượng bằng 0.
      if (soLuongMoi === 0) {
        delete next[key];
      } else {
        // Lưu thông tin cần thiết để hiển thị và gửi lên API.
        next[key] = {
          id,
          loai,
          ten: item.ten || item.ten_combo || "Món ăn",
          gia: Number(item.gia ?? item.gia_combo ?? prev[key]?.gia ?? 0),
          hinh_anh: item.hinh_anh || prev[key]?.hinh_anh || "",
          so_luong: soLuongMoi,
        };
      }

      return next;
    });
  };

  // Xác định khu vực khách chọn; nếu chọn "Không yêu cầu" thì kết quả là undefined.
  const khuVucDuocChon = khuVucList.find(
    (item) => String(item.id) === String(form.khuVuc)
  );

  // Tên khu vực dùng để hiển thị và gửi kèm thông tin đặt bàn.
  const tenKhuVuc = khuVucDuocChon
    ? khuVucDuocChon.ten
    : "Không yêu cầu";

  // ------------------------------------------------------
  // TẢI DANH SÁCH BÀN CÒN PHÙ HỢP
  // ------------------------------------------------------

  // Gọi API tìm bàn theo số khách, ngày, giờ và khu vực khách đã chọn.
  const taiDanhSachBan = async () => {
    setDangTaiBan(true);
    setLoi("");

    try {
      const params = new URLSearchParams({
        so_khach: form.soKhach,
        ngay: form.ngay,
        gio: form.gio,
      });

      // Chỉ gửi khu_vuc_id nếu khách đã chọn một khu vực cụ thể.
      if (khuVucDuocChon) {
        params.set("khu_vuc_id", khuVucDuocChon.id);
      }

      const response = await fetch(
        `${API_URL}/dat-ban/ban-trong?${params.toString()}`
      );

      const result = await response.json().catch(() => ({}));

      if (!response.ok || result.success !== true) {
        throw new Error(result.message || "Không thể tải danh sách bàn.");
      }

      setDanhSachBan(Array.isArray(result.data) ? result.data : []);
      return true;
    } catch (error) {
      console.error("Lỗi tải danh sách bàn:", error);
      setLoi(error.message || "Không thể tải danh sách bàn.");
      return false;
    } finally {
      setDangTaiBan(false);
    }
  };

  // Nhóm danh sách bàn theo tên khu vực để giao diện hiển thị rõ ràng.
  const banTheoKhuVuc = useMemo(() => {
    const nhom = {};

    danhSachBan.forEach((ban) => {
      (nhom[ban.ten_khu_vuc] ||= []).push(ban);
    });

    return nhom;
  }, [danhSachBan]);

  // ------------------------------------------------------
  // KIỂM TRA DỮ LIỆU THEO TỪNG BƯỚC
  // ------------------------------------------------------

  // Bước 1: kiểm tra số lượng khách có nằm trong giới hạn Admin cấu hình.
  const kiemTraBuoc1 = () => {
    const n = Number(form.soKhach);

    if (!Number.isInteger(n) || n < 1 || n > soKhachToiDa) {
      return `Số lượng khách phải từ 1 đến ${soKhachToiDa} người.`;
    }

    return "";
  };

  // Bước 2: kiểm tra ngày, giờ theo cấu hình đặt trước và giờ hoạt động.
  const kiemTraBuoc2 = () => {
    if (dangTaiQuyDinh || dangTaiGio) {
      return "Đang tải cấu hình nhà hàng. Vui lòng thử lại.";
    }

    // Không cho tiếp tục nếu chưa có cấu hình đặt trước hợp lệ.
    if (
      soNgayDatTruocToiDa === null ||
      !Number.isInteger(Number(soNgayDatTruocToiDa)) ||
      Number(soNgayDatTruocToiDa) < 0
    ) {
      return (
        loiQuyDinh ||
        "Chưa có cấu hình thời gian đặt trước. Vui lòng liên hệ nhà hàng."
      );
    }

    if (!form.ngay) {
      return "Vui lòng chọn ngày đến.";
    }

    const ngayHomNay = layNgayHomNay();

    if (form.ngay < ngayHomNay) {
      return "Ngày đặt bàn không được nằm trong quá khứ.";
    }

    if (form.ngay > ngayToiDa) {
      return `Nhà hàng chỉ nhận đặt bàn tối đa ${soNgayDatTruocToiDa} ngày tính từ hôm nay.`;
    }

    if (!khungGio.length) {
      return "Giờ hoạt động của nhà hàng chưa được cấu hình hợp lệ.";
    }

    if (!form.gio) {
      return "Vui lòng chọn giờ đến.";
    }

    if (!khungGio.includes(form.gio)) {
      return "Giờ bạn chọn nằm ngoài thời gian phục vụ của nhà hàng.";
    }

    const thoiGianDat = new Date(
      `${form.ngay}T${form.gio}:00`
    );

    if (Number.isNaN(thoiGianDat.getTime())) {
      return "Ngày hoặc giờ không hợp lệ.";
    }

    // Không chấp nhận thời điểm đặt bàn đã qua hoặc đúng bằng thời điểm hiện tại.
    if (thoiGianDat.getTime() <= Date.now()) {
      return "Thời gian đặt bàn phải từ hiện tại trở đi.";
    }

    return "";
  };

  // Bước 3: khách bắt buộc phải chọn một bàn còn phù hợp.
  const kiemTraBuoc3 = () => {
    if (!banDuocChon) return "Vui lòng chọn một bàn.";

    return "";
  };

  // Bước 4: kiểm tra họ tên, số điện thoại và email trước khi gửi yêu cầu.
  const kiemTraBuoc4 = () => {
    if (!form.hoTen.trim()) {
      return "Vui lòng nhập họ và tên.";
    }

    if (!/^[0-9+ ()-]{9,15}$/.test(form.soDienThoai.trim())) {
      return "Số điện thoại không hợp lệ. Vui lòng kiểm tra lại.";
    }

    if (
      form.email.trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())
    ) {
      return "Địa chỉ email không hợp lệ.";
    }

    return "";
  };

  // ------------------------------------------------------
  // ĐIỀU HƯỚNG GIỮA CÁC BƯỚC
  // ------------------------------------------------------

  // Xử lý nút Tiếp tục:
  // - Bước 1: kiểm tra số khách.
  // - Bước 2: kiểm tra lịch và tải danh sách bàn.
  // - Bước 3: kiểm tra bàn đã chọn rồi chuyển sang nhập thông tin.
  const tiepTuc = async () => {
    if (buoc === 1) {
      const thongBaoLoi = kiemTraBuoc1();

      if (thongBaoLoi) {
        setLoi(thongBaoLoi);
        return;
      }

      setLoi("");
      setBuoc(2);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    if (buoc === 2) {
      const thongBaoLoi = kiemTraBuoc2();

      if (thongBaoLoi) {
        setLoi(thongBaoLoi);
        return;
      }

      // Chỉ chuyển sang bước chọn bàn nếu API tải danh sách bàn thành công.
      const taiXong = await taiDanhSachBan();

      if (taiXong) {
        setBuoc(3);
        window.scrollTo({ top: 0, behavior: "smooth" });
      }

      return;
    }

    if (buoc === 3) {
      const thongBaoLoi = kiemTraBuoc3();

      if (thongBaoLoi) {
        setLoi(thongBaoLoi);
        return;
      }

      // Đọc lại tài khoản trước khi hiển thị biểu mẫu thông tin liên hệ.
      capNhatTaiKhoan();
      setLoi("");
      setBuoc(4);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  // Cho phép quay lại bước trước hoặc đến bước kế tiếp theo đúng thứ tự.
  // Không cho phép nhấn trực tiếp vào một bước phía sau để bỏ qua kiểm tra.
  const diDenBuoc = (dich) => {
    if (buoc === 5 || dich === buoc) return;

    if (dich < buoc) {
      setLoi("");
      setBuoc(dich);
      return;
    }

    // Chỉ cho phép chuyển tiếp đúng một bước bằng cách gọi hàm kiểm tra.
    if (dich !== buoc + 1) return;

    tiepTuc();
  };

  // Quay lại bước liền trước và đưa màn hình lên đầu trang.
  const quayLai = () => {
    setLoi("");
    setBuoc((b) => Math.max(1, b - 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Khởi tạo một lượt đặt bàn mới sau khi khách đã xem kết quả.
  const datBanMoi = () => {
    setKetQuaDatBan(null);
    setTrangThaiCoc(null);
    setDanhSachDaChon({});
    setBanDuocChon(null);
    setDanhSachBan([]);
    setForm((prev) => ({
      ...prev,
      gio: "",
      ghiChu: "",
    }));
    setLoi("");
    setBuoc(1);
  };

  // ------------------------------------------------------
  // GỬI YÊU CẦU ĐẶT BÀN
  // ------------------------------------------------------

  const xuLyDatBan = async (event) => {
    event.preventDefault();

    // Chỉ xử lý submit tại bước thông tin và tránh gửi trùng nhiều lần.
    if (buoc !== 4 || dangGui) return;

    // Kiểm tra lại toàn bộ dữ liệu trước khi gửi lên backend.
    // Việc kiểm tra ở frontend giúp phản hồi nhanh; backend vẫn phải xác thực lại.
    const loiBuoc1 = kiemTraBuoc1();

    if (loiBuoc1) {
      setBuoc(1);
      setLoi(loiBuoc1);
      return;
    }

    const loiBuoc2 = kiemTraBuoc2();

    if (loiBuoc2) {
      setBuoc(2);
      setLoi(loiBuoc2);
      return;
    }

    const loiBuoc3 = kiemTraBuoc3();

    if (loiBuoc3) {
      setBuoc(3);
      setLoi(loiBuoc3);
      return;
    }

    const loiBuoc4 = kiemTraBuoc4();

    if (loiBuoc4) {
      setLoi(loiBuoc4);
      return;
    }

    // Đóng gói dữ liệu theo cấu trúc API đặt bàn của backend.
    // Không gửi giá tiền từ frontend; backend chịu trách nhiệm tính toán.
    const payload = {
      hoTen: form.hoTen.trim(),
      soDienThoai: form.soDienThoai.trim(),
      email: form.email.trim(),
      ngay: form.ngay,
      gio: form.gio,
      soKhach: Number(form.soKhach),
      khuVuc: tenKhuVuc,
      khu_vuc_id: khuVucDuocChon
        ? Number(khuVucDuocChon.id)
        : null,
      banId: banDuocChon.id,
      ghiChu: form.ghiChu.trim(),
      items: cacMonDaChon.map((item) => ({
        id: item.id,
        loai: item.loai,
        so_luong: item.so_luong,
      })),
    };

    // Đính kèm token nếu khách đã đăng nhập; khách chưa đăng nhập vẫn có thể gửi.
    const token = sessionStorage.getItem("token_khach_hang");

    setDangGui(true);
    setLoi("");

    try {
      const response = await fetch(`${API_URL}/dat-ban`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json().catch(() => ({}));

      // Chuyển lỗi HTTP hoặc kết quả API thất bại thành exception để xử lý bên dưới.
      if (!response.ok || result.success !== true) {
        const err = new Error(
          result.message ||
            `Không thể gửi yêu cầu đặt bàn (HTTP ${response.status}).`
        );

        err.status = response.status;
        throw err;
      }

      // Lưu kết quả trả về, xóa giỏ món và chuyển sang màn hình hoàn tất.
      setKetQuaDatBan(result.data || {});
      // Đặt bàn thành công thì xóa giỏ món (effect phía trên sẽ xóa localStorage).
      setDanhSachDaChon({});
      setBuoc(5);

      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      console.error("Lỗi gửi yêu cầu đặt bàn:", error);

      const thongBao =
        error.message || "Không thể kết nối máy chủ. Vui lòng thử lại.";

      // HTTP 409 thường báo bàn vừa bị người khác đặt hoặc không còn khả dụng.
      // Tải lại danh sách bàn và đưa khách quay về bước chọn bàn.
      if (error.status === 409) {
        setBanDuocChon(null);
        await taiDanhSachBan();
        setLoi(thongBao);
        setBuoc(3);
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        setLoi(thongBao);
      }
    } finally {
      // Luôn kết thúc trạng thái gửi dù thành công hay thất bại.
      setDangGui(false);
    }
  };

  // Đổi ngày YYYY-MM-DD thành DD/MM/YYYY để hiển thị cho khách.
  const ngayHienThi = form.ngay
    ? form.ngay.split("-").reverse().join("/")
    : "";

  // ======================================================
  // PHẦN GIAO DIỆN
  // ======================================================

  return (
    <div className="min-h-screen bg-[#faf8f4] text-[#3b2c24]">
      <main className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-10">
        {/* Tiêu đề chính của trang đặt bàn nhà hàng Cơm Việt. */}
        <h1 className="mb-5 font-serif text-2xl font-bold text-[#5c4033] sm:text-3xl">
          Đặt bàn tại Cơm Việt
        </h1>

        {/* Thanh tiến trình hiển thị 5 bước đặt bàn và cho phép quay lại bước trước. */}
        <ol
          className="mb-5 grid grid-cols-5 gap-1.5 sm:gap-2"
          aria-label="Tiến trình đặt bàn"
        >
          {CAC_BUOC.map((ten, i) => {
            const so = i + 1;
            const dangO = so === buoc;
            const daXong = so < buoc;

            return (
              <li key={ten} aria-current={dangO ? "step" : undefined}>
                <button
                  type="button"
                  onClick={() => diDenBuoc(so)}
                  disabled={buoc === 5}
                  className="block w-full text-left disabled:cursor-default"
                >
                  <p
                    className={`mb-2 truncate text-xs font-semibold sm:text-sm ${
                      dangO || daXong
                        ? "text-[#8b2635]"
                        : "text-[#3b2c24]"
                    }`}
                  >
                    {so}. {ten}
                  </p>

                  <div
                    className={`h-2.5 rounded-full transition-colors ${
                      dangO || daXong
                        ? "bg-[#8b2635]"
                        : "bg-[#c2c5c8]"
                    }`}
                  />
                </button>
              </li>
            );
          })}
        </ol>

        {/* Khu vực hiển thị lỗi chung của bước hiện tại hoặc lỗi từ API. */}
        {loi && (
          <div
            role="alert"
            className="mb-6 flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            <FiX className="mt-0.5 shrink-0" size={18} />
            <span>{loi}</span>
          </div>
        )}

        {/* Form bao quanh các bước; việc gửi form được xử lý tại xuLyDatBan. */}
        <form onSubmit={xuLyDatBan} noValidate>
          {/* ==================================================
              BƯỚC 1: CHỌN DỊCH VỤ VÀ MÓN/COMBO
          ================================================== */}
          {buoc === 1 && (
            <section className="space-y-5">
              {/* Chọn số lượng khách và khu vực mong muốn. */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="soKhach"
                    className="mb-1.5 block text-sm font-semibold text-[#8b2635]"
                  >
                    Số lượng khách
                  </label>

                  <select
                    id="soKhach"
                    name="soKhach"
                    value={form.soKhach}
                    onChange={capNhatForm}
                    className={inputClass}
                  >
                    {Array.from(
                      { length: soKhachToiDa },
                      (_, i) => i + 1
                    ).map((so) => (
                      <option key={so} value={String(so)}>
                        {so} khách
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="khuVuc"
                    className="mb-1.5 block text-sm font-semibold text-[#8b2635]"
                  >
                    Khu vực mong muốn
                  </label>

                  <select
                    id="khuVuc"
                    name="khuVuc"
                    value={form.khuVuc}
                    onChange={capNhatForm}
                    className={inputClass}
                  >
                    <option value="Không yêu cầu">Không yêu cầu</option>
                    {khuVucList.map((kv) => (
                      <option key={kv.id} value={String(kv.id)}>
                        {kv.ten}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Khu vực tìm kiếm và lựa chọn món ăn/combo đặt trước. */}
              <div className="border-t border-[#e6dacb] pt-4">
                <div className="mb-3 flex flex-col gap-2 sm:flex-row">
                  <div className="relative flex-1">
                    <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      value={tuKhoa}
                      onChange={(e) => setTuKhoa(e.target.value)}
                      placeholder="Tìm món ăn hoặc combo (không bắt buộc)"
                      className={`${inputClass} pl-11`}
                    />
                  </div>

                  {/* Chuyển nguồn dữ liệu giữa danh sách món ăn và combo. */}
                  <div className="flex rounded-lg bg-[#f3ede3] p-1">
                    {[
                      ["mon_an", "Món ăn"],
                      ["combo", "Combo"],
                    ].map(([ma, nhan]) => (
                      <button
                        key={ma}
                        type="button"
                        onClick={() => setLoaiHienThi(ma)}
                        className={`flex-1 rounded-md px-5 py-2 text-sm font-semibold transition sm:flex-none ${
                          loaiHienThi === ma
                            ? "bg-[#8b2635] text-white"
                            : "text-[#5c4033]"
                        }`}
                      >
                        {nhan}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Thông báo chính sách đặt cọc nếu Admin đã cấu hình tỷ lệ lớn hơn 0. */}
                {phanTramCoc > 0 && (
                  <p className="mb-3 rounded-lg bg-[#f3ede3] px-3 py-2 text-xs leading-5 text-[#5c4033]">
                    Nhà hàng thu đặt cọc {phanTramCoc}% giá trị món/combo bạn
                    chọn trước. Tiền cọc được trừ vào hóa đơn khi dùng bữa.
                  </p>
                )}

                {/* Hiển thị trạng thái tải, danh sách rỗng hoặc danh sách món/combo. */}
                {dangTai ? (
                  <div className="flex items-center justify-center gap-3 py-10 text-gray-500">
                    <FiRefreshCw className="animate-spin" />
                    Đang tải thực đơn...
                  </div>
                ) : danhSachMon.length === 0 ? (
                  <p className="rounded-lg bg-white py-8 text-center text-sm text-gray-500">
                    Không tìm thấy món phù hợp.
                  </p>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {danhSachMon.map((item) => {
                      const loai = loaiHienThi;
                      const key = `${loai}-${item.id}`;
                      const soLuong =
                        danhSachDaChon[key]?.so_luong || 0;
                      const ten = item.ten || item.ten_combo || "Món ăn";
                      const gia = Number(
                        item.gia ?? item.gia_combo ?? 0
                      );

                      return (
                        <article
                          key={key}
                          className={`flex items-center gap-3 rounded-lg border bg-white p-2.5 transition ${
                            soLuong > 0
                              ? "border-[#8b2635]"
                              : "border-[#e6dacb]"
                          }`}
                        >
                          {/* Ảnh món/combo; nếu không có ảnh thì hiển thị icon thay thế. */}
                          {item.hinh_anh ? (
                            <img
                              src={item.hinh_anh}
                              alt={ten}
                              loading="lazy"
                              className="h-16 w-16 shrink-0 rounded-md object-cover"
                              onError={(e) => {
                                e.currentTarget.style.display = "none";
                              }}
                            />
                          ) : (
                            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-md bg-[#f3ede3] text-[#8b2635]">
                              {loai === "combo" ? (
                                <FiShoppingBag size={24} />
                              ) : (
                                <FiCoffee size={24} />
                              )}
                            </div>
                          )}

                          {/* Tên và giá bán của món/combo. */}
                          <div className="min-w-0 flex-1">
                            <h3 className="line-clamp-2 text-sm font-semibold leading-snug">
                              {ten}
                            </h3>
                            <p className="mt-0.5 text-sm font-bold text-[#8b2635]">
                              {formatTien(gia)}
                            </p>
                          </div>

                          {/* Các nút điều chỉnh số lượng trong giỏ. */}
                          <div className="flex shrink-0 items-center gap-1.5">
                            {soLuong > 0 && (
                              <>
                                <button
                                  type="button"
                                  aria-label={`Giảm số lượng ${ten}`}
                                  onClick={() =>
                                    capNhatSoLuong(item, loai, -1)
                                  }
                                  className="flex h-8 w-8 items-center justify-center rounded-full border border-[#d9cdbd] transition hover:bg-[#f3ede3]"
                                >
                                  <FiMinus size={14} />
                                </button>
                                <span className="min-w-5 text-center font-semibold">
                                  {soLuong}
                                </span>
                              </>
                            )}

                            <button
                              type="button"
                              aria-label={`Thêm ${ten}`}
                              onClick={() =>
                                capNhatSoLuong(item, loai, 1)
                              }
                              className="flex h-8 w-8 items-center justify-center rounded-full bg-[#8b2635] text-white transition hover:bg-[#721f2b]"
                            >
                              <FiPlus size={14} />
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            </section>
          )}

          {/* ==================================================
              BƯỚC 2: CHỌN NGÀY VÀ GIỜ ĐẾN
          ================================================== */}
          {buoc === 2 && (
            <section className="space-y-6">
              <p className="font-semibold">
                Bạn muốn đến vào lúc nào?
              </p>

              {/* Chọn ngày đến trong giới hạn đặt trước do Admin thiết lập. */}
              <div>
                <label
                  htmlFor="ngay"
                  className="mb-2 block text-sm font-semibold text-[#8b2635]"
                >
                  Ngày đến
                </label>

                {dangTaiQuyDinh ? (
                  <div className="flex items-center gap-2 rounded-lg border border-[#d9cdbd] bg-white px-4 py-3 text-sm text-gray-500">
                    <FiRefreshCw className="animate-spin" />
                    Đang tải thời gian đặt trước...
                  </div>
                ) : soNgayDatTruocToiDa === null ? (
                  <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                    {loiQuyDinh || "Không thể tải cấu hình đặt bàn."}
                  </p>
                ) : (
                  <>
                    <input
                      id="ngay"
                      type="date"
                      name="ngay"
                      value={form.ngay}
                      min={layNgayHomNay()}
                      max={ngayToiDa}
                      onChange={(e) => {
                        setForm((prev) => ({
                          ...prev,
                          ngay: e.target.value,
                          gio: "",
                        }));
                        setLoi("");
                      }}
                      className={inputClass}
                    />

                    <p className="mt-2 text-xs leading-5 text-[#806b59]">
                      Nhà hàng nhận đặt bàn từ hôm nay đến tối đa{" "}
                      <strong>
                        {soNgayDatTruocToiDa} ngày
                      </strong>{" "}
                      tiếp theo.
                    </p>
                  </>
                )}
              </div>

              {/* Chọn một trong các khung giờ cách nhau 30 phút. */}
              <div>
                <div className="mb-3 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm font-semibold text-[#8b2635]">
                    Giờ đến
                  </p>

                  <span className="text-xs text-[#806b59]">
                    Giờ phục vụ: {gioMoCua} – {gioDongCua}
                  </span>
                </div>

                {dangTaiGio ? (
                  <div className="flex items-center justify-center gap-2 rounded-lg bg-white py-8 text-sm text-gray-500">
                    <FiRefreshCw className="animate-spin" />
                    Đang tải giờ hoạt động...
                  </div>
                ) : khungGio.length === 0 ? (
                  <p className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                    Nhà hàng chưa cấu hình giờ hoạt động hợp lệ.
                    Vui lòng liên hệ nhà hàng.
                  </p>
                ) : (
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
                    {khungGio.map((gio) => {
                      // Chỉ khóa giờ đã qua nếu khách đang chọn ngày hôm nay.
                      const khoa =
                        form.ngay === layNgayHomNay() &&
                        gioDaQua(gio);

                      const chon = form.gio === gio;

                      return (
                        <button
                          key={gio}
                          type="button"
                          disabled={khoa}
                          aria-pressed={chon}
                          onClick={() => chonGio(gio)}
                          className={`rounded-lg border py-2.5 text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8b2635] ${
                            chon
                              ? "border-[#8b2635] bg-[#8b2635] text-white"
                              : "border-[#d9cdbd] bg-white hover:border-[#8b2635]"
                          } disabled:cursor-not-allowed disabled:border-[#ece5da] disabled:bg-[#f3efe8] disabled:text-[#b5ab9d] disabled:line-through`}
                        >
                          {gio}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </section>
          )}

          {/* ==================================================
              BƯỚC 3: CHỌN BÀN CÒN TRỐNG
          ================================================== */}
          {buoc === 3 && (
            <section className="space-y-5">
              {/* Tóm tắt điều kiện tìm bàn để khách kiểm tra lại. */}
              <div className="rounded-lg border border-[#e6dacb] bg-white p-4 text-sm leading-6">
                <span className="font-semibold">{form.soKhach} người</span>
                {" · "}
                {ngayHienThi} lúc{" "}
                <span className="font-semibold">{form.gio}</span>
                {" · "}
                {tenKhuVuc}
              </div>

              <div className="flex items-center justify-between gap-3">
                <p className="font-semibold">Chọn bàn bạn muốn ngồi</p>

                {/* Cho phép tải lại tình trạng bàn khi khách cần cập nhật. */}
                <button
                  type="button"
                  onClick={taiDanhSachBan}
                  disabled={dangTaiBan}
                  className="inline-flex items-center gap-2 text-sm font-medium text-[#8b2635] hover:underline disabled:opacity-60"
                >
                  <FiRefreshCw
                    size={14}
                    className={dangTaiBan ? "animate-spin" : ""}
                  />
                  Làm mới
                </button>
              </div>

              {/* Hiển thị trạng thái tải, không có bàn hoặc các bàn theo khu vực. */}
              {dangTaiBan ? (
                <div className="flex items-center justify-center gap-3 py-10 text-gray-500">
                  <FiRefreshCw className="animate-spin" />
                  Đang tải danh sách bàn...
                </div>
              ) : danhSachBan.length === 0 ? (
                <p className="rounded-lg bg-white py-8 text-center text-sm text-gray-500">
                  Không có bàn phù hợp. Vui lòng đổi khu vực, giờ hoặc số khách.
                </p>
              ) : (
                Object.entries(banTheoKhuVuc).map(([tenKv, cacBan]) => (
                  <div key={tenKv}>
                    <h3 className="mb-2 text-sm font-semibold text-[#8b2635]">
                      {tenKv}
                    </h3>

                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                      {cacBan.map((ban) => {
                        const chon = banDuocChon?.id === ban.id;

                        return (
                          <button
                            key={ban.id}
                            type="button"
                            disabled={!ban.con_trong}
                            aria-pressed={chon}
                            onClick={() => {
                              setBanDuocChon(ban);
                              setLoi("");
                            }}
                            className={`rounded-lg border p-3 text-left transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8b2635] ${
                              chon
                                ? "border-[#8b2635] bg-[#8b2635] text-white"
                                : "border-[#d9cdbd] bg-white hover:border-[#8b2635]"
                            } disabled:cursor-not-allowed disabled:border-[#ece5da] disabled:bg-[#f3efe8] disabled:text-[#b5ab9d]`}
                          >
                            {/* Mã bàn, sức chứa và ghi chú của bàn. */}
                            <p className="font-bold">{ban.ma_ban}</p>
                            <p className="text-sm">
                              {ban.suc_chua} người
                            </p>

                            {ban.ghi_chu && (
                              <p className="mt-1 text-xs opacity-80">
                                {ban.ghi_chu}
                              </p>
                            )}

                            {/* Trạng thái bàn giúp khách phân biệt bàn chọn được và bàn đã có lịch. */}
                            <p className="mt-1 text-xs font-semibold">
                              {ban.con_trong
                                ? chon
                                  ? "Đã chọn"
                                  : "Có thể chọn"
                                : "Đã có lịch"}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))
              )}
            </section>
          )}

          {/* ==================================================
              BƯỚC 4: THÔNG TIN KHÁCH HÀNG VÀ XÁC NHẬN
          ================================================== */}
          {buoc === 4 && (
            <section className="space-y-6">
              {/* Tóm tắt lịch đặt và bàn khách đã chọn. */}
              <div className="rounded-lg border border-[#e6dacb] bg-white p-4 text-sm leading-6">
                <span className="font-semibold">{form.soKhach} người</span>
                {" · "}
                {ngayHienThi} lúc{" "}
                <span className="font-semibold">{form.gio}</span>
                {" · "}
                {tenKhuVuc}
                {banDuocChon && (
                  <>
                    {" · "}Bàn{" "}
                    <span className="font-semibold">
                      {banDuocChon.ma_ban}
                    </span>
                  </>
                )}
              </div>

              {/* Hiển thị thông tin tài khoản nhận diện được từ trình duyệt. */}
              <div className="rounded-lg border border-[#e6dacb] bg-white p-4 text-sm">
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <FiCheckCircle className="text-[#8b2635]" size={19} />
                  <p className="font-semibold text-[#8b2635]">
                    Thông tin tài khoản của bạn
                  </p>

                  <span
                    className={`ml-auto rounded-full px-2 py-1 text-xs ${
                      khachDangNhap
                        ? "bg-green-100 text-green-700"
                        : "bg-[#f3ede3] text-[#806c59]"
                    }`}
                  >
                    {khachDangNhap
                      ? "Đã nhận diện tài khoản"
                      : "Chưa nhận diện tài khoản"}
                  </span>
                </div>

                <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-[120px_1fr]">
                  <dt className="text-gray-500">Họ tên</dt>
                  <dd className="break-words font-medium">
                    {khachDangNhap?.hoTen || form.hoTen || "Chưa cập nhật"}
                  </dd>

                  <dt className="text-gray-500">Điện thoại</dt>
                  <dd className="break-words font-medium">
                    {khachDangNhap?.soDienThoai ||
                      form.soDienThoai ||
                      "Chưa cập nhật"}
                  </dd>

                  <dt className="text-gray-500">Email</dt>
                  <dd className="break-words font-medium">
                    {khachDangNhap?.email || form.email || "Chưa cập nhật"}
                  </dd>
                </dl>

                <p className="mt-3 text-xs leading-5 text-gray-500">
                  {khachDangNhap
                    ? "Thông tin tài khoản được điền tự động nếu có dữ liệu. Bạn có thể chỉnh sửa bên dưới."
                    : "Bạn chưa đăng nhập hoặc chưa tìm thấy hồ sơ tài khoản. Vui lòng nhập thông tin liên hệ bên dưới."}
                </p>

                {/* Đọc lại thông tin tài khoản nếu khách vừa cập nhật hồ sơ. */}
                <button
                  type="button"
                  onClick={capNhatTaiKhoan}
                  className="mt-3 inline-flex items-center gap-2 font-medium text-[#8b2635] hover:underline"
                >
                  <FiRefreshCw size={14} />
                  Đọc lại thông tin tài khoản
                </button>
              </div>

              {/* Các trường thông tin liên hệ và ghi chú cho nhà hàng. */}
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="hoTen"
                    className="mb-2 block text-sm font-semibold text-[#8b2635]"
                  >
                    Họ và tên <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="hoTen"
                    name="hoTen"
                    value={form.hoTen}
                    onChange={capNhatForm}
                    maxLength={100}
                    autoComplete="name"
                    placeholder="Nguyễn Văn A"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label
                    htmlFor="soDienThoai"
                    className="mb-2 block text-sm font-semibold text-[#8b2635]"
                  >
                    Số điện thoại <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="soDienThoai"
                    type="tel"
                    name="soDienThoai"
                    value={form.soDienThoai}
                    onChange={capNhatForm}
                    maxLength={15}
                    autoComplete="tel"
                    placeholder="0901 234 567"
                    className={inputClass}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="email"
                    className="mb-2 block text-sm font-semibold text-[#8b2635]"
                  >
                    Email (không bắt buộc)
                  </label>
                  <input
                    id="email"
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={capNhatForm}
                    maxLength={100}
                    autoComplete="email"
                    placeholder="email@example.com"
                    className={inputClass}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="ghiChu"
                    className="mb-2 block text-sm font-semibold text-[#8b2635]"
                  >
                    Ghi chú (không bắt buộc)
                  </label>
                  <textarea
                    id="ghiChu"
                    name="ghiChu"
                    value={form.ghiChu}
                    onChange={capNhatForm}
                    rows={3}
                    maxLength={255}
                    placeholder="Ví dụ: cần ghế trẻ em, tổ chức sinh nhật..."
                    className={`${inputClass} resize-y`}
                  />
                </div>
              </div>

              {/* Giỏ món được chọn; cho phép tăng/giảm số lượng ngay tại bước xác nhận. */}
              <div className="rounded-lg border border-[#e6dacb] bg-white p-4">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <h2 className="font-semibold">
                    Món đã chọn ({tongSoLuong})
                  </h2>

                  {/* Quay lại bước 1 để tìm và chọn thêm món/combo. */}
                  <button
                    type="button"
                    onClick={() => {
                      setLoi("");
                      setBuoc(1);
                    }}
                    className="text-sm font-semibold text-[#8b2635] underline underline-offset-2"
                  >
                    Thêm món khác
                  </button>
                </div>

                {cacMonDaChon.length === 0 ? (
                  <p className="text-sm text-gray-500">
                    Bạn chưa chọn món ăn hoặc combo.
                  </p>
                ) : (
                  <>
                    <ul className="space-y-3 text-sm">
                      {cacMonDaChon.map((item) => (
                        <li
                          key={`${item.loai}-${item.id}`}
                          className="flex items-center justify-between gap-3"
                        >
                          <span className="min-w-0 flex-1">
                            {item.ten}
                            {item.loai === "combo" && (
                              <span className="ml-2 rounded bg-[#f3ede3] px-1.5 py-0.5 text-xs">
                                Combo
                              </span>
                            )}
                          </span>

                          {/* Điều chỉnh số lượng của từng món trong phần tóm tắt. */}
                          <div className="flex shrink-0 items-center gap-1.5">
                            <button
                              type="button"
                              aria-label={`Giảm số lượng ${item.ten}`}
                              onClick={() =>
                                capNhatSoLuong(item, item.loai, -1)
                              }
                              className="flex h-7 w-7 items-center justify-center rounded-full border border-[#d9cdbd] transition hover:bg-[#f3ede3]"
                            >
                              <FiMinus size={12} />
                            </button>

                            <span className="min-w-5 text-center font-semibold">
                              {item.so_luong}
                            </span>

                            <button
                              type="button"
                              aria-label={`Thêm ${item.ten}`}
                              onClick={() =>
                                capNhatSoLuong(item, item.loai, 1)
                              }
                              className="flex h-7 w-7 items-center justify-center rounded-full bg-[#8b2635] text-white transition hover:bg-[#721f2b]"
                            >
                              <FiPlus size={12} />
                            </button>
                          </div>

                          {/* Thành tiền của từng dòng = đơn giá × số lượng. */}
                          <span className="w-24 shrink-0 text-right font-semibold">
                            {formatTien(item.gia * item.so_luong)}
                          </span>
                        </li>
                      ))}
                    </ul>

                    {/* Tổng tiền món/combo trước khi nhà hàng xác nhận hóa đơn. */}
                    <p className="mt-3 flex justify-between border-t border-[#efe6d8] pt-3 font-bold">
                      <span>Tạm tính</span>
                      <span className="text-[#8b2635]">
                        {formatTien(tongTien)}
                      </span>
                    </p>

                    {/* Hiển thị số tiền cọc dự kiến nếu có áp dụng đặt cọc. */}
                    {tienCoc > 0 && (
                      <div className="mt-2 rounded-lg bg-[#f3ede3] p-3 text-sm">
                        <p className="flex justify-between font-bold">
                          <span>Tiền đặt cọc ({phanTramCoc}%)</span>
                          <span className="text-[#8b2635]">
                            {formatTien(tienCoc)}
                          </span>
                        </p>
                        <p className="mt-1 text-xs leading-5 text-gray-600">
                          Sau khi gửi yêu cầu, bạn cần đặt cọc trong thời gian
                          giữ bàn, nếu không đơn sẽ tự hủy. Tiền cọc được trừ
                          vào hóa đơn khi dùng bữa.
                        </p>
                      </div>
                    )}

                    <p className="mt-1 text-xs text-gray-500">
                      Chi phí thực tế do nhà hàng xác nhận, đây chưa phải hóa đơn.
                    </p>
                  </>
                )}
              </div>
            </section>
          )}

          {/* ==================================================
              BƯỚC 5: HIỂN THỊ KẾT QUẢ ĐẶT BÀN
          ================================================== */}
          {buoc === 5 && (
            <KetQuaDatBan
              ketQua={ketQuaDatBan}
              trangThaiCoc={trangThaiCoc}
              soKhach={form.soKhach}
              soDienThoai={form.soDienThoai}
              ngayHienThi={ngayHienThi}
              gio={form.gio}
              tenKhuVuc={tenKhuVuc}
              ghiChu={form.ghiChu}
              onDatMoi={datBanMoi}
            />
          )}

          {/* Thanh điều hướng cố định phía dưới khi khách đang ở các bước 1–4. */}
          {buoc < 5 && (
            <div className="sticky bottom-0 z-10 -mx-4 mt-6 flex items-center justify-between gap-3 border-t border-[#d9cdbd] bg-[#faf8f4]/95 px-4 py-4 backdrop-blur sm:mx-0 sm:px-0">
              {/* Nút quay lại ở các bước sau; bước đầu hiển thị tóm tắt giỏ món. */}
              {buoc > 1 ? (
                <button
                  type="button"
                  onClick={quayLai}
                  className="flex items-center gap-2 rounded-lg border border-[#d9cdbd] bg-white px-5 py-3 font-semibold transition hover:bg-[#f3ede3]"
                >
                  <FiArrowLeft />
                  Quay lại
                </button>
              ) : tongSoLuong > 0 ? (
                <span className="text-sm">
                  {/* Tóm tắt các món đã chọn và tổng tiền ở thanh điều hướng. */}
                  <div className="min-w-0 flex-1 pr-4">
                    <p className="mb-1 text-[11px] font-bold uppercase tracking-wider text-[#a67c52]">
                      Món đã chọn
                    </p>

                    <p className="text-sm font-semibold leading-6 text-[#5c4033] whitespace-normal break-words">
                      {cacMonDaChon
                        .map((item) => `${item.ten} × ${item.so_luong}`)
                        .join(", ")}
                    </p>

                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-[#f5f1ea] px-3 py-1 text-xs font-semibold text-[#5c4033]">
                        {tongSoLuong} món
                      </span>

                      <span className="text-base font-bold text-[#8b2635]">
                        {formatTien(tongTien)}
                      </span>
                    </div>
                  </div>
                </span>
              ) : (
                <span className="text-sm text-gray-500">
                  Chưa chọn món
                </span>
              )}

              {/* Nút tiếp tục chỉ xuất hiện ở các bước 1–3. */}
              {buoc >= 1 && buoc <= 3 && (
                <button
                  type="button"
                  onClick={tiepTuc}
                  disabled={
                    dangTaiBan ||
                    (buoc === 2 &&
                      (dangTaiGio || dangTaiQuyDinh))
                  }
                  className="flex items-center gap-2 rounded-lg bg-[#8b2635] px-8 py-3 font-bold text-white transition hover:bg-[#721f2b] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Tiếp tục
                  <FiArrowRight />
                </button>
              )}

              {/* Bước 4 dùng nút submit để gửi yêu cầu đặt bàn lên backend. */}
              {buoc === 4 && (
                <button
                  type="submit"
                  disabled={dangGui}
                  className="flex items-center gap-2 rounded-lg bg-[#8b2635] px-8 py-3 font-bold text-white transition hover:bg-[#721f2b] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {dangGui ? (
                    <>
                      <FiRefreshCw className="animate-spin" />
                      Đang gửi...
                    </>
                  ) : (
                    "Xác nhận đặt bàn"
                  )}
                </button>
              )}
            </div>
          )}
        </form>
      </main>
    </div>
  );
}
