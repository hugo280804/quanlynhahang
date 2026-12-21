import { useCallback, useEffect, useState } from "react";

const KHOA = "gio_mon_dat_ban";
const SU_KIEN = "gio-mon-cap-nhat";

export const docGioMon = () => {
  try {
    const data = JSON.parse(localStorage.getItem(KHOA) || "{}");
    return data && typeof data === "object" && !Array.isArray(data)
      ? data
      : {};
  } catch {
    return {};
  }
};

export const luuGioMon = (gio) => {
  try {
    if (!gio || Object.keys(gio).length === 0) {
      localStorage.removeItem(KHOA);
    } else {
      localStorage.setItem(KHOA, JSON.stringify(gio));
    }

    window.dispatchEvent(new Event(SU_KIEN));
  } catch {
    // Bỏ qua nếu storage không khả dụng.
  }
};

// Hook dùng cho trang Thực đơn.
export function useGioMon() {
  const [gio, setGio] = useState(docGioMon);

  useEffect(() => {
    const dongBo = () => setGio(docGioMon());

    window.addEventListener(SU_KIEN, dongBo);
    window.addEventListener("storage", dongBo);

    return () => {
      window.removeEventListener(SU_KIEN, dongBo);
      window.removeEventListener("storage", dongBo);
    };
  }, []);

  // item: { id, ten, gia, hinh_anh }, loai: "mon_an" | "combo"
  const doiSoLuong = useCallback((item, loai, thayDoi) => {
    const hienTai = docGioMon();
    const id = Number(item.id);
    const key = `${loai}-${id}`;

    const soLuongMoi = Math.max(
      0,
      (hienTai[key]?.so_luong || 0) + thayDoi
    );

    if (soLuongMoi === 0) {
      delete hienTai[key];
    } else {
      hienTai[key] = {
        id,
        loai,
        ten: item.ten,
        gia: Number(item.gia || 0),
        hinh_anh: item.hinh_anh || "",
        so_luong: soLuongMoi,
      };
    }

    luuGioMon(hienTai);
  }, []);

  const tongSoLuong = Object.values(gio).reduce(
    (tong, item) => tong + item.so_luong,
    0
  );

  const tongTien = Object.values(gio).reduce(
    (tong, item) => tong + Number(item.gia || 0) * item.so_luong,
    0
  );

  return { gio, doiSoLuong, tongSoLuong, tongTien };
}