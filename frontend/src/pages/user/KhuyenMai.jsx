import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  FiGift,
  FiCalendar,
  FiArrowRight,
  FiClock,
  FiTag,
  FiRefreshCw,
  FiAlertCircle,
} from "react-icons/fi";

import khuyenMaiApi from "../../services/khuyenMaiApi";

/* ───────────────────────── Helpers (giữ nguyên logic) ───────────────────────── */

const formatMoney = (value) => {
  const number = Number(value || 0);

  return number.toLocaleString("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  });
};

const formatDate = (value) => {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "Asia/Ho_Chi_Minh",
  });
};

const getDiscount = (promotion) => {
  const type = String(promotion.loai_giam || "").toLowerCase();
  const value = Number(promotion.gia_tri_giam || 0);

  if (["phan_tram", "percentage", "percent", "%"].includes(type)) {
    return {
      value: `${value}%`,
      isPercent: true,
      description: promotion.giam_toi_da
        ? `Giảm tối đa ${formatMoney(promotion.giam_toi_da)}`
        : "Áp dụng theo phần trăm hóa đơn",
    };
  }

  return {
    value: formatMoney(value),
    isPercent: false,
    description: "Giảm trực tiếp trên hóa đơn",
  };
};

const getPromotionStatus = (promotion) => {
  const now = Date.now();
  const start = promotion.bat_dau ? new Date(promotion.bat_dau).getTime() : null;
  const end = promotion.ket_thuc ? new Date(promotion.ket_thuc).getTime() : null;

  const status = String(promotion.trang_thai || "").trim().toLowerCase();

  const inactiveStatuses = [
    "tam_dung",
    "da_huy",
    "het_han",
    "ngung_hoat_dong",
    "inactive",
    "cancelled",
    "paused",
  ];

  const activeStatuses = ["dang_ap_dung", "dang_hoat_dong", "hoat_dong", "active"];

  if (inactiveStatuses.includes(status)) return "inactive";
  if (status && !activeStatuses.includes(status)) return "inactive";

  if (start && Number.isNaN(start)) return "inactive";
  if (end && Number.isNaN(end)) return "inactive";

  if (start && now < start) return "upcoming";
  if (end && now > end) return "expired";

  return "active";
};

// Số ngày còn lại (chỉ hiển thị khi sắp hết hạn trong 7 ngày)
const getDaysLeft = (promotion) => {
  if (!promotion.ket_thuc) return null;
  const end = new Date(promotion.ket_thuc).getTime();
  if (Number.isNaN(end)) return null;

  const days = Math.ceil((end - Date.now()) / (1000 * 60 * 60 * 24));
  return days >= 0 && days <= 7 ? days : null;
};

/* ───────────────────────── Thành phần nhỏ ───────────────────────── */

// Đường kẻ trang trí vàng ở giữa
const GoldRule = ({ className = "" }) => (
  <div className={`flex items-center justify-center gap-3 ${className}`}>
    <span className="h-px w-16 bg-gradient-to-r from-transparent to-[#c8a97e]" />
    <span className="h-1.5 w-1.5 rotate-45 bg-[#c8a97e]" />
    <span className="h-px w-16 bg-gradient-to-l from-transparent to-[#c8a97e]" />
  </div>
);

const PrimaryLink = ({ to, href, children, className = "" }) => {
  const classes = `group inline-flex h-12 items-center justify-center gap-2.5 rounded-full px-8 text-sm font-semibold transition duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#c8a97e] focus-visible:ring-offset-2 ${className}`;

  const content = (
    <>
      {children}
      <FiArrowRight className="transition-transform duration-300 group-hover:translate-x-1" />
    </>
  );

  return to ? (
    <Link to={to} className={classes}>
      {content}
    </Link>
  ) : (
    <a href={href} className={classes}>
      {content}
    </a>
  );
};

/* ───────────────────────── Trang chính ───────────────────────── */

