// ======================================================
// 1. IMPORT THƯ VIỆN VÀ TIỆN ÍCH
// ======================================================

// 1.1. Import icon máy in từ React Icons.
import { FiPrinter } from "react-icons/fi";

// 1.2. Import các hàm xử lý thời gian và dữ liệu đặt bàn.
import {
  formatTime,
  formatBookingDateTime,
  getBookingItems,
  getBookingItemName,
} from "./bepUtils";

// ======================================================
// 2. TIỆN ÍCH XỬ LÝ NỘI DUNG IN
// ======================================================

// Chuyển các ký tự HTML đặc biệt thành dạng an toàn.
const escapeHTML = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;",
  })[c]);

// Lấy ghi chú chung của đơn gọi món.
const getOrderNote = (don) =>
  don?.ghiChu ||
  don?._ghiChu ||
  don?.ghi_chu ||
  don?.ghi_chu_don_hang ||
  don?.ghi_chu_don ||
  don?.items?.find((item) => item._ghiChuDon)?._ghiChuDon ||
  "";

// Mở cửa sổ mới và ghi nội dung phiếu in.
const openPrintWindow = (html) => {
  const printWindow = window.open(
    "",
    "_blank",
    "width=400,height=700"
  );

  // Kiểm tra trình duyệt có chặn cửa sổ bật lên hay không.
  if (!printWindow) {
    alert(
      "Trình duyệt đang chặn cửa sổ in. Hãy cho phép cửa sổ bật lên rồi thử lại."
    );

    return;
  }

  printWindow.document.open();
  printWindow.document.write(html);
  printWindow.document.close();
};

// ======================================================
// 3. CẤU HÌNH GIAO DIỆN PHIẾU IN
// ======================================================

// CSS dùng chung cho các loại phiếu bếp, khổ giấy 80mm.
const BASE_STYLE = `
  @page { size: 80mm auto; margin: 4mm; }
  * { box-sizing: border-box; }

  body {
    width: 72mm;
    margin: 0 auto;
    font-family: Arial, sans-serif;
    color: #111;
    font-size: 12px;
  }

  h2 {
    text-align: center;
    margin: 0 0 6px;
    font-size: 17px;
  }

  .center {
    text-align: center;
  }

  .line {
    border-top: 1px dashed #333;
    margin: 8px 0;
  }

  .info {
    line-height: 1.7;
  }

  .item {
    padding: 7px 0;
    border-bottom: 1px dashed #aaa;
  }

  .name {
    font-size: 15px;
    font-weight: bold;
  }

  .sub {
    margin-top: 3px;
    font-size: 13px;
  }

  .note {
    margin-top: 5px;
    padding: 5px 7px;
    border-radius: 4px;
    background: #fff4df;
    font-weight: bold;
    line-height: 1.5;
    overflow-wrap: anywhere;
  }

  .foot {
    margin-top: 10px;
    text-align: center;
    font-size: 11px;
  }
`;

// Tự động mở hộp thoại in sau khi nội dung được tải.
const PRINT_SCRIPT = `
  <script>
    window.onload = function() {
      window.print();

      window.onafterprint = function() {
        window.close();
      };
    };
  </script>
`;

