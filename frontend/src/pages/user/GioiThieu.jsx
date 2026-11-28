
import { Link } from "react-router-dom";
import {
  FiHeart,
  FiCoffee,
  FiUsers,
  FiArrowRight,
  FiCheckCircle,
  FiClock,
  FiAward,
  FiFeather,
  FiStar,
  FiSun,
  FiMapPin,
  FiCalendar,
} from "react-icons/fi";

const giaTri = [
  {
    icon: FiHeart,
    title: "Tận tâm trong từng chi tiết",
    text: "Chúng tôi chăm chút từ khâu lựa chọn nguyên liệu, chế biến món ăn đến cách phục vụ để mỗi vị khách đều cảm nhận được sự chu đáo.",
    number: "01",
  },
  {
    icon: FiCoffee,
    title: "Trân trọng hương vị Việt",
    text: "Giữ gìn nét thân thuộc của ẩm thực Việt Nam, kết hợp cách trình bày tinh tế để những món ăn quen thuộc trở nên đáng nhớ.",
    number: "02",
  },
  {
    icon: FiUsers,
    title: "Gắn kết yêu thương",
    text: "Mong muốn trở thành nơi gia đình sum họp, bạn bè gặp gỡ và những câu chuyện đẹp được bắt đầu bên mâm cơm ấm áp.",
    number: "03",
  },
];

const hanhTrinh = [
  {
    icon: FiSun,
    title: "Nguyên liệu được chọn lựa",
    text: "Ưu tiên nguyên liệu phù hợp cho từng món ăn, chú trọng sự tươi ngon và khâu bảo quản.",
  },
  {
    icon: FiCoffee,
    title: "Chế biến đầy tâm huyết",
    text: "Mỗi món ăn được chuẩn bị cẩn thận, cân bằng hương vị và gìn giữ tinh thần ẩm thực Việt.",
  },
  {
    icon: FiAward,
    title: "Phục vụ bằng sự chu đáo",
    text: "Lắng nghe nhu cầu của thực khách và cố gắng mang đến trải nghiệm dùng bữa thoải mái.",
  },
];

const khongGian = [
  {
    image:
      "https://topgo.vn/ho-chi-minh/wp-content/uploads/sites/2/2025/03/nha-hang-Com-Xua-Tran-Cao-Van-1.jpg",
    title: "Không gian ấm cúng",
    text: "Phù hợp cho những bữa cơm gia đình và buổi gặp gỡ thân tình.",
  },
  {
    image:
      "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSkh8mt463q6ZuXFteV9XLG4zgvxSXul8XVBCqPIOFFb3nWfiIJOCaAbUw&s=10",
    title: "Gặp gỡ và sẻ chia",
    text: "Một nơi để cùng nhau thưởng thức món ngon và lưu giữ kỷ niệm.",
  },
  {
    image:
      "https://images2.thanhnien.vn/zoom/1200_630/Uploaded/minhnguyet/2017_10_26/quancomxua_DWHC.jpg",
    title: "Tinh tế trong từng góc nhỏ",
    text: "Chú trọng cảm giác dễ chịu để mỗi bữa ăn thêm trọn vẹn.",
  },
];

