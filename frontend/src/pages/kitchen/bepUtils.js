// ======================================================
// 1. IMPORT THƯ VIỆN
// ======================================================

import {
  FiClock,
  FiZap,
  FiCheckCircle,
} from "react-icons/fi";

// ======================================================
// 2. CẤU HÌNH TRẠNG THÁI VÀ BỘ LỌC
// ======================================================

// Các trạng thái đơn đặt bàn được xem là đang hoạt động.
export const BOOKING_ACTIVE = [
  "da_xac_nhan",
  "hoan_thanh",
];

// Danh sách trạng thái chế biến món ăn.
export const TRANG_THAI = {
  CHO: "cho_che_bien",
  DANG_LAM: "dang_che_bien",
  HOAN_THANH: "hoan_thanh",
};

// Các trạng thái chế biến hợp lệ trong hệ thống.
export const TRANG_THAI_HOP_LE = [
  TRANG_THAI.CHO,
  TRANG_THAI.DANG_LAM,
  TRANG_THAI.HOAN_THANH,
];

// Cấu hình các cột hiển thị trên màn hình bếp.
export const API_COLUMNS = [
  {
    key: TRANG_THAI.CHO,
    title: "Chờ chế biến",
    description: "Món mới chuyển xuống bếp",
    icon: FiClock,
    color: "amber",
  },
  {
    key: TRANG_THAI.DANG_LAM,
    title: "Đang chế biến",
    description: "Các món đang được thực hiện",
    icon: FiZap,
    color: "blue",
  },
  {
    key: TRANG_THAI.HOAN_THANH,
    title: "Hoàn thành",
    description: "Các món đã sẵn sàng phục vụ",
    icon: FiCheckCircle,
    color: "emerald",
  },
];

// Cấu hình các nút lọc trạng thái trên thanh công cụ.
export const STATUS_CHIPS = [
  {
    key: "all",
    label: "Tất cả",
  },
  {
    key: TRANG_THAI.CHO,
    label: "Chờ chế biến",
    dot: "bg-amber-500",
  },
  {
    key: TRANG_THAI.DANG_LAM,
    label: "Đang chế biến",
    dot: "bg-blue-500",
  },
  {
    key: TRANG_THAI.HOAN_THANH,
    label: "Hoàn thành",
    dot: "bg-emerald-500",
  },
];

// Cấu hình các mốc thời gian dùng để lọc đơn hàng.
export const DATE_PRESETS = [
  {
    key: "today",
    label: "Hôm nay",
  },
  {
    key: "yesterday",
    label: "Hôm qua",
  },
  {
    key: "7days",
    label: "7 ngày qua",
  },
  {
    key: "all",
    label: "Tất cả",
  },
  {
    key: "custom",
    label: "Chọn ngày",
  },
];

// ======================================================
// 3. HỖ TRỢ ĐỌC DỮ LIỆU RESPONSE API
// ======================================================

// Lấy danh sách dữ liệu từ nhiều cấu trúc response API khác nhau.
export const unwrapArray = (response) => {
  if (Array.isArray(response)) {
    return response;
  }

  const candidates = [
    response?.data,
    response?.data?.data,
    response?.data?.rows,
    response?.data?.results,
    response?.data?.items,
    response?.data?.danh_sach,
    response?.data?.don_hang,
    response?.rows,
    response?.results,
    response?.items,
    response?.danh_sach,
    response?.don_hang,
  ];

  for (const candidate of candidates) {
    if (Array.isArray(candidate)) {
      return candidate;
    }
  }

  return [];
};

// Lấy giá trị đầu tiên hợp lệ trong danh sách tên cột.
export const getValue = (
  object,
  keys,
  fallback = ""
) => {
  for (const key of keys) {
    if (
      object?.[key] !== undefined &&
      object?.[key] !== null
    ) {
      return object[key];
    }
  }

  return fallback;
};

// ======================================================
// 4. XỬ LÝ VÀ CHUYỂN ĐỔI NGÀY THÁNG
// ======================================================

