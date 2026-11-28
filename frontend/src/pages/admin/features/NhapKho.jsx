import { useCallback, useEffect, useMemo, useState } from "react";
import {
  FiAlertCircle,
  FiCheck,
  FiChevronDown,
  FiCopy,
  FiPlus,
  FiRefreshCw,
  FiSearch,
  FiTrash2,
} from "react-icons/fi";

import { api, fmt } from "../../../services/khoNguyenLieuService";
import { useKho, Toast } from "./useKho.jsx";
import KhoNav from "./KhoNav.jsx";

/* ---------- Tiện ích ngày ---------- */
const pad = (n) => String(n).padStart(2, "0");
const toYMD = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

const toDateInput = (value) => {
  if (!value) return "";
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? "" : toYMD(value);
  const m = String(value).trim().match(/^(\d{4}-\d{2}-\d{2})/);
  return m ? m[1] : "";
};

const isValidDate = (v) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v || "")) return false;
  const [y, m, d] = v.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
};

const formatDate = (value) => {
  const v = toDateInput(value);
  if (!isValidDate(v)) return "—";
  const [y, m, d] = v.split("-");
  return `${d}/${m}/${y}`;
};

const addDays = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return toYMD(d);
};

const expiryStatus = (value) => {
  const v = toDateInput(value);
  if (!isValidDate(v)) return "unknown";
  const days = Math.round(
    (Date.parse(`${v}T00:00:00Z`) - Date.parse(`${toYMD(new Date())}T00:00:00Z`)) / 86400000
  );
  if (days < 0) return "expired";
  if (days <= 7) return "soon";
  return "ok";
};

const STATUS_UI = {
  expired: { text: "Đã hết hạn", cls: "text-red-600" },
  soon: { text: "Sắp hết hạn", cls: "text-amber-600" },
  ok: { text: "Còn hạn", cls: "text-emerald-700" },
  unknown: { text: "", cls: "" },
};

const QUICK_EXPIRY = [
  { label: "+7 ngày", days: 7 },
  { label: "+30 ngày", days: 30 },
  { label: "+3 tháng", days: 90 },
  { label: "+6 tháng", days: 180 },
  { label: "+1 năm", days: 365 },
];

const newRow = () => ({
  key: Math.random().toString(36).slice(2),
  nguyen_lieu_id: "",
  so_luong: "",
  don_gia: "",
  han_su_dung: "",
  so_lo: "",
  ngay_san_xuat: "",
  showMore: false,
  priceAuto: false,
});

/* ---------- Lưu nháp + nhận danh sách từ trang Nguyên liệu ---------- */
const DRAFT_KEY = "nhapkho_draft";
const PREFILL_KEY = "nhapkho_prefill";

const readJSON = (key) => {
  try {
    const v = localStorage.getItem(key);
    return v ? JSON.parse(v) : null;
  } catch {
    return null;
  }
};
const removeKey = (key) => {
  try { localStorage.removeItem(key); } catch { /* bỏ qua */ }
};

function loadInitial() {
  // 1) Danh sách "cần nhập thêm" từ trang Nguyên liệu
  const prefill = readJSON(PREFILL_KEY);
  if (Array.isArray(prefill) && prefill.length) {
    removeKey(PREFILL_KEY);
    return {
      rows: prefill.map((p) => ({
        ...newRow(),
        nguyen_lieu_id: String(p.nguyen_lieu_id),
        so_luong: String(p.so_luong ?? ""),
      })),
      nccId: "",
      ghiChu: "",
      notice: "Đã điền sẵn các nguyên liệu sắp hết. Kiểm tra số lượng và nhập hạn sử dụng.",
    };
  }
  // 2) Bản nháp đang gõ dở
  const draft = readJSON(DRAFT_KEY);
  if (draft && Array.isArray(draft.rows) && draft.rows.length) {
    return {
      rows: draft.rows.map((r) => ({ ...newRow(), ...r })),
      nccId: draft.nccId || "",
      ghiChu: draft.ghiChu || "",
      notice: "Đã khôi phục bản nháp lần trước.",
    };
  }
  return { rows: [newRow()], nccId: "", ghiChu: "", notice: "" };
}