export default function GioiThieu() {
  return (
    <main className="overflow-hidden bg-[#fffaf3] text-[#493426]">
      {/* HERO */}
      <section className="relative flex min-h-[430px] items-center justify-center overflow-hidden">
        <img
          src="https://congdongnhahang.vn/storage/blog_posts/February2025/kinh-doanh-nha-hang-com-viet.jpg"
          alt="Không gian nhà hàng Cơm Việt"
          className="absolute inset-0 h-full w-full object-cover"
        />

        <div className="absolute inset-0 bg-[#291c13]/65" />

        <div className="relative z-10 mx-auto max-w-4xl px-5 py-24 text-center text-white">
          <p className="text-xs font-semibold uppercase tracking-[5px] text-[#e5c18b] md:text-sm">
            Câu chuyện của chúng tôi
          </p>

          <h1 className="mt-6 font-serif text-5xl font-bold leading-tight md:text-7xl">
            Về Cơm Việt
          </h1>

          <div className="mx-auto mt-6 h-[2px] w-20 bg-[#c8a97e]" />

          <p className="mx-auto mt-6 max-w-2xl text-base leading-8 text-white/85 md:text-lg">
            Nơi hương vị quê nhà gặp gỡ sự tinh tế, nơi mỗi bữa cơm
            là một dịp để sẻ chia, kết nối và lưu giữ những khoảnh
            khắc thân thương.
          </p>

          <Link
            to="/thuc-don"
            className="mt-8 inline-flex items-center gap-3 rounded-full bg-[#c8a97e] px-7 py-4 font-semibold text-[#38271b] transition hover:bg-[#e1c79f]"
          >
            Khám phá thực đơn
            <FiArrowRight />
          </Link>
        </div>
      </section>

      {/* THÔNG ĐIỆP */}
      <section className="border-b border-[#eadfce] bg-[#f5ede1] px-5 py-8">
        <div className="mx-auto grid max-w-6xl gap-5 text-center md:grid-cols-3">
          <div className="flex items-center justify-center gap-3">
            <FiHeart className="shrink-0 text-xl text-[#a67c52]" />
            <span className="text-sm font-medium md:text-base">
              Nấu bằng sự tận tâm
            </span>
          </div>

          <div className="flex items-center justify-center gap-3">
            <FiCoffee className="shrink-0 text-xl text-[#a67c52]" />
            <span className="text-sm font-medium md:text-base">
              Trọn vị ẩm thực Việt
            </span>
          </div>

          <div className="flex items-center justify-center gap-3">
            <FiUsers className="shrink-0 text-xl text-[#a67c52]" />
            <span className="text-sm font-medium md:text-base">
              Gắn kết những yêu thương
            </span>
          </div>
        </div>
      </section>

      {/* CÂU CHUYỆN */}
      <section className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-16 md:grid-cols-2 md:gap-16 md:py-24">
        <div className="relative">
          <img
            src="https://topgo.vn/wp-content/uploads/2025/07/Com-Viet-Pham-Hong-Thai-6.jpg"
            alt="Không gian thưởng thức ẩm thực"
            className="h-[380px] w-full rounded-[28px] object-cover shadow-xl md:h-[540px]"
            loading="lazy"
          />

          <div className="absolute -bottom-5 right-4 max-w-[260px] rounded-2xl bg-white p-5 shadow-xl md:-right-6 md:p-6">
            <FiFeather className="text-2xl text-[#a67c52]" />
            <p className="mt-3 font-serif text-xl font-bold">
              Hương vị thân quen
            </p>
            <p className="mt-2 text-sm leading-6 text-[#806b59]">
              Một bữa cơm ngon bắt đầu từ những điều giản dị.
            </p>
          </div>
        </div>

        <div className="pt-5 md:pt-0">
          <p className="text-xs font-bold uppercase tracking-[4px] text-[#a67c52]">
            Hương vị từ trái tim
          </p>

          <h2 className="mt-5 font-serif text-3xl font-bold leading-tight md:text-5xl">
            Bữa cơm ngon bắt đầu từ sự chân thành
          </h2>

          <p className="mt-6 leading-8 text-[#806b59]">
            Cơm Việt được xây dựng từ tình yêu dành cho những bữa
            cơm mang đậm phong vị quê nhà. Chúng tôi tin rằng ẩm
            thực không chỉ đơn thuần là món ăn, mà còn là ký ức,
            là sự quan tâm và là sợi dây gắn kết giữa mọi người.
          </p>

          <p className="mt-4 leading-8 text-[#806b59]">
            Trong nhịp sống bận rộn, một bữa ăn ngon cùng những
            người thân yêu luôn là điều đáng trân trọng. Vì thế,
            Cơm Việt mong muốn tạo nên một không gian để thực khách
            có thể tạm gác những lo toan, ngồi lại bên nhau và tận
            hưởng những khoảnh khắc bình dị.
          </p>

          <p className="mt-4 leading-8 text-[#806b59]">
            Từ cách lựa chọn món ăn đến phong cách phục vụ, chúng
            tôi hướng đến sự gần gũi, chỉn chu và tinh tế. Mỗi lần
            ghé thăm là một cơ hội để chúng tôi mang đến trải nghiệm
            ẩm thực trọn vẹn hơn.
          </p>

          <div className="mt-8 space-y-4">
            {[
              "Trân trọng nét đẹp của bữa cơm Việt",
              "Chú trọng chất lượng và sự chỉn chu",
              "Đặt trải nghiệm thực khách làm trọng tâm",
            ].map((text) => (
              <div key={text} className="flex items-start gap-3">
                <FiCheckCircle className="mt-1 shrink-0 text-lg text-[#a67c52]" />
                <p className="leading-7 text-[#624c3a]">{text}</p>
              </div>
            ))}
          </div>

          <Link
            to="/thuc-don"
            className="mt-9 inline-flex items-center gap-3 rounded-full bg-[#5c4033] px-7 py-4 font-semibold text-white transition hover:bg-[#765440]"
          >
            Xem các món ăn
            <FiArrowRight />
          </Link>
        </div>
      </section>

      {/* SỨ MỆNH - TẦM NHÌN */}
      <section className="bg-[#493426] px-5 py-16 text-white md:py-20">
        <div className="mx-auto grid max-w-7xl gap-8 md:grid-cols-2">
          <article className="rounded-3xl border border-white/15 bg-white/[0.04] p-7 md:p-10">
            <span className="text-xs font-semibold uppercase tracking-[4px] text-[#d8b783]">
              Điều chúng tôi hướng đến
            </span>

            <h2 className="mt-5 font-serif text-3xl font-bold md:text-4xl">
              Sứ mệnh
            </h2>

            <p className="mt-5 leading-8 text-white/75">
              Mang đến những bữa ăn ngon trong không gian ấm cúng,
              góp phần gìn giữ nét đẹp của văn hóa ẩm thực Việt.
              Cơm Việt mong muốn mỗi thực khách đều cảm nhận được
              sự chu đáo, thân thiện và giá trị của những giây phút
              quây quần bên nhau.
            </p>
          </article>

          <article className="rounded-3xl border border-white/15 bg-white/[0.04] p-7 md:p-10">
            <span className="text-xs font-semibold uppercase tracking-[4px] text-[#d8b783]">
              Hành trình phía trước
            </span>

            <h2 className="mt-5 font-serif text-3xl font-bold md:text-4xl">
              Tầm nhìn
            </h2>

            <p className="mt-5 leading-8 text-white/75">
              Không ngừng hoàn thiện chất lượng món ăn và dịch vụ,
              xây dựng hình ảnh một nhà hàng Việt gần gũi, đáng tin
              cậy và luôn được nhớ đến bởi trải nghiệm dùng bữa
              chỉn chu, thân tình.
            </p>
          </article>
        </div>
      </section>

      {/* GIÁ TRỊ CỐT LÕI */}
      <section className="px-5 py-16 md:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto mb-12 max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-[4px] text-[#a67c52]">
              Điều chúng tôi trân trọng
            </p>

            <h2 className="mt-4 font-serif text-3xl font-bold md:text-5xl">
              Giá trị của Cơm Việt
            </h2>

            <p className="mt-5 leading-8 text-[#806b59]">
              Những giá trị giản dị tạo nên tinh thần phục vụ và
              định hướng cho từng trải nghiệm tại nhà hàng.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {giaTri.map((item) => {
              const Icon = item.icon;

              return (
                <article
                  key={item.title}
                  className="group rounded-3xl border border-[#eadfce] bg-white p-7 transition duration-300 hover:-translate-y-2 hover:shadow-xl md:p-9"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#f1e5d4] text-2xl text-[#a67c52] transition group-hover:bg-[#5c4033] group-hover:text-white">
                      <Icon />
                    </div>

                    <span className="font-serif text-3xl text-[#dfcfb8]">
                      {item.number}
                    </span>
                  </div>

                  <h3 className="mt-7 font-serif text-2xl font-bold">
                    {item.title}
                  </h3>

                  <p className="mt-4 leading-8 text-[#806b59]">
                    {item.text}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* TRIẾT LÝ ẨM THỰC */}
      <section className="bg-[#f5ede1] px-5 py-16 md:py-24">
        <div className="mx-auto grid max-w-7xl items-center gap-12 md:grid-cols-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-[4px] text-[#a67c52]">
              Triết lý ẩm thực
            </p>

            <h2 className="mt-4 font-serif text-3xl font-bold leading-tight md:text-5xl">
              Món ăn ngon đến từ sự chỉn chu
            </h2>

            <p className="mt-6 leading-8 text-[#806b59]">
              Chúng tôi tin rằng một món ăn đáng nhớ không nhất
              thiết phải cầu kỳ. Điều quan trọng nằm ở sự hài hòa
              của hương vị, sự cẩn thận trong quá trình chuẩn bị
              và tình cảm được gửi gắm trong từng phần ăn.
            </p>

            <p className="mt-4 leading-8 text-[#806b59]">
              Tinh thần ẩm thực Việt là nguồn cảm hứng để Cơm Việt
              hướng đến những món ăn thân thuộc, dễ thưởng thức
              và phù hợp cho nhiều dịp gặp gỡ khác nhau.
            </p>

            <div className="mt-8 grid gap-5 sm:grid-cols-2">
              <div className="rounded-2xl bg-white p-5">
                <FiStar className="text-2xl text-[#a67c52]" />
                <h3 className="mt-3 font-semibold">Chú trọng chất lượng</h3>
                <p className="mt-2 text-sm leading-7 text-[#806b59]">
                  Quan tâm đến nguyên liệu, cách chế biến và cách
                  trình bày món ăn.
                </p>
              </div>

              <div className="rounded-2xl bg-white p-5">
                <FiHeart className="text-2xl text-[#a67c52]" />
                <h3 className="mt-3 font-semibold">Giữ trọn sự chân thành</h3>
                <p className="mt-2 text-sm leading-7 text-[#806b59]">
                  Coi sự hài lòng của thực khách là động lực để
                  không ngừng hoàn thiện.
                </p>
              </div>
            </div>
          </div>

          <div className="relative">
            <img
              src="https://danangfantasticity.com/wp-content/uploads/2026/07/com-gia-dinh-tai-da-nang-2.jpg"
              alt="Món ăn được chuẩn bị chỉn chu"
              className="h-[380px] w-full rounded-3xl object-cover shadow-xl md:h-[540px]"
              loading="lazy"
            />

            <div className="absolute inset-x-4 bottom-4 rounded-2xl bg-white/95 p-5 backdrop-blur-sm md:inset-x-6 md:bottom-6 md:p-7">
              <p className="font-serif text-2xl font-bold">
                Giản dị trong hương vị
              </p>
              <p className="mt-2 text-sm leading-7 text-[#806b59]">
                Chỉn chu trong từng trải nghiệm.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* HÀNH TRÌNH MỘT MÓN ĂN */}
      <section className="mx-auto max-w-7xl px-5 py-16 md:py-24">
        <div className="mx-auto mb-12 max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-[4px] text-[#a67c52]">
            Từ căn bếp đến bàn ăn
          </p>

          <h2 className="mt-4 font-serif text-3xl font-bold md:text-5xl">
            Sự chu đáo trong từng bước
          </h2>

          <p className="mt-5 leading-8 text-[#806b59]">
            Một trải nghiệm tốt được tạo nên từ nhiều chi tiết nhỏ,
            từ khâu chuẩn bị đến khi món ăn được phục vụ.
          </p>
        </div>

        <div className="grid gap-8 md:grid-cols-3">
          {hanhTrinh.map((item, index) => {
            const Icon = item.icon;

            return (
              <article key={item.title} className="relative text-center">
                <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border border-[#ddc8a9] bg-[#f5ede1] text-3xl text-[#a67c52]">
                  <Icon />
                </div>

                <p className="mt-5 text-xs font-bold uppercase tracking-[3px] text-[#a67c52]">
                  Bước 0{index + 1}
                </p>

                <h3 className="mt-3 font-serif text-xl font-bold md:text-2xl">
                  {item.title}
                </h3>

                <p className="mx-auto mt-3 max-w-sm leading-7 text-[#806b59]">
                  {item.text}
                </p>
              </article>
            );
          })}
        </div>
      </section>

      {/* KHÔNG GIAN NHÀ HÀNG */}
      <section className="bg-white px-5 py-16 md:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="mb-12 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[4px] text-[#a67c52]">
                Không gian trải nghiệm
              </p>

              <h2 className="mt-4 font-serif text-3xl font-bold md:text-5xl">
                Nơi những cuộc gặp gỡ bắt đầu
              </h2>
            </div>

            <p className="max-w-xl leading-8 text-[#806b59]">
              Dù là bữa cơm gia đình, buổi gặp gỡ bạn bè hay dịp
              đặc biệt, chúng tôi mong mỗi lần ghé thăm đều mang
              lại cảm giác gần gũi và thoải mái.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {khongGian.map((item) => (
              <article
                key={item.title}
                className="group overflow-hidden rounded-3xl bg-[#fffaf3]"
              >
                <div className="overflow-hidden">
                  <img
                    src={item.image}
                    alt={item.title}
                    className="h-[260px] w-full object-cover transition duration-700 group-hover:scale-105"
                    loading="lazy"
                  />
                </div>

                <div className="p-6 md:p-7">
                  <h3 className="font-serif text-2xl font-bold">
                    {item.title}
                  </h3>

                  <p className="mt-3 leading-7 text-[#806b59]">
                    {item.text}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* LỜI NHẮN */}
      <section className="px-5 py-16 md:py-24">
        <div className="mx-auto max-w-4xl text-center">
          <FiHeart className="mx-auto text-4xl text-[#a67c52]" />

          <p className="mt-6 text-xs font-bold uppercase tracking-[4px] text-[#a67c52]">
            Lời nhắn từ Cơm Việt
          </p>

          <h2 className="mt-5 font-serif text-3xl font-bold leading-snug md:text-5xl">
            “Một bữa cơm ngon, một cuộc trò chuyện vui và những
            người thân yêu bên cạnh — đôi khi hạnh phúc bắt đầu
            từ những điều giản dị nhất.”
          </h2>

          <p className="mt-6 text-sm font-semibold uppercase tracking-[3px] text-[#806b59]">
            Cơm Việt — Hương vị của sự sum vầy
          </p>
        </div>
      </section>

      {/* ĐẶT BÀN */}
      <section className="relative overflow-hidden bg-[#493426] px-5 py-16 text-white md:py-24">
        <div className="absolute -right-20 -top-24 h-72 w-72 rounded-full border border-white/10" />
        <div className="absolute -bottom-32 -left-16 h-80 w-80 rounded-full border border-white/10" />

        <div className="relative z-10 mx-auto max-w-4xl text-center">
          <p className="text-xs font-bold uppercase tracking-[4px] text-[#d8b783]">
            Chúng tôi mong được đón tiếp bạn
          </p>

          <h2 className="mt-5 font-serif text-3xl font-bold leading-tight md:text-5xl">
            Hãy để Cơm Việt đồng hành cùng những khoảnh khắc đáng nhớ
          </h2>

          <p className="mx-auto mt-6 max-w-2xl leading-8 text-white/75">
            Mời bạn khám phá thực đơn, lựa chọn món ăn yêu thích
            và lên kế hoạch cho bữa ăn tiếp theo cùng gia đình,
            bạn bè tại Cơm Việt.
          </p>

          <div className="mt-9 flex flex-col justify-center gap-4 sm:flex-row">
            <Link
              to="/dat-ban"
              className="inline-flex items-center justify-center gap-3 rounded-full bg-[#c8a97e] px-7 py-4 font-semibold text-[#38271b] transition hover:bg-[#e1c79f]"
            >
              <FiCalendar />
              Đặt bàn ngay
              <FiArrowRight />
            </Link>

            <Link
              to="/lien-he"
              className="inline-flex items-center justify-center gap-3 rounded-full border border-white/30 px-7 py-4 font-semibold text-white transition hover:bg-white/10"
            >
              <FiMapPin />
              Liên hệ với chúng tôi
            </Link>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-x-7 gap-y-3 text-sm text-white/65">
            <span className="flex items-center gap-2">
              <FiClock />
              Trải nghiệm dùng bữa thoải mái
            </span>

            <span className="flex items-center gap-2">
              <FiHeart />
              Phục vụ bằng sự tận tâm
            </span>
          </div>
        </div>
      </section>
    </main>
  );
}
