
import { Routes, Route, Navigate } from "react-router-dom";
import QrGoiMon from "./pages/qr/QrGoiMon";
import AdminLayout from "./layouts/AdminLayout";
import StaffLayout from "./layouts/StaffLayout";

import BanAn from "./pages/admin/features/BanAn";
import MonAn from "./pages/admin/features/MonAn";
import Combo from "./pages/admin/features/Combo";
import KhuyenMai from "./pages/admin/features/KhuyenMai";
import NguyenLieu from './pages/admin/features/NguyenLieu.jsx';
import NhapKho from './pages/admin/features/NhapKho.jsx';
import XuatKho from './pages/admin/features/XuatKho.jsx';
import DonHang from './pages/admin/features/DonHang.jsx';
import NhanVien from './pages/admin/features/NhanVien.jsx';
import DatBanAdmin from './pages/admin/features/DatBan.jsx';
import ProtectedAdminRoute from "./components/ProtectedAdminRoute";
import ThongKe from "./pages/admin/features/ThongKe";
import CaiDat from "./pages/admin/features/CaiDat/index.jsx";
import Dashboard from "./pages/admin/features/Dashboard";
import KhachHang from "./pages/admin/features/KhachHang";

import LoginNhanVien from "./pages/staff/LoginNhanVien";
import GoiMon from "./pages/staff/GoiMon";
import QuanLyDonHang from "./pages/staff/QuanLyDonHang";
import QuanLyDonDat from "./pages/staff/QuanLyDonDat";
import TachGopBan from "./pages/staff/TachGopBan";
import ThanhToan from "./pages/staff/ThanhToan/index.jsx";


import GiaoDienBep from "./pages/kitchen/GiaoDienBep";
import HoSoBep from "./pages/kitchen/HoSoBep";
import ProtectedStaffRoute from "./components/ProtectedStaffRoute";

// Website khách hàng
import UserLayout from "./pages/user/layouts/UserLayout";
import TrangChu from "./pages/user/TrangChu";
import ThucDon from "./pages/user/ThucDon";
import ChiTietMonAn from "./pages/user/ChiTietMonAn";
import DatBan from "./pages/user/DatBan";
import GioiThieu from "./pages/user/GioiThieu";
import LienHe from "./pages/user/LienHe";
import Khuyenmai from "./pages/user/KhuyenMai";
import DangNhap from "./pages/user/DangNhap";
import DangKy from "./pages/user/DangKy";
import QuenMatKhau from "./pages/user/QuenMatKhau";
import TaiKhoan from "./pages/user/TaiKhoan";
import BaoVeTaiKhoan from "./pages/user/BaoVeTaiKhoan";
import LichSuDatBan from "./pages/user/LichSuDatBan";
import TraCuuDatBan from "./pages/user/TraCuuDatBan";

export default function App() {
  return (
    <Routes>
      {/* Khách gọi món bằng QR - không cần đăng nhập */}
      <Route path="/qr/:token" element={<QrGoiMon />} />
      {/* Website khách hàng */}
      <Route element={<UserLayout />}>
        <Route path="/" element={<TrangChu />} />
        <Route path="/thuc-don" element={<ThucDon />} />
        <Route
          path="/mon-an/:id"
          element={<ChiTietMonAn />}
        />
        <Route path="/dat-ban" element={<DatBan />} />
        <Route path="/gioi-thieu" element={<GioiThieu />} />
        <Route path="/lien-he" element={<LienHe />} />
        <Route path="/khuyen-mai" element={<Khuyenmai />} />
        <Route path="/dang-nhap" element={<DangNhap />} />
        <Route path="/dang-ky" element={<DangKy />} />
        <Route path="/quen-mat-khau" element={<QuenMatKhau />} />
        <Route path="/tai-khoan" element={<TaiKhoan />} />
        <Route path="/bao-ve-tai-khoan" element={<BaoVeTaiKhoan />} />
        <Route path="/lich-su-dat-ban" element={<LichSuDatBan />}/>
        <Route
          path="/tra-cuu-dat-ban"
          element={<TraCuuDatBan />}
        />
      </Route>

      {/* Đăng nhập nhân viên */}
      <Route
        path="/login-nhan-vien"
        element={<LoginNhanVien />}
      />

      {/* Khu vực quản trị */}
    
      {/* Khu vực quản trị - Chỉ ADMIN */}
      <Route element={<ProtectedAdminRoute />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<h2>Xin chào Admin</h2>} />
          <Route path="features/Dashboard" element={<Dashboard />} />
          <Route path="features/banan" element={<BanAn />} />
          <Route path="features/monan" element={<MonAn />} />
          <Route path="features/combo" element={<Combo />} />
          <Route path="features/khuyenmai" element={<KhuyenMai />} />
          <Route path="features/donhang" element={<DonHang />} />

          <Route path="features/khonguyenlieu" element={<NguyenLieu />} />
          <Route path="features/nhapkho" element={<NhapKho />} />
          <Route path="features/xuatkho" element={<XuatKho />} />

        <Route path="features/khachhang" element={<KhachHang />} />
          <Route path="features/nhanvien" element={<NhanVien />} />
          <Route path="features/datban" element={<DatBanAdmin />} />
          <Route path="features/thongke" element={<ThongKe />} />
          <Route path="features/caidat" element={<CaiDat />} />
        </Route>
      </Route>


      {/* Giao diện bếp */}
      <Route element={<ProtectedStaffRoute />}>
        <Route path="/kitchen" element={<GiaoDienBep />} />
        <Route path="/kitchen/ho-so" element={<HoSoBep />} />
      </Route>

      {/* Khu vực nhân viên */}
      <Route element={<ProtectedStaffRoute />}>
        <Route path="/staff" element={<StaffLayout />}>
          <Route
            index
            element={<Navigate to="goimon" replace />}
          />
          <Route path="goimon" element={<GoiMon />} />
          <Route
            path="dondat"
            element={<QuanLyDonDat />}
          />
          <Route
            path="donhang"
            element={<QuanLyDonHang />}
          />
          <Route
            path="tachgopban"
            element={<TachGopBan />}
          />
          <Route
            path="thanhtoan"
            element={<ThanhToan />}
          />
        </Route>
      </Route>

      {/* Đường dẫn không tồn tại */}
      <Route
        path="*"
        element={<Navigate to="/" replace />}
      />
    </Routes>
  );
}
