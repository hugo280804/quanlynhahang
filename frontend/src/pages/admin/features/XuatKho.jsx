// ======================================================
// 1. IMPORT THƯ VIỆN VÀ ICON
// ======================================================
import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import axios from "axios";

import {
  FiPlus,
  FiSearch,
  FiRefreshCw,
  FiEye,
  FiX,
  FiTrash2,
  FiPackage,
  FiArrowUpCircle,
  FiAlertTriangle,
  FiCheckCircle
} from "react-icons/fi";


// ======================================================
// 2. CẤU HÌNH API
// ======================================================
const BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

const API_URL = BASE_URL.endsWith("/api")
  ? BASE_URL
  : `${BASE_URL}/api`;

const API = `${API_URL}/khonguyenlieu`;

const api = axios.create({ baseURL: API });


// ======================================================
// 3. INTERCEPTOR - GẮN TOKEN VÀ THÔNG TIN NHÂN VIÊN
// ======================================================
api.interceptors.request.use(config => {
  const token = sessionStorage.getItem("token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  const nhanVienId = sessionStorage.getItem("nhan_vien_id");

  if (nhanVienId) {
    config.headers["x-nhan-vien-id"] = nhanVienId;
  }

  return config;
});


// ======================================================
// 4. HÀM XỬ LÝ NGÀY THÁNG
// ======================================================

// Lấy phần ngày YYYY-MM-DD từ giá trị đầu vào
const ymd = value =>
  (String(value || "").match(/^(\d{4}-\d{2}-\d{2})/) || [])[1] || "";

// Chuyển ngày YYYY-MM-DD thành DD/MM/YYYY
const dateText = value => {
  const date = ymd(value);

  if (!date) return "—";

  const [y, m, d] = date.split("-");

  return `${d}/${m}/${y}`;
};

// Định dạng ngày giờ xuất kho
// Sử dụng cột ngay_xuat của bảng phieu_xuat_kho
const dateTimeText = value => {
  if (!value) return "—";

  const d = new Date(value);

  return Number.isNaN(d.getTime())
    ? "—"
    : d.toLocaleString("vi-VN");
};

// Hiển thị hạn sử dụng
const hsdText = value =>
  ymd(value) ? dateText(value) : "Không có HSD";

// Tính số ngày còn lại đến hạn sử dụng
// Trả về null nếu nguyên liệu không có hạn sử dụng
const daysLeft = value => {
  const d = ymd(value);

  if (!d) return null;

  const now = new Date();

  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

  return Math.round(
    (Date.parse(`${d}T00:00:00Z`) -
      Date.parse(`${today}T00:00:00Z`)) / 86400000
  );
};


// ======================================================
// 5. DỮ LIỆU MẶC ĐỊNH VÀ DANH SÁCH LÝ DO XUẤT
// ======================================================

// Tạo một dòng nguyên liệu xuất kho trống
const emptyItem = () => ({
  nguyen_lieu_id: "",
  lo_id: "",
  so_luong: ""
});

// Danh sách lý do xuất kho
const reasons = [
  ["che_bien", "Chế biến món ăn"],
  ["hu_hong", "Hư hỏng"],
  ["het_han", "Hết hạn sử dụng"],
  ["dieu_chinh", "Điều chỉnh kho"],
  ["khac", "Lý do khác"]
];


// ======================================================
// 6. COMPONENT QUẢN LÝ PHIẾU XUẤT KHO
// ======================================================
export default function XuatKho() {

  // ----------------------------------------------------
  // 6.1. URL SEARCH PARAMS
  // ----------------------------------------------------
  const [searchParams, setSearchParams] = useSearchParams();

  // Thông tin được truyền từ trang khác qua URL
  const selectedIngredientId = searchParams.get("nguyen_lieu_id");
  const selectedLotId = searchParams.get("lo_id");
  const selectedReason = searchParams.get("ly_do");


  // ----------------------------------------------------
  // 6.2. KHAI BÁO STATE
  // ----------------------------------------------------

  // Dữ liệu phiếu xuất và nguyên liệu
  const [phieu, setPhieu] = useState([]);
  const [nguyenLieu, setNguyenLieu] = useState([]);
  const [lots, setLots] = useState([]);

  // Trạng thái tải và lưu dữ liệu
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Tìm kiếm và điều khiển modal
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState(false);
  const [detail, setDetail] = useState(null);

  // Thông báo
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Thông tin phiếu xuất
  const [lyDo, setLyDo] = useState("che_bien");
  const [ghiChu, setGhiChu] = useState("");
  const [items, setItems] = useState([emptyItem()]);


  // ====================================================
  // 7. TẢI DỮ LIỆU PHIẾU XUẤT, NGUYÊN LIỆU VÀ PHIẾU NHẬP
  // ====================================================
  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      // Gọi đồng thời các API cần thiết
      const [p, n, receipts] = await Promise.all([
        api.get("/phieu-xuat"),
        api.get("/nguyen-lieu"),
        api.get("/phieu-nhap")
      ]);

      setPhieu(Array.isArray(p.data) ? p.data : []);
      setNguyenLieu(Array.isArray(n.data) ? n.data : []);

      // Gom các lô còn hàng từ chi tiết phiếu nhập
      const out = [];

      (Array.isArray(receipts.data) ? receipts.data : []).forEach(r => {
        (Array.isArray(r.items) ? r.items : []).forEach(it => {

          // Mỗi dòng chi tiết phiếu nhập tương ứng một lô
          const con = Number(it.so_luong_con || 0);

          // Bỏ qua các lô đã hết hàng
          if (!(con > 0)) return;

          out.push({
            lo_id: it.id,
            nguyen_lieu_id: it.nguyen_lieu_id,
            so_lo: r.ma_phieu,
            han: it.han_su_dung,
            ten: it.nguyen_lieu_ten,
            don_vi: it.don_vi,
            con
          });
        });
      });

      setLots(out);

    } catch (e) {
      setError(
        e.response?.data?.message ||
        "Không thể tải dữ liệu phiếu xuất."
      );

    } finally {
      setLoading(false);
    }
  }, []);


  // ====================================================
  // 8. TỰ ĐỘNG TẢI DỮ LIỆU KHI COMPONENT ĐƯỢC KHỞI TẠO
  // ====================================================
  useEffect(() => {
    loadData();
  }, [loadData]);


  // ====================================================
  // 9. LẤY DANH SÁCH LÔ CỦA NGUYÊN LIỆU
  // ====================================================
  // Sắp xếp lô có hạn sử dụng gần nhất lên trước
  const lotsOf = useCallback(
    id =>
      lots
        .filter(l => String(l.nguyen_lieu_id) === String(id))
        .sort((a, b) =>
          (ymd(a.han) || "9999").localeCompare(ymd(b.han) || "9999")
        ),
    [lots]
  );


  // ====================================================
  // 10. TỰ ĐỘNG MỞ FORM XUẤT KHO TỪ THÔNG TIN URL
  // ====================================================
  useEffect(() => {
    if (loading || !selectedIngredientId) return;

    // Tìm nguyên liệu được truyền từ URL
    const ingredient = nguyenLieu.find(
      n => String(n.id) === String(selectedIngredientId)
    );

    // Không tìm thấy nguyên liệu
    if (!ingredient) {
      setError("Không tìm thấy nguyên liệu được chọn.");
      setSearchParams({}, { replace: true });
      return;
    }

    // Kiểm tra lý do xuất có hợp lệ không
    const validReasons = reasons.map(r => r[0]);

    const reason = validReasons.includes(selectedReason)
      ? selectedReason
      : "khac";

    // Kiểm tra lô được truyền từ URL có tồn tại không
    const lotExists = selectedLotId
      ? lots.some(
          l =>
            String(l.lo_id) === String(selectedLotId) &&
            String(l.nguyen_lieu_id) === String(ingredient.id)
        )
      : false;

    // Khởi tạo dòng nguyên liệu được chọn
    setItems([{
      ...emptyItem(),
      nguyen_lieu_id: String(ingredient.id),
      lo_id: lotExists ? String(selectedLotId) : ""
    }]);

    setLyDo(reason);

    // Tạo ghi chú mặc định theo lý do xuất
    setGhiChu(
      reason === "het_han"
        ? `Xuất xử lý nguyên liệu hết hạn: ${ingredient.ten}`
        : `Xuất kho nguyên liệu: ${ingredient.ten}`
    );

    setError("");
    setSuccess("");
    setModal(true);

    // Xóa tham số URL sau khi đã xử lý
    setSearchParams({}, { replace: true });

  }, [
    loading,
    nguyenLieu,
    lots,
    selectedIngredientId,
    selectedLotId,
    selectedReason,
    setSearchParams
  ]);


  // ====================================================
  // 11. TÌM KIẾM VÀ THỐNG KÊ PHIẾU XUẤT
  // ====================================================

  // Lọc phiếu theo mã phiếu, ghi chú, lý do hoặc ID
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();

    return phieu.filter(p =>
      [p.ma_phieu, p.ghi_chu, p.ly_do, p.id].some(
        v => String(v || "").toLowerCase().includes(q)
      )
    );
  }, [phieu, search]);

  // Tổng số dòng nguyên liệu trong danh sách phiếu
  const totalItems = phieu.reduce(
    (s, p) => s + (p.items?.length || 0),
    0
  );


  // ====================================================
  // 12. CÁC HÀM CẬP NHẬT DANH SÁCH NGUYÊN LIỆU XUẤT
  // ====================================================

  // Cập nhật thông tin một dòng nguyên liệu
  const updateItem = (index, patch) => {
    setItems(old =>
      old.map((item, i) =>
        i === index ? { ...item, ...patch } : item
      )
    );
  };

  // Thêm dòng nguyên liệu mới
  const addItem = () => {
    setItems(old => [...old, emptyItem()]);
  };

  // Xóa dòng nguyên liệu
  const removeItem = index => {
    setItems(old =>
      old.length > 1
        ? old.filter((_, i) => i !== index)
        : old
    );
  };


  // ====================================================
  // 13. MỞ VÀ ĐÓNG FORM TẠO PHIẾU XUẤT
  // ====================================================

  // Mở form tạo phiếu mới
  const openCreate = () => {
    setItems([emptyItem()]);
    setLyDo("che_bien");
    setGhiChu("");
    setError("");
    setModal(true);
  };

  // Đóng form tạo phiếu
  const closeCreate = () => {
    setModal(false);
    setError("");
  };


  // ====================================================
  // 14. XỬ LÝ LƯU PHIẾU XUẤT KHO
  // ====================================================
  const submit = async e => {
    e.preventDefault();
    setError("");

    // Chuyển dữ liệu nhập từ form sang kiểu dữ liệu phù hợp
    const validItems = items.map(i => ({
      nguyen_lieu_id: Number(i.nguyen_lieu_id),
      so_luong: Number(i.so_luong),
      lo_id: i.lo_id ? Number(i.lo_id) : null
    }));


    // --------------------------------------------------
    // 14.1. KIỂM TRA DỮ LIỆU ĐẦU VÀO
    // --------------------------------------------------
    if (validItems.some(i =>
      !Number.isInteger(i.nguyen_lieu_id) ||
      i.nguyen_lieu_id <= 0 ||
      !Number.isFinite(i.so_luong) ||
      i.so_luong <= 0
    )) {
      setError(
        "Vui lòng chọn nguyên liệu và nhập số lượng xuất hợp lệ."
      );
      return;
    }


    // --------------------------------------------------
    // 14.2. KIỂM TRA SỐ LƯỢNG VÀ HẠN SỬ DỤNG THEO LÔ
    // --------------------------------------------------
    const usedLot = new Map();

    for (const i of validItems) {
      if (!i.lo_id) continue;

      // Lấy thông tin nguyên liệu tương ứng
      const ingredient = nguyenLieu.find(
        x => Number(x.id) === i.nguyen_lieu_id
      );

      // Tìm lô được chọn
      const lot = lots.find(
        l =>
          Number(l.lo_id) === i.lo_id &&
          Number(l.nguyen_lieu_id) === i.nguyen_lieu_id
      );

      // Kiểm tra lô còn tồn tại
      if (!lot) {
        setError(
          `Lô đã chọn của ${ingredient?.ten || "nguyên liệu"} không còn hàng.`
        );
        return;
      }

      // Cộng dồn số lượng xuất nếu có nhiều dòng sử dụng cùng lô
      const used = (usedLot.get(i.lo_id) || 0) + i.so_luong;

      usedLot.set(i.lo_id, used);

      // Kiểm tra số lượng xuất không vượt tồn của lô
      if (used > lot.con) {
        setError(
          `Vượt số lượng của lô ${lot.so_lo || `#${lot.lo_id}`} (${ingredient?.ten}): chỉ còn ${lot.con} ${lot.don_vi || ""}.`
        );
        return;
      }

      // Kiểm tra hạn sử dụng
      const d = daysLeft(lot.han);

      if (d !== null && d < 0 && lyDo !== "het_han" && lyDo !== "hu_hong") {
        setError(
          `Lô ${lot.so_lo || `#${lot.lo_id}`} đã hết hạn. Chỉ được xuất với lý do hết hạn hoặc hư hỏng.`
        );
        return;
      }
    }


    // --------------------------------------------------
    // 14.3. GỘP CÁC DÒNG TRÙNG NGUYÊN LIỆU
    // --------------------------------------------------
    // Dùng để kiểm tra tổng số lượng xuất so với tồn kho
    const totals = new Map();

    validItems.forEach(i => {
      totals.set(
        i.nguyen_lieu_id,
        (totals.get(i.nguyen_lieu_id) || 0) + i.so_luong
      );
    });


    // --------------------------------------------------
    // 14.4. KIỂM TRA TỔNG TỒN KHO NGUYÊN LIỆU
    // --------------------------------------------------
    for (const [id, quantity] of totals) {
      const ingredient = nguyenLieu.find(
        x => Number(x.id) === id
      );

      const stock = Number(ingredient?.so_luong_ton || 0);

      if (!ingredient || quantity > stock) {
        setError(
          `Số lượng xuất vượt tồn kho của ${
            ingredient?.ten || "nguyên liệu"
          }. Tồn hiện tại: ${stock} ${ingredient?.don_vi || ""}.`
        );
        return;
      }
    }


    // --------------------------------------------------
    // 14.5. GỬI YÊU CẦU TẠO PHIẾU XUẤT
    // --------------------------------------------------
    setSaving(true);

    try {
      await api.post("/phieu-xuat", {
        ly_do: lyDo,
        ghi_chu: ghiChu,

        // Chỉ gửi chi_tiet_nhap_id khi người dùng đã chọn lô
        items: validItems.map(({ lo_id, ...rest }) =>
          lo_id ? { ...rest, chi_tiet_nhap_id: lo_id } : rest
        )
      });

      setModal(false);

      setSuccess(
        "Tạo phiếu xuất thành công. Tồn kho đã được cập nhật."
      );

      // Tải lại dữ liệu sau khi tạo phiếu thành công
      await loadData();

    } catch (e) {
      setError(
        e.response?.data?.message ||
        "Không thể tạo phiếu xuất."
      );

    } finally {
      setSaving(false);
    }
  };


  // ====================================================
  // 15. XEM CHI TIẾT PHIẾU XUẤT
  // ====================================================
  const showDetail = async p => {
    try {
      const res = await api.get(`/phieu-xuat/${p.id}`);

      setDetail(res.data);

    } catch (e) {
      setError(
        e.response?.data?.message ||
        "Không thể tải chi tiết phiếu."
      );
    }
  };


  // ====================================================
  // 16. CHUYỂN MÃ LÝ DO THÀNH TÊN HIỂN THỊ
  // ====================================================
  const reasonLabel = value =>
    reasons.find(r => r[0] === value)?.[1] || value || "Khác";


  // ======================================================
  // 17. GIAO DIỆN CHÍNH
  // ======================================================
  return (
    <div className="min-h-screen bg-[#f7f4ee] p-4 text-[#49372b] md:p-7">
      <div className="mx-auto max-w-7xl space-y-6">

        {/* ==============================================
            17.1. HEADER VÀ CÁC NÚT CHỨC NĂNG
        ============================================== */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm text-[#a18465]">
              QUẢN LÝ KHO / PHIẾU XUẤT
            </p>

            <h1 className="mt-1 text-2xl font-bold md:text-3xl">
              Phiếu xuất kho
            </h1>

            <p className="mt-1 text-sm text-[#8d7a69]">
              Theo dõi nguyên liệu xuất dùng theo từng lô và biến động tồn kho.
            </p>
          </div>

          <div className="flex gap-2">
            {/* Làm mới dữ liệu */}
            <button
              onClick={loadData}
              className="rounded-xl border border-[#dfd2c1] bg-white px-4 py-3 hover:bg-[#f5eee4]"
            >
              <FiRefreshCw className={loading ? "animate-spin" : ""} />
            </button>

            {/* Mở form tạo phiếu xuất */}
            <button
              onClick={openCreate}
              className="flex items-center gap-2 rounded-xl bg-[#76543d] px-5 py-3 font-semibold text-white hover:bg-[#60422f]"
            >
              <FiPlus /> Tạo phiếu xuất
            </button>
          </div>
        </div>


        {/* ==============================================
            17.2. THÔNG BÁO LỖI
        ============================================== */}
        {error && !modal && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}


        {/* ==============================================
            17.3. THÔNG BÁO THÀNH CÔNG
        ============================================== */}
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


        {/* ==============================================
            17.4. THỐNG KÊ PHIẾU XUẤT
        ============================================== */}
        <div className="grid gap-4 sm:grid-cols-2">

          {/* Tổng số phiếu xuất */}
          <div className="rounded-2xl border border-[#eadfce] bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-sm text-[#897765]">
                Tổng phiếu xuất
              </span>

              <span className="rounded-xl bg-[#f5eee4] p-3 text-[#8b6848]">
                <FiPackage size={21} />
              </span>
            </div>

            <p className="mt-3 text-3xl font-bold">
              {phieu.length}
            </p>

            <p className="mt-1 text-xs text-[#a18d79]">
              100 phiếu gần nhất
            </p>
          </div>


          {/* Tổng số dòng nguyên liệu xuất */}
          <div className="rounded-2xl border border-[#eadfce] bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-sm text-[#897765]">
                Tổng dòng nguyên liệu xuất
              </span>

              <span className="rounded-xl bg-[#f5eee4] p-3 text-[#8b6848]">
                <FiArrowUpCircle size={21} />
              </span>
            </div>

            <p className="mt-3 text-3xl font-bold">
              {totalItems}
            </p>

            <p className="mt-1 text-xs text-[#a18d79]">
              Theo 100 phiếu gần nhất
            </p>
          </div>
        </div>


        {/* ==============================================
            17.5. DANH SÁCH PHIẾU XUẤT
        ============================================== */}
        <div className="rounded-2xl border border-[#eadfce] bg-white shadow-sm">

          {/* Tiêu đề và ô tìm kiếm */}
          <div className="flex flex-col justify-between gap-3 border-b border-[#eee5d9] p-5 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-bold">
                Danh sách phiếu xuất
              </h2>

              <p className="mt-1 text-xs text-[#9a8876]">
                Tra cứu lịch sử xuất nguyên liệu
              </p>
            </div>

            {/* Tìm kiếm phiếu xuất */}
            <div className="relative w-full sm:max-w-xs">
              <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-[#a18d79]" />

              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Tìm mã phiếu, lý do..."
                className="w-full rounded-xl border border-[#e6dacb] py-2.5 pl-10 pr-3 text-sm outline-none focus:border-[#9b7957]"
              />
            </div>
          </div>


          {/* Bảng danh sách phiếu xuất */}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead className="bg-[#faf7f2] text-xs uppercase text-[#927d68]">
                <tr>
                  <th className="px-5 py-4">Mã phiếu</th>
                  <th className="px-5 py-4">Ngày xuất</th>
                  <th className="px-5 py-4">Lý do</th>
                  <th className="px-5 py-4">Số nguyên liệu</th>
                  <th className="px-5 py-4">Ghi chú</th>
                  <th className="px-5 py-4 text-center">Chi tiết</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#f0e9df]">

                {/* Trạng thái đang tải */}
                {loading ? (
                  <tr>
                    <td colSpan="6" className="p-10 text-center text-[#998674]">
                      Đang tải dữ liệu...
                    </td>
                  </tr>

                ) : filtered.length === 0 ? (

                  /* Không có phiếu phù hợp */
                  <tr>
                    <td colSpan="6" className="p-10 text-center text-[#998674]">
                      Không có phiếu xuất phù hợp.
                    </td>
                  </tr>

                ) : (

                  /* Hiển thị danh sách phiếu */
                  filtered.map(p => (
                    <tr key={p.id} className="hover:bg-[#fdfbf8]">

                      <td className="px-5 py-4 font-semibold">
                        {p.ma_phieu || `PX${p.id}`}
                      </td>

                      <td className="px-5 py-4">
                        {dateTimeText(p.ngay_xuat)}
                      </td>

                      <td className="px-5 py-4">
                        <span className="rounded-full bg-[#f5eee4] px-3 py-1 text-xs">
                          {reasonLabel(p.ly_do)}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        {p.items?.length || 0} dòng
                      </td>

                      <td className="max-w-[220px] truncate px-5 py-4 text-[#897765]">
                        {p.ghi_chu || "—"}
                      </td>

                      {/* Nút xem chi tiết */}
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
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>


      {/* ==================================================
          18. MODAL TẠO PHIẾU XUẤT KHO
      ================================================== */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-3 py-8">
          <form
            onSubmit={submit}
            className="w-full max-w-4xl rounded-2xl bg-white shadow-2xl"
          >

            {/* ----------------------------------------------
                18.1. HEADER FORM
            ---------------------------------------------- */}
            <div className="flex items-center justify-between border-b p-5">
              <div>
                <h2 className="text-xl font-bold">
                  Tạo phiếu xuất kho
                </h2>

                <p className="mt-1 text-xs text-[#9a8876]">
                  Chọn nguyên liệu, lô cần trừ và số lượng xuất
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


            {/* ----------------------------------------------
                18.2. NỘI DUNG FORM
            ---------------------------------------------- */}
            <div className="space-y-5 p-5">

              {/* Hiển thị lỗi khi nhập hoặc lưu phiếu */}
              {error && (
                <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                  <FiAlertTriangle className="mr-2 inline" />
                  {error}
                </div>
              )}


              {/* ------------------------------------------
                  18.2.1. CHỌN LÝ DO XUẤT
              ------------------------------------------ */}
              <label className="block text-sm font-medium text-[#806c59]">
                Lý do xuất

                <select
                  value={lyDo}
                  onChange={e => setLyDo(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#e2d7c9] bg-white p-3"
                >
                  {reasons.map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>


              {/* Cảnh báo khi xuất nguyên liệu hết hạn */}
              {lyDo === "het_han" && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  <FiAlertTriangle className="mr-2 inline" />
                  Phiếu này dùng để ghi nhận nguyên liệu hết hạn.
                  Không sử dụng nguyên liệu hết hạn để chế biến món ăn.
                </div>
              )}


              {/* ------------------------------------------
                  18.2.2. DANH SÁCH NGUYÊN LIỆU XUẤT
              ------------------------------------------ */}
              {items.map((item, index) => {

                // Tìm nguyên liệu đang được chọn
                const selectedIngredient = nguyenLieu.find(
                  n => String(n.id) === String(item.nguyen_lieu_id)
                );

                // Lấy danh sách lô của nguyên liệu
                const itemLots = selectedIngredient
                  ? lotsOf(selectedIngredient.id)
                  : [];

                // Tìm lô đang được chọn
                const selectedLot = itemLots.find(
                  l => String(l.lo_id) === String(item.lo_id)
                );

                // Xác định tồn kho hoặc số lượng còn lại của lô
                const stock = Number(selectedIngredient?.so_luong_ton || 0);

                const remaining = selectedLot
                  ? selectedLot.con
                  : stock;

                return (
                  <div
                    key={index}
                    className="rounded-xl border border-[#e9dfd2] bg-[#fdfbf8] p-4"
                  >

                    {/* Tiêu đề dòng nguyên liệu và nút xóa */}
                    <div className="mb-3 flex items-center justify-between">
                      <span className="text-sm font-semibold">
                        Nguyên liệu {index + 1}
                      </span>

                      <button
                        type="button"
                        onClick={() => removeItem(index)}
                        className="text-red-500 disabled:opacity-30"
                        disabled={items.length === 1}
                      >
                        <FiTrash2 />
                      </button>
                    </div>


                    {/* --------------------------------------
                        18.2.2.1. CHỌN NGUYÊN LIỆU VÀ SỐ LƯỢNG
                    -------------------------------------- */}
                    <div className="grid gap-3 sm:grid-cols-2">

                      {/* Chọn nguyên liệu */}
                      <label className="text-xs font-medium text-[#806c59]">
                        Nguyên liệu

                        <select
                          required
                          value={String(item.nguyen_lieu_id || "")}
                          onChange={e =>
                            updateItem(index, {
                              nguyen_lieu_id: e.target.value,
                              lo_id: ""
                            })
                          }
                          className="mt-1 w-full rounded-lg border border-[#e2d7c9] bg-white p-2.5 text-sm"
                        >
                          <option value="">
                            Chọn nguyên liệu
                          </option>

                          {nguyenLieu.map(n => (
                            <option key={n.id} value={String(n.id)}>
                              {n.ten} ({n.don_vi})
                            </option>
                          ))}
                        </select>
                      </label>


                      {/* Nhập số lượng xuất */}
                      <label className="text-xs font-medium text-[#806c59]">
                        Số lượng xuất

                        <input
                          required
                          type="number"
                          min="0.001"
                          step="0.001"
                          max={remaining > 0 ? remaining : undefined}
                          value={item.so_luong}
                          onChange={e =>
                            updateItem(index, { so_luong: e.target.value })
                          }
                          className="mt-1 w-full rounded-lg border border-[#e2d7c9] p-2.5 text-sm"
                        />
                      </label>
                    </div>


                    {/* --------------------------------------
                        18.2.2.2. CHỌN LÔ NGUYÊN LIỆU
                    -------------------------------------- */}
                    {selectedIngredient && (
                      <label className="mt-3 block text-xs font-medium text-[#806c59]">
                        Lô cần xuất

                        <select
                          value={String(item.lo_id || "")}
                          onChange={e =>
                            updateItem(index, { lo_id: e.target.value })
                          }
                          className="mt-1 w-full rounded-lg border border-[#e2d7c9] bg-white p-2.5 text-sm"
                        >
                          <option value="">
                            Tự động: lô còn hạn gần nhất
                          </option>

                          {itemLots.map(l => {
                            const d = daysLeft(l.han);
                            const expired = d !== null && d < 0;

                            return (
                              <option key={l.lo_id} value={String(l.lo_id)}>
                                Lô {l.so_lo || `#${l.lo_id}`}
                                {" · "}HSD {hsdText(l.han)}
                                {expired ? " (ĐÃ HẾT HẠN)" : ""}
                                {" · "}còn {l.con} {l.don_vi || selectedIngredient.don_vi}
                              </option>
                            );
                          })}
                        </select>

                        {/* Thông báo khi không tìm thấy lô còn hàng */}
                        {itemLots.length === 0 && (
                          <span className="mt-1 block text-[#927b69]">
                            Chưa thấy lô còn hàng, hệ thống sẽ tự chọn lô khi lưu.
                          </span>
                        )}
                      </label>
                    )}


                    {/* --------------------------------------
                        18.2.2.3. THÔNG TIN TỒN KHO VÀ CẢNH BÁO
                    -------------------------------------- */}
                    {selectedIngredient && (
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#f5f1ea] p-3 text-sm">

                        {/* Số lượng còn lại */}
                        <span className="text-[#806c59]">
                          {selectedLot ? "Lô này còn: " : "Tồn hiện tại: "}

                          <strong>
                            {remaining} {selectedIngredient.don_vi}
                          </strong>
                        </span>

                        <div className="flex items-center gap-3">

                          {/* Xuất toàn bộ số lượng còn lại của lô */}
                          {selectedLot && (
                            <button
                              type="button"
                              onClick={() =>
                                updateItem(index, {
                                  so_luong: String(selectedLot.con)
                                })
                              }
                              className="rounded-lg border border-[#dfd2c2] bg-white px-3 py-1 text-xs font-semibold text-[#765640] hover:bg-[#f8f1e7]"
                            >
                              Xuất cả lô
                            </button>
                          )}

                          {/* Cảnh báo số lượng xuất vượt tồn */}
                          {Number(item.so_luong) > remaining && (
                            <span className="text-red-600">
                              <FiAlertTriangle className="mr-1 inline" />

                              {selectedLot
                                ? "Vượt số lượng lô"
                                : "Vượt tồn kho"}
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}


              {/* ------------------------------------------
                  18.2.3. THÊM NGUYÊN LIỆU
              ------------------------------------------ */}
              <button
                type="button"
                onClick={addItem}
                className="flex items-center gap-2 rounded-lg border border-dashed border-[#b99b7b] px-4 py-3 text-sm font-semibold text-[#76543d] hover:bg-[#faf6f0]"
              >
                <FiPlus /> Thêm nguyên liệu
              </button>


              {/* ------------------------------------------
                  18.2.4. GHI CHÚ PHIẾU XUẤT
              ------------------------------------------ */}
              <label className="block text-sm font-medium text-[#806c59]">
                Ghi chú

                <textarea
                  rows="3"
                  value={ghiChu}
                  onChange={e => setGhiChu(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#e2d7c9] p-3 text-sm"
                  placeholder="Ghi chú phiếu xuất..."
                />
              </label>
            </div>


            {/* ----------------------------------------------
                18.3. NÚT HỦY VÀ LƯU PHIẾU
            ---------------------------------------------- */}
            <div className="flex justify-end gap-2 border-t p-5">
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
                {saving ? "Đang lưu..." : "Lưu phiếu xuất"}
              </button>
            </div>
          </form>
        </div>
      )}


      {/* ==================================================
          19. MODAL XEM CHI TIẾT PHIẾU XUẤT
      ================================================== */}
      {detail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-3">
          <div className="my-5 w-full max-w-3xl rounded-2xl bg-white shadow-2xl">

            {/* ----------------------------------------------
                19.1. HEADER CHI TIẾT PHIẾU
            ---------------------------------------------- */}
            <div className="flex items-center justify-between border-b p-5">
              <div>
                <h2 className="text-xl font-bold">
                  Chi tiết phiếu xuất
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


            {/* ----------------------------------------------
                19.2. THÔNG TIN PHIẾU XUẤT
            ---------------------------------------------- */}
            <div className="space-y-4 p-5">
              <p className="text-sm text-[#806c59]">
                Ngày xuất: {dateTimeText(detail.ngay_xuat)}
                {" · "}
                Lý do: {reasonLabel(detail.ly_do)}
              </p>


              {/* ------------------------------------------
                  19.3. BẢNG CHI TIẾT NGUYÊN LIỆU
              ------------------------------------------ */}
              <div className="overflow-x-auto">
                <table className="w-full min-w-[520px] text-sm">
                  <thead className="bg-[#faf7f2]">
                    <tr>
                      <th className="p-3 text-left">Nguyên liệu</th>
                      <th className="p-3 text-left">Lô</th>
                      <th className="p-3 text-right">Số lượng xuất</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y">
                    {(detail.items || []).map((i, index) => (
                      <tr key={index}>

                        {/* Tên nguyên liệu */}
                        <td className="p-3">
                          {i.nguyen_lieu_ten}
                        </td>

                        {/* Mã phiếu nhập và hạn sử dụng của lô */}
                        <td className="p-3 text-[#806c59]">
                          {i.chi_tiet_nhap_id
                            ? `${i.ma_phieu_nhap || `#${i.chi_tiet_nhap_id}`} · HSD ${hsdText(i.han_su_dung)}`
                            : "—"}
                        </td>

                        {/* Số lượng xuất */}
                        <td className="p-3 text-right font-semibold">
                          {i.so_luong} {i.don_vi}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>


              {/* ------------------------------------------
                  19.4. GHI CHÚ PHIẾU
              ------------------------------------------ */}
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