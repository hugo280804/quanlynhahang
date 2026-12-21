import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

/* CẤU HÌNH API */
const SERVER_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

const API_URL = SERVER_URL.endsWith("/api")
  ? `${SERVER_URL}/cai-dat/cong-khai`
  : `${SERVER_URL}/api/cai-dat/cong-khai`;

const DEFAULT_PHONE = "";
const DEFAULT_HOURS = "";

const TU_DONG = ["quê nhà", "mẹ nấu", "tuổi thơ", "bữa cơm nhà"];
const MON_AN = [
  "Cá kho tộ",
  "Canh chua cá lóc",
  "Rau muống xào tỏi",
  "Thịt kho trứng",
  "Đậu hũ sốt cà",
  "Canh rau ngọt",
  "Dưa cải muối",
];

/* Hạt gạo rơi nền: cố định để không nhảy khi render lại */
const HAT_ROI = Array.from({ length: 16 }, (_, i) => ({
  left: (i * 37 + 8) % 100,
  size: 9 + (i % 3) * 4,
  dur: 10 + (i % 5) * 2.2,
  delay: -((i * 1.9) % 13),
  dx: ((i % 2 ? 1 : -1) * (20 + (i % 4) * 14)),
}));

/* Hạt cơm trên mái cơm */
function useGrains() {
  return useMemo(() => {
    let seed = 11;
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    return Array.from({ length: 90 }, () => {
      const r = Math.sqrt(rnd()) * 0.92;
      const t = 0.1 + rnd() * (Math.PI - 0.2);
      return {
        x: 200 + 124 * r * Math.cos(t),
        y: 232 - 104 * r * Math.sin(t),
        rot: Math.round(rnd() * 180),
        shade: rnd() > 0.5,
      };
    });
  }, []);
}

