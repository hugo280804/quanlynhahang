import { useCallback, useEffect, useMemo, useState, useRef } from "react";
import {
  FiRefreshCw,
  FiSearch,
  FiFileText,
  FiClock,
  FiCheckCircle,
  FiCreditCard,
  FiDollarSign,
  FiAlertCircle,
  FiPlus,
  FiShoppingBag,
  FiTag,
  FiPrinter,
} from "react-icons/fi";
import staffApi from "../../services/staffApi";
import khuyenMaiApi from "../../services/khuyenMaiApi";
import {
  layDanhSachDatBan,
  capNhatTrangThaiDatBan,
} from "../../services/datBanService";

const formatMoney = (value) =>
  Number(value || 0).toLocaleString("vi-VN") + " ₫";

const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleString("vi-VN");
};

// ===== In hóa đơn (khổ giấy 80mm) =====
// Giá trị dự phòng khi chưa tải được Cài đặt
const DEFAULT_RESTAURANT_INFO = {
  name: "NHÀ HÀNG",
  address: "",
  phone: "",
  email: "",
};

const SERVER_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

const SETTINGS_URL = SERVER_URL.endsWith("/api")
  ? `${SERVER_URL}/cai-dat`
  : `${SERVER_URL}/api/cai-dat`;

// Lấy thông tin nhà hàng từ trang Cài đặt
const DEFAULT_BANK_INFO = {
  bankId: "",
  accountNo: "",
  accountName: "",
  template: "compact2", // compact, compact2, qr_only, print
};

