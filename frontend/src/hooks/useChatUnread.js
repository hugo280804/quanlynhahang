
import { useCallback, useEffect, useState } from "react";
import { getSoTinNhanChuaDoc } from "../services/chatApi";
import { ketNoiChat } from "../sockets/chatSocket";

export default function useChatUnread() {
  const [soTinChuaDoc, setSoTinChuaDoc] = useState(0);

  const taiSoTinChuaDoc = useCallback(async () => {
    try {
      const response = await getSoTinNhanChuaDoc();

      if (response.data?.success) {
        setSoTinChuaDoc(
          Number(response.data.data?.so_luong || 0)
        );
      }
    } catch (error) {
      console.error(
        "Lỗi tải số tin nhắn chưa đọc:",
        error
      );
    }
  }, []);

  useEffect(() => {
    let socket;

    const handleNewMessage = (message) => {
      const nhanVienId = Number(
        sessionStorage.getItem("nhan_vien_id")
      );

      const nguoiGuiId = Number(
        message?.nguoi_gui_id
      );

      // Không tính tin nhắn do chính mình gửi
      if (nguoiGuiId && nguoiGuiId === nhanVienId) {
        return;
      }

      // Lấy số lượng chính xác từ database
      taiSoTinChuaDoc();
    };

    taiSoTinChuaDoc();

    try {
      socket = ketNoiChat();
      socket.on("chat:new-message", handleNewMessage);
    } catch (error) {
      console.error("Lỗi kết nối chat:", error);
    }

    // Cập nhật lại khi người dùng quay lại tab
    const handleFocus = () => taiSoTinChuaDoc();

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        taiSoTinChuaDoc();
      }
    };

    window.addEventListener("focus", handleFocus);
    document.addEventListener(
      "visibilitychange",
      handleVisibility
    );

    return () => {
      socket?.off("chat:new-message", handleNewMessage);

      window.removeEventListener("focus", handleFocus);
      document.removeEventListener(
        "visibilitychange",
        handleVisibility
      );
    };
  }, [taiSoTinChuaDoc]);

  return {
    soTinChuaDoc,
    taiSoTinChuaDoc,
  };
}
