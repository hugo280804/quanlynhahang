
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { useNavigate } from "react-router-dom";

import {
  FiRefreshCw,
  FiCheckCircle,
  FiAlertCircle,
  FiLoader,
  FiLogIn,
  FiLogOut,
  FiX,
  FiVolume2,
  FiVolumeX,
  FiMessageCircle,
} from "react-icons/fi";

// API và tài nguyên
import bepApi from "../../services/bepApi";
import logo from "../../assets/images.jpg";

// Component giao diện bếp
import BepSidebar from "./BepSidebar";
import BepToolbar from "./BepToolbar";
import DanhSachTaiBan from "./DanhSachTaiBan";
import DanhSachDatTruoc from "./DanhSachDatTruoc";

// Chat nội bộ
import ChatNoiBo from "../chat/ChatNoiBo";
import useChatUnread from "../../hooks/useChatUnread";

// Các hàm xử lý dữ liệu dùng chung
import {
  BOOKING_ACTIVE,
  TRANG_THAI,
  TRANG_THAI_HOP_LE,
  getBookingItemId,
  getBookingItemName,
  getBookingItems,
  getBookingKitchenStatus,
  getDateRange,
  getOrderKey,
  groupOrders,
  inDateRange,
  normalizeResponse,
  normalizeStatus,
  parseDate,
  unwrapArray,
} from "./bepUtils";

// ======================================================
// 1. COMPONENT GIAO DIỆN NHÀ BẾP
// ======================================================

