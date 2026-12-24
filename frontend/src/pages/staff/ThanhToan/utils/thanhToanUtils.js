// ======================================================
// ĐỊNH DẠNG TIỀN TỆ VÀ NGÀY GIỜ
// ======================================================

// Chuyển giá trị thành tiền Việt Nam (VND)
export const formatMoney = (value) =>
  Number(value || 0).toLocaleString("vi-VN") + " ₫";

// Chuyển giá trị ngày giờ sang định dạng Việt Nam
// Trả về dấu — nếu dữ liệu trống hoặc ngày không hợp lệ
export const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleString("vi-VN");
};

// ======================================================
// THÔNG TIN MẶC ĐỊNH CỦA NHÀ HÀNG VÀ NGÂN HÀNG
// ======================================================

// Thông tin nhà hàng mặc định khi chưa có cấu hình
export const DEFAULT_RESTAURANT_INFO = {
  name: "NHÀ HÀNG",
  address: "",
  phone: "",
  email: "",
};

// Thông tin tài khoản ngân hàng mặc định
export const DEFAULT_BANK_INFO = {
  bankId: "",
  accountNo: "",
  accountName: "",
  template: "compact2",
};

// ======================================================
// ÁNH XẠ TÊN PHƯƠNG THỨC THANH TOÁN
// ======================================================

// Chuyển mã phương thức thanh toán thành tên hiển thị
export const METHOD_LABELS = {
  tien_mat: "Tiền mặt",
  chuyen_khoan: "Chuyển khoản",
  the: "Thẻ",
  vi_dien_tu: "Ví điện tử",
};

// ======================================================
// XỬ LÝ DỮ LIỆU TRẢ VỀ TỪ API
// ======================================================

// Lấy danh sách dữ liệu từ response API
// Hỗ trợ hai cấu trúc:
// - response.data là một mảng
// - response.data.data là một mảng
export const getData = (response) => {
  const body = response?.data;

  if (Array.isArray(body)) return body;
  if (Array.isArray(body?.data)) return body.data;

  return [];
};

// ======================================================
// TẠO ĐƯỜNG DẪN MÃ QR THANH TOÁN VIETQR
// ======================================================

// Tạo URL hình ảnh QR dựa trên số tiền, nội dung chuyển khoản
// và thông tin tài khoản ngân hàng
export const buildQrUrl = ({ amount, content, bank }) => {
  const params = new URLSearchParams({
    // Làm tròn số tiền trước khi đưa vào mã QR
    amount: String(Math.round(Number(amount) || 0)),
    addInfo: content,
    accountName: bank.accountName,
  });

  // Tạo đường dẫn ảnh QR từ dịch vụ VietQR
  return `https://img.vietqr.io/image/${bank.bankId}-${bank.accountNo}-${bank.template}.png?${params.toString()}`;
};

// ======================================================
// XỬ LÝ NỘI DUNG HTML AN TOÀN
// ======================================================

// Chuyển các ký tự đặc biệt HTML thành dạng entity
// Hạn chế việc nội dung dữ liệu được chèn vào HTML bị hiểu thành thẻ HTML
export const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

// ======================================================
// LẤY THÔNG TIN KHUYẾN MÃI ĐÃ ÁP DỤNG TRÊN HÓA ĐƠN
// ======================================================

export const invoicePromoInfo = (invoice) => {
  // Không có hóa đơn hoặc hóa đơn không sử dụng mã khuyến mãi
  // thì không cần hiển thị thông tin khuyến mãi
  if (!invoice || !invoice.ma_khuyen_mai) return null;

  // Gom các thông tin cấu hình giảm giá của hóa đơn
  const promo = {
    loai_giam: invoice.loai_giam_khuyen_mai,
    gia_tri_giam: invoice.gia_tri_khuyen_mai,
    giam_toi_da: invoice.giam_toi_da_khuyen_mai,
  };

  // Lấy các giá trị liên quan đến điều kiện và số tiền giảm
  const min = Number(invoice.don_toi_thieu_khuyen_mai || 0);
  const cap = Number(invoice.giam_toi_da_khuyen_mai || 0);
  const saved = Number(invoice.tien_giam || 0);

  // Tạo nội dung mô tả quy tắc giảm giá
  // Hỗ trợ giảm theo phần trăm hoặc giảm số tiền cố định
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

  // Kiểm tra chương trình giảm theo phần trăm
  // đã đạt mức giảm tối đa được cấu hình hay chưa
  const capped =
    invoice.loai_giam_khuyen_mai === "phan_tram" &&
    cap > 0 &&
    saved >= cap;

  // Trả về thông tin khuyến mãi phục vụ hiển thị
  return {
    code: invoice.ma_khuyen_mai,
    name: invoice.ten_khuyen_mai || "",
    description: invoice.mo_ta_khuyen_mai || "",
    rule,
    note: capped ? "Đã đạt mức giảm tối đa của chương trình." : "",
    saved,
  };
};

