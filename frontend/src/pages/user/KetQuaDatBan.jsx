
import { useEffect, useRef, useState } from "react";
import {
  FiAlertTriangle,
  FiCalendar,
  FiCheck,
  FiCheckCircle,
  FiClock,
  FiCopy,
  FiEdit3,
  FiMapPin,
  FiRefreshCw,
  FiUsers,
  FiX,
} from "react-icons/fi";

const API_URL = import.meta.env.VITE_API_URL;

const formatTien = (gia) =>
  Number(gia || 0).toLocaleString("vi-VN") + " ₫";

// Một dòng thông tin
function DongThongTin({ icon: Icon, nhan, giaTri }) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#f3ede3] text-[#8b2635]">
        <Icon size={17} />
      </span>

      <div className="min-w-0">
        <p className="text-xs text-[#806b59]">{nhan}</p>
        <p className="break-words text-sm font-semibold text-[#3b2c24]">
          {giaTri}
        </p>
      </div>
    </div>
  );
}

// Một dòng thông tin chuyển khoản
function DongChuyenKhoan({
  nhan,
  giaTri,
  coThanSao,
  daSao,
  onSao,
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-[#efe6d8] py-2.5 last:border-b-0">
      <div className="min-w-0">
        <p className="text-xs text-[#806b59]">{nhan}</p>
        <p className="break-all text-sm font-semibold text-[#3b2c24]">
          {giaTri}
        </p>
      </div>

      {coThanSao && (
        <button
          type="button"
          onClick={onSao}
          aria-label={`Sao chép ${nhan}`}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#d9cdbd] bg-white px-3 py-1.5 text-xs font-semibold text-[#8b2635] transition hover:bg-[#f3ede3]"
        >
          {daSao ? <FiCheck size={13} /> : <FiCopy size={13} />}
          {daSao ? "Đã chép" : "Sao chép"}
        </button>
      )}
    </div>
  );
}

export default function KetQuaDatBan({
  ketQua,
  trangThaiCoc,
  soKhach,
  soDienThoai,
  ngayHienThi,
  gio,
  tenKhuVuc,
  ghiChu,
  onDatMoi,
  onCapNhatThanhToan,
}) {
  const tienCoc = Number(ketQua?.tien_coc) || 0;
  const coCoc = tienCoc > 0;

  // Trạng thái cọc được quản lý nội bộ để tự cập nhật giao diện
  const [trangThaiHienTai, setTrangThaiHienTai] =
    useState(trangThaiCoc);

  const [hienThongBao, setHienThongBao] = useState(false);
  const [daSao, setDaSao] = useState("");
  const [qrLoi, setQrLoi] = useState(false);

  const trangThaiTruoc = useRef(trangThaiCoc);
  const daThongBaoThanhToan = useRef(false);

  // Đồng bộ nếu component cha truyền trạng thái mới
  useEffect(() => {
    setTrangThaiHienTai(trangThaiCoc);
  }, [trangThaiCoc]);

  const daThanhToan =
    trangThaiHienTai === "da_thanh_toan";

  const hetHan = trangThaiHienTai === "het_han";

  const dangCho =
    coCoc && !daThanhToan && !hetHan;

  // ==========================================
  // TỰ ĐỘNG KIỂM TRA THANH TOÁN MỖI 5 GIÂY
  // ==========================================
  useEffect(() => {
    const maDatBan = ketQua?.ma_dat_ban;

    if (!maDatBan || !coCoc || daThanhToan || hetHan) {
      return;
    }

    let dangKiemTra = false;
    let daHuy = false;

    const kiemTraThanhToan = async () => {
      if (dangKiemTra || daHuy) return;

      dangKiemTra = true;

      try {
        const response = await fetch(
          `${API_URL}/dat-ban/trang-thai-coc/${encodeURIComponent(
            maDatBan
          )}`,
          {
            method: "GET",
            headers: {
              Accept: "application/json",
            },
            cache: "no-store",
          }
        );

        if (!response.ok) {
          throw new Error("Không lấy được trạng thái thanh toán");
        }

        const data = await response.json();

        const trangThaiMoi =
          data?.trang_thai_coc ||
          data?.trangThaiCoc ||
          data?.data?.trang_thai_coc;

        if (trangThaiMoi === "da_thanh_toan") {
          setTrangThaiHienTai("da_thanh_toan");

          if (typeof onCapNhatThanhToan === "function") {
            onCapNhatThanhToan(data);
          }
        } else if (trangThaiMoi === "het_han") {
          setTrangThaiHienTai("het_han");
        }
      } catch (error) {
        console.error(
          "Lỗi kiểm tra trạng thái thanh toán:",
          error
        );
      } finally {
        dangKiemTra = false;
      }
    };

    // Kiểm tra ngay khi component được mở
    kiemTraThanhToan();

    // Sau đó tự kiểm tra mỗi 5 giây
    const timer = setInterval(kiemTraThanhToan, 5000);

    return () => {
      daHuy = true;
      clearInterval(timer);
    };
  }, [
    ketQua?.ma_dat_ban,
    coCoc,
    daThanhToan,
    hetHan,
    onCapNhatThanhToan,
  ]);

  // ==========================================
  // HIỆN THÔNG BÁO KHI VỪA THANH TOÁN THÀNH CÔNG
  // ==========================================
  useEffect(() => {
    if (
      trangThaiTruoc.current !== "da_thanh_toan" &&
      daThanhToan &&
      !daThongBaoThanhToan.current
    ) {
      daThongBaoThanhToan.current = true;
      setHienThongBao(true);

      const timer = setTimeout(() => {
        setHienThongBao(false);
      }, 8000);

      trangThaiTruoc.current = trangThaiHienTai;

      return () => clearTimeout(timer);
    }

    trangThaiTruoc.current = trangThaiHienTai;
  }, [trangThaiHienTai, daThanhToan]);

  // ==========================================
  // SAO CHÉP THÔNG TIN
  // ==========================================
  const saoChep = async (khoa, giaTri) => {
    try {
      await navigator.clipboard.writeText(String(giaTri));
      setDaSao(khoa);

      setTimeout(() => setDaSao(""), 2000);
    } catch {
      console.error("Không thể sao chép");
    }
  };

  const thanhToan = ketQua?.thanh_toan;

  const urlQR =
    thanhToan?.ngan_hang && thanhToan?.so_tai_khoan
      ? `https://img.vietqr.io/image/${encodeURIComponent(
          thanhToan.ngan_hang
        )}-${encodeURIComponent(
          thanhToan.so_tai_khoan
        )}-compact2.png` +
        `?amount=${tienCoc}` +
        `&addInfo=${encodeURIComponent(
          ketQua?.ma_dat_ban || ""
        )}` +
        `&accountName=${encodeURIComponent(
          thanhToan.chu_tai_khoan || ""
        )}`
      : "";

  useEffect(() => {
    setQrLoi(false);
  }, [urlQR]);

  // ==========================================
  // TIÊU ĐỀ THEO TRẠNG THÁI
  // ==========================================
  let tieuDe = "Đã gửi yêu cầu đặt bàn";
  let moTa = `Nhà hàng sẽ liên hệ qua số ${soDienThoai} để xác nhận.`;
  let mauNen = "bg-[#8b2635]";
  let IconTieuDe = FiCheckCircle;

  if (daThanhToan) {
    tieuDe = "Đã nhận tiền cọc";
    moTa =
      "Cảm ơn bạn. Nhà hàng đã nhận được tiền cọc và sẽ liên hệ với bạn sớm.";
    mauNen = "bg-emerald-700";
  } else if (hetHan) {
    tieuDe = "Đơn đặt bàn đã bị hủy";
    moTa =
      "Đã quá hạn đặt cọc nên đơn không còn được giữ bàn.";
    mauNen = "bg-red-700";
    IconTieuDe = FiAlertTriangle;
  } else if (dangCho) {
    tieuDe = "Chỉ còn một bước: đặt cọc giữ bàn";
    moTa =
      "Quét mã QR bên dưới để chuyển khoản. Trang sẽ tự cập nhật.";
    mauNen = "bg-amber-600";
    IconTieuDe = FiClock;
  }

  return (
    <section className="space-y-5">
      {/* THÔNG BÁO THANH TOÁN THÀNH CÔNG */}
      {hienThongBao && (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-x-4 top-4 z-50 mx-auto max-w-md"
        >
          <div className="flex items-start gap-3 rounded-xl border border-emerald-300 bg-white p-4 shadow-xl">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white">
              <FiCheck size={22} />
            </span>

            <div className="min-w-0 flex-1">
              <p className="font-bold text-emerald-800">
                Thanh toán thành công
              </p>

              <p className="mt-0.5 text-sm text-[#3b2c24]">
                Đã nhận {formatTien(tienCoc)} tiền cọc cho đơn{" "}
                <strong>{ketQua?.ma_dat_ban}</strong>.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setHienThongBao(false)}
              aria-label="Đóng thông báo"
              className="rounded-lg p-1 text-gray-500 hover:bg-gray-100"
            >
              <FiX size={18} />
            </button>
          </div>
        </div>
      )}

      {/* THẺ CHÍNH */}
      <div className="overflow-hidden rounded-2xl border border-[#e6dacb] bg-white shadow-sm">
        <div className={`${mauNen} px-5 py-6 text-center text-white sm:px-8`}>
          <span className="relative mx-auto flex h-16 w-16 items-center justify-center">
            {daThanhToan && (
              <span className="absolute inset-0 rounded-full bg-white/30 motion-safe:animate-ping" />
            )}

            <span className="relative flex h-16 w-16 items-center justify-center rounded-full bg-white/20">
              <IconTieuDe size={34} />
            </span>
          </span>

          <h2 className="mt-4 text-xl font-bold sm:text-2xl">
            {tieuDe}
          </h2>

          <p className="mx-auto mt-1.5 max-w-md text-sm leading-6 text-white/90">
            {moTa}
          </p>

          {ketQua?.ma_dat_ban && (
            <div className="mt-5 inline-flex flex-col items-center rounded-xl bg-white px-6 py-3 text-[#3b2c24]">
              <span className="text-xs text-[#806b59]">
                Mã đặt bàn
              </span>

              <span className="text-2xl font-bold tracking-wider text-[#8b2635]">
                {ketQua.ma_dat_ban}
              </span>
            </div>
          )}
        </div>

        {/* KHU VỰC ĐẶT CỌC */}
        {dangCho && (
          <div className="border-b border-[#efe6d8] bg-amber-50 p-5 sm:p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="font-bold text-amber-900">
                Số tiền cần cọc
                {ketQua?.phan_tram_coc
                  ? ` (${ketQua.phan_tram_coc}%)`
                  : ""}
              </p>

              <p className="text-2xl font-bold text-[#8b2635]">
                {formatTien(tienCoc)}
              </p>
            </div>

            {ketQua?.thong_bao && (
              <p className="mt-2 text-sm leading-6 text-amber-900">
                {ketQua.thong_bao}
              </p>
            )}

            {thanhToan ? (
              <div className="mt-4 grid gap-5 sm:grid-cols-[260px_1fr] sm:items-start">
                <div className="mx-auto w-full max-w-[260px]">
                  {urlQR && !qrLoi ? (
                    <>
                      <img
                        src={urlQR}
                        alt="Mã QR chuyển khoản đặt cọc"
                        className="w-full rounded-xl border border-amber-200 bg-white p-2"
                        onError={() => setQrLoi(true)}
                      />

                      <p className="mt-2 text-center text-xs text-amber-900">
                        Mở app ngân hàng và quét mã
                      </p>
                    </>
                  ) : (
                    <div className="flex aspect-square w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-amber-400 bg-white p-4 text-center">
                      <FiAlertTriangle
                        className="text-amber-600"
                        size={28}
                      />

                      <p className="text-sm font-semibold text-amber-900">
                        Chưa hiển thị được mã QR
                      </p>

                      <p className="text-xs leading-5 text-amber-900">
                        {urlQR
                          ? "Không tải được ảnh QR. Bạn hãy chuyển khoản thủ công theo thông tin bên cạnh."
                          : "Thiếu thông tin ngân hàng hoặc số tài khoản để tạo mã. Bạn hãy chuyển khoản thủ công hoặc liên hệ nhà hàng."}
                      </p>
                    </div>
                  )}
                </div>

                <div className="rounded-xl bg-white px-4 py-1">
                  {thanhToan.ngan_hang && (
                    <DongChuyenKhoan
                      nhan="Ngân hàng"
                      giaTri={thanhToan.ngan_hang}
                    />
                  )}

                  <DongChuyenKhoan
                    nhan="Số tài khoản"
                    giaTri={thanhToan.so_tai_khoan}
                    coThanSao
                    daSao={daSao === "stk"}
                    onSao={() =>
                      saoChep("stk", thanhToan.so_tai_khoan)
                    }
                  />

                  {thanhToan.chu_tai_khoan && (
                    <DongChuyenKhoan
                      nhan="Chủ tài khoản"
                      giaTri={thanhToan.chu_tai_khoan}
                    />
                  )}

                  <DongChuyenKhoan
                    nhan="Số tiền"
                    giaTri={formatTien(tienCoc)}
                    coThanSao
                    daSao={daSao === "tien"}
                    onSao={() => saoChep("tien", tienCoc)}
                  />

                  <DongChuyenKhoan
                    nhan="Nội dung chuyển khoản"
                    giaTri={ketQua.ma_dat_ban}
                    coThanSao
                    daSao={daSao === "nd"}
                    onSao={() =>
                      saoChep("nd", ketQua.ma_dat_ban)
                    }
                  />
                </div>
              </div>
            ) : (
              <p className="mt-3 text-sm text-amber-900">
                Nhà hàng sẽ liên hệ hướng dẫn cách chuyển khoản qua số{" "}
                {soDienThoai}.
              </p>
            )}

            <p className="mt-4 flex items-center gap-2 rounded-lg bg-white px-3 py-2 text-sm text-amber-900">
              <FiRefreshCw
                className="shrink-0 animate-spin"
                size={15}
              />
              Đang chờ nhận tiền. Bạn không cần tải lại trang.
            </p>
          </div>
        )}

        {/* ĐÃ NHẬN CỌC */}
        {daThanhToan && (
          <div className="flex items-center gap-3 border-b border-[#efe6d8] bg-emerald-50 px-5 py-4 text-sm text-emerald-900 sm:px-8">
            <FiCheckCircle className="shrink-0" size={20} />

            <p>
              Đã nhận <strong>{formatTien(tienCoc)}</strong> tiền cọc.
              Khoản này sẽ được trừ vào hóa đơn khi bạn dùng bữa.
            </p>
          </div>
        )}

        {/* QUÁ HẠN */}
        {hetHan && (
          <div className="border-b border-[#efe6d8] bg-red-50 px-5 py-4 text-sm leading-6 text-red-800 sm:px-8">
            Nếu bạn đã chuyển khoản, vui lòng liên hệ nhà hàng và đọc mã{" "}
            <strong>{ketQua?.ma_dat_ban}</strong> để được hỗ trợ.
          </div>
        )}

        {/* CHI TIẾT ĐẶT BÀN */}
        <div className="p-5 sm:p-6">
          <h3 className="mb-4 text-sm font-semibold text-[#8b2635]">
            Chi tiết đặt bàn
          </h3>

          <div className="grid gap-4 sm:grid-cols-2">
            <DongThongTin
              icon={FiCalendar}
              nhan="Thời gian"
              giaTri={`${ngayHienThi} lúc ${gio}`}
            />

            <DongThongTin
              icon={FiUsers}
              nhan="Số khách"
              giaTri={`${soKhach} người`}
            />

            <DongThongTin
              icon={FiMapPin}
              nhan="Khu vực và bàn"
              giaTri={`${tenKhuVuc} · ${
                ketQua?.ma_ban
                  ? `Bàn ${ketQua.ma_ban}`
                  : "Nhà hàng sẽ sắp xếp"
              }`}
            />

            <DongThongTin
              icon={FiEdit3}
              nhan="Ghi chú"
              giaTri={ghiChu?.trim() || "Không có ghi chú"}
            />
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={onDatMoi}
        className="w-full rounded-lg border border-[#8b2635] bg-white px-5 py-3 text-sm font-semibold text-[#8b2635] transition hover:bg-[#f3ede3] sm:w-auto"
      >
        Đặt thêm bàn khác
      </button>
    </section>
  );
}
