import { FiPlus, FiTrash2, FiCalendar, FiPackage } from "react-icons/fi";

export default function LineItems({
  nl = [],
  items = [],
  onChange = () => {},
  withPrice = false,
  withExpiry = false,
}) {
  const list = Array.isArray(nl) ? nl : [];
  const rows = Array.isArray(items) ? items : [];

  // Cập nhật một dòng
  const set = (i, patch) => {
    onChange(
      rows.map((it, idx) =>
        idx === i ? { ...it, ...patch } : it
      )
    );
  };

  // Xóa dòng
  const remove = (i) => {
    onChange(rows.filter((_, idx) => idx !== i));
  };

  // Thêm dòng
  const add = () => {
    if (!list.length) return;

    const used = rows.map((r) => Number(r.nguyen_lieu_id));

    const next =
      list.find((n) => !used.includes(Number(n.id))) || list[0];

    onChange([
      ...rows,
      {
        nguyen_lieu_id: next.id,
        so_luong: 1,
        don_gia: 0,
        so_lo: "",
        ngay_san_xuat: "",
        han_su_dung: "",
      },
    ]);
  };

  const inputClass =
    "w-full min-w-0 rounded-lg border border-[#e5ddd2] bg-white px-3 py-2.5 text-sm text-[#5c4033] outline-none transition placeholder:text-[#b6a697] focus:border-[#a67c52] focus:ring-2 focus:ring-[#c8a97e]/20";

  const labelClass =
    "mb-1.5 block text-xs font-semibold text-[#806b57]";

  return (
    <div className="space-y-3">
      {/* DANH SÁCH NGUYÊN LIỆU */}
      {rows.map((it, i) => {
        const unit =
          list.find(
            (n) => Number(n.id) === Number(it.nguyen_lieu_id)
          )?.don_vi || "";

        return (
          <div
            key={i}
            className="rounded-xl border border-[#eee5da] bg-[#fffaf3] p-3 sm:p-4"
          >
            {/* DÒNG CHÍNH */}
            <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-12">
              {/* Tên nguyên liệu */}
              <div className="sm:col-span-4">
                <label className={labelClass}>
                  Nguyên liệu
                </label>

                <select
                  value={it.nguyen_lieu_id ?? ""}
                  onChange={(e) =>
                    set(i, {
                      nguyen_lieu_id: Number(e.target.value),
                    })
                  }
                  required
                  className={inputClass}
                >
                  {list.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.ten}
                    </option>
                  ))}
                </select>
              </div>

              {/* Số lượng */}
              <div className="sm:col-span-3">
                <label className={labelClass}>
                  Số lượng
                </label>

                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="0.001"
                    step="0.001"
                    required
                    placeholder="Số lượng"
                    value={it.so_luong ?? ""}
                    onChange={(e) =>
                      set(i, { so_luong: e.target.value })
                    }
                    className={inputClass}
                  />

                  <span className="min-w-8 text-sm text-[#8b735e]">
                    {unit}
                  </span>
                </div>
              </div>

              {/* Đơn giá */}
              {withPrice && (
                <div className="sm:col-span-4">
                  <label className={labelClass}>
                    Đơn giá (VNĐ)
                  </label>

                  <input
                    type="number"
                    min="0"
                    step="100"
                    required
                    placeholder="Nhập đơn giá"
                    value={it.don_gia ?? ""}
                    onChange={(e) =>
                      set(i, { don_gia: e.target.value })
                    }
                    className={inputClass}
                  />
                </div>
              )}

              {/* Xóa dòng */}
              <div
                className={`flex justify-end ${
                  withPrice ? "sm:col-span-1" : "sm:col-span-5"
                }`}
              >
                <button
                  type="button"
                  onClick={() => remove(i)}
                  aria-label="Xóa dòng nguyên liệu"
                  title="Xóa dòng"
                  className="flex h-10 w-10 items-center justify-center rounded-lg border border-transparent text-red-500 transition hover:border-red-100 hover:bg-red-50 hover:text-red-700"
                >
                  <FiTrash2 />
                </button>
              </div>
            </div>

            {/* THÔNG TIN LÔ NGUYÊN LIỆU */}
            {withExpiry && (
              <div className="mt-4 border-t border-[#eadfce] pt-4">
                <div className="mb-3 flex items-center gap-2">
                  <div className="rounded-lg bg-[#f2e8d9] p-2 text-[#a67c52]">
                    <FiPackage />
                  </div>

                  <div>
                    <p className="text-sm font-bold text-[#5c4033]">
                      Thông tin lô nguyên liệu
                    </p>

                    <p className="text-xs text-[#927b69]">
                      Nhập thông tin để theo dõi hạn sử dụng.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  {/* Số lô */}
                  <div>
                    <label className={labelClass}>
                      Số lô
                    </label>

                    <input
                      type="text"
                      maxLength={50}
                      placeholder="Ví dụ: LOT001"
                      value={it.so_lo ?? ""}
                      onChange={(e) =>
                        set(i, { so_lo: e.target.value })
                      }
                      className={inputClass}
                    />
                  </div>

                  {/* Ngày sản xuất */}
                  <div>
                    <label className={labelClass}>
                      Ngày sản xuất
                    </label>

                    <div className="relative">
                      <input
                        type="date"
                        value={it.ngay_san_xuat ?? ""}
                        max={it.han_su_dung || undefined}
                        onChange={(e) =>
                          set(i, {
                            ngay_san_xuat: e.target.value,
                          })
                        }
                        className={inputClass}
                      />

                      <FiCalendar className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#a67c52]" />
                    </div>
                  </div>

                  {/* Hạn sử dụng */}
                  <div>
                    <label className={labelClass}>
                      Hạn sử dụng
                      <span className="ml-1 text-red-500">*</span>
                    </label>

                    <div className="relative">
                      <input
                        type="date"
                        required
                        min={it.ngay_san_xuat || undefined}
                        value={it.han_su_dung ?? ""}
                        onChange={(e) =>
                          set(i, {
                            han_su_dung: e.target.value,
                          })
                        }
                        className={inputClass}
                      />

                      <FiCalendar className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#a67c52]" />
                    </div>
                  </div>
                </div>

                {/* Cảnh báo ngày */}
                {it.ngay_san_xuat &&
                  it.han_su_dung &&
                  it.han_su_dung <= it.ngay_san_xuat && (
                    <p className="mt-2 flex items-center gap-2 text-xs font-medium text-red-600">
                      <FiCalendar />
                      Hạn sử dụng phải sau ngày sản xuất.
                    </p>
                  )}
              </div>
            )}
          </div>
        );
      })}

      {/* NÚT THÊM DÒNG */}
      <button
        type="button"
        onClick={add}
        disabled={!list.length}
        className="inline-flex items-center gap-2 rounded-lg border border-[#c8a97e] bg-[#fffaf3] px-4 py-2.5 text-sm font-semibold text-[#79583c] transition hover:bg-[#f5ecdf] disabled:cursor-not-allowed disabled:opacity-50"
      >
        <FiPlus className="text-base" />
        Thêm dòng nguyên liệu
      </button>

      {/* CHƯA CÓ NGUYÊN LIỆU */}
      {!list.length && (
        <div className="rounded-lg border border-dashed border-[#e5ddd2] bg-[#fffaf3] px-4 py-3">
          <p className="text-sm text-[#9a8068]">
            Chưa có nguyên liệu. Vui lòng thêm nguyên liệu trước.
          </p>
        </div>
      )}
    </div>
  );
}
