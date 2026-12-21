
import { useEffect, useRef, useState } from "react";
import {
  FiX,
  FiSend,
  FiCpu,
  FiUser,
  FiTrash2,
  FiMessageCircle,
  FiTrendingUp,
  FiBarChart2,
  FiCoffee,
  FiPackage,
  FiClock,
  FiStar,
} from "react-icons/fi";

const API_BASE = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/$/, "");

const goiY = [
  {
    icon: FiTrendingUp,
    title: "Doanh thu hôm nay",
    description: "Xem tình hình doanh thu trong ngày",
    question: "Doanh thu hôm nay bao nhiêu?",
  },
  {
    icon: FiBarChart2,
    title: "Lợi nhuận tháng này",
    description: "Phân tích lợi nhuận kinh doanh",
    question: "Lợi nhuận gộp tháng này?",
  },
  {
    icon: FiCoffee,
    title: "Món bán chạy",
    description: "Tìm hiểu các món được yêu thích",
    question: "Những món nào bán chạy nhất?",
  },
  {
    icon: FiPackage,
    title: "Tình trạng kho",
    description: "Kiểm tra nguyên liệu sắp hết",
    question: "Nguyên liệu nào đang sắp hết?",
  },
  {
    icon: FiClock,
    title: "Hạn sử dụng",
    description: "Kiểm tra nguyên liệu sắp hết hạn",
    question: "Nguyên liệu nào đang sắp hết hạn sử dụng?",
  },
];

