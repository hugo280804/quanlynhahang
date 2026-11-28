import { useEffect, useMemo, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import {
  FiSearch,
  FiRefreshCw,
  FiArrowRight,
  FiCoffee,
  FiSliders,
  FiX,
  FiHeart,
  FiPackage,
  FiTag,
  FiCheckCircle,
} from "react-icons/fi";

import { getMonAn, getDanhMuc } from "../../services/monAnService";
import MonAnCard from "./components/MonAnCard";
import comboService from "../../services/comboService";
const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

const ANH_MAC_DINH =
  "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=1000&q=85";

const getList = (response) => {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.data?.data)) return response.data.data;
  if (Array.isArray(response?.data?.combos)) return response.data.combos;
  if (Array.isArray(response?.combos)) return response.combos;
  return [];
};

const getCategoryId = (item) =>
  item?.id ??
  item?.danh_muc_id ??
  item?.id_danh_muc ??
  item?.ma_danh_muc;

const getCategoryName = (item) =>
  item?.ten_danh_muc ||
  item?.ten ||
  item?.ten_danh_muc_mon ||
  "";

const getDishName = (item) =>
  item?.ten_mon || item?.ten || item?.ten_mon_an || "";

const getComboId = (combo) =>
  combo?.id ??
  combo?.combo_id ??
  combo?.id_combo;

const getComboName = (combo) =>
  combo?.ten_combo ||
  combo?.ten_combo_an ||
  combo?.ten ||
  combo?.ten_goi ||
  "Combo Cơm Việt";

const getComboPrice = (combo) =>
  Number(
    combo?.gia_combo ??
    combo?.gia_ban ??
    combo?.gia_khuyen_mai ??
    combo?.gia ??
    0
  );

const getComboOriginalPrice = (combo) =>
  Number(
    combo?.gia_goc ??
    combo?.tong_gia_mon ??
    combo?.tong_gia ??
    combo?.gia_ban_le ??
    0
  );

