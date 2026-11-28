
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  FiAlertCircle,
  FiCheck,
  FiChevronDown,
  FiPlus,
  FiRefreshCw,
  FiSearch,
  FiTrash2,
} from "react-icons/fi";

import { api, LY_DO } from "../../../services/khoNguyenLieuService";
import { useKho, Toast } from "./useKho.jsx";
import KhoNav from "./KhoNav.jsx";

const newRow = () => ({
  key: Math.random().toString(36).slice(2),
  nguyen_lieu_id: "",
  lo_id: "",
  so_luong: "",
});

const ymd = (v) =>
  (String(v || "").match(/^(\d{4}-\d{2}-\d{2})/) || [])[1] || "";

const fmtDate = (v) => {
  const d = ymd(v);
  if (!d) return "Không có hạn";

  const [y, m, day] = d.split("-");
  return `${day}/${m}/${y}`;
};

const daysLeft = (v) => {
  const d = ymd(v);
  if (!d) return null;

  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

  return Math.round(
    (Date.parse(`${d}T00:00:00Z`) -
      Date.parse(`${today}T00:00:00Z`)) /
      86400000
  );
};

const inputCls =
  "w-full rounded-xl border border-[#dfd2c2] bg-white px-3.5 py-2.5 text-sm text-[#5c4033] outline-none transition placeholder:text-[#b6a697] focus:border-[#a67c52] focus:ring-2 focus:ring-[#c8a97e]/30";

const formatDateTime = (date) => {
  if (!date) return "—";

  const d = new Date(date);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleString("vi-VN");
};

