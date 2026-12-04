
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
} from "react-icons/fi";

import qrApi from "../../services/qrApi";

const formatMoney = (value) =>
  Number(value || 0).toLocaleString("vi-VN") + " ₫";

const TRANG_THAI_MON = {
  cho_che_bien: {
    label: "Chờ chế biến",
    className: "bg-amber-50 text-amber-700 border-amber-200",
  },
  dang_che_bien: {
    label: "Đang chế biến",
    className: "bg-blue-50 text-blue-700 border-blue-200",
  },
  hoan_thanh: {
    label: "Hoàn thành",
    className: "bg-green-50 text-green-700 border-green-200",
  },
};

export default function QrGoiMon() {
  const { token } = useParams();

  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  const [ban, setBan] = useState(null);
  const [coDonDangMo, setCoDonDangMo] = useState(false);

  const [monAn, setMonAn] = useState([]);
  const [combo, setCombo] = useState([]);

  // Đơn hàng hiện tại
  const [donHang, setDonHang] = useState(null);
  const [chiTietDon, setChiTietDon] = useState([]);
  const [tongTienDaGoi, setTongTienDaGoi] = useState(0);
  const [loadingDonHang, setLoadingDonHang] = useState(false);
  const [lanCapNhat, setLanCapNhat] = useState(null);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("Tất cả");

  // Giỏ hàng mới, chưa gửi bếp
  const [cart, setCart] = useState({});
  const [showCart, setShowCart] = useState(false);

  const [message, setMessage] = useState(null);

  // =====================================================
  // LẤY ĐƠN HÀNG ĐANG MỞ
  // =====================================================

  const fetchOrder = async (silent = false) => {
    if (!token) return;

    try {
      if (!silent) setLoadingDonHang(true);

      const response = await qrApi.getOrder(token);
      const result = response.data;

      if (!result.success) {
        throw new Error(
          result.message || "Không thể tải đơn hàng."
        );
      }

      const data = result.data || {};

      setDonHang(data.don_hang || null);
      setChiTietDon(
        Array.isArray(data.chi_tiet) ? data.chi_tiet : []
      );
      setTongTienDaGoi(Number(data.tong_tien || 0));

      setCoDonDangMo(Boolean(data.co_don_dang_mo));
      setLanCapNhat(new Date());
    } catch (error) {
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

  // =====================================================
  // TẢI THỰC ĐƠN VÀ THÔNG TIN BÀN
  // =====================================================

  useEffect(() => {
    let mounted = true;

    const fetchData = async () => {
      try {
        setLoading(true);
        setMessage(null);

        const response = await qrApi.getMenu(token);
        const result = response.data;

        if (!result.success) {
          throw new Error(
            result.message || "Không thể tải thực đơn."
          );
        }

        if (!mounted) return;

        setBan(result.ban);
        setCoDonDangMo(Boolean(result.co_don_dang_mo));
        setMonAn(result.data?.mon_an || []);
        setCombo(result.data?.combo || []);

        // Lấy danh sách món đã gọi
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
          setTongTienDaGoi(
            Number(orderData.tong_tien || 0)
          );
          setLanCapNhat(new Date());
        }
      } catch (error) {
        if (!mounted) return;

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

    return () => {
      mounted = false;
    };
  }, [token]);

  // =====================================================
  // TỰ ĐỘNG CẬP NHẬT TRẠNG THÁI MÓN MỖI 15 GIÂY
  // =====================================================

  useEffect(() => {
    if (!token || !coDonDangMo) return;

    const interval = setInterval(() => {
      fetchOrder(true);
    }, 15000);

    return () => clearInterval(interval);
  }, [token, coDonDangMo]);

  // =====================================================
  // DANH MỤC
  // =====================================================

  const categories = useMemo(() => {
    const names = [
      ...new Set(
        monAn.map((item) => item.ten_danh_muc).filter(Boolean)
      ),
    ];

    return ["Tất cả", "Combo", ...names];
  }, [monAn]);

  // =====================================================
  // LỌC MÓN ĂN
  // =====================================================

  const filteredDishes = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return monAn.filter((item) => {
      const matchCategory =
        category === "Tất cả" ||
        category === "Combo" ||
        item.ten_danh_muc === category;

      const matchSearch =
        !keyword ||
        item.ten?.toLowerCase().includes(keyword) ||
        item.mo_ta?.toLowerCase().includes(keyword);

      return matchCategory && matchSearch;
    });
  }, [monAn, category, search]);

  // =====================================================
  // LỌC COMBO
  // =====================================================

  const filteredCombos = useMemo(() => {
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

  // =====================================================
  // GIỎ HÀNG CHƯA GỬI
  // =====================================================

  const cartItems = Object.values(cart);

  const totalQuantity = cartItems.reduce(
    (sum, item) => sum + item.so_luong,
    0
  );

  const totalPrice = cartItems.reduce(
    (sum, item) => sum + item.so_luong * item.gia,
    0
  );

  // =====================================================
  // THỐNG KÊ ĐƠN ĐÃ GỌI
  // =====================================================

  const soLuongDaGoi = chiTietDon.reduce(
    (sum, item) => sum + Number(item.so_luong || 0),
    0
  );

  const soMonChoCheBien = chiTietDon.filter(
    (item) => item.trang_thai === "cho_che_bien"
  ).length;

  const soMonDangCheBien = chiTietDon.filter(
    (item) => item.trang_thai === "dang_che_bien"
  ).length;

  const soMonHoanThanh = chiTietDon.filter(
    (item) => item.trang_thai === "hoan_thanh"
  ).length;

  // =====================================================
  // THÊM VÀO GIỎ
  // =====================================================

  const addToCart = (item, type) => {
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
          gia: Number(item.gia),
          hinh_anh: item.hinh_anh,
          so_luong: current ? current.so_luong + 1 : 1,
          ghi_chu: current?.ghi_chu || "",
        },
      };
    });
  };

  // =====================================================
  // CẬP NHẬT SỐ LƯỢNG GIỎ HÀNG
  // =====================================================

  const updateQuantity = (key, amount) => {
    setCart((prev) => {
      const current = prev[key];

      if (!current) return prev;

      const nextQuantity = current.so_luong + amount;

      if (nextQuantity <= 0) {
        const next = { ...prev };
        delete next[key];
        return next;
      }

      return {
        ...prev,
        [key]: {
          ...current,
          so_luong: nextQuantity,
        },
      };
    });
  };

  // =====================================================
  // GHI CHÚ
  // =====================================================

  const updateNote = (key, value) => {
    setCart((prev) => ({
      ...prev,
      [key]: {
        ...prev[key],
        ghi_chu: value,
      },
    }));
  };

  // =====================================================
  // XÓA MÓN
  // =====================================================

  const removeItem = (key) => {
    setCart((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  // =====================================================
  // GỬI MÓN ĐẾN BẾP
  // =====================================================

  const handleSubmit = async () => {
    if (!coDonDangMo) {
      setMessage({
        type: "warning",
        text:
          "Bàn chưa có đơn gọi món. Vui lòng liên hệ nhân viên để mở bàn.",
      });

      setShowCart(false);
      return;
    }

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

      const response = await qrApi.addItems(token, payload);

      if (!response.data.success) {
        throw new Error(
          response.data.message || "Không thể gửi món."
        );
      }

      // Xóa giỏ hàng sau khi gửi thành công
      setCart({});
      setShowCart(false);

      // Cập nhật lại đơn hàng đã gọi
      await fetchOrder(true);

      setMessage({
        type: "success",
        text:
          response.data.message ||
          "Đã gửi món đến bếp thành công!",
      });
    } catch (error) {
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

  // =====================================================
  // HIỂN THỊ TRẠNG THÁI MÓN
  // =====================================================

  const renderStatus = (status) => {
    const config = TRANG_THAI_MON[status] || {
      label: status || "Chưa xác định",
      className: "bg-gray-50 text-gray-600 border-gray-200",
    };

    return (
      <span
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-semibold ${config.className}`}
      >
        {status === "hoan_thanh" ? (
          <FiCheckCircle />
        ) : (
          <FiClock />
        )}
        {config.label}
      </span>
    );
  };

  // =====================================================
  // LOADING
  // =====================================================

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f7f3ed] flex flex-col items-center justify-center text-[#5c4033]">
        <div className="w-16 h-16 rounded-2xl bg-white shadow-sm flex items-center justify-center mb-5">
          <FiLoader className="animate-spin text-3xl text-[#a67c52]" />
        </div>

        <h2 className="font-bold text-lg">Cơm Việt</h2>

        <p className="text-sm text-[#9a8878] mt-1">
          Đang chuẩn bị thực đơn...
        </p>
      </div>
    );
  }

  // =====================================================
  // KHÔNG TÌM THẤY BÀN
  // =====================================================

  if (!ban) {
    return (
      <div className="min-h-screen bg-[#f7f3ed] flex items-center justify-center p-5">
        <div className="bg-white rounded-3xl p-8 text-center max-w-sm w-full shadow-sm border border-[#eee4d8]">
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

  // =====================================================
  // CARD MÓN ĂN / COMBO
  // =====================================================

  const renderFoodCard = (item, type) => (
    <article
      key={`${type}-${item.id}`}
      className="group bg-white rounded-2xl overflow-hidden border border-[#eee5da] shadow-sm hover:shadow-md transition-all duration-300"
    >
      <div className="relative h-48 sm:h-52 bg-[#eee5da] overflow-hidden">
        {item.hinh_anh ? (
          <img
            src={item.hinh_anh}
            alt={item.ten}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-[#b6a28d]">
            <FiCoffee className="text-4xl mb-2" />
            <span className="text-xs">Cơm Việt</span>
          </div>
        )}

        <span className="absolute top-3 left-3 bg-white/95 backdrop-blur-sm text-[#76513b] text-xs font-semibold px-3 py-1.5 rounded-full shadow-sm">
          {type === "combo"
            ? "Combo tiết kiệm"
            : item.ten_danh_muc || "Món ăn"}
        </span>

        {cart[`${type}-${item.id}`] && (
          <span className="absolute top-3 right-3 bg-[#5c4033] text-white w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shadow">
            {cart[`${type}-${item.id}`].so_luong}
          </span>
        )}
      </div>

      <div className="p-4">
        <h3 className="font-bold text-[#50372b] text-base sm:text-lg line-clamp-1">
          {item.ten}
        </h3>

        <p className="text-sm text-[#968779] mt-1.5 leading-5 line-clamp-2 min-h-10">
          {item.mo_ta ||
            "Hương vị thơm ngon, chuẩn vị bữa cơm Việt."}
        </p>

        {type === "combo" && item.mon_an?.length > 0 && (
          <div className="mt-3 pt-3 border-t border-dashed border-[#eadfd2]">
            <p className="text-xs font-semibold text-[#9b7957] mb-1.5">
              COMBO BAO GỒM
            </p>

            <div className="space-y-1">
              {item.mon_an.slice(0, 3).map((dish, index) => (
                <p
                  key={`${dish.mon_an_id}-${index}`}
                  className="text-xs text-[#8d8073] line-clamp-1"
                >
                  • {dish.ten_mon} × {dish.so_luong}
                </p>
              ))}

              {item.mon_an.length > 3 && (
                <p className="text-xs text-[#a67c52]">
                  Và {item.mon_an.length - 3} món khác
                </p>
              )}
            </div>
          </div>
        )}

        <div className="flex items-center justify-between gap-2 mt-4">
          <div>
            <p className="text-[11px] text-[#a99a8b]">Giá món</p>

            <p className="text-lg font-extrabold text-[#a66b32]">
              {formatMoney(item.gia)}
            </p>
          </div>

          <button
            onClick={() => addToCart(item, type)}
            className="flex items-center gap-2 bg-[#5c4033] hover:bg-[#765442] active:scale-95 text-white px-4 py-2.5 rounded-xl text-sm font-semibold transition"
          >
            <FiPlus />
            Chọn món
          </button>
        </div>
      </div>
    </article>
  );

  // =====================================================
  // GIAO DIỆN
  // =====================================================

  return (
    <div className="min-h-screen bg-[#f7f3ed] pb-28">
      {/* HEADER */}
      <header className="relative bg-[#51382c] text-white overflow-hidden">
        <div className="absolute -right-20 -top-28 w-80 h-80 rounded-full border border-white/10" />
        <div className="absolute -right-5 -top-16 w-60 h-60 rounded-full border border-white/10" />

        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 relative">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-[#d9bd96] text-xs tracking-[0.25em] font-semibold">
                <span className="w-7 h-px bg-[#c8a97e]" />
                NHÀ HÀNG VIỆT NAM
              </div>

              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-wide mt-2">
                CƠM VIỆT
              </h1>

              <p className="text-[#e2d2c1] text-sm mt-1">
                Trọn vị cơm nhà, ấm lòng thực khách
              </p>
            </div>

            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl border border-[#c8a97e]/40 bg-white/10 flex flex-col items-center justify-center shrink-0">
              <span className="text-[10px] tracking-widest text-[#e4cda9]">
                BÀN
              </span>

              <span className="text-2xl sm:text-3xl font-extrabold text-white">
                {ban.ma_ban}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-x-5 gap-y-2 mt-6 text-sm text-[#f0e5d8]">
            <span className="flex items-center gap-2">
              <FiMapPin className="text-[#d8b98d]" />
              {ban.ten_khu_vuc}
            </span>

            <span className="flex items-center gap-2">
              <FiUsers className="text-[#d8b98d]" />
              Sức chứa {ban.suc_chua} người
            </span>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
        {/* TRẠNG THÁI BÀN */}
        <div
          className={`rounded-2xl p-4 flex items-start gap-3 mb-6 border ${
            coDonDangMo
              ? "bg-[#edf5eb] border-[#d7e8d3]"
              : "bg-[#fff6e7] border-[#f0dfbd]"
          }`}
        >
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              coDonDangMo
                ? "bg-white text-green-700"
                : "bg-white text-amber-600"
            }`}
          >
            {coDonDangMo ? (
              <FiCheckCircle className="text-xl" />
            ) : (
              <FiAlertCircle className="text-xl" />
            )}
          </div>

          <div className="flex-1">
            <p
              className={`font-bold text-sm ${
                coDonDangMo
                  ? "text-green-800"
                  : "text-amber-800"
              }`}
            >
              {coDonDangMo
                ? "Bàn đang phục vụ"
                : "Bàn chưa được mở đơn"}
            </p>

            <p className="text-xs sm:text-sm text-[#82776b] mt-1 leading-5">
              {coDonDangMo
                ? "Mời bạn lựa chọn món ăn. Yêu cầu sẽ được chuyển đến nhân viên và nhà bếp."
                : "Bạn có thể xem thực đơn và chọn món. Vui lòng liên hệ nhân viên để mở đơn trước khi gửi món."}
            </p>
          </div>
        </div>

        {/* THÔNG BÁO */}
        {message && (
          <div
            className={`rounded-xl p-4 mb-5 flex items-start gap-3 border ${
              message.type === "success"
                ? "bg-green-50 text-green-800 border-green-200"
                : message.type === "warning"
                ? "bg-amber-50 text-amber-800 border-amber-200"
                : "bg-red-50 text-red-700 border-red-200"
            }`}
          >
            {message.type === "success" ? (
              <FiCheckCircle className="mt-0.5 shrink-0" />
            ) : (
              <FiAlertCircle className="mt-0.5 shrink-0" />
            )}

            <p className="text-sm flex-1">{message.text}</p>

            <button
              onClick={() => setMessage(null)}
              className="opacity-60 hover:opacity-100"
            >
              <FiX />
            </button>
          </div>
        )}

        {/* =================================================
            ĐƠN HÀNG ĐÃ GỌI
        ================================================== */}

        {coDonDangMo && (
          <section className="mb-8 bg-white rounded-3xl border border-[#eee5da] shadow-sm overflow-hidden">
            {/* HEADER ĐƠN */}
            <div className="px-4 sm:px-6 py-5 border-b border-[#eee5da]">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-[#a67c52] text-xs font-semibold tracking-widest">
                    <FiClipboard />
                    THEO DÕI GỌI MÓN
                  </div>

                  <h2 className="text-xl sm:text-2xl font-extrabold text-[#50372b] mt-1">
                    Món đã gọi
                  </h2>

                  <p className="text-xs text-[#a18f7c] mt-1">
                    {donHang?.ma_don
                      ? `Mã đơn: ${donHang.ma_don}`
                      : "Các món đã gửi đến nhà bếp"}
                  </p>
                </div>

                <button
                  onClick={() => fetchOrder(false)}
                  disabled={loadingDonHang}
                  className="w-10 h-10 rounded-xl bg-[#f7f1e9] text-[#8b6847] hover:bg-[#efe4d7] flex items-center justify-center disabled:opacity-50"
                  title="Cập nhật đơn hàng"
                >
                  <FiRefreshCw
                    className={
                      loadingDonHang ? "animate-spin" : ""
                    }
                  />
                </button>
              </div>

              {lanCapNhat && (
                <p className="text-[11px] text-[#b0a295] mt-3">
                  Cập nhật lúc:{" "}
                  {lanCapNhat.toLocaleTimeString("vi-VN")}
                  {" · "}
                  Tự động cập nhật mỗi 15 giây
                </p>
              )}
            </div>

            {/* THỐNG KÊ TRẠNG THÁI */}
            <div className="grid grid-cols-3 gap-2 p-4 sm:px-6">
              <div className="rounded-xl bg-amber-50 border border-amber-100 p-3 text-center">
                <p className="text-xl font-extrabold text-amber-700">
                  {soMonChoCheBien}
                </p>
                <p className="text-[10px] sm:text-xs text-amber-700 mt-1">
                  Chờ chế biến
                </p>
              </div>

              <div className="rounded-xl bg-blue-50 border border-blue-100 p-3 text-center">
                <p className="text-xl font-extrabold text-blue-700">
                  {soMonDangCheBien}
                </p>
                <p className="text-[10px] sm:text-xs text-blue-700 mt-1">
                  Đang chế biến
                </p>
              </div>

              <div className="rounded-xl bg-green-50 border border-green-100 p-3 text-center">
                <p className="text-xl font-extrabold text-green-700">
                  {soMonHoanThanh}
                </p>
                <p className="text-[10px] sm:text-xs text-green-700 mt-1">
                  Hoàn thành
                </p>
              </div>
            </div>

            {/* DANH SÁCH MÓN ĐÃ GỌI */}
            <div className="px-4 sm:px-6 pb-5">
              {loadingDonHang && chiTietDon.length === 0 ? (
                <div className="py-8 text-center text-[#a18f7c]">
                  <FiLoader className="animate-spin text-2xl mx-auto mb-2" />
                  <p className="text-sm">Đang tải món đã gọi...</p>
                </div>
              ) : chiTietDon.length === 0 ? (
                <div className="py-8 text-center bg-[#faf7f2] rounded-2xl">
                  <FiShoppingBag className="text-3xl text-[#b49a7e] mx-auto mb-3" />

                  <p className="font-semibold text-[#50372b]">
                    Chưa có món nào được gọi
                  </p>

                  <p className="text-xs text-[#a18f7c] mt-1">
                    Hãy chọn món bên dưới để gửi đến nhà bếp.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {chiTietDon.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-start justify-between gap-3 py-3 border-b border-dashed border-[#eee5da] last:border-0"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-bold text-sm text-[#50372b]">
                            {item.ten_mon || item.ten_combo || "Món ăn"}
                          </h3>

                          {item.combo_id && (
                            <span className="text-[9px] font-semibold px-2 py-0.5 rounded-full bg-[#f5eee5] text-[#9b7957]">
                              THUỘC COMBO
                            </span>
                          )}
                        </div>

                        <p className="text-xs text-[#a18f7c] mt-1">
                          {item.so_luong} phần ×{" "}
                          {formatMoney(item.don_gia)}
                        </p>

                        {item.ten_combo && (
                          <p className="text-[11px] text-[#a67c52] mt-1">
                            {item.ten_combo}
                          </p>
                        )}

                        {item.ghi_chu && (
                          <p className="text-xs text-[#8f8173] mt-1 italic">
                            Ghi chú: {item.ghi_chu}
                          </p>
                        )}

                        <div className="mt-2">
                          {renderStatus(item.trang_thai)}
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <p className="font-extrabold text-sm text-[#50372b]">
                          {formatMoney(item.thanh_tien)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* TỔNG TIỀN ĐÃ GỌI */}
            <div className="bg-[#faf6ef] border-t border-[#eee5da] px-4 sm:px-6 py-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-[#806b59]">
                    Tổng tiền món đã gọi
                  </p>

                  <p className="text-[11px] text-[#a18f7c] mt-1">
                    {soLuongDaGoi} phần đã gọi
                  </p>
                </div>

                <p className="text-xl sm:text-2xl font-extrabold text-[#a66b32]">
                  {formatMoney(tongTienDaGoi)}
                </p>
              </div>

              <p className="text-[10px] text-[#a18f7c] mt-3">
                Tổng tiền món đã gọi trong đơn đang mở, chưa bao gồm VAT,
                giảm giá hoặc phụ phí.
              </p>
            </div>
          </section>
        )}

        {/* =================================================
            THỰC ĐƠN
        ================================================== */}

        <div className="mb-5">
          <p className="text-xs tracking-[0.2em] font-semibold text-[#a67c52]">
            KHÁM PHÁ HƯƠNG VỊ
          </p>

          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#50372b] mt-1">
            Thực đơn hôm nay
          </h2>

          <p className="text-sm text-[#968779] mt-1">
            Những món ngon được chuẩn bị dành riêng cho bạn
          </p>
        </div>

        {/* TÌM KIẾM */}
        <div className="relative mb-5">
          <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-[#a99785] text-lg" />

          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Bạn muốn thưởng thức món gì?"
            className="w-full bg-white border border-[#e9dfd3] rounded-2xl py-3.5 pl-12 pr-4 text-sm text-[#50372b] placeholder:text-[#b3a79a] outline-none focus:border-[#b18a61] focus:ring-4 focus:ring-[#c8a97e]/15 transition"
          />
        </div>

        {/* DANH MỤC */}
        <div className="flex gap-2 overflow-x-auto pb-3 mb-6 scrollbar-hide">
          {categories.map((item) => (
            <button
              key={item}
              onClick={() => setCategory(item)}
              className={`shrink-0 px-5 py-2.5 rounded-full text-sm font-semibold transition ${
                category === item
                  ? "bg-[#5c4033] text-white shadow-md shadow-[#5c4033]/15"
                  : "bg-white text-[#806b59] border border-[#e9dfd3] hover:bg-[#efe6db]"
              }`}
            >
              {item}
            </button>
          ))}
        </div>

        {/* COMBO */}
        {filteredCombos.length > 0 && (
          <section className="mb-9">
            <div className="flex items-end justify-between mb-4">
              <div>
                <div className="flex items-center gap-2 text-[#a67c52] text-xs font-semibold tracking-widest">
                  <FiGrid />
                  LỰA CHỌN TIẾT KIỆM
                </div>

                <h2 className="text-xl font-bold text-[#50372b] mt-1">
                  Combo hấp dẫn
                </h2>
              </div>

              <span className="text-xs text-[#a18f7c]">
                {filteredCombos.length} combo
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredCombos.map((item) =>
                renderFoodCard(item, "combo")
              )}
            </div>
          </section>
        )}

        {/* MÓN ĂN */}
        {filteredDishes.length > 0 && (
          <section>
            <div className="flex items-end justify-between mb-4">
              <div>
                <div className="flex items-center gap-2 text-[#a67c52] text-xs font-semibold tracking-widest">
                  <FiCoffee />
                  HƯƠNG VỊ CƠM NHÀ
                </div>

                <h2 className="text-xl font-bold text-[#50372b] mt-1">
                  Món ăn
                </h2>
              </div>

              <span className="text-xs text-[#a18f7c]">
                {filteredDishes.length} món
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredDishes.map((item) =>
                renderFoodCard(item, "mon")
              )}
            </div>
          </section>
        )}

        {/* KHÔNG CÓ KẾT QUẢ */}
        {filteredDishes.length === 0 &&
          filteredCombos.length === 0 && (
            <div className="bg-white rounded-3xl border border-[#eee5da] p-10 text-center">
              <div className="w-16 h-16 rounded-2xl bg-[#f7f1e9] flex items-center justify-center mx-auto mb-4">
                <FiSearch className="text-2xl text-[#a67c52]" />
              </div>

              <h3 className="font-bold text-[#50372b]">
                Không tìm thấy món ăn
              </h3>

              <p className="text-sm text-[#a18f7c] mt-1">
                Hãy thử từ khóa hoặc danh mục khác nhé.
              </p>

              <button
                onClick={() => {
                  setSearch("");
                  setCategory("Tất cả");
                }}
                className="mt-4 text-sm font-semibold text-[#a67c52] hover:underline"
              >
                Xem toàn bộ thực đơn
              </button>
            </div>
          )}
      </main>

      {/* =================================================
          THANH GIỎ HÀNG
      ================================================== */}

      <div className="fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#e9dfd3] shadow-[0_-5px_25px_rgba(70,45,25,0.08)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-[#a18f7c]">
              Tạm tính món chưa gửi
            </p>

            <p className="font-extrabold text-[#50372b] text-lg">
              {formatMoney(totalPrice)}
            </p>

            <p className="text-[11px] text-[#a18f7c]">
              {totalQuantity} sản phẩm đã chọn
            </p>
          </div>

          <button
            onClick={() => setShowCart(true)}
            className="relative flex items-center justify-center gap-2 bg-[#5c4033] hover:bg-[#765442] active:scale-95 text-white rounded-xl px-5 py-3 font-bold text-sm transition shadow-lg shadow-[#5c4033]/15"
          >
            <FiShoppingBag className="text-lg" />
            Xem giỏ hàng

            {totalQuantity > 0 && (
              <span className="bg-[#d8b98d] text-[#50372b] rounded-full min-w-6 h-6 px-1 flex items-center justify-center text-xs font-extrabold">
                {totalQuantity}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* =================================================
          GIỎ HÀNG
      ================================================== */}

      {showCart && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center sm:justify-center sm:p-5">
          <button
            aria-label="Đóng giỏ hàng"
            className="absolute inset-0 bg-[#24170f]/55 backdrop-blur-[2px]"
            onClick={() => setShowCart(false)}
          />

          <div className="relative bg-[#fffdf9] w-full sm:max-w-xl max-h-[92vh] sm:max-h-[85vh] rounded-t-3xl sm:rounded-3xl overflow-hidden flex flex-col shadow-2xl animate-in slide-in-from-bottom duration-300">
            {/* HEADER GIỎ */}
            <div className="bg-[#51382c] text-white px-5 py-5 sm:rounded-t-3xl">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] tracking-[0.2em] text-[#d9bd96] font-semibold">
                    CƠM VIỆT
                  </p>

                  <h2 className="text-xl font-extrabold mt-1">
                    Giỏ hàng của bạn
                  </h2>

                  <p className="text-xs text-[#e2d2c1] mt-1">
                    Bàn {ban.ma_ban} · {totalQuantity} sản phẩm
                  </p>
                </div>

                <button
                  onClick={() => setShowCart(false)}
                  className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center transition"
                >
                  <FiX className="text-xl" />
                </button>
              </div>
            </div>

            {/* DANH SÁCH GIỎ */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5">
              {cartItems.length === 0 ? (
                <div className="text-center py-12">
                  <div className="w-20 h-20 bg-[#f5eee5] rounded-3xl flex items-center justify-center mx-auto mb-4">
                    <FiShoppingBag className="text-3xl text-[#b49a7e]" />
                  </div>

                  <h3 className="font-bold text-[#50372b]">
                    Giỏ hàng đang trống
                  </h3>

                  <p className="text-sm text-[#a18f7c] mt-1">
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
                <div className="space-y-3">
                  {cartItems.map((item) => (
                    <div
                      key={item.key}
                      className="bg-white border border-[#eee5da] rounded-2xl p-3"
                    >
                      <div className="flex gap-3">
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

                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <span className="text-[10px] font-semibold tracking-wider text-[#a67c52]">
                                {item.type === "combo"
                                  ? "COMBO"
                                  : "MÓN ĂN"}
                              </span>

                              <h3 className="font-bold text-[#50372b] text-sm sm:text-base line-clamp-2">
                                {item.ten}
                              </h3>
                            </div>

                            <button
                              onClick={() => removeItem(item.key)}
                              className="text-[#b3a394] hover:text-red-500 p-1"
                              aria-label="Xóa món"
                            >
                              <FiTrash2 />
                            </button>
                          </div>

                          <p className="font-extrabold text-[#a66b32] mt-1 text-sm">
                            {formatMoney(item.gia)}
                          </p>

                          <div className="flex items-center gap-3 mt-2">
                            <button
                              onClick={() =>
                                updateQuantity(item.key, -1)
                              }
                              className="w-8 h-8 rounded-lg bg-[#f5f0e9] text-[#5c4033] flex items-center justify-center hover:bg-[#eaddcc]"
                            >
                              <FiMinus />
                            </button>

                            <span className="font-bold text-sm text-[#50372b] min-w-4 text-center">
                              {item.so_luong}
                            </span>

                            <button
                              onClick={() =>
                                updateQuantity(item.key, 1)
                              }
                              className="w-8 h-8 rounded-lg bg-[#f5f0e9] text-[#5c4033] flex items-center justify-center hover:bg-[#eaddcc]"
                            >
                              <FiPlus />
                            </button>
                          </div>
                        </div>
                      </div>

                      <input
                        value={item.ghi_chu}
                        onChange={(e) =>
                          updateNote(item.key, e.target.value)
                        }
                        placeholder="Ghi chú: ít cay, không hành..."
                        className="w-full mt-3 bg-[#faf7f2] border border-[#eee5da] rounded-xl px-3 py-2.5 text-xs sm:text-sm outline-none focus:border-[#b18a61] transition"
                      />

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

            {/* FOOTER GIỎ */}
            <div className="bg-white border-t border-[#eee5da] p-4 sm:p-5">
              <div className="flex justify-between items-center mb-4">
                <div>
                  <p className="text-sm text-[#8f8173]">
                    Tổng tạm tính
                  </p>

                  <p className="text-xs text-[#b0a295] mt-0.5">
                    {totalQuantity} sản phẩm
                  </p>
                </div>

                <strong className="text-xl font-extrabold text-[#a66b32]">
                  {formatMoney(totalPrice)}
                </strong>
              </div>

              {!coDonDangMo && (
                <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-xl p-3 text-xs mb-3 flex gap-2">
                  <FiAlertCircle className="shrink-0 mt-0.5" />
                  Bàn chưa có đơn đang mở. Vui lòng liên hệ nhân viên trước khi gửi món.
                </div>
              )}

              <button
                onClick={handleSubmit}
                disabled={
                  sending ||
                  cartItems.length === 0 ||
                  !coDonDangMo
                }
                className="w-full rounded-xl py-3.5 font-bold text-white bg-[#5c4033] hover:bg-[#765442] disabled:bg-[#c9c2bb] disabled:cursor-not-allowed flex items-center justify-center gap-2 transition"
              >
                {sending ? (
                  <>
                    <FiLoader className="animate-spin" />
                    Đang gửi món...
                  </>
                ) : (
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