// CSS dùng chung cho các nút in phiếu.
const buttonClass =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-[#e3d6c6] bg-white px-3 py-2 text-sm font-semibold text-[#79563d] transition hover:bg-[#f8f1e7]";

// ======================================================
// 4. IN PHIẾU BẾP - ĐƠN GỌI MÓN TẠI BÀN
// ======================================================

export function InPhieuBep({ don }) {
  // Tạo nội dung phiếu bếp và mở cửa sổ in.
  const inPhieu = () => {
    // Lấy danh sách món ăn trong đơn.
    const danhSachMon = Array.isArray(don?.items)
      ? don.items
      : [];

    // Lấy ghi chú chung của đơn hàng.
    const ghiChuDon = getOrderNote(don);

    // Tạo nội dung từng món ăn.
    const items = danhSachMon
      .map(
        (mon) => `
        <div class="item">
          <div class="name">
            ${escapeHTML(mon._tenMon)}
          </div>

          <div class="sub">
            SL: ${escapeHTML(mon._soLuong || 1)}
          </div>

          ${
            mon._ghiChu
              ? `
                <div class="note">
                  Ghi chú: ${escapeHTML(mon._ghiChu)}
                </div>
              `
              : ""
          }
        </div>`
      )
      .join("");

    // Tạo giao diện HTML của phiếu bếp.
    openPrintWindow(`
      <!DOCTYPE html>
      <html lang="vi">
        <head>
          <meta charset="UTF-8" />

          <title>
            Phiếu bếp ${escapeHTML(don?.maDon || don?.ban)}
          </title>

          <style>
            ${BASE_STYLE}
          </style>
        </head>

        <body>
          <h2>PHIẾU BẾP</h2>

          <div class="center">
            <b>CƠM VIỆT</b>
          </div>

          <div class="line"></div>

          <div class="info">
            <div>
              <b>Bàn:</b>
              ${escapeHTML(don?.ban || "—")}
            </div>

            <div>
              <b>Khu vực:</b>
              ${escapeHTML(don?.khuVuc || "—")}
            </div>

            <div>
              <b>Mã đơn:</b>
              ${escapeHTML(don?.maDon || don?.idDon || "—")}
            </div>

            <div>
              <b>Thời gian:</b>
              ${escapeHTML(formatTime(don?.thoiGian))}
            </div>
          </div>

          <div class="line"></div>

          ${
            items ||
            "<div>Đơn hàng chưa có món ăn.</div>"
          }

          ${
            ghiChuDon
              ? `
                <div class="line"></div>

                <div class="note">
                  Ghi chú đơn hàng:
                  ${escapeHTML(ghiChuDon)}
                </div>
              `
              : ""
          }

          <div class="foot">
            Vui lòng chế biến theo yêu cầu.
          </div>

          ${PRINT_SCRIPT}
        </body>
      </html>
    `);
  };

  // Nút thực hiện in phiếu bếp.
  return (
    <button
      type="button"
      onClick={inPhieu}
      title="In phiếu bếp khổ 80mm"
      className={buttonClass}
    >
      <FiPrinter size={16} />
      In phiếu
    </button>
  );
}

// ======================================================
// 5. IN PHIẾU MÓN ĐẶT TRƯỚC
// ======================================================

export function InPhieuDatTruoc({ booking }) {
  // Tạo nội dung phiếu món khách đặt trước.
  const inPhieu = () => {
    // Lấy danh sách món khách đã đặt trước.
    const danhSachMon = getBookingItems(booking) || [];

    // Tạo nội dung từng món đặt trước.
    const items = danhSachMon
      .map(
        (item) => `
        <div class="item">
          <div class="name">
            ${escapeHTML(getBookingItemName(item))}
          </div>

          <div class="sub">
            Số lượng:
            <b>${escapeHTML(item.so_luong || 1)}</b>
          </div>

          ${
            item.ghi_chu || item.ghiChu || item._ghiChu
              ? `
                <div class="note">
                  Ghi chú:
                  ${escapeHTML(
                    item.ghi_chu ||
                    item.ghiChu ||
                    item._ghiChu
                  )}
                </div>
              `
              : ""
          }
        </div>`
      )
      .join("");

    // Tạo giao diện HTML của phiếu đặt trước.
    openPrintWindow(`
      <!DOCTYPE html>
      <html lang="vi">
        <head>
          <meta charset="UTF-8" />

          <title>
            Phiếu món đặt trước
            ${escapeHTML(booking?.ma_dat_ban || booking?.id)}
          </title>

          <style>
            ${BASE_STYLE}
          </style>
        </head>

        <body>
          <h2>PHIẾU MÓN ĐẶT TRƯỚC</h2>

          <div class="center">
            <b>CƠM VIỆT</b>
          </div>

          <div class="line"></div>

          <div class="info">
            <div>
              <b>Mã đặt bàn:</b>
              ${escapeHTML(booking?.ma_dat_ban || booking?.id || "—")}
            </div>

            <div>
              <b>Khách:</b>
              ${escapeHTML(booking?.ten_khach || "—")}
            </div>

            <div>
              <b>SĐT:</b>
              ${escapeHTML(booking?.so_dien_thoai || "—")}
            </div>

            <div>
              <b>Giờ đến:</b>
              ${escapeHTML(
                formatBookingDateTime(booking?.thoi_gian_dat)
              )}
            </div>

            <div>
              <b>Bàn:</b>
              ${escapeHTML(booking?.ma_ban || "Chưa xếp bàn")}
            </div>

            <div>
              <b>Khu vực:</b>
              ${escapeHTML(booking?.ten_khu_vuc || "—")}
            </div>

            <div>
              <b>Số khách:</b>
              ${escapeHTML(booking?.so_nguoi || "—")}
            </div>
          </div>

          <div class="line"></div>

          ${
            items ||
            "<div>Khách chưa chọn món.</div>"
          }

          <div class="foot">
            Phiếu theo dõi món khách đặt trước
          </div>

          ${PRINT_SCRIPT}
        </body>
      </html>
    `);
  };

  // Nút thực hiện in phiếu đặt trước.
  return (
    <button
      type="button"
      onClick={inPhieu}
      className={buttonClass}
    >
      <FiPrinter size={16} />
      In phiếu đặt trước
    </button>
  );
}