/* ---------- Nhân vật bát cơm (bấm vào để chơi) ---------- */
function BatCom() {
  const grains = useGrains();
  const [hop, setHop] = useState(0);
  const [vui, setVui] = useState(false);
  const [hover, setHover] = useState(false);
  const [hearts, setHearts] = useState([]);

  const choi = () => {
    setHop((h) => h + 1);
    setVui(true);
    setHearts((hs) => [
      ...hs,
      ...[0, 1, 2].map((k) => ({
        id: `${Date.now()}-${k}-${Math.random()}`,
        x: 150 + Math.random() * 100,
        dx: Math.round(-36 + Math.random() * 72),
        d: k * 0.14,
      })),
    ]);
  };

  const moMieng = vui || hover;

  return (
    <button
      type="button"
      onClick={choi}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      aria-label="Bát cơm biết cười, bấm vào để chơi"
      className="relative block h-full w-full cursor-pointer rounded-[40%] focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-[#d6b36a]"
    >
      <svg viewBox="0 0 400 430" className="h-full w-full overflow-visible" aria-hidden="true">
        <defs>
          <radialGradient id="cv-rice" cx="40%" cy="25%" r="85%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#f1e9d2" />
          </radialGradient>
          <linearGradient id="cv-bowl" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#e7c887" />
            <stop offset="100%" stopColor="#b9854f" />
          </linearGradient>
          <filter id="cv-soft" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3.5" />
          </filter>
        </defs>

        {/* Bóng dưới bát */}
        <ellipse className="cv-shadow cv-fb" cx="200" cy="408" rx="120" ry="12" fill="#5c4033" opacity="0.35" />

        {/* Lấp lánh */}
        {[
          [40, 150, 0],
          [362, 120, 0.7],
          [330, 300, 1.4],
          [64, 330, 2.1],
          [210, 20, 1.0],
        ].map(([x, y, d], i) => (
          <g key={i} transform={`translate(${x} ${y})`}>
            <path
              className="cv-twinkle cv-fb"
              style={{ animationDelay: `${d}s` }}
              d="M0 -12 Q2 -2 12 0 Q2 2 0 12 Q-2 2 -12 0 Q-2 -2 0 -12Z"
              fill="#f5dfaa"
            />
          </g>
        ))}

        {/* Bát nhún nhảy */}
        <g className="cv-idle cv-fb">
          <g
            key={hop}
            className={hop ? "cv-hop cv-fb" : "cv-fb"}
            onAnimationEnd={() => setVui(false)}
          >
            {/* Khói */}
            <g fill="none" stroke="#fffaf3" strokeWidth="7" strokeLinecap="round" filter="url(#cv-soft)">
              <path className="cv-steam cv-fb" style={{ animationDelay: "0s" }} d="M140 104 C122 78 158 62 140 30" />
              <path className="cv-steam cv-fb" style={{ animationDelay: "1.5s" }} d="M200 86 C182 58 220 42 202 8" />
              <path className="cv-steam cv-fb" style={{ animationDelay: "3s" }} d="M262 104 C244 80 280 64 262 34" />
            </g>

            {/* Mái cơm */}
            <path
              d="M72 238 C72 150 130 116 200 116 C270 116 328 150 328 238 Q200 266 72 238Z"
              fill="url(#cv-rice)"
            />
            {grains.map((g, i) => (
              <ellipse
                key={i}
                cx={g.x.toFixed(1)}
                cy={g.y.toFixed(1)}
                rx="5"
                ry="2"
                transform={`rotate(${g.rot} ${g.x.toFixed(1)} ${g.y.toFixed(1)})`}
                fill={g.shade ? "#e8dec2" : "#ffffff"}
                opacity={g.shade ? 0.7 : 0.9}
              />
            ))}

            {/* Cọng rau mùi đội đầu */}
            <g className="cv-sway cv-fb">
              <path d="M200 120 C200 108 200 100 200 94" stroke="#3da34a" strokeWidth="4" strokeLinecap="round" fill="none" />
              <path d="M200 98 C180 78 162 76 150 86 C160 104 184 108 200 98Z" fill="#87966b" />
              <path d="M200 98 C220 78 238 76 250 86 C240 104 216 108 200 98Z" fill="#52bd5d" />
            </g>

            {/* Thân bát */}
            <path
              d="M56 232 Q200 270 344 232 C344 326 290 380 200 380 C110 380 56 326 56 232Z"
              fill="url(#cv-bowl)"
            />
            <path d="M56 232 Q200 270 344 232" fill="none" stroke="#a67c52" strokeWidth="4" />
            <path d="M150 378 H250 L244 400 H156Z" fill="#a67c52" />

            {/* Họa tiết chấm quanh bát */}
            <g fill="#fffaf3" opacity="0.9">
              {[88, 118, 282, 312].map((x, i) => (
                <circle key={x} cx={x} cy={[270, 292, 292, 270][i]} r="4" />
              ))}
              {[96, 130, 270, 304].map((x, i) => (
                <circle key={x} cx={x} cy={[322, 340, 340, 322][i]} r="2.6" opacity="0.7" />
              ))}
            </g>

            {/* Mặt */}
            <g>
              <g className="cv-blink cv-fb">
                <ellipse cx="160" cy="296" rx="9" ry="11" fill="#3a2412" />
                <circle cx="163" cy="291" r="3.2" fill="#fff" />
              </g>
              <g className="cv-blink cv-fb">
                <ellipse cx="240" cy="296" rx="9" ry="11" fill="#3a2412" />
                <circle cx="243" cy="291" r="3.2" fill="#fff" />
              </g>
              <ellipse cx="128" cy="318" rx="15" ry="8.5" fill="#c98f83" opacity="0.85" />
              <ellipse cx="272" cy="318" rx="15" ry="8.5" fill="#c98f83" opacity="0.85" />
              {moMieng ? (
                <g>
                  <path d="M180 312 Q200 348 220 312Z" fill="#c8323f" stroke="#3a2412" strokeWidth="4" strokeLinejoin="round" />
                  <path d="M190 330 Q200 322 210 330 Q200 340 190 330Z" fill="#c98f83" />
                </g>
              ) : (
                <path d="M184 316 Q200 334 216 316" fill="none" stroke="#3a2412" strokeWidth="5" strokeLinecap="round" />
              )}
            </g>
          </g>
        </g>

        {/* Tim bay lên khi bấm */}
        {hearts.map((h) => (
          <g key={h.id} transform={`translate(${h.x.toFixed(0)} 230)`}>
            <g
              className="cv-heart cv-fb"
              style={{ animationDelay: `${h.d}s`, "--dx": `${h.dx}px` }}
              onAnimationEnd={() => setHearts((hs) => hs.filter((x) => x.id !== h.id))}
            >
              <path d="M0 10 C-18 -4 -10 -20 0 -9 C10 -20 18 -4 0 10Z" fill="#ff5a7a" />
            </g>
          </g>
        ))}
      </svg>
    </button>
  );
}

