
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

// ======================================================
// SERVICE THANH TOÁN
// ======================================================

import {
  getPendingInvoices,
  getPaidInvoices,
  getInvoiceById,
  getOrders,
  getPromos,
  createInvoice,
  payInvoice,
  checkCustomerPromotion,
  getBookings,
  updateBookingStatus,
  fetchStaffSettings,
} from "../services/thanhToanService";

// ======================================================
// HÀM TIỆN ÍCH THANH TOÁN
// ======================================================

import {
  formatMoney,
  getData,
  buildQrUrl,
  DEFAULT_RESTAURANT_INFO,
  DEFAULT_BANK_INFO,
  evaluatePromo,
  findBookingOfTable,
} from "../utils/thanhToanUtils";

// ======================================================
// CUSTOM HOOK QUẢN LÝ NGHIỆP VỤ THANH TOÁN
// ======================================================

export function useThanhToan() {
  // ====================================================
  // 1. STATE DỮ LIỆU HÓA ĐƠN VÀ ĐƠN GỌI MÓN
  // ====================================================

  const [invoices, setInvoices] = useState([]);
  const [paidInvoices, setPaidInvoices] = useState([]);
  const [orders, setOrders] = useState([]);

  // Lưu khóa dòng đang được chọn trong danh sách.
  const [selectedKey, setSelectedKey] = useState(null);

  // Từ khóa tìm kiếm hóa đơn và đơn gọi món.
  const [keyword, setKeyword] = useState("");

  // ====================================================
  // 2. STATE TRẠNG THÁI XỬ LÝ
  // ====================================================

  const [loading, setLoading] = useState(true);
  const [creatingId, setCreatingId] = useState(null);
  const [paying, setPaying] = useState(false);

  // Thông báo lỗi, thành công và thông tin phiếu thanh toán gần nhất.
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [lastReceipt, setLastReceipt] = useState(null);

  // ====================================================
  // 3. STATE THÔNG TIN THANH TOÁN VÀ KHÁCH HÀNG
  // ====================================================

  // Phương thức thanh toán mặc định là tiền mặt.
  const [method, setMethod] = useState("tien_mat");

  // Số tiền khách đưa và thông tin khách hàng.
  const [customerMoney, setCustomerMoney] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");

  // ====================================================
  // 4. STATE KHUYẾN MÃI
  // ====================================================

  const [promos, setPromos] = useState([]);
  const [promoLoadError, setPromoLoadError] = useState("");

  // Khuyến mãi đang chọn, mã nhập thủ công và thông báo áp dụng.
  const [selectedPromoId, setSelectedPromoId] = useState("");
  const [promoCode, setPromoCode] = useState("");
  const [promoMessage, setPromoMessage] = useState(null);

  // ====================================================
  // 5. STATE QR VÀ CÀI ĐẶT THANH TOÁN
  // ====================================================

  const [qrError, setQrError] = useState(false);

  // Thông tin nhà hàng mặc định, sẽ được cập nhật từ API.
  const [restaurantInfo, setRestaurantInfo] = useState(
    DEFAULT_RESTAURANT_INFO
  );

  // Thông tin ngân hàng dùng để tạo mã QR chuyển khoản.
  const [bankInfo, setBankInfo] = useState(DEFAULT_BANK_INFO);

  // ====================================================
  // 6. STATE THÔNG TIN ĐẶT BÀN VÀ TIỀN CỌC
  // ====================================================

  const [booking, setBooking] = useState(null);

  // Cho phép lựa chọn sử dụng tiền cọc khi thanh toán.
  const [applyDeposit, setApplyDeposit] = useState(true);

  // Trạng thái tải thông tin đặt bàn.
  const [bookingLoading, setBookingLoading] = useState(false);

  // ====================================================
  // 7. STATE KHUYẾN MÃI VIP
  // ====================================================

  const [checkingCustomerPromotion, setCheckingCustomerPromotion] =
    useState(false);

  const [customerPromotionResult, setCustomerPromotionResult] =
    useState(null);

  const [customerPromotionError, setCustomerPromotionError] =
    useState("");

  // Lưu mã hóa đơn và số điện thoại đã kiểm tra khuyến mãi.
  const [customerPromotionCheckedFor, setCustomerPromotionCheckedFor] =
    useState("");

  // ====================================================
  // 8. REF THEO DÕI TRẠNG THÁI
  // ====================================================

  // Đánh dấu nhân viên đã chủ động thay đổi lựa chọn khuyến mãi.
  // Dùng ref để giữ giá trị giữa các lần render mà không gây render lại.
  const promoTouchedRef = useRef(false);

  // Lưu ID hóa đơn đã nhận thanh toán QR để tránh xử lý trùng.
  const paidInvoiceRef = useRef(null);

  // ======================================================
  // CHUẨN HÓA RESPONSE VÀ THÔNG BÁO LỖI API
  // ======================================================

  // Lấy dữ liệu thực tế từ các dạng response API khác nhau.
  const unwrapResponse = useCallback((response) => {
    return (
      response?.data?.data ??
      response?.data ??
      response
    );
  }, []);

  // Ưu tiên lấy thông báo lỗi từ backend,
  // sau đó đến lỗi JavaScript và cuối cùng là thông báo mặc định.
  const getErrorMessage = useCallback((err, fallback) => {
    return (
      err?.response?.data?.message ||
      err?.response?.data?.error ||
      err?.message ||
      fallback
    );
  }, []);

  // ======================================================
  // TẢI DỮ LIỆU TỪ API
  // ======================================================

  // Lấy danh sách hóa đơn đang chờ thanh toán.
  const loadInvoices = useCallback(async () => {
    const response = await getPendingInvoices();
    const data = getData(response);

    return Array.isArray(data) ? data : [];
  }, []);

  // Lấy danh sách hóa đơn đã thanh toán.
  const loadPaidInvoices = useCallback(async () => {
    const response = await getPaidInvoices();
    const data = getData(response);

    return Array.isArray(data) ? data : [];
  }, []);

  // Lấy danh sách đơn gọi món.
  const loadOrders = useCallback(async () => {
    const response = await getOrders();
    const data = getData(response);

    return Array.isArray(data) ? data : [];
  }, []);

  // Lấy danh sách khuyến mãi và xử lý riêng lỗi tải khuyến mãi.
  const loadPromos = useCallback(async () => {
    try {
      const response = await getPromos();
      const data = getData(response);

      const list = Array.isArray(data) ? data : [];

      setPromos(list);
      setPromoLoadError("");

      return list;
    } catch (err) {
      console.error("Lỗi tải danh sách khuyến mãi:", err);

      setPromos([]);

      setPromoLoadError(
        getErrorMessage(
          err,
          "Không tải được danh sách khuyến mãi."
        )
      );

      return [];
    }
  }, [getErrorMessage]);

  // ======================================================
  // TẢI LẠI TOÀN BỘ DỮ LIỆU THANH TOÁN
  // ======================================================

  const reloadAll = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      // Tải song song hóa đơn, hóa đơn đã thanh toán và đơn gọi món.
      const [
        invoiceData,
        paidInvoiceData,
        orderData,
      ] = await Promise.all([
        loadInvoices(),
        loadPaidInvoices(),
        loadOrders(),
      ]);

      // Cập nhật danh sách khuyến mãi.
      await loadPromos();

      // Tập hợp ID đơn gọi món đã được lập hóa đơn.
      const invoiceOrderIds = new Set(
        invoiceData.map((invoice) =>
          Number(invoice.don_goi_mon_id)
        )
      );

      // Chỉ giữ đơn đang mở, có món và chưa được lập hóa đơn.
      const orderDataFiltered = orderData.filter(
        (order) =>
          order.trang_thai === "dang_mo" &&
          Number(order.so_loai_mon) > 0 &&
          !invoiceOrderIds.has(Number(order.id))
      );

      setInvoices(invoiceData);
      setPaidInvoices(paidInvoiceData);
      setOrders(orderData);

      // Giữ nguyên dòng đang chọn nếu dòng đó vẫn còn tồn tại.
      // Nếu không, ưu tiên chọn hóa đơn chờ thanh toán đầu tiên,
      // tiếp theo là đơn gọi món chưa lập hóa đơn.
      setSelectedKey((current) => {
        if (
          current?.startsWith("invoice-") &&
          invoiceData.some(
            (invoice) => `invoice-${invoice.id}` === current
          )
        ) {
          return current;
        }

        if (
          current?.startsWith("order-") &&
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
      console.error("Lỗi tải dữ liệu thanh toán:", err);

      setError(
        getErrorMessage(
          err,
          "Không tải được dữ liệu. Hãy kiểm tra backend và database."
        )
      );
    } finally {
      setLoading(false);
    }
  }, [
    loadInvoices,
    loadPaidInvoices,
    loadOrders,
    loadPromos,
    getErrorMessage,
  ]);

  // Tự động tải dữ liệu khi hook được khởi tạo.
  useEffect(() => {
    reloadAll();
  }, [reloadAll]);

  // ======================================================
  // TẢI CÀI ĐẶT NHÀ HÀNG VÀ NGÂN HÀNG
  // ======================================================

  useEffect(() => {
    // Ngăn cập nhật state nếu component đã bị hủy.
    let cancelled = false;

    fetchStaffSettings()
      .then(({ restaurant, bank }) => {
        if (cancelled) return;

        // Sử dụng dữ liệu API hoặc giá trị mặc định.
        setRestaurantInfo(
          restaurant || DEFAULT_RESTAURANT_INFO
        );

        setBankInfo(
          bank || DEFAULT_BANK_INFO
        );
      })
      .catch((err) => {
        console.warn(
          "Không lấy được cài đặt nhà hàng:",
          err
        );
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // ======================================================
  // DANH SÁCH ĐƠN GỌI MÓN CHƯA LẬP HÓA ĐƠN
  // ======================================================

  const ordersWithoutInvoice = useMemo(() => {
    // Lấy ID các đơn gọi món đã có hóa đơn.
    const invoiceOrderIds = new Set(
      invoices.map((invoice) =>
        Number(invoice.don_goi_mon_id)
      )
    );

    // Lọc đơn đang mở, có món và chưa xuất hiện trong hóa đơn.
    return orders.filter(
      (order) =>
        order.trang_thai === "dang_mo" &&
        Number(order.so_loai_mon) > 0 &&
        !invoiceOrderIds.has(Number(order.id))
    );
  }, [orders, invoices]);

  // ======================================================
  // GỘP DANH SÁCH HÓA ĐƠN VÀ ĐƠN GỌI MÓN
  // ======================================================

  const combinedList = useMemo(() => {
    // Chuyển hóa đơn thành cấu trúc dữ liệu thống nhất.
    const invoiceRows = invoices.map((invoice) => ({
      type: "invoice",
      key: `invoice-${invoice.id}`,
      id: invoice.id,
      data: invoice,

      // Tạo chuỗi tìm kiếm từ các thông tin nhận diện hóa đơn.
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

    // Chuyển đơn gọi món chưa lập hóa đơn thành cấu trúc tương tự.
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

    // Chuẩn hóa từ khóa tìm kiếm.
    const q = keyword.trim().toLowerCase();

    // Gộp hai danh sách, lọc theo từ khóa và sắp xếp mới nhất trước.
    return [...invoiceRows, ...orderRows]
      .filter(
        (item) => !q || item.searchText.includes(q)
      )
      .sort((a, b) => b.date - a.date);
  }, [invoices, ordersWithoutInvoice, keyword]);

  // ======================================================
  // DANH SÁCH HÓA ĐƠN ĐÃ THANH TOÁN
  // ======================================================

  const paidRows = useMemo(() => {
    const q = keyword.trim().toLowerCase();

    return paidInvoices
      .map((invoice) => ({
        type: "paid_invoice",
        key: `paid_invoice_${invoice.id}`,
        id: invoice.id,
        data: invoice,

        // Chuỗi thông tin phục vụ tìm kiếm hóa đơn đã thanh toán.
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
      }))
      .filter(
        (item) => !q || item.searchText.includes(q)
      )
      .sort((a, b) => b.date - a.date);
  }, [paidInvoices, keyword]);

  // ======================================================
  // XÁC ĐỊNH DÒNG VÀ DỮ LIỆU ĐANG ĐƯỢC CHỌN
  // ======================================================

  const selectedRow = useMemo(
    () =>
      combinedList.find(
        (item) => item.key === selectedKey
      ) ||
      paidRows.find(
        (item) => item.key === selectedKey
      ) ||
      null,
    [combinedList, paidRows, selectedKey]
  );

  // Tách thông tin hóa đơn đang chọn.
  const selectedInvoice =
    selectedRow?.type === "invoice" ||
    selectedRow?.type === "paid_invoice"
      ? selectedRow.data
      : null;

  // Tách thông tin đơn gọi món đang chọn.
  const selectedOrder =
    selectedRow?.type === "order"
      ? selectedRow.data
      : null;

  // ======================================================
  // XÁC ĐỊNH THÔNG TIN ĐẶT BÀN LIÊN QUAN ĐẾN HÓA ĐƠN
  // ======================================================

  const invoiceIdForBooking = selectedInvoice?.id;
  const invoiceTableForBooking = selectedInvoice?.ma_ban;
  const invoiceOrderForBooking = selectedInvoice?.don_goi_mon_id;

  // Lấy ID đặt bàn được liên kết trực tiếp trong hóa đơn.
  const invoiceBookingLink = selectedInvoice?.dat_ban_id
    ? Number(selectedInvoice.dat_ban_id)
    : null;

  const bookingLinked = invoiceBookingLink !== null;

  // ======================================================
  // TẢI THÔNG TIN ĐẶT BÀN
  // ======================================================

  useEffect(() => {
    // Xóa thông tin đặt bàn cũ khi chuyển hóa đơn.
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
        const result = await getBookings();

        const list = Array.isArray(result)
          ? result
          : result?.data || [];

        // Ưu tiên tìm theo ID đặt bàn được liên kết trực tiếp.
        // Nếu không có liên kết, tìm theo bàn và đơn gọi món.
        const found = invoiceBookingLink
          ? list.find(
              (item) =>
                Number(item.id) === invoiceBookingLink &&
                item.trang_thai !== "da_huy"
            ) || null
          : findBookingOfTable(
              list,
              invoiceTableForBooking,
              invoiceOrderForBooking
            );

        if (!cancelled) {
          setBooking(found);
        }
      } catch (err) {
        console.warn("Lỗi tải thông tin đặt bàn:", err);

        if (!cancelled) {
          setBooking(null);
        }
      } finally {
        if (!cancelled) {
          setBookingLoading(false);
        }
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

  // ======================================================
  // CẬP NHẬT THÔNG TIN KHÁCH HÀNG THEO DỮ LIỆU ĐANG CHỌN
  // ======================================================

  useEffect(() => {
    // Ưu tiên thông tin đặt bàn, sau đó đến hóa đơn và đơn gọi món.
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

  // ======================================================
  // RESET KẾT QUẢ KHUYẾN MÃI VIP KHI THAY ĐỔI THÔNG TIN
  // ======================================================

  useEffect(() => {
    setCustomerPromotionResult(null);
    setCustomerPromotionError("");
    setCustomerPromotionCheckedFor("");
  }, [selectedKey, customerPhone]);

  // ======================================================
  // KIỂM TRA VÀ ÁP DỤNG KHUYẾN MÃI THEO SỐ ĐIỆN THOẠI
  // ======================================================

  const handleCheckCustomerPromotion = useCallback(async () => {
    // Chỉ kiểm tra khuyến mãi khi đang chọn hóa đơn.
    if (!selectedInvoice?.id) {
      setCustomerPromotionError(
        "Vui lòng chọn hóa đơn cần kiểm tra."
      );
      return;
    }

    // Không cho phép áp dụng khuyến mãi sau khi thanh toán.
    if (selectedInvoice.trang_thai === "da_thanh_toan") {
      setCustomerPromotionError(
        "Hóa đơn đã thanh toán, không thể áp dụng khuyến mãi."
      );
      return;
    }

    // Chuẩn hóa thông tin khách hàng.
    const phone = String(customerPhone || "").trim();
    const name = String(customerName || "").trim();

    if (!phone) {
      setCustomerPromotionError(
        "Vui lòng nhập số điện thoại khách hàng."
      );
      return;
    }

    if (!name) {
      setCustomerPromotionError(
        "Vui lòng nhập tên khách hàng."
      );
      return;
    }

    // Tránh thực hiện đồng thời nhiều thao tác kiểm tra hoặc thanh toán.
    if (checkingCustomerPromotion || paying) {
      return;
    }

    setCheckingCustomerPromotion(true);
    setCustomerPromotionError("");
    setCustomerPromotionResult(null);
    setCustomerPromotionCheckedFor("");
    setError("");
    setSuccess("");

    try {
      const invoiceId = Number(selectedInvoice.id);

      // null có chủ đích:
      // yêu cầu backend tự tìm khuyến mãi tốt nhất
      // theo giá trị đơn và điều kiện khách hàng.
      const response = await checkCustomerPromotion(
        invoiceId,
        {
          ten_khach: name,
          so_dien_thoai: phone,
          khuyen_mai_id: null,
        }
      );

      const result = unwrapResponse(response);

      console.log("[KIỂM TRA KHUYẾN MÃI]", {
        invoiceId,
        phone,
        response: response?.data,
        result,
      });

      // Kiểm tra trường hợp backend trả về trạng thái thất bại.
      if (
        response?.data?.success === false ||
        result?.success === false
      ) {
        throw new Error(
          response?.data?.message ||
            result?.message ||
            "Không thể kiểm tra khuyến mãi."
        );
      }

      // Tải lại hóa đơn để lấy thông tin khuyến mãi mới nhất.
      const detailResponse = await getInvoiceById(invoiceId);
      const updatedInvoice = unwrapResponse(detailResponse);

      if (
        !updatedInvoice ||
        Number(updatedInvoice.id) !== invoiceId
      ) {
        throw new Error(
          "Không tải lại được hóa đơn sau khi kiểm tra khuyến mãi."
        );
      }

      // Cập nhật hóa đơn tương ứng trong danh sách hiện tại.
      setInvoices((previous) =>
        previous.map((invoice) =>
          Number(invoice.id) === invoiceId
            ? {
                ...invoice,
                ...updatedInvoice,
              }
            : invoice
        )
      );

      // Lưu kết quả kiểm tra và thông tin hóa đơn đã cập nhật.
      setCustomerPromotionResult({
        ...result,
        hoa_don: updatedInvoice,
      });

      // Ghi nhận hóa đơn và số điện thoại đã kiểm tra.
      setCustomerPromotionCheckedFor(
        `${invoiceId}:${phone}`
      );

      // Làm mới thông tin thanh toán và mã QR.
      setCustomerMoney("");
      setQrError(false);

      setSuccess(
        result?.message ||
          result?.thong_bao ||
          (updatedInvoice.khuyen_mai_id
            ? "Đã áp dụng khuyến mãi cho hóa đơn."
            : "Khách hàng chưa có khuyến mãi phù hợp.")
      );

      setError("");
    } catch (err) {
      console.error(
        "Lỗi kiểm tra khuyến mãi:",
        err
      );

      setCustomerPromotionError(
        getErrorMessage(
          err,
          "Không thể kiểm tra khuyến mãi. Vui lòng thử lại."
        )
      );

      setCustomerPromotionCheckedFor("");
    } finally {
      setCheckingCustomerPromotion(false);
    }
  }, [
    selectedInvoice,
    customerName,
    customerPhone,
    checkingCustomerPromotion,
    paying,
    unwrapResponse,
    getErrorMessage,
  ]);

  // ======================================================
  // XỬ LÝ KHUYẾN MÃI CHO ĐƠN CHƯA LẬP HÓA ĐƠN
  // ======================================================

  // Tạm tính của đơn gọi món đang được chọn.
  const orderSubtotal = Number(
    selectedOrder?.tam_tinh || 0
  );

  // Lọc các khuyến mãi còn phù hợp hoặc chưa đạt mức chi tiêu tối thiểu.
  const promoOptions = useMemo(
    () =>
      promos
        .map((promo) => ({
          promo,
          ev: evaluatePromo(promo, orderSubtotal),
        }))
        .filter(
          ({ ev }) => ev.ok || ev.code === "min"
        ),
    [promos, orderSubtotal]
  );

  // Xác định khuyến mãi đang chọn và tính mức giảm thực tế.
  const appliedPromo = useMemo(() => {
    const promo = promos.find(
      (item) => String(item.id) === selectedPromoId
    );

    if (!promo) return null;

    const ev = evaluatePromo(promo, orderSubtotal);

    return ev.ok
      ? { promo, discount: ev.discount }
      : null;
  }, [promos, selectedPromoId, orderSubtotal]);

  // Tính số tiền giảm và số tiền còn lại sau giảm giá.
  const previewDiscount = appliedPromo?.discount || 0;

  const previewAfterDiscount = Math.max(
    0,
    orderSubtotal - previewDiscount
  );

  // Reset lựa chọn khuyến mãi khi chuyển sang dòng khác.
  useEffect(() => {
    promoTouchedRef.current = false;
    setSelectedPromoId("");
    setPromoCode("");
    setPromoMessage(null);
  }, [selectedKey]);

  // Tự động chọn khuyến mãi có số tiền giảm cao nhất
  // nếu nhân viên chưa chủ động thay đổi lựa chọn.
  useEffect(() => {
    if (!selectedOrder || promoTouchedRef.current) {
      return;
    }

    const best = promoOptions
      .filter(({ ev }) => ev.ok)
      .sort(
        (a, b) => b.ev.discount - a.ev.discount
      )[0];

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

  // ======================================================
  // ÁP DỤNG MÃ KHUYẾN MÃI THỦ CÔNG
  // ======================================================

  const handleApplyPromoCode = useCallback(() => {
    // Đánh dấu nhân viên đã chủ động thao tác với khuyến mãi.
    promoTouchedRef.current = true;

    // Chuẩn hóa mã: loại bỏ khoảng trắng và chuyển thành chữ hoa.
    const code = promoCode.trim().toUpperCase();

    if (!code) {
      setPromoMessage({
        type: "error",
        text: "Vui lòng nhập mã khuyến mãi.",
      });
      return;
    }

    // Tìm khuyến mãi theo mã được nhập.
    const promo = promos.find(
      (item) =>
        String(item.ma || "").toUpperCase() === code
    );

    if (!promo) {
      setPromoMessage({
        type: "error",
        text: "Mã khuyến mãi không tồn tại.",
      });
      return;
    }

    // Kiểm tra điều kiện áp dụng khuyến mãi.
    const ev = evaluatePromo(promo, orderSubtotal);

    if (!ev.ok) {
      setPromoMessage({
        type: "error",
        text: ev.reason,
      });
      return;
    }

    // Cập nhật khuyến mãi được chọn và thông báo kết quả.
    setSelectedPromoId(String(promo.id));

    setPromoMessage({
      type: "success",
      text: `Đã áp dụng mã ${promo.ma}: giảm ${formatMoney(
        ev.discount
      )}.`,
    });
  }, [promoCode, promos, orderSubtotal]);

  // ======================================================
  // TÍNH TOÁN TIỀN HÓA ĐƠN VÀ TIỀN CỌC
  // ======================================================

  // Danh sách món thuộc hóa đơn đang chọn.
  const items = selectedInvoice?.chi_tiet || [];

  // Tổng tiền hóa đơn sau khi backend tính toán.
  const total = Number(
    selectedInvoice?.tong_tien || 0
  );

  // Chỉ tính tiền cọc đã thanh toán.
  const bookingDeposit =
    booking &&
    booking.trang_thai_coc === "da_thanh_toan"
      ? Number(booking.tien_coc || 0)
      : 0;

  // Kiểm tra tiền cọc đang chờ thanh toán.
  const bookingDepositPending =
    Boolean(booking) &&
    booking.trang_thai_coc === "cho_thanh_toan";

  // Nếu hóa đơn liên kết trực tiếp với đặt bàn thì luôn xét tiền cọc.
  const deductDeposit = applyDeposit || bookingLinked;

  // Số tiền cọc được khấu trừ, không vượt quá tổng hóa đơn.
  const depositUsed =
    selectedInvoice && deductDeposit
      ? Math.min(bookingDeposit, total)
      : 0;

  // Phần tiền cọc vượt quá tổng hóa đơn.
  const depositExcess = deductDeposit
    ? Math.max(0, bookingDeposit - total)
    : 0;

  // Số tiền khách còn phải thanh toán sau khi trừ tiền cọc.
  const amountDue = Math.max(
    0,
    total - depositUsed
  );

  // Tính tiền khách đưa và tiền thối lại.
  const moneyReceived = Number(customerMoney || 0);

  const change = Math.max(
    0,
    moneyReceived - amountDue
  );

  // ======================================================
  // TẠO THÔNG TIN VÀ MÃ QR CHUYỂN KHOẢN
  // ======================================================

  // Nội dung chuyển khoản sử dụng mã hóa đơn,
  // loại bỏ ký tự không hợp lệ và giới hạn 25 ký tự.
  const transferContent = (
    selectedInvoice?.ma_hoa_don ||
    `HD${selectedInvoice?.id ?? ""}`
  )
    .replace(/[^a-zA-Z0-9 ]/g, "")
    .slice(0, 25);

  // Kiểm tra đã có thông tin ngân hàng cần thiết hay chưa.
  const bankConfigured = Boolean(
    bankInfo.bankId && bankInfo.accountNo
  );

  // Chỉ tạo QR khi hóa đơn chưa thanh toán,
  // số tiền còn phải thu lớn hơn 0 và thông tin ngân hàng hợp lệ.
  const qrUrl =
    selectedInvoice &&
    selectedInvoice.trang_thai !== "da_thanh_toan" &&
    amountDue > 0 &&
    bankConfigured
      ? buildQrUrl({
          amount: amountDue,
          content: transferContent,
          bank: bankInfo,
        })
      : "";

  // Xóa trạng thái lỗi QR khi URL thay đổi.
  useEffect(() => {
    setQrError(false);
  }, [qrUrl]);

  // ======================================================
  // TỰ ĐỘNG KIỂM TRA THANH TOÁN QR QUA SEPAY
  // ======================================================

  useEffect(() => {
    // Chỉ kiểm tra khi có hóa đơn chưa thanh toán,
    // đang chọn chuyển khoản và đã tạo được mã QR.
    if (
      !selectedInvoice?.id ||
      selectedInvoice.trang_thai === "da_thanh_toan" ||
      method !== "chuyen_khoan" ||
      !qrUrl
    ) {
      return undefined;
    }

    let cancelled = false;
    let checking = false;
    let completed = false;

    const invoiceId = Number(selectedInvoice.id);

    // Kiểm tra trạng thái hóa đơn từ backend.
    const checkPaymentStatus = async () => {
      // Không kiểm tra nếu effect đã hủy,
      // giao dịch đã hoàn tất hoặc đang có lần kiểm tra khác.
      if (cancelled || completed || checking) {
        return;
      }

      checking = true;

      try {
        const response = await getInvoiceById(invoiceId);
        const hoaDon = unwrapResponse(response);

        if (cancelled || !hoaDon) {
          return;
        }

        // Đảm bảo dữ liệu trả về đúng hóa đơn đang theo dõi.
        if (Number(hoaDon.id) !== invoiceId) {
          return;
        }

        const trangThai = String(
          hoaDon.trang_thai || ""
        )
          .trim()
          .toLowerCase();

        // Chỉ xử lý tiếp khi hóa đơn đã được thanh toán.
        if (trangThai !== "da_thanh_toan") {
          return;
        }

        completed = true;

        // Tránh ghi nhận cùng một hóa đơn nhiều lần.
        if (Number(paidInvoiceRef.current) === invoiceId) {
          return;
        }

        paidInvoiceRef.current = invoiceId;

        // Ghép thông tin hóa đơn mới nhất để lập phiếu thanh toán.
        const invoiceDaThanhToan = {
          ...selectedInvoice,
          ...hoaDon,
          chi_tiet:
            Array.isArray(hoaDon.chi_tiet) &&
            hoaDon.chi_tiet.length > 0
              ? hoaDon.chi_tiet
              : selectedInvoice.chi_tiet || [],
        };

        // Lưu thông tin giao dịch chuyển khoản.
        setLastReceipt({
          invoice: invoiceDaThanhToan,
          payment: {
            method: "chuyen_khoan",
            received: amountDue,
            change: 0,
            paidAt: new Date(),
            deposit:
              depositUsed > 0
                ? {
                    amount: depositUsed,
                    code: booking?.ma_dat_ban || "",
                  }
                : null,
          },
        });

        setSuccess(
          `Hóa đơn ${
            hoaDon.ma_hoa_don ||
            selectedInvoice.ma_hoa_don ||
            invoiceId
          } đã được thanh toán thành công qua QR.`
        );

        setError("");

        // Tải lại danh sách sau khi nhận được thanh toán.
        try {
          const [
            invoiceData,
            paidInvoiceData,
            orderData,
          ] = await Promise.all([
            loadInvoices(),
            loadPaidInvoices(),
            loadOrders(),
          ]);

          await loadPromos();

          if (!cancelled) {
            setInvoices(invoiceData);
            setPaidInvoices(paidInvoiceData);
            setOrders(orderData);

            // Đưa giao diện về trạng thái chưa chọn hóa đơn.
            setSelectedKey(null);
            setCustomerMoney("");
            setMethod("tien_mat");
            setQrError(false);
            setBooking(null);
            setApplyDeposit(true);
          }
        } catch (reloadError) {
          console.error(
            "Đã nhận thanh toán QR nhưng tải lại danh sách thất bại:",
            reloadError
          );

          // Dù tải lại danh sách thất bại,
          // vẫn đưa giao diện thanh toán về trạng thái ban đầu.
          if (!cancelled) {
            setSelectedKey(null);
            setCustomerMoney("");
            setMethod("tien_mat");
            setQrError(false);
            setBooking(null);
            setApplyDeposit(true);
          }
        }
      } catch (err) {
        console.warn(
          "[SEPAY - LỖI KIỂM TRA]",
          err?.response?.data ||
            err?.message ||
            err
        );
      } finally {
        checking = false;
      }
    };

    // Kiểm tra ngay khi bắt đầu theo dõi.
    checkPaymentStatus();

    // Tiếp tục kiểm tra định kỳ mỗi 3 giây.
    const timer = setInterval(
      checkPaymentStatus,
      3000
    );

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [
    selectedInvoice?.id,
    selectedInvoice,
    method,
    qrUrl,
    amountDue,
    depositUsed,
    booking?.ma_dat_ban,
    unwrapResponse,
    loadInvoices,
    loadPaidInvoices,
    loadOrders,
    loadPromos,
  ]);

  // ======================================================
  // LẬP HÓA ĐƠN TỪ ĐƠN GỌI MÓN
  // ======================================================

  const handleCreateInvoice = useCallback(
    async (order) => {
      // Kiểm tra đơn gọi món hợp lệ.
      if (!order?.id) {
        setError("Không xác định được đơn gọi món.");
        return;
      }

      // Không cho phép lập nhiều hóa đơn đồng thời
      // hoặc lập hóa đơn trong khi đang thanh toán.
      if (creatingId !== null || paying) {
        return;
      }

      setError("");
      setSuccess("");
      setLastReceipt(null);

      // Kiểm tra đơn được truyền vào có phải đơn đang chọn hay không.
      const isSelected =
        Number(selectedOrder?.id) === Number(order.id);

      // Xác định khuyến mãi được chọn cho đơn hiện tại.
      let promoToApply =
        isSelected && appliedPromo
          ? appliedPromo.promo
          : null;

      let discountToApply = 0;

      // Xác định nhân viên có chủ động bỏ khuyến mãi hay không.
      const optedOut =
        isSelected &&
        promoTouchedRef.current &&
        !appliedPromo;

      // Tải danh sách khuyến mãi mới nhất trước khi lập hóa đơn.
      if (promoToApply || !optedOut) {
        const freshList = await loadPromos();

        const subtotal = Number(order.tam_tinh || 0);

        if (promoToApply) {
          // Tìm lại khuyến mãi trong danh sách mới nhất.
          const fresh = freshList.find(
            (item) =>
              Number(item.id) === Number(promoToApply.id)
          );

          if (!fresh) {
            setSelectedPromoId("");

            setPromoMessage({
              type: "error",
              text: "Khuyến mãi đã bị xóa hoặc không còn tồn tại.",
            });

            setError(
              `Khuyến mãi ${promoToApply.ma} không còn tồn tại. Vui lòng chọn lại.`
            );

            return;
          }

          // Kiểm tra lại điều kiện áp dụng tại thời điểm lập hóa đơn.
          const ev = evaluatePromo(fresh, subtotal);

          if (!ev.ok) {
            setSelectedPromoId("");

            setPromoMessage({
              type: "error",
              text: ev.reason,
            });

            setError(
              `Khuyến mãi ${fresh.ma} không còn áp dụng được: ${
                ev.reason || "không còn hiệu lực"
              }. Vui lòng chọn lại.`
            );

            return;
          }

          promoToApply = fresh;
          discountToApply = ev.discount;
        } else {
          // Nếu chưa chọn khuyến mãi cụ thể,
          // tự tìm khuyến mãi có mức giảm cao nhất.
          const best = freshList
            .map((promo) => ({
              promo,
              ev: evaluatePromo(promo, subtotal),
            }))
            .filter(({ ev }) => ev.ok)
            .sort(
              (a, b) => b.ev.discount - a.ev.discount
            )[0];

          if (best) {
            promoToApply = best.promo;
            discountToApply = best.ev.discount;
          }
        }
      }

      // Hiển thị thông tin đơn và khuyến mãi trước khi xác nhận lập hóa đơn.
      const confirmed = window.confirm(
        `Tạo hóa đơn cho đơn ${
          order.ma_don || `#${order.id}`
        } tại bàn ${order.ma_ban || "chưa xác định"}?\nTạm tính: ${formatMoney(
          order.tam_tinh
        )}${
          promoToApply
            ? `\nKhuyến mãi ${promoToApply.ma}: -${formatMoney(
                discountToApply
              )}`
            : "\nKhông áp dụng khuyến mãi."
        }\nVAT và phụ thu sẽ được tính theo Cài đặt Admin.`
      );

      if (!confirmed) return;

      setCreatingId(order.id);

      try {
        // Lấy ID nhân viên đang đăng nhập từ sessionStorage.
        const staffId =
          Number(
            sessionStorage.getItem("nhan_vien_id")
          ) || null;

        // Chuẩn bị dữ liệu gửi backend để tạo hóa đơn.
        const payload = {
          nguoi_lap_id: staffId,
          khuyen_mai_id: promoToApply
            ? Number(promoToApply.id)
            : null,
          ma_khuyen_mai: promoToApply
            ? promoToApply.ma
            : null,
        };

        const response = await createInvoice(
          order.id,
          payload
        );

        // Kiểm tra trường hợp backend trả về thất bại.
        if (response?.data?.success === false) {
          throw new Error(
            response.data.message ||
              "Máy chủ không thể lập hóa đơn."
          );
        }

        const invoice = unwrapResponse(response);

        // Tải lại dữ liệu để cập nhật danh sách sau khi lập hóa đơn.
        await reloadAll();

        // Ưu tiên chọn hóa đơn theo ID backend vừa trả về.
        if (invoice?.id) {
          setSelectedKey(`invoice-${invoice.id}`);
        } else {
          // Nếu response không có ID, tìm hóa đơn theo đơn gọi món.
          const refreshed = await loadInvoices();

          const created = refreshed.find(
            (item) =>
              Number(item.don_goi_mon_id) ===
              Number(order.id)
          );

          if (created) {
            setSelectedKey(`invoice-${created.id}`);
          }
        }

        setCustomerMoney("");

        // Lấy thông tin VAT và phụ thu thực tế từ hóa đơn backend.
        const realSurcharge = Number(
          invoice?.tien_phu_thu || 0
        );

        const realTax = Number(
          invoice?.tien_thue || 0
        );

        const realTaxRate = Number(
          invoice?.ty_le_thue || 0
        );

        const baseMsg = `Đã lập hóa đơn cho đơn ${
          order.ma_don || `#${order.id}`
        }. Hóa đơn đang chờ thanh toán.`;

        // Cảnh báo nếu đã gửi khuyến mãi nhưng backend chưa ghi nhận giảm giá.
        if (
          promoToApply &&
          invoice &&
          Number(invoice.tien_giam || 0) <= 0
        ) {
          setSuccess(
            `${baseMsg} Cảnh báo: đã gửi mã ${promoToApply.ma} nhưng máy chủ chưa ghi nhận giảm giá. Vui lòng kiểm tra dữ liệu hóa đơn trong database.`
          );
        } else {
          setSuccess(
            `${baseMsg}${
              invoice
                ? ` VAT ${realTaxRate}%: ${formatMoney(
                    realTax
                  )}. Phụ thu: ${formatMoney(realSurcharge)}.`
                : ""
            }`
          );
        }
      } catch (err) {
        console.error("Lỗi lập hóa đơn:", err);

        setError(
          getErrorMessage(
            err,
            "Lập hóa đơn thất bại. Vui lòng kiểm tra trạng thái đơn và thử lại."
          )
        );

        // Cập nhật lại danh sách khuyến mãi khi lập hóa đơn thất bại.
        await loadPromos();
      } finally {
        setCreatingId(null);
      }
    },
    [
      selectedOrder,
      appliedPromo,
      creatingId,
      paying,
      loadPromos,
      reloadAll,
      loadInvoices,
      unwrapResponse,
      getErrorMessage,
    ]
  );

  // ======================================================
  // THANH TOÁN HÓA ĐƠN THỦ CÔNG
  // ======================================================

  const handlePay = useCallback(async () => {
    // Kiểm tra hóa đơn được chọn.
    if (!selectedInvoice) {
      setError("Vui lòng chọn hóa đơn cần thanh toán.");
      return;
    }

    // Không cho thanh toán lại hóa đơn đã hoàn tất.
    if (selectedInvoice.trang_thai === "da_thanh_toan") {
      setError("Hóa đơn này đã được thanh toán.");
      return;
    }

    // Chờ hoàn tất kiểm tra khuyến mãi trước khi thanh toán.
    if (checkingCustomerPromotion) {
      setError(
        "Đang kiểm tra khuyến mãi. Vui lòng chờ hoàn tất."
      );
      return;
    }

    const phone = String(customerPhone || "").trim();

    // Nếu có nhập số điện thoại, bắt buộc kiểm tra khuyến mãi
    // tương ứng với đúng hóa đơn và số điện thoại hiện tại.
    if (
      phone &&
      customerPromotionCheckedFor !==
        `${Number(selectedInvoice.id)}:${phone}`
    ) {
      setError(
        "Vui lòng kiểm tra khuyến mãi theo số điện thoại trước khi thanh toán."
      );
      return;
    }

    // Không thanh toán hóa đơn chưa có chi tiết món.
    if (items.length === 0) {
      setError(
        "Hóa đơn chưa có chi tiết món, không thể thanh toán."
      );
      return;
    }

    // Kiểm tra số tiền khách đưa khi thanh toán tiền mặt.
    if (
      method === "tien_mat" &&
      moneyReceived < amountDue
    ) {
      setError("Tiền khách đưa chưa đủ thanh toán.");
      return;
    }

    // Lưu lại dữ liệu hiện tại để sử dụng xuyên suốt quá trình thanh toán.
    const invoiceToPay = selectedInvoice;
    const paymentMethod = method;

    const receivedAmount =
      method === "tien_mat"
        ? moneyReceived
        : amountDue;

    const changeAmount =
      method === "tien_mat"
        ? change
        : 0;

    const depositAmount = depositUsed;
    const excessAmount = depositExcess;
    const bookingToPay = booking;

    // Xác nhận giao dịch trước khi gửi yêu cầu thanh toán.
    const confirmed = window.confirm(
      `Xác nhận thanh toán hóa đơn ${
        invoiceToPay.ma_hoa_don || invoiceToPay.id
      } với tổng tiền ${formatMoney(total)}?${
        depositAmount > 0
          ? `\nĐã trừ tiền cọc ${formatMoney(
              depositAmount
            )}.\nCòn phải thu: ${formatMoney(amountDue)}`
          : ""
      }`
    );

    if (!confirmed) return;

    setPaying(true);
    setError("");
    setSuccess("");
    setLastReceipt(null);

    try {
      // Lấy thông tin tài khoản đang đăng nhập.
      const currentUser = JSON.parse(
        sessionStorage.getItem("user") || "null"
      );

      // Xác định ID nhân viên thực hiện thu tiền.
      const nguoiThuId =
        Number(
          sessionStorage.getItem("nhan_vien_id")
        ) ||
        currentUser?.nhan_vien_id ||
        currentUser?.id ||
        currentUser?.nguoi_dung_id;

      if (!nguoiThuId) {
        throw new Error(
          "Không xác định được tài khoản thu ngân. Vui lòng đăng nhập lại."
        );
      }

      // Gửi thông tin thanh toán lên backend.
      const paymentResponse = await payInvoice(
        invoiceToPay.id,
        {
          so_tien: receivedAmount,
          phuong_thuc: paymentMethod,
          nguoi_thu_id: nguoiThuId,
          dat_ban_id:
            bookingToPay?.id ??
            invoiceToPay.dat_ban_id ??
            null,
          ten_khach: customerName.trim(),
          so_dien_thoai: customerPhone.trim(),
        }
      );

      if (paymentResponse?.data?.success === false) {
        throw new Error(
          paymentResponse.data.message ||
            "Thanh toán chưa thành công."
        );
      }

      // ==================================================
      // CẬP NHẬT TRẠNG THÁI ĐẶT BÀN SAU THANH TOÁN
      // ==================================================

      let bookingWarning = "";

      // Trường hợp hóa đơn chưa liên kết trực tiếp với đặt bàn
      // và không sử dụng tiền cọc, tìm đặt bàn theo bàn và đơn gọi món.
      if (
        !invoiceToPay.dat_ban_id &&
        depositAmount <= 0
      ) {
        try {
          const result = await getBookings();

          const list = Array.isArray(result)
            ? result
            : result?.data || [];

          const target = findBookingOfTable(
            list,
            invoiceToPay.ma_ban,
            invoiceToPay.don_goi_mon_id
          );

          // Nếu tìm thấy đặt bàn phù hợp thì chuyển sang hoàn thành.
          if (target) {
            await updateBookingStatus(
              target.id,
              "hoan_thanh"
            );
          }
        } catch (err) {
          const reason = getErrorMessage(
            err,
            "lỗi không xác định"
          );

          bookingWarning =
            ` Lưu ý: chưa đóng được đơn đặt bàn (${reason}).`;
        }
      }

      // ==================================================
      // LẤY LẠI HÓA ĐƠN MỚI NHẤT SAU THANH TOÁN
      // ==================================================

      let latestInvoice = invoiceToPay;

      try {
        const detailResponse = await getInvoiceById(
          invoiceToPay.id
        );

        const detailData = unwrapResponse(detailResponse);

        // Chỉ cập nhật nếu dữ liệu trả về đúng hóa đơn cần lấy.
        if (
          detailData &&
          Number(detailData.id) === Number(invoiceToPay.id)
        ) {
          latestInvoice = {
            ...invoiceToPay,
            ...detailData,
          };
        }
      } catch (detailError) {
        console.warn(
          "Không lấy được chi tiết hóa đơn mới nhất:",
          detailError
        );
      }

      // Đảm bảo phiếu thanh toán có danh sách món hợp lệ.
      const invoiceForReceipt = {
        ...latestInvoice,
        chi_tiet:
          Array.isArray(latestInvoice.chi_tiet) &&
          latestInvoice.chi_tiet.length > 0
            ? latestInvoice.chi_tiet
            : items,
      };

      // ==================================================
      // TẠO VÀ LƯU THÔNG TIN PHIẾU THANH TOÁN
      // ==================================================

      const receipt = {
        invoice: invoiceForReceipt,

        payment: {
          method: paymentMethod,
          received: receivedAmount,
          change: changeAmount,
          paidAt: new Date(),

          // Lưu thông tin tiền cọc nếu hóa đơn có khấu trừ tiền cọc.
          deposit:
            depositAmount > 0
              ? {
                  amount: depositAmount,
                  code: bookingToPay?.ma_dat_ban || "",
                }
              : null,
        },
      };

      setLastReceipt(receipt);

      // Thông báo kết quả thanh toán và các lưu ý liên quan đến tiền cọc.
      setSuccess(
        `Đã thanh toán hóa đơn ${
          invoiceToPay.ma_hoa_don ||
          invoiceToPay.id
        } thành công.${
          paymentMethod === "chuyen_khoan"
            ? " Giao dịch đã được ghi nhận."
            : ""
        }${
          depositAmount > 0
            ? ` Đã trừ tiền cọc ${formatMoney(
                depositAmount
              )}.`
            : ""
        }${
          excessAmount > 0
            ? ` Tiền cọc vượt hóa đơn ${formatMoney(
                excessAmount
              )}, cần hoàn lại cho khách.`
            : ""
        }${bookingWarning}`
      );

      // ==================================================
      // TẢI LẠI DANH SÁCH SAU KHI THANH TOÁN
      // ==================================================

      try {
        const [
          invoiceData,
          paidInvoiceData,
          orderData,
        ] = await Promise.all([
          loadInvoices(),
          loadPaidInvoices(),
          loadOrders(),
        ]);

        await loadPromos();

        setInvoices(invoiceData);
        setPaidInvoices(paidInvoiceData);
        setOrders(orderData);
      } catch (reloadError) {
        console.error(
          "Thanh toán thành công nhưng tải lại danh sách thất bại:",
          reloadError
        );
      }

      // Đưa các trường thanh toán về trạng thái ban đầu.
      setSelectedKey(null);
      setCustomerMoney("");
      setMethod("tien_mat");
      setQrError(false);
      setBooking(null);
      setApplyDeposit(true);
    } catch (err) {
      console.error("Lỗi thanh toán:", err);

      setError(
        getErrorMessage(
          err,
          "Thanh toán thất bại. Vui lòng thử lại."
        )
      );
    } finally {
      setPaying(false);
    }
  }, [
    selectedInvoice,
    items,
    method,
    moneyReceived,
    amountDue,
    change,
    depositUsed,
    depositExcess,
    booking,
    total,
    customerName,
    customerPhone,
    checkingCustomerPromotion,
    customerPromotionCheckedFor,
    loadInvoices,
    loadPaidInvoices,
    loadOrders,
    loadPromos,
    unwrapResponse,
    getErrorMessage,
  ]);

  // ======================================================
  // TÍNH TỔNG TIỀN CÁC HÓA ĐƠN ĐANG CHỜ THANH TOÁN
  // ======================================================

  const pendingTotal = invoices.reduce(
    (sum, invoice) =>
      sum + Number(invoice.tong_tien || 0),
    0
  );

  // ======================================================
  // XỬ LÝ CHỌN HÓA ĐƠN HOẶC ĐƠN GỌI MÓN
  // ======================================================

  const handleSelectRow = (row) => {
    // Reset ID hóa đơn đã ghi nhận thanh toán QR.
    paidInvoiceRef.current = null;

    setSelectedKey(row.key);
    setCustomerMoney("");
    setError("");
    setSuccess("");
    setLastReceipt(null);

    // Xóa kết quả kiểm tra khuyến mãi VIP của dòng trước.
    setCustomerPromotionResult(null);
    setCustomerPromotionError("");
    setCustomerPromotionCheckedFor("");
  };

  // Xử lý khi nhân viên thay đổi lựa chọn khuyến mãi.
  const handleSelectPromo = (value) => {
    promoTouchedRef.current = true;
    setSelectedPromoId(value);
    setPromoMessage(null);
  };

  // ======================================================
  // ĐÓNG GÓI PROPS CHO COMPONENT DANH SÁCH THANH TOÁN
  // ======================================================

  const danhSachProps = {
    invoices,
    paidInvoices,
    paidRows,
    ordersWithoutInvoice,
    combinedList,
    selectedKey,
    keyword,
    loading,
    creatingId,

    // Các hàm xử lý tìm kiếm, chọn dòng và lập hóa đơn.
    onKeywordChange: setKeyword,
    onSelectRow: handleSelectRow,
    onCreateInvoice: handleCreateInvoice,
  };

  // ======================================================
  // ĐÓNG GÓI PROPS CHO COMPONENT CHI TIẾT THANH TOÁN
  // ======================================================

  const chiTietProps = {
    // Thông tin hóa đơn hoặc đơn gọi món đang chọn.
    selectedRow,
    selectedOrder,
    selectedInvoice,
    items,
    creatingId,
    onCreateInvoice: handleCreateInvoice,

    // Thông tin và thao tác khuyến mãi.
    promos,
    promoOptions,
    promoLoadError,
    selectedPromoId,
    promoCode,
    promoMessage,
    appliedPromo,
    orderSubtotal,
    previewDiscount,
    previewAfterDiscount,
    onSelectPromo: handleSelectPromo,
    onPromoCodeChange: setPromoCode,
    onApplyPromoCode: handleApplyPromoCode,

    // Thông tin đặt bàn và xử lý tiền cọc.
    booking,
    bookingLoading,
    bookingLinked,
    bookingDeposit,
    bookingDepositPending,
    applyDeposit,
    setApplyDeposit,
    depositUsed,
    depositExcess,
    amountDue,
    total,

    // Thông tin khách hàng.
    customerName,
    setCustomerName,
    customerPhone,
    setCustomerPhone,

    // Kiểm tra khuyến mãi VIP theo số điện thoại.
    onCheckCustomerPromotion: handleCheckCustomerPromotion,
    checkingCustomerPromotion,
    customerPromotionResult,
    customerPromotionError,

    // Phương thức và thông tin tiền thanh toán.
    method,
    setMethod,
    customerMoney,
    setCustomerMoney,
    moneyReceived,
    change,

    // Thông tin ngân hàng và mã QR chuyển khoản.
    bankInfo,
    bankConfigured,
    qrUrl,
    qrError,
    setQrError,
    transferContent,

    // Trạng thái và thao tác xác nhận thanh toán.
    paying,
    onPay: handlePay,

    // Thông tin nhà hàng và phiếu thanh toán gần nhất.
    restaurantInfo,
    lastReceipt,
  };

  // ======================================================
  // TRẢ DỮ LIỆU VÀ HÀM XỬ LÝ CHO COMPONENT SỬ DỤNG HOOK
  // ======================================================

  return {
    invoices,
    paidInvoices,
    ordersWithoutInvoice,
    loading,
    error,
    success,
    lastReceipt,
    setLastReceipt,
    restaurantInfo,
    pendingTotal,
    combinedList,
    reloadAll,
    danhSachProps,
    chiTietProps,
  };
}
