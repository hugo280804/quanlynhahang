
import { useCallback, useEffect, useRef, useState } from "react";
import {
  FiSend,
  FiMessageCircle,
  FiUsers,
  FiRefreshCw,
  FiAlertCircle,
  FiMoreHorizontal,
  FiSmile,
  FiCheck,
} from "react-icons/fi";

import {
  getTinNhan,
  danhDauDaDoc,
} from "../../services/chatApi";

import { ketNoiChat } from "../../sockets/chatSocket";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const SERVER_URL = API_URL.replace(/\/api\/?$/, "");

function layNhanVienId() {
  return Number(sessionStorage.getItem("nhan_vien_id") || 0);
}

function dinhDangThoiGian(value) {
  if (!value) return "";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleTimeString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function dinhDangNgay(value) {
  if (!value) return "";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function layDuongDanAnh(path) {
  if (!path) return null;

  if (/^https?:\/\//i.test(path)) return path;

  return `${SERVER_URL}/${String(path).replace(/^\/+/, "")}`;
}

function layTenVietTat(name) {
  if (!name) return "?";

  const words = name.trim().split(/\s+/);

  return words.length > 1
    ? `${words[words.length - 2][0]}${words[words.length - 1][0]}`.toUpperCase()
    : words[0].slice(0, 2).toUpperCase();
}

function cungNgay(a, b) {
  if (!a || !b) return false;

  const dateA = new Date(a);
  const dateB = new Date(b);

  return (
    dateA.getDate() === dateB.getDate() &&
    dateA.getMonth() === dateB.getMonth() &&
    dateA.getFullYear() === dateB.getFullYear()
  );
}

export default function ChatNoiBo({ onDaDoc }) {
  const [tinNhan, setTinNhan] = useState([]);
  const [noiDung, setNoiDung] = useState("");
  const [dangTai, setDangTai] = useState(true);
  const [dangGui, setDangGui] = useState(false);
  const [loi, setLoi] = useState("");
  const [ketNoi, setKetNoi] = useState(false);

  const khungTinNhanRef = useRef(null);
  const inputRef = useRef(null);

  const dangDanhDauRef = useRef(false);
  const choDanhDauLaiRef = useRef(false);
  const mountedRef = useRef(false);

  const nhanVienId = layNhanVienId();

  const cuonXuongCuoi = useCallback(() => {
    requestAnimationFrame(() => {
      const box = khungTinNhanRef.current;

      if (box) {
        box.scrollTo({
          top: box.scrollHeight,
          behavior: "smooth",
        });
      }
    });
  }, []);

  const xuLyDanhDauDaDoc = useCallback(async () => {
    if (dangDanhDauRef.current) {
      choDanhDauLaiRef.current = true;
      return;
    }

    dangDanhDauRef.current = true;

    try {
      do {
        choDanhDauLaiRef.current = false;

        const response = await danhDauDaDoc();

        if (response.data?.success) {
          if (mountedRef.current) {
            onDaDoc?.();
          }
        } else {
          console.error("API đánh dấu đã đọc không thành công.");
          break;
        }
      } while (choDanhDauLaiRef.current);
    } catch (error) {
      console.error("Lỗi đánh dấu tin nhắn đã đọc:", error);
    } finally {
      dangDanhDauRef.current = false;
    }
  }, [onDaDoc]);

  const taiTinNhan = useCallback(async () => {
    try {
      setDangTai(true);
      setLoi("");

      const response = await getTinNhan({ limit: 50 });

      if (response.data?.success) {
        setTinNhan(response.data.data || []);
      }
    } catch (error) {
      setLoi(
        error.response?.data?.message ||
          "Không thể tải lịch sử trò chuyện."
      );
    } finally {
      setDangTai(false);
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;

    const khoiTaoChat = async () => {
      await taiTinNhan();

      if (mountedRef.current) {
        await xuLyDanhDauDaDoc();
      }
    };

    khoiTaoChat();

    return () => {
      mountedRef.current = false;
    };
  }, [taiTinNhan, xuLyDanhDauDaDoc]);

  useEffect(() => {
    let socket;

    try {
      socket = ketNoiChat();
    } catch (error) {
      setLoi(error.message);
      return;
    }

    const onConnect = () => {
      setKetNoi(true);
      setLoi("");
    };

    const onDisconnect = () => {
      setKetNoi(false);
    };

    const onConnectError = (error) => {
      setKetNoi(false);
      setLoi(error.message || "Không thể kết nối phòng chat.");
    };

    const onNewMessage = (message) => {
      setTinNhan((prev) => {
        if (prev.some((item) => String(item.id) === String(message.id))) {
          return prev;
        }

        return [...prev, message];
      });

      xuLyDanhDauDaDoc();
      cuonXuongCuoi();
    };

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("connect_error", onConnectError);
    socket.on("chat:new-message", onNewMessage);

    if (socket.connected) onConnect();

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("connect_error", onConnectError);
      socket.off("chat:new-message", onNewMessage);
    };
  }, [cuonXuongCuoi, xuLyDanhDauDaDoc]);

  useEffect(() => {
    cuonXuongCuoi();
  }, [tinNhan, cuonXuongCuoi]);

  const xuLyGuiTinNhan = (event) => {
    event.preventDefault();

    const noiDungHopLe = noiDung.trim();

    if (!noiDungHopLe || dangGui) return;

    let socket;

    try {
      socket = ketNoiChat();
    } catch (error) {
      setLoi(error.message || "Không thể kết nối phòng chat.");
      return;
    }

    if (!socket.connected) {
      setLoi("Chưa kết nối được phòng chat. Vui lòng thử lại.");
      return;
    }

    setDangGui(true);
    setLoi("");

    socket.emit(
      "chat:send",
      { noi_dung: noiDungHopLe },
      (response) => {
        setDangGui(false);

        if (!response?.success) {
          setLoi(response?.message || "Gửi tin nhắn thất bại.");
          return;
        }

        setNoiDung("");
        inputRef.current?.focus();
        cuonXuongCuoi();
        onDaDoc?.();
      }
    );
  };

  return (
    <div className="flex h-full min-h-0 w-full flex-col overflow-hidden bg-[#f7f3ed] text-[#403329]">

      {/* HEADER */}
      <div className="z-10 flex shrink-0 items-center justify-between gap-3 border-b border-[#eadfd2] bg-white px-4 py-3 shadow-sm">
        <div className="flex min-w-0 items-center gap-3">
          <div className="relative">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-[#d9bd9b] to-[#a67c52] text-white shadow-sm">
              <FiUsers size={21} />
            </div>

            <span
              className={`absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full border-[2.5px] border-white ${
                ketNoi ? "bg-emerald-500" : "bg-amber-500"
              }`}
            />
          </div>

          <div className="min-w-0">
            <h2 className="truncate text-[14px] font-bold text-[#493326]">
              Nhóm chat nội bộ
            </h2>

            <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#927b64]">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  ketNoi ? "bg-emerald-500" : "bg-amber-500"
                }`}
              />
              {ketNoi ? "Đang hoạt động" : "Đang kết nối lại..."}
              <span>·</span>
              Cơm Việt
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={async () => {
              await taiTinNhan();
              await xuLyDanhDauDaDoc();
            }}
            disabled={dangTai}
            title="Tải lại tin nhắn"
            className="grid h-9 w-9 place-items-center rounded-full text-[#8b735e] transition hover:bg-[#f5f1ea] hover:text-[#5c4033] disabled:opacity-50"
          >
            <FiRefreshCw
              size={16}
              className={dangTai ? "animate-spin" : ""}
            />
          </button>

          <button
            type="button"
            title="Tùy chọn"
            className="grid h-9 w-9 place-items-center rounded-full text-[#8b735e] transition hover:bg-[#f5f1ea]"
          >
            <FiMoreHorizontal size={20} />
          </button>
        </div>
      </div>

      {/* LỖI */}
      {loi && (
        <div className="mx-3 mt-3 flex shrink-0 items-start gap-2 rounded-xl border border-red-100 bg-red-50 px-3 py-2.5 text-xs text-red-600">
          <FiAlertCircle className="mt-0.5 shrink-0" />
          <span className="min-w-0 break-words">{loi}</span>
        </div>
      )}

      {/* TIN NHẮN */}
      <div
        ref={khungTinNhanRef}
        className="min-h-0 flex-1 overflow-y-auto px-3 py-4 sm:px-4"
      >
        {dangTai ? (
          <div className="flex h-full items-center justify-center">
            <div className="text-center">
              <FiRefreshCw
                size={25}
                className="mx-auto mb-3 animate-spin text-[#a67c52]"
              />
              <p className="text-xs text-[#967b63]">
                Đang tải cuộc trò chuyện...
              </p>
            </div>
          </div>
        ) : tinNhan.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#ead8c2] text-[#98734f]">
              <FiMessageCircle size={29} />
            </div>

            <p className="text-sm font-bold text-[#5c4033]">
              Chào mừng đến với nhóm chat!
            </p>

            <p className="mt-1 max-w-[230px] text-xs leading-5 text-[#a18a73]">
              Đây là nơi mọi người trong nhà hàng trao đổi công việc.
              Hãy gửi tin nhắn đầu tiên nhé.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {tinNhan.map((item, index) => {
              const laTinNhanCuaMinh =
                Number(item.nguoi_gui_id) === nhanVienId;

              const hienNgay =
                index === 0 ||
                !cungNgay(
                  item.created_at,
                  tinNhan[index - 1]?.created_at
                );

              const avatar = layDuongDanAnh(item.anh_dai_dien);

              const cungNguoiGuiTruoc =
                index > 0 &&
                String(item.nguoi_gui_id) ===
                  String(tinNhan[index - 1]?.nguoi_gui_id) &&
                cungNgay(
                  item.created_at,
                  tinNhan[index - 1]?.created_at
                );

              return (
                <div key={item.id}>
                  {hienNgay && (
                    <div className="my-5 flex items-center gap-3">
                      <div className="h-px flex-1 bg-[#e9dfd2]" />
                      <span className="rounded-full border border-[#e9dfd2] bg-white px-3 py-1 text-[10px] font-medium text-[#927b64]">
                        {dinhDangNgay(item.created_at)}
                      </span>
                      <div className="h-px flex-1 bg-[#e9dfd2]" />
                    </div>
                  )}

                  <div
                    className={`flex items-end gap-2 ${
                      laTinNhanCuaMinh ? "justify-end" : "justify-start"
                    } ${cungNguoiGuiTruoc ? "mt-1" : "mt-3"}`}
                  >
                    {!laTinNhanCuaMinh && (
                      <div className="mb-1 h-8 w-8 shrink-0">
                        {!cungNguoiGuiTruoc &&
                          (avatar ? (
                            <img
                              src={avatar}
                              alt={item.ho_ten || "Nhân viên"}
                              className="h-8 w-8 rounded-full border border-[#e5d8c8] object-cover shadow-sm"
                            />
                          ) : (
                            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#e9d8c4] text-[10px] font-bold text-[#765437]">
                              {layTenVietTat(item.ho_ten)}
                            </div>
                          ))}
                      </div>
                    )}

                    <div
                      className={`flex min-w-0 max-w-[84%] flex-col ${
                        laTinNhanCuaMinh ? "items-end" : "items-start"
                      }`}
                    >
                      {!laTinNhanCuaMinh && !cungNguoiGuiTruoc && (
                        <span className="mb-1.5 ml-1 text-[10px] font-bold text-[#80644b]">
                          {item.ho_ten || "Nhân viên"}
                        </span>
                      )}

                      <div
                        className={`whitespace-pre-wrap break-words px-3.5 py-2.5 text-[13px] leading-[1.55] shadow-sm ${
                          laTinNhanCuaMinh
                            ? "rounded-2xl rounded-br-md bg-gradient-to-br from-[#9b7653] to-[#795437] text-white"
                            : "rounded-2xl rounded-bl-md border border-[#eadfd2] bg-white text-[#514033]"
                        }`}
                      >
                        {item.noi_dung}
                      </div>

                      <div className="mt-1 flex items-center gap-1 px-1">
                        <span className="text-[9px] text-[#a18a73]">
                          {dinhDangThoiGian(item.created_at)}
                        </span>

                        {laTinNhanCuaMinh && (
                          <FiCheck size={11} className="text-[#a18a73]" />
                        )}
                      </div>
                    </div>

                    {laTinNhanCuaMinh && (
                      <div className="mb-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#d8c1a5] text-[9px] font-bold text-[#67482f]">
                        Bạn
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* THANH NHẬP TIN NHẮN */}
      <div className="shrink-0 border-t border-[#eadfd2] bg-white px-3 pb-3 pt-3 sm:px-4">
        <form
          onSubmit={xuLyGuiTinNhan}
          className="flex items-end gap-2"
        >
          <div className="flex min-h-[44px] min-w-0 flex-1 items-center gap-2 rounded-2xl border border-[#eadfd2] bg-[#faf7f2] px-3 transition focus-within:border-[#b18a61] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#c8a97e]/20">
            <input
              ref={inputRef}
              type="text"
              value={noiDung}
              onChange={(e) => setNoiDung(e.target.value)}
              placeholder="Nhập tin nhắn..."
              maxLength={5000}
              className="min-w-0 flex-1 bg-transparent py-3 text-[13px] text-[#5c4033] outline-none placeholder:text-[#b29b83]"
            />

            <FiSmile
              size={18}
              className="shrink-0 text-[#b29b83]"
            />
          </div>

          <button
            type="submit"
            disabled={!noiDung.trim() || dangGui || !ketNoi}
            title="Gửi tin nhắn"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#795437] text-white shadow-md transition hover:-translate-y-0.5 hover:bg-[#5c4033] hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0"
          >
            {dangGui ? (
              <FiRefreshCw size={17} className="animate-spin" />
            ) : (
              <FiSend size={17} />
            )}
          </button>
        </form>

        <p className="mt-2 text-center text-[10px] text-[#b09a82]">
          Nhóm chat chung · Cơm Việt
        </p>
      </div>
    </div>
  );
}
