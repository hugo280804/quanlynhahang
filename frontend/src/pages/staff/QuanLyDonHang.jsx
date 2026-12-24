import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { useLocation, useNavigate } from "react-router-dom";

import {
  FiSearch,
  FiRefreshCw,
  FiShoppingBag,
  FiClock,
  FiCheckCircle,
  FiChevronRight,
  FiMapPin,
  FiUsers,
  FiClipboard,
  FiCoffee,
  FiAlertCircle,
  FiX,
  FiEye,
  FiActivity,
  FiArrowDown,
  FiArrowUp,
  FiRotateCcw,
  FiCalendar,
} from "react-icons/fi";

import staffApi from "../../services/staffApi";

/* ======================================================
   HÀM HỖ TRỢ VÀ CẤU HÌNH HIỂN THỊ
====================================================== */

// Chuyển giá trị đầu vào thành số, định dạng theo chuẩn tiền Việt Nam.
const money = (value) =>
  Number(value || 0).toLocaleString("vi-VN") + " ₫";

// Các trạng thái dùng để lọc đơn theo tình trạng chế biến của món.
const STATUSES = [
  { value: "all", label: "Tất cả đơn" },
  { value: "cho_che_bien", label: "Chờ chế biến" },
  { value: "dang_che_bien", label: "Đang chế biến" },
  { value: "hoan_thanh", label: "Hoàn thành" },
  { value: "da_phuc_vu", label: "Đã phục vụ" },
];

// Khi mở trang bình thường, mặc định chỉ hiển thị đơn trong ngày hôm nay.
const DEFAULT_PRESET = "today";

// Các lựa chọn nhanh cho bộ lọc thời gian.
const DATE_PRESETS = [
  { value: "today", label: "Hôm nay" },
  { value: "yesterday", label: "Hôm qua" },
  { value: "7days", label: "7 ngày qua" },
  { value: "all", label: "Tất cả" },
  { value: "custom", label: "Chọn ngày" },
];

// Cấu hình nhãn, màu nền, màu chữ và chấm trạng thái của từng món.
const ITEM_STATUSES = [
  {
    value: "cho_che_bien",
    label: "Chờ chế biến",
    className: "bg-amber-50 text-amber-700 ring-amber-200",
    dot: "bg-amber-500",
  },
  {
    value: "dang_che_bien",
    label: "Đang chế biến",
    className: "bg-blue-50 text-blue-700 ring-blue-200",
    dot: "bg-blue-500",
  },
  {
    value: "hoan_thanh",
    label: "Hoàn thành",
    className: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    dot: "bg-emerald-500",
  },
  {
    value: "da_phuc_vu",
    label: "Đã phục vụ",
    className: "bg-stone-100 text-stone-600 ring-stone-200",
    dot: "bg-stone-400",
  },
  {
    value: "da_huy",
    label: "Đã hủy",
    className: "bg-red-50 text-red-700 ring-red-200",
    dot: "bg-red-500",
  },
];

// Tìm cấu hình tương ứng với trạng thái món.
// Nếu trạng thái không nằm trong danh sách, trả về cấu hình mặc định.
const getItemStatus = (status) =>
  ITEM_STATUSES.find((item) => item.value === status) || {
    value: "khong_xac_dinh",
    label: "Chưa xác định",
    className: "bg-stone-100 text-stone-600 ring-stone-200",
    dot: "bg-stone-400",
  };

/* ======================================================
   LẤY DANH SÁCH MÓN CỦA ĐƠN
====================================================== */

// Gộp món gọi trực tiếp và món khách đặt trước thành một mảng.
// Thuộc tính loai_chi_tiet giúp phân biệt nguồn món khi cập nhật trạng thái.
const getOrderItems = (order) => [
  ...(Array.isArray(order?.chi_tiet)
    ? order.chi_tiet.map((item) => ({
        ...item,
        loai_chi_tiet: "goi_mon",
      }))
    : []),

  ...(Array.isArray(order?.mon_dat_truoc)
    ? order.mon_dat_truoc.map((item) => ({
        ...item,
        loai_chi_tiet: "dat_truoc",
      }))
    : []),
];

// Tính phần trăm tiến độ của đơn dựa trên số món đã hoàn thành hoặc phục vụ.
// Món đã hủy không được tính vào tổng số món cần hoàn tất.
const getOrderProgress = (order) => {
  const items = getOrderItems(order).filter(
    (item) => item.trang_thai !== "da_huy"
  );

  if (!items.length) return 0;

  const completed = items.filter((item) =>
    ["hoan_thanh", "da_phuc_vu"].includes(item.trang_thai)
  ).length;

  return Math.round((completed / items.length) * 100);
};

/* ======================================================
   XỬ LÝ NGÀY GIỜ
====================================================== */

// Danh sách tên trường ngày giờ có thể được API trả về.
// Hàm getOrderDate sẽ lần lượt kiểm tra các trường này.
const DATE_KEYS = [
  "gio_mo",
  "ngay_tao",
  "created_at",
  "thoi_gian_tao",
  "thoi_gian_goi",
  "ngay_dat",
  "thoi_gian",
  "ngay",
];

// Lấy ngày đại diện của đơn hàng.
// Nếu đơn không có trường ngày quen thuộc, thử lấy thời điểm chuyển món vào bếp,
// sau đó mới tìm các trường có tên liên quan đến ngày/giờ.
const getOrderDate = (order) => {
  if (!order) return null;

  for (const key of DATE_KEYS) {
    if (order[key]) return order[key];
  }

  const sent = getOrderItems(order)
    .map((item) => item.gio_chuyen_bep)
    .filter(Boolean)
    .sort();

  if (sent.length) return sent[0];

  const found = Object.keys(order).find(
    (key) =>
      /ngay|date|time|thoi_gian|created/i.test(key) &&
      order[key] &&
      !Number.isNaN(
        new Date(
          String(order[key]).replace(" ", "T")
        ).getTime()
      )
  );

  return found ? order[found] : null;
};

// Chuyển chuỗi ngày giờ thành đối tượng Date.
// Thay dấu cách giữa ngày và giờ bằng chữ T để hỗ trợ định dạng từ MySQL.
const parseDate = (value) => {
  if (!value) return null;

  const date = new Date(
    String(value).replace(" ", "T")
  );

  return Number.isNaN(date.getTime()) ? null : date;
};