// Thu ngân đăng nhập là gọi được (không cần quyền admin).
// Lấy thông tin nhà hàng (in hóa đơn) và tài khoản ngân hàng (tạo QR) từ Cài đặt.
const fetchStaffSettings = async () => {
  const token = sessionStorage.getItem("token");

  const response = await fetch(`${SETTINGS_URL}/thu-ngan`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  if (!response.ok) {
    throw new Error(`Không tải được cài đặt (${response.status})`);
  }

  const result = await response.json();
  const data = result?.data || result || {};
  const nh = data.nha_hang || {};
  const bank = data.ngan_hang || {};

  return {
    restaurant: {
      name: String(
        nh.ten_nha_hang || DEFAULT_RESTAURANT_INFO.name
      ).toUpperCase(),
      address: nh.dia_chi || "",
      phone: nh.so_dien_thoai || "",
      email: nh.email || "",
    },
    bank: {
      bankId: String(bank.ma_ngan_hang || "").trim().toUpperCase(),
      accountNo: String(bank.so_tai_khoan || "").replace(/\s/g, ""),
      accountName: String(bank.ten_tai_khoan || "").trim().toUpperCase(),
      template: "compact2",
    },
  };
};

const buildQrUrl = ({ amount, content, bank }) => {
  const params = new URLSearchParams({
    amount: String(Math.round(Number(amount) || 0)),
    addInfo: content,
    accountName: bank.accountName,
  });

  return `https://img.vietqr.io/image/${bank.bankId}-${bank.accountNo}-${bank.template}.png?${params.toString()}`;
};

const METHOD_LABELS = {
  tien_mat: "Tiền mặt",
  chuyen_khoan: "Chuyển khoản",
  the: "Thẻ",
  vi_dien_tu: "Ví điện tử",
};

const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

// Thông tin khuyến mãi trên hóa đơn.
const invoicePromoInfo = (invoice) => {
  if (!invoice || !invoice.ma_khuyen_mai) return null;

  const promo = {
    loai_giam: invoice.loai_giam_khuyen_mai,
    gia_tri_giam: invoice.gia_tri_khuyen_mai,
    giam_toi_da: invoice.giam_toi_da_khuyen_mai,
  };

  const min = Number(invoice.don_toi_thieu_khuyen_mai || 0);
  const cap = Number(invoice.giam_toi_da_khuyen_mai || 0);
  const saved = Number(invoice.tien_giam || 0);

  const rule = invoice.loai_giam_khuyen_mai
    ? `${promo.loai_giam === "phan_tram"
        ? `Giảm ${Number(promo.gia_tri_giam)}%${
            Number(promo.giam_toi_da) > 0
              ? ` (tối đa ${formatMoney(promo.giam_toi_da)})`
              : ""
          }`
        : `Giảm ${formatMoney(promo.gia_tri_giam)}`}${
        min > 0 ? ` · cho hóa đơn từ ${formatMoney(min)}` : ""
      }`
    : "";

  const capped =
    invoice.loai_giam_khuyen_mai === "phan_tram" &&
    cap > 0 &&
    saved >= cap;

  return {
    code: invoice.ma_khuyen_mai,
    name: invoice.ten_khuyen_mai || "",
    description: invoice.mo_ta_khuyen_mai || "",
    rule,
    note: capped ? "Đã đạt mức giảm tối đa của chương trình." : "",
    saved,
  };
};

// invoice: hóa đơn từ API
// payment: { method, received, change, paidAt, deposit } nếu đã thanh toán.
// deposit: { amount, code } tiền cọc đặt bàn đã trừ (dùng cho phiếu tạm tính).
const printInvoice = (
  invoice,
  payment = null,
  restaurant = DEFAULT_RESTAURANT_INFO,
  deposit = null
) => {
  if (!invoice) return;

  const dep = payment?.deposit || deposit;
  const depAmount = Number(dep?.amount || 0);

  const rows = (invoice.chi_tiet || [])
    .map(
      (item) => `
        <tr>
          <td colspan="3" class="name">${escapeHtml(item.ten_hien_thi)}</td>
        </tr>
        <tr>
          <td class="muted">${Number(item.so_luong)} x ${formatMoney(item.don_gia)}</td>
          <td></td>
          <td class="right">${formatMoney(
            item.thanh_tien ??
              Number(item.so_luong) * Number(item.don_gia)
          )}</td>
        </tr>`
    )
    .join("");

  const discount = Number(invoice.tien_giam || 0);
  const surcharge = Number(invoice.tien_phu_thu || 0);

  const html = `<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(invoice.ma_hoa_don || `HD${invoice.id}`)}</title>
<style>
  @page { size: 80mm auto; margin: 3mm; }
  * { box-sizing: border-box; }
  body { margin: 0; width: 74mm; font-family: "Courier New", monospace; font-size: 12px; color: #000; }
  h1 { font-size: 16px; text-align: center; margin: 0 0 2px; }
  h2 { font-size: 14px; text-align: center; margin: 8px 0 6px; }
  .center { text-align: center; }
  .right { text-align: right; white-space: nowrap; }
  .muted { color: #333; }
  .name { font-weight: bold; padding-top: 3px; }
  table { width: 100%; border-collapse: collapse; }
  td { vertical-align: top; padding: 1px 0; }
  hr { border: 0; border-top: 1px dashed #000; margin: 6px 0; }
  .total td { font-size: 14px; font-weight: bold; padding-top: 3px; }
  .info td:first-child { width: 28mm; }
</style>
</head>
<body>
  <h1>${escapeHtml(restaurant.name)}</h1>
  ${restaurant.address ? `<div class="center">${escapeHtml(restaurant.address)}</div>` : ""}
  ${restaurant.phone ? `<div class="center">ĐT: ${escapeHtml(restaurant.phone)}</div>` : ""}
  ${restaurant.email ? `<div class="center">${escapeHtml(restaurant.email)}</div>` : ""}
  <h2>${payment ? "HÓA ĐƠN THANH TOÁN" : "PHIẾU TẠM TÍNH"}</h2>
  <table class="info">
    <tr><td>Số HĐ:</td><td>${escapeHtml(invoice.ma_hoa_don || `HD${invoice.id}`)}</td></tr>
    <tr><td>Ngày lập:</td><td>${escapeHtml(formatDate(invoice.ngay_lap))}</td></tr>
    ${invoice.ma_ban ? `<tr><td>Bàn:</td><td>${escapeHtml(invoice.ma_ban)}${invoice.ten_khu_vuc ? ` - ${escapeHtml(invoice.ten_khu_vuc)}` : ""}</td></tr>` : ""}
    ${invoice.ma_don ? `<tr><td>Mã đơn:</td><td>${escapeHtml(invoice.ma_don)}</td></tr>` : ""}
    ${payment?.paidAt ? `<tr><td>Thanh toán:</td><td>${escapeHtml(formatDate(payment.paidAt))}</td></tr>` : ""}
  </table>
  <hr />
  <table>${rows}</table>
  <hr />
  <table>
    <tr>
      <td>Tạm tính</td>
      <td class="right">${formatMoney(invoice.tam_tinh)}</td>
    </tr>
    ${
      discount > 0
        ? `<tr>
            <td>Giảm giá${invoice.ma_khuyen_mai ? ` (${escapeHtml(invoice.ma_khuyen_mai)})` : ""}</td>
            <td class="right">-${formatMoney(discount)}</td>
          </tr>
          ${
            (() => {
              const info = invoicePromoInfo(invoice);
              const text = info
                ? [info.name, info.rule].filter(Boolean).join(" - ")
                : "";

              return text
                ? `<tr><td colspan="2" class="muted" style="font-size:11px">${escapeHtml(text)}</td></tr>`
                : "";
            })()
          }`
        : ""
    }
    <tr>
      <td>VAT (${Number(invoice.ty_le_thue || 0)}%)</td>
      <td class="right">${formatMoney(invoice.tien_thue)}</td>
    </tr>
    <tr>
      <td>Phụ thu (${Number(invoice.ty_le_phu_thu || 0)}%)</td>
      <td class="right">${formatMoney(surcharge)}</td>
    </tr>
    <tr class="total">
      <td>TỔNG CỘNG</td>
      <td class="right">${formatMoney(invoice.tong_tien)}</td>
    </tr>
    ${
      depAmount > 0
        ? `<tr>
            <td>Đã đặt cọc${dep.code ? ` (${escapeHtml(dep.code)})` : ""}</td>
            <td class="right">-${formatMoney(depAmount)}</td>
          </tr>
          <tr class="total">
            <td>CÒN PHẢI THU</td>
            <td class="right">${formatMoney(
              Math.max(0, Number(invoice.tong_tien || 0) - depAmount)
            )}</td>
          </tr>`
        : ""
    }
  </table>
  ${
    payment
      ? `<hr />
  <table>
    <tr><td>Hình thức</td><td class="right">${escapeHtml(METHOD_LABELS[payment.method] || payment.method)}</td></tr>
    <tr><td>Khách đưa</td><td class="right">${formatMoney(payment.received)}</td></tr>
    <tr><td>Tiền thừa</td><td class="right">${formatMoney(payment.change)}</td></tr>
  </table>`
      : `<hr /><div class="center">(Chưa thanh toán)</div>`
  }
  <hr />
  <div class="center">Cảm ơn quý khách!<br />Hẹn gặp lại</div>
</body>
</html>`;

  const iframe = document.createElement("iframe");

  iframe.style.cssText =
    "position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden;";

  document.body.appendChild(iframe);

  const cleanup = () => setTimeout(() => iframe.remove(), 1000);

  iframe.onload = () => {
    const win = iframe.contentWindow;

    win.onafterprint = cleanup;
    win.focus();
    win.print();

    setTimeout(cleanup, 60000);
  };

  iframe.srcdoc = html;
};

const getData = (response) => {
  const body = response?.data;

  if (Array.isArray(body)) return body;
  if (Array.isArray(body?.data)) return body.data;

  return [];
};

// Đơn đặt bàn gắn với đơn gọi món tại bàn.
const BOOKING_LINK_KEY = "dat_ban_theo_don";
const BOOKING_ACTIVE = ["cho_xac_nhan", "da_xac_nhan"];

// Tìm đơn đặt bàn tương ứng với đơn gọi món.
// Ưu tiên liên kết đã lưu; nếu không có thì lấy đơn đặt bàn còn hiệu lực
// của đúng bàn đó trong hôm nay. Trả về null nếu không có.
const findBookingOfTable = (list, maBan, donId) => {
  let linkedId = null;

  try {
    const links =
      JSON.parse(localStorage.getItem(BOOKING_LINK_KEY)) || {};

    if (Object.prototype.hasOwnProperty.call(links, donId)) {
      // null nghĩa là đơn này đã được chọn "không có đặt bàn".
      if (links[donId] === null) return null;

      linkedId = links[donId];
    }
  } catch {
    linkedId = null;
  }

  const now = Date.now();
  const today = new Date().toDateString();

  let target = linkedId
    ? list.find((b) => Number(b.id) === Number(linkedId))
    : null;

  if (!target && maBan) {
    target = list
      .filter((b) => String(b.ma_ban) === String(maBan))
      .filter((b) => BOOKING_ACTIVE.includes(b.trang_thai))
      .map((b) => ({
        b,
        t: new Date(String(b.thoi_gian_dat).replace(" ", "T")),
      }))
      .filter(
        ({ t }) =>
          !Number.isNaN(t.getTime()) &&
          t.toDateString() === today &&
          t.getTime() <= now + 3 * 60 * 60000
      )
      .sort((x, y) => y.t - x.t)[0]?.b;
  }

  if (!target || !BOOKING_ACTIVE.includes(target.trang_thai)) {
    return null;
  }

  return target;
};

// Đóng đơn đặt bàn sau khi thanh toán.
const closeBookingOfTable = async (maBan, donId) => {
  try {
    const result = await layDanhSachDatBan();
    const list = Array.isArray(result) ? result : result?.data || [];

    const target = findBookingOfTable(list, maBan, donId);

    if (!target) return "";

    await capNhatTrangThaiDatBan(target.id, "hoan_thanh");

    return "";
  } catch (err) {
    const reason =
      err?.response?.data?.message ||
      err?.message ||
      "lỗi không xác định";

    return ` Lưu ý: chưa đóng được đơn đặt bàn (${reason}).`;
  }
};

// Kiểm tra khuyến mãi.
const evaluatePromo = (promo, subtotal) => {
  const fail = (code, reason) => ({
    ok: false,
    code,
    reason,
    discount: 0,
  });

  if (!promo) return fail("none", "");

  if (promo.trang_thai === "tam_dung")
    return fail("status", "Chương trình đang tạm dừng.");

  if (promo.trang_thai === "nhap")
    return fail("status", "Chương trình chưa được kích hoạt.");

  if (promo.trang_thai === "da_huy")
    return fail("status", "Chương trình đã bị hủy.");

  if (promo.trang_thai === "het_han")
    return fail("time", "Chương trình đã kết thúc.");

  if (promo.trang_thai !== "dang_ap_dung")
    return fail("status", "Chương trình không ở trạng thái áp dụng.");

  const now = new Date();

  if (now < new Date(promo.bat_dau))
    return fail("time", "Chương trình chưa đến thời gian áp dụng.");

  if (now > new Date(promo.ket_thuc))
    return fail("time", "Chương trình đã kết thúc.");

  const limit = Number(promo.gioi_han_su_dung || 0);

  if (limit > 0 && Number(promo.da_su_dung || 0) >= limit)
    return fail("limit", "Chương trình đã hết lượt sử dụng.");

  const min = Number(promo.don_toi_thieu || 0);

  if (subtotal < min)
    return fail("min", `Cần đơn tối thiểu ${formatMoney(min)}.`);

  let discount =
    promo.loai_giam === "phan_tram"
      ? (subtotal * Number(promo.gia_tri_giam || 0)) / 100
      : Number(promo.gia_tri_giam || 0);

  const cap = Number(promo.giam_toi_da || 0);

  if (promo.loai_giam === "phan_tram" && cap > 0) {
    discount = Math.min(discount, cap);
  }

  discount = Math.min(Math.round(discount), subtotal);

  return {
    ok: true,
    code: "ok",
    reason: "",
    discount,
  };
};

const describePromo = (promo) =>
  promo.loai_giam === "phan_tram"
    ? `Giảm ${Number(promo.gia_tri_giam)}%${
        Number(promo.giam_toi_da) > 0
          ? ` (tối đa ${formatMoney(promo.giam_toi_da)})`
          : ""
      }`
    : `Giảm ${formatMoney(promo.gia_tri_giam)}`;

const PromoInfo = ({
  code,
  name,
  description,
  rule,
  note,
  saved,
}) => (
  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm">
    <div className="flex items-start gap-2">
      <FiTag className="mt-0.5 shrink-0 text-emerald-700" />

      <div className="min-w-0 flex-1">
        <p className="font-semibold text-emerald-900">
          {code}
          {name ? ` · ${name}` : ""}
        </p>

        {rule && (
          <p className="mt-0.5 text-emerald-800">{rule}</p>
        )}

        {description && (
          <p className="mt-0.5 text-xs text-emerald-700">
            {description}
          </p>
        )}

        {note && (
          <p className="mt-1 text-xs italic text-emerald-700">
            {note}
          </p>
        )}
      </div>

      <span className="shrink-0 font-bold text-emerald-800">
        -{formatMoney(saved)}
      </span>
    </div>
  </div>
);

export default function ThanhToan() {
  const [invoices, setInvoices] = useState([]);
  const [orders, setOrders] = useState([]);
  const [selectedKey, setSelectedKey] = useState(null);
  const [keyword, setKeyword] = useState("");
  const [loading, setLoading] = useState(true);
  const [creatingId, setCreatingId] = useState(null);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [lastReceipt, setLastReceipt] = useState(null);
  const [method, setMethod] = useState("tien_mat");
  const [customerMoney, setCustomerMoney] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [promos, setPromos] = useState([]);
  const [promoLoadError, setPromoLoadError] = useState("");
  const [selectedPromoId, setSelectedPromoId] = useState("");
  const [promoCode, setPromoCode] = useState("");
  const [promoMessage, setPromoMessage] = useState(null);
  const [qrError, setQrError] = useState(false);
  const [restaurantInfo, setRestaurantInfo] = useState(
    DEFAULT_RESTAURANT_INFO
  );
  const [bankInfo, setBankInfo] = useState(DEFAULT_BANK_INFO);

  // Đơn đặt bàn của hóa đơn đang chọn (để trừ tiền cọc).
  const [booking, setBooking] = useState(null);
  const [applyDeposit, setApplyDeposit] = useState(true);
  const [bookingLoading, setBookingLoading] = useState(false);

  const promoTouchedRef = useRef(false);

  const loadInvoices = useCallback(async () => {
    const response = await staffApi.getPendingInvoices();
    return getData(response);
  }, []);

  const loadOrders = useCallback(async () => {
    const response = await staffApi.getOrders();
    return getData(response);
  }, []);

  const loadPromos = useCallback(async () => {
    try {
      const response = await khuyenMaiApi.getAll();

      setPromos(response?.data?.data || []);
      setPromoLoadError("");
    } catch (err) {
      setPromos([]);

      setPromoLoadError(
        err.response?.data?.message ||
          "Không tải được danh sách khuyến mãi."
      );
    }
  }, []);

  const reloadAll = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [invoiceData, orderData] = await Promise.all([
        loadInvoices(),
        loadOrders(),
        loadPromos(),
      ]);

      const invoiceOrderIds = new Set(
        invoiceData.map((invoice) =>
          Number(invoice.don_goi_mon_id)
        )
      );

      const orderDataFiltered = orderData.filter(
        (order) =>
          order.trang_thai === "dang_mo" &&
          Number(order.so_loai_mon) > 0 &&
          !invoiceOrderIds.has(Number(order.id))
      );

      setInvoices(invoiceData);
      setOrders(orderData);

      setSelectedKey((current) => {
        if (
          current &&
          current.startsWith("invoice-") &&
          invoiceData.some(
            (invoice) => `invoice-${invoice.id}` === current
          )
        ) {
          return current;
        }

        if (
          current &&
          current.startsWith("order-") &&
          orderDataFiltered.some(
            (order) => `order-${order.id}` === current
          )
        ) {
          return current;
        }

        if (invoiceData.length > 0) {
          return `invoice-${invoiceData[0].id}`;
        }

        if (orderDataFiltered.length > 0) {
          return `order-${orderDataFiltered[0].id}`;
        }

        return null;
      });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Không tải được dữ liệu. Hãy kiểm tra backend và database."
      );
    } finally {
      setLoading(false);
    }
  }, [loadInvoices, loadOrders, loadPromos]);

  useEffect(() => {
    reloadAll();
  }, [reloadAll]);

  // Lấy thông tin nhà hàng (in hóa đơn) và tài khoản ngân hàng (QR) từ Cài đặt.
  useEffect(() => {
    fetchStaffSettings()
      .then(({ restaurant, bank }) => {
        setRestaurantInfo(restaurant);
        setBankInfo(bank);
      })
      .catch((err) => {
        console.warn("Không lấy được cài đặt nhà hàng:", err);
      });
  }, []);

  // Đơn đang mở nhưng chưa có hóa đơn chờ thanh toán.
  const ordersWithoutInvoice = useMemo(() => {
    const invoiceOrderIds = new Set(
      invoices.map((invoice) =>
        Number(invoice.don_goi_mon_id)
      )
    );

    return orders.filter(
      (order) =>
        order.trang_thai === "dang_mo" &&
        Number(order.so_loai_mon) > 0 &&
        !invoiceOrderIds.has(Number(order.id))
    );
  }, [orders, invoices]);

  // Gộp đơn chưa lập hóa đơn và hóa đơn chờ thanh toán.
  const combinedList = useMemo(() => {
    const invoiceRows = invoices.map((invoice) => ({
      type: "invoice",
      key: `invoice-${invoice.id}`,
      id: invoice.id,
      data: invoice,
      searchText: [
        invoice.ma_hoa_don,
        invoice.id,
        invoice.don_goi_mon_id,
        invoice.ma_ban,
        invoice.ten_khu_vuc,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase(),
      date: new Date(invoice.ngay_lap || 0).getTime(),
    }));

    const orderRows = ordersWithoutInvoice.map((order) => ({
      type: "order",
      key: `order-${order.id}`,
      id: order.id,
      data: order,
      searchText: [
        order.ma_don,
        order.id,
        order.ma_ban,
        order.ten_khu_vuc,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase(),
      date: new Date(order.gio_mo || 0).getTime(),
    }));

    const q = keyword.trim().toLowerCase();

    return [...invoiceRows, ...orderRows]
      .filter((item) => !q || item.searchText.includes(q))
      .sort((a, b) => b.date - a.date);
  }, [invoices, ordersWithoutInvoice, keyword]);

  const selectedRow = useMemo(
    () => combinedList.find((item) => item.key === selectedKey),
    [combinedList, selectedKey]
  );

  const selectedInvoice =
    selectedRow?.type === "invoice" ? selectedRow.data : null;

  const selectedOrder =
    selectedRow?.type === "order" ? selectedRow.data : null;

  // Khi chọn hóa đơn: xác định đơn đặt bàn để trừ tiền cọc.
  // Ưu tiên dat_ban_id lưu trên đơn gọi món (chính xác tuyệt đối).
  // Nếu đơn chưa gắn đặt bàn thì mới đoán theo bàn và thời gian.
  const invoiceIdForBooking = selectedInvoice?.id;
  const invoiceTableForBooking = selectedInvoice?.ma_ban;
  const invoiceOrderForBooking = selectedInvoice?.don_goi_mon_id;

  const invoiceBookingLink = selectedInvoice?.dat_ban_id
    ? Number(selectedInvoice.dat_ban_id)
    : null;

  const bookingLinked = invoiceBookingLink !== null;

  useEffect(() => {
    setBooking(null);
    setApplyDeposit(true);

    if (!invoiceIdForBooking) {
      setBookingLoading(false);
      return undefined;
    }

    let cancelled = false;

    setBookingLoading(true);

    (async () => {
      try {
        const result = await layDanhSachDatBan();
        const list = Array.isArray(result)
          ? result
          : result?.data || [];

        const found = invoiceBookingLink
          ? list.find(
              (b) =>
                Number(b.id) === invoiceBookingLink &&
                b.trang_thai !== "da_huy"
            ) || null
          : findBookingOfTable(
              list,
              invoiceTableForBooking,
              invoiceOrderForBooking
            );

        if (!cancelled) setBooking(found);
      } catch {
        if (!cancelled) setBooking(null);
      } finally {
        if (!cancelled) setBookingLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [
    invoiceIdForBooking,
    invoiceTableForBooking,
    invoiceOrderForBooking,
    invoiceBookingLink,
  ]);
useEffect(() => {
  setCustomerName(
    String(
      booking?.ten_khach ||
      selectedInvoice?.ten_khach ||
      selectedOrder?.ten_khach ||
      ""
    )
  );

  setCustomerPhone(
    String(
      booking?.so_dien_thoai ||
      selectedInvoice?.so_dien_thoai ||
      selectedOrder?.so_dien_thoai ||
      ""
    )
  );
}, [
  selectedKey,
  booking?.id,
  booking?.ten_khach,
  booking?.so_dien_thoai,
  selectedInvoice?.id,
  selectedInvoice?.ten_khach,
  selectedInvoice?.so_dien_thoai,
  selectedOrder?.id,
  selectedOrder?.ten_khach,
  selectedOrder?.so_dien_thoai,
]);
  // Khuyến mãi cho đơn đang chọn.
  const orderSubtotal = Number(selectedOrder?.tam_tinh || 0);

  const promoOptions = useMemo(
    () =>
      promos
        .map((promo) => ({
          promo,
          ev: evaluatePromo(promo, orderSubtotal),
        }))
        .filter(({ ev }) => ev.ok || ev.code === "min"),
    [promos, orderSubtotal]
  );

  const appliedPromo = useMemo(() => {
    const promo = promos.find(
      (p) => String(p.id) === selectedPromoId
    );

    if (!promo) return null;

    const ev = evaluatePromo(promo, orderSubtotal);

    return ev.ok ? { promo, discount: ev.discount } : null;
  }, [promos, selectedPromoId, orderSubtotal]);

  // Chỉ xem trước tiền sau giảm giá.
  // VAT và phụ thu được backend tính theo Cài đặt Admin.
  const previewDiscount = appliedPromo?.discount || 0;

  const previewAfterDiscount = Math.max(
    0,
    orderSubtotal - previewDiscount
  );

  useEffect(() => {
    promoTouchedRef.current = false;
    setSelectedPromoId("");
    setPromoCode("");
    setPromoMessage(null);
  }, [selectedKey]);

  // Tự chọn khuyến mãi có mức giảm cao nhất.
useEffect(() => {
  if (!selectedOrder || promoTouchedRef.current) return;

  // Tự động chọn khuyến mãi có mức giảm cao nhất
  const best = promoOptions
    .filter(({ ev }) => ev.ok)
    .sort((a, b) => b.ev.discount - a.ev.discount)[0];

  if (best) {
    setSelectedPromoId(String(best.promo.id));

    setPromoMessage({
      type: "success",
      text: `Tự động áp dụng ${best.promo.ma}: giảm ${formatMoney(
        best.ev.discount
      )}. Có thể đổi hoặc bỏ.`,
    });
  } else {
    setSelectedPromoId("");
    setPromoMessage({
      type: "info",
      text: "Đơn hàng hiện không có khuyến mãi phù hợp.",
    });
  }
}, [selectedKey, promoOptions, selectedOrder]);

  const handleApplyPromoCode = () => {
    promoTouchedRef.current = true;

    const code = promoCode.trim().toUpperCase();

    if (!code) {
      setPromoMessage({
        type: "error",
        text: "Vui lòng nhập mã khuyến mãi.",
      });

      return;
    }

    const promo = promos.find(
      (p) => String(p.ma || "").toUpperCase() === code
    );

    if (!promo) {
      setPromoMessage({
        type: "error",
        text: "Mã khuyến mãi không tồn tại.",
      });

      return;
    }

    const ev = evaluatePromo(promo, orderSubtotal);

    if (!ev.ok) {
      setPromoMessage({
        type: "error",
        text: ev.reason,
      });

      return;
    }

    setSelectedPromoId(String(promo.id));

    setPromoMessage({
      type: "success",
      text: `Đã áp dụng mã ${promo.ma}: giảm ${formatMoney(
        ev.discount
      )}.`,
    });
  };

  const items = selectedInvoice?.chi_tiet || [];

  // Tổng tiền chính thức lấy từ backend.
  // tong_tien đã bao gồm VAT và phụ thu.
  const total = Number(selectedInvoice?.tong_tien || 0);

  // Tiền cọc đặt bàn đã nhận (chỉ tính khi đã thanh toán cọc).
  const bookingDeposit =
    booking && booking.trang_thai_coc === "da_thanh_toan"
      ? Number(booking.tien_coc || 0)
      : 0;

  const bookingDepositPending =
    Boolean(booking) && booking.trang_thai_coc === "cho_thanh_toan";

  // Tiền cọc được trừ vào hóa đơn và số tiền còn phải thu tại quầy.
  // Đơn đã gắn với đơn đặt bàn thì luôn trừ cọc (không cho bỏ).
  const deductDeposit = applyDeposit || bookingLinked;

  const depositUsed =
    selectedInvoice && deductDeposit
      ? Math.min(bookingDeposit, total)
      : 0;

  const depositExcess = deductDeposit
    ? Math.max(0, bookingDeposit - total)
    : 0;

  const amountDue = Math.max(0, total - depositUsed);

  const moneyReceived = Number(customerMoney || 0);
  const change = Math.max(0, moneyReceived - amountDue);

  // Nội dung chuyển khoản: bỏ ký tự đặc biệt, tối đa 25 ký tự.
  const transferContent = (
    selectedInvoice?.ma_hoa_don || `HD${selectedInvoice?.id ?? ""}`
  )
    .replace(/[^a-zA-Z0-9 ]/g, "")
    .slice(0, 25);

  // QR VietQR đúng số tiền còn phải thu (chỉ có khi đã lập hóa đơn).
  const bankConfigured = Boolean(bankInfo.bankId && bankInfo.accountNo);

  const qrUrl =
    selectedInvoice && amountDue > 0 && bankConfigured
      ? buildQrUrl({
          amount: amountDue,
          content: transferContent,
          bank: bankInfo,
        })
      : "";

  // Reset lỗi tải QR khi đổi hóa đơn hoặc số tiền.
  useEffect(() => {
    setQrError(false);
  }, [qrUrl]);

  const handleCreateInvoice = async (order) => {
    setError("");
    setSuccess("");
    setLastReceipt(null);

    const isSelected =
      Number(selectedOrder?.id) === Number(order.id);

    let promoToApply =
      isSelected && appliedPromo ? appliedPromo.promo : null;

    let discountToApply = 0;

    const optedOut =
      isSelected &&
      promoTouchedRef.current &&
      !appliedPromo;

    if (promoToApply || !optedOut) {
      try {
        const response = await khuyenMaiApi.getAll();
        const freshList = response?.data?.data || [];

        setPromos(freshList);

        const subtotal = Number(order.tam_tinh || 0);

        if (promoToApply) {
          const fresh = freshList.find(
            (p) => Number(p.id) === Number(promoToApply.id)
          );

          const ev = evaluatePromo(fresh, subtotal);

          if (!ev.ok) {
            setSelectedPromoId("");

            setPromoMessage({
              type: "error",
              text: ev.reason || "Khuyến mãi không còn hiệu lực.",
            });

            setError(
              `Khuyến mãi ${promoToApply.ma} không còn áp dụng được: ${
                ev.reason || "không còn hiệu lực"
              } Vui lòng chọn lại.`
            );

            return;
          }

          promoToApply = fresh;
          discountToApply = ev.discount;
        } else {
          const best = freshList
            .map((promo) => ({
              promo,
              ev: evaluatePromo(promo, subtotal),
            }))
            .filter(({ ev }) => ev.ok)
            .sort((x, y) => y.ev.discount - x.ev.discount)[0];

          if (best) {
            promoToApply = best.promo;
            discountToApply = best.ev.discount;
          }
        }
      } catch {
        if (promoToApply) {
          setError(
            "Không kiểm tra lại được khuyến mãi. Vui lòng thử lại hoặc bỏ khuyến mãi."
          );

          return;
        }
      }
    }

    const confirmed = window.confirm(
      `Tạo hóa đơn cho đơn ${order.ma_don || `#${order.id}`} tại bàn ${
        order.ma_ban || "chưa xác định"
      }?\nTạm tính: ${formatMoney(order.tam_tinh)}${
        promoToApply
          ? `\nKhuyến mãi ${promoToApply.ma}: -${formatMoney(
              discountToApply
            )}`
          : ""
      }\nVAT và phụ thu sẽ được tính theo Cài đặt Admin.`
    );

    if (!confirmed) return;

    setCreatingId(order.id);

    try {
      const staffId =
        Number(sessionStorage.getItem("nhan_vien_id")) || null;

      // Không gửi VAT cố định từ frontend.
      // Backend tự lấy VAT và phụ thu trong Cài đặt Admin.
      const payload = {
        nguoi_lap_id: staffId,
        khuyen_mai_id: promoToApply ? promoToApply.id : null,
        ma_khuyen_mai: promoToApply ? promoToApply.ma : null,
      };

      console.debug("[Lập hóa đơn] gửi lên:", order.id, payload);

      const response = await staffApi.createInvoice(
        order.id,
        payload
      );

      const invoice = response?.data?.data;

      await reloadAll();

      if (invoice?.id) {
        setSelectedKey(`invoice-${invoice.id}`);
      } else {
        const refreshed = await loadInvoices();

        const created = refreshed.find(
          (item) =>
            Number(item.don_goi_mon_id) === Number(order.id)
        );

        if (created) {
          setSelectedKey(`invoice-${created.id}`);
        }
      }

      setCustomerMoney("");

      const realDiscount = Number(invoice?.tien_giam || 0);
      const realSurcharge = Number(invoice?.tien_phu_thu || 0);
      const realTax = Number(invoice?.tien_thue || 0);
      const realTaxRate = Number(invoice?.ty_le_thue || 0);

      const baseMsg = `Đã lập hóa đơn cho đơn ${
        order.ma_don || `#${order.id}`
      }. Hóa đơn đang chờ thanh toán.`;

      if (promoToApply && invoice && realDiscount <= 0) {
        setSuccess(
          `${baseMsg} Lưu ý: đã gửi mã ${promoToApply.ma} nhưng máy chủ chưa ghi nhận giảm giá. Kiểm tra lại backend và API lập hóa đơn.`
        );
      } else if (invoice) {
        setSuccess(
          `${baseMsg} VAT ${realTaxRate}%: ${formatMoney(
            realTax
          )}. Phụ thu: ${formatMoney(realSurcharge)}.`
        );
      } else {
        setSuccess(baseMsg);
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Lập hóa đơn thất bại. Vui lòng kiểm tra trạng thái đơn và thử lại."
      );

      loadPromos();
    } finally {
      setCreatingId(null);
    }
  };


const handlePay = async () => {
  if (!selectedInvoice) {
    setError("Vui lòng chọn hóa đơn cần thanh toán.");
    return;
  }

  if (items.length === 0) {
    setError("Hóa đơn chưa có chi tiết món, không thể thanh toán.");
    return;
  }

  if (method === "tien_mat" && moneyReceived < amountDue) {
    setError("Tiền khách đưa chưa đủ thanh toán.");
    return;
  }

  const invoiceToPay = selectedInvoice;
  const paymentMethod = method;
  const receivedAmount =
    method === "tien_mat" ? moneyReceived : amountDue;
  const changeAmount =
    method === "tien_mat" ? change : 0;
  const depositAmount = depositUsed;
  const excessAmount = depositExcess;
  const bookingToPay = booking;

  const confirmed = window.confirm(
    `Xác nhận thanh toán hóa đơn ${
      invoiceToPay.ma_hoa_don || invoiceToPay.id
    } với tổng tiền ${formatMoney(total)}?${
      depositAmount > 0
        ? `\nĐã trừ tiền cọc ${formatMoney(depositAmount)}.\nCòn phải thu: ${formatMoney(amountDue)}`
        : ""
    }`
  );

  if (!confirmed) return;

  setPaying(true);
  setError("");
  setSuccess("");
  setLastReceipt(null);

  try {
    const currentUser = JSON.parse(
      sessionStorage.getItem("user") || "null"
    );

    const nguoiThuId =
      Number(sessionStorage.getItem("nhan_vien_id")) ||
      currentUser?.nhan_vien_id ||
      currentUser?.id ||
      currentUser?.nguoi_dung_id;

    if (!nguoiThuId) {
      throw new Error(
        "Không xác định được tài khoản thu ngân. Vui lòng đăng nhập lại."
      );
    }

const paymentResponse = await staffApi.pay(invoiceToPay.id, {
  so_tien: receivedAmount,
  phuong_thuc: paymentMethod,
  nguoi_thu_id: nguoiThuId,
  dat_ban_id: bookingToPay?.id ?? invoiceToPay.dat_ban_id ?? null,
  ten_khach: customerName.trim(),
  so_dien_thoai: customerPhone.trim(),
});

    if (paymentResponse?.data?.success === false) {
      throw new Error(
        paymentResponse.data.message || "Thanh toán chưa thành công."
      );
    }

    const bookingWarning =
      invoiceToPay.dat_ban_id || depositAmount > 0
        ? ""
        : await closeBookingOfTable(
            invoiceToPay.ma_ban,
            invoiceToPay.don_goi_mon_id
          );

    const receipt = {
      invoice: invoiceToPay,
      payment: {
        method: paymentMethod,
        received: receivedAmount,
        change: changeAmount,
        paidAt: new Date(),
        deposit:
          depositAmount > 0
            ? {
                amount: depositAmount,
                code: bookingToPay?.ma_dat_ban,
              }
            : null,
      },
    };

    // Lưu hóa đơn đã thanh toán để hiển thị và in.
    setLastReceipt(receipt);

    // Hiển thị thông báo thành công độc lập với danh sách hóa đơn.
    setSuccess(
      `Đã thanh toán hóa đơn ${
        invoiceToPay.ma_hoa_don || invoiceToPay.id
      } thành công.${
        paymentMethod === "chuyen_khoan"
          ? " Giao dịch đã được ghi nhận."
          : ""
      }${
        depositAmount > 0
          ? ` Đã trừ tiền cọc ${formatMoney(depositAmount)}.`
          : ""
      }${
        excessAmount > 0
          ? ` Tiền cọc vượt hóa đơn ${formatMoney(excessAmount)}, cần hoàn lại cho khách.`
          : ""
      }${bookingWarning}`
    );

    // Ẩn QR và xóa dữ liệu thanh toán cũ.
    setSelectedKey(null);
    setCustomerMoney("");
    setMethod("tien_mat");
    setQrError(false);
    setBooking(null);
    setApplyDeposit(true);

    // Tải lại danh sách nhưng không thay đổi thông báo thành công.
    try {
      const [invoiceData, orderData] = await Promise.all([
        loadInvoices(),
        loadOrders(),
        loadPromos(),
      ]);

      setInvoices(invoiceData);
      setOrders(orderData);
    } catch (reloadError) {
      console.error(
        "Thanh toán thành công nhưng tải lại danh sách thất bại:",
        reloadError
      );
    }
  } catch (err) {
    setError(
      err.response?.data?.message ||
        err.message ||
        "Thanh toán thất bại. Vui lòng thử lại."
    );
  } finally {
    setPaying(false);
  }
};


  const pendingTotal = invoices.reduce(
    (sum, invoice) => sum + Number(invoice.tong_tien || 0),
    0
  );

  return (
    <div className="min-h-screen bg-[#f7f4ef] p-4 text-[#49382d] md:p-7">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium tracking-wider text-[#9b8069]">
              QUẢN LÝ NHÀ HÀNG
            </p>

            <h1 className="mt-1 text-2xl font-bold md:text-3xl">
              Thanh toán hóa đơn
            </h1>

            <p className="mt-2 text-sm text-[#8a7767]">
              Lập hóa đơn và thanh toán trên cùng một danh sách.
            </p>
          </div>

          <button
            type="button"
            onClick={reloadAll}
            disabled={loading}
            className="flex items-center gap-2 rounded-xl border border-[#e4d8ca] bg-white px-4 py-3 text-sm font-semibold transition hover:bg-[#fffaf3] disabled:opacity-60"
          >
            <FiRefreshCw className={loading ? "animate-spin" : ""} />
            Làm mới
          </button>
        </header>

        {error && (
          <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <FiAlertCircle className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="flex items-center gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800">
            <FiCheckCircle className="shrink-0" />
            <span className="flex-1">{success}</span>

            {lastReceipt && (
              <button
                type="button"
                onClick={() =>
                  printInvoice(
                    lastReceipt.invoice,
                    lastReceipt.payment,
                    restaurantInfo
                  )
                }
                className="flex shrink-0 items-center gap-2 rounded-lg bg-green-700 px-3 py-2 font-semibold text-white hover:bg-green-800"
              >
                <FiPrinter />
                In hóa đơn
              </button>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-[#e9dfd3] bg-white p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm text-[#8a7767]">
                Đơn chưa lập hóa đơn
              </span>
              <FiShoppingBag className="text-xl text-[#9b8069]" />
            </div>

            <p className="mt-3 text-3xl font-extrabold">
              {ordersWithoutInvoice.length}
            </p>

            <p className="mt-1 text-xs text-[#988675]">
              Đơn đang mở có món
            </p>
          </div>

          <div className="rounded-2xl border border-[#e9dfd3] bg-white p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm text-[#8a7767]">
                Hóa đơn chờ thanh toán
              </span>
              <FiClock className="text-xl text-[#b18a61]" />
            </div>

            <p className="mt-3 text-3xl font-extrabold">
              {invoices.length}
            </p>

            <p className="mt-1 text-xs text-[#988675]">
              Chưa hoàn tất thanh toán
            </p>
          </div>

          <div className="rounded-2xl border border-[#e9dfd3] bg-white p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm text-[#8a7767]">
                Tổng tiền chờ thu
              </span>
              <FiDollarSign className="text-xl text-[#805d3e]" />
            </div>

            <p className="mt-3 text-2xl font-extrabold text-[#805d3e]">
              {formatMoney(pendingTotal)}
            </p>

            <p className="mt-1 text-xs text-[#988675]">
              Theo các hóa đơn chưa thanh toán
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
          {/* DANH SÁCH */}
          <section className="overflow-hidden rounded-2xl border border-[#e9dfd3] bg-white shadow-sm">
            <div className="border-b border-[#eee5db] p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="font-bold">Danh sách thanh toán</h2>

                  <p className="mt-1 text-xs text-[#8a7767]">
                    Đơn chưa lập và hóa đơn chờ thu
                  </p>
                </div>

                <span className="rounded-full bg-[#f3e8da] px-3 py-1 text-sm font-bold text-[#805d3e]">
                  {combinedList.length}
                </span>
              </div>

              <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#e9dfd3] bg-[#fcfaf7] px-3">
                <FiSearch className="text-[#a18b77]" />

                <input
                  value={keyword}
                  onChange={(event) => setKeyword(event.target.value)}
                  placeholder="Tìm mã đơn, hóa đơn, bàn..."
                  className="w-full bg-transparent py-3 text-sm outline-none"
                />
              </div>

              <div className="mt-3 flex flex-wrap gap-2 text-xs">
                <span className="rounded-full bg-amber-50 px-2.5 py-1 font-semibold text-amber-800">
                  {ordersWithoutInvoice.length} chưa lập
                </span>

                <span className="rounded-full bg-blue-50 px-2.5 py-1 font-semibold text-blue-800">
                  {invoices.length} chờ thanh toán
                </span>
              </div>
            </div>

            <div className="max-h-[720px] space-y-2 overflow-y-auto p-3">
              {loading ? (
                <div className="p-8 text-center text-sm text-[#8a7767]">
                  Đang tải dữ liệu...
                </div>
              ) : combinedList.length === 0 ? (
                <div className="px-4 py-12 text-center">
                  <FiFileText className="mx-auto text-4xl text-[#c9b8a5]" />

                  <p className="mt-3 font-semibold">
                    {keyword
                      ? "Không tìm thấy kết quả"
                      : "Không có đơn cần thanh toán"}
                  </p>

                  <p className="mt-1 text-sm text-[#988675]">
                    {keyword
                      ? "Thử tìm bằng mã đơn, mã hóa đơn hoặc mã bàn khác."
                      : "Đơn có món đang mở sẽ xuất hiện tại đây."}
                  </p>
                </div>
              ) : (
                combinedList.map((row) => {
                  const item = row.data;
                  const isInvoice = row.type === "invoice";
                  const active = row.key === selectedKey;

                  return (
                    <div
                      key={row.key}
                      className={`w-full rounded-xl border p-4 transition ${
                        active
                          ? "border-[#b18a61] bg-[#fbf3e9]"
                          : "border-[#eee5db] bg-white hover:border-[#c8a97e] hover:bg-[#fcfaf7]"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedKey(row.key);
                          setCustomerMoney("");
                          setError("");
                          setSuccess("");
                          setLastReceipt(null);
                        }}
                        className="w-full text-left"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex min-w-0 items-start gap-3">
                            <div
                              className={`rounded-lg p-2 ${
                                isInvoice
                                  ? "bg-blue-50 text-blue-700"
                                  : "bg-[#eee1d1] text-[#805d3e]"
                              }`}
                            >
                              {isInvoice ? (
                                <FiFileText size={19} />
                              ) : (
                                <FiShoppingBag size={19} />
                              )}
                            </div>

                            <div className="min-w-0">
                              <p className="break-all font-bold">
                                {isInvoice
                                  ? item.ma_hoa_don || `HD${item.id}`
                                  : item.ma_don || `Đơn #${item.id}`}
                              </p>

                              <p className="mt-1 text-xs text-[#8a7767]">
                                Đơn gọi món #
                                {isInvoice
                                  ? item.don_goi_mon_id
                                  : item.id}
                              </p>

                              <p className="mt-1 text-xs text-[#8a7767]">
                                Bàn {item.ma_ban || "—"}
                                {item.ten_khu_vuc
                                  ? ` · ${item.ten_khu_vuc}`
                                  : ""}
                              </p>
                            </div>
                          </div>

                          <span
                            className={`shrink-0 rounded-full px-2 py-1 text-[11px] font-bold ${
                              isInvoice
                                ? "bg-blue-50 text-blue-800"
                                : "bg-amber-50 text-amber-800"
                            }`}
                          >
                            {isInvoice ? "Chờ thanh toán" : "Chưa lập"}
                          </span>
                        </div>

                        <div className="mt-4 flex items-center justify-between gap-2">
                          <span className="text-xs text-[#8a7767]">
                            {formatDate(
                              isInvoice ? item.ngay_lap : item.gio_mo
                            )}
                          </span>

                          <span className="font-bold text-[#805d3e]">
                            {formatMoney(
                              isInvoice ? item.tong_tien : item.tam_tinh
                            )}
                          </span>
                        </div>
                      </button>

                      {!isInvoice && (
                        <button
                          type="button"
                          onClick={() => handleCreateInvoice(item)}
                          disabled={creatingId !== null}
                          className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-[#805d3e] px-3 py-2.5 text-sm font-bold text-white hover:bg-[#69472e] disabled:opacity-50"
                        >
                          {creatingId === item.id ? (
                            <FiRefreshCw className="animate-spin" />
                          ) : (
                            <FiPlus />
                          )}

                          {creatingId === item.id
                            ? "Đang lập hóa đơn..."
                            : "Xác nhận lập hóa đơn"}
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </section>

          {/* CHI TIẾT */}
          <section className="min-w-0 space-y-5">
            {!selectedRow ? (
              <div className="flex min-h-80 flex-col items-center justify-center rounded-2xl border border-dashed border-[#d9c8b6] bg-white p-8 text-center">
                <FiFileText className="text-5xl text-[#c9b8a5]" />

                <h2 className="mt-4 text-lg font-bold">
                  Chọn đơn hoặc hóa đơn
                </h2>

                <p className="mt-2 text-sm text-[#8a7767]">
                  Chọn một dòng ở danh sách bên trái để xem thông tin và thao tác.
                </p>
              </div>
            ) : selectedOrder ? (
              <div className="rounded-2xl border border-[#e9dfd3] bg-white p-5 shadow-sm md:p-6">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#eee5db] pb-5">
                  <div>
                    <p className="text-sm text-[#8a7767]">
                      Đơn chưa lập hóa đơn
                    </p>

                    <h2 className="mt-1 text-xl font-bold">
                      {selectedOrder.ma_don ||
                        `Đơn #${selectedOrder.id}`}
                    </h2>

                    <p className="mt-2 text-sm text-[#8a7767]">
                      Bàn {selectedOrder.ma_ban || "—"}
                      {selectedOrder.ten_khu_vuc
                        ? ` · ${selectedOrder.ten_khu_vuc}`
                        : ""}
                    </p>

                    <p className="mt-1 text-sm text-[#8a7767]">
                      Mở lúc: {formatDate(selectedOrder.gio_mo)}
                    </p>
                  </div>

                  <span className="rounded-full bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800">
                    Chưa lập hóa đơn
                  </span>
                </div>

                <div className="mt-5 rounded-xl bg-[#fcfaf7] p-5">
                  <p className="text-sm text-[#8a7767]">
                    Tạm tính đơn gọi món
                  </p>

                  <p className="mt-2 text-3xl font-extrabold text-[#805d3e]">
                    {formatMoney(selectedOrder.tam_tinh)}
                  </p>

                  <p className="mt-2 text-sm text-[#8a7767]">
                    {Number(selectedOrder.so_loai_mon || 0)} dòng món trong đơn.
                  </p>
                </div>

                {/* KHUYẾN MÃI */}
                <div className="mt-5 rounded-xl border border-[#e9dfd3] p-4">
                  <div className="mb-3 flex items-center gap-2">
                    <FiTag className="text-[#9b8069]" />
                    <h3 className="font-bold">Khuyến mãi</h3>
                  </div>

                  {promoLoadError && (
                    <p className="mb-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
                      {promoLoadError} Bạn vẫn có thể lập hóa đơn không khuyến mãi.
                    </p>
                  )}

                  <label className="mb-2 block text-sm font-medium">
                    Chọn chương trình
                  </label>

                  <select
                    value={selectedPromoId}
                    onChange={(e) => {
                      promoTouchedRef.current = true;
                      setSelectedPromoId(e.target.value);
                      setPromoMessage(null);
                    }}
                    className="w-full rounded-xl border border-[#e4d8ca] bg-white px-3 py-3 text-sm outline-none focus:border-[#a67c52]"
                  >
                    <option value="">
                      Không áp dụng khuyến mãi
                    </option>

                    {promoOptions.map(({ promo, ev }) => (
                      <option
                        key={promo.id}
                        value={String(promo.id)}
                        disabled={!ev.ok}
                      >
                        {promo.ma} · {describePromo(promo)}
                        {ev.ok
                          ? ` → -${formatMoney(ev.discount)}`
                          : ` (cần đơn từ ${formatMoney(
                              promo.don_toi_thieu
                            )})`}
                      </option>
                    ))}
                  </select>

                  <div className="mt-3 flex gap-2">
                    <input
                      value={promoCode}
                      onChange={(e) => setPromoCode(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          handleApplyPromoCode();
                        }
                      }}
                      placeholder="Hoặc nhập mã khuyến mãi"
                      className="min-w-0 flex-1 rounded-xl border border-[#e4d8ca] bg-white px-3 py-3 text-sm uppercase outline-none placeholder:normal-case focus:border-[#a67c52]"
                    />

                    <button
                      type="button"
                      onClick={handleApplyPromoCode}
                      className="shrink-0 rounded-xl border border-[#dfd0bd] bg-white px-4 py-3 text-sm font-semibold text-[#5c4033] transition hover:bg-[#f8f1e7]"
                    >
                      Áp dụng
                    </button>
                  </div>

                  {promoMessage && (
                    <p
                      className={`mt-3 rounded-lg px-3 py-2 text-xs font-medium ${
                        promoMessage.type === "success"
                          ? "bg-emerald-50 text-emerald-800"
                          : "bg-red-50 text-red-700"
                      }`}
                    >
                      {promoMessage.text}
                    </p>
                  )}

                  {appliedPromo && previewDiscount > 0 && (
                    <div className="mt-3">
                      <PromoInfo
                        code={appliedPromo.promo.ma}
                        name={appliedPromo.promo.ten}
                        description={appliedPromo.promo.mo_ta}
                        rule={`${describePromo(appliedPromo.promo)}${
                          Number(appliedPromo.promo.don_toi_thieu) > 0
                            ? ` · cho hóa đơn từ ${formatMoney(
                                appliedPromo.promo.don_toi_thieu
                              )}`
                            : ""
                        }`}
                        note={
                          appliedPromo.promo.loai_giam === "phan_tram" &&
                          Number(appliedPromo.promo.giam_toi_da) > 0 &&
                          previewDiscount >=
                            Number(appliedPromo.promo.giam_toi_da)
                            ? "Đã đạt mức giảm tối đa của chương trình."
                            : ""
                        }
                        saved={previewDiscount}
                      />
                    </div>
                  )}

                  {/* XEM TRƯỚC TIỀN */}
                  <div className="mt-4 space-y-2 border-t border-dashed border-[#e2d5c7] pt-4 text-sm">
                    <div className="flex justify-between gap-4">
                      <span className="text-[#8a7767]">
                        Tạm tính
                      </span>

                      <span>{formatMoney(orderSubtotal)}</span>
                    </div>

                    {previewDiscount > 0 && (
                      <div className="flex justify-between gap-4">
                        <span className="text-[#8a7767]">
                          Giảm giá
                          {appliedPromo
                            ? ` (${appliedPromo.promo.ma})`
                            : ""}
                        </span>

                        <span className="font-semibold text-emerald-700">
                          -{formatMoney(previewDiscount)}
                        </span>
                      </div>
                    )}

                    <div className="flex justify-between gap-4">
                      <span className="text-[#8a7767]">
                        VAT
                      </span>

                      <span className="text-[#8a7767]">
                        Theo cài đặt Admin
                      </span>
                    </div>

                    <div className="flex justify-between gap-4">
                      <span className="text-[#8a7767]">
                        Phụ thu
                      </span>

                      <span className="text-[#8a7767]">
                        Theo cài đặt Admin
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-4 border-t border-dashed border-[#e2d5c7] pt-3">
                      <span className="font-bold">
                        Tiền sau giảm giá
                      </span>

                      <span className="text-xl font-extrabold text-[#8a603c]">
                        {formatMoney(previewAfterDiscount)}
                      </span>
                    </div>

                    <p className="text-[11px] leading-5 text-[#9b8a7b]">
                      Đây chưa phải tổng thanh toán cuối cùng. Backend sẽ
                      tự lấy tỷ lệ VAT và mức phụ thu hiện tại trong Cài đặt
                      Admin khi lập hóa đơn.
                    </p>
                  </div>
                </div>

                <div className="mt-5 rounded-xl border border-[#e9dfd3] p-4">
                  <div className="flex items-start gap-3">
                    <FiAlertCircle className="mt-0.5 shrink-0 text-[#9b8069]" />

                    <p className="text-sm leading-6 text-[#806b58]">
                      Khi lập hóa đơn, hệ thống sẽ lấy các món chưa bị hủy,
                      trừ khuyến mãi đã chọn, tính VAT theo Cài đặt Admin
                      và cộng phụ thu theo cấu hình trong Cài đặt Admin.
                      Hóa đơn sẽ được đưa vào trạng thái chờ thanh toán.
                      Nếu bàn có đặt cọc, tiền cọc sẽ được trừ ở bước thanh toán.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleCreateInvoice(selectedOrder)}
                  disabled={creatingId !== null}
                  className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#805d3e] px-4 py-3.5 font-bold text-white transition hover:bg-[#69472e] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {creatingId === selectedOrder.id ? (
                    <FiRefreshCw className="animate-spin" />
                  ) : (
                    <FiPlus />
                  )}

                  {creatingId === selectedOrder.id
                    ? "Đang lập hóa đơn..."
                    : "Xác nhận lập hóa đơn"}
                </button>
              </div>
            ) : selectedInvoice ? (
              <>
                <div className="rounded-2xl border border-[#e9dfd3] bg-white p-5 shadow-sm md:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#eee5db] pb-5">
                    <div>
                      <p className="text-sm text-[#8a7767]">
                        Mã hóa đơn
                      </p>

                      <h2 className="mt-1 break-all text-xl font-bold">
                        {selectedInvoice.ma_hoa_don ||
                          `HD${selectedInvoice.id}`}
                      </h2>

                      <p className="mt-2 text-sm text-[#8a7767]">
                        Lập lúc: {formatDate(selectedInvoice.ngay_lap)}
                      </p>

                      <p className="mt-1 text-sm text-[#8a7767]">
                        Đơn gọi món #{selectedInvoice.don_goi_mon_id}
                      </p>

                      {selectedInvoice.ma_ban && (
                        <p className="mt-1 text-sm text-[#8a7767]">
                          Bàn {selectedInvoice.ma_ban}
                          {selectedInvoice.ten_khu_vuc
                            ? ` · ${selectedInvoice.ten_khu_vuc}`
                            : ""}
                        </p>
                      )}
                    </div>

                    <span className="rounded-full bg-blue-50 px-3 py-2 text-xs font-bold text-blue-800">
                      Chờ thanh toán
                    </span>
                  </div>

                  <div className="mt-5">
                    <h3 className="mb-4 font-bold">
                      Chi tiết món ăn
                    </h3>

                    {items.length === 0 ? (
                      <div className="rounded-xl bg-amber-50 p-4 text-sm text-amber-800">
                        Hóa đơn chưa có chi tiết món trong hoa_don_chi_tiet.
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[520px] text-left text-sm">
                          <thead>
                            <tr className="border-b border-[#eee5db] text-xs text-[#8a7767]">
                              <th className="py-3 pr-3 font-semibold">
                                Tên món
                              </th>

                              <th className="px-3 py-3 text-center font-semibold">
                                SL
                              </th>

                              <th className="px-3 py-3 text-right font-semibold">
                                Đơn giá
                              </th>

                              <th className="py-3 pl-3 text-right font-semibold">
                                Thành tiền
                              </th>
                            </tr>
                          </thead>

                          <tbody>
                            {items.map((item) => (
                              <tr
                                key={item.id}
                                className="border-b border-[#f2ece5] last:border-0"
                              >
                                <td className="py-4 pr-3 font-medium">
                                  {item.ten_hien_thi ||
                                    item.ten_mon ||
                                    item.ten_combo ||
                                    `Chi tiết #${item.chi_tiet_goi_mon_id}`}
                                </td>

                                <td className="px-3 py-4 text-center">
                                  {item.so_luong}
                                </td>

                                <td className="px-3 py-4 text-right">
                                  {formatMoney(item.don_gia)}
                                </td>

                                <td className="py-4 pl-3 text-right font-semibold">
                                  {formatMoney(
                                    item.thanh_tien ??
                                      Number(item.so_luong || 0) *
                                        Number(item.don_gia || 0)
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                  {/* THÔNG TIN THANH TOÁN */}
                  <div className="rounded-2xl border border-[#e9dfd3] bg-white p-5 shadow-sm">
                    <h3 className="mb-4 font-bold">
                      Thông tin thanh toán
                    </h3>

                    <div className="space-y-3 text-sm">
                      {invoicePromoInfo(selectedInvoice) &&
                        Number(selectedInvoice.tien_giam || 0) > 0 && (
                          <PromoInfo
                            {...invoicePromoInfo(selectedInvoice)}
                          />
                        )}

                      {/* ĐƠN ĐẶT BÀN VÀ TIỀN CỌC */}
                      {booking && (
                        <div className="rounded-xl border border-[#e9dfd3] bg-[#fcfaf7] p-3">
                          <p className="font-semibold">
                            Đơn đặt bàn {booking.ma_dat_ban}
                            {booking.ma_ban
                              ? ` · Bàn ${booking.ma_ban}`
                              : ""}
                          </p>

                          <p className="mt-0.5 text-xs text-[#8a7767]">
                            {booking.ten_khach}
                            {booking.so_dien_thoai
                              ? ` · ${booking.so_dien_thoai}`
                              : ""}
                          </p>

                          {bookingDeposit > 0 ? (
                            <>
                              {bookingLinked ? (
                                <p className="mt-2">
                                  Đơn gọi món này đã gắn với đơn đặt bàn.
                                  Trừ tiền cọc đã nhận{" "}
                                  <b className="text-emerald-700">
                                    {formatMoney(bookingDeposit)}
                                  </b>
                                  .
                                </p>
                              ) : (
                                <>
                                  <label className="mt-2 flex cursor-pointer items-center gap-2">
                                    <input
                                      type="checkbox"
                                      checked={applyDeposit}
                                      onChange={(e) =>
                                        setApplyDeposit(e.target.checked)
                                      }
                                      className="h-4 w-4 accent-[#805d3e]"
                                    />

                                    <span>
                                      Trừ tiền cọc đã nhận{" "}
                                      <b className="text-emerald-700">
                                        {formatMoney(bookingDeposit)}
                                      </b>
                                    </span>
                                  </label>

                                  <p className="mt-1 text-xs text-[#988675]">
                                    Hệ thống đoán đơn đặt bàn theo bàn và
                                    giờ. Bỏ chọn nếu không phải của khách
                                    đang thanh toán.
                                  </p>
                                </>
                              )}

                              {depositExcess > 0 && (
                                <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
                                  Tiền cọc lớn hơn hóa đơn{" "}
                                  {formatMoney(depositExcess)}. Cần hoàn lại
                                  phần dư cho khách.
                                </p>
                              )}
                            </>
                          ) : bookingDepositPending ? (
                            <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
                              Đơn đặt bàn này yêu cầu cọc{" "}
                              {formatMoney(booking.tien_coc)} nhưng chưa nhận
                              được tiền cọc, nên không trừ vào hóa đơn.
                            </p>
                          ) : (
                            <p className="mt-2 text-xs text-[#988675]">
                              Đơn đặt bàn này không có tiền cọc.
                            </p>
                          )}
                        </div>
                      )}

                      <div className="flex justify-between gap-4">
                        <span className="text-[#8a7767]">
                          Tạm tính
                        </span>

                        <span>
                          {formatMoney(selectedInvoice.tam_tinh)}
                        </span>
                      </div>

                      {Number(selectedInvoice.tien_giam || 0) > 0 && (
                        <div className="flex justify-between gap-4">
                          <span className="text-[#8a7767]">
                            Giảm giá
                            {selectedInvoice.ma_khuyen_mai
                              ? ` (${selectedInvoice.ma_khuyen_mai})`
                              : ""}
                          </span>

                          <span className="font-semibold text-emerald-700">
                            -{formatMoney(selectedInvoice.tien_giam)}
                          </span>
                        </div>
                      )}

                      <div className="flex justify-between gap-4">
                        <span className="text-[#8a7767]">
                          VAT ({Number(selectedInvoice.ty_le_thue || 0)}%)
                        </span>

                        <span>
                          {formatMoney(selectedInvoice.tien_thue)}
                        </span>
                      </div>

                      {/* Luôn hiển thị phụ thu, kể cả khi bằng 0 */}
                      <div className="flex justify-between gap-4">
                        <span className="text-[#8a7767]">
                          Phụ thu ({Number(selectedInvoice.ty_le_phu_thu || 0)}%)
                        </span>

                        <span className="font-semibold">
                          {formatMoney(selectedInvoice.tien_phu_thu)}
                        </span>
                      </div>

                      <div className="border-t border-dashed border-[#e2d5c7] pt-4">
                        <div className="flex items-center justify-between gap-3">
                          <span className="font-bold">
                            Tổng thanh toán
                          </span>

                          <span
                            className={`font-extrabold text-[#8a603c] ${
                              depositUsed > 0
                                ? "text-lg"
                                : "text-2xl"
                            }`}
                          >
                            {formatMoney(total)}
                          </span>
                        </div>
                      </div>

                      {depositUsed > 0 && (
                        <>
                          <div className="flex justify-between gap-4">
                            <span className="text-[#8a7767]">
                              Đã đặt cọc ({booking?.ma_dat_ban})
                            </span>

                            <span className="font-semibold text-emerald-700">
                              -{formatMoney(depositUsed)}
                            </span>
                          </div>

                          <div className="border-t border-dashed border-[#e2d5c7] pt-4">
                            <div className="flex items-center justify-between gap-3">
                              <span className="font-bold">
                                Còn phải thu
                              </span>

                              <span className="text-2xl font-extrabold text-[#8a603c]">
                                {formatMoney(amountDue)}
                              </span>
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  </div>

                  {/* XÁC NHẬN THANH TOÁN */}
                      <div className="rounded-2xl border border-[#e9dfd3] bg-white p-5 shadow-sm">
  <h3 className="mb-4 font-bold">
    Xác nhận thanh toán
  </h3>

  {/* THÔNG TIN KHÁCH HÀNG */}
  <div className="mb-5 space-y-3 rounded-xl border border-[#e9dfd3] bg-[#fcfaf7] p-4">
    <h4 className="text-sm font-bold text-[#805d3e]">
      Thông tin khách hàng
    </h4>

    {/* TÊN KHÁCH HÀNG */}
    <div>
      <label className="mb-1.5 block text-sm font-medium">
        Tên khách hàng
      </label>

      <input
        type="text"
        value={customerName}
        onChange={(e) => setCustomerName(e.target.value)}
        placeholder="Nhập tên khách hàng"
        className="w-full rounded-xl border border-[#e2d5c7] bg-white px-4 py-3 text-sm outline-none focus:border-[#b18a61] focus:ring-2 focus:ring-[#b18a61]/15"
      />
    </div>

    {/* SỐ ĐIỆN THOẠI */}
    <div>
      <label className="mb-1.5 block text-sm font-medium">
        Số điện thoại
      </label>

      <input
        type="tel"
        value={customerPhone}
        onChange={(e) => setCustomerPhone(e.target.value)}
        placeholder="Nhập số điện thoại"
        className="w-full rounded-xl border border-[#e2d5c7] bg-white px-4 py-3 text-sm outline-none focus:border-[#b18a61] focus:ring-2 focus:ring-[#b18a61]/15"
      />
    </div>
  </div>

  {/* PHƯƠNG THỨC THANH TOÁN */}
  <label className="mb-2 block text-sm font-medium">
    Phương thức thanh toán
  </label>

  {/* Giữ nguyên phần chọn phương thức thanh toán hiện tại ở bên dưới */}
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setMethod("tien_mat")}
                        className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-sm font-semibold ${
                          method === "tien_mat"
                            ? "border-[#b18a61] bg-[#fbf3e9] text-[#805d3e]"
                            : "border-[#e9dfd3]"
                        }`}
                      >
                        <FiDollarSign />
                        Tiền mặt
                      </button>

                      <button
                        type="button"
                        onClick={() => setMethod("chuyen_khoan")}
                        className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-sm font-semibold ${
                          method === "chuyen_khoan"
                            ? "border-[#b18a61] bg-[#fbf3e9] text-[#805d3e]"
                            : "border-[#e9dfd3]"
                        }`}
                      >
                        <FiCreditCard />
                        Chuyển khoản
                      </button>
                    </div>

                    {depositUsed > 0 && (
                      <p className="mt-4 rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
                        Đã trừ tiền cọc {formatMoney(depositUsed)}. Cần thu
                        thêm:{" "}
                        <b>{formatMoney(amountDue)}</b>
                      </p>
                    )}

                    {method === "tien_mat" ? (
                      <div className="mt-4">
                        <label className="mb-2 block text-sm font-medium">
                          Tiền khách đưa (₫)
                        </label>

                        <input
                          type="number"
                          min="0"
                          value={customerMoney}
                          onChange={(event) =>
                            setCustomerMoney(event.target.value)
                          }
                          placeholder={
                            amountDue > 0
                              ? "Nhập số tiền khách đưa"
                              : "Không cần thu thêm"
                          }
                          className="w-full rounded-xl border border-[#e2d5c7] px-4 py-3 outline-none focus:border-[#b18a61] focus:ring-2 focus:ring-[#b18a61]/15"
                        />

                        <div className="mt-3 flex items-center justify-between rounded-xl bg-[#fcfaf7] p-3 text-sm">
                          <span className="text-[#8a7767]">
                            Tiền thừa
                          </span>

                          <span className="font-bold text-[#805d3e]">
                            {formatMoney(change)}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-4 rounded-xl bg-[#fcfaf7] p-4 text-center">
                        {qrUrl && !qrError ? (
                          <img
                            src={qrUrl}
                            alt={`QR chuyển khoản ${formatMoney(amountDue)}`}
                            onError={() => setQrError(true)}
                            className="mx-auto w-full max-w-[280px] rounded-lg border border-[#e9dfd3] bg-white"
                          />
                        ) : (
                          <p
                            className={`text-sm ${
                              amountDue === 0 && bankConfigured
                                ? "text-emerald-700"
                                : "text-red-600"
                            }`}
                          >
                            {qrUrl
                              ? "Không tải được mã QR. Hãy cho khách chuyển khoản theo thông tin bên dưới."
                              : !bankConfigured
                                ? "Chưa cấu hình tài khoản ngân hàng. Vào Cài đặt, mục Thuế và thanh toán để nhập."
                                : amountDue === 0
                                  ? "Tiền cọc đã đủ thanh toán hóa đơn, không cần chuyển khoản thêm."
                                  : "Chưa có số tiền để tạo mã QR."}
                          </p>
                        )}

                        <div className="mt-3 space-y-1 text-sm text-[#806b58]">
                          <p>
                            Ngân hàng: <b>{bankInfo.bankId || "—"}</b> · STK:{" "}
                            <b>{bankInfo.accountNo || "—"}</b>
                          </p>
                          <p>
                            Số tiền:{" "}
                            <b className="text-[#805d3e]">
                              {formatMoney(amountDue)}
                            </b>
                          </p>
                          <p>
                            Nội dung: <b>{transferContent}</b>
                          </p>
                        </div>

                        <p className="mt-3 text-xs text-[#988675]">
                          Chỉ bấm "Xác nhận thanh toán" sau khi đã nhận được
                          tiền chuyển khoản.
                        </p>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={handlePay}
                      disabled={
                        paying ||
                        bookingLoading ||
                        items.length === 0 ||
                        (method === "tien_mat" &&
                          moneyReceived < amountDue)
                      }
                      className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#805d3e] px-4 py-3.5 font-bold text-white transition hover:bg-[#69472e] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <FiCheckCircle />

                      {paying
                        ? "Đang xử lý..."
                        : "Xác nhận thanh toán"}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        printInvoice(
                          selectedInvoice,
                          null,
                          restaurantInfo,
                          depositUsed > 0
                            ? {
                                amount: depositUsed,
                                code: booking?.ma_dat_ban,
                              }
                            : null
                        )
                      }
                      disabled={items.length === 0}
                      className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-[#d8c7b4] bg-white px-4 py-3 text-sm font-semibold text-[#805d3e] transition hover:bg-[#fcfaf7] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <FiPrinter />
                      In phiếu tạm tính
                    </button>

                    <p className="mt-3 text-xs leading-5 text-[#988675]">
                      Hóa đơn chỉ được chuyển sang đã thanh toán sau khi
                      giao dịch được xác nhận thành công.
                    </p>
                  </div>
                </div>
              </>
            ) : null}
          </section>
        </div>
      </div>
    </div>
  );
}