const KhuyenMai = () => {
  const [khuyenMais, setKhuyenMais] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const taiKhuyenMai = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await khuyenMaiApi.getAll();
      const result = response?.data;

      if (result?.success === false) {
        throw new Error(result.message || "Không thể tải danh sách ưu đãi.");
      }

      const data = Array.isArray(result)
        ? result
        : Array.isArray(result?.data)
          ? result.data
          : [];

      setKhuyenMais(data);
    } catch (err) {
      console.error("Lỗi tải khuyến mãi:", err);

      setError(
        err.response?.data?.message ||
          err.message ||
          "Không thể tải ưu đãi. Vui lòng thử lại."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    taiKhuyenMai();
  }, [taiKhuyenMai]);

  const uuDaiDangApDung = useMemo(() => {
    return khuyenMais
      .filter((item) => getPromotionStatus(item) === "active")
      .sort((a, b) => {
        const dateA = a.bat_dau ? new Date(a.bat_dau).getTime() : 0;
        const dateB = b.bat_dau ? new Date(b.bat_dau).getTime() : 0;

        return dateB - dateA;
      });
  }, [khuyenMais]);

  return (
    <main className="min-h-screen bg-[#fffaf3] text-[#49352a]">
      {/* ═════════ HERO ═════════ */}
      <section className="relative isolate overflow-hidden bg-[#2e1f17]">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,#5a3d2c_0%,#3a2619_45%,#241711_100%)]" />

        {/* Khung viền vàng kép */}
        <div className="pointer-events-none absolute inset-4 -z-10 border border-[#c8a97e]/35 sm:inset-6 lg:inset-8" />
        <div className="pointer-events-none absolute inset-5 -z-10 border border-[#c8a97e]/15 sm:inset-8 lg:inset-11" />

        <div className="mx-auto flex max-w-4xl flex-col items-center px-8 py-24 text-center sm:py-28 lg:py-36">
          <GoldRule />

          <h1 className="mt-8 font-serif text-4xl font-semibold leading-[1.15] tracking-wide text-[#fbf1de] sm:text-5xl lg:text-[64px]">
            Ưu đãi tại Cơm Việt
          </h1>

          <p className="mt-6 max-w-xl font-serif text-lg italic leading-8 text-[#d9bc8d] sm:text-xl">
            Mỗi bữa cơm là một dịp sum họp, mỗi ưu đãi là một lời tri ân.
          </p>

          <p className="mt-5 max-w-lg text-[15px] leading-7 text-[#e7d7c1]/80">
            Những chương trình dành riêng cho thực khách, để bữa ăn cùng gia đình và bạn bè thêm trọn vẹn.
          </p>

          <PrimaryLink
            href="#danh-sach-uu-dai"
            className="mt-10 bg-gradient-to-r from-[#d9bd8e] via-[#c8a97e] to-[#b58e57] text-[#2e1f17] shadow-[0_10px_28px_rgba(200,169,126,0.3)] hover:-translate-y-0.5 hover:shadow-[0_14px_34px_rgba(200,169,126,0.42)]"
          >
            Xem ưu đãi
          </PrimaryLink>
        </div>
      </section>

      {/* ═════════ DANH SÁCH ƯU ĐÃI ═════════ */}
      <section
        id="danh-sach-uu-dai"
        className="mx-auto max-w-7xl scroll-mt-24 px-5 py-16 sm:px-8 sm:py-24 lg:px-12"
      >
        <div className="mx-auto mb-14 max-w-2xl text-center">
          <h2 className="font-serif text-3xl font-semibold text-[#493426] sm:text-4xl">
            Ưu đãi đang áp dụng
          </h2>

          <GoldRule className="mt-5" />

          <p className="mt-5 leading-7 text-[#8a7768]">
            Điều kiện và thời hạn được ghi rõ trên từng ưu đãi để bạn dễ dàng lựa chọn.
          </p>

          {!loading && !error && uuDaiDangApDung.length > 0 && (
            <p className="mt-4 text-sm font-medium text-[#a17c4d]">
              Hiện có {uuDaiDangApDung.length} ưu đãi
            </p>
          )}
        </div>

        {/* Đang tải */}
        {loading ? (
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="animate-pulse overflow-hidden rounded-2xl border border-[#eee3d5] bg-white"
              >
                <div className="h-44 bg-[#e9dccb]" />
                <div className="space-y-4 p-7">
                  <div className="h-5 w-3/4 rounded bg-[#f0e6d9]" />
                  <div className="h-4 w-full rounded bg-[#f0e6d9]" />
                  <div className="h-4 w-2/3 rounded bg-[#f0e6d9]" />
                  <div className="h-11 w-full rounded-full bg-[#f0e6d9]" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          /* Lỗi */
          <div className="mx-auto max-w-xl rounded-2xl border border-[#ecd9d4] bg-white px-6 py-14 text-center shadow-[0_10px_30px_rgba(92,64,51,0.05)]">
            <FiAlertCircle className="mx-auto mb-4 text-4xl text-[#c0776a]" />

            <h3 className="font-serif text-xl font-semibold text-[#493426]">
              Chưa thể tải ưu đãi
            </h3>

            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#8a7768]">
              {error}
            </p>

            <button
              type="button"
              onClick={taiKhuyenMai}
              className="mt-7 inline-flex h-11 items-center gap-2 rounded-full bg-[#493426] px-7 text-sm font-semibold text-[#f6e7c9] transition hover:bg-[#5c4033]"
            >
              <FiRefreshCw />
              Thử lại
            </button>
          </div>
        ) : uuDaiDangApDung.length === 0 ? (
          /* Trống */
          <div className="mx-auto max-w-xl rounded-2xl border border-dashed border-[#d9c6ae] bg-white px-6 py-16 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-[#c8a97e]/50 bg-[#fbf6ee] text-2xl text-[#a17c4d]">
              <FiGift />
            </div>

            <h3 className="mt-6 font-serif text-2xl font-semibold text-[#493426]">
              Hiện chưa có ưu đãi
            </h3>

            <p className="mx-auto mt-3 max-w-md leading-7 text-[#8a7768]">
              Chương trình mới sẽ được cập nhật tại đây. Trong lúc chờ, mời bạn xem thực đơn của nhà hàng.
            </p>

            <PrimaryLink
              to="/thuc-don"
              className="mt-8 bg-[#493426] text-[#f6e7c9] hover:bg-[#5c4033]"
            >
              Xem thực đơn
            </PrimaryLink>
          </div>
        ) : (
          /* Danh sách thẻ ưu đãi */
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {uuDaiDangApDung.map((item) => {
              const discount = getDiscount(item);
              const daysLeft = getDaysLeft(item);

              return (
                <article
                  key={item.id}
                  className="group relative flex h-full flex-col rounded-2xl bg-white shadow-[0_10px_34px_rgba(73,52,38,0.08)] ring-1 ring-[#eadfce] transition duration-300 hover:-translate-y-1 hover:shadow-[0_22px_50px_rgba(73,52,38,0.15)] hover:ring-[#d7bd95]"
                >
                  {/* Phần trên: giá trị ưu đãi */}
                  <div className="relative overflow-hidden rounded-t-2xl bg-gradient-to-br from-[#5a3d2c] via-[#493426] to-[#2e1f17] px-7 pb-9 pt-7 text-center">
                    <div className="pointer-events-none absolute inset-2.5 rounded-xl border border-[#c8a97e]/30" />

                    {daysLeft !== null && (
                      <span className="absolute right-5 top-5 inline-flex items-center gap-1.5 rounded-full bg-[#c8a97e] px-3 py-1 text-xs font-semibold text-[#2e1f17]">
                        <FiClock size={12} />
                        {daysLeft === 0 ? "Hết hạn hôm nay" : `Còn ${daysLeft} ngày`}
                      </span>
                    )}

                    <p className="relative text-sm text-[#d9bc8d]">
                      {discount.isPercent ? "Giảm" : "Ưu đãi"}
                    </p>

                    <p className="relative mt-1 break-words font-serif text-5xl font-semibold leading-tight text-[#fbf1de] sm:text-[52px]">
                      {discount.value}
                    </p>

                    <p className="relative mt-2 text-sm leading-6 text-[#e7d7c1]/80">
                      {discount.description}
                    </p>
                  </div>

                  {/* Đường răng cưa kiểu voucher */}
                  <div className="relative -mt-px h-0 border-t-2 border-dashed border-[#e4d4bd]">
                    <span className="absolute -left-3.5 -top-3.5 h-7 w-7 rounded-full bg-[#fffaf3] ring-1 ring-[#eadfce]" />
                    <span className="absolute -right-3.5 -top-3.5 h-7 w-7 rounded-full bg-[#fffaf3] ring-1 ring-[#eadfce]" />
                    <span className="absolute -left-3.5 -top-3.5 h-3.5 w-7 bg-[#fffaf3]" />
                    <span className="absolute -right-3.5 -top-3.5 h-3.5 w-7 bg-[#fffaf3]" />
                  </div>

                  {/* Phần dưới: nội dung */}
                  <div className="flex flex-1 flex-col px-7 pb-7 pt-8">
                    <h3 className="font-serif text-xl font-semibold leading-snug text-[#493426] sm:text-[22px]">
                      {item.ten || "Ưu đãi đặc biệt"}
                    </h3>

                    {item.mo_ta && (
                      <p className="mt-3 whitespace-pre-line text-sm leading-7 text-[#79695c]">
                        {item.mo_ta}
                      </p>
                    )}

                    <ul className="mt-5 space-y-3.5 text-sm">
                      {Number(item.don_toi_thieu) > 0 && (
                        <li className="flex items-start gap-3">
                          <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#f5ecdd] text-[#a17c4d]">
                            <FiTag size={13} />
                          </span>
                          <span className="leading-6 text-[#5c4033]">
                            Hóa đơn từ{" "}
                            <strong className="font-semibold">
                              {formatMoney(item.don_toi_thieu)}
                            </strong>
                          </span>
                        </li>
                      )}

                      {(item.bat_dau || item.ket_thuc) && (
                        <li className="flex items-start gap-3">
                          <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#f5ecdd] text-[#a17c4d]">
                            <FiCalendar size={13} />
                          </span>
                          <span className="leading-6 text-[#5c4033]">
                            {item.bat_dau
                              ? formatDate(item.bat_dau)
                              : "Theo chương trình"}
                            {" – "}
                            {item.ket_thuc
                              ? formatDate(item.ket_thuc)
                              : "Đến khi có thông báo"}
                          </span>
                        </li>
                      )}
                    </ul>

                    <div className="mt-auto pt-7">
                      <Link
                        to="/dat-ban"
                        className="group/btn flex h-12 w-full items-center justify-center gap-2 rounded-full border border-[#493426] text-sm font-semibold text-[#493426] transition duration-300 hover:bg-[#493426] hover:text-[#f6e7c9] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#c8a97e] focus-visible:ring-offset-2"
                      >
                        Đặt bàn với ưu đãi này
                        <FiArrowRight className="transition-transform duration-300 group-hover/btn:translate-x-1" />
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* ═════════ LỜI MỜI CUỐI TRANG ═════════ */}
      <section className="relative isolate overflow-hidden bg-[#2e1f17]">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_center,#4a3225_0%,#2e1f17_70%)]" />

        <div className="mx-auto flex max-w-3xl flex-col items-center px-8 py-20 text-center sm:py-24">
          <GoldRule />

          <h2 className="mt-7 font-serif text-3xl font-semibold leading-snug text-[#fbf1de] sm:text-4xl">
            Một bữa cơm ngon, thêm nhiều niềm vui
          </h2>

          <p className="mt-5 max-w-xl leading-8 text-[#e7d7c1]/80">
            Cơm Việt luôn mong mang đến những bữa ăn ấm áp, cùng các ưu đãi phù hợp cho mỗi dịp sum họp.
          </p>

          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <PrimaryLink
              to="/dat-ban"
              className="bg-gradient-to-r from-[#d9bd8e] via-[#c8a97e] to-[#b58e57] text-[#2e1f17] shadow-[0_10px_28px_rgba(200,169,126,0.3)] hover:-translate-y-0.5"
            >
              Đặt bàn
            </PrimaryLink>

            <PrimaryLink
              to="/thuc-don"
              className="border border-[#c8a97e]/60 text-[#f0dcb8] hover:bg-[#c8a97e]/10"
            >
              Xem thực đơn
            </PrimaryLink>
          </div>
        </div>
      </section>
    </main>
  );
};

export default KhuyenMai;