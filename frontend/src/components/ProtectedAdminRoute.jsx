
import { Navigate, Outlet } from "react-router-dom";

const getRedirectPath = (vaiTro) => {
  switch (vaiTro) {
    case "ADMIN":
      return "/admin/features/Dashboard";
    case "PHUC_VU":
      return "/staff/goimon";
    case "BEP":
      return "/kitchen";
    default:
      return "/login-nhan-vien";
  }
};

export default function ProtectedAdminRoute() {
  const token = sessionStorage.getItem("token");

  let nhanVien = null;

  try {
    nhanVien = JSON.parse(
      sessionStorage.getItem("nhan_vien") || "null"
    );
  } catch {
    nhanVien = null;
  }

  // Chưa đăng nhập
  if (!token || !nhanVien) {
    return (
      <Navigate
        to="/login-nhan-vien"
        replace
      />
    );
  }

  // Chỉ ADMIN được vào trang quản trị
  if (nhanVien.vai_tro !== "ADMIN") {
    return (
      <Navigate
        to={getRedirectPath(nhanVien.vai_tro)}
        replace
      />
    );
  }

  return <Outlet />;
}
