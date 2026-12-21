
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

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

import {
  formatMoney,
  getData,
  buildQrUrl,
  DEFAULT_RESTAURANT_INFO,
  DEFAULT_BANK_INFO,
  evaluatePromo,
  findBookingOfTable,
} from "../utils/thanhToanUtils";

export function useThanhToan() {
  const [invoices, setInvoices] = useState([]);
  const [paidInvoices, setPaidInvoices] = useState([]);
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

  const [booking, setBooking] = useState(null);
  const [applyDeposit, setApplyDeposit] = useState(true);
  const [bookingLoading, setBookingLoading] = useState(false);

  // =====================================================
  // KHUYẾN MÃI VIP
  // =====================================================

  const [checkingCustomerPromotion, setCheckingCustomerPromotion] =
    useState(false);

  const [customerPromotionResult, setCustomerPromotionResult] =
    useState(null);

  const [customerPromotionError, setCustomerPromotionError] =
    useState("");

  const [customerPromotionCheckedFor, setCustomerPromotionCheckedFor] =
    useState("");

  const promoTouchedRef = useRef(false);
  const paidInvoiceRef = useRef(null);

  // =====================================================
  // CHUẨN HÓA RESPONSE API
  // =====================================================

  const unwrapResponse = useCallback((response) => {
    return (
      response?.data?.data ??
      response?.data ??
      response
    );
  }, []);

  const getErrorMessage = useCallback((err, fallback) => {
    return (
      err?.response?.data?.message ||
      err?.response?.data?.error ||
      err?.message ||
      fallback
    );
  }, []);

  // =====================================================
  // LẤY DỮ LIỆU API
  // =====================================================

  const loadInvoices = useCallback(async () => {
    const response = await getPendingInvoices();
    const data = getData(response);

    return Array.isArray(data) ? data : [];
  }, []);

  const loadPaidInvoices = useCallback(async () => {
    const response = await getPaidInvoices();
    const data = getData(response);

    return Array.isArray(data) ? data : [];
  }, []);

  const loadOrders = useCallback(async () => {
    const response = await getOrders();
    const data = getData(response);

    return Array.isArray(data) ? data : [];
  }, []);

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

  // =====================================================
  // TẢI LẠI TOÀN BỘ DỮ LIỆU
  // =====================================================

  const reloadAll = useCallback(async () => {
    setLoading(true);
    setError("");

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
      setPaidInvoices(paidInvoiceData);
      setOrders(orderData);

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

  useEffect(() => {
    reloadAll();
  }, [reloadAll]);

  // =====================================================
  // CÀI ĐẶT NHÀ HÀNG
  // =====================================================

  useEffect(() => {
    let cancelled = false;

    fetchStaffSettings()
      .then(({ restaurant, bank }) => {
        if (cancelled) return;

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

  // =====================================================
  // DANH SÁCH ĐƠN CHƯA CÓ HÓA ĐƠN
  // =====================================================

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

  // =====================================================
  // GỘP DANH SÁCH HÓA ĐƠN VÀ ĐƠN GỌI MÓN
  // =====================================================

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
      .filter(
        (item) => !q || item.searchText.includes(q)
      )
      .sort((a, b) => b.date - a.date);
  }, [invoices, ordersWithoutInvoice, keyword]);

  // =====================================================
  // DANH SÁCH HÓA ĐƠN ĐÃ THANH TOÁN
  // =====================================================

  const paidRows = useMemo(() => {
    const q = keyword.trim().toLowerCase();

    return paidInvoices
      .map((invoice) => ({
        type: "paid_invoice",
        key: `paid_invoice_${invoice.id}`,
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
      }))
      .filter(
        (item) => !q || item.searchText.includes(q)
      )
      .sort((a, b) => b.date - a.date);
  }, [paidInvoices, keyword]);

  // =====================================================
  // HÓA ĐƠN ĐANG ĐƯỢC CHỌN
  // =====================================================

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

  const selectedInvoice =
    selectedRow?.type === "invoice" ||
    selectedRow?.type === "paid_invoice"
      ? selectedRow.data
      : null;

  const selectedOrder =
    selectedRow?.type === "order"
      ? selectedRow.data
      : null;

  // =====================================================
  // THÔNG TIN ĐẶT BÀN
  // =====================================================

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
        const result = await getBookings();

        const list = Array.isArray(result)
          ? result
          : result?.data || [];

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

  // =====================================================
  // THÔNG TIN KHÁCH HÀNG
  // =====================================================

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

  // =====================================================
  // RESET KẾT QUẢ VIP KHI ĐỔI HÓA ĐƠN / SỐ ĐIỆN THOẠI
  // =====================================================

  useEffect(() => {
    setCustomerPromotionResult(null);
    setCustomerPromotionError("");
    setCustomerPromotionCheckedFor("");
  }, [selectedKey, customerPhone]);

  // =====================================================
  // KIỂM TRA VÀ ÁP DỤNG KHUYẾN MÃI THEO SỐ ĐIỆN THOẠI
  // =====================================================

  const handleCheckCustomerPromotion = useCallback(async () => {
    if (!selectedInvoice?.id) {
      setCustomerPromotionError(
        "Vui lòng chọn hóa đơn cần kiểm tra."
      );
      return;
    }

    if (selectedInvoice.trang_thai === "da_thanh_toan") {
      setCustomerPromotionError(
        "Hóa đơn đã thanh toán, không thể áp dụng khuyến mãi."
      );
      return;
    }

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

      // Tải lại hóa đơn sau khi backend cập nhật.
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

      setCustomerPromotionResult({
        ...result,
        hoa_don: updatedInvoice,
      });

      setCustomerPromotionCheckedFor(
        `${invoiceId}:${phone}`
      );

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

  // =====================================================
  // KHUYẾN MÃI CHO ĐƠN CHƯA LẬP HÓA ĐƠN
  // =====================================================

  const orderSubtotal = Number(
    selectedOrder?.tam_tinh || 0
  );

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

  // =====================================================
  // ÁP DỤNG MÃ KHUYẾN MÃI
  // =====================================================

  const handleApplyPromoCode = useCallback(() => {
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
  }, [promoCode, promos, orderSubtotal]);

  // =====================================================
  // TÍNH TIỀN HÓA ĐƠN
  // =====================================================

  const items = selectedInvoice?.chi_tiet || [];

  const total = Number(
    selectedInvoice?.tong_tien || 0
  );

  const bookingDeposit =
    booking &&
    booking.trang_thai_coc === "da_thanh_toan"
      ? Number(booking.tien_coc || 0)
      : 0;

  const bookingDepositPending =
    Boolean(booking) &&
    booking.trang_thai_coc === "cho_thanh_toan";

  const deductDeposit = applyDeposit || bookingLinked;

  const depositUsed =
    selectedInvoice && deductDeposit
      ? Math.min(bookingDeposit, total)
      : 0;

  const depositExcess = deductDeposit
    ? Math.max(0, bookingDeposit - total)
    : 0;

  const amountDue = Math.max(
    0,
    total - depositUsed
  );

  const moneyReceived = Number(customerMoney || 0);

  const change = Math.max(
    0,
    moneyReceived - amountDue
  );

  // =====================================================
  // QR CHUYỂN KHOẢN
  // =====================================================

  const transferContent = (
    selectedInvoice?.ma_hoa_don ||
    `HD${selectedInvoice?.id ?? ""}`
  )
    .replace(/[^a-zA-Z0-9 ]/g, "")
    .slice(0, 25);

  const bankConfigured = Boolean(
    bankInfo.bankId && bankInfo.accountNo
  );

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

  useEffect(() => {
    setQrError(false);
  }, [qrUrl]);

  // =====================================================
  // TỰ ĐỘNG NHẬN THANH TOÁN QR SEPAY
  // =====================================================

  useEffect(() => {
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

    const checkPaymentStatus = async () => {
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

        if (Number(hoaDon.id) !== invoiceId) {
          return;
        }

        const trangThai = String(
          hoaDon.trang_thai || ""
        )
          .trim()
          .toLowerCase();

        if (trangThai !== "da_thanh_toan") {
          return;
        }

        completed = true;

        if (Number(paidInvoiceRef.current) === invoiceId) {
          return;
        }

        paidInvoiceRef.current = invoiceId;

        const invoiceDaThanhToan = {
          ...selectedInvoice,
          ...hoaDon,
          chi_tiet:
            Array.isArray(hoaDon.chi_tiet) &&
            hoaDon.chi_tiet.length > 0
              ? hoaDon.chi_tiet
              : selectedInvoice.chi_tiet || [],
        };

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

    checkPaymentStatus();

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

  // =====================================================
  // LẬP HÓA ĐƠN
  // =====================================================

  const handleCreateInvoice = useCallback(
    async (order) => {
      if (!order?.id) {
        setError("Không xác định được đơn gọi món.");
        return;
      }

      if (creatingId !== null || paying) {
        return;
      }

      setError("");
      setSuccess("");
      setLastReceipt(null);

      const isSelected =
        Number(selectedOrder?.id) === Number(order.id);

      let promoToApply =
        isSelected && appliedPromo
          ? appliedPromo.promo
          : null;

      let discountToApply = 0;

      const optedOut =
        isSelected &&
        promoTouchedRef.current &&
        !appliedPromo;

      // Tải danh sách khuyến mãi mới nhất trước khi lập hóa đơn.
      if (promoToApply || !optedOut) {
        const freshList = await loadPromos();

        const subtotal = Number(order.tam_tinh || 0);

        if (promoToApply) {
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
        const staffId =
          Number(
            sessionStorage.getItem("nhan_vien_id")
          ) || null;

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

        if (response?.data?.success === false) {
          throw new Error(
            response.data.message ||
              "Máy chủ không thể lập hóa đơn."
          );
        }

        const invoice = unwrapResponse(response);

        await reloadAll();

        if (invoice?.id) {
          setSelectedKey(`invoice-${invoice.id}`);
        } else {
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

  // =====================================================
  // THANH TOÁN THỦ CÔNG
  // =====================================================

  const handlePay = useCallback(async () => {
    if (!selectedInvoice) {
      setError("Vui lòng chọn hóa đơn cần thanh toán.");
      return;
    }

    if (selectedInvoice.trang_thai === "da_thanh_toan") {
      setError("Hóa đơn này đã được thanh toán.");
      return;
    }

    if (checkingCustomerPromotion) {
      setError(
        "Đang kiểm tra khuyến mãi. Vui lòng chờ hoàn tất."
      );
      return;
    }

    const phone = String(customerPhone || "").trim();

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

    if (items.length === 0) {
      setError(
        "Hóa đơn chưa có chi tiết món, không thể thanh toán."
      );
      return;
    }

    if (
      method === "tien_mat" &&
      moneyReceived < amountDue
    ) {
      setError("Tiền khách đưa chưa đủ thanh toán.");
      return;
    }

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
      const currentUser = JSON.parse(
        sessionStorage.getItem("user") || "null"
      );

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

      // =================================================
      // CẬP NHẬT TRẠNG THÁI ĐẶT BÀN
      // =================================================

      let bookingWarning = "";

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

      // =================================================
      // LẤY LẠI HÓA ĐƠN MỚI NHẤT SAU THANH TOÁN
      // =================================================

      let latestInvoice = invoiceToPay;

      try {
        const detailResponse = await getInvoiceById(
          invoiceToPay.id
        );

        const detailData = unwrapResponse(detailResponse);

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

      const invoiceForReceipt = {
        ...latestInvoice,
        chi_tiet:
          Array.isArray(latestInvoice.chi_tiet) &&
          latestInvoice.chi_tiet.length > 0
            ? latestInvoice.chi_tiet
            : items,
      };

      // =================================================
      // LƯU THÔNG TIN PHIẾU THANH TOÁN
      // =================================================

      const receipt = {
        invoice: invoiceForReceipt,

        payment: {
          method: paymentMethod,
          received: receivedAmount,
          change: changeAmount,
          paidAt: new Date(),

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

      // =================================================
      // TẢI LẠI DANH SÁCH SAU THANH TOÁN
      // =================================================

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

  // =====================================================
  // TỔNG TIỀN HÓA ĐƠN CHỜ THANH TOÁN
  // =====================================================

  const pendingTotal = invoices.reduce(
    (sum, invoice) =>
      sum + Number(invoice.tong_tien || 0),
    0
  );

  // =====================================================
  // CHỌN HÓA ĐƠN
  // =====================================================

  const handleSelectRow = (row) => {
    paidInvoiceRef.current = null;

    setSelectedKey(row.key);
    setCustomerMoney("");
    setError("");
    setSuccess("");
    setLastReceipt(null);

    setCustomerPromotionResult(null);
    setCustomerPromotionError("");
    setCustomerPromotionCheckedFor("");
  };

  const handleSelectPromo = (value) => {
    promoTouchedRef.current = true;
    setSelectedPromoId(value);
    setPromoMessage(null);
  };

  // =====================================================
  // PROPS DANH SÁCH
  // =====================================================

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
    onKeywordChange: setKeyword,
    onSelectRow: handleSelectRow,
    onCreateInvoice: handleCreateInvoice,
  };

  // =====================================================
  // PROPS CHI TIẾT
  // =====================================================

  const chiTietProps = {
    selectedRow,
    selectedOrder,
    selectedInvoice,
    items,
    creatingId,
    onCreateInvoice: handleCreateInvoice,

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

    customerName,
    setCustomerName,
    customerPhone,
    setCustomerPhone,

    // KIỂM TRA KHUYẾN MÃI VIP
    onCheckCustomerPromotion: handleCheckCustomerPromotion,
    checkingCustomerPromotion,
    customerPromotionResult,
    customerPromotionError,

    method,
    setMethod,
    customerMoney,
    setCustomerMoney,
    moneyReceived,
    change,

    bankInfo,
    bankConfigured,
    qrUrl,
    qrError,
    setQrError,
    transferContent,

    paying,
    onPay: handlePay,
    restaurantInfo,
    lastReceipt,
  };

  // =====================================================
  // RETURN
  // =====================================================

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
