
import { useEffect, useState } from "react";
import {
  FiMapPin,
  FiPhone,
  FiClock,
  FiMail,
  FiSend,
} from "react-icons/fi";

const SERVER_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

const API_URL = SERVER_URL.endsWith("/api")
  ? `${SERVER_URL}/cai-dat/cong-khai`
  : `${SERVER_URL}/api/cai-dat/cong-khai`;

const DEFAULT_INFO = {
  ten_nha_hang: "Cơm Việt",
  dia_chi: "",
  so_dien_thoai: "",
  email: "",
  gio_mo_cua: "09:00",
  gio_dong_cua: "22:00",
};

export default function LienHe() {
  const [thongTin, setThongTin] = useState(DEFAULT_INFO);
  const [dangTai, setDangTai] = useState(true);

  const [form, setForm] = useState({
    hoTen: "",
    email: "",
    noiDung: "",
  });

  const [thongBao, setThongBao] = useState("");
  const [loaiThongBao, setLoaiThongBao] = useState("success");

  // Lấy thông tin nhà hàng từ cài đặt Admin
  useEffect(() => {
    let isMounted = true;

    const layThongTinNhaHang = async () => {
      try {
        const response = await fetch(API_URL);
        const result = await response.json();

        if (!response.ok || result.success === false) {
          throw new Error(
            result.message || "Không thể tải thông tin nhà hàng"
          );
        }

        const nhaHang =
          result.data?.nha_hang ||
          result.nha_hang ||
          result.data ||
          {};

        if (isMounted) {
          setThongTin({
            ten_nha_hang:
              nhaHang.ten_nha_hang || DEFAULT_INFO.ten_nha_hang,
            dia_chi: nhaHang.dia_chi || "",
            so_dien_thoai: nhaHang.so_dien_thoai || "",
            email: nhaHang.email || "",
            gio_mo_cua:
              nhaHang.gio_mo_cua || DEFAULT_INFO.gio_mo_cua,
            gio_dong_cua:
              nhaHang.gio_dong_cua || DEFAULT_INFO.gio_dong_cua,
          });
        }
      } catch (error) {
        console.error("Lỗi lấy thông tin nhà hàng:", error);
      } finally {
        if (isMounted) {
          setDangTai(false);
        }
      }
    };

    layThongTinNhaHang();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));

    setThongBao("");
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!form.hoTen.trim() || !form.email.trim() || !form.noiDung.trim()) {
      setLoaiThongBao("error");
      setThongBao("Vui lòng nhập đầy đủ thông tin.");
      return;
    }

    // Hiện tại chưa kết nối API lưu liên hệ
    setLoaiThongBao("success");
    setThongBao(
      "Thông tin đã được kiểm tra. Chức năng gửi liên hệ hiện chưa được kết nối với hệ thống."
    );
  };

  const diaChiBanDo = thongTin.dia_chi?.trim()
    ? thongTin.dia_chi
    : "Thành phố Hồ Chí Minh, Việt Nam";

  const mapUrl = `https://www.google.com/maps?q=${encodeURIComponent(
    diaChiBanDo
  )}&output=embed`;

  const thongTinLienHe = [
    {
      icon: <FiMapPin />,
      title: "Địa chỉ",
      text: thongTin.dia_chi || "Chưa cập nhật địa chỉ nhà hàng",
    },
    {
      icon: <FiPhone />,
      title: "Điện thoại",
      text: thongTin.so_dien_thoai || "Chưa cập nhật số điện thoại",
      href: thongTin.so_dien_thoai
        ? `tel:${thongTin.so_dien_thoai.replace(/\s/g, "")}`
        : "",
    },
    {
      icon: <FiMail />,
      title: "Email",
      text: thongTin.email || "Chưa cập nhật email",
      href: thongTin.email ? `mailto:${thongTin.email}` : "",
    },
    {
      icon: <FiClock />,
      title: "Giờ phục vụ",
      text: `${thongTin.gio_mo_cua} – ${thongTin.gio_dong_cua} mỗi ngày`,
    },
  ];

  return (
    <div className="min-h-screen bg-[#fffaf3] text-[#3f3028]">
      {/* Banner */}
      <section className="bg-[#f1e5d4] px-5 py-16 text-center md:py-20">
        <p className="text-sm font-semibold uppercase tracking-[4px] text-[#a67c52]">
          Chúng tôi luôn sẵn sàng
        </p>

        <h1 className="mt-4 font-serif text-4xl font-bold md:text-6xl">
          Liên hệ {thongTin.ten_nha_hang}
        </h1>

        <p className="mx-auto mt-5 max-w-xl leading-7 text-[#806b59]">
          Gửi lời nhắn hoặc liên hệ với nhà hàng để được hỗ trợ.
          Chúng tôi luôn sẵn sàng lắng nghe ý kiến của bạn.
        </p>
      </section>

      {/* Thông tin và biểu mẫu */}
      <section className="mx-auto grid max-w-7xl gap-10 px-5 py-14 md:grid-cols-2 md:py-20">
        <div>
          <h2 className="font-serif text-3xl font-bold">
            Thông tin liên hệ
          </h2>

          <p className="mt-4 leading-7 text-[#806b59]">
            Bạn có thể liên hệ với {thongTin.ten_nha_hang} để hỏi về
            thực đơn, thời gian phục vụ hoặc yêu cầu đặt bàn.
          </p>

          <div className="mt-8 space-y-6">
            {thongTinLienHe.map((item) => (
              <div key={item.title} className="flex gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#f1e5d4] text-xl text-[#a67c52]">
                  {item.icon}
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="font-bold">{item.title}</h3>

                  {item.href ? (
                    <a
                      href={item.href}
                      className="mt-1 block break-words text-sm leading-6 text-[#806b59] transition hover:text-[#a67c52]"
                    >
                      {item.text}
                    </a>
                  ) : (
                    <p className="mt-1 break-words text-sm leading-6 text-[#806b59]">
                      {item.text}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>

          {dangTai && (
            <p className="mt-6 text-sm text-[#a67c52]">
              Đang cập nhật thông tin nhà hàng...
            </p>
          )}
        </div>

        {/* Form liên hệ */}
        <form
          onSubmit={handleSubmit}
          className="rounded-3xl border border-[#eadfce] bg-white p-6 shadow-sm md:p-9"
        >
          <h2 className="font-serif text-2xl font-bold">
            Gửi lời nhắn
          </h2>

          <p className="mt-2 text-sm leading-6 text-[#806b59]">
            Hãy để lại thông tin, chúng tôi rất trân trọng ý kiến của bạn.
          </p>

          <label className="mt-6 block text-sm font-semibold">
            Họ và tên
            <input
              name="hoTen"
              value={form.hoTen}
              onChange={handleChange}
              required
              maxLength={100}
              placeholder="Nhập họ và tên"
              className="mt-2 w-full rounded-xl border border-[#e5d6c4] bg-[#fffdf9] px-4 py-3 outline-none transition focus:border-[#a67c52] focus:ring-2 focus:ring-[#a67c52]/10"
            />
          </label>

          <label className="mt-5 block text-sm font-semibold">
            Email
            <input
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              required
              maxLength={150}
              placeholder="email@example.com"
              className="mt-2 w-full rounded-xl border border-[#e5d6c4] bg-[#fffdf9] px-4 py-3 outline-none transition focus:border-[#a67c52] focus:ring-2 focus:ring-[#a67c52]/10"
            />
          </label>

          <label className="mt-5 block text-sm font-semibold">
            Nội dung
            <textarea
              name="noiDung"
              value={form.noiDung}
              onChange={handleChange}
              required
              rows={5}
              maxLength={2000}
              placeholder="Bạn muốn nhắn điều gì đến Cơm Việt?"
              className="mt-2 w-full resize-y rounded-xl border border-[#e5d6c4] bg-[#fffdf9] px-4 py-3 outline-none transition focus:border-[#a67c52] focus:ring-2 focus:ring-[#a67c52]/10"
            />
          </label>

          {thongBao && (
            <p
              role="status"
              className={`mt-5 rounded-xl p-4 text-sm leading-6 ${
                loaiThongBao === "error"
                  ? "bg-red-50 text-red-700"
                  : "bg-[#f8efe2] text-[#806b59]"
              }`}
            >
              {thongBao}
            </p>
          )}

          <button
            type="submit"
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-[#5c4033] px-6 py-4 font-semibold text-white transition hover:bg-[#765440] active:scale-[0.99]"
          >
            <FiSend />
            Gửi liên hệ
          </button>
        </form>
      </section>

      {/* Bản đồ */}
      <section className="mx-auto max-w-7xl px-5 pb-16">
        <div className="overflow-hidden rounded-3xl border border-[#eadfce] bg-white p-6 shadow-sm md:p-8">
          <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
            <div>
              <h2 className="font-serif text-2xl font-bold">
                Vị trí nhà hàng
              </h2>

              <p className="mt-2 text-sm leading-6 text-[#806b59]">
                {thongTin.dia_chi ||
                  "Bản đồ đang hiển thị khu vực Thành phố Hồ Chí Minh."}
              </p>
            </div>

            {thongTin.dia_chi && (
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                  thongTin.dia_chi
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm font-semibold text-[#a67c52] hover:text-[#5c4033]"
              >
                Xem đường đi
              </a>
            )}
          </div>

          <iframe
            title={`Bản đồ ${thongTin.ten_nha_hang}`}
            src={mapUrl}
            className="mt-6 h-80 w-full rounded-2xl border-0 bg-[#f8efe2]"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      </section>
    </div>
  );
}
