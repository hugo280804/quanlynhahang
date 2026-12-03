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

const SERVER_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

const API_URL = SERVER_URL.endsWith("/api")
  ? SERVER_URL
  : `${SERVER_URL}/api`;

const formatTien = (gia) =>
  Number(gia || 0).toLocaleString("vi-VN") + " ₫";

const layNgayHomNay = () => {
  const ngay = new Date();
  const nam = ngay.getFullYear();
  const thang = String(ngay.getMonth() + 1).padStart(2, "0");
  const ngayTrongThang = String(ngay.getDate()).padStart(2, "0");

  return `${nam}-${thang}-${ngayTrongThang}`;
};

// Tính ngày tối đa theo số ngày Admin cấu hình.
const layNgayToiDa = (soNgay) => {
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

// Chuyển HH:mm thành số phút trong ngày.
const doiGioThanhPhut = (gio) => {
  if (!/^\d{2}:\d{2}$/.test(String(gio || ""))) return null;

  const [h, m] = gio.split(":").map(Number);

  if (h > 23 || m > 59) return null;

  return h * 60 + m;
};

// Tạo danh sách giờ cách nhau 30 phút theo giờ hoạt động.
const taoKhungGio = (gioMoCua, gioDongCua) => {
  const batDau = doiGioThanhPhut(gioMoCua);
  const ketThuc = doiGioThanhPhut(gioDongCua);

  if (
    batDau === null ||
    ketThuc === null ||
    ketThuc <= batDau
  ) {
    return [];
  }

  const danhSach = [];

  for (let phut = batDau; phut + 30 <= ketThuc; phut += 30) {
    const h = String(Math.floor(phut / 60)).padStart(2, "0");
    const m = String(phut % 60).padStart(2, "0");

    danhSach.push(`${h}:${m}`);
  }

  return danhSach;
};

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

const SDT_KEYS = [
  "so_dien_thoai",
  "soDienThoai",
  "sdt",
  "dien_thoai",
  "dienThoai",
  "phone",
  "phoneNumber",
];

const EMAIL_KEYS = ["email"];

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

const docDuLieu = (value) => {
  if (!value) return null;

  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
};

const timDoiTuongKhach = (data, depth = 0) => {
  if (!data || typeof data !== "object" || depth > 6) {
    return null;
  }

  if (
    layTruong(data, TEN_KEYS) ||
    layTruong(data, SDT_KEYS) ||
    layTruong(data, EMAIL_KEYS)
  ) {
    return data;
  }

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

const layThongTinKhach = () => {
  if (typeof window === "undefined") return null;

  let cacKho = [];

  try {
    cacKho = [window.sessionStorage, window.localStorage];
  } catch {
    return null;
  }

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

const chuanHoaKhach = (khach) => {
  if (!khach) return null;

  const hoTen = layTruong(khach, TEN_KEYS);
  const soDienThoai = layTruong(khach, SDT_KEYS);
  const email = layTruong(khach, EMAIL_KEYS);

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

const CAC_BUOC = [
  "Dịch vụ",
  "Thời gian",
  "Chọn bàn",
  "Thông tin",
  "Hoàn tất",
];

const inputClass =
  "w-full rounded-lg border border-[#d9cdbd] bg-white px-4 py-3 text-base outline-none transition focus:border-[#8b2635] focus:ring-2 focus:ring-[#8b2635]/15";

export default function DatBan() {
  const [buoc, setBuoc] = useState(1);

  const [khachDangNhap, setKhachDangNhap] = useState(() =>
    chuanHoaKhach(layThongTinKhach())
  );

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

  // Giờ hoạt động lấy từ cài đặt Admin.
  const [gioMoCua, setGioMoCua] = useState("09:00");
  const [gioDongCua, setGioDongCua] = useState("22:00");
  const [dangTaiGio, setDangTaiGio] = useState(true);

  // Thời gian đặt trước lấy từ cấu hình Admin.
  const [soNgayDatTruocToiDa, setSoNgayDatTruocToiDa] =
    useState(null);
  const [dangTaiQuyDinh, setDangTaiQuyDinh] = useState(true);
  const [loiQuyDinh, setLoiQuyDinh] = useState("");

  // Phần trăm đặt cọc lấy từ cấu hình Admin (0 = không đặt cọc).
  const [phanTramCoc, setPhanTramCoc] = useState(0);

  // Số khách tối đa mỗi lượt đặt lấy từ cấu hình Admin.
  const [soKhachToiDa, setSoKhachToiDa] = useState(20);

  // Ngày cuối cùng khách được phép chọn.
  const ngayToiDa = useMemo(
    () => layNgayToiDa(soNgayDatTruocToiDa),
    [soNgayDatTruocToiDa]
  );

  // Cập nhật thời gian hiện tại để tự khóa giờ đã qua.
  const [thoiGianHienTai, setThoiGianHienTai] = useState(Date.now());

  const khungGio = useMemo(
    () => taoKhungGio(gioMoCua, gioDongCua),
    [gioMoCua, gioDongCua]
  );

  useEffect(() => {
    const interval = setInterval(() => {
      setThoiGianHienTai(Date.now());
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  // Lấy giờ hoạt động, thời gian đặt trước và % đặt cọc từ cấu hình Admin.
  useEffect(() => {
    let isMounted = true;

    const taiCaiDat = async () => {
      try {
        const response = await fetch(
          `${API_URL}/cai-dat/cong-khai`
        );

        const result = await response.json();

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

          // Chỉ để hiển thị. Backend mới là nơi quyết định tiền cọc.
          const pt = Number(quyDinhDatBan.phan_tram_dat_coc);
          setPhanTramCoc(
            Number.isFinite(pt) && pt > 0 && pt <= 100 ? pt : 0
          );

          // Số khách tối đa mỗi lượt đặt. Backend vẫn kiểm tra lại.
          const sk = Number(quyDinhDatBan.so_khach_toi_da);

          if (Number.isInteger(sk) && sk >= 1) {
            setSoKhachToiDa(sk);

            setForm((prev) =>
              Number(prev.soKhach) > sk
                ? { ...prev, soKhach: String(sk) }
                : prev
            );
          }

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
        if (isMounted) {
          setDangTaiGio(false);
          setDangTaiQuyDinh(false);
        }
      }
    };

    taiCaiDat();

    return () => {
      isMounted = false;
    };
  }, []);

  // Nếu giờ hoạt động thay đổi và giờ đã chọn không còn hợp lệ thì bỏ chọn.
  useEffect(() => {
    if (form.gio && !khungGio.includes(form.gio)) {
      setForm((prev) => ({ ...prev, gio: "" }));
    }
  }, [khungGio, form.gio]);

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

  useEffect(() => {
    capNhatTaiKhoan();

    const xuLyCapNhat = () => capNhatTaiKhoan();

    window.addEventListener("khach-hang-cap-nhat", xuLyCapNhat);
    window.addEventListener("storage", xuLyCapNhat);
    window.addEventListener("focus", xuLyCapNhat);

    return () => {
      window.removeEventListener("khach-hang-cap-nhat", xuLyCapNhat);
      window.removeEventListener("storage", xuLyCapNhat);
      window.removeEventListener("focus", xuLyCapNhat);
    };
  }, [capNhatTaiKhoan]);

  const [khuVucList, setKhuVucList] = useState([]);
  const [monAnList, setMonAnList] = useState([]);
  const [comboList, setComboList] = useState([]);

  const [danhSachDaChon, setDanhSachDaChon] = useState({});
  const [tuKhoa, setTuKhoa] = useState("");
  const [loaiHienThi, setLoaiHienThi] = useState("mon_an");

  const [dangTai, setDangTai] = useState(true);
  const [dangGui, setDangGui] = useState(false);
  const [loi, setLoi] = useState("");
  const [ketQuaDatBan, setKetQuaDatBan] = useState(null);

  // Trạng thái cọc, tự cập nhật khi ngân hàng báo đã nhận tiền.
  const [trangThaiCoc, setTrangThaiCoc] = useState(null);

  const [danhSachBan, setDanhSachBan] = useState([]);
  const [banDuocChon, setBanDuocChon] = useState(null);
  const [dangTaiBan, setDangTaiBan] = useState(false);

  // Đổi số khách, khu vực, ngày hoặc giờ thì bỏ bàn đã chọn.
  useEffect(() => {
    setBanDuocChon(null);
    setDanhSachBan([]);
  }, [form.soKhach, form.khuVuc, form.ngay, form.gio]);

  // Ở bước 5: hỏi server mỗi 5 giây cho đến khi cọc có kết quả.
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

        if (daDung || !response.ok || result.success !== true) return;

        const tt = result.data?.trang_thai_coc;

        if (tt) setTrangThaiCoc(tt);

        if (tt && tt !== "cho_thanh_toan") {
          clearInterval(timer);
        }
      } catch {
        // Lỗi mạng tạm thời: thử lại ở lần sau.
      }
    };

    const timer = setInterval(kiemTra, 5000);
    kiemTra();

    return () => {
      daDung = true;
      clearInterval(timer);
    };
  }, [buoc, ketQuaDatBan]);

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

  useEffect(() => {
    taiDuLieu();
  }, [taiDuLieu]);

  const capNhatForm = (event) => {
    const { name, value } = event.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));

    setLoi("");
  };

  const chonGio = (gio) => {
    setForm((prev) => ({ ...prev, gio }));
    setLoi("");
  };

  const gioDaQua = (gio) => {
    if (!form.ngay || !gio) return false;

    const thoiGianDat = new Date(
      `${form.ngay}T${gio}:00`
    ).getTime();

    return thoiGianDat <= thoiGianHienTai;
  };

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

  const cacMonDaChon = useMemo(
    () =>
      Object.values(danhSachDaChon).filter(
        (item) => item.so_luong > 0
      ),
    [danhSachDaChon]
  );

  const tongSoLuong = useMemo(
    () =>
      cacMonDaChon.reduce(
        (tong, item) => tong + item.so_luong,
        0
      ),
    [cacMonDaChon]
  );

  const tongTien = useMemo(
    () =>
      cacMonDaChon.reduce(
        (tong, item) =>
          tong + Number(item.gia || 0) * item.so_luong,
        0
      ),
    [cacMonDaChon]
  );

  // Tiền cọc dự kiến (chỉ để hiển thị, backend mới là nơi quyết định).
  const tienCoc = useMemo(
    () => Math.round((tongTien * phanTramCoc) / 100),
    [tongTien, phanTramCoc]
  );

  const capNhatSoLuong = (item, loai, thayDoi) => {
    const id = Number(item.id);
    const key = `${loai}-${id}`;

    setDanhSachDaChon((prev) => {
      const soLuongMoi = Math.max(
        0,
        (prev[key]?.so_luong || 0) + thayDoi
      );

      const next = { ...prev };

      if (soLuongMoi === 0) {
        delete next[key];
      } else {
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

  const khuVucDuocChon = khuVucList.find(
    (item) => String(item.id) === String(form.khuVuc)
  );

  const tenKhuVuc = khuVucDuocChon
    ? khuVucDuocChon.ten
    : "Không yêu cầu";

  const taiDanhSachBan = async () => {
    setDangTaiBan(true);
    setLoi("");

    try {
      const params = new URLSearchParams({
        so_khach: form.soKhach,
        ngay: form.ngay,
        gio: form.gio,
      });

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

  // Nhóm bàn theo khu vực để hiển thị.
  const banTheoKhuVuc = useMemo(() => {
    const nhom = {};

    danhSachBan.forEach((ban) => {
      (nhom[ban.ten_khu_vuc] ||= []).push(ban);
    });

    return nhom;
  }, [danhSachBan]);

  const kiemTraBuoc1 = () => {
    const n = Number(form.soKhach);

    if (!Number.isInteger(n) || n < 1 || n > soKhachToiDa) {
      return `Số lượng khách phải từ 1 đến ${soKhachToiDa} người.`;
    }

    return "";
  };

  // Kiểm tra ngày theo cấu hình Admin.
  const kiemTraBuoc2 = () => {
    if (dangTaiQuyDinh || dangTaiGio) {
      return "Đang tải cấu hình nhà hàng. Vui lòng thử lại.";
    }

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

    if (thoiGianDat.getTime() <= Date.now()) {
      return "Thời gian đặt bàn phải từ hiện tại trở đi.";
    }

    return "";
  };

  const kiemTraBuoc3 = () => {
    if (!banDuocChon) return "Vui lòng chọn một bàn.";

    return "";
  };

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

  // Nút Tiếp tục chỉ chuyển bước. Riêng bước 2 gọi API đọc danh sách bàn.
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

      capNhatTaiKhoan();
      setLoi("");
      setBuoc(4);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const diDenBuoc = (dich) => {
    if (buoc === 5 || dich === buoc) return;

    if (dich < buoc) {
      setLoi("");
      setBuoc(dich);
      return;
    }

    // Không cho nhấn trực tiếp để bỏ qua bước.
    if (dich !== buoc + 1) return;

    tiepTuc();
  };

  const quayLai = () => {
    setLoi("");
    setBuoc((b) => Math.max(1, b - 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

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

  const xuLyDatBan = async (event) => {
    event.preventDefault();

    if (buoc !== 4 || dangGui) return;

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

      if (!response.ok || result.success !== true) {
        const err = new Error(
          result.message ||
            `Không thể gửi yêu cầu đặt bàn (HTTP ${response.status}).`
        );

        err.status = response.status;
        throw err;
      }

      setKetQuaDatBan(result.data || {});
      setDanhSachDaChon({});
      setBuoc(5);

      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      console.error("Lỗi gửi yêu cầu đặt bàn:", error);

      const thongBao =
        error.message || "Không thể kết nối máy chủ. Vui lòng thử lại.";

      // Bàn vừa bị người khác đặt: tải lại danh sách bàn.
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
      setDangGui(false);
    }
  };

  const ngayHienThi = form.ngay
    ? form.ngay.split("-").reverse().join("/")
    : "";

  return (
    <div className="min-h-screen bg-[#faf8f4] text-[#3b2c24]">
      <main className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-10">
        <h1 className="mb-5 font-serif text-2xl font-bold text-[#5c4033] sm:text-3xl">
          Đặt bàn tại Cơm Việt
        </h1>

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

        {loi && (
          <div
            role="alert"
            className="mb-6 flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            <FiX className="mt-0.5 shrink-0" size={18} />
            <span>{loi}</span>
          </div>
        )}

        <form onSubmit={xuLyDatBan} noValidate>
          {/* BƯỚC 1: DỊCH VỤ */}
          {buoc === 1 && (
            <section className="space-y-5">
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

                {phanTramCoc > 0 && (
                  <p className="mb-3 rounded-lg bg-[#f3ede3] px-3 py-2 text-xs leading-5 text-[#5c4033]">
                    Nhà hàng thu đặt cọc {phanTramCoc}% giá trị món/combo bạn
                    chọn trước. Tiền cọc được trừ vào hóa đơn khi dùng bữa.
                  </p>
                )}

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

                          <div className="min-w-0 flex-1">
                            <h3 className="line-clamp-2 text-sm font-semibold leading-snug">
                              {ten}
                            </h3>
                            <p className="mt-0.5 text-sm font-bold text-[#8b2635]">
                              {formatTien(gia)}
                            </p>
                          </div>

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

          {/* BƯỚC 2: THỜI GIAN */}
          {buoc === 2 && (
            <section className="space-y-6">
              <p className="font-semibold">
                Bạn muốn đến vào lúc nào?
              </p>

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

          {/* BƯỚC 3: CHỌN BÀN */}
          {buoc === 3 && (
            <section className="space-y-5">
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
                            <p className="font-bold">{ban.ma_ban}</p>
                            <p className="text-sm">
                              {ban.suc_chua} người
                            </p>

                            {ban.ghi_chu && (
                              <p className="mt-1 text-xs opacity-80">
                                {ban.ghi_chu}
                              </p>
                            )}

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

          {/* BƯỚC 4: THÔNG TIN KHÁCH HÀNG */}
          {buoc === 4 && (
            <section className="space-y-6">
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

                <button
                  type="button"
                  onClick={capNhatTaiKhoan}
                  className="mt-3 inline-flex items-center gap-2 font-medium text-[#8b2635] hover:underline"
                >
                  <FiRefreshCw size={14} />
                  Đọc lại thông tin tài khoản
                </button>
              </div>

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

              <div className="rounded-lg border border-[#e6dacb] bg-white p-4">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <h2 className="font-semibold">
                    Món đã chọn ({tongSoLuong})
                  </h2>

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

                          <span className="w-24 shrink-0 text-right font-semibold">
                            {formatTien(item.gia * item.so_luong)}
                          </span>
                        </li>
                      ))}
                    </ul>

                    <p className="mt-3 flex justify-between border-t border-[#efe6d8] pt-3 font-bold">
                      <span>Tạm tính</span>
                      <span className="text-[#8b2635]">
                        {formatTien(tongTien)}
                      </span>
                    </p>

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

          {/* BƯỚC 5: HOÀN TẤT */}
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
                    {/* {buoc === 5 && (
            <section className="rounded-xl border border-green-200 bg-green-50 p-6 text-green-900 sm:p-8">
              <div className="flex items-start gap-4">
                <FiCheckCircle className="mt-1 shrink-0" size={28} />

                <div>
                  <h2 className="text-xl font-bold">
                    Đã gửi yêu cầu đặt bàn
                  </h2>

                  <p className="mt-2 text-sm leading-6">
                    Nhà hàng sẽ liên hệ qua số {form.soDienThoai} để xác nhận.
                  </p>

                  {ketQuaDatBan?.ma_dat_ban && (
                    <p className="mt-4">
                      Mã đặt bàn của bạn:{" "}
                      <strong className="text-lg">
                        {ketQuaDatBan.ma_dat_ban}
                      </strong>
                    </p>
                  )}

                  {trangThaiCoc === "da_thanh_toan" && (
                    <div
                      role="status"
                      className="mt-4 rounded-lg border border-green-600 bg-white p-4 text-sm"
                    >
                      <p className="font-bold">
                        Đã nhận được tiền cọc {formatTien(ketQuaDatBan?.tien_coc)}
                      </p>
                      <p className="mt-1">
                        Cảm ơn bạn. Nhà hàng sẽ xác nhận đặt bàn và liên hệ
                        với bạn.
                      </p>
                    </div>
                  )}

                  {trangThaiCoc === "het_han" && (
                    <div
                      role="alert"
                      className="mt-4 rounded-lg border border-red-300 bg-red-50 p-4 text-sm text-red-700"
                    >
                      <p className="font-bold">
                        Đã quá hạn đặt cọc, đơn đặt bàn đã bị hủy
                      </p>
                      <p className="mt-1">
                        Nếu bạn đã chuyển khoản, vui lòng liên hệ nhà hàng và
                        đọc mã {ketQuaDatBan?.ma_dat_ban} để được hỗ trợ.
                      </p>
                    </div>
                  )}

                  {Number(ketQuaDatBan?.tien_coc) > 0 &&
                    trangThaiCoc !== "da_thanh_toan" &&
                    trangThaiCoc !== "het_han" && (
                    <div className="mt-4 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
                      <p className="font-bold">
                        Cần đặt cọc: {formatTien(ketQuaDatBan.tien_coc)} (
                        {ketQuaDatBan.phan_tram_coc}%)
                      </p>
                      <p className="mt-1">{ketQuaDatBan.thong_bao}</p>
                      <p className="mt-1 flex items-center gap-2">
                        <FiRefreshCw className="animate-spin" size={14} />
                        Đang chờ nhận tiền. Trang sẽ tự cập nhật sau khi bạn
                        chuyển khoản, không cần tải lại.
                      </p>
                      <p className="mt-1">
                        Nội dung chuyển khoản:{" "}
                        <strong>{ketQuaDatBan.ma_dat_ban}</strong>
                      </p>

                      {ketQuaDatBan.thanh_toan ? (
                        <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-start">
                          {ketQuaDatBan.thanh_toan.ngan_hang && (
                            <img
                              src={
                                `https://img.vietqr.io/image/` +
                                `${encodeURIComponent(
                                  ketQuaDatBan.thanh_toan.ngan_hang
                                )}-${encodeURIComponent(
                                  ketQuaDatBan.thanh_toan.so_tai_khoan
                                )}-compact2.png` +
                                `?amount=${Number(ketQuaDatBan.tien_coc)}` +
                                `&addInfo=${encodeURIComponent(
                                  ketQuaDatBan.ma_dat_ban
                                )}` +
                                `&accountName=${encodeURIComponent(
                                  ketQuaDatBan.thanh_toan.chu_tai_khoan || ""
                                )}`
                              }
                              alt="Mã QR chuyển khoản đặt cọc"
                              className="w-full max-w-[260px] rounded-lg border border-amber-200 bg-white"
                              onError={(e) => {
                                e.currentTarget.style.display = "none";
                              }}
                            />
                          )}

                          <dl className="grid flex-1 gap-x-4 gap-y-1 sm:grid-cols-[110px_1fr]">
                            {ketQuaDatBan.thanh_toan.ngan_hang && (
                              <>
                                <dt>Ngân hàng</dt>
                                <dd className="font-semibold">
                                  {ketQuaDatBan.thanh_toan.ngan_hang}
                                </dd>
                              </>
                            )}
                            <dt>Số tài khoản</dt>
                            <dd className="break-all font-semibold">
                              {ketQuaDatBan.thanh_toan.so_tai_khoan}
                            </dd>
                            {ketQuaDatBan.thanh_toan.chu_tai_khoan && (
                              <>
                                <dt>Chủ tài khoản</dt>
                                <dd className="font-semibold">
                                  {ketQuaDatBan.thanh_toan.chu_tai_khoan}
                                </dd>
                              </>
                            )}
                            <dt>Số tiền</dt>
                            <dd className="font-semibold">
                              {formatTien(ketQuaDatBan.tien_coc)}
                            </dd>
                          </dl>
                        </div>
                      ) : (
                        <p className="mt-2">
                          Nhà hàng sẽ liên hệ hướng dẫn cách chuyển khoản qua
                          số {form.soDienThoai}.
                        </p>
                      )}
                    </div>
                  )}

                  <div className="mt-4 space-y-2 text-sm">
                    <p>
                      <strong>Số khách:</strong> {form.soKhach} người
                    </p>

                    <p>
                      <strong>Thời gian:</strong> {ngayHienThi} lúc {form.gio}
                    </p>

                    <p>
                      <strong>Khu vực:</strong> {tenKhuVuc}
                    </p>

                    <p>
                      <strong>Bàn:</strong>{" "}
                      {ketQuaDatBan?.ma_ban || "Nhà hàng sẽ sắp xếp"}
                    </p>

                    <p>
                      <strong>Ghi chú:</strong>{" "}
                      {form.ghiChu.trim() || "Không có ghi chú"}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={datBanMoi}
                    className="mt-6 rounded-lg border border-green-700 px-5 py-2.5 text-sm font-semibold transition hover:bg-green-100"
                  >
                    Đặt thêm bàn khác
                  </button>
                </div>
              </div>
            </section>
          )} */}

          {buoc < 5 && (
            <div className="sticky bottom-0 z-10 -mx-4 mt-6 flex items-center justify-between gap-3 border-t border-[#d9cdbd] bg-[#faf8f4]/95 px-4 py-4 backdrop-blur sm:mx-0 sm:px-0">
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
                  <span className="font-semibold">{tongSoLuong} món</span>
                  <span className="block font-bold text-[#8b2635]">
                    {formatTien(tongTien)}
                  </span>
                </span>
              ) : (
                <span className="text-sm text-gray-500">
                  Chưa chọn món
                </span>
              )}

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