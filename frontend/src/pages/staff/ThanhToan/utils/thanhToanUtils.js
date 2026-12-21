
export const formatMoney = (value) =>
  Number(value || 0).toLocaleString("vi-VN") + " ₫";

export const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleString("vi-VN");
};

export const DEFAULT_RESTAURANT_INFO = {
  name: "NHÀ HÀNG",
  address: "",
  phone: "",
  email: "",
};

export const DEFAULT_BANK_INFO = {
  bankId: "",
  accountNo: "",
  accountName: "",
  template: "compact2",
};

export const METHOD_LABELS = {
  tien_mat: "Tiền mặt",
  chuyen_khoan: "Chuyển khoản",
  the: "Thẻ",
  vi_dien_tu: "Ví điện tử",
};

export const getData = (response) => {
  const body = response?.data;

  if (Array.isArray(body)) return body;
  if (Array.isArray(body?.data)) return body.data;

  return [];
};

export const buildQrUrl = ({ amount, content, bank }) => {
  const params = new URLSearchParams({
    amount: String(Math.round(Number(amount) || 0)),
    addInfo: content,
    accountName: bank.accountName,
  });

  return `https://img.vietqr.io/image/${bank.bankId}-${bank.accountNo}-${bank.template}.png?${params.toString()}`;
};

export const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

export const invoicePromoInfo = (invoice) => {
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
    ? `${
        promo.loai_giam === "phan_tram"
          ? `Giảm ${Number(promo.gia_tri_giam)}%${
              Number(promo.giam_toi_da) > 0
                ? ` (tối đa ${formatMoney(promo.giam_toi_da)})`
                : ""
            }`
          : `Giảm ${formatMoney(promo.gia_tri_giam)}`
      }${min > 0 ? ` · cho hóa đơn từ ${formatMoney(min)}` : ""}`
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

export const evaluatePromo = (promo, subtotal) => {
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

export const describePromo = (promo) =>
  promo.loai_giam === "phan_tram"
    ? `Giảm ${Number(promo.gia_tri_giam)}%${
        Number(promo.giam_toi_da) > 0
          ? ` (tối đa ${formatMoney(promo.giam_toi_da)})`
          : ""
      }`
    : `Giảm ${formatMoney(promo.gia_tri_giam)}`;

export const BOOKING_LINK_KEY = "dat_ban_theo_don";
export const BOOKING_ACTIVE = ["cho_xac_nhan", "da_xac_nhan"];

export const findBookingOfTable = (list, maBan, donId) => {
  let linkedId = null;

  try {
    const links =
      JSON.parse(localStorage.getItem(BOOKING_LINK_KEY)) || {};

    if (Object.prototype.hasOwnProperty.call(links, donId)) {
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

export const printInvoice = (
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