// Chuyển giá trị đầu vào thành đối tượng Date hợp lệ.
export const parseDate = (value) => {
  if (!value) return null;

  if (value instanceof Date) {
    return Number.isNaN(value.getTime())
      ? null
      : value;
  }

  const date = new Date(
    String(value).replace(" ", "T")
  );

  return Number.isNaN(date.getTime())
    ? null
    : date;
};

// Đưa thời gian về đầu ngày (00:00:00).
export const startOfDay = (date) =>
  new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate()
  );

// Chuyển ngày thành chuỗi YYYY-MM-DD để sử dụng trong input date.
export const toInputDate = (date) => {
  const mm = String(
    date.getMonth() + 1
  ).padStart(2, "0");

  const dd = String(
    date.getDate()
  ).padStart(2, "0");

  return `${date.getFullYear()}-${mm}-${dd}`;
};

// Tính khoảng thời gian dựa trên bộ lọc ngày được chọn.
export const getDateRange = (
  preset,
  from,
  to
) => {
  const today = startOfDay(new Date());

  // Cộng hoặc trừ số ngày so với ngày được cung cấp.
  const addDays = (date, amount) =>
    new Date(
      date.getFullYear(),
      date.getMonth(),
      date.getDate() + amount
    );

  // Lọc dữ liệu trong ngày hiện tại.
  if (preset === "today") {
    return {
      start: today,
      end: addDays(today, 1),
    };
  }

  // Lọc dữ liệu trong ngày hôm qua.
  if (preset === "yesterday") {
    return {
      start: addDays(today, -1),
      end: today,
    };
  }

  // Lọc dữ liệu trong 7 ngày gần nhất, bao gồm hôm nay.
  if (preset === "7days") {
    return {
      start: addDays(today, -6),
      end: addDays(today, 1),
    };
  }

  // Lọc theo khoảng ngày do người dùng tự chọn.
  if (preset === "custom") {
    const start = from
      ? parseDate(`${from}T00:00:00`)
      : null;

    const endBase = to
      ? parseDate(`${to}T00:00:00`)
      : start;

    if (!start && !endBase) {
      return null;
    }

    const s = start || endBase;
    const e = endBase || start;

    // Đảm bảo ngày bắt đầu không lớn hơn ngày kết thúc.
    const [a, b] =
      s <= e ? [s, e] : [e, s];

    return {
      start: startOfDay(a),
      end: addDays(startOfDay(b), 1),
    };
  }

  return null;
};

// Kiểm tra ngày của dữ liệu có nằm trong khoảng lọc hay không.
export const inDateRange = (
  value,
  range
) => {
  if (!range) return true;

  const date = parseDate(value);

  // Không có ngày vẫn giữ món để tránh bỏ sót.
  if (!date) return true;

  return (
    date >= range.start &&
    date < range.end
  );
};

// ======================================================
// 5. ĐỊNH DẠNG NGÀY GIỜ HIỂN THỊ
// ======================================================

// Định dạng thời gian theo giờ và phút.
export const formatTime = (value) => {
  if (!value) return "--:--";

  const date = parseDate(value);

  if (!date) return String(value);

  return date.toLocaleTimeString(
    "vi-VN",
    {
      hour: "2-digit",
      minute: "2-digit",
    }
  );
};

// Lấy ngày hiện tại theo định dạng tiếng Việt.
export const formatDate = () =>
  new Date().toLocaleDateString(
    "vi-VN",
    {
      weekday: "long",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }
  );

// Định dạng ngày đặt bàn.
export const formatBookingDate = (
  value
) => {
  const date = parseDate(value);

  return date
    ? date.toLocaleDateString(
        "vi-VN",
        {
          weekday: "long",
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
        }
      )
    : "Chưa có ngày";
};

// Định dạng thời gian và ngày đặt bàn.
export const formatBookingDateTime = (
  value
) => {
  const date = parseDate(value);

  return date
    ? `${date.toLocaleTimeString(
        "vi-VN",
        {
          hour: "2-digit",
          minute: "2-digit",
        }
      )} · ${date.toLocaleDateString(
        "vi-VN"
      )}`
    : "Chưa có thời gian";
};

