
import { useEffect, useState } from "react";
import {
  FiMapPin,
  FiPhone,
  FiClock,
  FiMail,
  FiSend,
  FiCheckCircle,
  FiAlertCircle,
  FiLoader,
} from "react-icons/fi";

const SERVER_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

const API_BASE_URL = SERVER_URL.endsWith("/api")
  ? SERVER_URL
  : `${SERVER_URL}/api`;

const API_URL = `${API_BASE_URL}/cai-dat/cong-khai`;
const CONTACT_API_URL = `${API_BASE_URL}/lien-he`;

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
  const [dangGui, setDangGui] = useState(false);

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

  // Xử lý thay đổi form
  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));

    setThongBao("");
  };

  // Gửi liên hệ đến email nhà hàng thông qua Backend
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (dangGui) return;

    if (
      !form.hoTen.trim() ||
      !form.email.trim() ||
      !form.noiDung.trim()
    ) {
      setLoaiThongBao("error");
      setThongBao("Vui lòng nhập đầy đủ thông tin.");
      return;
    }

    try {
      setDangGui(true);
      setThongBao("");

      const response = await fetch(CONTACT_API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          hoTen: form.hoTen.trim(),
          email: form.email.trim(),
          noiDung: form.noiDung.trim(),
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Không thể gửi liên hệ."
        );
      }

      setLoaiThongBao("success");
      setThongBao(
        result.message ||
          "Gửi liên hệ thành công! Nhà hàng sẽ sớm phản hồi bạn."
      );

      // Xóa form sau khi gửi thành công
      setForm({
        hoTen: "",
        email: "",
        noiDung: "",
      });
    } catch (error) {
      console.error("Lỗi gửi liên hệ:", error);

      setLoaiThongBao("error");
      setThongBao(
        error.message || "Không thể gửi liên hệ. Vui lòng thử lại."
      );
    } finally {
      setDangGui(false);
    }
  };

  // Địa chỉ bản đồ
  const diaChiBanDo = thongTin.dia_chi?.trim()
    ? thongTin.dia_chi
    : "Thành phố Hồ Chí Minh, Việt Nam";

  const mapUrl = `https://www.google.com/maps?q=${encodeURIComponent(
    diaChiBanDo
  )}&output=embed`;

  // Danh sách thông tin liên hệ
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
      href: thongTin.email
        ? `mailto:${thongTin.email}`
        : "",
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
      <section className="relative overflow-hidden bg-[#f1e5d4] px-5 py-16 text-center md:py-20">
        <div className="absolute -left-16 -top-20 h-56 w-56 rounded-full bg-white/20 blur-3xl" />
        <div className="absolute -bottom-24 -right-16 h-64 w-64 rounded-full bg-[#c8a97e]/20 blur-3xl" />

        <div className="relative">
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
        </div>
      </section>

      {/* Thông tin và biểu mẫu */}
      <section className="mx-auto grid max-w-7xl gap-10 px-5 py-14 md:grid-cols-2 md:py-20">
        {/* Thông tin nhà hàng */}
        <div>
          <span className="inline-block rounded-full bg-[#f1e5d4] px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#a67c52]">
            Kết nối với chúng tôi
          </span>

          <h2 className="mt-5 font-serif text-3xl font-bold">
            Thông tin liên hệ
          </h2>

          <p className="mt-4 leading-7 text-[#806b59]">
            Bạn có thể liên hệ với {thongTin.ten_nha_hang} để hỏi về
            thực đơn, thời gian phục vụ hoặc yêu cầu đặt bàn.
          </p>

          <div className="mt-8 space-y-6">
            {thongTinLienHe.map((item) => (
              <div
                key={item.title}
                className="group flex gap-4 rounded-2xl border border-transparent p-3 transition hover:border-[#eadfce] hover:bg-white"
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#f1e5d4] text-xl text-[#a67c52] transition group-hover:bg-[#5c4033] group-hover:text-white">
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
            <p className="mt-6 flex items-center gap-2 text-sm text-[#a67c52]">
              <FiLoader className="animate-spin" />
              Đang cập nhật thông tin nhà hàng...
            </p>
          )}
        </div>

        {/* Form liên hệ */}
        <form
          onSubmit={handleSubmit}
          className="rounded-3xl border border-[#eadfce] bg-white p-6 shadow-[0_15px_50px_rgba(92,64,51,0.06)] md:p-9"
        >
          <div className="mb-7">
            <span className="text-xs font-bold uppercase tracking-[3px] text-[#a67c52]">
              Gửi tin nhắn
            </span>

            <h2 className="mt-3 font-serif text-2xl font-bold">
              Gửi lời nhắn
            </h2>

            <p className="mt-2 text-sm leading-6 text-[#806b59]">
              Hãy để lại thông tin, chúng tôi rất trân trọng ý kiến của bạn.
            </p>
          </div>

          <label className="block text-sm font-semibold">
            Họ và tên
            <input
              name="hoTen"
              value={form.hoTen}
              onChange={handleChange}
              required
              maxLength={100}
              autoComplete="name"
              placeholder="Nhập họ và tên"
              disabled={dangGui}
              className="mt-2 w-full rounded-xl border border-[#e5d6c4] bg-[#fffdf9] px-4 py-3 outline-none transition placeholder:text-[#b5a697] focus:border-[#a67c52] focus:ring-2 focus:ring-[#a67c52]/10 disabled:opacity-60"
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
              autoComplete="email"
              placeholder="email@example.com"
              disabled={dangGui}
              className="mt-2 w-full rounded-xl border border-[#e5d6c4] bg-[#fffdf9] px-4 py-3 outline-none transition placeholder:text-[#b5a697] focus:border-[#a67c52] focus:ring-2 focus:ring-[#a67c52]/10 disabled:opacity-60"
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
              disabled={dangGui}
              className="mt-2 w-full resize-y rounded-xl border border-[#e5d6c4] bg-[#fffdf9] px-4 py-3 outline-none transition placeholder:text-[#b5a697] focus:border-[#a67c52] focus:ring-2 focus:ring-[#a67c52]/10 disabled:opacity-60"
            />
            <span className="mt-1 block text-right text-xs font-normal text-[#a89583]">
              {form.noiDung.length}/2000 ký tự
            </span>
          </label>

          {/* Thông báo */}
          {thongBao && (
            <div
              role="status"
              aria-live="polite"
              className={`mt-5 flex items-start gap-3 rounded-xl p-4 text-sm leading-6 ${
                loaiThongBao === "error"
                  ? "border border-red-100 bg-red-50 text-red-700"
                  : "border border-[#eadfce] bg-[#f8efe2] text-[#806b59]"
              }`}
            >
              <span className="mt-0.5 shrink-0">
                {loaiThongBao === "error" ? (
                  <FiAlertCircle className="text-lg" />
                ) : (
                  <FiCheckCircle className="text-lg" />
                )}
              </span>

              <span>{thongBao}</span>
            </div>
          )}

          {/* Nút gửi */}
          <button
            type="submit"
            disabled={dangGui}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-[#5c4033] px-6 py-4 font-semibold text-white shadow-lg shadow-[#5c4033]/10 transition hover:bg-[#765440] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {dangGui ? (
              <>
                <FiLoader className="animate-spin" />
                Đang gửi liên hệ...
              </>
            ) : (
              <>
                <FiSend />
                Gửi liên hệ
              </>
            )}
          </button>

          <p className="mt-4 text-center text-xs leading-5 text-[#a89583]">
            Thông tin của bạn sẽ được gửi đến email nhà hàng để tiếp nhận
            và hỗ trợ.
          </p>
        </form>
      </section>

      {/* Bản đồ */}
      <section className="mx-auto max-w-7xl px-5 pb-16">
        <div className="overflow-hidden rounded-3xl border border-[#eadfce] bg-white p-6 shadow-sm md:p-8">
          <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
            <div>
              <span className="text-xs font-bold uppercase tracking-[3px] text-[#a67c52]">
                Tìm đường đến chúng tôi
              </span>

              <h2 className="mt-3 font-serif text-2xl font-bold">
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
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#a67c52] transition hover:text-[#5c4033]"
              >
                <FiMapPin />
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
