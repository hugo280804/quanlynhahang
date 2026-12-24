import { useEffect, useMemo, useState } from "react";
import staffApi from "../../services/staffApi";
import {
  layDanhSachDatBan,
  layChiTietDatBan,
  capNhatTrangThaiDatBan,
} from "../../services/datBanService";
import {
  formatMoney,
  getImageUrl,
  getOrderItems,
  getTableOrderInfo,
  BOOKING_ACTIVE,
  SEATED_KEY,
  BOOKING_LINK_KEY,
  getBookingItems,
  getItemName,
  parseTime,
  formatHM,
  pickNextBooking,
  getTableStatus,
  ITEM_STATUS,
  btnPrimary,
  btnGhost,
  inputStyle,
  PanelHeader,
  Thumb,
  panel,
  chip,
} from "./goiMonShared";
import SoDoBan from "./SoDoBan";

export default function GoiMon() {
  const [tables, setTables] = useState([]);
  const [dishes, setDishes] = useState([]);
  const [areas, setAreas] = useState([]);
  const [combos, setCombos] = useState([]);
  const [orders, setOrders] = useState([]);
  const [datBan, setDatBan] = useState([]);
  const [bookingItems, setBookingItems] = useState({});
  const [addPreItems, setAddPreItems] = useState(true);
  // null = theo mặc định (tới giờ -> khách đã đặt, còn xa -> khách vãng lai); true/false = nhân viên chọn
  const [seatBookingChoice, setSeatBookingChoice] = useState(null);
  // Đơn đặt bàn khách đã vào bàn -> không hiện lại trên sơ đồ (dự phòng khi API chưa cập nhật kịp)
  const [seatedBookingIds, setSeatedBookingIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(SEATED_KEY)) || [];
    } catch {
      return [];
    }
  });

  const [tableId, setTableId] = useState("");
  const [order, setOrder] = useState(null);

  const [category, setCategory] = useState("all");
  const [areaFilter, setAreaFilter] = useState("all");
  const [tableFilter, setTableFilter] = useState("all");
  const [keyword, setKeyword] = useState("");
  const [menuType, setMenuType] = useState("dish");

  const [note, setNote] = useState("");
  const [savedNote, setSavedNote] = useState("");
  const [message, setMessage] = useState(null);

  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [addingComboId, setAddingComboId] = useState(null);

  // Chỉ dùng trên màn hình nhỏ: "ban" | "menu" | "don"
  const [tab, setTab] = useState("menu");

  const employeeId = sessionStorage.getItem("nhan_vien_id");

  const fail = (error, fallback) =>
    setMessage({ type: "error", text: error?.response?.data?.message || error?.message || fallback });
  const ok = (text) => setMessage({ type: "success", text });

  // ========== TẢI DỮ LIỆU ==========
  async function loadData() {
    try {
      const [t, d, a, c, o, db] = await Promise.all([
        staffApi.getTables(),
        staffApi.getDishes(),
        staffApi.getAreas(),
        typeof staffApi.getCombos === "function"
          ? staffApi.getCombos()
          : Promise.resolve({ data: { data: [] } }),
        staffApi.getOrders().catch(() => ({ data: { data: [] } })),
        layDanhSachDatBan()
          .then((x) => (Array.isArray(x) ? x : x?.data || []))
          .catch(() => []),
      ]);
      setTables(t.data?.data || []);
      setDishes(d.data?.data || []);
      setAreas(a.data?.data || []);
      setCombos(c.data?.data || []);
      // API danh sách đơn có thể không kèm tên món -> tải chi tiết cho các bàn đang phục vụ
      const activeIds = new Set(
        (t.data?.data || []).filter((x) => x.don_id).map((x) => Number(x.don_id))
      );
      const enriched = await Promise.all(
        (o.data?.data || []).map(async (x) => {
          if (!activeIds.has(Number(x.id))) return x;
          if (getOrderItems(x).every((i) => i.ten_mon || i.ten_combo)) return x;
          try {
            const r = await staffApi.getOrder(x.id);
            return r.data?.data || x;
          } catch {
            return x;
          }
        })
      );
      setOrders(enriched);
      setDatBan(db);
    } catch (error) {
      fail(error, "Không tải được dữ liệu nhà hàng.");
    }
  }

  useEffect(() => {
    loadData();
  }, []);
  // Cập nhật thời gian khách đã ngồi mỗi phút
  useEffect(() => {
    const timer = setInterval(() => {
      setClockNow(Date.now());
    }, 60000);

    return () => clearInterval(timer);
  }, []);

  // Tự làm mới sơ đồ bàn mỗi 10 giây để thấy món bếp vừa xong / đơn đặt mới
  useEffect(() => {
    if (tableId) return;
    const timer = setInterval(loadData, 10000);
    return () => clearInterval(timer);
  }, [tableId]);

  // ========== DỮ LIỆU HIỂN THỊ ==========
  const categories = useMemo(() => {
    const map = new Map();
    dishes.forEach((dish) => {
      if (dish.danh_muc_id != null) map.set(String(dish.danh_muc_id), dish.ten_danh_muc);
    });
    return [...map.entries()];
  }, [dishes]);

  // Đơn gọi món theo id, dùng để hiện lên bàn qua table.don_id
  const ordersById = useMemo(() => new Map(orders.map((o) => [Number(o.id), o])), [orders]);

  const readyTableCount = useMemo(
    () =>
      tables.filter(
        (t) => t.don_id && getTableOrderInfo(ordersById.get(Number(t.don_id)))?.ready > 0
      ).length,
    [tables, ordersById]
  );

  // Đơn đặt bàn hôm nay, gom theo mã bàn
  const bookingsByTable = useMemo(() => {
    const today = new Date().toDateString();
    const map = new Map();

    datBan
      .filter(
        (b) =>
          BOOKING_ACTIVE.includes(b.trang_thai) && b.ma_ban && !seatedBookingIds.includes(b.id)
      )
      .forEach((b) => {
        const t = parseTime(b.thoi_gian_dat);
        if (!t || t.toDateString() !== today) return;
        const key = String(b.ma_ban);
        if (!map.has(key)) map.set(key, []);
        map.get(key).push({ ...b, _t: t });
      });

    map.forEach((list) => list.sort((a, b) => a._t - b._t));
    return map;
  }, [datBan, seatedBookingIds]);

  // Trạng thái bàn có tính đến đơn đặt: bàn trống mà sắp có khách (trong 2 giờ) => "Đã đặt"
  const getStatus = (table) => {
    const base = getTableStatus(table);
    if (base.key !== "trong") return base;
    const next = pickNextBooking(bookingsByTable.get(String(table.ma_ban)));
    if (next && (next._t.getTime() - Date.now()) / 60000 <= 120)
      return getTableStatus({ trang_thai: "da_dat" });
    return base;
  };

  // Tải món khách đặt trước cho các đơn đặt đang hiện trên bàn (mỗi đơn chỉ tải một lần)
  useEffect(() => {
    const ids = [];
    bookingsByTable.forEach((list) => {
      const b = pickNextBooking(list);
      if (b && bookingItems[b.id] === undefined) ids.push(b.id);
    });
    if (!ids.length) return;

    setBookingItems((prev) => {
      const next = { ...prev };
      ids.forEach((id) => {
        if (next[id] === undefined) next[id] = null; // đang tải
      });
      return next;
    });

    ids.forEach(async (id) => {
      try {
        const detail = await layChiTietDatBan(id);
        setBookingItems((prev) => ({ ...prev, [id]: getBookingItems(detail) }));
      } catch {
        // lỗi -> bỏ khóa để lần làm mới sau tự thử lại
        setBookingItems((prev) => {
          const next = { ...prev };
          delete next[id];
          return next;
        });
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bookingsByTable]);

  const filteredDishes = useMemo(() => {
    const s = keyword.trim().toLowerCase();
    return dishes.filter(
      (dish) =>
        (category === "all" || String(dish.danh_muc_id) === category) &&
        (!s || dish.ten?.toLowerCase().includes(s))
    );
  }, [dishes, category, keyword]);

  const availableCombos = useMemo(() => {
    const s = keyword.trim().toLowerCase();
    return combos.filter((combo) => {
      const match =
        !s ||
        String(combo.ten || "").toLowerCase().includes(s) ||
        String(combo.ma_combo || "").toLowerCase().includes(s);
      const parts = Array.isArray(combo.mon_an) ? combo.mon_an : [];
      return (
        match &&
        combo.trang_thai === "dang_ban" &&
        parts.every((item) => item.trang_thai_mon === "dang_ban")
      );
    });
  }, [combos, keyword]);

  const orderItems = getOrderItems(order);
  const mainOrderItems = orderItems.filter((item) => !item.combo_cha_id);
  const validItems = mainOrderItems.filter((item) => item.trang_thai !== "da_huy");
  const total = validItems.reduce((s, i) => s + Number(i.so_luong || 0) * Number(i.don_gia || 0), 0);
  const itemCount = validItems.reduce((s, i) => s + Number(i.so_luong || 0), 0);
  const unsentCount = validItems.filter((i) => i.trang_thai === "chua_gui").length;
  const availableCount = tables.filter((t) => getStatus(t).key === "trong").length;
  const isOrderOpen = order?.trang_thai === "dang_mo";
  const selectedTable = tables.find((t) => String(t.id) === tableId);
  const selectedBooking = selectedTable
    ? pickNextBooking(bookingsByTable.get(String(selectedTable.ma_ban)))
    : null;
  const selectedPreItems = selectedBooking ? bookingItems[selectedBooking.id] : undefined;
  // Còn hơn 60 phút nữa mới tới giờ hẹn -> mặc định coi là khách vãng lai, không đụng tới đơn đặt
  const bookingImminent = selectedBooking
    ? (selectedBooking._t.getTime() - Date.now()) / 60000 <= 60
    : false;
  const seatBooking = seatBookingChoice ?? bookingImminent;
  const activeBooking = seatBooking ? selectedBooking : null; // đơn đặt sẽ được đóng / lấy món khi tạo đơn
  const preCount = Array.isArray(selectedPreItems)
    ? selectedPreItems.filter((i) => !i.combo_cha_id).length
    : 0;
  const busy = loading || actionLoading;

  // ========== CHỌN BÀN / ĐƠN ==========
  async function selectExistingOrder(id) {
    try {
      const response = await staffApi.getOrder(id);
      const selected = response.data?.data;
      if (!selected) throw new Error("Không tìm thấy thông tin đơn hàng.");
      setOrder(selected);
      setTableId(String(selected.ban_id ?? ""));
      const current = selected.ghi_chu ?? "";
      setNote(current);
      setSavedNote(current);
      return true;
    } catch (error) {
      fail(error, "Không tải được chi tiết đơn.");
      return false;
    }
  }

  async function handleSelectTable(table) {
    if (table.trang_thai === "bao_tri") return;
    setTableId(String(table.id));
    setSeatBookingChoice(null);
    setMessage(null);
    if (table.don_id) {
      if (await selectExistingOrder(table.don_id)) setTab("menu");
    } else {
      setOrder(null);
      setNote("");
      setSavedNote("");
      setTab("don");
    }
  }

  // ========== TẠO ĐƠN ==========
  async function createOrder() {
    if (!tableId) {
      setMessage({ type: "error", text: "Vui lòng chọn bàn." });
      return;
    }

    if (!employeeId) {
      setMessage({ type: "error", text: "Không xác định được nhân viên đăng nhập." });
      return;
    }

    if (activeBooking && selectedPreItems == null) {
      setMessage({ type: "error", text: "Đang tải món đặt trước, vui lòng thử lại." });
      return;
    }

    setLoading(true);
    setMessage(null);

    try {
      const bookingId = activeBooking ? Number(activeBooking.id) : null;

      // 1. Tạo đơn gọi món
      const response = await staffApi.createOrder({
        ban_id: Number(tableId),
        nhan_vien_id: Number(employeeId),
        so_khach: Number(activeBooking?.so_nguoi) || 1,
        ghi_chu: note.trim(),
        dat_ban_id: bookingId,
      });

      const created = response.data?.data;

      if (!created?.id) {
        throw new Error("Tạo đơn thất bại: không nhận được mã đơn.");
      }

      let transferErrors = [];

      // 2. Chuyển món đặt trước vào đơn gọi món
      if (activeBooking && addPreItems && selectedPreItems?.length > 0) {
        for (const item of selectedPreItems) {
          try {
            const payload = {
              chi_tiet_dat_ban_id: Number(item.id),
              so_luong: Number(item.so_luong) || 1,
            };

            if (item.combo_id || item.loai === "combo" || item.loai_chi_tiet === "combo") {
              await staffApi.addCombo(created.id, {
                ...payload,
                combo_id: Number(item.combo_id || item.mon_an_id),
              });
            } else {
              await staffApi.addItem(created.id, {
                ...payload,
                mon_an_id: Number(item.mon_an_id),
              });
            }
          } catch (error) {
            transferErrors.push(
              `${getItemName(item)}: ${
                error.response?.data?.message || error.message
              }`
            );
          }
        }
      }

      // 3. Đánh dấu khách đã nhận bàn
      if (activeBooking) {
        const seatError = await markBookingSeated(activeBooking.id, created.id);

        if (seatError) {
          transferErrors.push(`Cập nhật nhận bàn: ${seatError}`);
        }
      }

      // 4. Tải lại đơn mới nhất
      const detail = await staffApi.getOrder(created.id);
      const full = detail.data?.data || created;

      setOrder(full);
      setTableId(String(full.ban_id ?? tableId));

      await loadData();

      if (transferErrors.length > 0) {
        setMessage({
          type: "error",
          text: `Đơn đã tạo nhưng có lỗi: ${transferErrors.join("; ")}`,
        });
      } else {
        setMessage({
          type: "success",
          text: "Tạo đơn gọi món thành công.",
        });
      }

      setTab("menu");
    } catch (error) {
      setMessage({
        type: "error",
        text: error.response?.data?.message || error.message || "Không thể tạo đơn.",
      });
    } finally {
      setLoading(false);
    }
  }

  const [clockNow, setClockNow] = useState(Date.now());

  function markWalkIn(orderId) {
    try {
      const links = JSON.parse(localStorage.getItem(BOOKING_LINK_KEY)) || {};
      links[orderId] = null; // null = đơn này KHÔNG thuộc đơn đặt bàn nào
      localStorage.setItem(BOOKING_LINK_KEY, JSON.stringify(links));
    } catch {
      // bỏ qua nếu trình duyệt chặn localStorage
    }
  }

  async function markBookingSeated(id, orderId) {
    if (orderId) {
      try {
        const links = JSON.parse(localStorage.getItem(BOOKING_LINK_KEY)) || {};
        links[orderId] = id;
        localStorage.setItem(BOOKING_LINK_KEY, JSON.stringify(links));
      } catch {
        // bỏ qua nếu trình duyệt chặn localStorage
      }
    }

    setSeatedBookingIds((prev) => {
      const next = prev.includes(id) ? prev : [...prev, id];
      try {
        localStorage.setItem(SEATED_KEY, JSON.stringify(next.slice(-200)));
      } catch {
        // bỏ qua nếu trình duyệt chặn localStorage
      }
      return next;
    });
    try {
      await capNhatTrangThaiDatBan(id, "hoan_thanh");
      return null;
    } catch (err) {
      // API lỗi: vẫn ẩn trên máy này nhờ danh sách đã lưu ở trên
      return err?.response?.data?.message || err?.message || "lỗi không xác định";
    }
  }

  // Nhân viên tự đóng đơn đặt (ví dụ khách không đến hoặc đơn đặt bị sót)
  async function closeBooking(b) {
    if (!window.confirm(`Đóng đơn đặt của ${b.ten_khach || "khách"} (${formatHM(b._t)})?`)) return;
    const err = await markBookingSeated(b.id);
    if (err) setMessage({ type: "error", text: `Đã ẩn đơn đặt trên máy này nhưng chưa cập nhật được hệ thống: ${err}` });
    else ok("Đã đóng đơn đặt bàn.");
    await loadData();
  }

  function resetOrder() {
    setSeatBookingChoice(null);
    setOrder(null);
    setTableId("");
    setNote("");
    setSavedNote("");
    setMessage(null);
    setTab("menu");
  }

  // ========== GHI CHÚ ==========
  async function saveOrderNote() {
    if (!order?.id) return setMessage({ type: "error", text: "Vui lòng chọn hoặc tạo đơn hàng trước." });
    if (!isOrderOpen) return setMessage({ type: "error", text: "Đơn hàng đã đóng, không thể sửa ghi chú." });

    const noteToSave = note.trim();
    if (noteToSave === savedNote.trim()) return ok("Ghi chú chưa có thay đổi.");
    if (typeof staffApi.updateOrderNote !== "function")
      return setMessage({ type: "error", text: "staffApi.js chưa khai báo updateOrderNote." });

    setActionLoading(true);
    setMessage(null);

    try {
      const response = await staffApi.updateOrderNote(order.id, { ghi_chu: noteToSave });
      if (response.data?.success === false)
        throw new Error(response.data.message || "Không thể lưu ghi chú.");

      const detail = await staffApi.getOrder(order.id);
      const updated = detail.data?.data;
      const updatedNote = updated?.ghi_chu ?? response.data?.data?.ghi_chu ?? noteToSave;

      setOrder({ ...(updated || order), ghi_chu: updatedNote });
      setNote(updatedNote);
      setSavedNote(updatedNote);

      await loadData();
      ok("Đã lưu ghi chú đơn hàng.");
    } catch (error) {
      fail(error, "Không lưu được ghi chú. Vui lòng kiểm tra backend.");
    } finally {
      setActionLoading(false);
    }
  }

  // ========== THÊM MÓN / COMBO ==========
  function guardOrder(what) {
    if (!order) {
      setMessage({ type: "error", text: `Hãy chọn bàn và tạo đơn trước khi thêm ${what}.` });
      setTab(tableId ? "don" : "ban");
      return false;
    }
    if (!isOrderOpen) {
      setMessage({ type: "error", text: "Đơn hàng đã đóng." });
      return false;
    }
    return true;
  }

  async function addDish(dish) {
    if (!guardOrder("món")) return;
    setActionLoading(true);
    try {
      await staffApi.addItem(order.id, { mon_an_id: dish.id, so_luong: 1, ghi_chu: "" });
      await selectExistingOrder(order.id);
      await loadData();
      ok(`Đã thêm ${dish.ten}.`);
    } catch (error) {
      fail(error, "Không thêm được món.");
    } finally {
      setActionLoading(false);
    }
  }

  async function addCombo(combo) {
    if (!guardOrder("combo")) return;
    if (typeof staffApi.addCombo !== "function")
      return setMessage({ type: "error", text: "Chưa cấu hình API thêm combo trong staffApi.js." });

    setAddingComboId(combo.id);
    try {
      await staffApi.addCombo(order.id, { combo_id: combo.id, so_luong: 1, ghi_chu: "" });
      await selectExistingOrder(order.id);
      await loadData();
      ok(`Đã thêm combo "${combo.ten}".`);
    } catch (error) {
      fail(error, "Không thêm được combo. Kiểm tra API backend.");
    } finally {
      setAddingComboId(null);
    }
  }

  // ========== SỐ LƯỢNG / XÓA / GỬI BẾP ==========
  async function updateQuantity(item, quantity) {
    if (quantity < 1 || !order || !isOrderOpen) return;
    setActionLoading(true);
    try {
      await staffApi.updateItem(item.id, { so_luong: quantity, ghi_chu: item.ghi_chu || "" });
      await selectExistingOrder(order.id);
      await loadData();
    } catch (error) {
      fail(error, "Không cập nhật được số lượng.");
    } finally {
      setActionLoading(false);
    }
  }

  async function removeDish(item) {
    if (!order || !isOrderOpen) return;
    const confirmed = window.confirm(
      item.combo_id && !item.combo_cha_id
        ? "Xóa combo này và các món thành phần khỏi đơn?"
        : "Bạn có chắc muốn xóa món này khỏi đơn?"
    );
    if (!confirmed) return;

    setActionLoading(true);
    try {
      await staffApi.deleteItem(item.id);
      await selectExistingOrder(order.id);
      await loadData();
      ok("Đã xóa khỏi đơn hàng.");
    } catch (error) {
      fail(error, "Không xóa được mục khỏi đơn.");
    } finally {
      setActionLoading(false);
    }
  }

  async function sendToKitchen() {
    if (!order) return setMessage({ type: "error", text: "Chưa có đơn hàng để gửi bếp." });
    if (!isOrderOpen) return setMessage({ type: "error", text: "Đơn hàng đã đóng." });
    if (itemCount === 0)
      return setMessage({ type: "error", text: "Vui lòng thêm ít nhất một món trước khi gửi bếp." });

    setActionLoading(true);
    try {
      await staffApi.sendToKitchen(order.id);
      await selectExistingOrder(order.id);
      await loadData();
      ok("Đã gửi yêu cầu chế biến xuống bếp.");
    } catch (error) {
      fail(error, "Không gửi được món xuống bếp.");
    } finally {
      setActionLoading(false);
    }
  }

  // ========== GIAO DIỆN ==========
  const show = (name) => (tab === name ? "flex" : "hidden") + " lg:flex";

  return (
    <div className={`text-[#46352b] ${tableId ? "pb-24 lg:pb-4" : "pb-4"}`}>
      {/* THANH TRÊN */}
      <header className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#5c4033] px-4 py-3 text-white">
        <div className="flex items-baseline gap-3">
          <h1 className="text-lg font-bold">Gọi món</h1>
          <span className="text-xs text-[#e3d3c2]">
            {availableCount}/{tables.length} bàn trống
          </span>
          {readyTableCount > 0 && !tableId && (
            <span className="rounded-full bg-emerald-500 px-2.5 py-1 text-xs font-bold text-white">
              🔔 {readyTableCount} bàn có món chờ mang ra
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 text-xs">
          {tableId && (
            <button
              type="button"
              onClick={resetOrder}
              disabled={busy}
              className="rounded-full bg-white px-3 py-1.5 font-semibold text-[#5c4033] hover:bg-[#f2e6d5] disabled:opacity-50"
            >
              ← Chọn bàn khác
            </button>
          )}
          {selectedTable ? (
            <span className="rounded-full bg-white/15 px-3 py-1.5 font-semibold">
              Bàn {selectedTable.ma_ban}
              {order ? ` · ${order.ma_don}` : " · chưa có đơn"}
            </span>
          ) : (
            <span className="rounded-full bg-white/10 px-3 py-1.5 text-[#e3d3c2]">Chưa chọn bàn</span>
          )}
          <button
            type="button"
            onClick={() => { setBookingItems({}); loadData(); }}
            className="rounded-full bg-white/10 px-3 py-1.5 font-semibold hover:bg-white/20"
          >
            ↻ Làm mới
          </button>
        </div>
      </header>

      {/* THÔNG BÁO */}
      {message && (
        <div
          role="status"
          className={`mb-4 flex items-start gap-3 rounded-xl border px-4 py-3 ${
            message.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-800"
          }`}
        >
          <p className="flex-1 text-sm">{message.text}</p>
          <button
            type="button"
            onClick={() => setMessage(null)}
            aria-label="Đóng thông báo"
            className="rounded-md px-2 text-lg leading-none opacity-60 hover:opacity-100"
          >
            ×
          </button>
        </div>
      )}

      <div
        className={`grid grid-cols-1 items-start gap-4 ${
          tableId ? "lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_380px]" : ""
        }`}
      >
        {/* ===== CỘT 1: BÀN ===== */}
        {!tableId && (
          <SoDoBan
            tables={tables}
            areas={areas}
            ordersById={ordersById}
            bookingsByTable={bookingsByTable}
            bookingItems={bookingItems}
            getStatus={getStatus}
            clockNow={clockNow}
            tableId={tableId}
            areaFilter={areaFilter}
            setAreaFilter={setAreaFilter}
            tableFilter={tableFilter}
            setTableFilter={setTableFilter}
            onSelectTable={handleSelectTable}
            onCloseBooking={closeBooking}
          />
        )}

        {tableId && (
        <>
        {/* ===== THỰC ĐƠN ===== */}
        <section className={`${panel} ${show("menu")} min-w-0 flex-col`}>
          <div className="sticky top-0 z-30 space-y-3 border-b border-[#eee5da] bg-[#fffdf9] p-3 sm:p-4">
            <div className="flex gap-2">
              <div className="flex shrink-0 rounded-xl bg-[#f8f3eb] p-1">
                {[
                  ["dish", "Món lẻ"],
                  ["combo", `Combo (${availableCombos.length})`],
                ].map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setMenuType(key)}
                    className={`rounded-lg px-3.5 py-2 text-sm font-bold transition ${
                      menuType === key ? "bg-[#5c4033] text-white" : "text-[#806c59] hover:bg-white"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="relative min-w-0 flex-1">
                <input
                  type="text"
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  placeholder={menuType === "dish" ? "Tìm món ăn..." : "Tìm tên hoặc mã combo..."}
                  className={`${inputStyle} h-full pr-9`}
                />
                {keyword && (
                  <button
                    type="button"
                    onClick={() => setKeyword("")}
                    aria-label="Xóa tìm kiếm"
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md px-2 text-[#9b8875] hover:bg-[#f5eee3]"
                  >
                    ×
                  </button>
                )}
              </div>
            </div>

            {menuType === "dish" && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                <button type="button" onClick={() => setCategory("all")} className={chip(category === "all")}>
                  Tất cả
                </button>
                {categories.map(([id, name]) => (
                  <button key={id} type="button" onClick={() => setCategory(id)} className={chip(category === id)}>
                    {name || "Chưa phân loại"}
                  </button>
                ))}
              </div>
            )}

            {!order && (
              <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
                Chọn bàn và tạo đơn để bắt đầu thêm món.
              </p>
            )}
          </div>

          <div className="p-3 sm:p-4">
            {menuType === "dish" ? (
              filteredDishes.length === 0 ? (
                <p className="py-14 text-center text-sm text-[#a18b77]">
                  Không tìm thấy món. Thử từ khóa hoặc danh mục khác.
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
                  {filteredDishes.map((dish) => (
                    <button
                      key={dish.id}
                      type="button"
                      onClick={() => addDish(dish)}
                      disabled={!order || busy || !isOrderOpen}
                      className="group flex min-w-0 flex-col overflow-hidden rounded-xl border border-[#e9dfd3] bg-white text-left transition hover:border-[#c8a97e] hover:shadow-md active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <Thumb src={getImageUrl(dish.hinh_anh)} alt={dish.ten} fallback="🍲" />
                      <div className="flex flex-1 flex-col p-2.5">
                        <span className="line-clamp-2 min-h-10 text-sm font-bold leading-5 text-[#5c4033]">
                          {dish.ten}
                        </span>
                        <div className="mt-1 flex items-center justify-between gap-2">
                          <span className="text-sm font-bold text-[#9b7145]">{formatMoney(dish.gia)}</span>
                          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#f4ebdf] text-base font-bold text-[#654b3a] group-hover:bg-[#5c4033] group-hover:text-white">
                            +
                          </span>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )
            ) : availableCombos.length === 0 ? (
              <p className="py-14 text-center text-sm text-[#a18b77]">
                Chưa có combo phù hợp. Kiểm tra combo đang bán và các món thành phần.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {availableCombos.map((combo) => (
                  <article key={combo.id} className="flex min-w-0 overflow-hidden rounded-xl border border-[#e9dfd3] bg-white">
                    <div className="w-28 shrink-0 sm:w-32">
                      <div className="h-full min-h-[8rem] [&>div]:aspect-auto [&>div]:h-full">
                        <Thumb src={getImageUrl(combo.hinh_anh)} alt={combo.ten} fallback="🍱" />
                      </div>
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col p-3">
                      <p className="text-[10px] text-[#a18b77]">{combo.ma_combo || `COMBO-${combo.id}`}</p>
                      <h3 className="text-sm font-bold text-[#4b3429]">{combo.ten}</h3>
                      <ul className="mt-1.5 space-y-0.5 text-xs text-[#806c59]">
                        {(Array.isArray(combo.mon_an) ? combo.mon_an : []).map((item, i) => (
                          <li key={`${combo.id}-${item.mon_an_id ?? i}`} className="flex justify-between gap-2">
                            <span className="truncate">{item.ten_mon || item.ten || "Chưa có tên món"}</span>
                            <span className="shrink-0">× {item.so_luong ?? 1}</span>
                          </li>
                        ))}
                      </ul>
                      <div className="mt-auto flex items-center justify-between gap-2 pt-3">
                        <span className="text-sm font-bold text-[#9b673d]">{formatMoney(combo.gia)}</span>
                        <button
                          type="button"
                          onClick={() => addCombo(combo)}
                          disabled={!order || !isOrderOpen || busy || addingComboId === combo.id}
                          className="rounded-lg bg-[#5c4033] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#76523f] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {addingComboId === combo.id ? "Đang thêm..." : "+ Thêm"}
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* ===== CỘT 3: ĐƠN HÀNG ===== */}
        <section className={`${panel} ${show("don")} flex-col lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)]`}>
          <PanelHeader
            title={order ? `Đơn ${order.ma_don}` : "Đơn hàng"}
            hint={
              order
                ? `Bàn ${order.ma_ban || selectedTable?.ma_ban || "—"} · ${isOrderOpen ? "đang mở" : "đã đóng"}`
                : selectedTable
                  ? `Bàn ${selectedTable.ma_ban} chưa có đơn`
                  : "Chọn bàn ở danh sách bên trái"
            }
            right={
              order && (
                <button type="button" onClick={resetOrder} disabled={busy} className={btnGhost}>
                  Đổi bàn
                </button>
              )
            }
          />

          {!order ? (
            <div className="space-y-3 p-4">
              {!tableId ? (
                <div className="py-10 text-center">
                  <div className="text-4xl">🧾</div>
                  <p className="mt-3 text-sm font-semibold text-[#5c4033]">Chưa chọn bàn</p>
                  <p className="mt-1 text-xs text-[#a18b77]">
                    Chọn bàn trống để tạo đơn mới, hoặc bàn đang phục vụ để tiếp tục đơn.
                  </p>
                  <button type="button" onClick={() => setTab("ban")} className={`${btnGhost} mt-4 lg:hidden`}>
                    Chọn bàn
                  </button>
                </div>
              ) : (
                <>
                  {selectedBooking && (
                    <div className="rounded-xl border border-blue-200 bg-blue-50 p-3 text-xs text-blue-900">
                      <p className="font-bold">📅 Bàn có khách đặt trước</p>
                      <p className="mt-1">
                        {selectedBooking.ten_khach} · {selectedBooking.so_dien_thoai || "--"} ·{" "}
                        {selectedBooking.so_nguoi} người · {formatHM(selectedBooking._t)}
                      </p>
                      {selectedBooking.ghi_chu && <p className="mt-1">Ghi chú: {selectedBooking.ghi_chu}</p>}

                      <p className="mt-3 font-bold">Đơn này dành cho ai?</p>
                      <div className="mt-1.5 grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setSeatBookingChoice(true)}
                          className={`rounded-lg border px-2.5 py-2 text-left font-semibold transition ${
                            seatBooking
                              ? "border-[#5c4033] bg-[#5c4033] text-white"
                              : "border-blue-200 bg-white hover:bg-blue-100"
                          }`}
                        >
                          Khách đã đặt
                          <span className="mt-0.5 block text-[10px] font-normal opacity-80">
                            Đóng đơn đặt, thêm món đặt trước
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setSeatBookingChoice(false)}
                          className={`rounded-lg border px-2.5 py-2 text-left font-semibold transition ${
                            !seatBooking
                              ? "border-[#5c4033] bg-[#5c4033] text-white"
                              : "border-blue-200 bg-white hover:bg-blue-100"
                          }`}
                        >
                          Khách khác (vãng lai)
                          <span className="mt-0.5 block text-[10px] font-normal opacity-80">
                            Giữ nguyên đơn đặt {formatHM(selectedBooking._t)}
                          </span>
                        </button>
                      </div>

                      {!seatBooking && (
                        <p className="mt-2 rounded-lg bg-white/70 px-2 py-1.5">
                          Bàn đang được giữ cho khách đặt lúc <b>{formatHM(selectedBooking._t)}</b>. Hãy báo khách
                          dùng bữa và trả bàn trước giờ đó.
                        </p>
                      )}

                      {seatBooking && (
                        <div className="mt-2 border-t border-blue-200 pt-2">
                          <p className="font-bold">Món khách đặt trước</p>
                          {preCount > 0 && (
                            <label className="mt-1 flex cursor-pointer items-center gap-2 rounded-lg bg-white/70 px-2 py-1.5 font-semibold">
                              <input
                                type="checkbox"
                                checked={addPreItems}
                                onChange={(e) => setAddPreItems(e.target.checked)}
                                className="h-4 w-4 accent-[#5c4033]"
                              />
                              Tự thêm các món này vào đơn khi tạo
                            </label>
                          )}
                          {selectedPreItems === undefined || selectedPreItems === null ? (
                            <p className="opacity-70">Đang tải món...</p>
                          ) : selectedPreItems.length === 0 ? (
                            <p className="opacity-70">Khách chưa đặt món trước.</p>
                          ) : (
                            <ul className="mt-1 space-y-1">
                              {selectedPreItems.map((i, idx) => (
                                <li key={i.id ?? idx} className="flex justify-between gap-2">
                                  <span>{getItemName(i)}</span>
                                  <span className="shrink-0 font-semibold">× {i.so_luong || 1}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                  <label htmlFor="order-note" className="block text-xs font-semibold text-[#806c59]">
                    Ghi chú cho đơn (không bắt buộc)
                  </label>
                  <textarea
                    id="order-note"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Ví dụ: ít cay, không hành..."
                    rows={3}
                    maxLength={1000}
                    disabled={busy}
                    className={`${inputStyle} resize-y`}
                  />
                  <button type="button" disabled={busy} onClick={createOrder} className={`${btnPrimary} w-full`}>
                    {loading
                      ? "Đang tạo đơn..."
                      : activeBooking && addPreItems && preCount > 0
                        ? `Tạo đơn và thêm ${preCount} món đã đặt`
                        : `Tạo đơn cho bàn ${selectedTable?.ma_ban ?? ""}`}
                  </button>
                </>
              )}
            </div>
          ) : (
            <>
              {/* Danh sách món */}
              <div className="min-h-0 flex-1 overflow-y-auto px-4">
                {mainOrderItems.length === 0 ? (
                  <div className="py-12 text-center">
                    <div className="text-4xl">🍜</div>
                    <p className="mt-3 text-sm font-semibold text-[#5c4033]">Đơn chưa có món</p>
                    <p className="mt-1 text-xs text-[#a18b77]">Chạm vào món trong thực đơn để thêm.</p>
                    <button type="button" onClick={() => setTab("menu")} className={`${btnGhost} mt-4 lg:hidden`}>
                      Mở thực đơn
                    </button>
                  </div>
                ) : (
                  mainOrderItems.map((item) => {
                    const canceled = item.trang_thai === "da_huy";
                    const editable = item.trang_thai === "chua_gui";
                    const isCombo = Boolean(item.combo_id) && !item.combo_cha_id;
                    const children = orderItems.filter((c) => Number(c.combo_cha_id) === Number(item.id));
                    const [statusLabel, statusColor] = ITEM_STATUS[item.trang_thai] || [item.trang_thai, "bg-gray-50 text-gray-600"];

                    return (
                      <div key={item.id} className={`border-b border-[#eee5da] py-3 last:border-b-0 ${canceled ? "opacity-50" : ""}`}>
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-sm font-semibold leading-5 text-[#5c4033]">
                              {item.ten_mon || item.ten_combo || (isCombo ? "Combo" : "Món ăn")}
                              {isCombo && (
                                <span className="ml-2 rounded bg-[#f2e6d5] px-1.5 py-0.5 text-[10px] font-bold text-[#805b3f]">
                                  Combo
                                </span>
                              )}
                            </p>
                            <p className="text-xs text-[#a18b77]">{formatMoney(item.don_gia)}</p>
                            <span className={`mt-1 inline-flex rounded px-1.5 py-0.5 text-[10px] font-semibold ${statusColor}`}>
                              {statusLabel}
                            </span>
                          </div>
                          <p className="shrink-0 text-sm font-bold text-[#5c4033]">
                            {formatMoney(Number(item.so_luong) * Number(item.don_gia))}
                          </p>
                        </div>

                        {isCombo && children.length > 0 && (
                          <ul className="mt-2 space-y-0.5 rounded-lg bg-[#faf5ed] px-3 py-2 text-xs text-[#806c59]">
                            {children.map((child) => (
                              <li key={child.id} className="flex justify-between gap-2">
                                <span>{child.ten_mon || "Món thành phần"}</span>
                                <span>× {child.so_luong}</span>
                              </li>
                            ))}
                          </ul>
                        )}

                        {!canceled && (
                          <div className="mt-2 flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                disabled={!editable || !isOrderOpen || busy || Number(item.so_luong) <= 1}
                                onClick={() => updateQuantity(item, Number(item.so_luong) - 1)}
                                aria-label="Giảm số lượng"
                                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#e7dccd] bg-white text-lg text-[#654b3a] hover:bg-[#f5eee3] disabled:opacity-40"
                              >
                                −
                              </button>
                              <span className="min-w-6 text-center text-sm font-bold">{item.so_luong}</span>
                              <button
                                type="button"
                                disabled={!editable || !isOrderOpen || busy}
                                onClick={() => updateQuantity(item, Number(item.so_luong) + 1)}
                                aria-label="Tăng số lượng"
                                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#e7dccd] bg-white text-lg text-[#654b3a] hover:bg-[#f5eee3] disabled:opacity-40"
                              >
                                +
                              </button>
                            </div>
                            {editable && isOrderOpen && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => removeDish(item)}
                                className="rounded-lg px-2.5 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                              >
                                Xóa
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>

              {/* Ghi chú + tổng + gửi bếp */}
              <div className="space-y-3 border-t border-[#e8dfd3] bg-[#faf5ed] p-4">
                <details className="group" open={Boolean(note)}>
                  <summary className="cursor-pointer text-xs font-semibold text-[#806c59]">
                    Ghi chú đơn hàng {note.trim() ? "·  có ghi chú" : ""}
                  </summary>
                  <div className="mt-2 space-y-2">
                    <textarea
                      id="order-note"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="Ví dụ: ít cay, không hành..."
                      rows={2}
                      maxLength={1000}
                      disabled={busy || !isOrderOpen}
                      className={`${inputStyle} resize-y disabled:bg-[#f7f3ed]`}
                    />
                    <button
                      type="button"
                      disabled={busy || !isOrderOpen || note.trim() === savedNote.trim()}
                      onClick={saveOrderNote}
                      className={`${btnGhost} w-full`}
                    >
                      {actionLoading ? "Đang lưu..." : "Lưu ghi chú"}
                    </button>
                  </div>
                </details>

                <div className="flex items-end justify-between">
                  <div>
                    <p className="text-xs text-[#806c59]">{itemCount} phần · tạm tính</p>
                  </div>
                  <p className="text-xl font-bold text-[#805b3f]">{formatMoney(total)}</p>
                </div>

                <button
                  type="button"
                  onClick={sendToKitchen}
                  disabled={busy || itemCount === 0 || !isOrderOpen}
                  className={`${btnPrimary} w-full py-3.5`}
                >
                  {actionLoading
                    ? "Đang xử lý..."
                    : unsentCount > 0
                      ? `Gửi ${unsentCount} mục xuống bếp`
                      : "Gửi món xuống bếp"}
                </button>
              </div>
            </>
          )}
        </section>
        </>
        )}
      </div>

      {/* THANH ĐIỀU HƯỚNG CHO ĐIỆN THOẠI / MÁY TÍNH BẢNG */}
      {tableId && (
      <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-2 border-t border-[#e8dfd3] bg-[#fffdf9] pb-[env(safe-area-inset-bottom)] lg:hidden">
        {[
          ["menu", "Thực đơn", ""],
          ["don", "Đơn hàng", itemCount > 0 ? String(itemCount) : ""],
        ].map(([key, label, badge]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`relative py-3.5 text-sm font-bold transition ${
              tab === key ? "text-[#5c4033]" : "text-[#a18b77]"
            }`}
          >
            {label}
            {badge && (
              <span className="ml-1.5 rounded-full bg-[#5c4033] px-1.5 py-0.5 text-[10px] text-white">{badge}</span>
            )}
            {tab === key && <span className="absolute inset-x-6 top-0 h-0.5 rounded-full bg-[#5c4033]" />}
          </button>
        ))}
      </nav>
      )}
    </div>
  );
}