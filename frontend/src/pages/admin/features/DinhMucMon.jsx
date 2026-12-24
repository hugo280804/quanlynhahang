import { useCallback, useEffect, useState } from "react";
import { api, fmt } from "../../../services/khoNguyenLieuService";
import LineItems from "./LineItems.jsx";

// ======================================================
// 1. COMPONENT ĐỊNH MỨC NGUYÊN LIỆU MÓN ĂN
// ======================================================
// Sử dụng trong trang món ăn: <DinhMucMon monId={id} />

export default function DinhMucMon({ monId }) {
  // ======================================================
  // 2. KHAI BÁO STATE
  // ======================================================

  // Thông tin món ăn, danh sách nguyên liệu và định mức
  const [m, setM] = useState(null);
  const [nl, setNl] = useState([]);
  const [rows, setRows] = useState(null);

  // Số phần cần chế biến và thông báo kết quả
  const [soPhan, setSoPhan] = useState(1);
  const [msg, setMsg] = useState(null);

  // ======================================================
  // 3. TẢI THÔNG TIN MÓN ĂN VÀ NGUYÊN LIỆU
  // ======================================================

  const load = useCallback(async () => {
    try {
      const [mon, list] = await Promise.all([
        api.get(`/mon-an/${monId}`),
        api.get("/nguyen-lieu"),
      ]);

      setM(mon);
      setNl(Array.isArray(list) ? list : []);
    } catch (e) {
      setMsg({ text: e.message, ok: false });
    }
  }, [monId]);

  // Tự động tải dữ liệu khi monId thay đổi
  useEffect(() => {
    load();
  }, [load]);

  // ======================================================
  // 4. HÀM THỰC HIỆN THAO TÁC VÀ HIỂN THỊ THÔNG BÁO
  // ======================================================

  const run = async (fn, ok) => {
    try {
      await fn();

      setMsg({ text: ok, ok: true });

      // Tải lại dữ liệu sau khi thao tác thành công
      await load();

      return true;
    } catch (e) {
      setMsg({ text: e.message, ok: false });
      return false;
    }
  };

  // ======================================================
  // 5. CẤU HÌNH STYLE DÙNG CHUNG
  // ======================================================

  const inputClass =
    "w-full rounded-lg border border-[#e5ddd2] bg-white px-3 py-2.5 text-sm text-[#5c4033] outline-none transition focus:border-[#a67c52] focus:ring-2 focus:ring-[#c8a97e]/20";

  const buttonClass =
    "inline-flex items-center justify-center rounded-lg px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50";

  // ======================================================
  // 6. HIỂN THỊ TRẠNG THÁI ĐANG TẢI DỮ LIỆU
  // ======================================================

  if (!m) {
    return (
      <div className="rounded-xl border border-[#eee5da] bg-white p-5">
        {msg ? (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
            {msg.text}
          </div>
        ) : (
          <div className="flex items-center gap-2 text-sm text-[#9a8068]">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#c8a97e] border-t-transparent" />
            Đang tải dữ liệu...
          </div>
        )}
      </div>
    );
  }

  // ======================================================
  // 7. TÍNH TOÁN THÔNG TIN ĐỊNH MỨC VÀ GIÁ VỐN
  // ======================================================

  // Danh sách định mức nguyên liệu của món ăn
  const dm = Array.isArray(m.dinh_muc) ? m.dinh_muc : [];

  // Giá vốn của một phần món ăn
  const giaVon = Math.round(Number(m.gia_von || 0));

  // Tính tỷ lệ lãi gộp dự kiến
  const lai = Number(m.gia)
    ? Math.round((1 - giaVon / Number(m.gia)) * 100)
    : 0;

  // ======================================================
  // 8. GIAO DIỆN CHÍNH
  // ======================================================

  return (
    <div className="space-y-5">
      {/* 8.1. THÔNG BÁO KẾT QUẢ THAO TÁC */}
      {msg && (
        <div
          className={`flex items-center justify-between rounded-xl border px-4 py-3 text-sm ${
            msg.ok
              ? "border-green-200 bg-green-50 text-green-700"
              : "border-red-200 bg-red-50 text-red-600"
          }`}
        >
          <span>{msg.text}</span>

          <button
            type="button"
            onClick={() => setMsg(null)}
            className="ml-3 font-bold opacity-70 hover:opacity-100"
          >
            ✕
          </button>
        </div>
      )}

      {/* 8.2. THÔNG TIN GIÁ VỐN VÀ LÃI GỘP */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-[#eee5da] bg-white p-4 shadow-sm">
          <p className="text-sm text-[#9a8068]">Giá vốn / phần</p>

          <p className="mt-2 text-xl font-bold text-[#5c4033]">
            {fmt(giaVon)}đ
          </p>
        </div>

        <div className="rounded-xl border border-[#eee5da] bg-white p-4 shadow-sm">
          <p className="text-sm text-[#9a8068]">Lãi gộp dự kiến</p>

          <p className="mt-2 text-xl font-bold text-[#a67c52]">
            {lai}%
          </p>
        </div>
      </div>

      {/* ================================================== */}
      {/* 9. CHỈNH SỬA ĐỊNH MỨC NGUYÊN LIỆU */}
      {/* ================================================== */}

      {rows !== null ? (
        <div className="space-y-4 rounded-xl border border-[#eee5da] bg-white p-4 shadow-sm sm:p-5">
          {/* 9.1. TIÊU ĐỀ VÀ MÔ TẢ */}
          <div>
            <h3 className="text-base font-bold text-[#5c4033]">
              Chỉnh sửa định mức nguyên liệu
            </h3>

            <p className="mt-1 text-sm text-[#9a8068]">
              Khai báo lượng nguyên liệu cần dùng cho một phần món ăn.
            </p>
          </div>

          {/* 9.2. DANH SÁCH NGUYÊN LIỆU CẦN CHỈNH SỬA */}
          <LineItems
            nl={nl}
            items={rows}
            onChange={setRows}
          />

          {/* 9.3. NÚT HỦY VÀ LƯU ĐỊNH MỨC */}
          <div className="flex flex-wrap justify-end gap-2 border-t border-[#eee5da] pt-4">
            <button
              type="button"
              onClick={() => setRows(null)}
              className={`${buttonClass} border border-[#e5ddd2] bg-white text-[#79583c] hover:bg-[#f5f1ea]`}
            >
              Hủy
            </button>

            <button
              type="button"
              disabled={!rows.length}
              onClick={async () => {
                if (
                  await run(
                    () =>
                      api.put(`/mon-an/${monId}/dinh-muc`, {
                        items: rows,
                      }),
                    "Đã lưu định mức"
                  )
                ) {
                  setRows(null);
                }
              }}
              className={`${buttonClass} bg-[#5c4033] text-white hover:bg-[#79583c]`}
            >
              Lưu định mức
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* ================================================== */}
          {/* 10. DANH SÁCH ĐỊNH MỨC NGUYÊN LIỆU */}
          {/* ================================================== */}

          <div className="overflow-hidden rounded-xl border border-[#eee5da] bg-white shadow-sm">
            {/* 10.1. TIÊU ĐỀ BẢNG */}
            <div className="border-b border-[#eee5da] px-4 py-4">
              <h3 className="font-bold text-[#5c4033]">
                Định mức nguyên liệu
              </h3>

              <p className="mt-1 text-xs text-[#9a8068]">
                Nguyên liệu cần sử dụng để chế biến một phần.
              </p>
            </div>

            {/* 10.2. BẢNG CHI TIẾT ĐỊNH MỨC */}
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-sm">
                <thead>
                  <tr className="bg-[#f5f1ea] text-left text-[#79583c]">
                    <th className="px-4 py-3 font-semibold">
                      Nguyên liệu
                    </th>

                    <th className="px-4 py-3 text-right font-semibold">
                      Định mức / phần
                    </th>

                    <th className="px-4 py-3 text-right font-semibold">
                      Tồn kho
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#eee5da]">
                  {dm.map((d) => {
                    // Kiểm tra lượng tồn kho có thấp hơn định mức hay không
                    const low =
                      Number(d.so_luong_ton) < Number(d.so_luong);

                    return (
                      <tr
                        key={d.nguyen_lieu_id}
                        className="transition hover:bg-[#fffaf3]"
                      >
                        <td className="px-4 py-3 font-medium text-[#5c4033]">
                          {d.nguyen_lieu_ten}
                        </td>

                        <td className="px-4 py-3 text-right text-[#79583c]">
                          {Number(d.so_luong)} {d.don_vi}
                        </td>

                        <td
                          className={`px-4 py-3 text-right font-semibold ${
                            low ? "text-red-600" : "text-green-700"
                          }`}
                        >
                          {Number(d.so_luong_ton)}
                        </td>
                      </tr>
                    );
                  })}

                  {/* Hiển thị khi món ăn chưa khai báo định mức */}
                  {!dm.length && (
                    <tr>
                      <td
                        colSpan="3"
                        className="px-4 py-8 text-center text-sm text-[#9a8068]"
                      >
                        Chưa có định mức nguyên liệu.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* 10.3. TRẠNG THÁI TỒN KHO VÀ NÚT SỬA ĐỊNH MỨC */}
            <div className="flex flex-col justify-between gap-3 border-t border-[#eee5da] bg-[#fffaf3] p-4 sm:flex-row sm:items-center">
              <span
                className={`text-sm font-semibold ${
                  m.so_phan_lam_duoc > 0
                    ? "text-green-700"
                    : "text-red-600"
                }`}
              >
                {m.so_phan_lam_duoc > 0
                  ? `Có thể chế biến ${m.so_phan_lam_duoc} phần`
                  : "Chưa đủ nguyên liệu để chế biến"}
              </span>

              <button
                type="button"
                onClick={() =>
                  setRows(
                    dm.map((d) => ({
                      nguyen_lieu_id: d.nguyen_lieu_id,
                      so_luong: Number(d.so_luong),
                    }))
                  )
                }
                className={`${buttonClass} border border-[#c8a97e] bg-white text-[#79583c] hover:bg-[#f5f1ea]`}
              >
                ✎ Sửa định mức
              </button>
            </div>
          </div>

          {/* ================================================== */}
          {/* 11. CHẾ BIẾN MÓN ĂN VÀ TRỪ NGUYÊN LIỆU */}
          {/* ================================================== */}

          <div className="space-y-4 rounded-xl border border-[#eee5da] bg-white p-4 shadow-sm sm:p-5">
            {/* 11.1. TIÊU ĐỀ VÀ MÔ TẢ */}
            <div>
              <h3 className="font-bold text-[#5c4033]">
                Chế biến món ăn
              </h3>

              <p className="mt-1 text-sm text-[#9a8068]">
                Nhập số phần cần chế biến. Hệ thống sẽ tự động trừ nguyên liệu trong kho.
              </p>
            </div>

            {/* 11.2. NHẬP SỐ PHẦN VÀ THỰC HIỆN CHẾ BIẾN */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="w-full sm:max-w-36">
                <label className="mb-1.5 block text-sm font-medium text-[#79583c]">
                  Số phần chế biến
                </label>

                <input
                  type="number"
                  min="1"
                  step="1"
                  value={soPhan}
                  onChange={(e) => setSoPhan(e.target.value)}
                  className={inputClass}
                />
              </div>

              <button
                type="button"
                disabled={
                  !m.so_phan_lam_duoc ||
                  Number(soPhan) < 1 ||
                  !Number.isInteger(Number(soPhan)) ||
                  Number(soPhan) > Number(m.so_phan_lam_duoc)
                }
                onClick={() =>
                  run(
                    () =>
                      api.post(`/mon-an/${monId}/che-bien`, {
                        so_phan: Number(soPhan),
                      }),
                    `Đã trừ kho ${soPhan} phần ${m.ten}`
                  )
                }
                className={`${buttonClass} bg-[#5c4033] text-white hover:bg-[#79583c]`}
              >
                Chế biến và trừ kho
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}