/* ---------- Các món nhỏ xinh bay quanh ---------- */
const Ca = () => (
  <svg viewBox="0 0 80 80" aria-hidden="true" className="h-full w-full">
    <path d="M10 40 C22 20 48 20 58 40 C48 60 22 60 10 40Z" fill="#ff8a5c" />
    <path d="M56 40 L74 25 L70 40 L74 55Z" fill="#ff6d3a" />
    <path d="M36 28 Q42 40 36 52" stroke="#ffb08f" strokeWidth="3.5" fill="none" strokeLinecap="round" />
    <circle cx="23" cy="35" r="4" fill="#fff" />
    <circle cx="24" cy="35.5" r="2" fill="#3a2412" />
    <ellipse cx="22" cy="46" rx="4" ry="2.6" fill="#ff5a7a" opacity="0.6" />
  </svg>
);

const Canh = () => (
  <svg viewBox="0 0 80 80" aria-hidden="true" className="h-full w-full">
    <g fill="none" stroke="#fffaf3" strokeWidth="3" strokeLinecap="round" opacity="0.8">
      <path d="M30 22 C24 14 36 10 30 2" />
      <path d="M48 24 C42 16 54 12 48 4" />
    </g>
    <path d="M10 36 H70 C70 58 56 70 40 70 C24 70 10 58 10 36Z" fill="#fffaf3" />
    <ellipse cx="40" cy="36" rx="30" ry="7" fill="#ffd36b" />
    <circle cx="28" cy="35" r="2.4" fill="#52bd5d" />
    <circle cx="44" cy="37" r="2.4" fill="#ff5a47" />
    <circle cx="54" cy="34" r="2" fill="#52bd5d" />
    <circle cx="32" cy="54" r="2.6" fill="#3a2412" />
    <circle cx="48" cy="54" r="2.6" fill="#3a2412" />
    <path d="M36 60 Q40 64 44 60" stroke="#3a2412" strokeWidth="2.4" fill="none" strokeLinecap="round" />
  </svg>
);

const Trung = () => (
  <svg viewBox="0 0 80 80" aria-hidden="true" className="h-full w-full">
    <path d="M12 44 C8 24 32 10 52 16 C72 22 74 44 62 58 C50 72 20 68 12 44Z" fill="#fffaf3" />
    <circle cx="40" cy="40" r="16" fill="#d6b36a" />
    <circle cx="35" cy="38" r="2.2" fill="#3a2412" />
    <circle cx="46" cy="38" r="2.2" fill="#3a2412" />
    <path d="M37 45 Q40.5 49 44 45" stroke="#3a2412" strokeWidth="2.2" fill="none" strokeLinecap="round" />
    <circle cx="32" cy="44" r="2.6" fill="#c98f83" opacity="0.8" />
    <circle cx="49" cy="44" r="2.6" fill="#c98f83" opacity="0.8" />
  </svg>
);

