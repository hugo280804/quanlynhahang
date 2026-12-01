
import { useEffect, useState } from "react";
import axios from "axios";
import { Link, useParams } from "react-router-dom";
import {
  FiArrowLeft,
  FiShoppingBag,
  FiClock,
  FiTag,
  FiAlertCircle,
} from "react-icons/fi";

const API_URL = "http://localhost:5000/api/mon-an";

function ChiTietMonAn() {
  const { id } = useParams();

  const [monAn, setMonAn] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let isMounted = true;

    const fetchChiTietMonAn = async () => {
      try {
        setLoading(true);
        setError("");
        setMonAn(null);

        // Lấy danh sách món ăn từ API
        const response = await axios.get(API_URL);

        const data = response.data;

        // Hỗ trợ nhiều dạng dữ liệu trả về
        const danhSachMonAn = Array.isArray(data)
          ? data
          : Array.isArray(data?.data)
          ? data.data
          : Array.isArray(data?.mon_an)
          ? data.mon_an
          : [];

        // Tìm món ăn theo ID trên URL
        const monAnTimDuoc = danhSachMonAn.find(
          (item) => String(item.id) === String(id)
        );

        if (!monAnTimDuoc) {
          throw new Error("Không tìm thấy món ăn này.");
        }

        if (isMounted) {
          setMonAn(monAnTimDuoc);
        }
      } catch (err) {
        console.error("Lỗi tải chi tiết món ăn:", err);

        if (isMounted) {
          setError(
            err.response?.data?.message ||
              err.message ||
              "Không thể tải thông tin món ăn."
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    if (id) {
      fetchChiTietMonAn();
    } else {
      setError("Không tìm thấy mã món ăn.");
      setLoading(false);
    }

    return () => {
      isMounted = false;
    };
  }, [id]);

  const formatGia = (gia) => {
    return Number(gia || 0).toLocaleString("vi-VN") + " ₫";
  };

  const getImageUrl = (item) => {
    const image =
      item?.hinh_anh ||
      item?.anh ||
      item?.image ||
      item?.url_hinh_anh;

    if (!image) return "";

    if (image.startsWith("http")) return image;

    return `http://localhost:5000/${image.replace(/^\/+/, "")}`;
  };

  // Đang tải dữ liệu
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f5f1ea]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-[#c8a97e] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-[#5c4033] font-medium">
            Đang tải thông tin món ăn...
          </p>
        </div>
      </div>
    );
  }

  // Lỗi hoặc không tìm thấy món ăn
  if (error || !monAn) {
    return (
      <div className="min-h-screen bg-[#f5f1ea] flex items-center justify-center px-4">
        <div className="bg-white rounded-2xl shadow-md p-8 max-w-md w-full text-center">
          <FiAlertCircle className="text-red-500 text-5xl mx-auto mb-4" />

          <h2 className="text-2xl font-bold text-[#5c4033] mb-3">
            Không tìm thấy món ăn
          </h2>

          <p className="text-gray-500 mb-6">
            {error || "Món ăn không tồn tại hoặc đã bị xóa."}
          </p>

          <Link
            to="/"
            className="inline-flex items-center gap-2 bg-[#5c4033] hover:bg-[#795548] text-white px-6 py-3 rounded-xl transition"
          >
            <FiArrowLeft />
            Quay lại trang chủ
          </Link>
        </div>
      </div>
    );
  }

  const hinhAnh = getImageUrl(monAn);

  return (
    <div className="min-h-screen bg-[#f5f1ea] py-10 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Nút quay lại */}
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-[#5c4033] hover:text-[#a67c52] font-medium mb-8 transition"
        >
          <FiArrowLeft />
          Quay lại trang chủ
        </Link>

        {/* Nội dung chi tiết */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 bg-white rounded-3xl shadow-sm overflow-hidden">
          {/* Hình ảnh */}
          <div className="bg-[#fffaf3] min-h-[320px] flex items-center justify-center">
            {hinhAnh ? (
              <img
                src={hinhAnh}
                alt={monAn.ten_mon || monAn.ten || "Món ăn"}
                className="w-full h-full max-h-[550px] object-cover"
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                }}
              />
            ) : (
              <div className="text-center text-[#a67c52] p-10">
                <FiShoppingBag className="text-6xl mx-auto mb-3" />
                <p>Chưa có hình ảnh món ăn</p>
              </div>
            )}
          </div>

          {/* Thông tin */}
          <div className="p-6 md:p-10 flex flex-col justify-center">
            <span className="text-sm font-semibold uppercase tracking-wider text-[#a67c52] mb-3">
              Thực đơn Cơm Việt
            </span>

            <h1 className="text-3xl md:text-4xl font-bold text-[#5c4033] mb-5">
              {monAn.ten_mon || monAn.ten || "Tên món ăn"}
            </h1>

            <div className="flex flex-wrap gap-3 mb-6">
              {(monAn.ten_danh_muc || monAn.danh_muc) && (
                <span className="inline-flex items-center gap-2 bg-[#f5f1ea] text-[#795548] px-4 py-2 rounded-full text-sm">
                  <FiTag />
                  {monAn.ten_danh_muc || monAn.danh_muc}
                </span>
              )}

              
            </div>

            <div className="text-3xl font-bold text-[#a67c52] mb-6">
              {formatGia(monAn.gia_ban || monAn.gia)}
            </div>

            <div className="border-t border-[#eee5d9] pt-6 mb-8">
              <h3 className="text-lg font-bold text-[#5c4033] mb-3">
                Mô tả món ăn
              </h3>

              <p className="text-gray-600 leading-7 whitespace-pre-line">
                {monAn.mo_ta || "Món ăn được chế biến từ những nguyên liệu tươi ngon, mang đến hương vị đặc trưng của Cơm Việt."}
              </p>
            </div>

            <div className="flex items-center gap-2 text-sm text-gray-500 mb-6">
              <FiClock className="text-[#a67c52]" />
              Hãy đặt bàn trước để có trải nghiệm phục vụ tốt nhất.
            </div>

            <Link
              to="/dat-ban"
              className="inline-flex items-center justify-center gap-3 bg-[#5c4033] hover:bg-[#795548] text-white font-semibold px-7 py-4 rounded-xl transition shadow-sm"
            >
              <FiShoppingBag />
              Đặt bàn ngay
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ChiTietMonAn;