const inputCls =
  "w-full rounded-xl border border-[#dfd2c2] bg-white px-3.5 py-2.5 text-sm text-[#5c4033] outline-none transition placeholder:text-[#b6a697] focus:border-[#a67c52] focus:ring-2 focus:ring-[#c8a97e]/30";

/* ---------- Một dòng nguyên liệu ---------- */
function Row({ row, index, nl, error, canRemove, onChange, onRemove }) {
  const unit = nl.find((x) => String(x.id) === String(row.nguyen_lieu_id))?.don_vi;
  const total = Number(row.so_luong || 0) * Number(row.don_gia || 0);
  const set = (patch) => onChange({ ...row, ...patch });

  return (
    <div className={`rounded-xl border p-4 ${error ? "border-red-300 bg-red-50/40" : "border-[#eee4d7] bg-white"}`}>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
        <div className="md:col-span-5">
          <label className="mb-1 block text-xs font-semibold text-[#765640]">Nguyên liệu</label>
          <select
            value={row.nguyen_lieu_id}
            onChange={(e) => {
              const id = e.target.value;
              const found = nl.find((x) => String(x.id) === String(id));
              const patch = { nguyen_lieu_id: id };
              // gợi ý giá nhập gần nhất, không ghi đè giá người dùng đã tự gõ
              if (found?.gia_nhap && (!row.don_gia || row.priceAuto)) {
                patch.don_gia = String(Number(found.gia_nhap));
                patch.priceAuto = true;
              }
              set(patch);
            }}
            className={inputCls}
          >
            <option value="">— Chọn nguyên liệu —</option>
            {nl.map((x) => (
              <option key={x.id} value={x.id}>{x.ten}</option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <label className="mb-1 block text-xs font-semibold text-[#765640]">
            Số lượng {unit && <span className="font-normal text-[#927b69]">({unit})</span>}
          </label>
          <input
            type="number" min="0" step="any" inputMode="decimal"
            value={row.so_luong}
            onChange={(e) => set({ so_luong: e.target.value })}
            placeholder="0"
            className={inputCls}
          />
        </div>

        <div className="md:col-span-2">
          <label className="mb-1 block text-xs font-semibold text-[#765640]">
            Đơn giá {unit && <span className="font-normal text-[#927b69]">(đ/{unit})</span>}
          </label>
          <input
            type="number" min="0" step="any" inputMode="decimal"
            value={row.don_gia}
            onChange={(e) => set({ don_gia: e.target.value, priceAuto: false })}
            placeholder="0"
            className={inputCls}
          />
          {row.priceAuto && (
            <p className="mt-1 text-xs text-[#927b69]">Giá nhập gần nhất, sửa nếu đã đổi.</p>
          )}
        </div>

        <div className="md:col-span-3">
          <label className="mb-1 block text-xs font-semibold text-[#765640]">Hạn sử dụng</label>
          <input
            type="date"
            value={row.han_su_dung}
            onChange={(e) => set({ han_su_dung: e.target.value })}
            className={inputCls}
          />
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="text-xs text-[#927b69]">Hạn nhanh:</span>
        {QUICK_EXPIRY.map((q) => (
          <button
            key={q.days} type="button"
            onClick={() => set({ han_su_dung: addDays(q.days) })}
            className="rounded-full border border-[#e6dbce] bg-[#fffaf3] px-2.5 py-1 text-xs font-medium text-[#765640] hover:bg-[#f5eee3]"
          >
            {q.label}
          </button>
        ))}
      </div>

      {row.showMore && (
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#765640]">Số lô (tuỳ chọn)</label>
            <input
              value={row.so_lo}
              onChange={(e) => set({ so_lo: e.target.value })}
              placeholder="VD: LO-2411-01"
              className={inputCls}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#765640]">Ngày sản xuất (tuỳ chọn)</label>
            <input
              type="date"
              value={row.ngay_san_xuat}
              onChange={(e) => set({ ngay_san_xuat: e.target.value })}
              className={inputCls}
            />
          </div>
        </div>
      )}

      <div className="mt-3 flex items-center justify-between border-t border-[#f0e8dd] pt-3">
        <button
          type="button"
          onClick={() => set({ showMore: !row.showMore })}
          className="text-xs font-semibold text-[#8b6748] hover:underline"
        >
          {row.showMore ? "Ẩn số lô / ngày sản xuất" : "+ Thêm số lô / ngày sản xuất"}
        </button>

        <div className="flex items-center gap-3">
          <span className="text-sm text-[#927b69]">
            Thành tiền: <strong className="text-[#8b5e35]">{fmt(total)}đ</strong>
          </span>
          {canRemove && (
            <button
              type="button" onClick={onRemove}
              title={`Xoá dòng ${index + 1}`}
              className="rounded-lg p-2 text-[#b66c5e] hover:bg-red-50"
            >
              <FiTrash2 size={16} />
            </button>
          )}
        </div>
      </div>

      {error && (
        <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-red-600">
          <FiAlertCircle /> {error}
        </p>
      )}
    </div>
  );
}

/* ---------- Trang chính ---------- */
export default function NhapKho() {
  const { nl = [], ncc = [], reload, notify, toast } = useKho();

  const [tab, setTab] = useState("tao");
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [openId, setOpenId] = useState(null);

  const [init] = useState(loadInitial);
  const [nccId, setNccId] = useState(init.nccId);
  const [ghiChu, setGhiChu] = useState(init.ghiChu);
  const [rows, setRows] = useState(init.rows);
  const [notice, setNotice] = useState(init.notice);
  const [errors, setErrors] = useState({});

  const loadList = useCallback(async () => {
    try {
      setLoading(true);
      const data = await api.get("/phieu-nhap");
      setList(Array.isArray(data) ? data : []);
    } catch (e) {
      notify(e.message || "Không thể tải phiếu nhập", false);
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => { loadList(); }, [loadList]);

  // Danh sách nguyên liệu tải xong mới điền được giá gợi ý cho dòng điền sẵn
  useEffect(() => {
    if (!nl.length) return;
    setRows((rs) =>
      rs.map((r) => {
        if (!r.nguyen_lieu_id || r.don_gia) return r;
        const f = nl.find((x) => String(x.id) === String(r.nguyen_lieu_id));
        return f?.gia_nhap
          ? { ...r, don_gia: String(Number(f.gia_nhap)), priceAuto: true }
          : r;
      })
    );
  }, [nl]);

  // Tự lưu nháp để không mất dữ liệu khi tải lại trang
  useEffect(() => {
    const empty = !nccId && !ghiChu && rows.every((r) => !r.nguyen_lieu_id && !r.so_luong);
    if (empty) { removeKey(DRAFT_KEY); return; }
    const t = setTimeout(() => {
      try { localStorage.setItem(DRAFT_KEY, JSON.stringify({ nccId, ghiChu, rows })); } catch { /* bỏ qua */ }
    }, 400);
    return () => clearTimeout(t);
  }, [rows, nccId, ghiChu]);

  const resetForm = () => {
    setRows([newRow()]);
    setErrors({});
    setNccId("");
    setGhiChu("");
    setNotice("");
  };

  // Điền sẵn form từ một phiếu cũ
  const cloneFrom = (p) => {
    const items = Array.isArray(p.items) ? p.items : [];
    const next = items.map((it) => {
      const f =
        nl.find((x) => String(x.id) === String(it.nguyen_lieu_id)) ||
        nl.find((x) => x.ten === it.nguyen_lieu_ten);
      return {
        ...newRow(),
        nguyen_lieu_id: f ? String(f.id) : "",
        so_luong: it.so_luong != null ? String(Number(it.so_luong)) : "",
        don_gia: it.don_gia != null ? String(Number(it.don_gia)) : "",
      };
    });
    setRows(next.length ? next : [newRow()]);
    setNccId(p.nha_cung_cap_id ? String(p.nha_cung_cap_id) : "");
    setGhiChu("");
    setErrors({});
    setNotice(`Đã điền sẵn từ phiếu ${p.ma_phieu || `PN${p.id}`}. Kiểm tra số lượng và nhập hạn sử dụng mới.`);
    setTab("tao");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const tong = useMemo(
    () => rows.reduce((s, r) => s + Number(r.so_luong || 0) * Number(r.don_gia || 0), 0),
    [rows]
  );

  const filtered = useMemo(() => {
    const k = search.trim().toLowerCase();
    if (!k) return list;
    return list.filter(
      (p) =>
        String(p.ma_phieu || `PN${p.id}`).toLowerCase().includes(k) ||
        String(p.nha_cung_cap_ten || "").toLowerCase().includes(k)
    );
  }, [list, search]);

  const updateRow = (i, next) => {
    setRows((rs) => rs.map((r, idx) => (idx === i ? next : r)));
    if (errors[i]) setErrors((e) => ({ ...e, [i]: undefined }));
  };

  const validate = () => {
    const errs = {};
    const items = [];

    rows.forEach((r, i) => {
      const soLuong = Number(r.so_luong);
      const donGia = Number(r.don_gia || 0);
      const hanSD = toDateInput(r.han_su_dung);
      const ngaySX = toDateInput(r.ngay_san_xuat);

      if (!r.nguyen_lieu_id) errs[i] = "Chọn nguyên liệu.";
      else if (!(soLuong > 0)) errs[i] = "Nhập số lượng lớn hơn 0.";
      else if (!(donGia >= 0)) errs[i] = "Đơn giá không hợp lệ.";
      else if (!isValidDate(hanSD)) errs[i] = "Nhập hạn sử dụng (hoặc bấm hạn nhanh bên dưới).";
      else if (ngaySX && !isValidDate(ngaySX)) errs[i] = "Ngày sản xuất không hợp lệ.";
      else if (ngaySX && hanSD <= ngaySX) errs[i] = "Hạn sử dụng phải sau ngày sản xuất.";
      else {
        items.push({
          nguyen_lieu_id: Number(r.nguyen_lieu_id),
          so_luong: soLuong,
          don_gia: donGia,
          so_lo: r.so_lo.trim() || null,
          ngay_san_xuat: ngaySX || null,
          han_su_dung: hanSD,
        });
      }
    });

    setErrors(errs);
    return Object.keys(errs).length ? null : items;
  };

  const submit = async (e) => {
    e.preventDefault();
    if (saving) return;

    const items = validate();
    if (!items) {
      notify("Vui lòng sửa các dòng được đánh dấu đỏ.", false);
      return;
    }

    try {
      setSaving(true);
      await api.post("/phieu-nhap", {
        nha_cung_cap_id: nccId ? Number(nccId) : null,
        ghi_chu: ghiChu.trim(),
        items,
      });
      notify("Đã tạo phiếu nhập.");
      resetForm();
      await Promise.all([loadList(), reload()]);
      setTab("lich_su");
    } catch (err) {
      notify(err.message || "Không thể tạo phiếu nhập.", false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8f5ef] p-4 pb-28 md:p-6">
      <div className="mx-auto max-w-5xl space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-[#5c4033]">Nhập kho</h1>
            <p className="mt-1 text-sm text-[#927b69]">Ghi nhận nguyên liệu mới về kho.</p>
          </div>
          <button
            type="button"
            onClick={() => { loadList(); reload(); }}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-[#dfd2c2] bg-white px-4 py-2.5 text-sm font-semibold text-[#765640] hover:bg-[#f8f1e7] disabled:opacity-60"
          >
            <FiRefreshCw className={loading ? "animate-spin" : ""} />
            Làm mới
          </button>
        </div>

        <KhoNav />
        <Toast toast={toast} />

        {/* Chuyển tab */}
        <div className="inline-flex rounded-xl bg-[#efe6d8] p-1">
          {[
            ["tao", "Tạo phiếu nhập"],
            ["lich_su", `Lịch sử (${list.length})`],
          ].map(([key, label]) => (
            <button
              key={key} type="button" onClick={() => setTab(key)}
              className={`rounded-lg px-5 py-2 text-sm font-semibold transition ${
                tab === key ? "bg-white text-[#5c4033] shadow-sm" : "text-[#8b6748] hover:text-[#5c4033]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* ===== TẠO PHIẾU ===== */}
        {tab === "tao" && (
          <form onSubmit={submit} className="space-y-5">
            {notice && (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-[#e6d3b3] bg-[#fff6e5] px-4 py-3 text-sm text-[#7a5a35]">
                <span>{notice}</span>
                <span className="flex shrink-0 gap-3 font-semibold">
                  <button type="button" onClick={resetForm} className="hover:underline">Làm lại từ đầu</button>
                  <button type="button" onClick={() => setNotice("")} className="hover:underline">Ẩn</button>
                </span>
              </div>
            )}

            {/* <section className="rounded-2xl border border-[#eadfce] bg-white p-5 shadow-sm">
              <h2 className="mb-4 font-bold text-[#5c4033]">1. Thông tin phiếu</h2>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-[#5c4033]">Nhà cung cấp</label>
                  <select value={nccId} onChange={(e) => setNccId(e.target.value)} className={inputCls}>
                    <option value="">— Không chọn —</option>
                    {ncc.map((c) => (
                      <option key={c.id} value={c.id}>{c.ten}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-[#5c4033]">Ghi chú</label>
                  <input
                    value={ghiChu} onChange={(e) => setGhiChu(e.target.value)}
                    placeholder="Không bắt buộc" className={inputCls}
                  />
                </div>
              </div>
            </section> */}

            <section className="rounded-2xl border border-[#eadfce] bg-white p-5 shadow-sm">
              <h2 className="font-bold text-[#5c4033]">2. Nguyên liệu nhập</h2>
              <p className="mb-4 mt-1 text-xs text-[#927b69]">
                Một nguyên liệu có nhiều lô hạn khác nhau thì thêm mỗi lô một dòng.
              </p>

              {nl.length === 0 ? (
                <p className="rounded-xl border border-dashed border-[#dfd2c2] bg-[#fffaf3] p-6 text-center text-sm text-[#765640]">
                  Chưa có nguyên liệu nào. Hãy thêm nguyên liệu ở trang Nguyên liệu trước.
                </p>
              ) : (
                <div className="space-y-3">
                  {rows.map((r, i) => (
                    <Row
                      key={r.key} row={r} index={i} nl={nl}
                      error={errors[i]}
                      canRemove={rows.length > 1}
                      onChange={(next) => updateRow(i, next)}
                      onRemove={() => setRows((rs) => rs.filter((_, idx) => idx !== i))}
                    />
                  ))}
                  <button
                    type="button" onClick={() => setRows((rs) => [...rs, newRow()])}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[#c8a97e] py-3 text-sm font-semibold text-[#8b6748] hover:bg-[#fffaf3]"
                  >
                    <FiPlus /> Thêm dòng
                  </button>
                </div>
              )}
            </section>

            {/* Thanh cố định phía dưới */}
            <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#eadfce] bg-white/95 backdrop-blur">
              <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3 md:px-6">
                <div>
                  <p className="text-xs text-[#927b69]">{rows.length} dòng · Tổng tiền</p>
                  <p className="text-xl font-bold text-[#8b5e35]">{fmt(tong)}đ</p>
                </div>
                <button
                  type="submit" disabled={saving || nl.length === 0}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#8b6748] px-7 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#6f5038] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving ? <FiRefreshCw className="animate-spin" /> : <FiCheck />}
                  {saving ? "Đang lưu..." : "Lưu phiếu nhập"}
                </button>
              </div>
            </div>
          </form>
        )}

        {/* ===== LỊCH SỬ ===== */}
        {tab === "lich_su" && (
          <section className="space-y-3">
            <div className="relative max-w-sm">
              <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-[#a18b77]" />
              <input
                value={search} onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm mã phiếu hoặc nhà cung cấp"
                className={`${inputCls} pl-9`}
              />
            </div>

            {loading ? (
              <p className="py-12 text-center text-sm text-[#927b69]">Đang tải...</p>
            ) : filtered.length === 0 ? (
              <div className="rounded-2xl border border-[#eadfce] bg-white py-14 text-center">
                <p className="font-semibold text-[#765640]">
                  {search ? "Không tìm thấy phiếu phù hợp" : "Chưa có phiếu nhập"}
                </p>
                {!search && (
                  <button
                    type="button" onClick={() => setTab("tao")}
                    className="mt-3 text-sm font-semibold text-[#8b6748] hover:underline"
                  >
                    Tạo phiếu đầu tiên
                  </button>
                )}
              </div>
            ) : (
              filtered.map((p) => {
                const items = Array.isArray(p.items) ? p.items : [];
                const open = openId === p.id;
                const worst = items.some((i) => expiryStatus(i.han_su_dung) === "expired")
                  ? "expired"
                  : items.some((i) => expiryStatus(i.han_su_dung) === "soon")
                  ? "soon"
                  : null;

                return (
                  <div key={p.id} className="overflow-hidden rounded-2xl border border-[#eadfce] bg-white shadow-sm">
                    <button
                      type="button" onClick={() => setOpenId(open ? null : p.id)}
                      className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left hover:bg-[#fffaf3]"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-[#5c4033]">
                          {p.ma_phieu || `PN${p.id}`}
                          {worst && (
                            <span className={`ml-2 text-xs font-semibold ${STATUS_UI[worst].cls}`}>
                              • {STATUS_UI[worst].text}
                            </span>
                          )}
                        </p>
                        <p className="mt-0.5 truncate text-sm text-[#927b69]">
                          {formatDate(p.ngay_nhap)} · {p.nha_cung_cap_ten || "Không có nhà cung cấp"} · {items.length} nguyên liệu
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-bold text-[#8b5e35]">{fmt(Number(p.tong_tien || 0))}đ</span>
                        <FiChevronDown className={`text-[#a18b77] transition ${open ? "rotate-180" : ""}`} />
                      </div>
                    </button>

                    {open && (
                      <div className="overflow-x-auto border-t border-[#f0e8dd] bg-[#fffdf9]">
                        <table className="w-full min-w-[560px] text-left text-sm">
                          <thead className="text-xs text-[#927b69]">
                            <tr>
                              <th className="px-5 py-2.5 font-semibold">Nguyên liệu</th>
                              <th className="px-3 py-2.5 font-semibold">Số lượng</th>
                              <th className="px-3 py-2.5 font-semibold">Số lô</th>
                              <th className="px-3 py-2.5 font-semibold">Hạn sử dụng</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#f5eee3]">
                            {items.map((it, idx) => {
                              const st = expiryStatus(it.han_su_dung);
                              return (
                                <tr key={it.id || idx}>
                                  <td className="px-5 py-2.5 font-medium text-[#5c4033]">{it.nguyen_lieu_ten || "—"}</td>
                                  <td className="px-3 py-2.5 text-[#765f4d]">{Number(it.so_luong)} {it.don_vi || ""}</td>
                                  <td className="px-3 py-2.5 text-[#765f4d]">{it.so_lo || "—"}</td>
                                  <td className="px-3 py-2.5 text-[#5c4033]">
                                    {formatDate(it.han_su_dung)}
                                    {STATUS_UI[st].text && (
                                      <span className={`ml-2 text-xs font-medium ${STATUS_UI[st].cls}`}>
                                        {STATUS_UI[st].text}
                                      </span>
                                    )}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                        {p.ghi_chu && (
                          <p className="px-5 py-3 text-xs italic text-[#a18b77]">Ghi chú: {p.ghi_chu}</p>
                        )}
                        <div className="border-t border-[#f5eee3] px-5 py-3">
                          <button
                            type="button" onClick={() => cloneFrom(p)}
                            className="inline-flex items-center gap-2 rounded-lg bg-[#f5eee3] px-4 py-2 text-sm font-semibold text-[#8b6748] hover:bg-[#efe3d0]"
                          >
                            <FiCopy /> Tạo phiếu mới từ phiếu này
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </section>
        )}
      </div>
    </div>
  );
}