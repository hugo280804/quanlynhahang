
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  FiArrowRight,
  FiCheckCircle,
  FiClock,
  FiMapPin,
  FiPhone,
  FiHeart,
  FiCoffee,
  FiUsers,
  FiAward,
  FiStar,
  FiCalendar,
  FiSun,
  FiFeather,
} from "react-icons/fi";

import Banner from "./components/Banner";
import MonAnCard from "./components/MonAnCard";
import { getMonAn } from "../../services/monAnService";

const danhMucNoiBat = [
  {
    so: "01",
    ten: "Cơm niêu truyền thống",
    moTa: "Hạt cơm dẻo thơm, nóng hổi, gợi nhớ bữa cơm gia đình.",
    anh: "https://nhahangkhe.vn/wp-content/uploads/2024/05/Com-nieu-que-nha-va-thuc-an-kem-ca-kho-to-va-thit-kho-tau-mon-an-yeu-thich-cua-Nguoi-Viet.jpg",
  },
  {
    so: "02",
    ten: "Món kho đậm đà",
    moTa: "Hương vị thân quen được chăm chút trong từng công đoạn.",
    anh: "https://giadinh.mediacdn.vn/296230595582509056/2025/2/25/kho3-17404555070051256817091.jpg",
  },
  {
    so: "03",
    ten: "Rau xanh thanh vị",
    moTa: "Những món rau tươi ngon giúp bữa ăn thêm tròn vị.",
    anh: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=800&q=85",
  },
  {
    so: "04",
    ten: "Canh nhà nóng ấm",
    moTa: "Vị ngọt tự nhiên, mang đến cảm giác nhẹ nhàng thân thuộc.",
    anh: "https://photo.znews.vn/w660/Uploaded/qhj_pwqvdvicbu/2020_06_17/18879022_1895043417451208_8655135537037836288_n_2_1_.jpg",
  },
];

const giaTriNhaHang = [
  {
    icon: FiHeart,
    tieuDe: "Tận tâm trong từng món ăn",
    moTa:
      "Mỗi món ăn được chuẩn bị bằng sự chỉn chu, với mong muốn mang đến trải nghiệm trọn vẹn cho thực khách.",
  },
  {
    icon: FiCoffee,
    tieuDe: "Trân trọng hương vị Việt",
    moTa:
      "Cơm Việt gìn giữ nét thân quen của ẩm thực Việt Nam, kết hợp cách trình bày tinh tế và hiện đại.",
  },
  {
    icon: FiUsers,
    tieuDe: "Gắn kết những yêu thương",
    moTa:
      "Không gian dành cho những bữa cơm gia đình, những buổi gặp gỡ và khoảnh khắc đáng nhớ bên nhau.",
  },
];

const khongGian = [
  {
    ten: "Không gian ấm cúng",
    moTa: "Thư thái trong từng khoảnh khắc dùng bữa.",
    anh: "https://aeonmall-review-rikkei.cdn.vccloud.vn/website/21/articles/July2025/cbbb771b-566c-4c0b-8cec-2f3f809ae68b.jpg",
    className: "lg:col-span-2 lg:row-span-2",
  },
  {
    ten: "Bữa cơm sum vầy",
    moTa: "Nơi gia đình cùng sẻ chia những câu chuyện.",
    anh: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSW_hq0lGXjdJSGUaN7-jE89mityeMpZ2rI6C2qRB3peVOh0V91U8CE8E5n&s=10",
    className: "",
  },
  {
    ten: "Góc nhỏ bình yên",
    moTa: "Một khoảng dừng nhẹ nhàng giữa ngày bận rộn.",
    anh: "https://cdn3.ivivu.com/2024/09/Moments-Hoi-An-1.jpg",
    className: "",
  },
];

const quyTrinhPhucVu = [
  {
    so: "01",
    icon: FiCalendar,
    ten: "Đặt bàn thuận tiện",
    moTa:
      "Chọn ngày, giờ, số lượng khách và khu vực phù hợp với nhu cầu của bạn.",
  },
  {
    so: "02",
    icon: FiCheckCircle,
    ten: "Xác nhận chu đáo",
    moTa:
      "Nhà hàng tiếp nhận thông tin và hỗ trợ xác nhận lịch đặt bàn.",
  },
  {
    so: "03",
    icon: FiCoffee,
    ten: "Thưởng thức trọn vẹn",
    moTa:
      "Tận hưởng món ngon và dành thời gian cho những người thân yêu.",
  },
];