// Tính khoảng thời gian đã trôi qua kể từ lúc gọi món.
export const formatElapsed = (value) => {
  const date = parseDate(value);

  if (!date) return "";

  const minutes = Math.max(
    0,
    Math.floor(
      (Date.now() - date.getTime()) /
        60000
    )
  );

  if (minutes < 1) {
    return "Vừa gọi";
  }

  if (minutes < 60) {
    return `${minutes} phút`;
  }

  return `${Math.floor(minutes / 60)} giờ ${
    minutes % 60
  } phút`;
};

// ======================================================
// 6. CHUẨN HÓA TRẠNG THÁI MÓN ĂN
// ======================================================

// Chuyển các cách biểu diễn trạng thái khác nhau về trạng thái chuẩn.
export const normalizeStatus = (status) => {
  const value = String(status ?? "")
    .toLowerCase()
    .trim();

  // Các trạng thái tương ứng với đang chế biến.
  if (
    [
      "dang_che_bien",
      "dang_nau",
      "dang_lam",
      "processing",
      "in_progress",
      "preparing",
    ].includes(value)
  ) {
    return TRANG_THAI.DANG_LAM;
  }

  // Các trạng thái tương ứng với đã hoàn thành.
  if (
    [
      "hoan_thanh",
      "da_hoan_thanh",
      "da_phuc_vu",
      "completed",
      "done",
      "finished",
    ].includes(value)
  ) {
    return TRANG_THAI.HOAN_THANH;
  }

  // Các trạng thái tương ứng với chờ chế biến.
  if (
    [
      "cho_che_bien",
      "cho_nau",
      "cho",
      "pending",
      "waiting",
      "new",
    ].includes(value)
  ) {
    return TRANG_THAI.CHO;
  }

  return value;
};

// Các tên trường trạng thái có thể nhận được từ API.
const STATUS_KEYS = [
  "trang_thai",
  "trang_thai_mon",
  "trang_thai_che_bien",
  "trang_thai_bep",
  "trang_thai_mon_an",
  "trang_thai_thuc_hien",
  "status",
  "cooking_status",
];

// ======================================================
// 7. CHUẨN HÓA THÔNG TIN MỘT MÓN ĂN
// ======================================================

