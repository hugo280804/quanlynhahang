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

const money = (value) =>
  Number(value || 0).toLocaleString("vi-VN") + " ₫";

export default function TachGopBan() {
  const [orders, setOrders] = useState([]);
  const [tables, setTables] = useState([]);
  const [sourceId, setSourceId] = useState("");
  const [targetId, setTargetId] = useState("");
  const [newTableId, setNewTableId] = useState("");
  const [mode, setMode] = useState("transfer");
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [search, setSearch] = useState("");

  const load = useCallback(async (silent = false) => {
    try {
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const [orderResponse, tableResponse] = await Promise.all([
        staffApi.getOrders(),
        staffApi.getTables(),
      ]);

      setOrders(
        (orderResponse.data?.data || []).filter(
          (item) => item.trang_thai === "dang_mo"
        )
      );

      setTables(tableResponse.data?.data || []);
    } catch (error) {
      setMessage(
        error.response?.data?.message || "Không tải được dữ liệu."
      );
      setMessageType("error");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const sourceOrder = useMemo(
    () => orders.find((item) => String(item.id) === sourceId),
    [orders, sourceId]
  );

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

  const targetOrders = useMemo(
    () => orders.filter((item) => String(item.id) !== sourceId),
    [orders, sourceId]
  );

  const selectedTable = useMemo(
    () => availableTables.find((item) => String(item.id) === newTableId),
    [availableTables, newTableId]
  );

  const selectedTarget = useMemo(
    () => targetOrders.find((item) => String(item.id) === targetId),
    [targetOrders, targetId]
  );

  const filteredOrders = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    if (!keyword) return orders;

    return orders.filter(
      (item) =>
        String(item.ma_don || "").toLowerCase().includes(keyword) ||
        String(item.ma_ban || "").toLowerCase().includes(keyword) ||
        String(item.ten_khu_vuc || "").toLowerCase().includes(keyword)
    );
  }, [orders, search]);

  function showMessage(text, type = "success") {
    setMessage(text);
    setMessageType(type);
  }

  function changeMode(value) {
    setMode(value);
    setMessage("");
    setTargetId("");
    setNewTableId("");
  }

  async function submit() {
    if (submitting) return;

    if (!sourceId) {
      showMessage("Vui lòng chọn đơn hàng nguồn.", "error");
      return;
    }

    if (mode === "transfer" && !newTableId) {
      showMessage("Vui lòng chọn bàn đích.", "error");
      return;
    }

    if (mode === "merge" && !targetId) {
      showMessage("Vui lòng chọn đơn hàng nhận.", "error");
      return;
    }

    if (mode === "merge" && sourceId === targetId) {
      showMessage("Đơn nguồn và đơn nhận phải khác nhau.", "error");
      return;
    }

    const confirmation =
      mode === "transfer"
        ? `Chuyển đơn ${sourceOrder?.ma_don || ""} từ bàn ${
            sourceOrder?.ma_ban || "—"
          } sang bàn ${selectedTable?.ma_ban || "đã chọn"}?`
        : `Gộp toàn bộ đơn ${
            sourceOrder?.ma_don || ""
          } vào đơn ${selectedTarget?.ma_don || ""}?`;

    if (!window.confirm(confirmation)) return;

    try {
      setSubmitting(true);
      setMessage("");

      if (mode === "transfer") {
        await staffApi.transferTable(
          Number(sourceId),
          Number(newTableId)
        );
        showMessage("Chuyển bàn thành công.");
      } else {
        await staffApi.mergeOrders(
          Number(sourceId),
          Number(targetId)
        );
        showMessage("Gộp đơn hàng thành công.");
      }

      setSourceId("");
      setTargetId("");
      setNewTableId("");

      await load(true);
    } catch (error) {
      showMessage(
        error.response?.data?.message || "Thao tác thất bại.",
        "error"
      );
    } finally {
      setSubmitting(false);
    }
  }

  const totalTables = tables.length;
  const emptyTables = availableTables.length;
  const activeOrders = orders.length;

  return (
    <main className="min-h-screen bg-[#f5f1ea] px-4 py-6 text-[#5c4033] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1450px] space-y-6">
        {/* Header */}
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

        {/* Notification */}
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

        {/* Statistics */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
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

        {/* Main layout */}
        <section className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1.05fr)_minmax(380px,0.95fr)]">
          {/* Operation form */}
          <div className="overflow-hidden rounded-2xl border border-[#e9dfd2] bg-white shadow-sm">
            <div className="border-b border-[#eee5da] p-5 sm:p-6">
              <h2 className="text-lg font-bold">Thao tác bàn</h2>
              <p className="mt-1 text-sm text-stone-500">
                Chọn hình thức xử lý phù hợp với yêu cầu phục vụ.
              </p>
            </div>

            <div className="space-y-6 p-5 sm:p-6">
              {/* Mode selection */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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

              {/* Source order */}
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

              {/* Source preview */}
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

              {/* Destination */}
              {mode === "transfer" ? (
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

                  {sourceId && availableTables.length === 0 && (
                    <p className="mt-2 text-xs text-amber-700">
                      Hiện không có bàn phù hợp để chuyển đơn.
                    </p>
                  )}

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

                  {sourceId && targetOrders.length === 0 && (
                    <p className="mt-2 text-xs text-amber-700">
                      Cần có ít nhất một đơn đang mở khác để gộp.
                    </p>
                  )}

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

              {/* Preview operation */}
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

                    {mode === "merge" && (
                      <p className="mt-3 text-xs leading-5 text-stone-500">
                        Toàn bộ chi tiết của đơn nguồn sẽ được chuyển sang đơn
                        nhận. Hãy kiểm tra kỹ trước khi xác nhận.
                      </p>
                    )}
                  </div>
                )}

              {/* Submit */}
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

              <p className="text-center text-xs leading-5 text-stone-400">
                Vui lòng kiểm tra thông tin đơn và bàn trước khi xác nhận.
              </p>
            </div>
          </div>

          {/* Active orders */}
          <aside className="min-w-0 overflow-hidden rounded-2xl border border-[#e9dfd2] bg-white shadow-sm">
            <div className="border-b border-[#eee5da] p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold">Đơn đang mở</h2>
                  <p className="mt-1 text-sm text-stone-500">
                    Danh sách đơn có thể điều phối
                  </p>
                </div>

                <span className="rounded-lg bg-[#f5f1ea] px-3 py-1.5 text-xs font-bold text-[#8b6345]">
                  {orders.length} đơn
                </span>
              </div>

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

            <div className="max-h-[680px] space-y-3 overflow-y-auto p-4">
              {loading ? (
                [1, 2, 3].map((item) => (
                  <div
                    key={item}
                    className="h-28 animate-pulse rounded-xl bg-[#f5f1ea]"
                  />
                ))
              ) : filteredOrders.length === 0 ? (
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
                filteredOrders.map((order) => {
                  const isSource = sourceId === String(order.id);
                  const isTarget = targetId === String(order.id);

                  return (
                    <button
                      key={order.id}
                      type="button"
                      onClick={() => {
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

                      <div className="mt-3 flex items-center justify-between gap-3">
                        <span className="inline-flex min-w-0 items-center gap-1.5 truncate text-xs text-stone-500">
                          <FiMapPin size={13} className="shrink-0" />
                          {order.ten_khu_vuc || "Chưa phân khu"}
                        </span>

                        <span className="shrink-0 text-sm font-bold text-[#8b6345]">
                          {money(order.tam_tinh)}
                        </span>
                      </div>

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
