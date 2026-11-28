
import { Navigate, Outlet, useLocation } from "react-router-dom";

export default function ProtectedStaffRoute() {
  const location = useLocation();
  const token = sessionStorage.getItem("token");

  let nhanVien = null;

  try {
    nhanVien = JSON.parse(
      sessionStorage.getItem("nhan_vien") || "null"
    );
  } catch {
    nhanVien = null;
  }

  // Chưa đăng nhập hoặc thiếu thông tin nhân viên
  if (!token || !nhanVien?.id || !nhanVien?.vai_tro) {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("nhan_vien");
    sessionStorage.removeItem("nhan_vien_id");

    return (
      <Navigate
        to="/login-nhan-vien"
        replace
        state={{ from: location }}
      />
    );
  }

  // Tài khoản quản trị về khu vực Admin
  if (nhanVien.vai_tro === "ADMIN") {
    return <Navigate to="/admin" replace />;
  }

  // Cho phép nhân viên phục vụ và nhân viên bếp
  if (
    nhanVien.vai_tro === "PHUC_VU" ||
    nhanVien.vai_tro === "BEP"
  ) {
    return <Outlet />;
  }

  // Vai trò không hợp lệ
  sessionStorage.removeItem("token");
  sessionStorage.removeItem("nhan_vien");
  sessionStorage.removeItem("nhan_vien_id");

  return <Navigate to="/login-nhan-vien" replace />;
}