// ======================================================
// KIỂM TRA ĐIỀU KIỆN VÀ TÍNH TIỀN KHUYẾN MÃI
// ======================================================

export const evaluatePromo = (promo, subtotal) => {
  // Hàm hỗ trợ trả về kết quả không hợp lệ
  // kèm mã lỗi, lý do và số tiền giảm bằng 0
  const fail = (code, reason) => ({
    ok: false,
    code,
    reason,
    discount: 0,
  });

  // Không có chương trình khuyến mãi
  if (!promo) return fail("none", "");

  // Kiểm tra trạng thái chương trình khuyến mãi
  if (promo.trang_thai === "tam_dung")
    return fail("status", "Chương trình đang tạm dừng.");

  if (promo.trang_thai === "nhap")
    return fail("status", "Chương trình chưa được kích hoạt.");

  if (promo.trang_thai === "da_huy")
    return fail("status", "Chương trình đã bị hủy.");

  if (promo.trang_thai === "het_han")
    return fail("time", "Chương trình đã kết thúc.");

  // Chỉ chấp nhận chương trình đang được áp dụng
  if (promo.trang_thai !== "dang_ap_dung")
    return fail("status", "Chương trình không ở trạng thái áp dụng.");

  // ======================================================
  // KIỂM TRA THỜI GIAN ÁP DỤNG
  // ======================================================

  const now = new Date();

  // Chưa đến thời gian bắt đầu chương trình
  if (now < new Date(promo.bat_dau))
    return fail("time", "Chương trình chưa đến thời gian áp dụng.");

  // Đã vượt quá thời gian kết thúc chương trình
  if (now > new Date(promo.ket_thuc))
    return fail("time", "Chương trình đã kết thúc.");

  // ======================================================
  // KIỂM TRA SỐ LƯỢT SỬ DỤNG
  // ======================================================

  const limit = Number(promo.gioi_han_su_dung || 0);

  // Giới hạn bằng 0 được hiểu là không giới hạn lượt sử dụng
  // Nếu đã đạt giới hạn thì không cho áp dụng tiếp
  if (limit > 0 && Number(promo.da_su_dung || 0) >= limit)
    return fail("limit", "Chương trình đã hết lượt sử dụng.");

  // ======================================================
  // KIỂM TRA GIÁ TRỊ ĐƠN HÀNG TỐI THIỂU
  // ======================================================

  const min = Number(promo.don_toi_thieu || 0);

  // Đơn hàng chưa đạt giá trị tối thiểu để áp dụng khuyến mãi
  if (subtotal < min)
    return fail("min", `Cần đơn tối thiểu ${formatMoney(min)}.`);

  // ======================================================
  // TÍNH SỐ TIỀN ĐƯỢC GIẢM
  // ======================================================

  // Tính giảm giá theo phần trăm hoặc số tiền cố định
  let discount =
    promo.loai_giam === "phan_tram"
      ? (subtotal * Number(promo.gia_tri_giam || 0)) / 100
      : Number(promo.gia_tri_giam || 0);

  // Lấy mức giảm tối đa được cấu hình
  const cap = Number(promo.giam_toi_da || 0);

  // Nếu giảm theo phần trăm và có giới hạn giảm tối đa
  // thì không cho số tiền giảm vượt quá mức này
  if (promo.loai_giam === "phan_tram" && cap > 0) {
    discount = Math.min(discount, cap);
  }

  // Làm tròn số tiền giảm và không cho giảm vượt quá giá trị đơn hàng
  discount = Math.min(Math.round(discount), subtotal);

  // Trả về kết quả khuyến mãi hợp lệ
  return {
    ok: true,
    code: "ok",
    reason: "",
    discount,
  };
};

