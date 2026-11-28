import { useCallback, useEffect, useState } from "react";
import { api } from "../../../services/khoNguyenLieuService";

const toArray = (r) =>
  r.status === "fulfilled" && Array.isArray(r.value) ? r.value : [];

// Tải dữ liệu dùng chung cho các trang kho (tự gọi API, không cần props)
export function useKho() {
  const [data, setData] = useState({ nl: [], ncc: [], mon: [] });
  const [toast, setToast] = useState(null);

  const notify = useCallback((text, ok = true) => {
    setToast({ text, ok });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const reload = useCallback(async () => {
    const [nl, ncc, mon] = await Promise.allSettled([
      api.get("/nguyen-lieu"),
      api.get("/nha-cung-cap"),
      api.get("/mon-an"),
    ]);
    setData({ nl: toArray(nl), ncc: toArray(ncc), mon: toArray(mon) });
    if (nl.status === "rejected") notify(nl.reason.message, false);
  }, [notify]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { ...data, reload, notify, toast };
}

export function Toast({ toast }) {
  return toast ? (
    <div className={`toast ${toast.ok ? "" : "err"}`}>{toast.text}</div>
  ) : null;
}
