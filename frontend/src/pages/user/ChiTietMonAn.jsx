
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import axios from "axios";
import { FiArrowLeft, FiCalendar } from "react-icons/fi";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

const formatMoney = (value) =>
  `${Number(value || 0).toLocaleString("vi-VN")}đ`;

const getImageUrl = (image) => {
  if (!image) {
    return "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=900&q=80";
  }

  if (/^https?:\/\//i.test(image)) return image;

  return `${API_URL}${image.startsWith("/") ? "" : "/"}${image}`;
};

export default function ChiTietMonAn() {
  const { id } = useParams();

  const [mon, setMon] = useState(null);
  const [dangTai, setDangTai] = useState(true);
  const [loi, setLoi] = useState("");

  useEffect(() => {
    let active = true;

    const taiMonAn = async () => {
      setDangTai(true);
      setLoi("");

      try {
        const response = await axios.get(`${API_URL}/api/mon-an`);

        const data = Array.isArray(response.data)
          ? response.data
          : response.data?.data || [];

        const found = data.find(
          (item) =>
            String(item.id ?? item.mon_an_id) === String(id)
        );

        if (!active) return;

        if (found) {
          setMon(found);
        } else {
          setLoi("Không tìm thấy món ăn này.");
        }
      } catch (error) {
        console.error("Lỗi tải chi tiết món ăn:", error);

        if (active) {
          setLoi("Không thể tải thông tin món ăn. Vui lòng thử lại.");
        }
      } finally {
        if (active) setDangTai(false);
      }
    };

    taiMonAn();

    return () => {
      active = false;
    };
  }, [id]);

  if (dangTai) {
    return (
      <div className="flex min-h-96 items-center justify-center text-[#a67c52]">
        Đang tải thông tin món ăn...
      </div>
    );
  }

  if (loi || !mon) {
    return (
      <section className="px-5 py-24 text-center">
        <h2 className="font-serif text-2xl font-bold">
          {loi || "Không tìm thấy món ăn"}
        </h2>

        <Link
          to="/thuc-don"
          className="mt-6 inline-flex items-center gap-2 text-[#a67c52] hover:text-[#5c4033]"
        >
          <FiArrowLeft />
          Quay lại thực đơn
        </Link>
      </section>
    );
  }

  const ten =
    mon.ten_mon || mon.ten || mon.ten_mon_an || "Món ăn";

  const gia =
    mon.gia_ban ?? mon.gia ?? mon.don_gia ?? 0;

  const hinhAnh =
    mon.hinh_anh || mon.hinhAnh || mon.anh;

  const moTa =
    mon.mo_ta ||
    mon.moTa ||
    "Món ăn mang hương vị đặc trưng của nhà hàng Cơm Việt.";

  return (
    <section className="mx-auto max-w-7xl px-5 py-12 md:py-20">
      <Link
        to="/thuc-don"
        className="mb-8 inline-flex items-center gap-2 text-sm text-[#a67c52]"
      >
        <FiArrowLeft />
        Quay lại thực đơn
      </Link>

      <div className="grid items-center gap-10 md:grid-cols-2">
        <img
          src={getImageUrl(hinhAnh)}
          alt={ten}
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src =
              "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=900&q=80";
          }}
          className="h-[320px] w-full rounded-3xl object-cover shadow-lg md:h-[500px]"
        />

        <div>
          <p className="text-sm font-semibold uppercase tracking-[3px] text-[#a67c52]">
            {mon.ten_danh_muc ||
              mon.tenDanhMuc ||
              "Ẩm thực Việt"}
          </p>

          <h1 className="mt-4 font-serif text-4xl font-bold md:text-5xl">
            {ten}
          </h1>

          <p className="mt-6 leading-8 text-[#806b59]">
            {moTa}
          </p>

          <p className="mt-8 text-3xl font-bold text-[#a67c52]">
            {formatMoney(gia)}
          </p>

          <Link
            to="/dat-ban"
            className="mt-8 inline-flex items-center rounded-full bg-[#5c4033] px-7 py-4 font-semibold text-white transition hover:bg-[#765440]"
          >
            <FiCalendar className="mr-2" />
            Đặt bàn thưởng thức
          </Link>
        </div>
      </div>
    </section>
  );
}