const Ot = () => (
  <svg viewBox="0 0 80 80" aria-hidden="true" className="h-full w-full">
    <path d="M20 16 C52 12 68 38 62 68 C54 52 40 42 18 36 C12 30 14 20 20 16Z" fill="#ff4b3a" />
    <path d="M24 20 C40 20 50 28 56 40" stroke="#ff8a7a" strokeWidth="3" fill="none" strokeLinecap="round" />
    <path d="M20 16 C14 10 10 10 6 14" stroke="#2f9d5b" strokeWidth="5" fill="none" strokeLinecap="round" />
  </svg>
);

const BAY = [
  { Icon: Ca, cls: "left-[-2%] top-[18%] w-[17%]", dur: "6.5s", delay: "0s", r0: "-8deg", r1: "6deg" },
  { Icon: Canh, cls: "left-[0%] bottom-[14%] w-[18%]", dur: "7.5s", delay: "-2s", r0: "5deg", r1: "-6deg" },
  { Icon: Trung, cls: "right-[-3%] top-[46%] w-[17%]", dur: "6s", delay: "-1s", r0: "6deg", r1: "-6deg" },
  { Icon: Ot, cls: "right-[8%] bottom-[4%] w-[13%]", dur: "5.5s", delay: "-3s", r0: "-10deg", r1: "8deg" },
];

/* ---------- Tem xoay "nấu chậm • đậm vị • ấm lòng" ---------- */
function Tem() {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className="cv-spin h-full w-full">
      <defs>
        <path id="cv-circ" d="M50 50 m-34 0 a34 34 0 1 1 68 0 a34 34 0 1 1 -68 0" />
      </defs>
      <circle cx="50" cy="50" r="48" fill="#d6b36a" />
      <circle cx="50" cy="50" r="46" fill="none" stroke="#5c4033" strokeWidth="0.8" strokeDasharray="1.5 3" />
      <text fontSize="10.5" fontWeight="800" fill="#5c4033" letterSpacing="0.3">
        <textPath href="#cv-circ" textLength="208" lengthAdjust="spacing">
          nấu chậm • đậm vị • ấm lòng •
        </textPath>
      </text>
      <path d="M50 60 C36 50 40 38 50 45 C60 38 64 50 50 60Z" fill="#ff5a47" />
    </svg>
  );
}