// ======================================================
// TẠO NỘI DUNG MÔ TẢ CHƯƠNG TRÌNH KHUYẾN MÃI
// ======================================================

// Trả về nội dung giảm giá theo phần trăm hoặc số tiền cố định
// Bao gồm mức giảm tối đa nếu chương trình có cấu hình giới hạn
export const describePromo = (promo) =>
  promo.loai_giam === "phan_tram"
    ? `Giảm ${Number(promo.gia_tri_giam)}%${
        Number(promo.giam_toi_da) > 0
          ? ` (tối đa ${formatMoney(promo.giam_toi_da)})`
          : ""
      }`
    : `Giảm ${formatMoney(promo.gia_tri_giam)}`;

// ======================================================
// CẤU HÌNH LIÊN KẾT ĐƠN GỌI MÓN VỚI ĐƠN ĐẶT BÀN
// ======================================================

// Tên khóa lưu thông tin liên kết đơn gọi món và đơn đặt bàn
export const BOOKING_LINK_KEY = "dat_ban_theo_don";

// Các trạng thái đặt bàn được xem là còn hiệu lực
export const BOOKING_ACTIVE = ["cho_xac_nhan", "da_xac_nhan"];

// ======================================================
// TÌM ĐƠN ĐẶT BÀN TƯƠNG ỨNG VỚI BÀN ĐANG GỌI MÓN
// ======================================================

export const findBookingOfTable = (list, maBan, donId) => {
  // ID đơn đặt bàn được liên kết thủ công với đơn gọi món
  let linkedId = null;

  // ======================================================
  // ĐỌC THÔNG TIN LIÊN KẾT TỪ LOCAL STORAGE
  // ======================================================

  try {
    const links =
      JSON.parse(localStorage.getItem(BOOKING_LINK_KEY)) || {};

    // Kiểm tra đơn gọi món đã có thông tin liên kết hay chưa
    if (Object.prototype.hasOwnProperty.call(links, donId)) {
      // Giá trị null thể hiện đơn gọi món không liên kết đặt bàn
      if (links[donId] === null) return null;

      linkedId = links[donId];
    }
  } catch {
    // Nếu dữ liệu Local Storage không hợp lệ thì bỏ qua liên kết
    linkedId = null;
  }

  // ======================================================
  // TÌM ĐƠN ĐẶT BÀN THEO LIÊN KẾT HOẶC THEO BÀN
  // ======================================================

  const now = Date.now();
  const today = new Date().toDateString();

  // Ưu tiên tìm đơn đặt bàn theo ID đã liên kết
  let target = linkedId
    ? list.find((b) => Number(b.id) === Number(linkedId))
    : null;

  // Nếu chưa tìm thấy liên kết và có mã bàn
  // thì tìm đơn đặt bàn phù hợp theo bàn và thời gian
  if (!target && maBan) {
    target = list
      // Chỉ lấy các đơn đặt bàn thuộc bàn đang xét
      .filter((b) => String(b.ma_ban) === String(maBan))

      // Chỉ lấy các đơn còn hiệu lực
      .filter((b) => BOOKING_ACTIVE.includes(b.trang_thai))

      // Chuyển thời gian đặt bàn sang đối tượng Date
      .map((b) => ({
        b,
        t: new Date(String(b.thoi_gian_dat).replace(" ", "T")),
      }))

      // Chỉ lấy đơn có thời gian hợp lệ, cùng ngày
      // và không cách thời điểm hiện tại quá 3 giờ về phía trước
      .filter(
        ({ t }) =>
          !Number.isNaN(t.getTime()) &&
          t.toDateString() === today &&
          t.getTime() <= now + 3 * 60 * 60000
      )

      // Ưu tiên đơn có thời gian đặt gần hiện tại nhất
      .sort((x, y) => y.t - x.t)[0]?.b;
  }

  // Không trả về đơn đã hủy hoặc không còn trạng thái hiệu lực
  if (!target || !BOOKING_ACTIVE.includes(target.trang_thai)) {
    return null;
  }

  return target;
};