// Chuyển dữ liệu món ăn và đơn hàng về cấu trúc thống nhất.
const normalizeDish = (item, order = {}) => {

  // Lấy mã chi tiết món ăn.
  const id = getValue(item, [
    "chi_tiet_id",
    "id_chi_tiet",
    "chi_tiet_goi_mon_id",
    "chi_tiet_don_id",
    "chi_tiet_don_hang_id",
    "mon_goi_id",
    "ct_id",
    "id",
  ]);

  // Lấy trạng thái từ món ăn hoặc đơn hàng.
  const rawStatus = getValue(
    item,
    STATUS_KEYS,
    getValue(order, STATUS_KEYS, "")
  );

  const status = normalizeStatus(rawStatus);

  // Lấy mã định danh đơn gọi món.
  const orderId = getValue(
    item,
    [
      "don_id",
      "id_don",
      "don_goi_mon_id",
      "id_don_hang",
      "don_goi_mon_id_fk",
    ],
    getValue(
      order,
      [
        "don_id",
        "id_don",
        "don_goi_mon_id",
        "id_don_hang",
        "id",
      ]
    )
  );

  // Lấy mã đơn hàng.
  const orderCode = getValue(
    item,
    ["ma_don", "ma_don_hang", "ma_phieu"],
    getValue(order, ["ma_don", "ma_don_hang", "ma_phieu"])
  );

  // Lấy tên món ăn hoặc tên combo.
  const dishName = getValue(
    item,
    [
      "ten_mon",
      "ten_mon_an",
      "ten",
      "ten_san_pham",
      "ten_combo",
    ],
    "Món ăn"
  );

  // Lấy thời gian gọi món hoặc thời gian tạo đơn.
  const dishTime = getValue(
    item,
    [
      "gio_chuyen_bep",
      "ngay_tao",
      "thoi_gian_goi",
      "created_at",
      "ngay_dat",
      "gio_mo",
      "thoi_gian_tao",
    ],
    getValue(
      order,
      [
        "gio_chuyen_bep",
        "gio_mo",
        "ngay_tao",
        "created_at",
        "ngay_dat",
        "thoi_gian_tao",
      ]
    )
  );

  // Lấy thông tin đầu bếp phụ trách món.
  const dauBepId = getValue(
    item,
    ["dau_bep_id", "nhan_vien_bep_id"],
    getValue(order, ["dau_bep_id", "nhan_vien_bep_id"], null)
  );

  const tenDauBep = getValue(
    item,
    [
      "ten_dau_bep",
      "ho_ten_dau_bep",
      "ten_nhan_vien_bep",
      "ho_ten",
    ],
    getValue(
      order,
      [
        "ten_dau_bep",
        "ho_ten_dau_bep",
        "ten_nhan_vien_bep",
      ],
      ""
    )
  );

  // Trả về dữ liệu món ăn đã chuẩn hóa.
  return {
    ...item,

    _idMon: id,
    _idDon: orderId,
    _maDon: orderCode,
    _tenMon: dishName,

    _soLuong: Number(
      getValue(item, ["so_luong", "sl", "quantity"], 1)
    ),

    // Ghi chú chung của đơn hàng hoặc ghi chú món.
    _ghiChuDon: getValue(
      order,
      [
        "ghi_chu_don_hang",
        "ghi_chu_don",
        "ghi_chu_khach_hang",
        "ghi_chu_chung",
        "ghi_chu",
        "note",
      ],
      getValue(
        item,
        [
          "ghi_chu_don_hang",
          "ghi_chu_don",
          "ghi_chu_khach_hang",
          "ghi_chu_chung",
          "ghi_chu",
        ]
      )
    ),

    _trangThai: status,

    _dauBepId: dauBepId,
    _tenDauBep: tenDauBep,

    // Thông tin bàn phục vụ.
    _ban: getValue(
      item,
      ["ten_ban", "so_ban", "ma_ban", "ban"],
      getValue(
        order,
        ["ten_ban", "so_ban", "ma_ban"],
        "Chưa rõ bàn"
      )
    ),

    // Thông tin khu vực bàn.
    _khuVuc: getValue(
      item,
      ["ten_khu_vuc", "khu_vuc", "ten_khu"],
      getValue(order, ["ten_khu_vuc", "khu_vuc", "ten_khu"])
    ),

    // Số lượng khách trong đơn.
    _soKhach: getValue(
      item,
      ["so_khach", "so_nguoi"],
      getValue(order, ["so_khach", "so_nguoi"])
    ),

    _thoiGian: dishTime,
  };
};

// ======================================================
// 8. CHUẨN HÓA DANH SÁCH MÓN TỪ RESPONSE API
// ======================================================

// Xử lý danh sách đơn hàng có thể chứa nhiều món bên trong.
export const normalizeResponse = (
  response
) => {
  const raw = unwrapArray(response);

  const result = [];

  raw.forEach((item) => {

    // Tìm danh sách món ăn được lồng trong đơn hàng.
    const nested = getValue(
      item,
      [
        "chi_tiet",
        "chi_tiet_goi_mon",
        "chi_tiet_don",
        "chi_tiet_don_hang",
        "danh_sach_mon",
        "danh_sach_mon_an",
        "mon_an",
        "items",
      ],
      null
    );

    // Nếu có danh sách món, chuẩn hóa từng món riêng biệt.
    if (Array.isArray(nested)) {
      nested.forEach((dish) => {
        result.push(
          normalizeDish(dish, item)
        );
      });
    } else {
      // Nếu dữ liệu đã là một món, chuẩn hóa trực tiếp.
      result.push(
        normalizeDish(item, item)
      );
    }
  });

  return result;
};

// ======================================================
// 9. NHÓM CÁC MÓN THEO ĐƠN GỌI MÓN
// ======================================================

// Tạo khóa nhận diện đơn hàng.
export const getOrderKey = (dish) =>
  String(
    dish?._idDon ||
      dish?._maDon ||
      `${dish?._ban || "unknown"}-${
        dish?._thoiGian || "unknown"
      }`
  );

