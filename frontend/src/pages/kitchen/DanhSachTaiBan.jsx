
import { FiAlertCircle } from "react-icons/fi";

import {
  API_COLUMNS,
  TRANG_THAI,
  normalizeStatus,
} from "./bepUtils";

import TheDonBep from "./TheDonBep";

const COT_KHAC = {
  key: "__khac",
  title: "Chưa xác định trạng thái",
  icon: FiAlertCircle,
};

const getTrangThaiDon = (don) => {
  const items = Array.isArray(don?.items)
    ? don.items
    : [];

  if (items.length === 0) return "__khac";

  const statuses = items.map((item) =>
    normalizeStatus(
      item?._trangThai || item?.trang_thai
    )
  );

  if (
    statuses.every(
      (status) =>
        status === TRANG_THAI.HOAN_THANH
    )
  ) {
    return TRANG_THAI.HOAN_THANH;
  }

  if (
    statuses.some(
      (status) =>
        status === TRANG_THAI.DANG_LAM
    )
  ) {
    return TRANG_THAI.DANG_LAM;
  }

  if (
    statuses.some(
      (status) => status === TRANG_THAI.CHO
    )
  ) {
    return TRANG_THAI.CHO;
  }

  return "__khac";
};

export default function DanhSachTaiBan({
  donHang = [],
  boLoc = "all",
  donDangCapNhat,
  onCapNhat,
}) {
  const cacKeyCot = API_COLUMNS.map(
    (column) => column.key
  );

  const donCoTrangThai = donHang.map((don) => ({
    don,
    trangThai: getTrangThaiDon(don),
  }));

  const danhSachLoc =
    boLoc === "all"
      ? donCoTrangThai
      : donCoTrangThai.filter(
          (item) => item.trangThai === boLoc
        );

  const cotHienThi =
    boLoc === "all"
      ? [...API_COLUMNS, COT_KHAC]
      : [
          ...API_COLUMNS.filter(
            (column) => column.key === boLoc
          ),
          ...(boLoc === "__khac"
            ? [COT_KHAC]
            : []),
        ];

  const cotCoDon = cotHienThi
    .map((column) => ({
      column,
      orders: danhSachLoc
        .filter((item) =>
          column.key === COT_KHAC.key
            ? !cacKeyCot.includes(item.trangThai)
            : item.trangThai === column.key
        )
        .map((item) => item.don),
    }))
    .filter(
      (group) => group.orders.length > 0
    );

  const tongDonHienThi = cotCoDon.reduce(
    (sum, group) =>
      sum + group.orders.length,
    0
  );

  return (
    <section className="space-y-5">
      {cotCoDon.map(({ column, orders }) => {
        const Icon = column.icon;

        return (
          <div
            key={column.key}
            className="space-y-3"
          >
            <h3 className="flex items-center gap-2 text-sm font-bold text-[#5c4033]">
              {Icon && <Icon size={15} />}

              {column.title}

              <span className="rounded-full bg-[#f1e5d5] px-2 py-0.5 text-xs text-[#79563d]">
                {orders.length} đơn
              </span>
            </h3>

            <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-2">
              {orders.map((don, index) => (
                <TheDonBep
                  key={
                    don.key ||
                    don._id ||
                    don.id ||
                    index
                  }
                  don={don}
                  dangCapNhat={
                    donDangCapNhat === don.key
                  }
                  onCapNhat={onCapNhat}
                />
              ))}
            </div>
          </div>
        );
      })}

      {tongDonHienThi === 0 && (
        <div className="rounded-2xl border border-[#e9dfd2] bg-white px-5 py-12 text-center shadow-sm">
          <FiAlertCircle
            size={30}
            className="mx-auto text-[#c8a97e]"
          />

          <p className="mt-3 font-semibold text-[#5c4033]">
            Không có đơn gọi món
          </p>

          <p className="mt-2 text-sm text-stone-500">
            Không tìm thấy đơn nào trong trạng thái
            hoặc khoảng thời gian đã chọn.
          </p>
        </div>
      )}
    </section>
  );
}