export default function XuatKho() {
  const { nl = [], reload, notify, toast } = useKho();

  const [tab, setTab] = useState("tao");
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [openId, setOpenId] = useState(null);
  const [lots, setLots] = useState([]);

  const [lyDo, setLyDo] = useState("hu_hong");
  const [mode, setMode] = useState("lo");
  const [ghiChu, setGhiChu] = useState("");
  const [rows, setRows] = useState([newRow()]);
  const [errors, setErrors] = useState({});

  // =========================
  // TẢI LỊCH SỬ PHIẾU XUẤT
  // =========================
  const loadList = useCallback(async () => {
    try {
      setLoading(true);

      const data = await api.get("/phieu-xuat");
      setList(Array.isArray(data) ? data : []);
    } catch (e) {
      notify(e.message || "Không thể tải phiếu xuất", false);
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    loadList();
  }, [loadList]);

  // =========================
  // TẢI DANH SÁCH LÔ NGUYÊN LIỆU
  // =========================
  const loadLots = useCallback(async () => {
    try {
      const data = await api.get("/phieu-nhap");
      const out = [];

      (Array.isArray(data) ? data : []).forEach((p) => {
        (Array.isArray(p.items) ? p.items : []).forEach((it) => {
          if (!it.lo_id) return;

          const con =
            it.so_luong_con != null
              ? Number(it.so_luong_con)
              : Number(it.so_luong || 0);

          if (!(con > 0)) return;

          out.push({
            lo_id: it.lo_id,
            nguyen_lieu_id: it.nguyen_lieu_id,
            so_lo: it.so_lo,
            han: it.han_su_dung,
            ten: it.nguyen_lieu_ten,
            don_vi: it.don_vi,
            con,
          });
        });
      });

      setLots(out);
    } catch (e) {
      console.error("Lỗi tải danh sách lô:", e);
      setLots([]);
    }
  }, []);

  useEffect(() => {
    loadLots();
  }, [loadLots]);

  // =========================
  // PHÂN LOẠI LÔ
  // =========================

  const allLots = useMemo(() => {
    return [...lots].sort((a, b) => {
      const da = daysLeft(a.han);
      const db = daysLeft(b.han);

      // Lô hết hạn hiển thị trước
      const aExpired = da !== null && da < 0;
      const bExpired = db !== null && db < 0;

      if (aExpired && !bExpired) return -1;
      if (bExpired && !aExpired) return 1;

      return (
        (ymd(a.han) || "9999").localeCompare(
          ymd(b.han) || "9999"
        )
      );
    });
  }, [lots]);

  // Danh sách lô đã hết hạn
  const expiredLots = useMemo(
    () =>
      allLots.filter((l) => {
        const d = daysLeft(l.han);
        return d !== null && d < 0;
      }),
    [allLots]
  );

  // Danh sách lô còn hạn
  const validLots = useMemo(
    () =>
      allLots.filter((l) => {
        const d = daysLeft(l.han);
        return d === null || d >= 0;
      }),
    [allLots]
  );

  const lotsOf = (id) =>
    lots
      .filter(
        (l) => String(l.nguyen_lieu_id) === String(id)
      )
      .sort((a, b) =>
        (ymd(a.han) || "9999").localeCompare(
          ymd(b.han) || "9999"
        )
      );

  const findNl = (id) =>
    nl.find((x) => String(x.id) === String(id));

  // =========================
  // TÌM KIẾM PHIẾU XUẤT
  // =========================
  const filtered = useMemo(() => {
    const k = search.trim().toLowerCase();

    if (!k) return list;

    return list.filter(
      (p) =>
        String(p.ma_phieu || `PX${p.id}`)
          .toLowerCase()
          .includes(k) ||
        String(LY_DO[p.ly_do] || p.ly_do || "")
          .toLowerCase()
          .includes(k) ||
        String(p.ghi_chu || "")
          .toLowerCase()
          .includes(k)
    );
  }, [list, search]);

  const rowsEmpty = rows.every(
    (r) => !r.nguyen_lieu_id && !r.so_luong
  );

  // =========================
  // CHỌN LÝ DO XUẤT
  // =========================
  const chooseLyDo = (key) => {
    setLyDo(key);

    if (rowsEmpty) {
      setMode(
        key === "hu_hong" || key === "het_han"
          ? "lo"
          : "nl"
      );
    }
  };

  const changeMode = (next) => {
    if (next === mode) return;

    setMode(next);
    setRows([newRow()]);
    setErrors({});
  };

  // =========================
  // CẬP NHẬT DÒNG
  // =========================
  const updateRow = (i, patch) => {
    setRows((rs) =>
      rs.map((r, idx) =>
        idx === i ? { ...r, ...patch } : r
      )
    );

    if (errors[i]) {
      setErrors((e) => ({
        ...e,
        [i]: undefined,
      }));
    }
  };

  // =========================
  // KIỂM TRA DỮ LIỆU
  // =========================
  const validate = () => {
    const errs = {};
    const used = {};
    const usedLot = {};

    rows.forEach((r, i) => {
      const qty = Number(r.so_luong);
      const item = findNl(r.nguyen_lieu_id);

      if (!item) {
        errs[i] =
          mode === "lo"
            ? "Chọn lô hàng."
            : "Chọn nguyên liệu.";
        return;
      }

      if (!(qty > 0) || !Number.isFinite(qty)) {
        errs[i] = "Nhập số lượng lớn hơn 0.";
        return;
      }

      if (r.lo_id) {
        const lot = lotsOf(item.id).find(
          (l) => String(l.lo_id) === String(r.lo_id)
        );

        if (!lot) {
          errs[i] = "Lô đã chọn không còn hàng.";
          return;
        }

        usedLot[lot.lo_id] =
          (usedLot[lot.lo_id] || 0) + qty;

        if (usedLot[lot.lo_id] > lot.con) {
          errs[i] =
            `Vượt số lượng của lô: chỉ còn ${lot.con} ${item.don_vi}.`;
          return;
        }

        // Không cho xuất lô hết hạn với lý do chế biến hoặc điều chỉnh thông thường
        const expired = daysLeft(lot.han) < 0;

        if (
          expired &&
          lyDo !== "het_han" &&
          lyDo !== "hu_hong"
        ) {
          errs[i] =
            "Lô đã hết hạn. Chỉ được xuất với lý do hết hạn hoặc hư hỏng.";
          return;
        }
      }

      used[item.id] =
        (used[item.id] || 0) + qty;

      const ton = Number(item.so_luong_ton || 0);

      if (used[item.id] > ton) {
        errs[i] =
          `Vượt tồn kho: chỉ còn ${ton} ${item.don_vi}.`;
      }
    });

    setErrors(errs);

    return Object.keys(errs).length === 0;
  };

  // =========================
  // LƯU PHIẾU XUẤT
  // =========================
  const submit = async (e) => {
    e.preventDefault();

    if (saving) return;

    if (!validate()) {
      notify(
        "Vui lòng sửa các dòng được đánh dấu đỏ.",
        false
      );
      return;
    }

    try {
      setSaving(true);

      await api.post("/phieu-xuat", {
        ly_do: lyDo,
        ghi_chu: ghiChu.trim(),
        items: rows.map((r) => ({
          nguyen_lieu_id: Number(r.nguyen_lieu_id),
          so_luong: Number(r.so_luong),
          ...(r.lo_id
            ? { lo_id: Number(r.lo_id) }
            : {}),
        })),
      });

      notify("Đã tạo phiếu xuất.");

      setRows([newRow()]);
      setErrors({});
      setGhiChu("");

      await Promise.all([
        loadList(),
        loadLots(),
        reload(),
      ]);

      setTab("lich_su");
    } catch (err) {
      notify(
        err.message || "Không thể tạo phiếu xuất",
        false
      );
    } finally {
      setSaving(false);
    }
  };

  // =========================
  // GIAO DIỆN
  // =========================
  return (
    <div className="min-h-screen bg-[#f8f5ef] p-4 pb-28 md:p-6">
      <div className="mx-auto max-w-5xl space-y-5">

        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-[#5c4033]">
              Xuất kho
            </h1>
            <p className="mt-1 text-sm text-[#927b69]">
              Ghi nhận nguyên liệu hư hỏng, hết hạn hoặc dùng ngoài định mức.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              loadList();
              loadLots();
              reload();
            }}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-[#dfd2c2] bg-white px-4 py-2.5 text-sm font-semibold text-[#765640] hover:bg-[#f8f1e7] disabled:opacity-60"
          >
            <FiRefreshCw
              className={loading ? "animate-spin" : ""}
            />
            Làm mới
          </button>
        </div>

        <KhoNav />
        <Toast toast={toast} />

        {/* =========================
            DANH SÁCH LÔ HẾT HẠN
        ========================= */}
        {expiredLots.length > 0 && (
          <section className="overflow-hidden rounded-2xl border border-red-200 bg-white shadow-sm">
            <div className="flex items-center gap-3 border-b border-red-100 bg-red-50 px-5 py-4">
              <FiAlertCircle
                className="shrink-0 text-red-600"
                size={21}
              />

              <div>
                <h2 className="font-bold text-red-800">
                  Lô nguyên liệu đã hết hạn
                </h2>
                <p className="text-xs text-red-600">
                  Có {expiredLots.length} lô còn tồn kho cần kiểm tra và xử lý.
                </p>
              </div>
            </div>

            <div className="divide-y divide-red-50">
              {expiredLots.map((l) => (
                <div
                  key={l.lo_id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-3"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-[#5c4033]">
                      {l.ten || "Nguyên liệu"}
                    </p>

                    <p className="mt-1 text-xs text-[#927b69]">
                      Mã lô: {l.so_lo || `#${l.lo_id}`}
                      {" · "}
                      Hạn sử dụng: {fmtDate(l.han)}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="font-bold text-red-600">
                      {l.con} {l.don_vi || ""}
                    </p>

                    <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-1 text-xs font-semibold text-red-700">
                      <FiAlertCircle size={12} />
                      Đã hết hạn
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* =========================
            TABS
        ========================= */}
        <div className="inline-flex rounded-xl bg-[#efe6d8] p-1">
          {[
            ["tao", "Tạo phiếu xuất"],
            ["lich_su", `Lịch sử (${list.length})`],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`rounded-lg px-5 py-2 text-sm font-semibold transition ${
                tab === key
                  ? "bg-white text-[#5c4033] shadow-sm"
                  : "text-[#8b6748] hover:text-[#5c4033]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* =========================
            TẠO PHIẾU XUẤT
        ========================= */}
        {tab === "tao" && (
          <form onSubmit={submit} className="space-y-5">

            <section className="rounded-2xl border border-[#eadfce] bg-white p-5 shadow-sm">
              <h2 className="mb-3 font-bold text-[#5c4033]">
                1. Lý do xuất kho
              </h2>

              <div className="flex flex-wrap gap-2">
                {Object.entries(LY_DO).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => chooseLyDo(key)}
                    className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${
                      lyDo === key
                        ? "border-[#8b6748] bg-[#8b6748] text-white"
                        : "border-[#dfd2c2] bg-white text-[#765640] hover:bg-[#f8f1e7]"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <input
                value={ghiChu}
                onChange={(e) => setGhiChu(e.target.value)}
                placeholder="Ghi chú (không bắt buộc)"
                className={`${inputCls} mt-4`}
              />

              <p className="mt-2 text-xs text-[#927b69]">
                Hàng hư hỏng hoặc hết hạn: chọn theo lô hàng để trừ đúng lô.
                Xuất bình thường: ưu tiên lô còn hạn gần nhất.
              </p>
            </section>

            <section className="rounded-2xl border border-[#eadfce] bg-white p-5 shadow-sm">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-bold text-[#5c4033]">
                  2. Hàng cần xuất
                </h2>

                <div className="inline-flex rounded-lg bg-[#efe6d8] p-1 text-xs font-semibold">
                  {[
                    ["lo", "Theo lô hàng"],
                    ["nl", "Theo nguyên liệu"],
                  ].map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => changeMode(key)}
                      className={`rounded-md px-3 py-1.5 transition ${
                        mode === key
                          ? "bg-white text-[#5c4033] shadow-sm"
                          : "text-[#8b6748]"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {mode === "lo" && allLots.length === 0 && (
                <p className="mb-3 rounded-xl border border-[#e6d3b3] bg-[#fff6e5] px-4 py-3 text-sm text-[#7a5a35]">
                  Chưa tải được lô hàng nào còn hàng. Bạn có thể chuyển sang theo nguyên liệu.
                </p>
              )}

              {nl.length === 0 ? (
                <p className="rounded-xl border border-dashed border-[#dfd2c2] bg-[#fffaf3] p-6 text-center text-sm text-[#765640]">
                  Chưa có nguyên liệu nào trong kho.
                </p>
              ) : (
                <div className="space-y-3">
                  {rows.map((r, i) => {
                    const item = findNl(r.nguyen_lieu_id);
                    const itemLots = item ? lotsOf(item.id) : [];

                    const selLot = itemLots.find(
                      (l) => String(l.lo_id) === String(r.lo_id)
                    );

                    return (
                      <div
                        key={r.key}
                        className={`rounded-xl border p-4 ${
                          errors[i]
                            ? "border-red-300 bg-red-50/40"
                            : "border-[#eee4d7]"
                        }`}
                      >
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">

                          {mode === "lo" ? (
                            <div className="sm:col-span-7">
                              <label className="mb-1 block text-xs font-semibold text-[#765640]">
                                Lô hàng
                              </label>

                              <select
                                value={r.lo_id}
                                onChange={(e) => {
                                  const lot = allLots.find(
                                    (l) => String(l.lo_id) === e.target.value
                                  );

                                  updateRow(i, {
                                    lo_id: e.target.value,
                                    nguyen_lieu_id: lot
                                      ? String(lot.nguyen_lieu_id)
                                      : "",
                                  });
                                }}
                                className={inputCls}
                              >
                                <option value="">
                                  — Chọn lô hàng —
                                </option>

                                {allLots.map((l) => {
                                  const d = daysLeft(l.han);

                                  return (
                                    <option
                                      key={l.lo_id}
                                      value={l.lo_id}
                                    >
                                      {l.ten || "Nguyên liệu"}
                                      {" · "}
                                      Lô {l.so_lo || `#${l.lo_id}`}
                                      {" · "}
                                      HSD {fmtDate(l.han)}
                                      {d !== null && d < 0
                                        ? " (ĐÃ HẾT HẠN)"
                                        : ""}
                                      {" · "}
                                      còn {l.con} {l.don_vi || ""}
                                    </option>
                                  );
                                })}
                              </select>
                            </div>
                          ) : (
                            <div className="sm:col-span-7">
                              <label className="mb-1 block text-xs font-semibold text-[#765640]">
                                Nguyên liệu
                              </label>

                              <select
                                value={r.nguyen_lieu_id}
                                onChange={(e) =>
                                  updateRow(i, {
                                    nguyen_lieu_id: e.target.value,
                                    lo_id: "",
                                  })
                                }
                                className={inputCls}
                              >
                                <option value="">
                                  — Chọn nguyên liệu —
                                </option>

                                {nl.map((x) => (
                                  <option key={x.id} value={x.id}>
                                    {x.ten} (tồn{" "}
                                    {Number(x.so_luong_ton || 0)}{" "}
                                    {x.don_vi})
                                  </option>
                                ))}
                              </select>
                            </div>
                          )}

                          <div className="sm:col-span-4">
                            <label className="mb-1 block text-xs font-semibold text-[#765640]">
                              Số lượng xuất{" "}
                              {item && (
                                <span className="font-normal text-[#927b69]">
                                  ({item.don_vi})
                                </span>
                              )}
                            </label>

                            <input
                              type="number"
                              min="0"
                              step="any"
                              inputMode="decimal"
                              value={r.so_luong}
                              onChange={(e) =>
                                updateRow(i, {
                                  so_luong: e.target.value,
                                })
                              }
                              placeholder="0"
                              className={inputCls}
                            />
                          </div>

                          <div className="flex items-end sm:col-span-1">
                            {rows.length > 1 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setRows((rs) =>
                                    rs.filter((_, idx) => idx !== i)
                                  )
                                }
                                title="Xoá dòng"
                                className="rounded-lg p-2.5 text-[#b66c5e] hover:bg-red-50"
                              >
                                <FiTrash2 size={17} />
                              </button>
                            )}
                          </div>
                        </div>

                        {mode === "lo" && selLot && item && (
                          <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-[#927b69]">
                            <span>
                              Lô này còn {selLot.con} {item.don_vi}.
                            </span>

                            <button
                              type="button"
                              onClick={() =>
                                updateRow(i, {
                                  so_luong: String(selLot.con),
                                })
                              }
                              className="rounded-lg border border-[#dfd2c2] bg-white px-3 py-1.5 font-semibold text-[#765640] hover:bg-[#f8f1e7]"
                            >
                              Xuất cả lô
                            </button>
                          </div>
                        )}

                        {mode === "nl" && item && itemLots.length > 0 && (
                          <div className="mt-3">
                            <label className="mb-1 block text-xs font-semibold text-[#765640]">
                              Lô cần xuất
                            </label>

                            <select
                              value={r.lo_id}
                              onChange={(e) =>
                                updateRow(i, {
                                  lo_id: e.target.value,
                                })
                              }
                              className={inputCls}
                            >
                              <option value="">
                                Tự động: lô còn hạn gần nhất
                              </option>

                              {validLots
                                .filter(
                                  (l) =>
                                    String(l.nguyen_lieu_id) ===
                                    String(item.id)
                                )
                                .map((l) => (
                                  <option
                                    key={l.lo_id}
                                    value={l.lo_id}
                                  >
                                    Lô {l.so_lo || `#${l.lo_id}`}
                                    {" · "}
                                    HSD {fmtDate(l.han)}
                                    {" · "}
                                    còn {l.con} {item.don_vi}
                                  </option>
                                ))}
                            </select>
                          </div>
                        )}

                        {mode === "nl" && item && itemLots.length === 0 && (
                          <p className="mt-3 text-xs text-[#927b69]">
                            Chưa thấy lô còn hàng của nguyên liệu này.
                          </p>
                        )}

                        {errors[i] && (
                          <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-red-600">
                            <FiAlertCircle />
                            {errors[i]}
                          </p>
                        )}
                      </div>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() =>
                      setRows((rs) => [...rs, newRow()])
                    }
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[#c8a97e] py-3 text-sm font-semibold text-[#8b6748] hover:bg-[#fffaf3]"
                  >
                    <FiPlus /> Thêm dòng
                  </button>
                </div>
              )}
            </section>

            <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#eadfce] bg-white/95 backdrop-blur">
              <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3 md:px-6">
                <p className="text-sm text-[#927b69]">
                  <strong className="text-[#5c4033]">
                    {rows.length}
                  </strong>{" "}
                  nguyên liệu · Lý do:{" "}
                  <strong className="text-[#5c4033]">
                    {LY_DO[lyDo]}
                  </strong>
                </p>

                <button
                  type="submit"
                  disabled={saving || nl.length === 0}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#8b6748] px-7 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#6f5038] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving ? (
                    <FiRefreshCw className="animate-spin" />
                  ) : (
                    <FiCheck />
                  )}

                  {saving ? "Đang lưu..." : "Lưu phiếu xuất"}
                </button>
              </div>
            </div>
          </form>
        )}

        {/* =========================
            LỊCH SỬ XUẤT KHO
        ========================= */}
        {tab === "lich_su" && (
          <section className="space-y-3">
            <div className="relative max-w-sm">
              <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-[#a18b77]" />

              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm mã phiếu, lý do, ghi chú"
                className={`${inputCls} pl-9`}
              />
            </div>

            {loading ? (
              <p className="py-12 text-center text-sm text-[#927b69]">
                Đang tải...
              </p>
            ) : filtered.length === 0 ? (
              <div className="rounded-2xl border border-[#eadfce] bg-white py-14 text-center">
                <p className="font-semibold text-[#765640]">
                  {search
                    ? "Không tìm thấy phiếu phù hợp"
                    : "Chưa có phiếu xuất"}
                </p>

                {!search && (
                  <button
                    type="button"
                    onClick={() => setTab("tao")}
                    className="mt-3 text-sm font-semibold text-[#8b6748] hover:underline"
                  >
                    Tạo phiếu đầu tiên
                  </button>
                )}
              </div>
            ) : (
              filtered.map((p) => {
                const items = Array.isArray(p.items)
                  ? p.items
                  : [];

                const open = openId === p.id;

                return (
                  <div
                    key={p.id}
                    className="overflow-hidden rounded-2xl border border-[#eadfce] bg-white shadow-sm"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setOpenId(open ? null : p.id)
                      }
                      className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left hover:bg-[#fffaf3]"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-[#5c4033]">
                          {p.ma_phieu || `PX${p.id}`}

                          <span className="ml-2 rounded-full bg-[#f5eee3] px-2.5 py-0.5 text-xs font-semibold text-[#8b6748]">
                            {LY_DO[p.ly_do] || p.ly_do || "—"}
                          </span>
                        </p>

                        <p className="mt-0.5 truncate text-sm text-[#927b69]">
                          {formatDateTime(p.ngay_xuat)}
                          {" · "}
                          {items.length} nguyên liệu
                        </p>
                      </div>

                      <FiChevronDown
                        className={`shrink-0 text-[#a18b77] transition ${
                          open ? "rotate-180" : ""
                        }`}
                      />
                    </button>

                    {open && (
                      <div className="border-t border-[#f0e8dd] bg-[#fffdf9] px-5 py-4">
                        <div className="flex flex-wrap gap-2">
                          {items.length === 0 && (
                            <span className="text-sm text-[#b6a697]">
                              Không có chi tiết
                            </span>
                          )}

                          {items.map((it, idx) => (
                            <span
                              key={it.id || idx}
                              className="rounded-lg bg-[#f5eee3] px-3 py-1.5 text-sm text-[#765640]"
                            >
                              {it.nguyen_lieu_ten || "Nguyên liệu"}{" "}
                              <strong>
                                −{Number(it.so_luong)}
                                {it.don_vi ? ` ${it.don_vi}` : ""}
                              </strong>

                              {it.lo_id && (
                                <span className="ml-1 text-xs text-[#927b69]">
                                  (lô {it.so_lo || `#${it.lo_id}`})
                                </span>
                              )}
                            </span>
                          ))}
                        </div>

                        {p.ghi_chu && (
                          <p className="mt-3 text-xs italic text-[#a18b77]">
                            Ghi chú: {p.ghi_chu}
                          </p>
                        )}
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