// ======================================================
// IN HÓA ĐƠN HOẶC PHIẾU TẠM TÍNH
// ======================================================

export const printInvoice = (
  invoice,
  payment = null,
  restaurant = DEFAULT_RESTAURANT_INFO,
  deposit = null
) => {
  // Không thực hiện in nếu không có dữ liệu hóa đơn
  if (!invoice) return;

  // Lấy thông tin tiền cọc từ dữ liệu thanh toán hoặc tham số truyền vào
  const dep = payment?.deposit || deposit;
  const depAmount = Number(dep?.amount || 0);

  // ======================================================
  // TẠO DANH SÁCH CHI TIẾT MÓN ĂN
  // ======================================================

  // Chuyển từng món thành các dòng HTML để đưa vào phiếu in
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

  // Lấy số tiền giảm giá và phụ thu của hóa đơn
  const discount = Number(invoice.tien_giam || 0);
  const surcharge = Number(invoice.tien_phu_thu || 0);

  // ======================================================
  // TẠO NỘI DUNG HTML CỦA PHIẾU IN
  // ======================================================

  const html = `<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(invoice.ma_hoa_don || `HD${invoice.id}`)}</title>
<style>
  /* Thiết lập khổ giấy in nhiệt 80mm */
  @page { size: 80mm auto; margin: 3mm; }

  /* Thiết lập kích thước và kiểu hiển thị chung */
  * { box-sizing: border-box; }
  body { margin: 0; width: 74mm; font-family: "Courier New", monospace; font-size: 12px; color: #000; }

  /* Định dạng tiêu đề */
  h1 { font-size: 16px; text-align: center; margin: 0 0 2px; }
  h2 { font-size: 14px; text-align: center; margin: 8px 0 6px; }

  /* Các kiểu căn chỉnh nội dung */
  .center { text-align: center; }
  .right { text-align: right; white-space: nowrap; }
  .muted { color: #333; }
  .name { font-weight: bold; padding-top: 3px; }

  /* Định dạng bảng và các dòng */
  table { width: 100%; border-collapse: collapse; }
  td { vertical-align: top; padding: 1px 0; }

  /* Đường phân cách */
  hr { border: 0; border-top: 1px dashed #000; margin: 6px 0; }

  /* Làm nổi bật dòng tổng tiền */
  .total td { font-size: 14px; font-weight: bold; padding-top: 3px; }

  /* Độ rộng cột thông tin */
  .info td:first-child { width: 28mm; }
</style>
</head>
<body>
  <!-- Thông tin nhà hàng -->
  <h1>${escapeHtml(restaurant.name)}</h1>
  ${restaurant.address ? `<div class="center">${escapeHtml(restaurant.address)}</div>` : ""}
  ${restaurant.phone ? `<div class="center">ĐT: ${escapeHtml(restaurant.phone)}</div>` : ""}
  ${restaurant.email ? `<div class="center">${escapeHtml(restaurant.email)}</div>` : ""}

  <!-- Phân biệt hóa đơn thanh toán và phiếu tạm tính -->
  <h2>${payment ? "HÓA ĐƠN THANH TOÁN" : "PHIẾU TẠM TÍNH"}</h2>

  <!-- Thông tin nhận diện hóa đơn -->
  <table class="info">
    <tr><td>Số HĐ:</td><td>${escapeHtml(invoice.ma_hoa_don || `HD${invoice.id}`)}</td></tr>
    <tr><td>Ngày lập:</td><td>${escapeHtml(formatDate(invoice.ngay_lap))}</td></tr>
    ${invoice.ma_ban ? `<tr><td>Bàn:</td><td>${escapeHtml(invoice.ma_ban)}${invoice.ten_khu_vuc ? ` - ${escapeHtml(invoice.ten_khu_vuc)}` : ""}</td></tr>` : ""}
    ${invoice.ma_don ? `<tr><td>Mã đơn:</td><td>${escapeHtml(invoice.ma_don)}</td></tr>` : ""}
    ${payment?.paidAt ? `<tr><td>Thanh toán:</td><td>${escapeHtml(formatDate(payment.paidAt))}</td></tr>` : ""}
  </table>

  <hr />

  <!-- Danh sách món ăn và thành tiền -->
  <table>${rows}</table>

  <hr />

  <!-- ======================================================
       BẢNG TỔNG HỢP CÁC KHOẢN THANH TOÁN
       ====================================================== -->

  <table>
    <!-- Tổng tiền món ăn trước khi giảm giá -->
    <tr>
      <td>Tạm tính</td>
      <td class="right">${formatMoney(invoice.tam_tinh)}</td>
    </tr>

    <!-- Thông tin giảm giá và chương trình khuyến mãi -->
    ${
      discount > 0
        ? `<tr>
            <td>Giảm giá${invoice.ma_khuyen_mai ? ` (${escapeHtml(invoice.ma_khuyen_mai)})` : ""}</td>
            <td class="right">-${formatMoney(discount)}</td>
          </tr>
          ${
            (() => {
              // Lấy thông tin mô tả chương trình khuyến mãi
              const info = invoicePromoInfo(invoice);

              // Ghép tên chương trình và quy tắc giảm giá
              const text = info
                ? [info.name, info.rule].filter(Boolean).join(" - ")
                : "";

              // Chỉ hiển thị dòng mô tả khi có thông tin
              return text
                ? `<tr><td colspan="2" class="muted" style="font-size:11px">${escapeHtml(text)}</td></tr>`
                : "";
            })()
          }`
        : ""
    }

    <!-- Tiền thuế VAT -->
    <tr>
      <td>VAT (${Number(invoice.ty_le_thue || 0)}%)</td>
      <td class="right">${formatMoney(invoice.tien_thue)}</td>
    </tr>

    <!-- Tiền phụ thu -->
    <tr>
      <td>Phụ thu (${Number(invoice.ty_le_phu_thu || 0)}%)</td>
      <td class="right">${formatMoney(surcharge)}</td>
    </tr>

    <!-- Tổng tiền hóa đơn -->
    <tr class="total">
      <td>TỔNG CỘNG</td>
      <td class="right">${formatMoney(invoice.tong_tien)}</td>
    </tr>

    <!-- Thông tin tiền cọc đã trừ và số tiền còn phải thu -->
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

  <!-- ======================================================
       THÔNG TIN THANH TOÁN
       ====================================================== -->

  ${
    payment
      ? `<hr />
  <table>
    <!-- Phương thức thanh toán -->
    <tr><td>Hình thức</td><td class="right">${escapeHtml(METHOD_LABELS[payment.method] || payment.method)}</td></tr>

    <!-- Số tiền khách đã đưa -->
    <tr><td>Khách đưa</td><td class="right">${formatMoney(payment.received)}</td></tr>

    <!-- Số tiền thừa trả lại khách -->
    <tr><td>Tiền thừa</td><td class="right">${formatMoney(payment.change)}</td></tr>
  </table>`
      : `<hr /><div class="center">(Chưa thanh toán)</div>`
  }

  <!-- Lời cảm ơn khách hàng -->
  <hr />
  <div class="center">Cảm ơn quý khách!<br />Hẹn gặp lại</div>
</body>
</html>`;

  // ======================================================
  // TẠO IFRAME ẨN ĐỂ THỰC HIỆN IN
  // ======================================================

  // Tạo iframe riêng để hiển thị nội dung phiếu in
  const iframe = document.createElement("iframe");

  // Ẩn iframe khỏi giao diện chính
  iframe.style.cssText =
    "position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden;";

  // Thêm iframe vào trang hiện tại
  document.body.appendChild(iframe);

  // Hàm dọn dẹp iframe sau khi hoàn tất quá trình in
  const cleanup = () => setTimeout(() => iframe.remove(), 1000);

  // ======================================================
  // XỬ LÝ SỰ KIỆN KHI NỘI DUNG IFRAME TẢI XONG
  // ======================================================

  iframe.onload = () => {
    const win = iframe.contentWindow;

    // Tự động dọn dẹp iframe sau khi hộp thoại in đóng
    win.onafterprint = cleanup;

    // Đưa iframe lên trạng thái sẵn sàng và mở hộp thoại in
    win.focus();
    win.print();

    // Dự phòng dọn dẹp nếu sự kiện afterprint không được gọi
    setTimeout(cleanup, 60000);
  };

  // Gán nội dung HTML của phiếu vào iframe
  iframe.srcdoc = html;
};