// Tạo một ngày mới bằng cách cộng số ngày vào ngày được truyền vào.
const addDays = (date, number) =>
  new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate() + number
  );

// Đưa thời gian về đầu ngày (00:00:00.000).
const startOfDay = (date) =>
  new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate()
  );

// Tạo khoảng thời gian lọc dựa trên lựa chọn của người dùng.
// Khoảng lọc sử dụng mốc kết thúc không bao gồm (exclusive) để lấy trọn ngày cuối.
const getDateRange = (preset, from, to) => {
  const today = startOfDay(new Date());

  if (preset === "today") {
    return {
      start: today,
      end: addDays(today, 1),
    };
  }

  if (preset === "yesterday") {
    return {
      start: addDays(today, -1),
      end: today,
    };
  }

  if (preset === "7days") {
    return {
      start: addDays(today, -6),
      end: addDays(today, 1),
    };
  }

  if (preset === "custom") {
    const a = from
      ? parseDate(`${from}T00:00:00`)
      : null;

    const b = to
      ? parseDate(`${to}T00:00:00`)
      : a;

    if (!a && !b) return null;

    const first = a || b;
    const last = b || a;

    // Nếu người dùng nhập ngày đầu và ngày cuối ngược nhau,
    // tự sắp xếp lại để khoảng lọc vẫn hợp lệ.
    const [low, high] =
      first <= last
        ? [first, last]
        : [last, first];

    return {
      start: startOfDay(low),
      end: addDays(startOfDay(high), 1),
    };
  }

  // preset "all" không giới hạn ngày.
  return null;
};

// Kiểm tra ngày của một đơn có nằm trong khoảng lọc hay không.
const inDateRange = (value, range) => {
  if (!range) return true;

  const date = parseDate(value);

  if (!date) return false;

  return (
    date >= range.start &&
    date < range.end
  );
};

// Định dạng giờ theo kiểu 24 giờ, ví dụ 09:30.
const formatTime = (value) => {
  const date = parseDate(value);

  return date
    ? date.toLocaleTimeString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";
};

// Định dạng ngày đầy đủ, bao gồm thứ, ngày, tháng và năm.
const formatDay = (value) => {
  const date = parseDate(value);

  return date
    ? date.toLocaleDateString("vi-VN", {
        weekday: "long",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      })
    : "Chưa có ngày";
};

// Kết hợp giờ và ngày để hiển thị ngắn gọn trong danh sách đơn.
const formatDateTime = (value) => {
  const date = parseDate(value);

  return date
    ? `${formatTime(value)} · ${date.toLocaleDateString("vi-VN")}`
    : "";
};

/* ======================================================
   CÁC COMPONENT GIAO DIỆN DÙNG LẠI
====================================================== */

// Thẻ thống kê dùng để trình bày một chỉ số và biểu tượng tương ứng.
function StatCard({
  icon: Icon,
  label,
  value,
  description,
  iconClass,
}) {
  return (
    <div className="rounded-2xl border border-[#e9dfd2] bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-stone-500">
            {label}
          </p>

          <p className="mt-2 text-3xl font-bold tracking-tight text-[#5c4033]">
            {value}
          </p>

          <p className="mt-2 text-xs text-stone-500">
            {description}
          </p>
        </div>

        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${iconClass}`}
        >
          <Icon size={21} />
        </div>
      </div>
    </div>
  );
}

// Nhãn trạng thái món ăn, lấy màu sắc và nội dung từ ITEM_STATUSES.
function StatusBadge({ status }) {
  const config = getItemStatus(status);

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${config.className}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${config.dot}`}
      />
      {config.label}
    </span>
  );
}

// Trả về class CSS cho nút lọc, tùy theo nút đang được chọn hay không.
const chipClass = (active) =>
  `shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
    active
      ? "border-[#5c4033] bg-[#5c4033] text-white"
      : "border-[#e3d6c6] bg-white text-[#79563d] hover:bg-[#f8f1e7]"
  }`;

/* ======================================================
   TRANG QUẢN LÝ ĐƠN HÀNG
====================================================== */

