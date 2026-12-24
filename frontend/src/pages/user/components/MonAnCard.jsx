import { Link } from "react-router-dom";
import {
  FiArrowUpRight,
  FiCoffee,
  FiPlus,
} from "react-icons/fi";

// Địa chỉ API của backend: lấy từ biến môi trường hoặc dùng máy chủ local khi phát triển.
const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

// Ảnh mặc định được sử dụng khi món ăn chưa có ảnh hoặc ảnh tải không thành công.
const DEFAULT_IMAGE =
  "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=1000&q=85";

// Chuẩn hóa đường dẫn ảnh món ăn để hiển thị được cả ảnh từ URL bên ngoài
// và ảnh được lưu trên máy chủ backend.
export function getImageUrl(image) {
  // Nếu dữ liệu ảnh không tồn tại hoặc không phải chuỗi, trả về ảnh mặc định.
  if (!image || typeof image !== "string") {
    return DEFAULT_IMAGE;
  }

  // Loại bỏ khoảng trắng thừa ở đầu và cuối đường dẫn ảnh.
  const imageUrl = image.trim();

  // Nếu đã là URL HTTP/HTTPS đầy đủ thì giữ nguyên đường dẫn.
  if (/^https?:\/\//i.test(imageUrl)) {
    return imageUrl;
  }

  // Nếu là đường dẫn tương đối thì ghép với địa chỉ backend.
  // Kiểm tra dấu "/" để tránh tạo đường dẫn có hai dấu gạch chéo liên tiếp.
  return `${API_URL}${imageUrl.startsWith("/") ? "" : "/"}${imageUrl}`;
}

// Định dạng giá tiền theo quy ước Việt Nam và thêm ký hiệu đồng.
export function formatMoney(value) {
  return `${Number(value || 0).toLocaleString("vi-VN")}đ`;
}