// Gom các món ăn có cùng đơn hàng thành một nhóm.
export const groupOrders = (
  dishes,
  direction = "asc"
) => {
  const groups = new Map();

  dishes.forEach((dish) => {
    const key = getOrderKey(dish);

    // Khởi tạo nhóm đơn hàng nếu chưa tồn tại.
    if (!groups.has(key)) {
      groups.set(key, {
        key,
        idDon: dish._idDon,
        maDon: dish._maDon,
        ban: dish._ban,
        khuVuc: dish._khuVuc,
        soKhach: dish._soKhach,
        thoiGian: dish._thoiGian,
        ghiChu: dish._ghiChuDon || "",
        items: [],
      });
    }

    // Thêm món ăn vào nhóm đơn tương ứng.
    groups.get(key).items.push(dish);
  });

  // Xác định chiều sắp xếp theo thời gian.
  const sign =
    direction === "desc" ? -1 : 1;

  // Chuyển Map thành mảng và sắp xếp các đơn hàng.
  return Array.from(
    groups.values()
  ).sort(
    (a, b) =>
      sign *
      (
        (parseDate(a.thoiGian)?.getTime() ||
          0) -
        (parseDate(b.thoiGian)?.getTime() ||
          0)
      )
  );
};

// ======================================================
// 10. LẤY THÔNG TIN MÓN ĐẶT TRƯỚC CỦA ĐƠN ĐẶT BÀN
// ======================================================

// Lấy danh sách món ăn được đặt trước trong đơn đặt bàn.
export const getBookingItems = (
  booking
) => {
  const items =
    booking?.chi_tiet ||
    booking?.chiTiet ||
    booking?.danh_sach_mon ||
    booking?.items ||
    [];

  return Array.isArray(items)
    ? items
    : [];
};

// Lấy tên món ăn hoặc combo trong đơn đặt bàn.
export const getBookingItemName = (
  item
) =>
  item?.ten_mon ||
  item?.ten_combo ||
  item?.ten ||
  "Món đặt trước";

// Lấy mã định danh chi tiết món đặt trước.
export const getBookingItemId = (
  item
) =>
  item?.id ??
  item?.chi_tiet_dat_ban_id ??
  item?.id_chi_tiet ??
  item?.chi_tiet_id;

// ======================================================
// 11. XÁC ĐỊNH TRẠNG THÁI BẾP CỦA ĐƠN ĐẶT BÀN
// ======================================================

// Tổng hợp trạng thái chế biến từ danh sách món đặt trước.
export const getBookingKitchenStatus = (
  booking
) => {
  const statuses = getBookingItems(
    booking
  )
    .map((item) =>
      normalizeStatus(
        getValue(
          item,
          STATUS_KEYS,
          TRANG_THAI.CHO
        )
      )
    )
    .filter((status) =>
      TRANG_THAI_HOP_LE.includes(status)
    );

  // Không có trạng thái hợp lệ thì mặc định chờ chế biến.
  if (statuses.length === 0) {
    return TRANG_THAI.CHO;
  }

  // Tất cả món đã hoàn thành.
  if (
    statuses.every(
      (status) =>
        status === TRANG_THAI.HOAN_THANH
    )
  ) {
    return TRANG_THAI.HOAN_THANH;
  }

  // Có ít nhất một món đang làm hoặc đã hoàn thành.
  if (
    statuses.some(
      (status) =>
        status === TRANG_THAI.DANG_LAM ||
        status === TRANG_THAI.HOAN_THANH
    )
  ) {
    return TRANG_THAI.DANG_LAM;
  }

  // Các món còn lại đều đang chờ chế biến.
  return TRANG_THAI.CHO;
};

// ======================================================
// 12. KIỂM TRA ĐIỀU KIỆN LỌC TRẠNG THÁI
// ======================================================

// Kiểm tra món ăn có khớp với trạng thái đang được lọc hay không.
export const matchesStatus = (
  dish,
  filter
) => {
  if (!filter || filter === "all") {
    return true;
  }

  return (
    normalizeStatus(
      dish?._trangThai ||
        getValue(
          dish,
          STATUS_KEYS,
          ""
        )
    ) === filter
  );
};