export default function TrangChu() {
  const [monAn, setMonAn] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const fetchMonAn = async () => {
      try {
        const data = await getMonAn();

        const danhSach = Array.isArray(data)
          ? data
          : Array.isArray(data?.data)
            ? data.data
            : [];

        const dangBan = danhSach.filter((mon) => {
          const trangThai = mon.trang_thai || mon.trangThai;
          return !trangThai || trangThai === "dang_ban";
        });

        if (active) {
          setMonAn(dangBan.slice(0, 3));
        }
      } catch (error) {
        console.error("Không tải được danh sách món ăn:", error);

        if (active) {
          setMonAn([]);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    fetchMonAn();

    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="min-h-screen overflow-hidden bg-[#fffdf9] text-[#493426]">
      {/* BANNER CHÍNH */}
      <Banner />

      {/* THÔNG TIN NHÀ HÀNG */}
      <section className="border-b border-[#e9dfd1] bg-[#f8f2e9]">
        <div className="mx-auto grid max-w-7xl grid-cols-1 divide-y divide-[#e5d8c7] px-6 py-2 sm:grid-cols-3 sm:divide-x sm:divide-y-0 lg:px-8">
          <div className="flex items-center gap-4 py-5 sm:px-6">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center border border-[#dfceb5] bg-[#fffaf3] text-[#a17c4d]">
              <FiMapPin size={20} strokeWidth={1.6} />
            </div>
            <div>
              <p className="text-sm font-semibold">Không gian tinh tế</p>
              <p className="mt-1 text-xs text-[#85786a]">
                Ấm cúng cho mọi dịp
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 py-5 sm:px-6">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center border border-[#dfceb5] bg-[#fffaf3] text-[#a17c4d]">
              <FiClock size={20} strokeWidth={1.6} />
            </div>
            <div>
              <p className="text-sm font-semibold">Phục vụ tận tâm</p>
              <p className="mt-1 text-xs text-[#85786a]">
                Chăm chút từng trải nghiệm
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 py-5 sm:px-6">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center border border-[#dfceb5] bg-[#fffaf3] text-[#a17c4d]">
              <FiCheckCircle size={20} strokeWidth={1.6} />
            </div>
            <div>
              <p className="text-sm font-semibold">Nguyên liệu chọn lọc</p>
              <p className="mt-1 text-xs text-[#85786a]">
                Trân trọng hương vị Việt
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* GIỚI THIỆU NHÀ HÀNG */}
      <section className="mx-auto grid max-w-7xl items-center gap-12 px-6 py-20 lg:grid-cols-2 lg:gap-20 lg:px-8 lg:py-28">
        <div className="relative pb-5 pr-4 sm:pr-8">
          <div className="absolute -left-3 -top-3 h-24 w-24 border-l border-t border-[#c6a16b]" />

          <img
            src="https://nhahangphungthanh.vn/wp-content/uploads/2025/07/Layout-4-anh-ngang-1.jpg"
            alt="Không gian thưởng thức ẩm thực tại nhà hàng"
            loading="lazy"
            className="relative h-[370px] w-full object-cover sm:h-[470px]"
          />

          <div className="absolute -bottom-1 right-0 z-10 border border-[#fffdf9] bg-[#c6a16b] px-6 py-4 text-center text-[#302217] sm:right-5">
            <p className="font-serif text-2xl italic">Cơm Việt</p>
            <p className="mt-1 text-[10px] uppercase tracking-[0.2em]">
              Vị ngon quê nhà
            </p>
          </div>
        </div>

        <div className="pt-3 lg:pl-2">
          <p className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.23em] text-[#a17c4d]">
            <span className="h-px w-9 bg-[#c6a16b]" />
            Câu chuyện của chúng tôi
          </p>

          <h2 className="mt-6 font-serif text-4xl leading-tight sm:text-5xl">
            Nơi tinh hoa ẩm thực Việt được kể bằng hương vị
          </h2>

          <p className="mt-6 text-sm leading-8 text-[#7e7062] sm:text-base">
            Cơm Việt mong muốn mang những hương vị thân quen của bữa cơm
            Việt đến một không gian thưởng thức chỉn chu, thanh lịch và
            gần gũi. Mỗi món ăn là sự kết hợp giữa nguyên liệu được chọn
            lọc, cách chế biến tỉ mỉ và sự trân trọng dành cho thực khách.
          </p>

          <p className="mt-4 text-sm leading-8 text-[#7e7062] sm:text-base">
            Chúng tôi tin rằng một bữa ăn đáng nhớ không chỉ nằm ở món
            ngon, mà còn ở những khoảnh khắc sum vầy được sẻ chia.
          </p>

          <Link
            to="/gioi-thieu"
            className="group mt-8 inline-flex items-center gap-3 border-b border-[#b28b53] pb-2 text-sm font-semibold text-[#624735] transition hover:text-[#a17c4d]"
          >
            Tìm hiểu về Cơm Việt
            <FiArrowRight
              size={17}
              className="transition-transform duration-300 group-hover:translate-x-1"
            />
          </Link>
        </div>
      </section>

      {/* MÓN ĂN NỔI BẬT */}
      <section className="relative overflow-hidden bg-[#f8f3e9] py-20 sm:py-24 lg:py-28">
        <div className="pointer-events-none absolute -right-24 top-20 h-72 w-72 rounded-full border border-[#d8c39f]/30 sm:h-96 sm:w-96" />
        <div className="pointer-events-none absolute -right-12 top-32 h-56 w-56 rounded-full border border-[#d8c39f]/20 sm:h-72 sm:w-72" />

        <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
          <div className="mb-12 flex flex-col gap-6 md:mb-14 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-3 rounded-full border border-[#e4d4bc] bg-[#fffaf2] px-4 py-2">
                <span className="h-2 w-2 rounded-full bg-[#a67c45]" />
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#89653c] sm:text-xs">
                  Bếp nhà Cơm Việt
                </p>
              </div>

              <h2 className="mt-5 font-serif text-4xl font-semibold leading-tight text-[#493426] sm:text-5xl lg:text-6xl">
                Ngon như cơm mẹ nấu,
                <span className="mt-2 block font-normal italic text-[#a67c45]">
                  ấm lòng người xa quê.
                </span>
              </h2>

              <p className="mt-5 max-w-xl text-sm leading-8 text-[#81715f] sm:text-base">
                Từ niêu cơm nóng hổi đến những món kho đậm đà, mỗi món ăn
                đều gợi nhớ bữa cơm gia đình thân thuộc và hương vị quê nhà.
              </p>
            </div>

            <Link
              to="/thuc-don"
              className="group inline-flex min-h-12 w-fit items-center gap-3 rounded-full border border-[#9b7548]/40 bg-[#fffaf2] px-6 text-sm font-semibold text-[#624735] transition duration-300 hover:border-[#624735] hover:bg-[#624735] hover:text-white"
            >
              Xem tất cả món ngon
              <FiArrowRight
                size={17}
                className="transition-transform duration-300 group-hover:translate-x-1"
              />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="overflow-hidden rounded-2xl border border-[#e9decd] bg-[#fffdf8] p-3"
                >
                  <div className="aspect-[4/3] animate-pulse rounded-xl bg-[#e9decd]" />
                  <div className="px-2 pb-3 pt-5">
                    <div className="h-5 w-2/3 animate-pulse rounded bg-[#e9decd]" />
                    <div className="mt-4 h-4 w-full animate-pulse rounded bg-[#f0e7db]" />
                    <div className="mt-3 h-4 w-1/3 animate-pulse rounded bg-[#f0e7db]" />
                  </div>
                </div>
              ))}
            </div>
          ) : monAn.length > 0 ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-7">
              {monAn.map((mon, index) => (
                <div
                  key={mon.id ?? mon.mon_an_id ?? mon.id_mon_an ?? index}
                  className="group relative rounded-2xl border border-[#e8dcc9] bg-[#fffdf8] p-3 shadow-[0_8px_30px_rgba(83,59,35,0.04)] transition duration-500 hover:-translate-y-1 hover:border-[#d2b98e] hover:shadow-[0_18px_40px_rgba(83,59,35,0.10)]"
                >
                  <div className="pointer-events-none absolute left-6 top-6 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-white/70 bg-[#fffaf0]/95 font-serif text-sm italic text-[#765638] shadow-sm">
                    0{index + 1}
                  </div>

                  <div className="[&_article]:h-full [&_article]:overflow-hidden [&_article]:rounded-xl [&_article]:border-0 [&_article]:bg-transparent [&_article]:shadow-none [&_article>div:first-child]:overflow-hidden [&_article>div:first-child]:rounded-xl [&_article>div:first-child_img]:aspect-[4/3] [&_article>div:first-child_img]:h-auto [&_article>div:first-child_img]:min-h-[230px] [&_article>div:first-child_img]:w-full [&_article>div:first-child_img]:object-cover [&_article>div:first-child_img]:transition-transform [&_article>div:first-child_img]:duration-700 [&_article>div:first-child_img]:group-hover:scale-105 [&_article>div:last-child]:border-0 [&_article>div:last-child]:px-2 [&_article>div:last-child]:pb-3 [&_article>div:last-child]:pt-5">
                    <MonAnCard mon={mon} chiXem />
                  </div>

                  <div className="pointer-events-none absolute bottom-4 right-5 text-[9px] font-semibold uppercase tracking-[0.18em] text-[#a58a66]/70">
                    Hương vị Việt
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-[#d8c6ac] bg-[#fffaf2] px-6 py-14 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#efe2ce] text-[#8a6847]">
                <FiCoffee size={27} strokeWidth={1.5} />
              </div>

              <h3 className="mt-5 font-serif text-2xl font-semibold text-[#493426]">
                Món ngon đang chờ bạn khám phá
              </h3>

              <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-[#85786a]">
                Hãy ghé thăm thực đơn Cơm Việt để tìm những hương vị thân
                quen cho bữa ăn hôm nay.
              </p>

              <Link
                to="/thuc-don"
                className="mt-6 inline-flex min-h-12 items-center gap-3 rounded-full bg-[#624735] px-6 text-sm font-semibold text-white transition hover:bg-[#8a6847]"
              >
                Khám phá thực đơn
                <FiArrowRight size={17} />
              </Link>
            </div>
          )}

          <div className="mt-12 flex flex-col items-center justify-center gap-3 border-t border-[#e5d8c4] pt-8 text-center sm:flex-row sm:gap-5">
            <span className="font-serif text-lg italic text-[#87643f]">
              Bữa cơm ngon
            </span>
            <span className="hidden h-1 w-1 rounded-full bg-[#c6a16b] sm:block" />
            <p className="text-xs tracking-wide text-[#897968]">
              Gắn kết gia đình · Lưu giữ hương vị Việt
            </p>
          </div>
        </div>
      </section>

      {/* DANH MỤC HƯƠNG VỊ VIỆT */}
      <section className="bg-[#fffdf9] py-20 sm:py-24 lg:py-28">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#a17c4d]">
              Hương vị thân quen
            </p>

            <h2 className="mt-5 font-serif text-4xl leading-tight sm:text-5xl">
              Mâm cơm Việt, trọn vị yêu thương
            </h2>

            <p className="mt-5 text-sm leading-8 text-[#85786a] sm:text-base">
              Mỗi món ăn mang một nét riêng, từ vị đậm đà của món kho,
              sự thanh mát của rau xanh đến những bát canh nóng hổi.
              Tất cả cùng tạo nên một bữa cơm tròn vị.
            </p>
          </div>

          <div className="mt-14 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {danhMucNoiBat.map((item) => (
              <article
                key={item.so}
                className="group overflow-hidden border border-[#eee3d4] bg-white transition duration-500 hover:-translate-y-1 hover:shadow-[0_18px_40px_rgba(83,59,35,0.10)]"
              >
                <div className="relative overflow-hidden">
                  <img
                    src={item.anh}
                    alt={item.ten}
                    loading="lazy"
                    className="h-64 w-full object-cover transition duration-700 group-hover:scale-110"
                  />

                  <span className="absolute left-4 top-4 flex h-10 w-10 items-center justify-center border border-white/70 bg-[#fffaf3]/95 font-serif text-sm text-[#765638]">
                    {item.so}
                  </span>
                </div>

                <div className="p-6">
                  <h3 className="font-serif text-xl font-semibold">
                    {item.ten}
                  </h3>

                  <p className="mt-3 text-sm leading-7 text-[#85786a]">
                    {item.moTa}
                  </p>

                  <Link
                    to="/thuc-don"
                    className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#987144] transition hover:text-[#493426]"
                  >
                    Khám phá thực đơn
                    <FiArrowRight size={16} />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* GIÁ TRỊ CỦA CƠM VIỆT */}
      <section className="relative overflow-hidden bg-[#f4ecdf] py-20 sm:py-24">
        <div className="pointer-events-none absolute -left-20 -top-20 h-72 w-72 rounded-full border border-[#d6bd96]/40" />

        <div className="relative mx-auto max-w-7xl px-6 lg:px-8">
          <div className="grid gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:items-center lg:gap-20">
            <div>
              <p className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-[#a17c4d]">
                <span className="h-px w-9 bg-[#c6a16b]" />
                Điều chúng tôi trân quý
              </p>

              <h2 className="mt-6 font-serif text-4xl leading-tight sm:text-5xl">
                Không chỉ là bữa ăn, mà còn là sự sẻ chia
              </h2>

              <p className="mt-6 text-sm leading-8 text-[#7e7062] sm:text-base">
                Cơm Việt hướng đến một trải nghiệm ẩm thực gần gũi,
                nơi những điều giản dị được chăm chút và mỗi cuộc gặp gỡ
                đều có cơ hội trở thành một kỷ niệm đẹp.
              </p>

              <Link
                to="/gioi-thieu"
                className="mt-8 inline-flex items-center gap-3 bg-[#624735] px-6 py-4 text-sm font-semibold text-white transition hover:bg-[#8a6847]"
              >
                Khám phá câu chuyện của chúng tôi
                <FiArrowRight size={17} />
              </Link>
            </div>

            <div className="grid gap-5">
              {giaTriNhaHang.map((item, index) => {
                const Icon = item.icon;

                return (
                  <div
                    key={item.tieuDe}
                    className="flex gap-5 border border-[#e6d8c3] bg-[#fffaf3] p-6 transition hover:border-[#c6a16b] sm:p-8"
                  >
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center border border-[#dfceb5] bg-[#f7eddf] text-[#9b7548]">
                      <Icon size={25} strokeWidth={1.5} />
                    </div>

                    <div>
                      <p className="text-xs font-semibold tracking-[0.15em] text-[#a17c4d]">
                        GIÁ TRỊ 0{index + 1}
                      </p>

                      <h3 className="mt-2 font-serif text-xl font-semibold sm:text-2xl">
                        {item.tieuDe}
                      </h3>

                      <p className="mt-3 text-sm leading-7 text-[#85786a]">
                        {item.moTa}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* KHÔNG GIAN NHÀ HÀNG */}
      <section className="bg-[#fffdf9] py-20 sm:py-24 lg:py-28">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <p className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.23em] text-[#a17c4d]">
                <span className="h-px w-9 bg-[#c6a16b]" />
                Không gian của những cuộc gặp gỡ
              </p>

              <h2 className="mt-5 font-serif text-4xl leading-tight sm:text-5xl">
                Một góc bình yên giữa nhịp sống thường ngày
              </h2>

              <p className="mt-5 text-sm leading-8 text-[#85786a] sm:text-base">
                Dành thời gian bên gia đình, gặp gỡ bạn bè hay tổ chức
                những dịp đặc biệt trong không gian ấm cúng và tinh tế.
              </p>
            </div>

            <Link
              to="/dat-ban"
              className="inline-flex min-h-12 w-fit items-center gap-3 border border-[#c6a16b] px-6 text-sm font-semibold text-[#624735] transition hover:bg-[#624735] hover:text-white"
            >
              Chọn chỗ ngồi của bạn
              <FiArrowRight size={17} />
            </Link>
          </div>

          <div className="mt-12 grid auto-rows-[250px] grid-cols-1 gap-5 sm:grid-cols-2 lg:auto-rows-[240px] lg:grid-cols-3">
            {khongGian.map((item) => (
              <article
                key={item.ten}
                className={`group relative overflow-hidden ${item.className}`}
              >
                <img
                  src={item.anh}
                  alt={item.ten}
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                />

                <div className="absolute inset-0 bg-gradient-to-t from-[#20170f]/85 via-[#20170f]/15 to-transparent" />

                <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8">
                  <p className="text-xs font-medium uppercase tracking-[0.2em] text-[#e4c18d]">
                    Cơm Việt
                  </p>

                  <h3 className="mt-2 font-serif text-2xl text-white sm:text-3xl">
                    {item.ten}
                  </h3>

                  <p className="mt-2 text-sm leading-6 text-white/80">
                    {item.moTa}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* QUY TRÌNH ĐẶT BÀN */}
      <section className="border-y border-[#e9dfd1] bg-[#f8f2e9] py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#a17c4d]">
              Một vài bước đơn giản
            </p>

            <h2 className="mt-5 font-serif text-4xl leading-tight sm:text-5xl">
              Để mỗi cuộc hẹn thêm trọn vẹn
            </h2>

            <p className="mt-5 text-sm leading-8 text-[#85786a] sm:text-base">
              Chủ động lên kế hoạch cho bữa ăn của bạn với quy trình
              đặt bàn trực tuyến thuận tiện.
            </p>
          </div>

          <div className="relative mt-14 grid gap-8 md:grid-cols-3 md:gap-6">
            {quyTrinhPhucVu.map((item, index) => {
              const Icon = item.icon;

              return (
                <article
                  key={item.so}
                  className="relative border border-[#e5d7c3] bg-[#fffdf9] p-8 text-center transition duration-300 hover:-translate-y-1 hover:shadow-lg"
                >
                  <span className="absolute right-5 top-5 font-serif text-3xl italic text-[#d9c4a3]">
                    {item.so}
                  </span>

                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-[#ddc8a7] bg-[#f8f0e4] text-[#967044]">
                    <Icon size={26} strokeWidth={1.5} />
                  </div>

                  <h3 className="mt-6 font-serif text-2xl font-semibold">
                    {item.ten}
                  </h3>

                  <p className="mt-4 text-sm leading-7 text-[#85786a]">
                    {item.moTa}
                  </p>

                  {index < quyTrinhPhucVu.length - 1 && (
                    <div className="absolute -right-5 top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[#e5d7c3] bg-[#fffdf9] text-[#a17c4d] md:flex">
                      <FiArrowRight size={18} />
                    </div>
                  )}
                </article>
              );
            })}
          </div>

          <div className="mt-10 text-center">
            <Link
              to="/dat-ban"
              className="inline-flex min-h-14 items-center justify-center gap-3 bg-[#624735] px-8 text-sm font-semibold text-white transition hover:bg-[#8a6847]"
            >
              <FiCalendar size={18} />
              Đặt bàn ngay
              <FiArrowRight size={17} />
            </Link>
          </div>
        </div>
      </section>

      {/* LỜI NHẮN TỪ CƠM VIỆT */}
      <section className="relative overflow-hidden bg-[#fffdf9] px-6 py-20 sm:py-28">
        <div className="pointer-events-none absolute left-1/2 top-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#e6d5b9]/50 sm:h-96 sm:w-96" />

        <div className="relative mx-auto max-w-4xl text-center">
          <FiFeather
            size={34}
            strokeWidth={1.2}
            className="mx-auto text-[#b18a54]"
          />

          <p className="mt-6 text-xs font-semibold uppercase tracking-[0.25em] text-[#a17c4d]">
            Từ căn bếp nhỏ đến bàn ăn của bạn
          </p>

          <h2 className="mt-6 font-serif text-4xl leading-tight sm:text-5xl lg:text-6xl">
            “Có những hương vị không chỉ để thưởng thức, mà còn để nhớ về.”
          </h2>

          <p className="mx-auto mt-7 max-w-2xl text-sm leading-8 text-[#85786a] sm:text-base">
            Đó là tinh thần mà Cơm Việt mong muốn gửi gắm trong từng
            bữa ăn. Chúng tôi hy vọng mỗi lần ghé thăm, bạn đều tìm thấy
            một chút thân quen, một chút bình yên và thật nhiều niềm vui
            bên những người mình yêu quý.
          </p>

          <div className="mx-auto mt-8 h-px w-16 bg-[#c6a16b]" />

          <p className="mt-5 font-serif text-2xl italic text-[#8d6942]">
            Cơm Việt — Vị ngon quê nhà
          </p>
        </div>
      </section>

      {/* GIỚI THIỆU TRẢI NGHIỆM */}
      <section className="bg-[#f4ecdf] py-16 sm:py-20">
        <div className="mx-auto grid max-w-7xl gap-10 px-6 sm:grid-cols-2 lg:grid-cols-4 lg:px-8">
          <div className="flex flex-col items-center text-center">
            <FiAward size={30} className="text-[#a17c4d]" strokeWidth={1.4} />
            <h3 className="mt-4 font-serif text-xl font-semibold">
              Chỉn chu
            </h3>
            <p className="mt-2 text-sm leading-7 text-[#85786a]">
              Quan tâm đến chất lượng món ăn và trải nghiệm của khách.
            </p>
          </div>

          <div className="flex flex-col items-center text-center">
            <FiHeart size={30} className="text-[#a17c4d]" strokeWidth={1.4} />
            <h3 className="mt-4 font-serif text-xl font-semibold">
              Gần gũi
            </h3>
            <p className="mt-2 text-sm leading-7 text-[#85786a]">
              Giữ gìn tinh thần ấm áp của những bữa cơm Việt.
            </p>
          </div>

          <div className="flex flex-col items-center text-center">
            <FiStar size={30} className="text-[#a17c4d]" strokeWidth={1.4} />
            <h3 className="mt-4 font-serif text-xl font-semibold">
              Tinh tế
            </h3>
            <p className="mt-2 text-sm leading-7 text-[#85786a]">
              Chăm chút không gian và cách phục vụ trong từng chi tiết.
            </p>
          </div>

          <div className="flex flex-col items-center text-center">
            <FiSun size={30} className="text-[#a17c4d]" strokeWidth={1.4} />
            <h3 className="mt-4 font-serif text-xl font-semibold">
              Thân thiện
            </h3>
            <p className="mt-2 text-sm leading-7 text-[#85786a]">
              Mong mỗi thực khách đều có khoảng thời gian thật thoải mái.
            </p>
          </div>
        </div>
      </section>

      {/* MỜI ĐẶT BÀN */}
      <section className="relative overflow-hidden bg-[#39291e]">
        <div className="absolute inset-0 opacity-20">
          <img
            src="https://kenh14cdn.com/203336854389633024/2025/6/6/screen-shot-2025-06-06-at-113008-1749194869173499538658-1749197312091-1749197312432789175706.png"
            alt=""
            className="h-full w-full object-cover"
            loading="lazy"
          />
        </div>

        <div className="relative mx-auto flex max-w-7xl flex-col items-start justify-between gap-8 px-6 py-16 sm:py-20 lg:flex-row lg:items-center lg:px-8">
          <div className="max-w-2xl text-white">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#e0bd83]">
              Một trải nghiệm đáng nhớ
            </p>

            <h2 className="mt-4 font-serif text-4xl leading-tight sm:text-5xl">
              Dành cho bạn một chỗ ngồi thật đặc biệt
            </h2>

            <p className="mt-5 text-sm leading-7 text-white/70 sm:text-base">
              Hãy để Cơm Việt đồng hành cùng những bữa ăn gia đình,
              buổi gặp gỡ thân mật và những dịp kỷ niệm ý nghĩa.
              Đặt bàn trước để chủ động sắp xếp cho cuộc hẹn của bạn.
            </p>
          </div>

          <div className="flex shrink-0 flex-col gap-4 sm:flex-row lg:flex-col">
            <Link
              to="/dat-ban"
              className="inline-flex min-h-14 items-center justify-center gap-3 bg-[#c6a16b] px-7 text-sm font-semibold text-[#302217] transition hover:bg-[#e0c18e]"
            >
              <FiClock size={17} />
              Đặt bàn trực tuyến
              <FiArrowRight size={17} />
            </Link>

            <Link
              to="/lien-he"
              className="inline-flex min-h-14 items-center justify-center gap-3 border border-white/40 px-7 text-sm font-medium text-white transition hover:bg-white/10"
            >
              <FiPhone size={17} />
              Liên hệ nhà hàng
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