const getImageUrl = (image) => {
  if (!image || typeof image !== "string") return ANH_MAC_DINH;

  const value = image.trim();

  if (/^https?:\/\//i.test(value)) return value;

  return `${API_URL}${value.startsWith("/") ? "" : "/"}${value}`;
};

const getComboItems = (combo) => {
  const possibleLists = [
    combo?.chi_tiet_combo,
    combo?.danh_sach_mon,
    combo?.mon_an,
    combo?.chiTietCombo,
    combo?.items,
    combo?.chi_tiet,
  ];

  return possibleLists.find(Array.isArray) || [];
};

const getComboItemName = (item) =>
  item?.ten_mon ||
  item?.ten_mon_an ||
  item?.ten ||
  item?.mon_an?.ten_mon ||
  item?.mon_an?.ten_mon_an ||
  item?.mon_an?.ten ||
  item?.thong_tin_mon?.ten_mon ||
  "Món thành phần";

const formatMoney = (value) =>
  `${Number(value || 0).toLocaleString("vi-VN")}đ`;

function ComboCard({ combo }) {
  const ten = getComboName(combo);
  const gia = getComboPrice(combo);
  const giaGoc = getComboOriginalPrice(combo);
  const anh = getImageUrl(
    combo?.hinh_anh ||
    combo?.hinhAnh ||
    combo?.anh ||
    combo?.anh_combo
  );

  const moTa =
    combo?.mo_ta ||
    combo?.mo_ta_combo ||
    combo?.mo_ta_ngan ||
    "Sự kết hợp hài hòa của những món ngon thân thuộc, dành cho bữa cơm sum vầy.";

  const monThanhPhan = getComboItems(combo);
  const tietKiem = giaGoc > gia ? giaGoc - gia : 0;

  return (
    <article className="group flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-[#e8dcc9] bg-[#fffdf8] p-3 transition-all duration-500 hover:-translate-y-1 hover:border-[#d7bd94] hover:shadow-[0_18px_38px_rgba(82,58,34,0.12)]">
      <div className="relative overflow-hidden rounded-xl bg-[#eee3d2]">
        <img
          src={anh}
          alt={ten}
          loading="lazy"
          onError={(event) => {
            event.currentTarget.onerror = null;
            event.currentTarget.src = ANH_MAC_DINH;
          }}
          className="h-[240px] w-full object-cover transition-transform duration-700 group-hover:scale-105 sm:h-[270px]"
        />

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#291b10]/35 via-transparent to-transparent" />

        <span className="absolute left-3 top-3 inline-flex items-center gap-2 rounded-full border border-white/60 bg-[#fffaf0]/95 px-3 py-2 text-[10px] font-bold uppercase tracking-wide text-[#735333] shadow-sm">
          <FiPackage size={14} />
          Combo Cơm Việt
        </span>

        {tietKiem > 0 && (
          <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-[#624735] px-3 py-2 text-xs font-bold text-white shadow-md">
            <FiTag size={13} />
            Tiết kiệm {formatMoney(tietKiem)}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col px-2 pb-3 pt-5">
        <h3 className="font-serif text-xl font-semibold leading-snug text-[#493426] transition-colors group-hover:text-[#9a7242]">
          {ten}
        </h3>

        <p className="mt-2 line-clamp-2 min-h-[48px] text-sm leading-6 text-[#817363]">
          {moTa}
        </p>

        {monThanhPhan.length > 0 && (
          <div className="mt-4 rounded-xl border border-[#eee3d4] bg-[#f8f2e9] p-3.5">
            <p className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-[#765638]">
              <FiCoffee size={15} />
              Các món trong combo
            </p>

            <ul className="space-y-2">
              {monThanhPhan.slice(0, 4).map((item, index) => {
                const soLuong =
                  item?.so_luong ??
                  item?.soluong ??
                  item?.quantity;

                return (
                  <li
                    key={
                      item?.id ??
                      item?.mon_an_id ??
                      item?.mon_id ??
                      index
                    }
                    className="flex items-start gap-2 text-xs leading-5 text-[#776956]"
                  >
                    <FiCheckCircle
                      size={14}
                      className="mt-0.5 shrink-0 text-[#a67c45]"
                    />
                    <span>
                      {getComboItemName(item)}
                      {soLuong != null && Number(soLuong) > 0
                        ? ` × ${soLuong}`
                        : ""}
                    </span>
                  </li>
                );
              })}
            </ul>

            {monThanhPhan.length > 4 && (
              <p className="mt-2 text-xs text-[#99856c]">
                Và {monThanhPhan.length - 4} món khác
              </p>
            )}
          </div>
        )}

        <div className="mt-auto pt-5">
          <div className="flex flex-wrap items-end justify-between gap-3 border-t border-[#eee4d6] pt-4">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#99856c]">
                Giá combo
              </p>

              <p className="mt-1 text-xl font-bold text-[#946b3c]">
                {formatMoney(gia)}
              </p>

              {tietKiem > 0 && (
                <p className="mt-1 text-xs text-[#9b8b78] line-through">
                  {formatMoney(giaGoc)}
                </p>
              )}
            </div>

            <Link
              to="/dat-ban"
              className="inline-flex min-h-10 items-center gap-2 rounded-full bg-[#624735] px-4 text-xs font-bold text-white transition hover:bg-[#8a6847]"
            >
              Đặt bàn
              <FiArrowRight size={15} />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}

export default function ThucDon() {
  const [monAn, setMonAn] = useState([]);
  const [danhMuc, setDanhMuc] = useState([]);
  const [danhSachCombo, setDanhSachCombo] = useState([]);

  const [tuKhoa, setTuKhoa] = useState("");
  const [danhMucChon, setDanhMucChon] = useState("tat-ca");
  const [tabHienTai, setTabHienTai] = useState("mon-an");

  const [loading, setLoading] = useState(true);
  const [loadingCombo, setLoadingCombo] = useState(true);
  const [error, setError] = useState("");
  const [loiCombo, setLoiCombo] = useState("");

  const taiDuLieu = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [monData, danhMucData] = await Promise.all([
        getMonAn(),
        getDanhMuc(),
      ]);

      const danhSachMon = getList(monData);
      const danhSachDanhMuc = getList(danhMucData);

      setMonAn(
        danhSachMon.filter((mon) => {
          const trangThai = String(
            mon?.trang_thai ?? mon?.trangThai ?? ""
          ).toLowerCase();

          return (
            !trangThai ||
            ["dang_ban", "hoat_dong"].includes(trangThai)
          );
        })
      );

      setDanhMuc(
        danhSachDanhMuc.filter((dm) => {
          const trangThai = String(
            dm?.trang_thai ?? dm?.trangThai ?? ""
          ).toLowerCase();

          return !trangThai || trangThai === "hoat_dong";
        })
      );
    } catch (err) {
      console.error("Lỗi tải thực đơn:", err);
      setError(
        "Chưa thể tải thực đơn. Vui lòng kiểm tra kết nối máy chủ và thử lại."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  


const taiCombo = useCallback(async () => {
  try {
    setLoadingCombo(true);
    setLoiCombo("");

    const response = await comboService.getCombos();
    const payload = response.data;

    console.log("Dữ liệu combo:", payload);

    if (!payload?.success) {
      throw new Error(payload?.message || "Không tải được combo.");
    }

    const danhSach = Array.isArray(payload.data)
      ? payload.data
      : [];

    setDanhSachCombo(
      danhSach.filter(
        (combo) =>
          String(combo.trang_thai || "").toLowerCase() === "dang_ban"
      )
    );
  } catch (error) {
    console.error("Lỗi tải combo:", error);
    console.error("URL:", error.config?.url);
    console.error("Phản hồi lỗi:", error.response?.data);

    setDanhSachCombo([]);
    setLoiCombo(
      error.response
        ? `Lỗi API (${error.response.status}): ${
            error.response.data?.message || "Không tải được combo."
          }`
        : `Không kết nối được máy chủ: ${error.message}`
    );
  } finally {
    setLoadingCombo(false);
  }
}, []);

useEffect(() => {
  taiDuLieu();
  taiCombo();
}, [taiDuLieu, taiCombo]);

  const danhSachHienThi = useMemo(() => {
    const tuKhoaChuan = tuKhoa.trim().toLocaleLowerCase("vi");

    return monAn.filter((mon) => {
      const tenMon = getDishName(mon).toLocaleLowerCase("vi");

      const moTa = String(
        mon?.mo_ta || mon?.mo_ta_ngan || ""
      ).toLocaleLowerCase("vi");

      const idDanhMuc =
        mon?.danh_muc_id ??
        mon?.id_danh_muc ??
        mon?.ma_danh_muc ??
        mon?.danhMucId ??
        mon?.danh_muc?.id;

      const tenDanhMucMon =
        mon?.ten_danh_muc ||
        mon?.ten_danh_muc_mon ||
        (typeof mon?.danh_muc === "string"
          ? mon.danh_muc
          : mon?.danh_muc?.ten_danh_muc || "");

      const danhMucDuocChon =
        danhMucChon === "tat-ca" ||
        String(idDanhMuc) === String(danhMucChon) ||
        String(tenDanhMucMon) === String(danhMucChon);

      const khopTuKhoa =
        !tuKhoaChuan ||
        tenMon.includes(tuKhoaChuan) ||
        moTa.includes(tuKhoaChuan) ||
        String(tenDanhMucMon)
          .toLocaleLowerCase("vi")
          .includes(tuKhoaChuan);

      return danhMucDuocChon && khopTuKhoa;
    });
  }, [monAn, tuKhoa, danhMucChon]);

  const xoaBoLoc = () => {
    setTuKhoa("");
    setDanhMucChon("tat-ca");
  };

  const lamMoi = () => {
    taiDuLieu();

    if (tabHienTai === "combo") {
      taiCombo();
    }
  };

  return (
    <main className="min-h-screen bg-[#fffdf8] text-[#493426]">
      {/* BANNER THỰC ĐƠN */}
      <section className="relative isolate overflow-hidden bg-[#453323]">
        <img
          src="https://cdnv2.tgdd.vn/mwg-static/common/Common/Hinh%20thumb%20t02%201200676%20%2817%29.jpg"
          alt="Bữa ăn với những món ăn thân thuộc"
          className="absolute inset-0 -z-20 h-full w-full object-cover object-center"
        />

        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#291d13]/95 via-[#39291c]/80 to-[#39291c]/40" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#291d13]/45 to-transparent" />

        <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-28 lg:py-32">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-3 rounded-full border border-[#e4c58f]/35 bg-[#38281b]/45 px-4 py-2.5 backdrop-blur-sm">
              <FiCoffee className="text-[#e8c58a]" size={16} />
              <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#f0d6a5] sm:text-xs">
                Bếp nhà Cơm Việt
              </span>
            </div>

            <h1 className="mt-7 font-serif text-5xl font-semibold leading-[1.12] text-[#fffaf0] sm:text-6xl lg:text-7xl">
              Món ngon quê nhà,
              <span className="mt-3 block font-normal italic text-[#e8c58a]">
                đậm đà vị thân quen.
              </span>
            </h1>

            <p className="mt-6 max-w-xl text-sm leading-8 text-white/80 sm:text-base sm:leading-9">
              Từ niêu cơm nóng, món kho đậm vị đến bát canh rau thanh mát,
              cùng khám phá những hương vị gần gũi làm nên bữa cơm Việt
              trọn vẹn.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href="#danh-sach-mon"
                onClick={() => setTabHienTai("mon-an")}
                className="inline-flex min-h-12 items-center gap-3 rounded-full bg-[#d7b477] px-6 text-sm font-bold text-[#382719] transition hover:bg-[#ebcb96]"
              >
                Khám phá món ngon
                <FiArrowRight size={17} />
              </a>

              <Link
                to="/dat-ban"
                className="inline-flex min-h-12 items-center gap-3 rounded-full border border-white/40 bg-white/5 px-6 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white hover:text-[#493426]"
              >
                Đặt bàn cùng gia đình
              </Link>
            </div>

            <div className="mt-10 flex items-center gap-3 border-t border-white/20 pt-6">
              <FiHeart size={19} className="shrink-0 text-[#e8c58a]" />
              <p className="font-serif text-base italic text-white/85 sm:text-lg">
                Ngon một bữa cơm, ấm cả tình thân.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* KHU VỰC THỰC ĐƠN */}
      <section
        id="danh-sach-mon"
        className="relative overflow-hidden bg-[#f8f3e9] py-16 sm:py-20 lg:py-24"
      >
        <div className="pointer-events-none absolute -right-24 top-20 h-80 w-80 rounded-full border border-[#d8c39f]/25" />
        <div className="pointer-events-none absolute -right-12 top-32 h-56 w-56 rounded-full border border-[#d8c39f]/20" />

        <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
          {/* TIÊU ĐỀ */}
          <div className="mb-10 max-w-2xl">
            <div className="inline-flex items-center gap-3 rounded-full border border-[#e4d4bc] bg-[#fffaf2] px-4 py-2">
              <span className="h-2 w-2 rounded-full bg-[#a67c45]" />
              <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#89653c] sm:text-xs">
                Hương vị từ căn bếp Việt
              </span>
            </div>

            <h2 className="mt-5 font-serif text-4xl font-semibold leading-tight text-[#493426] sm:text-5xl">
              Hôm nay ăn gì?
              <span className="mt-2 block font-normal italic text-[#a67c45]">
                Chọn món ngon cho bữa cơm nhà.
              </span>
            </h2>

            <p className="mt-4 max-w-xl text-sm leading-8 text-[#81715f] sm:text-base">
              Tìm món yêu thích hoặc chọn một combo tiện lợi để cùng
              thưởng thức những hương vị thân quen của Cơm Việt.
            </p>
          </div>

          {/* TAB MÓN ĂN / COMBO */}
          <div className="mb-7 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setTabHienTai("mon-an")}
              className={`inline-flex min-h-12 items-center gap-2 rounded-full border px-6 text-sm font-semibold transition ${
                tabHienTai === "mon-an"
                  ? "border-[#624735] bg-[#624735] text-white shadow-md"
                  : "border-[#e4d8c7] bg-[#fffdf8] text-[#624735] hover:border-[#c6a16b] hover:bg-[#f3e8d7]"
              }`}
            >
              <FiCoffee size={17} />
              Món ăn
              <span className="rounded-full bg-white/15 px-2 py-0.5 text-xs">
                {monAn.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setTabHienTai("combo")}
              className={`inline-flex min-h-12 items-center gap-2 rounded-full border px-6 text-sm font-semibold transition ${
                tabHienTai === "combo"
                  ? "border-[#624735] bg-[#624735] text-white shadow-md"
                  : "border-[#e4d8c7] bg-[#fffdf8] text-[#624735] hover:border-[#c6a16b] hover:bg-[#f3e8d7]"
              }`}
            >
              <FiPackage size={17} />
              Combo tiết kiệm
              <span className="rounded-full bg-[#d7b477] px-2 py-0.5 text-xs font-bold text-[#382719]">
                {danhSachCombo.length}
              </span>
            </button>
          </div>

          {/* GIỚI THIỆU COMBO */}
          {tabHienTai === "combo" && (
            <div className="mb-8 overflow-hidden rounded-2xl border border-[#e6d6bd] bg-[#f1e6d4] p-5 sm:p-7">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#8b6539]">
                Bữa ngon thêm trọn vẹn
              </p>
              <h3 className="mt-2 font-serif text-2xl font-semibold text-[#493426] sm:text-3xl">
                Combo ngon, đủ vị cho cả nhà
              </h3>
              <p className="mt-2 max-w-2xl text-sm leading-7 text-[#81715f]">
                Những set món được kết hợp hài hòa, thuận tiện lựa chọn
                cho bữa cơm gia đình và những buổi gặp gỡ thân mật.
              </p>
            </div>
          )}

          {/* THANH TÌM KIẾM VÀ LÀM MỚI */}
          <div className="mb-7 rounded-2xl border border-[#e8dcc9] bg-[#fffdf8] p-3 shadow-[0_8px_24px_rgba(83,59,35,0.04)] sm:p-4">
            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <FiSearch
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9b8875]"
                  size={19}
                />

                <input
                  type="search"
                  value={tuKhoa}
                  onChange={(event) => setTuKhoa(event.target.value)}
                  placeholder={
                    tabHienTai === "mon-an"
                      ? "Bạn muốn ăn món gì hôm nay?"
                      : "Tìm món ăn để chuyển sang tab Món ăn"
                  }
                  aria-label="Tìm kiếm thực đơn"
                  className="h-12 w-full rounded-xl border border-[#eee3d4] bg-[#faf6ef] pl-12 pr-4 text-sm text-[#493426] outline-none transition placeholder:text-[#aa9c8d] focus:border-[#b28b53] focus:bg-white focus:ring-4 focus:ring-[#c6a16b]/10 sm:h-14"
                  disabled={tabHienTai === "combo"}
                />
              </div>

              <button
                type="button"
                onClick={lamMoi}
                disabled={loading || (tabHienTai === "combo" && loadingCombo)}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-[#e4d4bc] bg-[#f8f1e6] px-5 text-sm font-semibold text-[#624735] transition hover:bg-[#eee2d1] disabled:cursor-not-allowed disabled:opacity-60 sm:h-14"
              >
                <FiRefreshCw
                  className={
                    loading || loadingCombo ? "animate-spin" : ""
                  }
                  size={16}
                />
                Làm mới
              </button>
            </div>
          </div>

          {/* TAB MÓN ĂN */}
          {tabHienTai === "mon-an" && (
            <>
              {/* DANH MỤC */}
              <div className="mb-8">
                <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-[#624735]">
                  <FiSliders size={17} />
                  <span>Chọn hương vị bạn yêu thích</span>
                </div>

                <div className="flex gap-2.5 overflow-x-auto pb-3">
                  <button
                    type="button"
                    onClick={() => setDanhMucChon("tat-ca")}
                    className={`shrink-0 rounded-full border px-5 py-3 text-sm font-semibold transition ${
                      danhMucChon === "tat-ca"
                        ? "border-[#624735] bg-[#624735] text-white shadow-sm"
                        : "border-[#e4d8c7] bg-[#fffdf8] text-[#73583d] hover:border-[#c6a16b] hover:bg-[#f3e8d7]"
                    }`}
                  >
                    Tất cả món
                  </button>

                  {danhMuc.map((dm, index) => {
                    const id = getCategoryId(dm);
                    const ten = getCategoryName(dm);

                    if (id == null || !ten) return null;

                    const dangChon =
                      String(danhMucChon) === String(id);

                    return (
                      <button
                        key={id ?? index}
                        type="button"
                        onClick={() => setDanhMucChon(String(id))}
                        className={`shrink-0 rounded-full border px-5 py-3 text-sm font-semibold transition ${
                          dangChon
                            ? "border-[#624735] bg-[#624735] text-white shadow-sm"
                            : "border-[#e4d8c7] bg-[#fffdf8] text-[#73583d] hover:border-[#c6a16b] hover:bg-[#f3e8d7]"
                        }`}
                      >
                        {ten}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* SỐ LƯỢNG VÀ BỘ LỌC */}
              <div className="mb-7 flex flex-wrap items-center justify-between gap-3 border-b border-[#e5d8c4] pb-5">
                <div>
                  <p className="font-serif text-xl font-semibold text-[#493426]">
                    Thực đơn nhà mình
                  </p>
                  <p className="mt-1 text-xs text-[#897968]">
                    {loading
                      ? "Đang chuẩn bị danh sách món ngon..."
                      : `${danhSachHienThi.length} món ăn đang hiển thị`}
                  </p>
                </div>

                {(tuKhoa || danhMucChon !== "tat-ca") && (
                  <button
                    type="button"
                    onClick={xoaBoLoc}
                    className="inline-flex items-center gap-2 rounded-full border border-[#e4d4bc] bg-[#fffdf8] px-4 py-2.5 text-xs font-semibold text-[#765638] transition hover:bg-[#f1e5d3]"
                  >
                    <FiX size={15} />
                    Xóa bộ lọc
                  </button>
                )}
              </div>

              {/* LỖI MÓN ĂN */}
              {error && (
                <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
                  <p>{error}</p>
                  <button
                    type="button"
                    onClick={taiDuLieu}
                    className="mt-3 font-semibold underline"
                  >
                    Thử tải lại
                  </button>
                </div>
              )}

              {/* DANH SÁCH MÓN */}
              {!error && loading ? (
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-7">
                  {[1, 2, 3, 4, 5, 6].map((item) => (
                    <div
                      key={item}
                      className="rounded-2xl border border-[#e8dcc9] bg-[#fffdf8] p-3"
                    >
                      <div className="aspect-[4/3] animate-pulse rounded-xl bg-[#e9decd]" />
                      <div className="px-2 pb-3 pt-5">
                        <div className="h-5 w-2/3 animate-pulse rounded bg-[#e9decd]" />
                        <div className="mt-4 h-4 w-full animate-pulse rounded bg-[#f0e7db]" />
                        <div className="mt-3 h-4 w-1/3 animate-pulse rounded bg-[#f0e7db]" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : !error && danhSachHienThi.length > 0 ? (
                <div className="grid grid-cols-1 items-stretch gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-7">
                  {danhSachHienThi.map((mon, index) => (
                    <div
                      key={
                        mon.id ??
                        mon.mon_an_id ??
                        mon.id_mon_an ??
                        index
                      }
                      className="min-w-0"
                    >
                      <MonAnCard mon={mon} />
                    </div>
                  ))}
                </div>
              ) : !error ? (
                <div className="rounded-2xl border border-dashed border-[#d8c6ac] bg-[#fffaf2] px-6 py-16 text-center">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#efe2ce] text-[#8a6847]">
                    <FiCoffee size={27} strokeWidth={1.5} />
                  </div>

                  <h3 className="mt-5 font-serif text-2xl font-semibold text-[#493426]">
                    Chưa tìm thấy món ăn phù hợp
                  </h3>

                  <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-[#85786a]">
                    Bạn thử tìm bằng tên món khác hoặc chọn lại danh mục nhé.
                    Còn nhiều hương vị quê nhà đang chờ bạn khám phá.
                  </p>

                  <button
                    type="button"
                    onClick={xoaBoLoc}
                    className="mt-6 inline-flex min-h-12 items-center gap-3 rounded-full bg-[#624735] px-6 text-sm font-semibold text-white transition hover:bg-[#8a6847]"
                  >
                    Xem tất cả món ăn
                    <FiArrowRight size={17} />
                  </button>
                </div>
              ) : null}
            </>
          )}

          {/* TAB COMBO */}
          {tabHienTai === "combo" && (
            <>
              <div className="mb-7 flex flex-wrap items-center justify-between gap-3 border-b border-[#e5d8c4] pb-5">
                <div>
                  <p className="font-serif text-xl font-semibold text-[#493426]">
                    Combo dành cho bạn
                  </p>
                  <p className="mt-1 text-xs text-[#897968]">
                    {loadingCombo
                      ? "Đang tải các combo..."
                      : `${danhSachCombo.length} combo đang hiển thị`}
                  </p>
                </div>
              </div>

              {loiCombo ? (
                <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
                  <p>{loiCombo}</p>
                  <button
                    type="button"
                    onClick={taiCombo}
                    className="mt-3 font-semibold underline"
                  >
                    Thử tải lại
                  </button>
                </div>
              ) : loadingCombo ? (
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-7">
                  {[1, 2, 3].map((item) => (
                    <div
                      key={item}
                      className="rounded-2xl border border-[#e8dcc9] bg-[#fffdf8] p-3"
                    >
                      <div className="aspect-[4/3] animate-pulse rounded-xl bg-[#e9decd]" />
                      <div className="px-2 pb-3 pt-5">
                        <div className="h-5 w-2/3 animate-pulse rounded bg-[#e9decd]" />
                        <div className="mt-4 h-4 w-full animate-pulse rounded bg-[#f0e7db]" />
                        <div className="mt-3 h-5 w-1/3 animate-pulse rounded bg-[#e9decd]" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : danhSachCombo.length > 0 ? (
                <div className="grid grid-cols-1 items-stretch gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-7">
                  {danhSachCombo.map((combo, index) => (
                    <ComboCard
                      key={getComboId(combo) ?? index}
                      combo={combo}
                    />
                  ))}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-[#d8c6ac] bg-[#fffaf2] px-6 py-16 text-center">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#efe2ce] text-[#8a6847]">
                    <FiPackage size={27} />
                  </div>

                  <h3 className="mt-5 font-serif text-2xl font-semibold text-[#493426]">
                    Combo ngon sắp được phục vụ
                  </h3>

                  <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-[#85786a]">
                    Hiện chưa có combo để hiển thị. Bạn có thể quay lại
                    xem các món ăn trong thực đơn Cơm Việt.
                  </p>

                  <button
                    type="button"
                    onClick={() => setTabHienTai("mon-an")}
                    className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-full bg-[#624735] px-6 text-sm font-semibold text-white transition hover:bg-[#8a6847]"
                  >
                    <FiCoffee size={16} />
                    Xem món ăn
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </section>

      {/* LỜI MỜI ĐẶT BÀN */}
      <section className="bg-[#fffdf8] px-5 pb-16 sm:px-8 sm:pb-20">
        <div className="relative mx-auto max-w-7xl overflow-hidden rounded-3xl bg-[#493426] px-6 py-10 sm:px-10 sm:py-12 lg:px-14">
          <div className="pointer-events-none absolute -right-10 -top-20 h-64 w-64 rounded-full border border-[#e3c58f]/20" />
          <div className="pointer-events-none absolute -right-2 -top-12 h-48 w-48 rounded-full border border-[#e3c58f]/15" />

          <div className="relative flex flex-col items-start justify-between gap-7 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#e5c38b] sm:text-xs">
                Cơm Việt · Bữa cơm sum vầy
              </p>

              <h2 className="mt-4 font-serif text-3xl leading-tight text-[#fffaf0] sm:text-4xl lg:text-5xl">
                Về bên mâm cơm,
                <span className="mt-1 block font-normal italic text-[#e5c38b]">
                  cùng nhau thưởng thức.
                </span>
              </h2>

              <p className="mt-4 max-w-xl text-sm leading-7 text-white/70">
                Chọn một chỗ ngồi ấm cúng và để Cơm Việt chuẩn bị những
                món ngon cho buổi sum họp của bạn.
              </p>
            </div>

            <Link
              to="/dat-ban"
              className="inline-flex min-h-14 shrink-0 items-center gap-3 rounded-full bg-[#d7b477] px-7 text-sm font-bold text-[#382719] transition hover:bg-[#ebcb96]"
            >
              Đặt bàn cùng gia đình
              <FiArrowRight size={17} />
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}