// Component hiển thị thông tin một món ăn dưới dạng thẻ.
export default function MonAnCard({
  mon,
  onTang,
  chiXem = false,
}) {
  // Lấy mã món ăn từ các tên thuộc tính có thể được API trả về.
  const id = mon?.id ?? mon?.mon_an_id ?? mon?.id_mon_an;

  // Lấy tên món từ các trường dữ liệu tương thích.
  // Nếu không có tên thì sử dụng nội dung mặc định.
  const tenMon =
    mon?.ten_mon ||
    mon?.ten ||
    mon?.ten_mon_an ||
    "Món ngon quê nhà";

  // Lấy giá bán của món ăn từ trường dữ liệu phù hợp.
  const gia = mon?.gia_ban ?? mon?.gia ?? mon?.don_gia ?? 0;

  // Lấy đường dẫn ảnh món ăn từ các tên thuộc tính có thể có.
  const hinhAnh = mon?.hinh_anh || mon?.hinhAnh || mon?.anh;

  // Lấy mô tả món ăn; sử dụng mô tả mặc định nếu dữ liệu chưa có.
  const moTa =
    mon?.mo_ta ||
    mon?.mo_ta_ngan ||
    "Món ngon được chuẩn bị chu đáo, mang hương vị thân quen của bữa cơm Việt.";

  // Xác định đường dẫn trang chi tiết theo mã món ăn.
  // Nếu chưa có mã thì chuyển đến trang thực đơn chung.
  const linkChiTiet = id != null ? `/mon-an/${id}` : "/thuc-don";

  return (
    <article className="group flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-[#eadfce] bg-[#fffdf8] transition-all duration-500 hover:-translate-y-1 hover:border-[#d7bd94] hover:shadow-[0_18px_38px_rgba(82,58,34,0.12)]">

      {/* Khu vực ảnh món ăn; nhấn vào ảnh để mở trang chi tiết. */}
      <div className="relative overflow-hidden bg-[#eee3d2]">
        <Link
          to={linkChiTiet}
          className="relative block overflow-hidden"
          aria-label={`Xem chi tiết ${tenMon}`}
        >
          <img
            src={getImageUrl(hinhAnh)}
            alt={tenMon}
            loading="lazy"
            className="h-[250px] w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110 sm:h-[280px] lg:h-[290px]"
            onError={(event) => {
              // Nếu ảnh lỗi, tắt onError trên chính ảnh đó để tránh lặp vô hạn,
              // sau đó thay bằng ảnh mặc định.
              event.currentTarget.onerror = null;
              event.currentTarget.src = DEFAULT_IMAGE;
            }}
          />

          {/* Lớp phủ chuyển sắc giúp phần ảnh có chiều sâu khi rê chuột. */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#291b10]/40 via-transparent to-transparent opacity-70 transition-opacity duration-500 group-hover:opacity-100" />
        </Link>

        {/* Nhãn nhận diện món ăn của nhà hàng. */}
        <div className="absolute left-3 top-3 flex items-center gap-2 rounded-full border border-white/60 bg-[#fffaf0]/95 px-3 py-2 text-[10px] font-semibold tracking-wide text-[#735333] shadow-sm sm:left-4 sm:top-4">
          <FiCoffee size={13} />
          Món ngon quê nhà
        </div>

        {/* Nút truy cập nhanh trang chi tiết; hiện rõ khi rê chuột hoặc focus. */}
        <Link
          to={linkChiTiet}
          aria-label={`Khám phá ${tenMon}`}
          className="absolute bottom-3 right-3 flex h-11 w-11 translate-y-2 items-center justify-center rounded-full bg-[#fffaf0] text-[#624735] opacity-0 shadow-md transition-all duration-300 hover:bg-[#c6a16b] hover:text-white group-hover:translate-y-0 group-hover:opacity-100 focus:translate-y-0 focus:opacity-100"
        >
          <FiArrowUpRight size={21} />
        </Link>
      </div>

      {/* Khu vực hiển thị tên, giá, mô tả và các thao tác của món ăn. */}
      <div className="flex flex-1 flex-col px-4 pb-5 pt-4 sm:px-5 sm:pb-5 sm:pt-5">

        {/* Tên món ăn liên kết đến trang chi tiết và giá bán hiện tại. */}
        <div className="flex items-start justify-between gap-3">
          <h3 className="min-w-0 font-serif text-lg font-semibold leading-snug text-[#493426] transition-colors duration-300 group-hover:text-[#9a7242] sm:text-xl">
            <Link to={linkChiTiet} className="line-clamp-2">
              {tenMon}
            </Link>
          </h3>

          <span className="shrink-0 rounded-lg bg-[#f5ecdc] px-2.5 py-1.5 text-sm font-bold text-[#8b6539]">
            {formatMoney(gia)}
          </span>
        </div>

        {/* Mô tả ngắn của món ăn, giới hạn hai dòng để các thẻ đồng đều. */}
        <p className="mt-3 line-clamp-2 min-h-[44px] text-[13px] leading-[1.8] text-[#817363]">
          {moTa}
        </p>

        {/* Khu vực thao tác cuối thẻ: xem chi tiết hoặc thêm món vào đơn. */}
        <div className="mt-auto flex items-center justify-between gap-2 border-t border-[#eee4d6] pt-4">
          {/* Điều hướng đến trang chi tiết món ăn. */}
          <Link
            to={linkChiTiet}
            className="group/link inline-flex min-w-0 items-center gap-1.5 text-xs font-bold uppercase tracking-[0.08em] text-[#765638] transition-colors hover:text-[#b38a50]"
          >
            <span className="truncate">Xem món ăn</span>
            <FiArrowUpRight
              size={15}
              className="shrink-0 transition-transform duration-300 group-hover/link:translate-x-1 group-hover/link:-translate-y-0.5"
            />
          </Link>

          {/* Chỉ hiển thị nút đặt món khi thẻ không ở chế độ chỉ xem.
              Khi nhấn, gọi callback onTang do component cha truyền vào. */}
          {!chiXem && (
            <button
              type="button"
              onClick={onTang}
              className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-red-500 bg-white px-3 text-xs font-semibold text-red-600 transition hover:bg-red-50"
            >
              Đặt món
              <FiPlus size={14} />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
