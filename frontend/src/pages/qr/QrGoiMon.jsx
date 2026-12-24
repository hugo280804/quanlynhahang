// ======================================================
// 1. IMPORT THƯ VIỆN VÀ COMPONENT
// ======================================================

import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";

import {
  FiSearch,
  FiShoppingBag,
  FiPlus,
  FiMinus,
  FiTrash2,
  FiMapPin,
  FiUsers,
  FiAlertCircle,
  FiCheckCircle,
  FiLoader,
  FiX,
  FiChevronRight,
  FiGrid,
  FiCoffee,
  FiArrowRight,
  FiClock,
  FiRefreshCw,
  FiClipboard,
  FiCheck,
  FiPackage,
} from "react-icons/fi";

import qrApi from "../../services/qrApi";

// ======================================================
// 2. HÀM HỖ TRỢ VÀ CẤU HÌNH TRẠNG THÁI
// ======================================================

// Định dạng số tiền theo đơn vị Việt Nam Đồng
const formatMoney = (value) =>
  Number(value || 0).toLocaleString("vi-VN") + " ₫";

// Cấu hình hiển thị trạng thái chế biến của từng món
const TRANG_THAI_MON = {
  cho_che_bien: {
    label: "Chờ chế biến",
    className: "bg-amber-50 text-amber-700 border-amber-200",
    icon: FiClock,
  },
  dang_che_bien: {
    label: "Đang chế biến",
    className: "bg-blue-50 text-blue-700 border-blue-200",
    icon: FiCoffee,
  },
  hoan_thanh: {
    label: "Hoàn thành",
    className: "bg-green-50 text-green-700 border-green-200",
    icon: FiCheckCircle,
  },
  da_phuc_vu: {
    label: "Đã phục vụ",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
    icon: FiCheck,
  },
};

// ======================================================
// 3. COMPONENT CHÍNH - GỌI MÓN BẰNG MÃ QR
// ======================================================