export default function TroLyAI({ onClose }) {
  const [message, setMessage] = useState("");
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [history, loading, error]);

  const guiCauHoi = async (noiDung = message) => {
    const cauHoi = String(noiDung || "").trim();

    if (!cauHoi || loading) return;

    const lichSuCu = history;

    setHistory((previous) => [
      ...previous,
      { role: "user", content: cauHoi },
    ]);

    setMessage("");
    setError("");
    setLoading(true);

    try {
      const token = sessionStorage.getItem("token");

      if (!token) {
        throw new Error(
          "Không tìm thấy token đăng nhập. Vui lòng đăng nhập lại."
        );
      }

      const response = await fetch(`${API_BASE}/tro-ly-ai/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          message: cauHoi,
          history: lichSuCu.slice(-12),
        }),
      });

      const raw = await response.text();

      let result;

      try {
        result = JSON.parse(raw);
      } catch {
        throw new Error(
          `Backend trả về dữ liệu không hợp lệ (HTTP ${response.status}).`
        );
      }

      if (!response.ok || !result.success) {
        throw new Error(
          result.message ||
            `Yêu cầu thất bại (HTTP ${response.status}).`
        );
      }

      const reply = result.data?.reply;

      if (typeof reply !== "string" || !reply.trim()) {
        throw new Error("Trợ lý AI chưa trả về nội dung.");
      }

      setHistory((previous) => [
        ...previous,
        { role: "assistant", content: reply },
      ]);
    } catch (err) {
      console.error("LỖI TRỢ LÝ AI:", err);

      setError(
        err instanceof TypeError
          ? "Không thể kết nối Backend. Hãy kiểm tra địa chỉ API, CORS và trạng thái Server."
          : err.message || "Có lỗi xảy ra. Vui lòng thử lại."
      );
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    guiCauHoi();
  };

  const xoaHoiThoai = () => {
    if (loading) return;

    setHistory([]);
    setError("");
    setMessage("");
  };

  return (
    <section className="relative flex h-full min-h-0 flex-col overflow-hidden bg-[#f8f5ef] text-[#493326]">

      {/* HEADER */}
      <header className="relative z-10 shrink-0 overflow-hidden bg-gradient-to-r from-[#493326] via-[#5c4033] to-[#76543f] px-4 py-4 text-white shadow-md sm:px-5">
        <div className="absolute -right-8 -top-12 h-36 w-36 rounded-full border border-white/10" />
        <div className="absolute -right-2 -top-8 h-24 w-24 rounded-full border border-white/10" />

        <div className="relative flex items-center gap-3">
          <div className="relative grid h-12 w-12 shrink-0 place-items-center rounded-2xl border border-white/20 bg-white/10 shadow-inner">
            <FiCpu size={25} className="text-[#f1d5a8]" />
            <span className="absolute -bottom-1 -right-1 h-3.5 w-3.5 rounded-full border-2 border-[#5c4033] bg-[#8fc69b]" />
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="font-serif text-lg font-bold tracking-wide sm:text-xl">
              Trợ lý AI Cơm Việt
            </h2>

            <div className="mt-1 flex items-center gap-1.5 text-xs text-[#e8d8c5]">
              <FiStar size={12} className="text-[#e4c28e]" />
              <span>Phân tích và hỗ trợ quản lý nhà hàng</span>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={xoaHoiThoai}
              disabled={loading || history.length === 0}
              title="Xóa hội thoại"
              aria-label="Xóa hội thoại"
              className="grid h-10 w-10 place-items-center rounded-xl text-white/75 transition hover:bg-white/15 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
            >
              <FiTrash2 size={18} />
            </button>

            <button
              type="button"
              onClick={onClose}
              title="Đóng trợ lý AI"
              aria-label="Đóng trợ lý AI"
              className="grid h-10 w-10 place-items-center rounded-xl text-white/75 transition hover:bg-white/15 hover:text-white"
            >
              <FiX size={22} />
            </button>
          </div>
        </div>
      </header>

      {/* CHAT AREA */}
      <main className="min-h-0 flex-1 overflow-y-auto px-3 py-4 sm:px-5 sm:py-5">

        {/* MÀN HÌNH CHÀO */}
        {history.length === 0 && (
          <div className="mx-auto flex min-h-full w-full max-w-xl flex-col justify-center py-3">

            <div className="mb-5 text-center">
              <div className="relative mx-auto mb-4 grid h-[76px] w-[76px] place-items-center rounded-[26px] border border-[#e8d8c5] bg-gradient-to-br from-[#fffaf2] to-[#eddfcb] shadow-[0_8px_25px_rgba(92,64,51,0.10)]">
                <FiCpu size={36} className="text-[#76543f]" />
                <span className="absolute -right-1 -top-1 grid h-7 w-7 place-items-center rounded-full border-2 border-[#f8f5ef] bg-[#c8a97e] text-white">
                  <FiStar size={13} />
                </span>
              </div>

              <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.22em] text-[#a18461]">
                CƠM VIỆT MANAGEMENT
              </p>

              <h3 className="font-serif text-2xl font-bold text-[#493326] sm:text-3xl">
                Xin chào, Admin!
              </h3>

              <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-[#887767]">
                Tôi có thể giúp bạn phân tích tình hình kinh doanh,
                theo dõi doanh thu và quản lý nguyên liệu nhà hàng.
              </p>
            </div>

            {/* GỢI Ý */}
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h4 className="text-sm font-bold text-[#5c4033]">
                  Bạn muốn tìm hiểu điều gì?
                </h4>
                <p className="mt-0.5 text-xs text-[#a18e7a]">
                  Chọn một câu hỏi để bắt đầu
                </p>
              </div>

              <span className="rounded-full border border-[#e8dccb] bg-white px-2.5 py-1 text-[10px] font-semibold text-[#a18461]">
                GỢI Ý AI
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {goiY.map((item, index) => {
                const Icon = item.icon;

                return (
                  <button
                    key={item.title}
                    type="button"
                    onClick={() => guiCauHoi(item.question)}
                    disabled={loading}
                    className={`group flex min-w-0 items-center gap-3 rounded-2xl border border-[#e9dfd1] bg-white p-3.5 text-left shadow-[0_2px_8px_rgba(92,64,51,0.03)] transition duration-200 hover:-translate-y-0.5 hover:border-[#c8a97e] hover:bg-[#fffdf9] hover:shadow-[0_7px_18px_rgba(92,64,51,0.08)] disabled:opacity-50 ${
                      index === 4 ? "sm:col-span-2" : ""
                    }`}
                  >
                    <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#f4ede3] text-[#806047] transition group-hover:bg-[#e9dcc8]">
                      <Icon size={20} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-[#5c4033]">
                        {item.title}
                      </p>
                      <p className="mt-1 text-xs leading-5 text-[#9a8978]">
                        {item.description}
                      </p>
                    </div>

                    <span className="text-lg text-[#c8a97e] transition group-hover:translate-x-1">
                      →
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-5 flex items-center justify-center gap-2 text-[11px] text-[#aa9885]">
              <FiMessageCircle size={13} />
              <span>Bạn cũng có thể nhập câu hỏi trực tiếp bên dưới</span>
            </div>
          </div>
        )}

        {/* DANH SÁCH TIN NHẮN */}
        {history.length > 0 && (
          <div className="mx-auto flex w-full max-w-2xl flex-col gap-5 pb-2">
            <div className="flex justify-center">
              <span className="rounded-full border border-[#e9dfd1] bg-white/80 px-3 py-1 text-[10px] font-medium text-[#a18e7a]">
                Cuộc trò chuyện với Trợ lý AI Cơm Việt
              </span>
            </div>

            {history.map((item, index) => {
              const isUser = item.role === "user";

              return (
                <div
                  key={`${index}-${item.role}`}
                  className={`flex items-end gap-2.5 ${
                    isUser ? "flex-row-reverse" : "flex-row"
                  }`}
                >
                  <div
                    className={`grid h-9 w-9 shrink-0 place-items-center rounded-2xl shadow-sm ${
                      isUser
                        ? "bg-[#c8a97e] text-white"
                        : "border border-[#e7d9c7] bg-white text-[#76543f]"
                    }`}
                  >
                    {isUser ? (
                      <FiUser size={17} />
                    ) : (
                      <FiCpu size={18} />
                    )}
                  </div>

                  <div
                    className={`flex max-w-[86%] flex-col ${
                      isUser ? "items-end" : "items-start"
                    }`}
                  >
                    <span className="mb-1.5 px-1 text-[10px] font-semibold text-[#a18e7a]">
                      {isUser ? "Bạn" : "Trợ lý AI Cơm Việt"}
                    </span>

                    <div
                      className={`whitespace-pre-wrap break-words rounded-2xl px-4 py-3 text-[13px] leading-6 shadow-sm sm:text-sm ${
                        isUser
                          ? "rounded-br-md bg-gradient-to-br from-[#76543f] to-[#5c4033] text-white"
                          : "rounded-bl-md border border-[#e9dfd1] bg-white text-[#493326]"
                      }`}
                    >
                      {item.content}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ĐANG XỬ LÝ */}
        {loading && (
          <div className="mx-auto mt-5 flex w-full max-w-2xl items-end gap-2.5">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-2xl border border-[#e7d9c7] bg-white text-[#76543f]">
              <FiCpu size={18} />
            </div>

            <div>
              <span className="mb-1.5 block px-1 text-[10px] font-semibold text-[#a18e7a]">
                Trợ lý AI Cơm Việt
              </span>

              <div className="flex items-center gap-3 rounded-2xl rounded-bl-md border border-[#e9dfd1] bg-white px-4 py-3 shadow-sm">
                <div className="flex items-center gap-1">
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#a67c52]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#a67c52] [animation-delay:150ms]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#a67c52] [animation-delay:300ms]" />
                </div>

                <span className="text-xs text-[#95816e]">
                  Đang phân tích dữ liệu...
                </span>
              </div>
            </div>
          </div>
        )}

        {/* THÔNG BÁO LỖI */}
        {error && (
          <div
            role="alert"
            className="mx-auto mt-4 flex w-full max-w-2xl items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            <span className="mt-0.5 text-base">!</span>
            <div className="min-w-0">
              <p className="font-semibold">Không thể xử lý câu hỏi</p>
              <p className="mt-1 break-words text-xs leading-5 text-red-600">
                {error}
              </p>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </main>

      {/* KHU VỰC NHẬP */}
      <footer className="z-10 shrink-0 border-t border-[#e9dfd1] bg-white/95 px-3 pb-3 pt-3 shadow-[0_-5px_20px_rgba(92,64,51,0.04)] backdrop-blur sm:px-5 sm:pb-4">
        <form onSubmit={handleSubmit} className="mx-auto max-w-2xl">
          <div className="flex items-end gap-2 rounded-[20px] border border-[#e4d7c6] bg-[#faf7f1] p-2 transition focus-within:border-[#b4936c] focus-within:ring-4 focus-within:ring-[#c8a97e]/15">
            <div className="mb-1 ml-1 grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-[#eee3d3] text-[#806047]">
              <FiMessageCircle size={17} />
            </div>

            <textarea
              ref={inputRef}
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  guiCauHoi();
                }
              }}
              rows={1}
              maxLength={2000}
              placeholder="Nhập câu hỏi của bạn..."
              disabled={loading}
              className="max-h-28 min-h-10 flex-1 resize-y bg-transparent px-1 py-2.5 text-sm leading-5 text-[#493326] outline-none placeholder:text-[#b0a18f] disabled:opacity-60"
            />

            <button
              type="submit"
              disabled={loading || !message.trim()}
              aria-label="Gửi câu hỏi"
              className="mb-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#76543f] to-[#493326] text-white shadow-md shadow-[#5c4033]/15 transition hover:-translate-y-0.5 hover:shadow-lg disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <FiSend size={17} />
            </button>
          </div>

          <div className="mt-2 flex items-center justify-between gap-2 px-1">
            <p className="text-[10px] text-[#aa9987]">
              Enter để gửi · Shift + Enter để xuống dòng
            </p>

            <p className="shrink-0 text-[10px] text-[#aa9987]">
              {message.length}/2000
            </p>
          </div>

          <p className="mt-2 text-center text-[10px] text-[#b2a28f]">
            <FiStar className="mr-1 inline-block" size={11} />
            AI có thể mắc lỗi. Vui lòng đối chiếu số liệu quan trọng.
          </p>
        </form>
      </footer>
    </section>
  );
}
