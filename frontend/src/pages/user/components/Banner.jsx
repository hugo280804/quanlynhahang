
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

/* Nếu có video cơm quê (mp4, nên < 8MB, không cần tiếng), dán đường dẫn vào đây.
   Để trống thì banner dùng bộ ảnh chuyển động bên dưới. */
const VIDEO_SRC = "";

/* Ảnh banner */
const SLIDES = [
  {
    src: "https://manmoi.vn/wp-content/uploads/2026/02/VN-FOOD.jpg.webp",
    alt: "Mâm cơm Việt Nam với các món ăn thân quen",
    origin: "60% 50%",
  },
  {
    src: "https://cdn2.tuoitre.vn/phunuonline/image/fckeditor/upload/2024/20240114/images/5-quan-com-ngon-nhu-me-nau-_131705210910.jpg",
    alt: "Bữa cơm quê trong không gian quán cơm Việt",
    origin: "40% 55%",
  },
  {
    src: "https://topgo.vn/wp-content/uploads/2025/07/Dong-Que-Quan-Ly-Tu-Trong-4.jpg",
    alt: "Món ăn cơm quê Việt Nam",
    origin: "50% 50%",
  },
];

const SLIDE_MS = 6000;

/* CẤU HÌNH API */
const SERVER_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

const API_URL = SERVER_URL.endsWith("/api")
  ? `${SERVER_URL}/cai-dat/cong-khai`
  : `${SERVER_URL}/api/cai-dat/cong-khai`;

/* Thông tin mặc định */
const DEFAULT_PHONE = "0900 000 000";

const reduceMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function Banner() {
  const [index, setIndex] = useState(0);
  const [soDienThoai, setSoDienThoai] = useState(DEFAULT_PHONE);

  /* ==========================================
     LẤY SỐ ĐIỆN THOẠI TỪ API CÀI ĐẶT CÔNG KHAI
  ========================================== */
  useEffect(() => {
    let isMounted = true;

    const layThongTinNhaHang = async () => {
      try {
        const response = await fetch(API_URL);

        if (!response.ok) {
          throw new Error(
            `Không thể lấy thông tin nhà hàng: ${response.status}`
          );
        }

        const result = await response.json();

        const data = result?.data || result || {};

        const settings =
          data.settings ||
          data.cai_dat ||
          data.caiDat ||
          data;

        const nhaHang =
          settings.nha_hang ||
          settings.nhaHang ||
          settings;

        const soDienThoaiMoi =
          nhaHang.so_dien_thoai ||
          nhaHang.soDienThoai ||
          nhaHang.dien_thoai ||
          nhaHang.dienThoai ||
          nhaHang.phone ||
          settings.so_dien_thoai ||
          settings.soDienThoai ||
          "";

        if (isMounted && soDienThoaiMoi) {
          setSoDienThoai(soDienThoaiMoi);
        }
      } catch (error) {
        console.error(
          "Lỗi lấy số điện thoại nhà hàng cho Banner:",
          error
        );
      }
    };

    layThongTinNhaHang();

    return () => {
      isMounted = false;
    };
  }, []);

  /* ==========================================
     TỰ ĐỘNG CHUYỂN ẢNH BANNER
  ========================================== */
  useEffect(() => {
    if (VIDEO_SRC || reduceMotion()) return undefined;

    const timer = setInterval(
      () => setIndex((i) => (i + 1) % SLIDES.length),
      SLIDE_MS
    );

    return () => clearInterval(timer);
  }, [index]);

  return (
    <section className="relative isolate overflow-hidden bg-[#101b15] text-[#f4efe2]">

      {/* NỀN CHUYỂN ĐỘNG */}
      <div className="absolute inset-0 -z-20">
        {VIDEO_SRC ? (
          <video
            className="h-full w-full object-cover"
            src={VIDEO_SRC}
            poster={SLIDES[0].src}
            autoPlay
            muted
            loop
            playsInline
            aria-hidden="true"
          />
        ) : (
          SLIDES.map((slide, i) => (
            <div
              key={slide.src}
              aria-hidden={i !== index}
              className={`absolute inset-0 transition-opacity duration-[1600ms] ease-in-out ${
                i === index ? "opacity-100" : "opacity-0"
              }`}
            >
              <img
                src={slide.src}
                alt={i === index ? slide.alt : ""}
                fetchPriority={i === 0 ? "high" : "low"}
                className="kenburns h-full w-full object-cover"
                style={{ transformOrigin: slide.origin }}
              />
            </div>
          ))
        )}
      </div>

      {/* LỚP PHỦ */}
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#101b15]/95 via-[#16241d]/75 to-[#16241d]/20" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#101b15]/70 via-transparent to-[#101b15]/20" />

      {/* KHÓI NIÊU CƠM */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-28 right-[8%] -z-10 hidden h-64 w-72 md:block"
      >
        {[
          { left: "8%", delay: "0s", size: "h-36 w-16" },
          { left: "34%", delay: "2s", size: "h-44 w-20" },
          { left: "58%", delay: "4s", size: "h-36 w-16" },
          { left: "78%", delay: "1s", size: "h-32 w-14" },
        ].map((s) => (
          <span
            key={s.left}
            className={`steam absolute bottom-0 rounded-full bg-white/25 blur-2xl ${s.size}`}
            style={{ left: s.left, animationDelay: s.delay }}
          />
        ))}
      </div>

      {/* NỘI DUNG */}
      <div className="mx-auto flex min-h-[600px] max-w-7xl items-center px-6 pb-36 pt-20 sm:min-h-[660px] lg:min-h-[720px] lg:px-8">
        <div className="max-w-3xl">

          <p
            className="hero-in text-sm italic text-[#d4b980]"
            style={{ animationDelay: "0.05s" }}
          >
            Cơm quê Việt, vị nhà thân thuộc
          </p>

          <h1
            className="hero-in mt-6 font-display text-[44px] font-normal leading-[1.06] sm:text-6xl lg:text-[84px]"
            style={{ animationDelay: "0.2s" }}
          >
            Về bên mâm cơm,
            <span className="block italic text-[#d4b980]">
              tìm lại vị quê nhà.
            </span>
          </h1>

          <p
            className="hero-in mt-8 max-w-xl text-base font-light leading-8 text-[#f4efe2]/80"
            style={{ animationDelay: "0.4s" }}
          >
            Từ niêu cơm nóng, cá kho đậm đà đến bát canh rau thanh mát, Cơm
            Việt gìn giữ hương vị thân quen của bữa cơm gia đình trong một
            không gian mộc mạc, ấm cúng và đầy tình thân.
          </p>

          <div
            className="hero-in mt-10 flex flex-col items-start gap-5 sm:flex-row sm:items-center sm:gap-8"
            style={{ animationDelay: "0.55s" }}
          >
            <Link
              to="/dat-ban"
              className="inline-flex min-h-14 items-center justify-center bg-[#b8975a] px-9 text-sm font-semibold text-[#16241d] transition hover:bg-[#d4b980]"
            >
              Đặt bàn cùng gia đình
            </Link>

            <Link
              to="/thuc-don"
              className="border-b border-[#b8975a] pb-1 text-sm font-medium transition hover:text-[#d4b980]"
            >
              Khám phá món quê
            </Link>
          </div>
        </div>
      </div>

      {/* CHỈ BÁO ẢNH */}
      {!VIDEO_SRC && (
        <div
          className="absolute bottom-28 left-6 z-10 flex items-center gap-3 lg:left-[max(2rem,calc((100vw-80rem)/2+2rem))]"
          role="group"
          aria-label="Chọn ảnh banner"
        >
          {SLIDES.map((slide, i) => (
            <button
              key={slide.src}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`Xem ảnh ${i + 1}`}
              aria-current={i === index}
              className="group flex h-6 w-12 items-center"
            >
              <span className="relative block h-[2px] w-full overflow-hidden bg-white/30 transition group-hover:bg-white/50">
                {i === index && (
                  <span
                    key={index}
                    className="bar-fill absolute inset-0 bg-[#d4b980]"
                    style={{ "--slide-ms": `${SLIDE_MS}ms` }}
                  />
                )}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* THÔNG TIN NHÀ HÀNG */}
      <div className="absolute inset-x-0 bottom-0 border-t border-[#b8975a]/25 bg-[#101b15]/85 backdrop-blur-md">

        {/* DESKTOP */}
        <dl className="mx-auto hidden max-w-7xl grid-cols-3 divide-x divide-[#b8975a]/20 px-8 sm:grid">
          {[
            ["Giờ mở cửa", "09:00 – 22:00 mỗi ngày"],
            ["Đặt bàn", soDienThoai],
            ["Bữa cơm gia đình", "Món quê thân quen, nấu chậm"],
          ].map(([label, value]) => (
            <div
              key={label}
              className="px-8 py-5 first:pl-0 last:pr-0"
            >
              <dt className="text-xs text-[#b8975a]">
                {label}
              </dt>

              <dd className="mt-1 font-display text-xl">
                {value}
              </dd>
            </div>
          ))}
        </dl>

        {/* MOBILE */}
        <p className="px-6 py-4 text-center text-sm text-[#f4efe2]/80 sm:hidden">
          Mở cửa 09:00 – 22:00 mỗi ngày · {soDienThoai}
        </p>
      </div>
    </section>
  );
}
