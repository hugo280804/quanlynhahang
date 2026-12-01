
import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import axios from "axios";
import {
  FiPlus, FiSearch, FiRefreshCw, FiEye, FiX,
  FiTrash2, FiPackage, FiCheckCircle,
  FiArrowDownCircle
} from "react-icons/fi";

const BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

const API_URL = BASE_URL.endsWith("/api")
  ? BASE_URL
  : `${BASE_URL}/api`;

const API = `${API_URL}/khonguyenlieu`;

const api = axios.create({ baseURL: API });

api.interceptors.request.use(config => {
  const token = sessionStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;

  const nhanVienId = sessionStorage.getItem("nhan_vien_id");
  if (nhanVienId) config.headers["x-nhan-vien-id"] = nhanVienId;

  return config;
});

const money = value =>
  Number(value || 0).toLocaleString("vi-VN") + " ₫";

const dateText = value => {
  if (!value) return "—";

  const date = String(value).slice(0, 10);
  const [y, m, d] = date.split("-");

  return y && m && d ? `${d}/${m}/${y}` : "—";
};

const emptyItem = () => ({
  nguyen_lieu_id: "",
  so_luong: "",
  don_gia: "",
  han_su_dung: ""
});

export default function NhapKho() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [phieu, setPhieu] = useState([]);
  const [nguyenLieu, setNguyenLieu] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState(false);
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [ghiChu, setGhiChu] = useState("");
  const [items, setItems] = useState([emptyItem()]);

  const selectedIngredientId = searchParams.get("nguyen_lieu_id");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [p, n] = await Promise.all([
        api.get("/phieu-nhap"),
        api.get("/nguyen-lieu")
      ]);

      setPhieu(Array.isArray(p.data) ? p.data : []);
      setNguyenLieu(Array.isArray(n.data) ? n.data : []);
    } catch (e) {
      setError(
        e.response?.data?.message ||
        "Không thể tải dữ liệu phiếu nhập."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Tự động mở form và chọn nguyên liệu từ URL
  useEffect(() => {
    if (loading || !selectedIngredientId) return;

    const ingredient = nguyenLieu.find(
      n => String(n.id) === String(selectedIngredientId)
    );

    if (!ingredient) {
      setError("Không tìm thấy nguyên liệu được chọn.");
      setSearchParams({}, { replace: true });
      return;
    }

    setItems([{
      ...emptyItem(),
      nguyen_lieu_id: String(ingredient.id)
    }]);

    setGhiChu(`Nhập bổ sung nguyên liệu: ${ingredient.ten}`);
    setError("");
    setSuccess("");
    setModal(true);

    setSearchParams({}, { replace: true });
  }, [
    loading,
    nguyenLieu,
    selectedIngredientId,
    setSearchParams
  ]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();

    return phieu.filter(p =>
      [p.ma_phieu, p.ghi_chu, p.id].some(
        v => String(v || "").toLowerCase().includes(q)
      )
    );
  }, [phieu, search]);

  const total = p =>
    (p.items || []).reduce(
      (sum, i) =>
        sum +
        Number(i.so_luong || 0) * Number(i.don_gia || 0),
      0
    );

  const totalAll = phieu.reduce((s, p) => s + total(p), 0);

  const formTotal = items.reduce(
    (s, i) =>
      s + Number(i.so_luong || 0) * Number(i.don_gia || 0),
    0
  );

  const updateItem = (index, key, value) => {
    setItems(old =>
      old.map((item, i) =>
        i === index ? { ...item, [key]: value } : item
      )
    );
  };

  const addItem = () => {
    setItems(old => [...old, emptyItem()]);
  };

  const removeItem = index => {
    setItems(old =>
      old.length > 1
        ? old.filter((_, i) => i !== index)
        : old
    );
  };

  const openCreate = () => {
    setItems([emptyItem()]);
    setGhiChu("");
    setError("");
    setModal(true);
  };

  const closeCreate = () => {
    setModal(false);
    setError("");
  };

  const submit = async e => {
    e.preventDefault();
    setError("");

    const validItems = items.map(i => ({
      nguyen_lieu_id: Number(i.nguyen_lieu_id),
      so_luong: Number(i.so_luong),
      don_gia: Number(i.don_gia),
      han_su_dung: i.han_su_dung || null
    }));

    if (validItems.some(i =>
      !Number.isInteger(i.nguyen_lieu_id) ||
      i.nguyen_lieu_id <= 0 ||
      !Number.isFinite(i.so_luong) ||
      i.so_luong <= 0 ||
      !Number.isFinite(i.don_gia) ||
      i.don_gia < 0
    )) {
      setError(
        "Vui lòng chọn nguyên liệu và nhập số lượng, đơn giá hợp lệ."
      );
      return;
    }

    setSaving(true);

    try {
      await api.post("/phieu-nhap", {
        ghi_chu: ghiChu,
        items: validItems
      });

      setModal(false);
      setSuccess("Tạo phiếu nhập thành công. Tồn kho đã được cập nhật.");

      await loadData();
    } catch (e) {
      setError(
        e.response?.data?.message ||
        "Không thể tạo phiếu nhập."
      );
    } finally {
      setSaving(false);
    }
  };

  const showDetail = async p => {
    try {
      const res = await api.get(`/phieu-nhap/${p.id}`);
      setDetail(res.data);
    } catch (e) {
      setError(
        e.response?.data?.message ||
        "Không thể tải chi tiết phiếu."
      );
    }
  };

  return (
    <div className="min-h-screen bg-[#f7f4ee] p-4 text-[#49372b] md:p-7">
      <div className="mx-auto max-w-7xl space-y-6">

        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm text-[#a18465]">
              QUẢN LÝ KHO / PHIẾU NHẬP
            </p>

            <h1 className="mt-1 text-2xl font-bold md:text-3xl">
              Phiếu nhập kho
            </h1>

            <p className="mt-1 text-sm text-[#8d7a69]">
              Theo dõi và quản lý nguyên liệu nhập vào kho.
            </p>
          </div>

          <div className="flex gap-2">
            <button
              onClick={loadData}
              className="rounded-xl border border-[#dfd2c1] bg-white px-4 py-3 hover:bg-[#f5eee4]"
            >
              <FiRefreshCw />
            </button>

            <button
              onClick={openCreate}
              className="flex items-center gap-2 rounded-xl bg-[#76543d] px-5 py-3 font-semibold text-white shadow-sm hover:bg-[#60422f]"
            >
              <FiPlus /> Tạo phiếu nhập
            </button>
          </div>
        </div>

        {error && !modal && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="flex items-center justify-between rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-700">
            <span>
              <FiCheckCircle className="mr-2 inline" />
              {success}
            </span>

            <button onClick={() => setSuccess("")}>
              <FiX />
            </button>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-[#eadfce] bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-sm text-[#897765]">
                Tổng phiếu nhập
              </span>

              <span className="rounded-xl bg-[#f5eee4] p-3 text-[#8b6848]">
                <FiPackage size={21} />
              </span>
            </div>

            <p className="mt-3 text-3xl font-bold">
              {phieu.length}
            </p>

            <p className="mt-1 text-xs text-[#a18d79]">
              Tối đa 100 phiếu gần nhất
            </p>
          </div>

          <div className="rounded-2xl border border-[#eadfce] bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-sm text-[#897765]">
                Tổng giá trị nhập
              </span>

              <span className="rounded-xl bg-[#f5eee4] p-3 text-[#8b6848]">
                <FiArrowDownCircle size={21} />
              </span>
            </div>

            <p className="mt-3 text-2xl font-bold">
              {money(totalAll)}
            </p>

            <p className="mt-1 text-xs text-[#a18d79]">
              Theo 100 phiếu gần nhất
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-[#eadfce] bg-white shadow-sm">
          <div className="flex flex-col justify-between gap-3 border-b border-[#eee5d9] p-5 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-bold">Danh sách phiếu nhập</h2>
              <p className="mt-1 text-xs text-[#9a8876]">
                Tra cứu các lần nhập nguyên liệu
              </p>
            </div>

            <div className="relative w-full sm:max-w-xs">
              <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-[#a18d79]" />

              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Tìm mã phiếu, ghi chú..."
                className="w-full rounded-xl border border-[#e6dacb] py-2.5 pl-10 pr-3 text-sm outline-none focus:border-[#9b7957]"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead className="bg-[#faf7f2] text-xs uppercase text-[#927d68]">
                <tr>
                  <th className="px-5 py-4">Mã phiếu</th>
                  <th className="px-5 py-4">Ngày nhập</th>
                  <th className="px-5 py-4">Số nguyên liệu</th>
                  <th className="px-5 py-4 text-right">Tổng tiền</th>
                  <th className="px-5 py-4">Ghi chú</th>
                  <th className="px-5 py-4 text-center">Chi tiết</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#f0e9df]">
                {loading ? (
                  <tr>
                    <td colSpan="6" className="p-10 text-center text-[#998674]">
                      Đang tải dữ liệu...
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="p-10 text-center text-[#998674]">
                      Không có phiếu nhập phù hợp.
                    </td>
                  </tr>
                ) : filtered.map(p => (
                  <tr key={p.id} className="hover:bg-[#fdfbf8]">
                    <td className="px-5 py-4 font-semibold">
                      {p.ma_phieu || `PN${p.id}`}
                    </td>

                    <td className="px-5 py-4">
                      {p.ngay_nhap
                        ? new Date(
                            String(p.ngay_nhap).replace(" ", "T")
                          ).toLocaleString("vi-VN", {
                            day: "2-digit",
                            month: "2-digit",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit"
                          })
                        : "—"}
                    </td>

                    <td className="px-5 py-4">
                      {p.items?.length || 0} loại
                    </td>

                    <td className="px-5 py-4 text-right font-semibold">
                      {money(total(p))}
                    </td>

                    <td className="max-w-[220px] truncate px-5 py-4 text-[#897765]">
                      {p.ghi_chu || "—"}
                    </td>

                    <td className="px-5 py-4 text-center">
                      <button
                        onClick={() => showDetail(p)}
                        className="rounded-lg border border-[#e5d8c7] p-2 text-[#76543d] hover:bg-[#f5eee4]"
                        title="Xem chi tiết"
                      >
                        <FiEye />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {modal && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-3 py-8">
          <form
            onSubmit={submit}
            className="w-full max-w-4xl rounded-2xl bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#eee5d9] p-5">
              <div>
                <h2 className="text-xl font-bold">
                  Tạo phiếu nhập kho
                </h2>

                <p className="mt-1 text-xs text-[#9a8876]">
                  Thêm các nguyên liệu cần nhập
                </p>
              </div>

              <button
                type="button"
                onClick={closeCreate}
                className="rounded-lg p-2 hover:bg-[#f5eee4]"
              >
                <FiX />
              </button>
            </div>

            <div className="space-y-5 p-5">
              {error && (
                <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                  {error}
                </div>
              )}

              <div className="space-y-3">
                {items.map((item, index) => (
                  <div
                    key={index}
                    className="rounded-xl border border-[#e9dfd2] bg-[#fdfbf8] p-4"
                  >
                    <div className="mb-3 flex items-center justify-between">
                      <span className="text-sm font-semibold">
                        Nguyên liệu {index + 1}
                      </span>

                      <button
                        type="button"
                        onClick={() => removeItem(index)}
                        className="text-red-500"
                        disabled={items.length === 1}
                      >
                        <FiTrash2 />
                      </button>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      <label className="text-xs font-medium text-[#806c59] sm:col-span-2">
                        Nguyên liệu

                        <select
                          required
                          value={String(item.nguyen_lieu_id || "")}
                          onChange={e =>
                            updateItem(index, "nguyen_lieu_id", e.target.value)
                          }
                          className="mt-1 w-full rounded-lg border border-[#e2d7c9] bg-white p-2.5 text-sm"
                        >
                          <option value="">Chọn nguyên liệu</option>

                          {nguyenLieu.map(n => (
                            <option key={n.id} value={String(n.id)}>
                              {n.ten} ({n.don_vi})
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="text-xs font-medium text-[#806c59]">
                        Số lượng

                        <input
                          required
                          type="number"
                          min="0.001"
                          step="0.001"
                          value={item.so_luong}
                          onChange={e =>
                            updateItem(index, "so_luong", e.target.value)
                          }
                          className="mt-1 w-full rounded-lg border border-[#e2d7c9] p-2.5 text-sm"
                        />
                      </label>

                      <label className="text-xs font-medium text-[#806c59]">
                        Đơn giá (₫)

                        <input
                          required
                          type="number"
                          min="0"
                          step="1"
                          value={item.don_gia}
                          onChange={e =>
                            updateItem(index, "don_gia", e.target.value)
                          }
                          className="mt-1 w-full rounded-lg border border-[#e2d7c9] p-2.5 text-sm"
                        />
                      </label>

                      <label className="text-xs font-medium text-[#806c59] sm:col-span-2">
                        Hạn sử dụng

                        <input
                          type="date"
                          value={item.han_su_dung}
                          onChange={e =>
                            updateItem(index, "han_su_dung", e.target.value)
                          }
                          className="mt-1 w-full rounded-lg border border-[#e2d7c9] p-2.5 text-sm"
                        />
                      </label>

                      <div className="flex items-end justify-between sm:col-span-2">
                        <span className="text-xs text-[#927d68]">
                          Thành tiền
                        </span>

                        <strong className="text-lg text-[#76543d]">
                          {money(
                            Number(item.so_luong || 0) *
                            Number(item.don_gia || 0)
                          )}
                        </strong>
                      </div>
                    </div>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={addItem}
                  className="flex items-center gap-2 rounded-lg border border-dashed border-[#b99b7b] px-4 py-3 text-sm font-semibold text-[#76543d] hover:bg-[#faf6f0]"
                >
                  <FiPlus /> Thêm nguyên liệu
                </button>
              </div>

              <label className="block text-sm font-medium text-[#806c59]">
                Ghi chú

                <textarea
                  rows="3"
                  value={ghiChu}
                  onChange={e => setGhiChu(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#e2d7c9] p-3 text-sm"
                  placeholder="Ghi chú phiếu nhập..."
                />
              </label>

              <div className="flex items-center justify-between rounded-xl bg-[#f5f1ea] p-4">
                <span className="font-semibold">
                  Tổng tiền phiếu nhập
                </span>

                <strong className="text-2xl text-[#76543d]">
                  {money(formTotal)}
                </strong>
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-[#eee5d9] p-5">
              <button
                type="button"
                onClick={closeCreate}
                className="rounded-xl border px-5 py-2.5"
              >
                Hủy
              </button>

              <button
                disabled={saving}
                className="rounded-xl bg-[#76543d] px-6 py-2.5 font-semibold text-white disabled:opacity-50"
              >
                {saving ? "Đang lưu..." : "Lưu phiếu nhập"}
              </button>
            </div>
          </form>
        </div>
      )}

      {detail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-3">
          <div className="my-5 w-full max-w-3xl rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b p-5">
              <div>
                <h2 className="text-xl font-bold">
                  Chi tiết phiếu nhập
                </h2>

                <p className="text-sm text-[#927d68]">
                  {detail.ma_phieu}
                </p>
              </div>

              <button
                onClick={() => setDetail(null)}
                className="rounded-lg p-2 hover:bg-[#f5eee4]"
              >
                <FiX />
              </button>
            </div>

            <div className="space-y-4 p-5">
              <p className="text-sm text-[#806c59]">
                Ngày nhập: {dateText(detail.ngay_tao || detail.created_at || detail.ngay_nhap)}
              </p>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[650px] text-sm">
                  <thead className="bg-[#faf7f2]">
                    <tr>
                      <th className="p-3 text-left">Nguyên liệu</th>
                      <th className="p-3 text-right">Số lượng</th>
                      <th className="p-3 text-center">Hạn sử dụng</th>
                      <th className="p-3 text-right">Đơn giá</th>
                      <th className="p-3 text-right">Thành tiền</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y">
                    {(detail.items || []).map((i, index) => (
                      <tr key={i.id || index}>
                        <td className="p-3">{i.nguyen_lieu_ten}</td>

                        <td className="p-3 text-right">
                          {i.so_luong} {i.don_vi}
                        </td>

                        <td className="p-3 text-center">
                          {dateText(i.han_su_dung)}
                        </td>

                        <td className="p-3 text-right">
                          {money(i.don_gia)}
                        </td>

                        <td className="p-3 text-right font-semibold">
                          {money(
                            Number(i.so_luong) * Number(i.don_gia)
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="rounded-xl bg-[#f5f1ea] p-4 text-right">
                <span className="text-sm">Tổng tiền: </span>

                <strong className="text-xl text-[#76543d]">
                  {money(total(detail))}
                </strong>
              </div>

              <p className="text-sm text-[#806c59]">
                Ghi chú: {detail.ghi_chu || "Không có"}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
