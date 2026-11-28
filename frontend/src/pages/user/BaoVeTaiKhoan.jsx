import { Navigate, Outlet, useLocation } from "react-router-dom";

export default function BaoVeTaiKhoan() {
  const location = useLocation();
  const token = sessionStorage.getItem("token_khach_hang");

  if (!token) {
    return (
      <Navigate
        to="/dang-nhap"
        replace
        state={{ from: location.pathname }}
      />
    );
  }

  return <Outlet />;
}