export default function Banner() {
  const [soDienThoai, setSoDienThoai] = useState(DEFAULT_PHONE);
  const [gioMoCua, setGioMoCua] = useState(DEFAULT_HOURS);
  const [tu, setTu] = useState(0);

  /* Lấy số điện thoại từ API cài đặt công khai */
  useEffect(() => {
    let isMounted = true;

    const layThongTinNhaHang = async () => {
      try {
        const response = await fetch(API_URL);
        if (!response.ok) {
          throw new Error(`Không thể lấy thông tin nhà hàng: ${response.status}`);
        }

        const result = await response.json();
        const data = result?.data || result || {};
        const settings =
          data.settings || data.cai_dat || data.caiDat || data;
        const nhaHang =
          settings.nha_hang || settings.nhaHang || settings;

        // Ưu tiên số điện thoại trong nhóm cài đặt nhà hàng.
        const soMoi =
          nhaHang.so_dien_thoai ||
          nhaHang.soDienThoai ||
          nhaHang.dien_thoai ||
          nhaHang.dienThoai ||
          nhaHang.phone ||
          settings.so_dien_thoai ||
          settings.soDienThoai ||
          data.so_dien_thoai ||
          data.soDienThoai ||
          "";

        // Lấy giờ hoạt động từ cài đặt nhà hàng.
        // Hỗ trợ cả trường hợp lưu thành một chuỗi và trường hợp tách giờ mở/đóng cửa.
        const gioHoatDong =
          nhaHang.gio_hoat_dong ||
          nhaHang.gioHoatDong ||
          nhaHang.thoi_gian_hoat_dong ||
          nhaHang.thoiGianHoatDong ||
          nhaHang.opening_hours ||
          nhaHang.openingHours ||
          settings.gio_hoat_dong ||
          settings.gioHoatDong ||
          settings.thoi_gian_hoat_dong ||
          settings.thoiGianHoatDong ||
          data.gio_hoat_dong ||
          data.gioHoatDong ||
          "";

        const gioMo =
          nhaHang.thoi_gian_mo_cua ||
          nhaHang.thoiGianMoCua ||
          nhaHang.gio_mo_cua ||
          nhaHang.gioMoCua ||
          nhaHang.open_time ||
          nhaHang.openTime ||
          settings.thoi_gian_mo_cua ||
          settings.thoiGianMoCua ||
          settings.gio_mo_cua ||
          settings.gioMoCua ||
          "";
        const gioDong =
          nhaHang.thoi_gian_dong_cua ||
          nhaHang.thoiGianDongCua ||
          nhaHang.gio_dong_cua ||
          nhaHang.gioDongCua ||
          nhaHang.close_time ||
          nhaHang.closeTime ||
          settings.thoi_gian_dong_cua ||
          settings.thoiGianDongCua ||
          settings.gio_dong_cua ||
          settings.gioDongCua ||
          "";
        const gioMoi = gioHoatDong
          ? String(gioHoatDong).trim()
          : gioMo && gioDong
            ? `${String(gioMo).trim()} – ${String(gioDong).trim()} mỗi ngày`
            : "";

        if (isMounted) {
          setSoDienThoai(String(soMoi || "").trim());
          setGioMoCua(gioMoi);
        }
      } catch (error) {
        console.error("Lỗi lấy số điện thoại nhà hàng cho Banner:", error);
      }
    };

    layThongTinNhaHang();
    return () => {
      isMounted = false;
    };
  }, []);

  /* Đổi chữ trong tiêu đề */
  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return undefined;
    }
    const timer = setInterval(() => setTu((i) => (i + 1) % TU_DONG.length), 2600);
    return () => clearInterval(timer);
  }, []);

  const telHref = soDienThoai
    ? `tel:${String(soDienThoai).replace(/[^\d+]/g, "")}`
    : undefined;
  const bangChay = [...MON_AN, ...MON_AN];

  return (
    <section className="cv-hero relative isolate overflow-hidden bg-gradient-to-br from-[#f5f1ea] via-[#fffaf3] to-[#eee5d8] text-[#5c4033]">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Baloo+2:wght@600;700;800&family=Nunito:wght@400;600;700&display=swap&subset=vietnamese');

        .cv-hero { font-family: 'Nunito', system-ui, sans-serif; background-image: radial-gradient(circle at 12% 18%, rgba(200,169,126,.20), transparent 28%), radial-gradient(circle at 88% 72%, rgba(166,124,82,.12), transparent 30%); }
        .cv-title { font-family: 'Baloo 2', 'Nunito', system-ui, sans-serif; }
        .cv-fb { transform-box: fill-box; transform-origin: center; }

        /* nền giấy ấm */
        .cv-blob { animation: cv-drift 14s ease-in-out infinite alternate; }
        @keyframes cv-drift {
          from { transform: translate(0,0) scale(1); }
          to   { transform: translate(40px,-30px) scale(1.15); }
        }
        .cv-fall { animation: cv-fall linear infinite; }
        @keyframes cv-fall {
          from { transform: translate3d(0,-30px,0) rotate(0deg); }
          to   { transform: translate3d(var(--dx),110vh,0) rotate(360deg); }
        }
        .cv-ring { animation: cv-ring 4.5s ease-out infinite; }
        @keyframes cv-ring {
          0%   { transform: scale(.72); opacity: .7; }
          100% { transform: scale(1.18); opacity: 0; }
        }

        /* nhân vật */
        .cv-idle { transform-origin: 50% 100%; animation: cv-idle 3.2s ease-in-out infinite; }
        @keyframes cv-idle {
          0%,100% { transform: translateY(0) scale(1,1); }
          50%     { transform: translateY(-9px) scale(.985,1.015); }
        }
        .cv-shadow { animation: cv-shadow 3.2s ease-in-out infinite; }
        @keyframes cv-shadow {
          0%,100% { transform: scaleX(1);   opacity: .35; }
          50%     { transform: scaleX(.88); opacity: .22; }
        }
        .cv-hop { transform-origin: 50% 100%; animation: cv-hop .75s cubic-bezier(.3,.7,.4,1); }
        @keyframes cv-hop {
          0%   { transform: translateY(0) scale(1,1); }
          18%  { transform: translateY(0) scale(1.08,.88); }
          48%  { transform: translateY(-46px) scale(.95,1.07); }
          78%  { transform: translateY(0) scale(1.06,.92); }
          100% { transform: translateY(0) scale(1,1); }
        }
        .cv-blink { animation: cv-blink 4.6s infinite; }
        @keyframes cv-blink {
          0%,92%,100% { transform: scaleY(1); }
          96%         { transform: scaleY(.08); }
        }
        .cv-sway { transform-origin: 50% 100%; animation: cv-sway 3.6s ease-in-out infinite; }
        @keyframes cv-sway {
          0%,100% { transform: rotate(-6deg); }
          50%     { transform: rotate(6deg); }
        }
        .cv-steam { opacity: 0; animation: cv-steam 5.6s ease-in-out infinite; }
        @keyframes cv-steam {
          0%   { opacity: 0;  transform: translateY(18px); }
          35%  { opacity: .75; }
          100% { opacity: 0;  transform: translateY(-34px); }
        }
        .cv-twinkle { animation: cv-twinkle 3s ease-in-out infinite; }
        @keyframes cv-twinkle {
          0%,100% { transform: scale(.3) rotate(0deg);  opacity: .2; }
          50%     { transform: scale(1)  rotate(45deg); opacity: 1; }
        }
        .cv-heart { opacity: 0; animation: cv-heart 1.6s ease-out forwards; }
        @keyframes cv-heart {
          0%   { opacity: 0; transform: translate(0,0) scale(.4); }
          15%  { opacity: 1; transform: translate(0,-14px) scale(1); }
          100% { opacity: 0; transform: translate(var(--dx),-160px) scale(1.15); }
        }

        /* món bay, tem */
        .cv-bob { animation: cv-bob var(--dur) ease-in-out infinite; animation-delay: var(--delay); }
        @keyframes cv-bob {
          0%,100% { transform: translateY(0)     rotate(var(--r0)); }
          50%     { transform: translateY(-16px) rotate(var(--r1)); }
        }
        .cv-spin { animation: cv-spin 18s linear infinite; }
        @keyframes cv-spin { to { transform: rotate(360deg); } }

        /* chữ */
        .cv-rise { opacity: 0; animation: cv-rise .8s cubic-bezier(.2,.8,.2,1) forwards; }
        @keyframes cv-rise {
          from { opacity: 0; transform: translateY(20px); }
          to   { opacity: 1; transform: none; }
        }
        .cv-pop { animation: cv-pop .5s cubic-bezier(.3,1.5,.5,1); }
        @keyframes cv-pop {
          from { opacity: 0; transform: translateY(14px) scale(.8) rotate(-4deg); }
          to   { opacity: 1; transform: none; }
        }
        .cv-wiggle { animation: cv-wiggle 2.4s ease-in-out infinite; }
        @keyframes cv-wiggle {
          0%,100% { transform: rotate(-2deg); }
          50%     { transform: rotate(2deg); }
        }
        .cv-marquee { animation: cv-marquee 32s linear infinite; }
        .cv-marquee-wrap:hover .cv-marquee { animation-play-state: paused; }
        @keyframes cv-marquee { to { transform: translateX(-50%); } }

        @media (prefers-reduced-motion: reduce) {
          .cv-blob, .cv-fall, .cv-ring, .cv-idle, .cv-shadow, .cv-blink, .cv-sway,
          .cv-twinkle, .cv-bob, .cv-spin, .cv-wiggle, .cv-marquee { animation: none; }
          .cv-fall { display: none; }
          .cv-steam { animation: none; opacity: .4; }
          .cv-rise, .cv-pop { animation: none; opacity: 1; }
        }
      `}</style>

      {/* Nền: quầng màu trôi + hạt gạo rơi */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="cv-blob absolute -left-24 top-10 h-80 w-80 rounded-full bg-[#d6b36a]/15 blur-3xl" />
        <div className="cv-blob absolute right-[-6%] top-[30%] h-96 w-96 rounded-full bg-[#c98f83]/15 blur-3xl" style={{ animationDelay: "-5s" }} />
        <div className="cv-blob absolute bottom-0 left-[35%] h-72 w-72 rounded-full bg-[#87966b]/20 blur-3xl" style={{ animationDelay: "-9s" }} />

        {HAT_ROI.map((h, i) => (
          <span
            key={i}
            className="cv-fall absolute top-0 rounded-full bg-[#fffaf3]/40"
            style={{
              left: `${h.left}%`,
              width: h.size,
              height: h.size * 0.42,
              animationDuration: `${h.dur}s`,
              animationDelay: `${h.delay}s`,
              "--dx": `${h.dx}px`,
            }}
          />
        ))}
      </div>

      {/* NỘI DUNG */}
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-6 pb-16 pt-16 lg:grid-cols-[1.05fr_0.95fr] lg:gap-8 lg:px-8 lg:pb-20 lg:pt-20">
        <div className="max-w-2xl">
          <h1
            className="cv-title cv-rise text-[42px] font-bold leading-[1.12] sm:text-6xl lg:text-[72px]"
            style={{ animationDelay: "0.05s" }}
          >
            Về bên mâm cơm,
            <span className="mt-2 block">
              tìm lại vị{" "}
              <span
                key={tu}
                className="cv-pop inline-block -rotate-2 rounded-2xl bg-[#e8d3a8] px-4 pb-1 text-[#5c4033]"
              >
                {TU_DONG[tu]}
              </span>
            </span>
          </h1>

          <p
            className="cv-rise mt-7 max-w-xl text-base font-semibold leading-8 text-[#6b5548]"
            style={{ animationDelay: "0.2s" }}
          >
            Từ niêu cơm nóng, cá kho đậm đà đến bát canh rau thanh mát, Cơm
            Việt gìn giữ hương vị thân quen của bữa cơm gia đình trong một
            không gian mộc mạc, ấm cúng và đầy tình thân.
          </p>

          <div
            className="cv-rise mt-9 flex flex-col items-start gap-5 sm:flex-row sm:items-center sm:gap-7"
            style={{ animationDelay: "0.35s" }}
          >
            <Link
              to="/dat-ban"
              className="cv-title inline-flex min-h-14 items-center justify-center rounded-full bg-[#c8a97e] px-9 text-lg font-bold text-[#fffaf3] shadow-[0_6px_0_#8f6848] transition hover:-translate-y-0.5 hover:shadow-[0_8px_0_#8f6848] active:translate-y-1 active:shadow-[0_2px_0_#8f6848] focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-[#fffaf3]"
            >
              Đặt bàn cùng gia đình
            </Link>

            <Link
              to="/thuc-don"
              className="border-b-2 border-[#a67c52] pb-1 text-base font-bold text-[#5c4033] transition hover:text-[#a67c52] focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-[#fffaf3]"
            >
              Xem thực đơn món quê
            </Link>
          </div>
        </div>

        {/* NHÂN VẬT + MÓN BAY */}
        <div
          className="cv-rise relative mx-auto aspect-[400/430] w-full max-w-[460px]"
          style={{ animationDelay: "0.25s" }}
        >
          {/* sóng lan phía sau */}
          <span aria-hidden="true" className="cv-ring absolute inset-[6%] rounded-full border-2 border-[#d6b36a]/50" />
          <span aria-hidden="true" className="cv-ring absolute inset-[6%] rounded-full border-2 border-[#d6b36a]/50" style={{ animationDelay: "-2.2s" }} />

          <div className="absolute inset-[4%]">
            <BatCom />
          </div>

          {BAY.map(({ Icon, cls, dur, delay, r0, r1 }, i) => (
            <div
              key={i}
              aria-hidden="true"
              className={`cv-bob pointer-events-none absolute ${cls}`}
              style={{ "--dur": dur, "--delay": delay, "--r0": r0, "--r1": r1 }}
            >
              <Icon />
            </div>
          ))}

          <div aria-hidden="true" className="pointer-events-none absolute right-[2%] top-[-4%] w-[23%]">
            <Tem />
          </div>

          <p className="cv-wiggle absolute -bottom-2 left-1/2 hidden -translate-x-1/2 whitespace-nowrap text-sm font-bold text-[#d6b36a] sm:block">
            Bấm vào bát cơm thử xem
          </p>
        </div>
      </div>

      {/* DẢI MÓN CHẠY NGANG */}
      <div className="cv-marquee-wrap relative z-10 -ml-8 w-[calc(100%+4rem)] -rotate-1 overflow-hidden bg-[#e8d3a8] py-3 text-[#5c4033] shadow-[0_-4px_0_rgba(0,0,0,.08)]" aria-hidden="true">
        <div className="cv-marquee cv-title flex w-max items-center text-xl font-bold">
          {bangChay.map((mon, i) => (
            <span key={i} className="flex items-center">
              <span className="px-6">{mon}</span>
              <svg viewBox="0 0 20 20" className="h-4 w-4 text-[#a66b50]">
                <path d="M10 1 Q12 8 19 10 Q12 12 10 19 Q8 12 1 10 Q8 8 10 1Z" fill="currentColor" />
              </svg>
            </span>
          ))}
        </div>
      </div>

      {/* THÔNG TIN NHÀ HÀNG */}
      <div className="relative z-0 bg-[#5c4033] text-[#fffaf3]">
        {/* DESKTOP */}
        <dl className="mx-auto hidden max-w-7xl grid-cols-3 divide-x divide-[#d6b36a]/20 px-8 sm:grid">
          <div className="px-8 py-6 first:pl-0">
            <dt className="flex items-center gap-2 text-sm font-bold text-[#d6b36a]">
              <span className="h-2 w-2 rounded-full bg-[#d6b36a]" />
              Giờ mở cửa
            </dt>
            <dd className="cv-title mt-1 text-2xl font-semibold">
              {gioMoCua || (
                <span className="text-base font-semibold opacity-70">
                  Chưa cập nhật giờ mở cửa
                </span>
              )}
            </dd>
          </div>

          <div className="px-8 py-6">
            <dt className="flex items-center gap-2 text-sm font-bold text-[#c98f83]">
              <span className="h-2 w-2 rounded-full bg-[#c98f83]" />
              Đặt bàn
            </dt>
            <dd className="cv-title mt-1 text-2xl font-semibold">
              {soDienThoai ? (
                <a href={telHref} className="transition hover:text-[#d6b36a]">
                  {soDienThoai}
                </a>
              ) : (
                <span className="text-base font-semibold opacity-70">
                  Chưa cập nhật số điện thoại
                </span>
              )}
            </dd>
          </div>

          <div className="px-8 py-6 last:pr-0">
            <dt className="flex items-center gap-2 text-sm font-bold text-[#87966b]">
              <span className="h-2 w-2 rounded-full bg-[#87966b]" />
              Bữa cơm gia đình
            </dt>
            <dd className="cv-title mt-1 text-2xl font-semibold">Món quê thân quen, nấu chậm</dd>
          </div>
        </dl>

        {/* MOBILE */}
        <p className="px-6 py-5 text-center text-sm font-semibold text-[#fffaf3]/85 sm:hidden">
          {gioMoCua || "Chưa cập nhật giờ mở cửa"}
          {soDienThoai && (
            <>
              {" · "}
              <a href={telHref} className="font-bold text-[#d6b36a]">
                {soDienThoai}
              </a>
            </>
          )}
        </p>
      </div>
    </section>
  );
}