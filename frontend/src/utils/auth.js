
export function logout() {
  sessionStorage.removeItem("token");
  sessionStorage.removeItem("nhan_vien_id");
  sessionStorage.removeItem("nhan_vien");

  window.location.replace("/login-nhan-vien");
}