export default function QuanLyDonHang() {
  // location dùng để nhận dữ liệu điều hướng, ví dụ ID đơn từ thông báo.
  const location = useLocation();

  // navigate dùng để cập nhật lại URL và xóa state điều hướng sau khi xử lý.
  const navigate = useNavigate();

  // Tham chiếu đến khung chi tiết để cuộn trang đến đúng vị trí.
  const detailRef = useRef(null);

  // Danh sách đơn hàng và đơn đang được nhân viên chọn xem.
  const [orders, setOrders] = useState([]);
  const [selected, setSelected] = useState(null);

  // Nội dung thông báo và trạng thái tải dữ liệu.
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Lưu ID món đang được xử lý xác nhận đã mang ra phục vụ.
  // Biến này giúp khóa thao tác trong lúc API đang cập nhật.
  const [servingItemId, setServingItemId] = useState(null);

  /* ==================================================
     TRẠNG THÁI BỘ LỌC
  ================================================== */

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  // Bộ lọc ngày mặc định là hôm nay khi nhân viên mở trang.
  const [datePreset, setDatePreset] = useState(
    DEFAULT_PRESET
  );

  // Hai giá trị ngày dùng khi người dùng chọn khoảng thời gian tùy chỉnh.
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  // desc: đơn mới nhất đứng trước; asc: đơn cũ nhất đứng trước.
  const [sortDir, setSortDir] = useState("desc");

  /* ==================================================
     TẢI DANH SÁCH ĐƠN HÀNG
  ================================================== */

  // silent = true chỉ bật trạng thái làm mới, không hiển thị màn hình loading toàn trang.
  const load = useCallback(async (silent = false) => {
    try {
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      // Gọi API lấy danh sách đơn dành cho nhân viên.
      const response = await staffApi.getOrders();
      const body = response?.data;

      // Chuẩn hóa nhiều cấu trúc phản hồi có thể có từ API
      // để luôn thu được một mảng đơn hàng.
      const data = Array.isArray(body?.data)
        ? body.data
        : Array.isArray(body?.data?.rows)
        ? body.data.rows
        : Array.isArray(body?.rows)
        ? body.rows
        : Array.isArray(body)
        ? body
        : Array.isArray(response)
        ? response
        : [];

      // Log phục vụ kiểm tra cấu trúc dữ liệu và trường ngày từ API.
      console.log(
        "[QuanLyDonHang] số đơn:",
        data.length,
        "| các trường:",
        data[0] && Object.keys(data[0]),
        "| ngày dò được:",
        data[0] && getOrderDate(data[0])
      );

      setOrders(data);

      // Nếu đang mở một đơn, đồng bộ lại dữ liệu chi tiết từ danh sách mới.
      // Nếu không tìm thấy đơn trong danh sách, giữ nguyên dữ liệu đang xem.
      setSelected((current) =>
        current
          ? data.find(
              (order) =>
                String(order.id) === String(current.id)
            ) || current
          : null
      );
    } catch (error) {
      console.error(
        "Lỗi tải danh sách đơn:",
        error
      );

      setMessage(
        error.response?.data?.message ||
          "Không tải được danh sách đơn hàng."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  /* ==================================================
     TẢI CHI TIẾT MỘT ĐƠN HÀNG
  ================================================== */

  const openOrder = async (id) => {
    try {
      setMessage("");

      // Lấy thông tin đầy đủ của đơn theo ID được chọn.
      const response = await staffApi.getOrder(id);

      const detail =
        response?.data?.data ||
        response?.data ||
        null;

      if (detail) {
        setSelected(detail);
      } else {
        setMessage("Không tìm thấy thông tin đơn hàng.");
      }
    } catch (error) {
      console.error(
        "Lỗi tải chi tiết đơn:",
        error
      );

      setMessage(
        error.response?.data?.message ||
          "Không tải được chi tiết đơn hàng."
      );
    }
  };

  /* ==================================================
     TỰ ĐỘNG MỞ ĐƠN HÀNG TỪ THÔNG BÁO
  ================================================== */

  useEffect(() => {
    // Lấy ID đơn hàng được truyền qua state khi điều hướng từ trang thông báo.
    const orderId = location.state?.orderId;

    if (!orderId) return;

    // Cờ ngăn cập nhật state nếu effect đã bị hủy hoặc component đã thay đổi.
    let cancelled = false;

    const openNotificationOrder = async () => {
      try {
        // Xóa các điều kiện lọc để đơn từ thông báo không bị ẩn khỏi danh sách.
        setSearch("");
        setFilter("all");
        setDatePreset("all");
        setDateFrom("");
        setDateTo("");
        setMessage("");

        // Lấy trực tiếp chi tiết đơn theo ID từ thông báo.
        const response = await staffApi.getOrder(orderId);

        const detail =
          response?.data?.data ||
          response?.data ||
          null;

        if (cancelled) return;

        if (!detail) {
          setMessage(
            "Không tìm thấy thông tin đơn hàng được thông báo."
          );
          return;
        }

        // Đặt đơn vừa lấy được làm đơn đang xem.
        setSelected(detail);

        // Tải lại danh sách để cập nhật thông tin tổng quan.
        await load(true);

        if (cancelled) return;

        // Sau khi dữ liệu đã được tải, cuộn đến khu vực chi tiết đơn hàng.
        requestAnimationFrame(() => {
          if (!cancelled) {
            detailRef.current?.scrollIntoView({
              behavior: "smooth",
              block: "start",
            });
          }
        });
      } catch (error) {
        console.error(
          "Lỗi tự động mở đơn từ thông báo:",
          error
        );

        if (!cancelled) {
          setMessage(
            error.response?.data?.message ||
              "Không thể mở đơn hàng từ thông báo."
          );
        }
      } finally {
        // Xóa state điều hướng để khi tải lại trang không tự mở lại đơn cũ.
        if (!cancelled) {
          navigate(location.pathname, {
            replace: true,
            state: null,
          });
        }
      }
    };

    openNotificationOrder();

    // Đánh dấu effect đã hủy khi component unmount hoặc dependency thay đổi.
    return () => {
      cancelled = true;
    };
  }, [
    location.key,
    location.pathname,
    location.state?.orderId,
    load,
    navigate,
  ]);

  /* ==================================================
     XÁC NHẬN MÓN ĐÃ ĐƯỢC MANG RA PHỤC VỤ
  ================================================== */

  const confirmServed = async (item) => {
    // Chỉ cho phép xác nhận món có ID, đang ở trạng thái hoàn thành
    // và không có thao tác xác nhận món khác đang chạy.
    if (
      !item?.id ||
      item.trang_thai !== "hoan_thanh" ||
      servingItemId !== null
    ) {
      return;
    }

    try {
      setServingItemId(item.id);
      setMessage("");

      // Món đặt trước và món gọi trực tiếp sử dụng hai API cập nhật riêng.
      if (item.loai_chi_tiet === "dat_truoc") {
        if (
          typeof staffApi.updateBookingKitchenStatus !==
          "function"
        ) {
          throw new Error(
            "staffApi chưa khai báo updateBookingKitchenStatus."
          );
        }

        await staffApi.updateBookingKitchenStatus(
          item.id,
          "da_phuc_vu"
        );
      } else {
        await staffApi.updateKitchenStatus(
          item.id,
          "da_phuc_vu"
        );
      }

      // Cập nhật lại danh sách đơn sau khi API xác nhận thành công.
      await load(true);

      // Tải lại chi tiết đơn đang mở để hiển thị trạng thái mới nhất.
      if (selected?.id) {
        const response = await staffApi.getOrder(
          selected.id
        );

        const detail =
          response?.data?.data ||
          response?.data ||
          null;

        if (detail) {
          setSelected(detail);
        }
      }

      setMessage(
        `Đã xác nhận mang món "${item.ten_mon || "Món ăn"}" ra phục vụ.`
      );
    } catch (error) {
      console.error(
        "Lỗi xác nhận món đã phục vụ:",
        error
      );

      setMessage(
        error.response?.data?.message ||
          error.message ||
          "Không thể xác nhận món đã phục vụ. Vui lòng thử lại."
      );
    } finally {
      // Mở khóa thao tác xác nhận sau khi xử lý xong, dù thành công hay thất bại.
      setServingItemId(null);
    }
  };

  /* ==================================================
     TẢI DỮ LIỆU LẦN ĐẦU
  ================================================== */

  useEffect(() => {
    // Gọi API khi component được khởi tạo.
    load();
  }, [load]);

  /* ==================================================
     TẠO KHOẢNG NGÀY VÀ LỌC ĐƠN THEO NGÀY
  ================================================== */

  const range = useMemo(
    () =>
      getDateRange(
        datePreset,
        dateFrom,
        dateTo
      ),
    [datePreset, dateFrom, dateTo]
  );

  // Chỉ giữ lại những đơn có ngày tạo nằm trong khoảng đã chọn.
  const ordersInRange = useMemo(
    () =>
      orders.filter((order) =>
        inDateRange(
          getOrderDate(order),
          range
        )
      ),
    [orders, range]
  );

  /* ==================================================
     TÌM KIẾM ĐƠN HÀNG
  ================================================== */

  const ordersSearched = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    if (!keyword) return ordersInRange;

    // Tìm kiếm trên mã đơn, mã bàn, khu vực và tên các món trong đơn.
    return ordersInRange.filter((order) =>
      [
        order.ma_don,
        order.ma_ban,
        order.ten_khu_vuc,
        ...getOrderItems(order).map(
          (item) => item.ten_mon
        ),
      ]
        .join(" ")
        .toLowerCase()
        .includes(keyword)
    );
  }, [ordersInRange, search]);

  /* ==================================================
     ĐẾM SỐ ĐƠN THEO TRẠNG THÁI MÓN
  ================================================== */

  const statusCounts = useMemo(() => {
    const counts = {
      all: ordersSearched.length,
    };

    // Một đơn được tính vào trạng thái nếu có ít nhất một món ở trạng thái đó.
    STATUSES.slice(1).forEach((status) => {
      counts[status.value] = ordersSearched.filter(
        (order) =>
          getOrderItems(order).some(
            (item) =>
              item.trang_thai === status.value
          )
      ).length;
    });

    return counts;
  }, [ordersSearched]);

  /* ==================================================
     LỌC THEO TRẠNG THÁI VÀ SẮP XẾP ĐƠN
  ================================================== */

  const filteredOrders = useMemo(() => {
    // desc tương ứng thời gian giảm dần; asc tương ứng thời gian tăng dần.
    const sign = sortDir === "desc" ? -1 : 1;

    return ordersSearched
      .filter(
        (order) =>
          filter === "all" ||
          getOrderItems(order).some(
            (item) =>
              item.trang_thai === filter
          )
      )
      .sort(
        (a, b) =>
          sign *
          (
            (parseDate(getOrderDate(a))?.getTime() || 0) -
            (parseDate(getOrderDate(b))?.getTime() || 0)
          )
      );
  }, [ordersSearched, filter, sortDir]);

  /* ==================================================
     GOM CÁC ĐƠN THEO NGÀY
  ================================================== */

  const groups = useMemo(() => {
    const result = [];

    filteredOrders.forEach((order) => {
      // Lấy nhãn ngày để nhóm các đơn có cùng ngày với nhau.
      const label = formatDay(
        getOrderDate(order)
      );

      const last = result[result.length - 1];

      if (last && last.label === label) {
        last.orders.push(order);
      } else {
        result.push({
          label,
          orders: [order],
        });
      }
    });

    return result;
  }, [filteredOrders]);

  /* ==================================================
     TÍNH TOÁN CÁC CHỈ SỐ THỐNG KÊ
  ================================================== */

  const stats = useMemo(() => {
    // Lấy toàn bộ món thuộc các đơn trong khoảng ngày đang chọn.
    const allItems = ordersInRange.flatMap(
      getOrderItems
    );

    // Đếm số món có trạng thái thuộc danh sách được truyền vào.
    const count = (list) =>
      allItems.filter((item) =>
        list.includes(item.trang_thai)
      ).length;

    return {
      total: ordersInRange.length,
      waiting: count(["cho_che_bien"]),
      cooking: count(["dang_che_bien"]),
      completed: count([
        "hoan_thanh",
        "da_phuc_vu",
      ]),
    };
  }, [ordersInRange]);

  /* ==================================================
     CHUẨN BỊ DỮ LIỆU CHO KHUNG CHI TIẾT
  ================================================== */

  // Danh sách tất cả món của đơn đang chọn.
  const selectedItems = getOrderItems(selected);

  // Loại bỏ món đã hủy để tính tiến độ và số món cần phục vụ.
  const activeItems = selectedItems.filter(
    (item) => item.trang_thai !== "da_huy"
  );

  // Các món đã hoàn thành chế biến hoặc đã được phục vụ.
  const completedItems = activeItems.filter(
    (item) =>
      ["hoan_thanh", "da_phuc_vu"].includes(
        item.trang_thai
      )
  );

  // Xác định bộ lọc có đang khác trạng thái mặc định hay không.
  const dangLoc =
    Boolean(search) ||
    filter !== "all" ||
    datePreset !== DEFAULT_PRESET;

  // Đưa toàn bộ điều kiện lọc về trạng thái mặc định.
  const resetLoc = () => {
    setSearch("");
    setFilter("all");
    setDatePreset(DEFAULT_PRESET);
    setDateFrom("");
    setDateTo("");
  };

  // Chuyển tên lựa chọn ngày thành nội dung mô tả ngắn cho thẻ thống kê.
  const moTaNgay =
    DATE_PRESETS.find(
      (preset) => preset.value === datePreset
    )?.label.toLowerCase() || "";

  /* ==================================================
     GIAO DIỆN CHÍNH
  ================================================== */

  return (
    <main className="min-h-screen bg-[#f5f1ea] px-4 py-6 text-[#5c4033] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1600px] space-y-6">

        {/* HEADER: tiêu đề trang và nút tải lại danh sách */}

        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Quản lý đơn hàng
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-stone-500">
              Theo dõi đơn gọi món, kiểm tra tiến độ chế biến
              và nắm bắt những món đã hoàn thành để phục vụ
              khách hàng.
            </p>
          </div>

          <button
            type="button"
            onClick={() => load(true)}
            disabled={refreshing}
            className="inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-xl border border-[#dfd2c1] bg-white px-4 py-2.5 text-sm font-semibold text-[#5c4033] shadow-sm transition hover:bg-[#fffaf3] disabled:cursor-not-allowed disabled:opacity-60 sm:self-auto"
          >
            <FiRefreshCw
              size={16}
              className={
                refreshing ? "animate-spin" : ""
              }
            />
            Làm mới
          </button>
        </header>

        {/* THÔNG BÁO: hiển thị kết quả thao tác hoặc lỗi API */}

        {message && (
          <div
            role="alert"
            className={`flex items-start gap-3 rounded-xl border px-4 py-3 ${
              message.startsWith("Đã xác nhận")
                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                : "border-red-200 bg-red-50 text-red-700"
            }`}
          >
            {message.startsWith("Đã xác nhận") ? (
              <FiCheckCircle
                className="mt-0.5 shrink-0"
                size={18}
              />
            ) : (
              <FiAlertCircle
                className="mt-0.5 shrink-0"
                size={18}
              />
            )}

            <p className="flex-1 text-sm font-medium">
              {message}
            </p>

            <button
              type="button"
              onClick={() => setMessage("")}
              aria-label="Đóng thông báo"
              className="rounded-md p-1 hover:bg-black/5"
            >
              <FiX size={16} />
            </button>
          </div>
        )}

        {/* THANH LỌC: tìm kiếm, sắp xếp, lọc ngày và trạng thái */}

        <section className="space-y-4 rounded-2xl border border-[#e9dfd2] bg-white p-4 shadow-sm">
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <div className="relative flex-1">
              <FiSearch
                size={18}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400"
              />

              <input
                type="text"
                value={search}
                onChange={(e) =>
                  setSearch(e.target.value)
                }
                placeholder="Tìm mã đơn, bàn, khu vực, tên món..."
                className="h-11 w-full rounded-xl border border-[#e7ded1] bg-[#fffdf9] pl-10 pr-10 text-sm outline-none transition placeholder:text-stone-400 focus:border-[#b9956a] focus:ring-4 focus:ring-[#c8a97e]/15"
              />

              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Xóa tìm kiếm"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700"
                >
                  <FiX />
                </button>
              )}
            </div>

            {/* Đổi thứ tự hiển thị đơn từ mới đến cũ hoặc ngược lại. */}
            <button
              type="button"
              onClick={() =>
                setSortDir(
                  sortDir === "desc" ? "asc" : "desc"
                )
              }
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[#e3d6c6] bg-white px-4 text-sm font-semibold text-[#79563d] transition hover:bg-[#f8f1e7]"
            >
              {sortDir === "desc" ? (
                <FiArrowDown size={15} />
              ) : (
                <FiArrowUp size={15} />
              )}

              {sortDir === "desc"
                ? "Mới nhất trước"
                : "Cũ nhất trước"}
            </button>
          </div>

          {/* LỌC NGÀY: chọn nhanh hoặc nhập ngày bắt đầu/kết thúc */}

          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <span className="flex items-center gap-1.5 text-sm font-semibold lg:w-24">
              <FiCalendar size={15} />
              Ngày
            </span>

            <div className="flex flex-wrap gap-2">
              {DATE_PRESETS.map((preset) => (
                <button
                  key={preset.value}
                  type="button"
                  aria-pressed={
                    datePreset === preset.value
                  }
                  onClick={() =>
                    setDatePreset(preset.value)
                  }
                  className={chipClass(
                    datePreset === preset.value
                  )}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            {datePreset === "custom" && (
              <div className="flex flex-wrap items-center gap-2 text-sm text-stone-600">
                <label className="flex items-center gap-2">
                  Từ

                  <input
                    type="date"
                    value={dateFrom}
                    max={dateTo || undefined}
                    onChange={(e) =>
                      setDateFrom(e.target.value)
                    }
                    className="h-10 rounded-xl border border-[#e7ded1] bg-[#fffdf9] px-3 outline-none focus:border-[#b9956a]"
                  />
                </label>

                <label className="flex items-center gap-2">
                  đến

                  <input
                    type="date"
                    value={dateTo}
                    min={dateFrom || undefined}
                    onChange={(e) =>
                      setDateTo(e.target.value)
                    }
                    className="h-10 rounded-xl border border-[#e7ded1] bg-[#fffdf9] px-3 outline-none focus:border-[#b9956a]"
                  />
                </label>
              </div>
            )}
          </div>

          {/* LỌC TRẠNG THÁI: số lượng bên cạnh là số đơn có món ở trạng thái đó */}

          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <span className="text-sm font-semibold lg:w-24">
              Trạng thái
            </span>

            <div className="flex flex-wrap gap-2">
              {STATUSES.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  aria-pressed={
                    filter === item.value
                  }
                  onClick={() =>
                    setFilter(item.value)
                  }
                  className={`${chipClass(
                    filter === item.value
                  )} inline-flex items-center gap-2`}
                >
                  {item.label}

                  <span
                    className={`rounded-full px-1.5 text-[11px] font-bold ${
                      filter === item.value
                        ? "bg-white/20"
                        : "bg-[#f1e5d5] text-[#8b6345]"
                    }`}
                  >
                    {statusCounts[item.value]}
                  </span>
                </button>
              ))}
            </div>

            {/* Chỉ hiển thị nút xóa lọc khi có ít nhất một điều kiện lọc đang áp dụng. */}
            {dangLoc && (
              <button
                type="button"
                onClick={resetLoc}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#a34c3c] hover:underline lg:ml-auto"
              >
                <FiRotateCcw size={14} />
                Xóa bộ lọc
              </button>
            )}
          </div>
        </section>

        {/* CẢNH BÁO: có dữ liệu nhưng không có đơn phù hợp với khoảng ngày */}

        {!loading &&
          orders.length > 0 &&
          ordersInRange.length === 0 && (
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              <FiAlertCircle size={18} />

              <p className="flex-1">
                Có {orders.length} đơn nhưng không có đơn nào
                trong khoảng ngày đang chọn.
              </p>

              <button
                type="button"
                onClick={() => setDatePreset("all")}
                className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 font-semibold hover:bg-amber-100"
              >
                Xem tất cả ngày
              </button>
            </div>
          )}

        {/* CẢNH BÁO: đơn thiếu thông tin ngày sẽ không thể xuất hiện khi lọc theo ngày */}

        {!loading &&
          datePreset !== "all" &&
          orders.some(
            (order) => !getOrderDate(order)
          ) && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              {
                orders.filter(
                  (order) => !getOrderDate(order)
                ).length
              }{" "}
              đơn không có thông tin ngày nên bị ẩn khi lọc
              theo ngày. API danh sách đơn cần trả thêm trường
              ngày tạo hoặc giờ chuyển bếp.
            </div>
          )}

        {/* Trạng thái rỗng khi API tải thành công nhưng không trả về đơn hàng nào. */}
        {!loading &&
          orders.length === 0 &&
          !message && (
            <div className="rounded-xl border border-stone-200 bg-white px-4 py-3 text-sm text-stone-600">
              API không trả về đơn nào. Mở F12 → Console để kiểm
              tra dữ liệu API.
            </div>
          )}

        {/* THỐNG KÊ: số đơn và số món theo trạng thái trong khoảng ngày đã chọn */}

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            icon={FiShoppingBag}
            label="Tổng đơn hàng"
            value={stats.total}
            description={`Đơn trong khoảng: ${moTaNgay}`}
            iconClass="bg-[#f4eadb] text-[#8b6345]"
          />

          <StatCard
            icon={FiClock}
            label="Chờ chế biến"
            value={stats.waiting}
            description="Món đang chờ nhà bếp"
            iconClass="bg-amber-50 text-amber-600"
          />

          <StatCard
            icon={FiCoffee}
            label="Đang chế biến"
            value={stats.cooking}
            description="Món đang được chuẩn bị"
            iconClass="bg-blue-50 text-blue-600"
          />

          <StatCard
            icon={FiCheckCircle}
            label="Đã hoàn thành"
            value={stats.completed}
            description="Món hoàn thành hoặc đã phục vụ"
            iconClass="bg-emerald-50 text-emerald-600"
          />
        </section>

        {/* NỘI DUNG CHÍNH: danh sách đơn bên trái, chi tiết đơn bên phải */}

        <section className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(320px,0.85fr)_minmax(0,1.45fr)]">

          {/* DANH SÁCH ĐƠN HÀNG */}

          <div className="min-w-0 overflow-hidden rounded-2xl border border-[#e9dfd2] bg-white shadow-sm">
            <div className="flex items-center justify-between gap-3 border-b border-[#eee5da] p-5">
              <div>
                <h2 className="text-lg font-bold">
                  Danh sách đơn
                </h2>

                <p className="mt-1 text-xs text-stone-500">
                  Chọn đơn để xem chi tiết
                </p>
              </div>

              <span className="rounded-lg bg-[#f5f1ea] px-3 py-1.5 text-xs font-bold text-[#8b6345]">
                {filteredOrders.length} đơn
              </span>
            </div>

            <div className="max-h-[760px] overflow-y-auto p-3">
              {loading ? (
                // Hiệu ứng skeleton trong lúc chờ API trả về danh sách đơn.
                <div className="space-y-3 p-2">
                  {[1, 2, 3].map((number) => (
                    <div
                      key={number}
                      className="h-28 animate-pulse rounded-xl bg-[#f5f1ea]"
                    />
                  ))}
                </div>
              ) : filteredOrders.length === 0 ? (
                // Hiển thị hướng dẫn khi không có đơn phù hợp với điều kiện lọc.
                <div className="px-5 py-14 text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#f5f1ea] text-[#a67c52]">
                    <FiClipboard size={25} />
                  </div>

                  <h3 className="mt-4 font-semibold">
                    Không có đơn trong bộ lọc này
                  </h3>

                  <p className="mt-1 text-sm text-stone-500">
                    Thử chọn ngày khác hoặc xóa bộ lọc.
                  </p>

                  {dangLoc && (
                    <button
                      type="button"
                      onClick={resetLoc}
                      className="mt-4 rounded-lg border border-[#e3d6c6] px-3 py-2 text-sm font-semibold text-[#79563d] hover:bg-[#f8f1e7]"
                    >
                      Xóa bộ lọc
                    </button>
                  )}
                </div>
              ) : (
                // Hiển thị danh sách đã được nhóm theo ngày.
                <div className="space-y-4">
                  {groups.map((group) => (
                    <div
                      key={group.label}
                      className="space-y-2"
                    >
                      {groups.length > 1 && (
                        <h3 className="sticky top-0 z-[1] flex items-center gap-2 bg-white/95 px-1 py-1.5 text-xs font-bold capitalize text-[#8b6345] backdrop-blur">
                          <FiCalendar size={13} />
                          {group.label}

                          <span className="rounded-full bg-[#f1e5d5] px-2 py-0.5 text-[10px]">
                            {group.orders.length} đơn
                          </span>
                        </h3>
                      )}

                      {group.orders.map((order) => {
                        // Xác định đơn hiện tại có phải đơn đang được mở hay không.
                        const isSelected =
                          String(selected?.id) ===
                          String(order.id);

                        // Tính tiến độ và lấy danh sách món thuộc đơn.
                        const progress =
                          getOrderProgress(order);

                        const items =
                          getOrderItems(order);

                        // Hàm đếm số món theo một trạng thái cụ thể.
                        const count = (status) =>
                          items.filter(
                            (item) =>
                              item.trang_thai === status
                          ).length;

                        const waitingCount =
                          count("cho_che_bien");

                        const cookingCount =
                          count("dang_che_bien");

                        const readyCount =
                          count("hoan_thanh");

                        const time = formatDateTime(
                          getOrderDate(order)
                        );

                        return (
                          <button
                            key={order.id}
                            type="button"
                            onClick={() =>
                              openOrder(order.id)
                            }
                            className={`w-full rounded-xl border p-4 text-left transition ${
                              isSelected
                                ? "border-[#b9956a] bg-[#fbf5eb] shadow-sm ring-1 ring-[#c8a97e]/30"
                                : "border-transparent bg-white hover:border-[#e8d9c5] hover:bg-[#fffdf9]"
                            }`}
                          >
                            {/* Mã đơn và tổng số món */}
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex min-w-0 items-center gap-3">
                                <div
                                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                                    isSelected
                                      ? "bg-[#5c4033] text-white"
                                      : "bg-[#f2e9dd] text-[#8b6345]"
                                  }`}
                                >
                                  <FiShoppingBag size={19} />
                                </div>

                                <div className="min-w-0">
                                  <p className="truncate font-bold text-[#5c4033]">
                                    {order.ma_don ||
                                      `Đơn #${order.id}`}
                                  </p>

                                  <p className="mt-1 text-xs text-stone-500">
                                    {items.length} món trong đơn
                                  </p>
                                </div>
                              </div>

                              <FiChevronRight
                                size={18}
                                className={`mt-1 shrink-0 ${
                                  isSelected
                                    ? "text-[#8b6345]"
                                    : "text-stone-300"
                                }`}
                              />
                            </div>

                            {/* Thông tin bàn, khu vực và thời gian */}
                            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-stone-500">
                              <span className="inline-flex items-center gap-1.5">
                                <FiMapPin size={14} />
                                Bàn {order.ma_ban || "—"}
                              </span>

                              <span className="inline-flex items-center gap-1.5">
                                <FiUsers size={14} />
                                {order.ten_khu_vuc ||
                                  "Chưa phân khu"}
                              </span>

                              {time && (
                                <span className="inline-flex items-center gap-1.5">
                                  <FiClock size={14} />
                                  {time}
                                </span>
                              )}
                            </div>

                            {/* Tạm tính và số lượng món theo trạng thái */}
                            <div className="mt-4 flex items-center justify-between gap-3">
                              <span className="text-sm font-bold text-[#8b6345]">
                                {money(order.tam_tinh)}
                              </span>

                              <div className="flex flex-wrap justify-end gap-1.5">
                                {waitingCount > 0 && (
                                  <span className="rounded-md bg-amber-50 px-2 py-1 text-[10px] font-semibold text-amber-700">
                                    {waitingCount} chờ
                                  </span>
                                )}

                                {cookingCount > 0 && (
                                  <span className="rounded-md bg-blue-50 px-2 py-1 text-[10px] font-semibold text-blue-700">
                                    {cookingCount} đang làm
                                  </span>
                                )}

                                {readyCount > 0 && (
                                  <span className="rounded-md bg-emerald-50 px-2 py-1 text-[10px] font-semibold text-emerald-700">
                                    {readyCount} đã xong
                                  </span>
                                )}

                                {items.length > 0 &&
                                  items.every((item) =>
                                    [
                                      "hoan_thanh",
                                      "da_phuc_vu",
                                      "da_huy",
                                    ].includes(item.trang_thai)
                                  ) && (
                                    <span className="rounded-md bg-stone-100 px-2 py-1 text-[10px] font-semibold text-stone-600">
                                      Hoàn tất chế biến
                                    </span>
                                  )}
                              </div>
                            </div>

                            {/* Thanh tiến độ chế biến của đơn */}
                            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#eee7de]">
                              <div
                                className="h-full rounded-full bg-[#b9956a] transition-all duration-300"
                                style={{
                                  width: `${progress}%`,
                                }}
                              />
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* KHUNG CHI TIẾT ĐƠN HÀNG */}

          <div
            ref={detailRef}
            className="min-w-0 scroll-mt-24 overflow-hidden rounded-2xl border border-[#e9dfd2] bg-white shadow-sm"
          >
            {!selected ? (
              // Trạng thái ban đầu khi nhân viên chưa chọn đơn nào.
              <div className="flex min-h-[460px] flex-col items-center justify-center px-6 py-14 text-center">
                <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-[#f5f1ea] text-[#a67c52]">
                  <FiEye size={34} />
                </div>

                <h2 className="mt-5 text-lg font-bold">
                  Chi tiết đơn hàng
                </h2>

                <p className="mt-2 max-w-sm text-sm leading-6 text-stone-500">
                  Chọn một đơn hàng ở danh sách bên trái để xem
                  thông tin món và theo dõi tiến độ chế biến.
                </p>
              </div>
            ) : (
              <>
                {/* THÔNG TIN ĐƠN: mã đơn, bàn, khu vực và tiến độ */}

                <div className="border-b border-[#eee5da] bg-gradient-to-r from-[#fffaf3] to-white p-5 sm:p-6">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div>
                      <p className="text-xs font-semibold text-[#a67c52]">
                        Thông tin đơn hàng
                      </p>

                      <h2 className="mt-2 text-xl font-bold">
                        {selected.ma_don ||
                          `Đơn #${selected.id}`}
                      </h2>

                      <div className="mt-3 flex flex-wrap gap-3 text-sm text-stone-500">
                        <span className="inline-flex items-center gap-1.5">
                          <FiMapPin size={15} />
                          Bàn {selected.ma_ban || "—"}
                        </span>

                        <span className="inline-flex items-center gap-1.5">
                          <FiUsers size={15} />
                          {selected.ten_khu_vuc ||
                            "Chưa phân khu"}
                        </span>

                        {formatDateTime(
                          getOrderDate(selected)
                        ) && (
                          <span className="inline-flex items-center gap-1.5">
                            <FiClock size={15} />
                            {formatDateTime(
                              getOrderDate(selected)
                            )}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Gọi lại API để lấy thông tin mới nhất của đơn đang mở. */}
                    <button
                      type="button"
                      onClick={() =>
                        openOrder(selected.id)
                      }
                      className="inline-flex h-10 items-center justify-center gap-2 self-start rounded-lg border border-[#e3d6c6] bg-white px-3 text-xs font-semibold text-[#79563d] transition hover:bg-[#f8f1e7]"
                    >
                      <FiRefreshCw size={14} />
                      Tải chi tiết
                    </button>
                  </div>

                  {/* Hai chỉ số nhanh: tổng số món và phần trăm hoàn tất */}
                  <div className="mt-5 grid grid-cols-2 gap-3">
                    <div className="rounded-xl border border-[#eee3d6] bg-white p-3">
                      <p className="text-xs text-stone-500">
                        Số món
                      </p>

                      <p className="mt-1 text-xl font-bold">
                        {selectedItems.length}
                      </p>
                    </div>

                    <div className="rounded-xl border border-[#eee3d6] bg-white p-3">
                      <p className="text-xs text-stone-500">
                        Tiến độ hoàn tất
                      </p>

                      <p className="mt-1 text-xl font-bold text-emerald-700">
                        {getOrderProgress(selected)}%
                      </p>
                    </div>
                  </div>

                  {/* Thanh tiến độ tổng hợp từ trạng thái của các món trong đơn */}
                  <div className="mt-4">
                    <div className="mb-2 flex justify-between text-xs text-stone-500">
                      <span>Tiến độ chế biến</span>

                      <span>
                        {getOrderProgress(selected)}%
                      </span>
                    </div>

                    <div className="h-2 overflow-hidden rounded-full bg-[#eee7de]">
                      <div
                        className="h-full rounded-full bg-emerald-600 transition-all duration-300"
                        style={{
                          width: `${getOrderProgress(selected)}%`,
                        }}
                      />
                    </div>

                    <p className="mt-2 text-xs text-stone-500">
                      <FiActivity
                        className="mr-1 inline"
                        size={13}
                      />
                      Tiến độ được hiển thị theo trạng thái món
                      do bếp cập nhật.
                    </p>
                  </div>
                </div>

                {/* DANH SÁCH MÓN: hiển thị số lượng, ghi chú và trạng thái từng món */}

                <div className="p-5 sm:p-6">
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <div>
                      <h3 className="font-bold">
                        Danh sách món ăn
                      </h3>

                      <p className="mt-1 text-xs text-stone-500">
                        Theo dõi tình trạng món trong đơn
                      </p>
                    </div>

                    <span className="rounded-lg bg-[#f5f1ea] px-3 py-1.5 text-xs font-bold text-[#8b6345]">
                      {selectedItems.length} món
                    </span>
                  </div>

                  {selectedItems.length === 0 ? (
                    // Thông báo nếu đơn chưa có món nào.
                    <div className="rounded-xl border border-dashed border-[#e4d8c8] px-5 py-10 text-center text-sm text-stone-500">
                      Đơn hàng chưa có món ăn.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {selectedItems.map((item, index) => (
                        <article
                          key={`${item.id}-${index}`}
                          className="rounded-xl border border-[#eee5da] bg-[#fffdf9] p-4"
                        >
                          <div className="flex items-start gap-3">
                            {/* Ô số lượng món */}
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f1e5d5] text-sm font-bold text-[#8b6345]">
                              {item.so_luong}x
                            </div>

                            <div className="min-w-0 flex-1">
                              {/* Tên món và nhãn trạng thái hiện tại */}
                              <div className="flex flex-wrap items-start justify-between gap-2">
                                <h4 className="font-bold leading-6 text-[#5c4033]">
                                  {item.ten_mon || "Món ăn"}
                                </h4>

                                <StatusBadge
                                  status={item.trang_thai}
                                />
                              </div>

                              {/* Ghi chú riêng của khách hoặc nhân viên cho món */}
                              {item.ghi_chu && (
                                <p className="mt-3 break-words rounded-lg bg-[#f7f2eb] px-3 py-2.5 text-sm text-stone-700">
                                  <span className="font-semibold">
                                    Ghi chú:
                                  </span>{" "}
                                  {item.ghi_chu}
                                </p>
                              )}

                              {/* MÓN HOÀN THÀNH: cho phép nhân viên xác nhận đã mang món ra */}

                              {item.trang_thai ===
                                "hoan_thanh" && (
                                <div className="mt-3 space-y-3">
                                  <div className="flex items-center gap-2 rounded-lg border border-emerald-100 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
                                    <FiCheckCircle size={15} />
                                    Món đã hoàn thành, có thể
                                    mang ra phục vụ.
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      confirmServed(item)
                                    }
                                    disabled={
                                      servingItemId !== null
                                    }
                                    className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                                  >
                                    {servingItemId ===
                                    item.id ? (
                                      <>
                                        <FiRefreshCw
                                          size={16}
                                          className="animate-spin"
                                        />
                                        Đang cập nhật...
                                      </>
                                    ) : (
                                      <>
                                        <FiCheckCircle
                                          size={16}
                                        />
                                        Xác nhận đã mang ra
                                        phục vụ
                                      </>
                                    )}
                                  </button>
                                </div>
                              )}

                              {/* MÓN ĐÃ PHỤC VỤ: hiển thị xác nhận, không còn nút thao tác */}

                              {item.trang_thai ===
                                "da_phuc_vu" && (
                                <div className="mt-3 flex items-center gap-2 rounded-lg border border-stone-200 bg-stone-100 px-3 py-2 text-xs font-medium text-stone-600">
                                  <FiCheckCircle size={15} />
                                  Nhân viên đã xác nhận mang
                                  món ra phục vụ.
                                </div>
                              )}

                              {/* MÓN ĐANG CHẾ BIẾN: thông báo bếp đang thực hiện */}

                              {item.trang_thai ===
                                "dang_che_bien" && (
                                <div className="mt-3 flex items-center gap-2 rounded-lg border border-blue-100 bg-blue-50 px-3 py-2 text-xs font-medium text-blue-800">
                                  <FiCoffee size={15} />
                                  Nhà bếp đang chế biến món này.
                                </div>
                              )}

                              {/* MÓN ĐANG CHỜ: thông báo bếp chưa tiếp nhận chế biến */}

                              {item.trang_thai ===
                                "cho_che_bien" && (
                                <div className="mt-3 flex items-center gap-2 rounded-lg border border-amber-100 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
                                  <FiClock size={15} />
                                  Món đang chờ nhà bếp tiếp nhận.
                                </div>
                              )}
                            </div>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </div>

                {/* TỔNG TIỀN VÀ SỐ MÓN ĐÃ HOÀN TẤT */}

                <div className="border-t border-[#eee5da] bg-[#fffaf3] p-5 sm:p-6">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm text-stone-500">
                        Tổng tạm tính
                      </p>

                      <p className="mt-1 text-2xl font-bold text-[#5c4033]">
                        {money(selected.tam_tinh)}
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="text-xs text-stone-500">
                        Món hoàn tất
                      </p>

                      <p className="mt-1 text-lg font-bold text-emerald-700">
                        {completedItems.length}/
                        {activeItems.length}
                      </p>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
