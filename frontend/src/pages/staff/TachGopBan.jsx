import { useCallback, useEffect, useMemo, useState } from "react";
import {
  FiShuffle,
  FiGitMerge,
  FiRefreshCw,
  FiSearch,
  FiMapPin,
  FiShoppingBag,
  FiCheckCircle,
  FiAlertCircle,
  FiArrowRight,
  FiUsers,
  FiDollarSign,
  FiClipboard,
  FiX,
  FiChevronRight,
} from "react-icons/fi";
import staffApi from "../../services/staffApi";

// Định dạng giá trị tiền tệ theo chuẩn Việt Nam.
const money = (value) =>
  Number(value || 0).toLocaleString("vi-VN") + " ₫";

export default function TachGopBan() {
  // Danh sách đơn hàng đang mở và danh sách bàn lấy từ hệ thống.
  const [orders, setOrders] = useState([]);
  const [tables, setTables] = useState([]);

  // ID đơn nguồn, đơn nhận và bàn đích được chọn trong thao tác.
  const [sourceId, setSourceId] = useState("");
  const [targetId, setTargetId] = useState("");
  const [newTableId, setNewTableId] = useState("");

  // Chế độ thao tác: transfer là chuyển bàn, merge là gộp đơn hàng.
  const [mode, setMode] = useState("transfer");

  // Nội dung và loại thông báo hiển thị cho người dùng.
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");

  // Các trạng thái tải dữ liệu, làm mới nền và gửi thao tác.
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Từ khóa tìm kiếm trong danh sách đơn hàng.
  const [search, setSearch] = useState("");

  // Tải đồng thời danh sách đơn hàng và danh sách bàn từ API.
  // silent=true dùng cho thao tác làm mới để không bật trạng thái tải toàn trang.
  const load = useCallback(async (silent = false) => {
    try {
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      // Gọi hai API song song để giảm thời gian chờ.
      const [orderResponse, tableResponse] = await Promise.all([
        staffApi.getOrders(),
        staffApi.getTables(),
      ]);

      // Chỉ giữ lại các đơn đang mở để có thể chuyển bàn hoặc gộp đơn.
      setOrders(
        (orderResponse.data?.data || []).filter(
          (item) => item.trang_thai === "dang_mo"
        )
      );

      // Cập nhật danh sách bàn nhận được từ API.
      setTables(tableResponse.data?.data || []);
    } catch (error) {
      // Hiển thị thông báo do máy chủ trả về hoặc thông báo mặc định.
      setMessage(
        error.response?.data?.message || "Không tải được dữ liệu."
      );
      setMessageType("error");
    } finally {
      // Kết thúc trạng thái tải dù API thành công hay thất bại.
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Tải dữ liệu lần đầu khi component được hiển thị.
  useEffect(() => {
    load();
  }, [load]);

  // Tìm đơn hàng nguồn dựa trên ID đang được chọn.
  const sourceOrder = useMemo(
    () => orders.find((item) => String(item.id) === sourceId),
    [orders, sourceId]
  );

  // Lọc các bàn có thể chuyển đến:
  // bàn chưa gắn đơn, không ở trạng thái bảo trì và không phải bàn hiện tại.
  const availableTables = useMemo(
    () =>
      tables.filter(
        (table) =>
          !table.don_id &&
          table.trang_thai !== "bao_tri" &&
          String(table.id) !== String(sourceOrder?.ban_id)
      ),
    [tables, sourceOrder]
  );

  // Danh sách đơn có thể nhận khi gộp, loại trừ đơn nguồn.
  const targetOrders = useMemo(
    () => orders.filter((item) => String(item.id) !== sourceId),
    [orders, sourceId]
  );

  // Xác định bàn đích đang được chọn trong danh sách bàn hợp lệ.
  const selectedTable = useMemo(
    () => availableTables.find((item) => String(item.id) === newTableId),
    [availableTables, newTableId]
  );

  // Xác định đơn nhận đang được chọn khi thực hiện gộp đơn.
  const selectedTarget = useMemo(
    () => targetOrders.find((item) => String(item.id) === targetId),
    [targetOrders, targetId]
  );

  // Lọc danh sách đơn đang mở theo mã đơn, mã bàn hoặc tên khu vực.
  const filteredOrders = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    // Không có từ khóa thì hiển thị toàn bộ đơn đang mở.
    if (!keyword) return orders;

    return orders.filter(
      (item) =>
        String(item.ma_don || "").toLowerCase().includes(keyword) ||
        String(item.ma_ban || "").toLowerCase().includes(keyword) ||
        String(item.ten_khu_vuc || "").toLowerCase().includes(keyword)
    );
  }, [orders, search]);

  // Cập nhật nội dung thông báo và loại thông báo.
  function showMessage(text, type = "success") {
    setMessage(text);
    setMessageType(type);
  }

  // Chuyển giữa chế độ chuyển bàn và gộp đơn.
  // Xóa các lựa chọn đích cũ để tránh dùng nhầm dữ liệu của chế độ trước.
  function changeMode(value) {
    setMode(value);
    setMessage("");
    setTargetId("");
    setNewTableId("");
  }

  // Kiểm tra dữ liệu, xác nhận và thực hiện thao tác chuyển bàn/gộp đơn.
  async function submit() {
    // Không cho phép gửi thêm yêu cầu khi một thao tác đang được xử lý.
    if (submitting) return;

    // Bắt buộc phải chọn đơn nguồn.
    if (!sourceId) {
      showMessage("Vui lòng chọn đơn hàng nguồn.", "error");
      return;
    }

    // Ở chế độ chuyển bàn, bắt buộc chọn bàn đích.
    if (mode === "transfer" && !newTableId) {
      showMessage("Vui lòng chọn bàn đích.", "error");
      return;
    }

    // Ở chế độ gộp đơn, bắt buộc chọn đơn nhận.
    if (mode === "merge" && !targetId) {
      showMessage("Vui lòng chọn đơn hàng nhận.", "error");
      return;
    }

    // Đơn nguồn và đơn nhận không được trùng nhau.
    if (mode === "merge" && sourceId === targetId) {
      showMessage("Đơn nguồn và đơn nhận phải khác nhau.", "error");
      return;
    }

    // Tạo nội dung xác nhận phù hợp với loại thao tác đang thực hiện.
    const confirmation =
      mode === "transfer"
        ? `Chuyển đơn ${sourceOrder?.ma_don || ""} từ bàn ${
            sourceOrder?.ma_ban || "—"
          } sang bàn ${selectedTable?.ma_ban || "đã chọn"}?`
        : `Gộp toàn bộ đơn ${
            sourceOrder?.ma_don || ""
          } vào đơn ${selectedTarget?.ma_don || ""}?`;

    // Dừng thao tác nếu người dùng không đồng ý xác nhận.
    if (!window.confirm(confirmation)) return;

    try {
      setSubmitting(true);
      setMessage("");

      if (mode === "transfer") {
        // Gọi API chuyển đơn nguồn sang bàn đích.
        await staffApi.transferTable(
          Number(sourceId),
          Number(newTableId)
        );
        showMessage("Chuyển bàn thành công.");
      } else {
        // Gọi API gộp toàn bộ chi tiết đơn nguồn vào đơn nhận.
        await staffApi.mergeOrders(
          Number(sourceId),
          Number(targetId)
        );
        showMessage("Gộp đơn hàng thành công.");
      }

      // Xóa các lựa chọn sau khi thao tác hoàn tất.
      setSourceId("");
      setTargetId("");
      setNewTableId("");

      // Tải lại dữ liệu để cập nhật trạng thái đơn hàng và bàn.
      await load(true);
    } catch (error) {
      // Hiển thị lỗi từ API hoặc thông báo thất bại mặc định.
      showMessage(
        error.response?.data?.message || "Thao tác thất bại.",
        "error"
      );
    } finally {
      // Mở lại nút thao tác sau khi yêu cầu kết thúc.
      setSubmitting(false);
    }
  }

  // Các số liệu tổng quan hiển thị ở đầu trang.
  const totalTables = tables.length;
  const emptyTables = availableTables.length;
  const activeOrders = orders.length;

  return (
    <main className="min-h-screen bg-[#f5f1ea] px-4 py-6 text-[#5c4033] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1450px] space-y-6">
        {/* Phần đầu trang: tên chức năng, mô tả và nút tải lại dữ liệu. */}
        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#a67c52]">
              <span className="h-px w-7 bg-[#c8a97e]" />
              CƠM VIỆT · PHỤC VỤ
            </div>

            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Chuyển bàn & gộp đơn
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-stone-500">
              Điều phối bàn phục vụ linh hoạt, quản lý đơn hàng tập trung
              và đảm bảo thông tin được cập nhật chính xác.
            </p>
          </div>

          {/* Tải lại dữ liệu; nút bị khóa khi đang tải hoặc gửi thao tác. */}
          <button
            type="button"
            onClick={() => load(true)}
            disabled={refreshing || submitting}
            className="inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-xl border border-[#dfd2c1] bg-white px-4 py-2.5 text-sm font-semibold shadow-sm transition hover:bg-[#fffaf3] disabled:opacity-60 sm:self-auto"
          >
            <FiRefreshCw
              size={16}
              className={refreshing ? "animate-spin" : ""}
            />
            Làm mới dữ liệu
          </button>
        </header>

        {/* Khu vực thông báo kết quả hoặc lỗi của thao tác. */}
        {message && (
          <div
            role="status"
            className={`flex items-start gap-3 rounded-xl border px-4 py-3 ${
              messageType === "error"
                ? "border-red-200 bg-red-50 text-red-700"
                : "border-emerald-200 bg-emerald-50 text-emerald-800"
            }`}
          >
            {messageType === "error" ? (
              <FiAlertCircle className="mt-0.5 shrink-0" size={18} />
            ) : (
              <FiCheckCircle className="mt-0.5 shrink-0" size={18} />
            )}

            <p className="flex-1 text-sm font-medium">{message}</p>

            {/* Đóng thông báo hiện tại. */}
            <button
              type="button"
              onClick={() => setMessage("")}
              aria-label="Đóng thông báo"
              className="rounded-md p-1 hover:bg-black/5"
            >
              <FiX size={16} />
            </button>
          </div>
        )}

        {/* Ba thẻ thống kê tổng quan về đơn hàng và bàn. */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {/* Số lượng đơn hàng đang mở. */}
          <div className="rounded-2xl border border-[#e9dfd2] bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-stone-500">
                  Đơn đang mở
                </p>
                <p className="mt-2 text-3xl font-bold">{activeOrders}</p>
                <p className="mt-1 text-xs text-stone-500">
                  Có thể điều phối
                </p>
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#f4eadb] text-[#8b6345]">
                <FiShoppingBag size={22} />
              </div>
            </div>
          </div>

          {/* Tổng số bàn được trả về từ API. */}
          <div className="rounded-2xl border border-[#e9dfd2] bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-stone-500">
                  Tổng số bàn
                </p>
                <p className="mt-2 text-3xl font-bold">{totalTables}</p>
                <p className="mt-1 text-xs text-stone-500">
                  Theo dữ liệu hệ thống
                </p>
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <FiUsers size={22} />
              </div>
            </div>
          </div>

          {/* Số bàn đang thỏa điều kiện để chuyển đơn đến. */}
          <div className="rounded-2xl border border-[#e9dfd2] bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-stone-500">
                  Bàn có thể chuyển đến
                </p>
                <p className="mt-2 text-3xl font-bold">{emptyTables}</p>
                <p className="mt-1 text-xs text-stone-500">
                  Bàn trống, không bảo trì
                </p>
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <FiMapPin size={22} />
              </div>
            </div>
          </div>
        </section>

        {/* Bố cục chính gồm khu vực thao tác và danh sách đơn đang mở. */}
        <section className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1.05fr)_minmax(380px,0.95fr)]">
          {/* Khung thao tác chuyển bàn hoặc gộp đơn hàng. */}
          <div className="overflow-hidden rounded-2xl border border-[#e9dfd2] bg-white shadow-sm">
            <div className="border-b border-[#eee5da] p-5 sm:p-6">
              <h2 className="text-lg font-bold">Thao tác bàn</h2>
              <p className="mt-1 text-sm text-stone-500">
                Chọn hình thức xử lý phù hợp với yêu cầu phục vụ.
              </p>
            </div>

            <div className="space-y-6 p-5 sm:p-6">
              {/* Chọn một trong hai chế độ: chuyển bàn hoặc gộp đơn. */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {/* Lựa chọn chế độ chuyển bàn. */}
                <button
                  type="button"
                  onClick={() => changeMode("transfer")}
                  className={`group rounded-xl border p-4 text-left transition ${
                    mode === "transfer"
                      ? "border-[#b9956a] bg-[#fbf5eb] ring-1 ring-[#c8a97e]/30"
                      : "border-[#e9dfd2] bg-white hover:bg-[#fffdf9]"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className={`flex h-11 w-11 items-center justify-center rounded-xl ${
                        mode === "transfer"
                          ? "bg-[#5c4033] text-white"
                          : "bg-[#f5f1ea] text-[#8b6345]"
                      }`}
                    >
                      <FiShuffle size={21} />
                    </div>

                    <span
                      className={`mt-1 h-4 w-4 rounded-full border-2 ${
                        mode === "transfer"
                          ? "border-[#8b6345] bg-[#8b6345] ring-2 ring-[#c8a97e]/30"
                          : "border-stone-300"
                      }`}
                    />
                  </div>

                  <h3 className="mt-4 font-bold">Chuyển bàn</h3>
                  <p className="mt-1 text-xs leading-5 text-stone-500">
                    Chuyển đơn đang phục vụ sang một bàn trống khác.
                  </p>
                </button>

                {/* Lựa chọn chế độ gộp đơn hàng. */}
                <button
                  type="button"
                  onClick={() => changeMode("merge")}
                  className={`group rounded-xl border p-4 text-left transition ${
                    mode === "merge"
                      ? "border-[#b9956a] bg-[#fbf5eb] ring-1 ring-[#c8a97e]/30"
                      : "border-[#e9dfd2] bg-white hover:bg-[#fffdf9]"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className={`flex h-11 w-11 items-center justify-center rounded-xl ${
                        mode === "merge"
                          ? "bg-[#5c4033] text-white"
                          : "bg-[#f5f1ea] text-[#8b6345]"
                      }`}
                    >
                      <FiGitMerge size={21} />
                    </div>

                    <span
                      className={`mt-1 h-4 w-4 rounded-full border-2 ${
                        mode === "merge"
                          ? "border-[#8b6345] bg-[#8b6345] ring-2 ring-[#c8a97e]/30"
                          : "border-stone-300"
                      }`}
                    />
                  </div>

                  <h3 className="mt-4 font-bold">Gộp đơn hàng</h3>
                  <p className="mt-1 text-xs leading-5 text-stone-500">
                    Gộp các món từ một đơn vào đơn đang mở khác.
                  </p>
                </button>
              </div>

              {/* Chọn đơn nguồn cần chuyển bàn hoặc gộp vào đơn khác. */}
              <div>
                <label
                  htmlFor="source-order"
                  className="mb-2 block text-sm font-semibold"
                >
                  <span className="mr-2 text-[#b9956a]">01.</span>
                  Chọn đơn nguồn
                </label>

                <select
                  id="source-order"
                  value={sourceId}
                  onChange={(event) => {
                    // Khi đổi đơn nguồn, xóa lựa chọn đích và thông báo cũ.
                    setSourceId(event.target.value);
                    setTargetId("");
                    setNewTableId("");
                    setMessage("");
                  }}
                  disabled={loading || submitting}
                  className="h-12 w-full rounded-xl border border-[#e7ded1] bg-[#fffdf9] px-4 text-sm outline-none transition focus:border-[#b9956a] focus:ring-4 focus:ring-[#c8a97e]/15 disabled:opacity-60"
                >
                  <option value="">-- Chọn đơn hàng nguồn --</option>
                  {orders.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.ma_don} · Bàn {item.ma_ban || "—"} ·{" "}
                      {money(item.tam_tinh)}
                    </option>
                  ))}
                </select>
              </div>

              {/* Thẻ xem nhanh thông tin đơn nguồn sau khi được chọn. */}
              {sourceOrder && (
                <div className="rounded-xl border border-[#e8d8c4] bg-[#fffaf3] p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#eadbc7] text-[#79563d]">
                        <FiClipboard size={20} />
                      </div>
                      <div>
                        <p className="text-xs text-stone-500">Đơn nguồn</p>
                        <h3 className="mt-1 font-bold">
                          {sourceOrder.ma_don}
                        </h3>
                      </div>
                    </div>

                    <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                      Đang mở
                    </span>
                  </div>

                  <div className="my-4 h-px bg-[#e9dfd2]" />

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-stone-500">Bàn hiện tại</p>
                      <p className="mt-1 font-semibold">
                        {sourceOrder.ma_ban || "—"}
                      </p>
                      <p className="mt-1 text-xs text-stone-500">
                        {sourceOrder.ten_khu_vuc || "Chưa phân khu"}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-stone-500">Giá trị đơn</p>
                      <p className="mt-1 font-bold text-[#8b6345]">
                        {money(sourceOrder.tam_tinh)}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Khu vực chọn đích thay đổi theo chế độ đang thao tác. */}
              {mode === "transfer" ? (
                // Chế độ chuyển bàn: chọn một bàn trống, không bảo trì.
                <div>
                  <label
                    htmlFor="target-table"
                    className="mb-2 block text-sm font-semibold"
                  >
                    <span className="mr-2 text-[#b9956a]">02.</span>
                    Chọn bàn đích
                  </label>

                  <select
                    id="target-table"
                    value={newTableId}
                    onChange={(event) => setNewTableId(event.target.value)}
                    disabled={loading || submitting || !sourceId}
                    className="h-12 w-full rounded-xl border border-[#e7ded1] bg-[#fffdf9] px-4 text-sm outline-none transition focus:border-[#b9956a] focus:ring-4 focus:ring-[#c8a97e]/15 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <option value="">
                      {sourceId
                        ? "-- Chọn bàn trống --"
                        : "-- Chọn đơn nguồn trước --"}
                    </option>

                    {availableTables.map((table) => (
                      <option key={table.id} value={table.id}>
                        {table.ma_ban} · {table.ten_khu_vuc || "Chưa phân khu"}
                      </option>
                    ))}
                  </select>

                  {/* Thông báo khi không còn bàn đáp ứng điều kiện chuyển đến. */}
                  {sourceId && availableTables.length === 0 && (
                    <p className="mt-2 text-xs text-amber-700">
                      Hiện không có bàn phù hợp để chuyển đơn.
                    </p>
                  )}

                  {/* Xác nhận trực quan bàn đích đang được chọn. */}
                  {selectedTable && (
                    <div className="mt-3 flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                      <FiCheckCircle
                        size={20}
                        className="shrink-0 text-emerald-600"
                      />
                      <div>
                        <p className="text-sm font-semibold text-emerald-800">
                          Bàn {selectedTable.ma_ban}
                        </p>
                        <p className="mt-0.5 text-xs text-emerald-700">
                          {selectedTable.ten_khu_vuc || "Chưa phân khu"} · Bàn
                          đích đã được chọn
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                // Chế độ gộp đơn: chọn một đơn đang mở khác làm đơn nhận.
                <div>
                  <label
                    htmlFor="target-order"
                    className="mb-2 block text-sm font-semibold"
                  >
                    <span className="mr-2 text-[#b9956a]">02.</span>
                    Chọn đơn nhận
                  </label>

                  <select
                    id="target-order"
                    value={targetId}
                    onChange={(event) => setTargetId(event.target.value)}
                    disabled={loading || submitting || !sourceId}
                    className="h-12 w-full rounded-xl border border-[#e7ded1] bg-[#fffdf9] px-4 text-sm outline-none transition focus:border-[#b9956a] focus:ring-4 focus:ring-[#c8a97e]/15 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <option value="">
                      {sourceId
                        ? "-- Chọn đơn nhận --"
                        : "-- Chọn đơn nguồn trước --"}
                    </option>

                    {targetOrders.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.ma_don} · Bàn {item.ma_ban || "—"} ·{" "}
                        {money(item.tam_tinh)}
                      </option>
                    ))}
                  </select>

                  {/* Thông báo khi không có đơn mở nào khác để nhận dữ liệu. */}
                  {sourceId && targetOrders.length === 0 && (
                    <p className="mt-2 text-xs text-amber-700">
                      Cần có ít nhất một đơn đang mở khác để gộp.
                    </p>
                  )}

                  {/* Xem nhanh thông tin đơn nhận được chọn. */}
                  {selectedTarget && (
                    <div className="mt-3 rounded-xl border border-[#e8d8c4] bg-[#fffaf3] p-4">
                      <p className="text-xs text-stone-500">Đơn nhận</p>
                      <p className="mt-1 font-bold">
                        {selectedTarget.ma_don}
                      </p>
                      <p className="mt-1 text-sm text-stone-600">
                        Bàn {selectedTarget.ma_ban || "—"} ·{" "}
                        {selectedTarget.ten_khu_vuc || "Chưa phân khu"}
                      </p>
                      <p className="mt-2 text-sm font-semibold text-[#8b6345]">
                        Tạm tính hiện tại: {money(selectedTarget.tam_tinh)}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Tóm tắt nguồn và đích trước khi người dùng xác nhận thao tác. */}
              {sourceOrder &&
                (mode === "transfer" ? selectedTable : selectedTarget) && (
                  <div className="rounded-xl border border-dashed border-[#d9c5ac] bg-[#fbf7f0] p-4">
                    <p className="mb-3 text-xs font-bold uppercase tracking-wider text-[#a67c52]">
                      Tóm tắt thao tác
                    </p>

                    <div className="flex items-center gap-2">
                      <div className="min-w-0 flex-1 rounded-lg border border-[#e8ded1] bg-white p-3 text-center">
                        <p className="text-[11px] text-stone-500">
                          {mode === "transfer" ? "Bàn hiện tại" : "Đơn nguồn"}
                        </p>
                        <p className="mt-1 truncate text-sm font-bold">
                          {mode === "transfer"
                            ? sourceOrder.ma_ban || "—"
                            : sourceOrder.ma_don}
                        </p>
                      </div>

                      <FiArrowRight
                        size={20}
                        className="shrink-0 text-[#b9956a]"
                      />

                      <div className="min-w-0 flex-1 rounded-lg border border-[#e8ded1] bg-white p-3 text-center">
                        <p className="text-[11px] text-stone-500">
                          {mode === "transfer" ? "Bàn đích" : "Đơn nhận"}
                        </p>
                        <p className="mt-1 truncate text-sm font-bold">
                          {mode === "transfer"
                            ? selectedTable.ma_ban
                            : selectedTarget.ma_don}
                        </p>
                      </div>
                    </div>

                    {/* Nhắc người dùng rằng thao tác gộp sẽ chuyển toàn bộ chi tiết đơn nguồn. */}
                    {mode === "merge" && (
                      <p className="mt-3 text-xs leading-5 text-stone-500">
                        Toàn bộ chi tiết của đơn nguồn sẽ được chuyển sang đơn
                        nhận. Hãy kiểm tra kỹ trước khi xác nhận.
                      </p>
                    )}
                  </div>
                )}

              {/* Nút thực hiện thao tác; điều kiện disabled ngăn gửi khi thiếu lựa chọn. */}
              <button
                type="button"
                onClick={submit}
                disabled={
                  loading ||
                  submitting ||
                  !sourceId ||
                  (mode === "transfer" && !newTableId) ||
                  (mode === "merge" && !targetId)
                }
                className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#5c4033] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#493126] focus:outline-none focus:ring-4 focus:ring-[#c8a97e]/30 disabled:cursor-not-allowed disabled:bg-stone-300 disabled:text-stone-500 disabled:shadow-none"
              >
                {submitting ? (
                  <>
                    <FiRefreshCw size={17} className="animate-spin" />
                    Đang xử lý...
                  </>
                ) : (
                  <>
                    {mode === "transfer" ? (
                      <FiShuffle size={18} />
                    ) : (
                      <FiGitMerge size={18} />
                    )}
                    {mode === "transfer"
                      ? "Xác nhận chuyển bàn"
                      : "Xác nhận gộp đơn"}
                    <FiChevronRight size={17} />
                  </>
                )}
              </button>

              {/* Nhắc kiểm tra thông tin trước khi xác nhận thay đổi dữ liệu. */}
              <p className="text-center text-xs leading-5 text-stone-400">
                Vui lòng kiểm tra thông tin đơn và bàn trước khi xác nhận.
              </p>
            </div>
          </div>

          {/* Danh sách đơn đang mở, hỗ trợ tìm kiếm và chọn đơn nguồn nhanh. */}
          <aside className="min-w-0 overflow-hidden rounded-2xl border border-[#e9dfd2] bg-white shadow-sm">
            <div className="border-b border-[#eee5da] p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold">Đơn đang mở</h2>
                  <p className="mt-1 text-sm text-stone-500">
                    Danh sách đơn có thể điều phối
                  </p>
                </div>

                {/* Hiển thị tổng số đơn đang mở. */}
                <span className="rounded-lg bg-[#f5f1ea] px-3 py-1.5 text-xs font-bold text-[#8b6345]">
                  {orders.length} đơn
                </span>
              </div>

              {/* Ô tìm kiếm theo mã đơn, mã bàn hoặc khu vực. */}
              <div className="relative mt-4">
                <FiSearch
                  size={17}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400"
                />
                <input
                  type="text"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Tìm mã đơn, bàn, khu vực..."
                  className="h-11 w-full rounded-xl border border-[#e7ded1] bg-[#fffdf9] pl-10 pr-4 text-sm outline-none transition placeholder:text-stone-400 focus:border-[#b9956a] focus:ring-4 focus:ring-[#c8a97e]/15"
                />
              </div>
            </div>

            {/* Danh sách đơn có vùng cuộn riêng để không kéo dài toàn trang. */}
            <div className="max-h-[680px] space-y-3 overflow-y-auto p-4">
              {loading ? (
                // Hiển thị các khối skeleton trong khi chờ API trả dữ liệu.
                [1, 2, 3].map((item) => (
                  <div
                    key={item}
                    className="h-28 animate-pulse rounded-xl bg-[#f5f1ea]"
                  />
                ))
              ) : filteredOrders.length === 0 ? (
                // Trạng thái rỗng khi không có đơn hoặc không có kết quả tìm kiếm.
                <div className="px-4 py-12 text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#f5f1ea] text-[#a67c52]">
                    <FiShoppingBag size={24} />
                  </div>
                  <p className="mt-4 font-semibold">Chưa có đơn phù hợp</p>
                  <p className="mt-1 text-sm text-stone-500">
                    Thử thay đổi từ khóa tìm kiếm.
                  </p>
                </div>
              ) : (
                // Duyệt qua các đơn đã lọc và đánh dấu đơn nguồn/đơn nhận.
                filteredOrders.map((order) => {
                  const isSource = sourceId === String(order.id);
                  const isTarget = targetId === String(order.id);

                  return (
                    <button
                      key={order.id}
                      type="button"
                      onClick={() => {
                        // Chọn đơn trong danh sách làm đơn nguồn.
                        // Xóa các lựa chọn đích cũ để người dùng chọn lại phù hợp.
                        setSourceId(String(order.id));
                        setTargetId("");
                        setNewTableId("");
                        setMessage("");
                      }}
                      className={`w-full rounded-xl border p-4 text-left transition ${
                        isSource
                          ? "border-[#b9956a] bg-[#fbf5eb] ring-1 ring-[#c8a97e]/30"
                          : isTarget
                          ? "border-emerald-300 bg-emerald-50/60"
                          : "border-[#eee5da] bg-white hover:border-[#dfc9ae] hover:bg-[#fffdf9]"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <div
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                              isSource
                                ? "bg-[#5c4033] text-white"
                                : "bg-[#f2e9dd] text-[#8b6345]"
                            }`}
                          >
                            <FiShoppingBag size={18} />
                          </div>

                          <div className="min-w-0">
                            <p className="truncate font-bold">
                              {order.ma_don || `Đơn #${order.id}`}
                            </p>
                            <p className="mt-1 text-xs text-stone-500">
                              Bàn {order.ma_ban || "—"}
                            </p>
                          </div>
                        </div>

                        {/* Nhãn cho biết đơn hiện tại đang được chọn làm nguồn hay đích. */}
                        {(isSource || isTarget) && (
                          <span
                            className={`shrink-0 rounded-full px-2 py-1 text-[10px] font-bold ${
                              isSource
                                ? "bg-[#eadbc7] text-[#79563d]"
                                : "bg-emerald-100 text-emerald-700"
                            }`}
                          >
                            {isSource ? "Đơn nguồn" : "Đơn nhận"}
                          </span>
                        )}
                      </div>

                      {/* Hiển thị khu vực và giá trị tạm tính của đơn. */}
                      <div className="mt-3 flex items-center justify-between gap-3">
                        <span className="inline-flex min-w-0 items-center gap-1.5 truncate text-xs text-stone-500">
                          <FiMapPin size={13} className="shrink-0" />
                          {order.ten_khu_vuc || "Chưa phân khu"}
                        </span>

                        <span className="shrink-0 text-sm font-bold text-[#8b6345]">
                          {money(order.tam_tinh)}
                        </span>
                      </div>

                      {/* Hướng dẫn trạng thái lựa chọn của từng đơn trong danh sách. */}
                      <div className="mt-3 flex items-center justify-between border-t border-[#eee5da] pt-3 text-xs">
                        <span className="text-stone-500">
                          {isSource
                            ? "Đang chọn làm đơn nguồn"
                            : isTarget
                            ? "Đang chọn làm đơn nhận"
                            : "Nhấn để chọn đơn nguồn"}
                        </span>
                        <FiChevronRight
                          size={15}
                          className="shrink-0 text-stone-400"
                        />
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            {/* Lưu ý nghiệp vụ khi lựa chọn và gộp các đơn đang mở. */}
            <div className="border-t border-[#eee5da] bg-[#fffaf3] p-4">
              <div className="flex items-start gap-2.5">
                <FiAlertCircle
                  size={17}
                  className="mt-0.5 shrink-0 text-[#a67c52]"
                />
                <p className="text-xs leading-5 text-stone-500">
                  Chỉ chọn các đơn đang mở. Khi gộp đơn, hãy kiểm tra kỹ đơn
                  nguồn và đơn nhận để tránh chuyển nhầm dữ liệu.
                </p>
              </div>
            </div>
          </aside>
        </section>
      </div>
    </main>
  );
}