export default function QrGoiMon() {
  // Lấy token bàn ăn từ URL
  const { token } = useParams();

  // ------------------------------------------------------
  // 3.1. STATE QUẢN LÝ TRẠNG THÁI TẢI VÀ GỬI DỮ LIỆU
  // ------------------------------------------------------

  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  // ------------------------------------------------------
  // 3.2. STATE THÔNG TIN BÀN ĂN VÀ THỰC ĐƠN
  // ------------------------------------------------------

  const [ban, setBan] = useState(null);
  const [coDonDangMo, setCoDonDangMo] = useState(false);

  const [monAn, setMonAn] = useState([]);
  const [combo, setCombo] = useState([]);

  // ------------------------------------------------------
  // 3.3. STATE QUẢN LÝ ĐƠN GỌI MÓN HIỆN TẠI
  // ------------------------------------------------------

  const [donHang, setDonHang] = useState(null);
  const [chiTietDon, setChiTietDon] = useState([]);
  const [tongTienDaGoi, setTongTienDaGoi] = useState(0);
  const [loadingDonHang, setLoadingDonHang] = useState(false);
  const [lanCapNhat, setLanCapNhat] = useState(null);

  // ------------------------------------------------------
  // 3.4. STATE TÌM KIẾM VÀ LỌC THỰC ĐƠN
  // ------------------------------------------------------

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("Tất cả");

  // ------------------------------------------------------
  // 3.5. STATE QUẢN LÝ GIỎ HÀNG
  // ------------------------------------------------------

  const [cart, setCart] = useState({});
  const [showCart, setShowCart] = useState(false);

  // Mặc định thu gọn phần món đã gọi
  const [showOrder, setShowOrder] = useState(false);

  // Lưu thông báo thành công, cảnh báo hoặc lỗi
  const [message, setMessage] = useState(null);

  // ======================================================
  // 4. QUẢN LÝ VÀ CẬP NHẬT ĐƠN HÀNG
  // ======================================================

  // ------------------------------------------------------
  // 4.1. LẤY THÔNG TIN ĐƠN HÀNG
  // ------------------------------------------------------

  const fetchOrder = async (silent = false) => {
    if (!token) return;

    try {
      // Chỉ hiển thị trạng thái tải khi người dùng chủ động cập nhật
      if (!silent) setLoadingDonHang(true);

      const response = await qrApi.getOrder(token);
      const result = response.data;

      if (!result.success) {
        throw new Error(result.message || "Không thể tải đơn hàng.");
      }

      const data = result.data || {};

      // Cập nhật thông tin đơn hàng và danh sách món đã gọi
      setDonHang(data.don_hang || null);
      setChiTietDon(Array.isArray(data.chi_tiet) ? data.chi_tiet : []);
      setTongTienDaGoi(Number(data.tong_tien || 0));
      setCoDonDangMo(Boolean(data.co_don_dang_mo));

      // Lưu thời điểm cập nhật gần nhất
      setLanCapNhat(new Date());
    } catch (error) {
      // Chỉ hiển thị lỗi khi không phải cập nhật ngầm
      if (!silent) {
        setMessage({
          type: "error",
          text:
            error.response?.data?.message ||
            error.message ||
            "Không thể tải thông tin món đã gọi.",
        });
      }
    } finally {
      if (!silent) setLoadingDonHang(false);
    }
  };

  // ======================================================
  // 5. TẢI DỮ LIỆU BAN ĐẦU VÀ TỰ ĐỘNG ĐỒNG BỘ ĐƠN HÀNG
  // ======================================================

  // ------------------------------------------------------
  // 5.1. TẢI THÔNG TIN BÀN VÀ THỰC ĐƠN
  // ------------------------------------------------------

  useEffect(() => {
    let mounted = true;

    const fetchData = async () => {
      try {
        setLoading(true);
        setMessage(null);

        // Lấy thông tin bàn, món ăn và combo theo token QR
        const response = await qrApi.getMenu(token);
        const result = response.data;

        if (!result.success) {
          throw new Error(result.message || "Không thể tải thực đơn.");
        }

        // Kiểm tra component còn tồn tại trước khi cập nhật state
        if (!mounted) return;

        setBan(result.ban);
        setCoDonDangMo(Boolean(result.co_don_dang_mo));
        setMonAn(result.data?.mon_an || []);
        setCombo(result.data?.combo || []);

        // Nếu bàn đang có đơn mở thì tải thêm thông tin đơn hàng
        if (result.co_don_dang_mo) {
          const orderResponse = await qrApi.getOrder(token);

          if (!mounted) return;

          const orderData = orderResponse.data?.data || {};

          setDonHang(orderData.don_hang || null);
          setChiTietDon(
            Array.isArray(orderData.chi_tiet)
              ? orderData.chi_tiet
              : []
          );
          setTongTienDaGoi(Number(orderData.tong_tien || 0));
          setLanCapNhat(new Date());
        }
      } catch (error) {
        if (!mounted) return;

        // Lưu thông báo lỗi khi không thể tải dữ liệu bàn
        setMessage({
          type: "error",
          text:
            error.response?.data?.message ||
            error.message ||
            "Không thể tải dữ liệu bàn.",
        });
      } finally {
        if (mounted) setLoading(false);
      }
    };

    fetchData();

    // Hủy cập nhật state khi component bị gỡ khỏi giao diện
    return () => {
      mounted = false;
    };
  }, [token]);

  // ------------------------------------------------------
  // 5.2. TỰ ĐỘNG CẬP NHẬT ĐƠN HÀNG MỖI 15 GIÂY
  // ------------------------------------------------------

  useEffect(() => {
    // Chỉ cập nhật khi có token và bàn đang có đơn mở
    if (!token || !coDonDangMo) return;

    const interval = setInterval(() => {
      fetchOrder(true);
    }, 15000);

    // Xóa bộ đếm khi component bị gỡ hoặc điều kiện thay đổi
    return () => clearInterval(interval);
  }, [token, coDonDangMo]);

  // ======================================================
  // 6. XỬ LÝ TÌM KIẾM VÀ LỌC THỰC ĐƠN
  // ======================================================

  // ------------------------------------------------------
  // 6.1. TẠO DANH SÁCH DANH MỤC
  // ------------------------------------------------------

  const categories = useMemo(() => {
    const names = [
      ...new Set(
        monAn.map((item) => item.ten_danh_muc).filter(Boolean)
      ),
    ];

    return ["Tất cả", "Combo", ...names];
  }, [monAn]);

  // ------------------------------------------------------
  // 6.2. LỌC DANH SÁCH MÓN ĂN
  // ------------------------------------------------------

  const filteredDishes = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return monAn.filter((item) => {
      // Kiểm tra món ăn có thuộc danh mục đang chọn hay không
      const matchCategory =
        category === "Tất cả" ||
        category === "Combo" ||
        item.ten_danh_muc === category;

      // Kiểm tra từ khóa trong tên món và mô tả
      const matchSearch =
        !keyword ||
        item.ten?.toLowerCase().includes(keyword) ||
        item.mo_ta?.toLowerCase().includes(keyword);

      return matchCategory && matchSearch;
    });
  }, [monAn, category, search]);

  // ------------------------------------------------------
  // 6.3. LỌC DANH SÁCH COMBO
  // ------------------------------------------------------

  const filteredCombos = useMemo(() => {
    // Chỉ hiển thị combo khi chọn Tất cả hoặc Combo
    if (category !== "Tất cả" && category !== "Combo") {
      return [];
    }

    const keyword = search.trim().toLowerCase();

    return combo.filter(
      (item) =>
        !keyword ||
        item.ten?.toLowerCase().includes(keyword) ||
        item.mo_ta?.toLowerCase().includes(keyword)
    );
  }, [combo, category, search]);

  // ======================================================
  // 7. TÍNH TOÁN DỮ LIỆU GIỎ HÀNG VÀ ĐƠN HÀNG
  // ======================================================

  // ------------------------------------------------------
  // 7.1. THỐNG KÊ GIỎ HÀNG
  // ------------------------------------------------------

  // Chuyển dữ liệu giỏ hàng từ object sang array để xử lý
  const cartItems = Object.values(cart);

  // Tổng số lượng sản phẩm đang chọn
  const totalQuantity = cartItems.reduce(
    (sum, item) => sum + item.so_luong,
    0
  );

  // Tổng tiền các món chưa gửi đến bếp
  const totalPrice = cartItems.reduce(
    (sum, item) => sum + item.so_luong * item.gia,
    0
  );

  // ------------------------------------------------------
  // 7.2. THỐNG KÊ TÌNH TRẠNG MÓN ĐÃ GỌI
  // ------------------------------------------------------

  // Tổng số phần món ăn đã được gọi
  const soLuongDaGoi = chiTietDon.reduce(
    (sum, item) => sum + Number(item.so_luong || 0),
    0
  );

  // Số dòng món đang chờ chế biến
  const soMonChoCheBien = chiTietDon.filter(
    (item) => item.trang_thai === "cho_che_bien"
  ).length;

  // Số dòng món đang được chế biến
  const soMonDangCheBien = chiTietDon.filter(
    (item) => item.trang_thai === "dang_che_bien"
  ).length;

  // Số dòng món đã hoàn thành hoặc đã phục vụ
  const soMonHoanThanh = chiTietDon.filter(
    (item) =>
      item.trang_thai === "hoan_thanh" ||
      item.trang_thai === "da_phuc_vu"
  ).length;

  // ======================================================
  // 8. CÁC HÀM XỬ LÝ GIỎ HÀNG
  // ======================================================

  // ------------------------------------------------------
  // 8.1. THÊM MÓN ĂN HOẶC COMBO VÀO GIỎ
  // ------------------------------------------------------

  const addToCart = (item, type) => {
    // Tạo khóa riêng dựa trên loại sản phẩm và ID
    const key = `${type}-${item.id}`;

    setCart((prev) => {
      const current = prev[key];

      return {
        ...prev,
        [key]: {
          key,
          id: item.id,
          type,
          ten: item.ten,
          gia: Number(item.gia || 0),
          hinh_anh: item.hinh_anh,

          // Nếu món đã tồn tại thì tăng số lượng, ngược lại mặc định là 1
          so_luong: current ? current.so_luong + 1 : 1,

          // Giữ nguyên ghi chú cũ nếu sản phẩm đã có trong giỏ
          ghi_chu: current?.ghi_chu || "",
        },
      };
    });
  };

  // ------------------------------------------------------
  // 8.2. TĂNG HOẶC GIẢM SỐ LƯỢNG SẢN PHẨM
  // ------------------------------------------------------

  const updateQuantity = (key, amount) => {
    setCart((prev) => {
      const current = prev[key];

      if (!current) return prev;

      const nextQuantity = current.so_luong + amount;

      // Xóa sản phẩm nếu số lượng sau khi cập nhật không lớn hơn 0
      if (nextQuantity <= 0) {
        const next = { ...prev };
        delete next[key];
        return next;
      }

      // Cập nhật số lượng mới của sản phẩm
      return {
        ...prev,
        [key]: {
          ...current,
          so_luong: nextQuantity,
        },
      };
    });
  };

  // ------------------------------------------------------
  // 8.3. CẬP NHẬT GHI CHÚ CHO SẢN PHẨM
  // ------------------------------------------------------

  const updateNote = (key, value) => {
    setCart((prev) => ({
      ...prev,
      [key]: {
        ...prev[key],
        ghi_chu: value,
      },
    }));
  };

  // ------------------------------------------------------
  // 8.4. XÓA SẢN PHẨM KHỎI GIỎ HÀNG
  // ------------------------------------------------------

  const removeItem = (key) => {
    setCart((prev) => {
      const next = { ...prev };

      delete next[key];

      return next;
    });
  };

  // ======================================================
  // 9. GỬI MÓN ĐẾN NHÀ BẾP
  // ======================================================

  const handleSubmit = async () => {
    // Kiểm tra bàn đã được nhân viên mở đơn hay chưa
    if (!coDonDangMo) {
      setMessage({
        type: "warning",
        text:
          "Bàn chưa có đơn gọi món. Vui lòng liên hệ nhân viên để mở bàn.",
      });

      setShowCart(false);
      return;
    }

    // Kiểm tra giỏ hàng có sản phẩm hay không
    if (cartItems.length === 0) {
      setMessage({
        type: "warning",
        text: "Vui lòng chọn ít nhất một món.",
      });

      return;
    }

    try {
      setSending(true);
      setMessage(null);

      // Chuẩn hóa dữ liệu món ăn và combo trước khi gửi API
      const payload = {
        mon_an: cartItems
          .filter((item) => item.type === "mon")
          .map((item) => ({
            mon_an_id: item.id,
            so_luong: item.so_luong,
            ghi_chu: item.ghi_chu,
          })),

        combo: cartItems
          .filter((item) => item.type === "combo")
          .map((item) => ({
            combo_id: item.id,
            so_luong: item.so_luong,
            ghi_chu: item.ghi_chu,
          })),
      };

      // Gửi danh sách món khách đã chọn đến hệ thống
      const response = await qrApi.addItems(token, payload);

      if (!response.data.success) {
        throw new Error(
          response.data.message || "Không thể gửi món."
        );
      }

      // Xóa giỏ hàng và đóng cửa sổ sau khi gửi thành công
      setCart({});
      setShowCart(false);

      // Tải lại thông tin đơn hàng để cập nhật món vừa gửi
      await fetchOrder(true);

      // Hiển thị thông báo gửi món thành công
      setMessage({
        type: "success",
        text:
          response.data.message ||
          "Đã gửi món đến bếp thành công!",
      });
    } catch (error) {
      // Hiển thị thông báo nếu quá trình gửi món gặp lỗi
      setMessage({
        type: "error",
        text:
          error.response?.data?.message ||
          error.message ||
          "Có lỗi xảy ra khi gửi món.",
      });
    } finally {
      setSending(false);
    }
  };

  // ======================================================
  // 10. HÀM HIỂN THỊ TRẠNG THÁI CHẾ BIẾN MÓN
  // ======================================================

  const renderStatus = (status) => {
    // Sử dụng cấu hình mặc định nếu trạng thái không tồn tại
    const config = TRANG_THAI_MON[status] || {
      label: status || "Chưa xác định",
      className: "bg-gray-50 text-gray-600 border-gray-200",
      icon: FiClock,
    };

    const StatusIcon = config.icon;

    return (
      <span
        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-bold ${config.className}`}
      >
        <StatusIcon size={13} />
        {config.label}
      </span>
    );
  };

  // ======================================================
  // 11. GIAO DIỆN TRẠNG THÁI TẢI VÀ LỖI DỮ LIỆU
  // ======================================================

  // ------------------------------------------------------
  // 11.1. GIAO DIỆN ĐANG TẢI DỮ LIỆU
  // ------------------------------------------------------

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f7f3ed] flex flex-col items-center justify-center">
        <div className="w-20 h-20 rounded-3xl bg-white shadow-lg flex items-center justify-center mb-5">
          <FiLoader className="animate-spin text-3xl text-[#a67c52]" />
        </div>

        <h2 className="font-extrabold text-2xl text-[#5c4033]">
          CƠM VIỆT
        </h2>

        <p className="text-sm text-[#9a8878] mt-2">
          Đang chuẩn bị thực đơn...
        </p>
      </div>
    );
  }

  // ------------------------------------------------------
  // 11.2. GIAO DIỆN KHÔNG TÌM THẤY BÀN
  // ------------------------------------------------------

  if (!ban) {
    return (
      <div className="min-h-screen bg-[#f7f3ed] flex items-center justify-center p-5">
        <div className="bg-white rounded-3xl p-8 text-center max-w-sm w-full shadow-xl border border-[#eee4d8]">
          <div className="w-16 h-16 rounded-2xl bg-red-50 flex items-center justify-center mx-auto mb-5">
            <FiAlertCircle className="text-3xl text-red-500" />
          </div>

          <h2 className="text-xl font-bold text-[#5c4033]">
            Không tìm thấy bàn
          </h2>

          <p className="text-sm text-gray-500 mt-2">
            {message?.text ||
              "Mã QR không hợp lệ hoặc đã bị thay đổi."}
          </p>
        </div>
      </div>
    );
  }

  // ======================================================
  // 12. COMPONENT HIỂN THỊ THẺ MÓN ĂN VÀ COMBO
  // ======================================================

  const renderFoodCard = (item, type) => (
    <article
      key={`${type}-${item.id}`}
      className="group bg-white rounded-3xl overflow-hidden border border-[#eee5da] shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
    >
      {/* Hình ảnh món ăn hoặc hình ảnh mặc định */}
      <div className="relative h-52 sm:h-56 bg-[#eee5da] overflow-hidden">
        {item.hinh_anh ? (
          <img
            src={item.hinh_anh}
            alt={item.ten}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-[#b6a28d]">
            <FiCoffee className="text-5xl mb-2" />
            <span className="text-xs">Cơm Việt</span>
          </div>
        )}

        {/* Lớp phủ giúp nội dung trên hình ảnh dễ nhìn hơn */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent pointer-events-none" />

        {/* Nhãn danh mục hoặc loại combo */}
        <span className="absolute top-4 left-4 bg-white/95 text-[#76513b] text-xs font-bold px-3 py-2 rounded-full shadow">
          {type === "combo"
            ? "✦ Combo tiết kiệm"
            : item.ten_danh_muc || "Món ăn"}
        </span>

        {/* Hiển thị số lượng nếu sản phẩm đã được thêm vào giỏ */}
        {cart[`${type}-${item.id}`] && (
          <span className="absolute top-4 right-4 bg-[#5c4033] text-white min-w-8 h-8 px-2 rounded-full flex items-center justify-center text-sm font-bold shadow-lg">
            {cart[`${type}-${item.id}`].so_luong}
          </span>
        )}

        {/* Thông tin thương hiệu trên hình ảnh */}
        <div className="absolute bottom-4 left-4 text-white">
          <p className="text-xs font-medium text-white/80">
            CƠM VIỆT
          </p>
          <p className="font-bold text-lg">Đậm vị cơm nhà</p>
        </div>
      </div>

      {/* Thông tin và thao tác chọn sản phẩm */}
      <div className="p-5">
        <h3 className="font-extrabold text-[#50372b] text-lg line-clamp-1">
          {item.ten}
        </h3>

        <p className="text-sm text-[#968779] mt-2 leading-6 line-clamp-2 min-h-12">
          {item.mo_ta ||
            "Hương vị thơm ngon, chuẩn vị bữa cơm Việt."}
        </p>

        {/* Danh sách món ăn thành phần của combo */}
        {type === "combo" && item.mon_an?.length > 0 && (
          <div className="mt-4 p-3 rounded-2xl bg-[#faf6ef] border border-[#eee5da]">
            <p className="text-xs font-extrabold text-[#9b7957] mb-2 flex items-center gap-2">
              <FiPackage />
              COMBO BAO GỒM
            </p>

            <div className="space-y-1.5">
              {item.mon_an.slice(0, 3).map((dish, index) => (
                <p
                  key={`${dish.mon_an_id}-${index}`}
                  className="text-xs text-[#8d8073] flex items-center gap-2"
                >
                  <FiCheck className="text-green-600 shrink-0" />
                  {dish.ten_mon} × {dish.so_luong}
                </p>
              ))}

              {/* Thông báo số món còn lại nếu combo có hơn 3 món */}
              {item.mon_an.length > 3 && (
                <p className="text-xs text-[#a67c52] pl-5">
                  Và {item.mon_an.length - 3} món khác
                </p>
              )}
            </div>
          </div>
        )}

        {/* Giá bán và nút thêm vào giỏ hàng */}
        <div className="flex items-center justify-between gap-3 mt-5 pt-4 border-t border-dashed border-[#eadfd2]">
          <div>
            <p className="text-xs text-[#a99a8b]">
              {type === "combo" ? "Giá combo" : "Giá món"}
            </p>

            <p className="text-xl font-extrabold text-[#a66b32] mt-1">
              {formatMoney(item.gia)}
            </p>
          </div>

          <button
            onClick={() => addToCart(item, type)}
            className="flex items-center gap-2 bg-[#5c4033] hover:bg-[#765442] active:scale-95 text-white px-4 py-3 rounded-xl text-sm font-bold transition shadow-md shadow-[#5c4033]/10"
          >
            <FiPlus />
            Chọn món
          </button>
        </div>
      </div>
    </article>
  );

  // ======================================================
  // 13. GIAO DIỆN CHÍNH CỦA TRANG GỌI MÓN QR
  // ======================================================

  return (
    <div className="min-h-screen bg-[#f8f5ef] pb-28">
      {/* ================================= */}
      {/* 13.1. HEADER THƯƠNG HIỆU VÀ THÔNG TIN BÀN */}
      {/* ================================= */}

      <header className="relative bg-[#493126] text-white overflow-hidden">
        <div className="absolute -right-20 -top-32 w-96 h-96 rounded-full border border-white/10" />
        <div className="absolute -right-5 -top-20 w-72 h-72 rounded-full border border-white/10" />
        <div className="absolute right-20 bottom-[-100px] w-64 h-64 rounded-full bg-[#c8a97e]/10 blur-3xl" />

        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-11 relative">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-[#d9bd96] text-xs tracking-[0.3em] font-bold">
                <span className="w-8 h-px bg-[#c8a97e]" />
                NHÀ HÀNG VIỆT NAM
              </div>

              <h1 className="text-4xl sm:text-5xl font-black tracking-wider mt-3">
                CƠM VIỆT
              </h1>

              <p className="text-[#e2d2c1] text-sm sm:text-base mt-2">
                Trọn vị cơm nhà, ấm lòng thực khách
              </p>
            </div>

            {/* Mã bàn đang truy cập bằng QR */}
            <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl border border-[#c8a97e]/50 bg-white/10 backdrop-blur-sm flex flex-col items-center justify-center shrink-0 shadow-xl">
              <span className="text-[10px] tracking-[0.25em] text-[#e4cda9] font-bold">
                BÀN
              </span>

              <span className="text-3xl sm:text-4xl font-black mt-1">
                {ban.ma_ban}
              </span>

              <span className="w-8 h-0.5 bg-[#c8a97e] mt-2 rounded-full" />
            </div>
          </div>

          {/* Khu vực và sức chứa của bàn */}
          <div className="flex flex-wrap gap-3 mt-7">
            <span className="flex items-center gap-2 bg-white/10 border border-white/10 rounded-full px-4 py-2 text-sm text-[#f0e5d8]">
              <FiMapPin className="text-[#d8b98d]" />
              {ban.ten_khu_vuc}
            </span>

            <span className="flex items-center gap-2 bg-white/10 border border-white/10 rounded-full px-4 py-2 text-sm text-[#f0e5d8]">
              <FiUsers className="text-[#d8b98d]" />
              Sức chứa {ban.suc_chua} người
            </span>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-7">
        {/* ================================= */}
        {/* 13.2. THÔNG BÁO TRẠNG THÁI BÀN */}
        {/* ================================= */}

        <div
          className={`rounded-2xl p-4 sm:p-5 flex items-start gap-4 mb-5 border shadow-sm ${
            coDonDangMo
              ? "bg-[#eff6ed] border-[#d7e8d3]"
              : "bg-[#fff7e9] border-[#f0dfbd]"
          }`}
        >
          <div
            className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
              coDonDangMo
                ? "bg-white text-green-700"
                : "bg-white text-amber-600"
            }`}
          >
            {coDonDangMo ? (
              <FiCheckCircle className="text-2xl" />
            ) : (
              <FiAlertCircle className="text-2xl" />
            )}
          </div>

          <div className="flex-1">
            <p
              className={`font-extrabold ${
                coDonDangMo ? "text-green-800" : "text-amber-800"
              }`}
            >
              {coDonDangMo
                ? "Bàn đang phục vụ"
                : "Bàn chưa được mở đơn"}
            </p>

            <p className="text-xs sm:text-sm text-[#82776b] mt-1 leading-6">
              {coDonDangMo
                ? "Mời bạn lựa chọn món ăn. Yêu cầu sẽ được chuyển đến nhân viên và nhà bếp."
                : "Bạn có thể xem thực đơn và chọn món. Vui lòng liên hệ nhân viên để mở đơn trước khi gửi món."}
            </p>
          </div>
        </div>

        {/* ================================= */}
        {/* 13.3. HIỂN THỊ THÔNG BÁO HỆ THỐNG */}
        {/* ================================= */}

        {message && (
          <div
            className={`rounded-2xl p-4 mb-5 flex items-start gap-3 border shadow-sm ${
              message.type === "success"
                ? "bg-green-50 text-green-800 border-green-200"
                : message.type === "warning"
                ? "bg-amber-50 text-amber-800 border-amber-200"
                : "bg-red-50 text-red-700 border-red-200"
            }`}
          >
            {message.type === "success" ? (
              <FiCheckCircle className="mt-0.5 shrink-0 text-lg" />
            ) : (
              <FiAlertCircle className="mt-0.5 shrink-0 text-lg" />
            )}

            <p className="text-sm flex-1 leading-6">
              {message.text}
            </p>

            {/* Đóng thông báo */}
            <button
              onClick={() => setMessage(null)}
              className="opacity-60 hover:opacity-100"
            >
              <FiX />
            </button>
          </div>
        )}

        {/* ================================= */}
        {/* 13.4. DANH SÁCH MÓN ĐÃ GỌI */}
        {/* ================================= */}

        {coDonDangMo && (
          <section className="mb-7 bg-white rounded-2xl border border-[#eee5da] shadow-sm overflow-hidden">
            {/* Nút mở rộng hoặc thu gọn thông tin đơn hàng */}
            <button
              type="button"
              onClick={() => setShowOrder((prev) => !prev)}
              className="w-full px-4 sm:px-5 py-4 flex items-center justify-between gap-3 hover:bg-[#faf7f2] transition"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-[#f5eee5] text-[#9b7957] flex items-center justify-center shrink-0">
                  <FiClipboard className="text-xl" />
                </div>

                <div className="text-left min-w-0">
                  <h2 className="font-extrabold text-[#50372b]">
                    Món đã gọi
                  </h2>

                  <p className="text-xs text-[#a18f7c] mt-1">
                    {soLuongDaGoi} phần · {formatMoney(tongTienDaGoi)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="text-xs font-bold text-[#a67c52]">
                  {showOrder ? "Thu gọn" : "Xem món"}
                </span>

                <FiChevronRight
                  className={`text-[#a67c52] transition-transform duration-300 ${
                    showOrder ? "rotate-90" : ""
                  }`}
                />
              </div>
            </button>

            {/* Nội dung chi tiết đơn hàng khi được mở rộng */}
            {showOrder && (
              <div className="border-t border-[#eee5da]">
                {/* Thông tin mã đơn và thời gian cập nhật */}
                <div className="px-4 py-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-[#806b59]">
                      {donHang?.ma_don
                        ? `Mã đơn: ${donHang.ma_don}`
                        : "Theo dõi trạng thái món"}
                    </p>

                    {lanCapNhat && (
                      <p className="text-[10px] text-[#a18f7c] mt-1">
                        Cập nhật lúc:{" "}
                        {lanCapNhat.toLocaleTimeString("vi-VN")}
                      </p>
                    )}
                  </div>

                  {/* Nút tải lại trạng thái đơn hàng */}
                  <button
                    type="button"
                    onClick={() => fetchOrder(false)}
                    disabled={loadingDonHang}
                    className="w-9 h-9 rounded-xl bg-[#f7f1e9] text-[#8b6847] hover:bg-[#efe4d7] flex items-center justify-center disabled:opacity-50 transition"
                    title="Cập nhật đơn hàng"
                  >
                    <FiRefreshCw
                      className={
                        loadingDonHang ? "animate-spin" : ""
                      }
                    />
                  </button>
                </div>

                {/* Thống kê số món theo trạng thái chế biến */}
                <div className="grid grid-cols-3 gap-2 px-4 pb-4">
                  <div className="rounded-xl bg-amber-50 border border-amber-100 p-3 text-center">
                    <p className="text-xl font-black text-amber-700">
                      {soMonChoCheBien}
                    </p>
                    <p className="text-[10px] text-amber-700 font-semibold">
                      Chờ chế biến
                    </p>
                  </div>

                  <div className="rounded-xl bg-blue-50 border border-blue-100 p-3 text-center">
                    <p className="text-xl font-black text-blue-700">
                      {soMonDangCheBien}
                    </p>
                    <p className="text-[10px] text-blue-700 font-semibold">
                      Đang chế biến
                    </p>
                  </div>

                  <div className="rounded-xl bg-green-50 border border-green-100 p-3 text-center">
                    <p className="text-xl font-black text-green-700">
                      {soMonHoanThanh}
                    </p>
                    <p className="text-[10px] text-green-700 font-semibold">
                      Hoàn tất
                    </p>
                  </div>
                </div>

                {/* Danh sách chi tiết các món đã gọi */}
                <div className="px-4 pb-4 space-y-3">
                  {loadingDonHang && chiTietDon.length === 0 ? (
                    // Trạng thái đang tải danh sách món
                    <div className="py-6 text-center text-[#a18f7c]">
                      <FiLoader className="animate-spin text-xl mx-auto mb-2" />
                      <p className="text-xs">
                        Đang tải món đã gọi...
                      </p>
                    </div>
                  ) : chiTietDon.length === 0 ? (
                    // Hiển thị khi đơn hàng chưa có món
                    <div className="py-6 text-center bg-[#faf7f2] rounded-xl">
                      <FiShoppingBag className="text-2xl text-[#b49a7e] mx-auto mb-2" />

                      <p className="text-sm font-bold text-[#50372b]">
                        Chưa có món nào được gọi
                      </p>

                      <p className="text-xs text-[#a18f7c] mt-1">
                        Hãy chọn món bên dưới để gửi đến nhà bếp.
                      </p>
                    </div>
                  ) : (
                    // Hiển thị từng món trong đơn hàng
                    chiTietDon.map((item) => (
                      <div
                        key={item.id}
                        className="bg-[#fffdf9] rounded-xl border border-[#eee5da] p-3 flex justify-between gap-3"
                      >
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-extrabold text-sm text-[#50372b]">
                              {item.ten_mon ||
                                item.ten_combo ||
                                "Món ăn"}
                            </h3>

                            {/* Đánh dấu sản phẩm thuộc loại combo */}
                            {item.combo_id && (
                              <span className="text-[10px] font-bold px-2 py-1 rounded-full bg-[#f5eee5] text-[#9b7957]">
                                COMBO
                              </span>
                            )}
                          </div>

                          <p className="text-xs text-[#a18f7c] mt-2">
                            {item.so_luong} phần ×{" "}
                            {formatMoney(item.don_gia)}
                          </p>

                          {/* Tên combo chứa món ăn nếu có */}
                          {item.ten_combo && (
                            <p className="text-xs text-[#a67c52] mt-1 font-semibold">
                              Thuộc {item.ten_combo}
                            </p>
                          )}

                          {/* Ghi chú của món đã gọi */}
                          {item.ghi_chu && (
                            <p className="text-xs text-[#8f8173] mt-2 italic">
                              Ghi chú: {item.ghi_chu}
                            </p>
                          )}

                          {/* Trạng thái chế biến hiện tại */}
                          <div className="mt-3">
                            {renderStatus(item.trang_thai)}
                          </div>
                        </div>

                        {/* Thành tiền của từng món */}
                        <div className="text-right shrink-0">
                          <p className="text-[10px] text-[#a18f7c]">
                            Thành tiền
                          </p>

                          <p className="font-black text-sm text-[#50372b] mt-1">
                            {formatMoney(item.thanh_tien)}
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Tổng tiền các món đã được gọi */}
                <div className="bg-[#faf6ef] border-t border-[#eee5da] px-4 py-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-[#806b59]">
                        Tổng tiền món đã gọi
                      </p>

                      <p className="text-xs text-[#a18f7c] mt-1">
                        {soLuongDaGoi} phần đã gọi
                      </p>
                    </div>

                    <p className="text-xl font-black text-[#a66b32]">
                      {formatMoney(tongTienDaGoi)}
                    </p>
                  </div>

                  <p className="text-[10px] text-[#a18f7c] mt-3 leading-5">
                    Tổng tiền món đã gọi trong đơn đang mở, chưa bao gồm
                    VAT, giảm giá hoặc phụ phí.
                  </p>
                </div>
              </div>
            )}
          </section>
        )}

        {/* ================================= */}
        {/* 13.5. TIÊU ĐỀ THỰC ĐƠN */}
        {/* ================================= */}

        <div className="mb-6">
          <p className="text-xs tracking-[0.25em] font-extrabold text-[#a67c52]">
            KHÁM PHÁ HƯƠNG VỊ
          </p>

          <h2 className="text-3xl sm:text-4xl font-black text-[#50372b] mt-2">
            Thực đơn hôm nay
          </h2>

          <p className="text-sm text-[#968779] mt-2">
            Những món ngon được chuẩn bị dành riêng cho bạn
          </p>
        </div>

        {/* ================================= */}
        {/* 13.6. Ô TÌM KIẾM MÓN ĂN VÀ COMBO */}
        {/* ================================= */}

        <div className="relative mb-5">
          <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-[#a99785] text-lg" />

          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Bạn muốn thưởng thức món gì?"
            className="w-full bg-white border border-[#e9dfd3] rounded-2xl py-4 pl-12 pr-4 text-sm text-[#50372b] placeholder:text-[#b3a79a] outline-none focus:border-[#b18a61] focus:ring-4 focus:ring-[#c8a97e]/15 transition shadow-sm"
          />
        </div>

        {/* ================================= */}
        {/* 13.7. DANH SÁCH DANH MỤC THỰC ĐƠN */}
        {/* ================================= */}

        <div className="flex gap-2 overflow-x-auto pb-3 mb-7 scrollbar-hide">
          {categories.map((item) => (
            <button
              key={item}
              onClick={() => setCategory(item)}
              className={`shrink-0 px-5 py-3 rounded-full text-sm font-bold transition ${
                category === item
                  ? "bg-[#5c4033] text-white shadow-lg shadow-[#5c4033]/15"
                  : "bg-white text-[#806b59] border border-[#e9dfd3] hover:bg-[#efe6db]"
              }`}
            >
              {item}
            </button>
          ))}
        </div>

        {/* ================================= */}
        {/* 13.8. DANH SÁCH COMBO */}
        {/* ================================= */}

        {filteredCombos.length > 0 && (
          <section className="mb-10">
            <div className="flex items-end justify-between mb-5">
              <div>
                <div className="flex items-center gap-2 text-[#a67c52] text-xs font-extrabold tracking-widest">
                  <FiGrid />
                  LỰA CHỌN TIẾT KIỆM
                </div>

                <h2 className="text-2xl font-black text-[#50372b] mt-2">
                  Combo hấp dẫn
                </h2>
              </div>

              <span className="text-xs font-semibold text-[#a18f7c]">
                {filteredCombos.length} combo
              </span>
            </div>

            {/* Hiển thị các combo theo dạng lưới */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredCombos.map((item) =>
                renderFoodCard(item, "combo")
              )}
            </div>
          </section>
        )}

        {/* ================================= */}
        {/* 13.9. DANH SÁCH MÓN ĂN */}
        {/* ================================= */}

        {filteredDishes.length > 0 && (
          <section>
            <div className="flex items-end justify-between mb-5">
              <div>
                <div className="flex items-center gap-2 text-[#a67c52] text-xs font-extrabold tracking-widest">
                  <FiCoffee />
                  HƯƠNG VỊ CƠM NHÀ
                </div>

                <h2 className="text-2xl font-black text-[#50372b] mt-2">
                  Món ăn
                </h2>
              </div>

              <span className="text-xs font-semibold text-[#a18f7c]">
                {filteredDishes.length} món
              </span>
            </div>

            {/* Hiển thị các món ăn theo dạng lưới */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredDishes.map((item) =>
                renderFoodCard(item, "mon")
              )}
            </div>
          </section>
        )}

        {/* ================================= */}
        {/* 13.10. THÔNG BÁO KHÔNG CÓ KẾT QUẢ TÌM KIẾM */}
        {/* ================================= */}

        {filteredDishes.length === 0 &&
          filteredCombos.length === 0 && (
            <div className="bg-white rounded-3xl border border-[#eee5da] p-10 text-center shadow-sm">
              <div className="w-16 h-16 rounded-2xl bg-[#f7f1e9] flex items-center justify-center mx-auto mb-4">
                <FiSearch className="text-2xl text-[#a67c52]" />
              </div>

              <h3 className="font-extrabold text-[#50372b]">
                Không tìm thấy món ăn
              </h3>

              <p className="text-sm text-[#a18f7c] mt-2">
                Hãy thử từ khóa hoặc danh mục khác nhé.
              </p>

              {/* Xóa bộ lọc để hiển thị lại toàn bộ thực đơn */}
              <button
                onClick={() => {
                  setSearch("");
                  setCategory("Tất cả");
                }}
                className="mt-5 text-sm font-bold text-[#a67c52] hover:underline"
              >
                Xem toàn bộ thực đơn
              </button>
            </div>
          )}
      </main>

      {/* ================================= */}
      {/* 13.11. THANH TÓM TẮT GIỎ HÀNG CỐ ĐỊNH */}
      {/* ================================= */}

      <div className="fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-xl border-t border-[#e9dfd3] shadow-[0_-5px_25px_rgba(70,45,25,0.08)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          {/* Tổng tiền và số lượng sản phẩm đang chọn */}
          <div className="min-w-0">
            <p className="text-xs text-[#a18f7c]">
              Tạm tính món chưa gửi
            </p>

            <p className="font-black text-[#50372b] text-xl">
              {formatMoney(totalPrice)}
            </p>

            <p className="text-[11px] text-[#a18f7c]">
              {totalQuantity} sản phẩm đã chọn
            </p>
          </div>

          {/* Nút mở cửa sổ giỏ hàng */}
          <button
            onClick={() => setShowCart(true)}
            className="relative flex items-center justify-center gap-2 bg-[#5c4033] hover:bg-[#765442] active:scale-95 text-white rounded-2xl px-5 py-3.5 font-bold text-sm transition shadow-lg shadow-[#5c4033]/15"
          >
            <FiShoppingBag className="text-lg" />
            Xem giỏ hàng

            {/* Hiển thị số lượng sản phẩm đã chọn */}
            {totalQuantity > 0 && (
              <span className="bg-[#d8b98d] text-[#50372b] rounded-full min-w-6 h-6 px-1 flex items-center justify-center text-xs font-black">
                {totalQuantity}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* ================================= */}
      {/* 13.12. CỬA SỔ GIỎ HÀNG */}
      {/* ================================= */}

      {showCart && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center sm:justify-center sm:p-5">
          {/* Lớp nền mờ, nhấn vào để đóng giỏ hàng */}
          <button
            aria-label="Đóng giỏ hàng"
            className="absolute inset-0 bg-[#24170f]/60 backdrop-blur-sm"
            onClick={() => setShowCart(false)}
          />

          <div className="relative bg-[#fffdf9] w-full sm:max-w-xl max-h-[94vh] sm:max-h-[88vh] rounded-t-3xl sm:rounded-3xl overflow-hidden flex flex-col shadow-2xl animate-in slide-in-from-bottom duration-300">
            {/* ---------------------------------- */}
            {/* HEADER GIỎ HÀNG */}
            {/* ---------------------------------- */}

            <div className="bg-[#51382c] text-white px-5 py-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] tracking-[0.25em] text-[#d9bd96] font-bold">
                    CƠM VIỆT
                  </p>

                  <h2 className="text-xl font-black mt-1">
                    Giỏ hàng của bạn
                  </h2>

                  <p className="text-xs text-[#e2d2c1] mt-1">
                    Bàn {ban.ma_ban} · {totalQuantity} sản phẩm
                  </p>
                </div>

                {/* Nút đóng cửa sổ giỏ hàng */}
                <button
                  onClick={() => setShowCart(false)}
                  className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center transition"
                >
                  <FiX className="text-xl" />
                </button>
              </div>
            </div>

            {/* ---------------------------------- */}
            {/* DANH SÁCH SẢN PHẨM TRONG GIỎ HÀNG */}
            {/* ---------------------------------- */}

            <div className="flex-1 overflow-y-auto p-4 sm:p-5">
              {cartItems.length === 0 ? (
                // Giao diện khi giỏ hàng chưa có sản phẩm
                <div className="text-center py-12">
                  <div className="w-20 h-20 bg-[#f5eee5] rounded-3xl flex items-center justify-center mx-auto mb-4">
                    <FiShoppingBag className="text-3xl text-[#b49a7e]" />
                  </div>

                  <h3 className="font-bold text-[#50372b]">
                    Giỏ hàng đang trống
                  </h3>

                  <p className="text-sm text-[#a18f7c] mt-2">
                    Hãy chọn món ngon từ thực đơn nhé.
                  </p>

                  <button
                    onClick={() => setShowCart(false)}
                    className="mt-5 text-sm font-bold text-[#a67c52] flex items-center gap-2 mx-auto"
                  >
                    Tiếp tục chọn món <FiArrowRight />
                  </button>
                </div>
              ) : (
                // Hiển thị thông tin từng sản phẩm trong giỏ
                <div className="space-y-4">
                  {cartItems.map((item) => (
                    <div
                      key={item.key}
                      className="bg-white border border-[#eee5da] rounded-2xl p-3 sm:p-4 shadow-sm"
                    >
                      <div className="flex gap-3">
                        {/* Hình ảnh sản phẩm */}
                        <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl overflow-hidden bg-[#f1e9df] shrink-0">
                          {item.hinh_anh ? (
                            <img
                              src={item.hinh_anh}
                              alt={item.ten}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-[#b49a7e]">
                              <FiCoffee className="text-2xl" />
                            </div>
                          )}
                        </div>

                        {/* Thông tin và thao tác sản phẩm */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              {/* Phân biệt món ăn và combo */}
                              <span className="text-[10px] font-bold tracking-wider text-[#a67c52]">
                                {item.type === "combo"
                                  ? "COMBO"
                                  : "MÓN ĂN"}
                              </span>

                              <h3 className="font-extrabold text-[#50372b] text-sm sm:text-base line-clamp-2 mt-1">
                                {item.ten}
                              </h3>
                            </div>

                            {/* Xóa sản phẩm khỏi giỏ hàng */}
                            <button
                              onClick={() => removeItem(item.key)}
                              className="text-[#b3a394] hover:text-red-500 p-1"
                              aria-label="Xóa món"
                            >
                              <FiTrash2 />
                            </button>
                          </div>

                          {/* Đơn giá sản phẩm */}
                          <p className="font-black text-[#a66b32] mt-2 text-sm">
                            {formatMoney(item.gia)}
                          </p>

                          {/* Điều chỉnh số lượng sản phẩm */}
                          <div className="flex items-center gap-3 mt-3">
                            <button
                              onClick={() =>
                                updateQuantity(item.key, -1)
                              }
                              className="w-8 h-8 rounded-lg bg-[#f5f0e9] text-[#5c4033] flex items-center justify-center hover:bg-[#eaddcc] transition"
                            >
                              <FiMinus />
                            </button>

                            <span className="font-black text-sm text-[#50372b] min-w-4 text-center">
                              {item.so_luong}
                            </span>

                            <button
                              onClick={() =>
                                updateQuantity(item.key, 1)
                              }
                              className="w-8 h-8 rounded-lg bg-[#f5f0e9] text-[#5c4033] flex items-center justify-center hover:bg-[#eaddcc] transition"
                            >
                              <FiPlus />
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Nhập ghi chú riêng cho từng sản phẩm */}
                      <input
                        value={item.ghi_chu}
                        onChange={(e) =>
                          updateNote(item.key, e.target.value)
                        }
                        placeholder="Ghi chú: ít cay, không hành..."
                        className="w-full mt-4 bg-[#faf7f2] border border-[#eee5da] rounded-xl px-3 py-3 text-xs sm:text-sm outline-none focus:border-[#b18a61] transition"
                      />

                      {/* Thành tiền theo số lượng đã chọn */}
                      <div className="flex justify-between items-center mt-3 pt-3 border-t border-dashed border-[#eee5da]">
                        <span className="text-xs text-[#a18f7c]">
                          Thành tiền
                        </span>

                        <strong className="text-sm text-[#50372b]">
                          {formatMoney(item.gia * item.so_luong)}
                        </strong>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* ---------------------------------- */}
            {/* FOOTER GIỎ HÀNG VÀ GỬI MÓN */}
            {/* ---------------------------------- */}

            <div className="bg-white border-t border-[#eee5da] p-4 sm:p-5">
              {/* Tổng tiền và số lượng sản phẩm */}
              <div className="flex justify-between items-center mb-4">
                <div>
                  <p className="text-sm font-bold text-[#8f8173]">
                    Tổng tạm tính
                  </p>

                  <p className="text-xs text-[#b0a295] mt-1">
                    {totalQuantity} sản phẩm
                  </p>
                </div>

                <strong className="text-2xl font-black text-[#a66b32]">
                  {formatMoney(totalPrice)}
                </strong>
              </div>

              {/* Cảnh báo khi bàn chưa được nhân viên mở đơn */}
              {!coDonDangMo && (
                <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-xl p-3 text-xs mb-3 flex gap-2">
                  <FiAlertCircle className="shrink-0 mt-0.5" />
                  Bàn chưa có đơn đang mở. Vui lòng liên hệ nhân viên
                  trước khi gửi món.
                </div>
              )}

              {/* Nút gửi danh sách món đến nhà bếp */}
              <button
                onClick={handleSubmit}
                disabled={
                  sending ||
                  cartItems.length === 0 ||
                  !coDonDangMo
                }
                className="w-full rounded-2xl py-4 font-extrabold text-white bg-[#5c4033] hover:bg-[#765442] disabled:bg-[#c9c2bb] disabled:cursor-not-allowed flex items-center justify-center gap-2 transition shadow-lg shadow-[#5c4033]/10"
              >
                {sending ? (
                  // Hiển thị trạng thái khi đang gửi dữ liệu
                  <>
                    <FiLoader className="animate-spin" />
                    Đang gửi món...
                  </>
                ) : (
                  // Hiển thị nút gửi món khi hệ thống sẵn sàng
                  <>
                    <FiShoppingBag />
                    Gửi món đến bếp
                    <FiChevronRight />
                  </>
                )}
              </button>

              <p className="text-[10px] text-center text-[#b0a295] mt-3">
                Vui lòng kiểm tra món ăn và số lượng trước khi gửi
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}