export default function GiaoDienBep() {
  const navigate = useNavigate();

  // ======================================================
  // 1.1. QUẢN LÝ DỮ LIỆU
  // ======================================================

  const [monBep, setMonBep] = useState([]);
  const [datBanBep, setDatBanBep] = useState([]);
  const [lanCapNhat, setLanCapNhat] = useState(new Date());

  // ======================================================
  // 1.2. TRẠNG THÁI TẢI DỮ LIỆU VÀ THÔNG BÁO
  // ======================================================

  const [dangTai, setDangTai] = useState(true);
  const [donDangCapNhat, setDonDangCapNhat] = useState("");
  const [loi, setLoi] = useState("");
  const [loiDatBan, setLoiDatBan] = useState("");
  const [thongBao, setThongBao] = useState("");

  // ======================================================
  // 1.3. QUẢN LÝ BỘ LỌC VÀ SẮP XẾP
  // ======================================================

  const [mode, setMode] = useState("taiban");
  const [tuKhoa, setTuKhoa] = useState("");

  const [datePreset, setDatePreset] = useState("today");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const [boLoc, setBoLoc] = useState("all");
  const [sortDir, setSortDir] = useState("asc");

  // Kiểm tra đăng nhập
  const daDangNhap = Boolean(
    sessionStorage.getItem("token")
  );

  // ======================================================
  // 1.4. CHAT NỘI BỘ - MESSENGER FLOATING BUTTON
  // ======================================================

  const [chatOpen, setChatOpen] = useState(false);

  const { soTinChuaDoc, taiSoTinChuaDoc } =
    useChatUnread();

  const CHAT_BUTTON_SIZE = 64;
  const CHAT_POSITION_KEY = "staff_chat_button_position";

  const chatDraggingRef = useRef(false);
  const chatMovedRef = useRef(false);

  const chatStartRef = useRef({
    x: 0,
    y: 0,
  });

  const chatOriginRef = useRef({
    x: 0,
    y: 0,
  });

  const chatPositionRef = useRef({
    x: Math.max(8, window.innerWidth - 88),
    y: Math.max(8, window.innerHeight - 100),
  });

  const [chatPosition, setChatPosition] = useState(
    chatPositionRef.current
  );

  const [chatPositionReady, setChatPositionReady] =
    useState(false);

  // Đồng bộ vị trí nút chat
  const capNhatViTriChat = useCallback((position) => {
    chatPositionRef.current = position;
    setChatPosition(position);
  }, []);

  // Khôi phục vị trí nút chat đã lưu
  useEffect(() => {
    try {
      const saved = localStorage.getItem(
        CHAT_POSITION_KEY
      );

      if (saved) {
        const position = JSON.parse(saved);

        const x = Number(position.x);
        const y = Number(position.y);

        capNhatViTriChat({
          x: Math.max(
            8,
            Math.min(
              Number.isFinite(x) ? x : window.innerWidth - 88,
              window.innerWidth - CHAT_BUTTON_SIZE - 8
            )
          ),
          y: Math.max(
            8,
            Math.min(
              Number.isFinite(y) ? y : window.innerHeight - 100,
              window.innerHeight - CHAT_BUTTON_SIZE - 8
            )
          ),
        });
      }
    } catch (error) {
      console.error(
        "Không thể khôi phục vị trí nút chat:",
        error
      );
    } finally {
      setChatPositionReady(true);
    }
  }, [capNhatViTriChat]);

  // Điều chỉnh vị trí khi thay đổi kích thước màn hình
  useEffect(() => {
    const handleResize = () => {
      const current = chatPositionRef.current;

      capNhatViTriChat({
        x: Math.max(
          8,
          Math.min(
            current.x,
            window.innerWidth - CHAT_BUTTON_SIZE - 8
          )
        ),
        y: Math.max(
          8,
          Math.min(
            current.y,
            window.innerHeight - CHAT_BUTTON_SIZE - 8
          )
        ),
      });
    };

    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
    };
  }, [capNhatViTriChat]);

  // Bắt đầu kéo nút chat
  const handleChatPointerDown = (event) => {
    if (event.button !== 0) return;

    chatDraggingRef.current = true;
    chatMovedRef.current = false;

    chatStartRef.current = {
      x: event.clientX,
      y: event.clientY,
    };

    chatOriginRef.current = {
      ...chatPositionRef.current,
    };

    event.currentTarget.setPointerCapture(
      event.pointerId
    );
  };

  // Di chuyển nút chat
  const handleChatPointerMove = (event) => {
    if (!chatDraggingRef.current) return;

    const dx =
      event.clientX - chatStartRef.current.x;

    const dy =
      event.clientY - chatStartRef.current.y;

    if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
      chatMovedRef.current = true;
    }

    const nextPosition = {
      x: Math.max(
        8,
        Math.min(
          chatOriginRef.current.x + dx,
          window.innerWidth - CHAT_BUTTON_SIZE - 8
        )
      ),
      y: Math.max(
        8,
        Math.min(
          chatOriginRef.current.y + dy,
          window.innerHeight - CHAT_BUTTON_SIZE - 8
        )
      ),
    };

    capNhatViTriChat(nextPosition);
  };

  // Kết thúc kéo và lưu vị trí
  const handleChatPointerUp = () => {
    if (!chatDraggingRef.current) return;

    chatDraggingRef.current = false;

    localStorage.setItem(
      CHAT_POSITION_KEY,
      JSON.stringify(chatPositionRef.current)
    );

    // Ngăn click mở chat ngay sau khi kéo
    if (chatMovedRef.current) {
      window.setTimeout(() => {
        chatMovedRef.current = false;
      }, 100);
    }
  };

  // Mở chat
  const handleChatClick = () => {
    if (chatMovedRef.current) return;

    setChatOpen(true);
  };

  // Đóng chat
  const dongChat = () => {
    setChatOpen(false);
  };

  // ======================================================
  // 1.5. QUẢN LÝ ÂM THANH THÔNG BÁO
  // ======================================================

  const [soundEnabled, setSoundEnabled] = useState(
    () =>
      localStorage.getItem("bep_notification_sound") ===
      "true"
  );

  const soundEnabledRef = useRef(
    localStorage.getItem("bep_notification_sound") ===
      "true"
  );

  const audioContextRef = useRef(null);
  const previousKitchenItemsRef = useRef(null);
  const previousBookingItemsRef = useRef(null);

  // ======================================================
  // 2. XỬ LÝ ÂM THANH THÔNG BÁO
  // ======================================================

  const playNotificationSound = useCallback(() => {
    if (!soundEnabledRef.current) return;

    const audioContext = audioContextRef.current;

    if (
      !audioContext ||
      audioContext.state !== "running"
    ) {
      return;
    }

    try {
      const now = audioContext.currentTime;

      const notes = [
        { frequency: 740, start: 0 },
        { frequency: 587, start: 0.22 },
        { frequency: 740, start: 0.65 },
        { frequency: 587, start: 0.87 },
      ];

      notes.forEach(({ frequency, start }) => {
        const oscillator =
          audioContext.createOscillator();

        const gain = audioContext.createGain();

        oscillator.type = "triangle";

        oscillator.frequency.setValueAtTime(
          frequency,
          now + start
        );

        gain.gain.setValueAtTime(
          0.0001,
          now + start
        );

        gain.gain.exponentialRampToValueAtTime(
          0.5,
          now + start + 0.02
        );

        gain.gain.exponentialRampToValueAtTime(
          0.0001,
          now + start + 0.28
        );

        oscillator.connect(gain);
        gain.connect(audioContext.destination);

        oscillator.start(now + start);
        oscillator.stop(now + start + 0.3);
      });
    } catch (error) {
      console.error(
        "Lỗi phát âm thanh thông báo:",
        error
      );
    }
  }, []);

  // Bật / tắt âm thanh
  const toggleSound = async () => {
    if (
      soundEnabledRef.current &&
      audioContextRef.current &&
      audioContextRef.current.state !== "closed"
    ) {
      soundEnabledRef.current = false;
      setSoundEnabled(false);

      localStorage.setItem(
        "bep_notification_sound",
        "false"
      );

      return;
    }

    try {
      const AudioContextClass =
        window.AudioContext ||
        window.webkitAudioContext;

      if (!AudioContextClass) {
        console.warn(
          "Trình duyệt không hỗ trợ âm thanh."
        );
        return;
      }

      if (
        !audioContextRef.current ||
        audioContextRef.current.state === "closed"
      ) {
        audioContextRef.current =
          new AudioContextClass();
      }

      if (
        audioContextRef.current.state === "suspended"
      ) {
        await audioContextRef.current.resume();
      }

      if (
        audioContextRef.current.state !== "running"
      ) {
        return;
      }

      soundEnabledRef.current = true;
      setSoundEnabled(true);

      localStorage.setItem(
        "bep_notification_sound",
        "true"
      );

      playNotificationSound();
    } catch (error) {
      console.error(
        "Không thể bật âm thanh:",
        error
      );
    }
  };

  // ======================================================
  // 3. TẢI DỮ LIỆU NHÀ BẾP
  // ======================================================

  const taiDuLieu = useCallback(
    async (imLang = false) => {
      if (!imLang) {
        setDangTai(true);
        setLoi("");
        setLoiDatBan("");
      }

      // 3.1. Tải danh sách món gọi tại bàn
      try {
        const response = await bepApi.layDonBep();

        const danhSachMon =
          normalizeResponse(response);

        const currentKitchenIds = new Set(
          danhSachMon
            .map((mon) => mon._idMon)
            .filter(
              (id) => id !== null && id !== undefined
            )
            .map(String)
        );

        if (
          previousKitchenItemsRef.current === null
        ) {
          previousKitchenItemsRef.current =
            currentKitchenIds;
        } else {
          const previousIds =
            previousKitchenItemsRef.current;

          const coMonMoi = [
            ...currentKitchenIds,
          ].some((id) => !previousIds.has(id));

          if (coMonMoi) {
            playNotificationSound();
          }

          previousKitchenItemsRef.current =
            currentKitchenIds;
        }

        setMonBep(danhSachMon);
        setLanCapNhat(new Date());
        setLoi("");
      } catch (error) {
        console.error(
          "Lỗi tải dữ liệu bếp:",
          error
        );

        const message =
          error?.response?.data?.message ||
          error?.response?.data?.error ||
          "Không tải được danh sách món. Hãy kiểm tra kết nối API và đăng nhập nhân viên.";

        setLoi(message);
      }

      // 3.2. Tải danh sách món khách đặt trước
      try {
        const bookingResponse =
          await bepApi.layDonDatBanBep();

        const rawBookings =
          unwrapArray(bookingResponse);

        const dangHoatDong = rawBookings.filter(
          (b) => BOOKING_ACTIVE.includes(b.trang_thai)
        );

        const list = dangHoatDong
          .map((b) => ({
            ...b,
            chi_tiet: getBookingItems(b),
          }))
          .filter(
            (b) => b.chi_tiet.length > 0
          );

        const currentBookingIds = new Set(
          list.flatMap((booking) =>
            getBookingItems(booking)
              .map((item) => {
                const itemId =
                  getBookingItemId(item);

                if (
                  itemId === null ||
                  itemId === undefined
                ) {
                  return null;
                }

                return `${booking.id}-${itemId}`;
              })
              .filter((id) => id !== null)
          )
        );

        if (
          previousBookingItemsRef.current === null
        ) {
          previousBookingItemsRef.current =
            currentBookingIds;
        } else {
          const previousIds =
            previousBookingItemsRef.current;

          const coMonDatTruocMoi = [
            ...currentBookingIds,
          ].some((id) => !previousIds.has(id));

          if (coMonDatTruocMoi) {
            playNotificationSound();
          }

          previousBookingItemsRef.current =
            currentBookingIds;
        }

        setDatBanBep(list);
        setLoiDatBan("");
      } catch (error) {
        console.error(
          "Lỗi tải đơn đặt bàn cho bếp:",
          error
        );

        const message =
          error?.response?.data?.message ||
          error?.message ||
          "Không tải được danh sách đặt bàn và món khách đã chọn trước.";

        setLoiDatBan(message);
      } finally {
        setDangTai(false);
      }
    },
    [playNotificationSound]
  );

  // ======================================================
  // 4. TỰ ĐỘNG CẬP NHẬT VÀ GIẢI PHÓNG TÀI NGUYÊN
  // ======================================================

  useEffect(() => {
    if (!daDangNhap) {
      setDangTai(false);
      return undefined;
    }

    taiDuLieu();

    const interval = window.setInterval(() => {
      taiDuLieu(true);
    }, 10000);

    return () => window.clearInterval(interval);
  }, [daDangNhap, taiDuLieu]);

  useEffect(() => {
    return () => {
      if (audioContextRef.current) {
        audioContextRef.current
          .close()
          .catch(() => {});

        audioContextRef.current = null;
      }
    };
  }, []);

  // ======================================================
  // 5. CẬP NHẬT TRẠNG THÁI CHẾ BIẾN
  // ======================================================

  // 5.1. Cập nhật trạng thái món gọi tại bàn
  const capNhatTrangThai = async (
    mon,
    trangThaiMoi
  ) => {
    const itemId = Number(mon?._idMon);

    if (
      !Number.isInteger(itemId) ||
      itemId < 1
    ) {
      setLoi(
        `Không xác định được ID món "${
          mon?._tenMon || "không rõ"
        }".`
      );

      return false;
    }

    if (
      !TRANG_THAI_HOP_LE.includes(trangThaiMoi)
    ) {
      setLoi(
        "Trạng thái chế biến không hợp lệ."
      );

      return false;
    }

    setDonDangCapNhat(getOrderKey(mon));
    setLoi("");
    setThongBao("");

    try {
      const response =
        await bepApi.capNhatTrangThaiMon(
          itemId,
          trangThaiMoi
        );

      if (response?.success === false) {
        throw new Error(
          response.message ||
            "Backend không thể cập nhật trạng thái món."
        );
      }

      setMonBep((current) =>
        current.map((item) =>
          Number(item._idMon) === itemId
            ? {
                ...item,
                _trangThai: trangThaiMoi,
              }
            : item
        )
      );

      setThongBao(
        trangThaiMoi === TRANG_THAI.DANG_LAM
          ? `Đã chuyển "${mon._tenMon}" sang đang chế biến.`
          : `Đã hoàn thành "${mon._tenMon}".`
      );

      return true;
    } catch (error) {
      const data = error?.response?.data;

      console.error(
        "Lỗi cập nhật trạng thái món:",
        {
          itemId,
          trangThaiMoi,
          status: error?.response?.status,
          data,
        }
      );

      setLoi(
        data?.message ||
          data?.error ||
          error.message ||
          "Không cập nhật được trạng thái món."
      );

      return false;
    } finally {
      setDonDangCapNhat("");
    }
  };

  // 5.2. Cập nhật trạng thái món đặt trước
  const capNhatTrangThaiDatTruoc = async (
    booking,
    item,
    trangThaiMoi
  ) => {
    const itemId = getBookingItemId(item);

    if (!itemId) {
      setLoiDatBan(
        "Không xác định được ID chi tiết món đặt trước."
      );

      return false;
    }

    setDonDangCapNhat(
      `datban-${booking.id}-${itemId}`
    );

    setLoi("");
    setLoiDatBan("");
    setThongBao("");

    try {
      await bepApi.capNhatTrangThaiMonDatTruoc(
        itemId,
        trangThaiMoi
      );

      setDatBanBep((current) =>
        current.map((entry) =>
          String(entry.id) !== String(booking.id)
            ? entry
            : {
                ...entry,
                chi_tiet: getBookingItems(entry).map(
                  (row) =>
                    String(getBookingItemId(row)) ===
                    String(itemId)
                      ? {
                          ...row,
                          trang_thai: trangThaiMoi,
                        }
                      : row
                ),
              }
        )
      );

      const ma =
        booking.ma_dat_ban || booking.id;

      setThongBao(
        trangThaiMoi === TRANG_THAI.DANG_LAM
          ? `Đã bắt đầu chế biến "${getBookingItemName(
              item
            )}" cho đơn ${ma}.`
          : `Đã hoàn thành "${getBookingItemName(
              item
            )}" cho đơn ${ma}.`
      );

      return true;
    } catch (error) {
      console.error(
        "Lỗi cập nhật món đặt trước:",
        error
      );

      setLoiDatBan(
        error?.response?.data?.message ||
          error?.response?.data?.error ||
          "Không cập nhật được trạng thái món đặt trước. Vui lòng thử lại."
      );

      return false;
    } finally {
      setDonDangCapNhat("");
    }
  };

  // ======================================================
  // 6. ĐĂNG XUẤT TÀI KHOẢN NHÂN VIÊN
  // ======================================================

  const dangXuat = () => {
    if (
      !window.confirm(
        "Bạn có chắc chắn muốn đăng xuất khỏi tài khoản nhân viên?"
      )
    ) {
      return;
    }

    sessionStorage.removeItem("token");
    sessionStorage.removeItem("nhan_vien_id");
    sessionStorage.removeItem("nhan_vien");

    navigate("/login-nhan-vien");
  };

  // ======================================================
  // 7. XỬ LÝ TỪ KHÓA VÀ KHOẢNG THỜI GIAN
  // ======================================================

  const tuKhoaChuanHoa = tuKhoa
    .trim()
    .toLocaleLowerCase("vi");

  const range = useMemo(
    () =>
      getDateRange(
        datePreset,
        dateFrom,
        dateTo
      ),
    [datePreset, dateFrom, dateTo]
  );

  // ======================================================
  // 8. LỌC VÀ NHÓM ĐƠN GỌI MÓN TẠI BÀN
  // ======================================================

  const monTheoNgay = useMemo(() => {
    return monBep.filter((mon) => {
      const status = normalizeStatus(
        mon._trangThai || mon.trang_thai
      );

      if (
        !TRANG_THAI_HOP_LE.includes(status)
      ) {
        return false;
      }

      if (
        !inDateRange(mon._thoiGian, range)
      ) {
        return false;
      }

      if (!tuKhoaChuanHoa) {
        return true;
      }

      const noiDung = [
        mon._tenMon,
        mon._ban,
        mon._khuVuc,
        mon._maDon,
        mon._ghiChuDon,
        mon.ten_khach,
        mon.so_dien_thoai,
      ]
        .filter(Boolean)
        .join(" ")
        .toLocaleLowerCase("vi");

      return noiDung.includes(
        tuKhoaChuanHoa
      );
    });
  }, [
    monBep,
    range,
    tuKhoaChuanHoa,
  ]);

  const monHienThi = useMemo(() => {
    return monTheoNgay.filter((mon) => {
      if (boLoc === "all") {
        return true;
      }

      const status = normalizeStatus(
        mon._trangThai || mon.trang_thai
      );

      return status === boLoc;
    });
  }, [monTheoNgay, boLoc]);

  const donHang = useMemo(
    () => groupOrders(monHienThi, sortDir),
    [monHienThi, sortDir]
  );

  // ======================================================
  // 9. LỌC ĐƠN ĐẶT TRƯỚC
  // ======================================================

  const datTruocTheoNgay = useMemo(() => {
    return datBanBep.filter((booking) => {
      if (
        !inDateRange(
          booking.thoi_gian_dat,
          range
        )
      ) {
        return false;
      }

      if (!tuKhoaChuanHoa) {
        return true;
      }

      const noiDung = [
        booking.ma_dat_ban,
        booking.ten_khach,
        booking.so_dien_thoai,
        booking.ma_ban,
        booking.ten_khu_vuc,
        ...getBookingItems(booking).map(
          getBookingItemName
        ),
      ]
        .filter(Boolean)
        .join(" ")
        .toLocaleLowerCase("vi");

      return noiDung.includes(
        tuKhoaChuanHoa
      );
    });
  }, [
    datBanBep,
    range,
    tuKhoaChuanHoa,
  ]);

  const datTruocHienThi = useMemo(() => {
    const sign =
      sortDir === "desc" ? -1 : 1;

    return datTruocTheoNgay
      .filter((booking) => {
        if (boLoc === "all") {
          return true;
        }

        return (
          getBookingKitchenStatus(booking) ===
          boLoc
        );
      })
      .sort(
        (a, b) =>
          sign *
          (
            (parseDate(
              a.thoi_gian_dat
            )?.getTime() || 0) -
            (parseDate(
              b.thoi_gian_dat
            )?.getTime() || 0)
          )
      );
  }, [
    datTruocTheoNgay,
    boLoc,
    sortDir,
  ]);

  // ======================================================
  // 10. THỐNG KÊ SỐ LƯỢNG THEO TRẠNG THÁI
  // ======================================================

  const statusCounts = useMemo(() => {
    const danhSach =
      mode === "taiban"
        ? monTheoNgay
        : datTruocTheoNgay;

    const count = (status) => {
      if (mode === "taiban") {
        return danhSach.filter((mon) => {
          const trangThai = normalizeStatus(
            mon._trangThai || mon.trang_thai
          );

          return trangThai === status;
        }).length;
      }

      return danhSach.filter(
        (booking) =>
          getBookingKitchenStatus(booking) ===
          status
      ).length;
    };

    return {
      all: danhSach.length,

      [TRANG_THAI.CHO]: count(
        TRANG_THAI.CHO
      ),

      [TRANG_THAI.DANG_LAM]: count(
        TRANG_THAI.DANG_LAM
      ),

      [TRANG_THAI.HOAN_THANH]: count(
        TRANG_THAI.HOAN_THANH
      ),
    };
  }, [
    mode,
    monTheoNgay,
    datTruocTheoNgay,
  ]);

  // ======================================================
  // 11. ĐIỀU KHIỂN BỘ LỌC VÀ CHẾ ĐỘ HIỂN THỊ
  // ======================================================

  const dangLoc =
    Boolean(tuKhoa) ||
    datePreset !== "all" ||
    boLoc !== "all";

  const resetLoc = () => {
    setTuKhoa("");
    setDatePreset("all");
    setDateFrom("");
    setDateTo("");
    setBoLoc("all");
  };

  const chonMode = (value) => {
    setMode(value);
    setBoLoc("all");
  };

  // ======================================================
  // 12. GIAO DIỆN KHI CHƯA ĐĂNG NHẬP
  // ======================================================

  if (!daDangNhap) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f5f1ea] p-5 text-[#46352b]">
        <div className="w-full max-w-md rounded-2xl border border-[#e9dfd2] bg-white p-8 text-center shadow-sm">
          <h1 className="text-2xl font-bold text-[#5c4033]">
            Khu vực nhà bếp
          </h1>

          <p className="mt-3 text-sm leading-6 text-stone-500">
            Đăng nhập tài khoản nhân viên để xem đơn
            và cập nhật tiến độ chế biến.
          </p>

          <button
            type="button"
            onClick={() =>
              navigate("/login-nhan-vien")
            }
            className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#5c4033] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#493126]"
          >
            <FiLogIn />
            Đăng nhập nhân viên
          </button>
        </div>
      </div>
    );
  }

  // ======================================================
  // 13. XÁC ĐỊNH TIÊU ĐỀ THEO CHẾ ĐỘ
  // ======================================================

  const tieuDe =
    mode === "taiban"
      ? "Đơn gọi món tại bàn"
      : "Món khách đặt trước";

  const moTa =
    mode === "taiban"
      ? "Cập nhật tiến độ từng đơn và in phiếu bếp."
      : "Chỉ gồm đơn đã xác nhận. Bếp có thể chế biến trước giờ khách đến.";

  // ======================================================
  // 14. GIAO DIỆN CHÍNH
  // ======================================================

  return (
    <>
      <div className="min-h-screen bg-[#f5f1ea] text-[#46352b]">
        <div className="flex min-h-screen flex-col md:flex-row">

          {/* 14.1. SIDEBAR NHÀ BẾP */}
          <BepSidebar
            logo={logo}
            mode={mode}
            onMode={chonMode}
            onLogout={dangXuat}
            counts={{
              taiban: donHang.length,
              dattruoc: datTruocTheoNgay.length,
            }}
          />

          <div className="flex min-w-0 flex-1 flex-col">

            {/* 14.2. HEADER */}
            <header className="sticky top-0 z-10 border-b border-[#e7dccd] bg-[#fffaf3]/95 backdrop-blur-md">
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">

                <div className="min-w-0">
                  <h2 className="truncate text-lg font-bold text-[#5c4033] sm:text-xl">
                    {tieuDe}
                  </h2>

                  <p className="mt-0.5 text-xs text-stone-500">
                    {moTa}
                  </p>
                </div>

                <div className="flex items-center gap-2 sm:gap-3">

                  <p className="hidden text-right text-xs text-stone-500 sm:block">
                    Cập nhật lúc{" "}
                    <b className="text-[#5c4033]">
                      {lanCapNhat.toLocaleTimeString(
                        "vi-VN",
                        {
                          hour: "2-digit",
                          minute: "2-digit",
                          second: "2-digit",
                        }
                      )}
                    </b>
                    <br />
                    Tự làm mới mỗi 10 giây
                  </p>

                  {/* Bật / tắt âm thanh */}
                  <button
                    type="button"
                    onClick={toggleSound}
                    title={
                      soundEnabled
                        ? "Tắt âm thanh thông báo"
                        : "Bật âm thanh thông báo"
                    }
                    aria-label="Bật hoặc tắt âm thanh thông báo"
                    aria-pressed={soundEnabled}
                    className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border shadow-sm transition ${
                      soundEnabled
                        ? "border-[#c8a97e] bg-[#f8f1e7] text-[#8a6248]"
                        : "border-[#dfd0bd] bg-white text-[#8d7968] hover:bg-[#f8f1e7]"
                    }`}
                  >
                    {soundEnabled ? (
                      <FiVolume2 size={19} />
                    ) : (
                      <FiVolumeX size={19} />
                    )}
                  </button>

                  {/* Làm mới dữ liệu */}
                  <button
                    type="button"
                    onClick={() => taiDuLieu()}
                    disabled={dangTai}
                    className="inline-flex items-center gap-2 rounded-xl border border-[#dfd0bd] bg-white px-3.5 py-2.5 text-sm font-semibold text-[#5c4033] shadow-sm transition hover:bg-[#5c4033] hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <FiRefreshCw
                      size={16}
                      className={
                        dangTai ? "animate-spin" : ""
                      }
                    />
                    <span>Làm mới</span>
                  </button>

                  {/* Đăng xuất trên điện thoại */}
                  <button
                    type="button"
                    onClick={dangXuat}
                    aria-label="Đăng xuất"
                    className="inline-flex items-center rounded-xl border border-[#ead8d2] bg-white p-2.5 text-[#a34c3c] md:hidden"
                  >
                    <FiLogOut size={16} />
                  </button>
                </div>
              </div>
            </header>

            {/* 14.3. NỘI DUNG NHÀ BẾP */}
            <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
              <div className="mx-auto w-full max-w-[1600px] space-y-5">

                {/* Thông báo thành công */}
                {thongBao && (
                  <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-emerald-800">
                    <FiCheckCircle
                      className="mt-0.5 shrink-0"
                      size={18}
                    />

                    <p className="flex-1 text-sm font-medium">
                      {thongBao}
                    </p>

                    <button
                      type="button"
                      onClick={() => setThongBao("")}
                      aria-label="Đóng thông báo"
                      className="rounded-md p-1 hover:bg-black/5"
                    >
                      <FiX size={16} />
                    </button>
                  </div>
                )}

                {/* Thông báo lỗi */}
                {loi && (
                  <div
                    role="alert"
                    className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-red-700"
                  >
                    <FiAlertCircle
                      className="mt-0.5 shrink-0"
                      size={18}
                    />

                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold">
                        Có lỗi xảy ra
                      </p>

                      <p className="mt-1 break-words text-sm">
                        {loi}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => taiDuLieu()}
                      className="shrink-0 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-sm font-semibold hover:bg-red-100"
                    >
                      Thử lại
                    </button>
                  </div>
                )}

                {/* Bộ lọc */}
                <BepToolbar
                  tuKhoa={tuKhoa}
                  onTuKhoa={setTuKhoa}
                  datePreset={datePreset}
                  onPreset={setDatePreset}
                  dateFrom={dateFrom}
                  dateTo={dateTo}
                  onFrom={setDateFrom}
                  onTo={setDateTo}
                  boLoc={boLoc}
                  onBoLoc={setBoLoc}
                  statusCounts={statusCounts}
                  sortDir={sortDir}
                  onSort={setSortDir}
                  dangLoc={dangLoc}
                  onReset={resetLoc}
                />

                {/* Danh sách đơn */}
                {dangTai &&
                monBep.length === 0 &&
                datBanBep.length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-2xl border border-[#e9dfd2] bg-white px-5 py-16 text-center shadow-sm">
                    <FiLoader className="animate-spin text-3xl text-[#a67c52]" />

                    <p className="mt-4 font-semibold">
                      Đang tải danh sách món...
                    </p>
                  </div>
                ) : mode === "taiban" ? (
                  <DanhSachTaiBan
                    donHang={donHang}
                    boLoc={boLoc}
                    donDangCapNhat={donDangCapNhat}
                    onCapNhat={capNhatTrangThai}
                  />
                ) : (
                  <DanhSachDatTruoc
                    bookings={datTruocHienThi}
                    loiDatBan={loiDatBan}
                    donDangCapNhat={donDangCapNhat}
                    onCapNhat={capNhatTrangThaiDatTruoc}
                  />
                )}
              </div>
            </main>
          </div>
        </div>
      </div>

      {/* ==================================================
          15. NÚT CHAT MESSENGER NỔI - KÉO THẢ ĐƯỢC
      ================================================== */}

      {!chatOpen && chatPositionReady && (
        <button
          type="button"
          onPointerDown={handleChatPointerDown}
          onPointerMove={handleChatPointerMove}
          onPointerUp={handleChatPointerUp}
          onPointerCancel={handleChatPointerUp}
          onClick={handleChatClick}
          aria-label="Mở chat nội bộ"
          title="Chat nội bộ - Giữ và kéo để di chuyển"
          style={{
            position: "fixed",
            left: chatPosition.x,
            top: chatPosition.y,
            width: CHAT_BUTTON_SIZE,
            height: CHAT_BUTTON_SIZE,
            touchAction: "none",
            zIndex: 9998,
            cursor: chatDraggingRef.current
              ? "grabbing"
              : "grab",
          }}
          className="group flex select-none items-center justify-center rounded-full border-4 border-white bg-gradient-to-br from-[#60A5FA] via-[#2563EB] to-[#1D4ED8] text-white shadow-[0_5px_22px_rgba(37,99,235,0.4)] transition-shadow duration-200 hover:shadow-[0_8px_28px_rgba(37,99,235,0.55)]"
        >
          <FiMessageCircle
            size={29}
            className="drop-shadow-sm transition-transform duration-200 group-hover:scale-110"
          />

          {/* Chấm trạng thái online */}
          <span className="absolute bottom-0.5 right-0.5 h-4 w-4 rounded-full border-[3px] border-white bg-[#31C76A]" />

          {/* Số tin nhắn chưa đọc */}
          {Number(soTinChuaDoc) > 0 && (
            <span className="absolute -right-1 -top-1 flex h-6 min-w-6 items-center justify-center rounded-full border-2 border-white bg-[#F43F5E] px-1 text-[11px] font-bold text-white shadow-md">
              {Number(soTinChuaDoc) > 99
                ? "99+"
                : soTinChuaDoc}
            </span>
          )}

          {/* Tooltip */}
          <span className="pointer-events-none absolute right-[72px] top-1/2 hidden -translate-y-1/2 whitespace-nowrap rounded-lg bg-[#172554] px-3 py-2 text-xs font-semibold text-white shadow-lg group-hover:block">
            Chat nội bộ
          </span>
        </button>
      )}

      {/* ==================================================
          16. CỬA SỔ CHAT NỘI BỘ
      ================================================== */}

      {chatOpen && (
        <div
          className="fixed inset-0"
          style={{ zIndex: 9999 }}
        >
          {/* Lớp nền */}
          <button
            type="button"
            aria-label="Đóng cửa sổ chat"
            onClick={dongChat}
            className="absolute inset-0 bg-slate-900/25 backdrop-blur-[2px]"
          />

          {/* Khung chat */}
          <div className="absolute bottom-4 right-4 top-4 flex w-[min(430px,calc(100vw-32px))] flex-col overflow-hidden rounded-2xl border border-blue-100 bg-white shadow-[0_15px_60px_rgba(15,23,42,0.25)] sm:bottom-6 sm:right-6 sm:top-auto sm:h-[min(680px,calc(100vh-48px))]">
            {/* Header chat */}
            

            {/* Nội dung chat */}
            <div className="min-h-0 flex-1 overflow-hidden">
              <ChatNoiBo
                onDaDoc={taiSoTinChuaDoc}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
