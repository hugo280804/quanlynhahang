import { FiPrinter } from "react-icons/fi";
import {
  formatTime,
  formatBookingDateTime,
  getBookingItems,
  getBookingItemName,
} from "./bepUtils";

const escapeHTML = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;",
  })[c]);

const openPrintWindow = (html) => {
  const printWindow = window.open("", "_blank", "width=400,height=700");
  if (!printWindow) {
    alert("Trình duyệt đang chặn cửa sổ in. Hãy cho phép cửa sổ bật lên rồi thử lại.");
    return;
  }
  printWindow.document.open();
  printWindow.document.write(html);
  printWindow.document.close();
};

const BASE_STYLE = `
  @page { size: 80mm auto; margin: 4mm; }
  * { box-sizing: border-box; }
  body { width: 72mm; margin: 0 auto; font-family: Arial, sans-serif; color: #111; font-size: 12px; }
  h2 { text-align: center; margin: 0 0 6px; font-size: 17px; }
  .center { text-align: center; }
  .line { border-top: 1px dashed #333; margin: 8px 0; }
  .info { line-height: 1.7; }
  .item { padding: 7px 0; border-bottom: 1px dashed #aaa; }
  .name { font-size: 15px; font-weight: bold; }
  .sub { margin-top: 3px; font-size: 13px; }
  .note { margin-top: 4px; font-weight: bold; }
  .foot { margin-top: 10px; text-align: center; font-size: 11px; }
`;

const PRINT_SCRIPT = `<script>window.onload=function(){window.print();window.onafterprint=function(){window.close();};};</script>`;

const buttonClass =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-[#e3d6c6] bg-white px-3 py-2 text-sm font-semibold text-[#79563d] transition hover:bg-[#f8f1e7]";

export function InPhieuBep({ don }) {
  const inPhieu = () => {
    const items = don.items
      .map(
        (mon) => `
        <div class="item">
          <div class="name">${escapeHTML(mon._tenMon)}</div>
          <div class="sub">SL: ${escapeHTML(mon._soLuong)}</div>
          ${mon._ghiChu ? `<div class="note">Ghi chú: ${escapeHTML(mon._ghiChu)}</div>` : ""}
        </div>`
      )
      .join("");

    openPrintWindow(`<!DOCTYPE html><html lang="vi"><head><meta charset="UTF-8" />
      <title>Phiếu bếp ${escapeHTML(don.maDon || don.ban)}</title><style>${BASE_STYLE}</style></head><body>
      <h2>PHIẾU BẾP</h2><div class="center">CƠM VIỆT</div><div class="line"></div>
      <div class="info">
        <div><b>Bàn:</b> ${escapeHTML(don.ban)}</div>
        <div><b>Khu vực:</b> ${escapeHTML(don.khuVuc || "—")}</div>
        <div><b>Mã đơn:</b> ${escapeHTML(don.maDon || don.idDon || "—")}</div>
        <div><b>Thời gian:</b> ${escapeHTML(formatTime(don.thoiGian))}</div>
      </div><div class="line"></div>
      ${items}
      <div class="foot">Vui lòng chế biến theo yêu cầu.</div>${PRINT_SCRIPT}</body></html>`);
  };

  return (
    <button type="button" onClick={inPhieu} title="In phiếu bếp khổ 80mm" className={buttonClass}>
      <FiPrinter size={16} /> In phiếu
    </button>
  );
}

export function InPhieuDatTruoc({ booking }) {
  const inPhieu = () => {
    const items = getBookingItems(booking)
      .map(
        (item) => `
        <div class="item">
          <div class="name">${escapeHTML(getBookingItemName(item))}</div>
          <div class="sub">Số lượng: <b>${escapeHTML(item.so_luong || 1)}</b></div>
        </div>`
      )
      .join("");

    openPrintWindow(`<!DOCTYPE html><html lang="vi"><head><meta charset="UTF-8" />
      <title>Phiếu món đặt trước ${escapeHTML(booking.ma_dat_ban || booking.id)}</title><style>${BASE_STYLE}</style></head><body>
      <h2>PHIẾU MÓN ĐẶT TRƯỚC</h2><div class="center"><b>CƠM VIỆT</b></div><div class="line"></div>
      <div class="info">
        <div><b>Mã đặt bàn:</b> ${escapeHTML(booking.ma_dat_ban || booking.id || "—")}</div>
        <div><b>Khách:</b> ${escapeHTML(booking.ten_khach || "—")}</div>
        <div><b>SĐT:</b> ${escapeHTML(booking.so_dien_thoai || "—")}</div>
        <div><b>Giờ đến:</b> ${escapeHTML(formatBookingDateTime(booking.thoi_gian_dat))}</div>
        <div><b>Bàn:</b> ${escapeHTML(booking.ma_ban || "Chưa xếp bàn")}</div>
        <div><b>Khu vực:</b> ${escapeHTML(booking.ten_khu_vuc || "—")}</div>
        <div><b>Số khách:</b> ${escapeHTML(booking.so_nguoi || "—")}</div>
      </div><div class="line"></div>
      ${items || "<div>Khách chưa chọn món.</div>"}
      <div class="foot">Phiếu theo dõi món khách đặt trước</div>${PRINT_SCRIPT}</body></html>`);
  };

  return (
    <button type="button" onClick={inPhieu} className={buttonClass}>
      <FiPrinter size={16} /> In phiếu đặt trước
    </button>
  );
}