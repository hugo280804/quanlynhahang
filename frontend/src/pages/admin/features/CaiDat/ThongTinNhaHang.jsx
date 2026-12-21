
import { useEffect, useState } from "react";
import {
  FiHome,
  FiMapPin,
  FiPhone,
  FiMail,
  FiClock,
  FiImage,
  FiUpload,
  FiSave,
} from "react-icons/fi";

import { apiRequest } from "./DungChung/caiDatApi";
import { layLogoUrl, layLoi } from "./DungChung/caiDatHelpers";
import {
  inputClass,
  labelClass,
  buttonClass,
  cardClass,
} from "./DungChung/caiDatStyles";

export default function ThongTinNhaHang({
  restaurant,
  updateRestaurant,
  handleSaveRestaurant,
  saving,
  showMessage,
  loadSettings,
}) {
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState("");

  useEffect(() => {
    setLogoPreview(restaurant.logo || "");
  }, [restaurant.logo]);

  const handleLogoChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      showMessage("Vui lòng chọn tệp hình ảnh.", "error");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      showMessage("Dung lượng logo không được vượt quá 5MB.", "error");
      return;
    }

    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
  };

  const handleUploadLogo = async () => {
    if (!logoFile) {
      showMessage("Vui lòng chọn logo trước khi tải lên.", "error");
      return;
    }

    const formData = new FormData();
    formData.append("logo", logoFile);

    try {
      const result = await apiRequest("/logo", {
        method: "POST",
        body: formData,
      });

      setLogoFile(null);
      showMessage(result?.message || "Tải logo thành công.", "success");
      await loadSettings();
    } catch (error) {
      showMessage(layLoi(error), "error");
    }
  };

  return (
    <>
      <div className={cardClass}>
        <h2 className="mb-1 text-lg font-bold text-[#5c4033]">
          <FiHome className="mr-2 inline" />
          Thông tin nhà hàng
        </h2>

        <p className="mb-6 text-sm text-[#927d6b]">
          Cập nhật thông tin hiển thị của nhà hàng Cơm Việt.
        </p>

        <form onSubmit={handleSaveRestaurant}>
          <div className="grid gap-5 md:grid-cols-2">
            <div className="md:col-span-2">
              <label className={labelClass}>Tên nhà hàng *</label>
              <input
                required
                className={inputClass}
                value={restaurant.ten_nha_hang || ""}
                onChange={(e) =>
                  updateRestaurant("ten_nha_hang", e.target.value)
                }
              />
            </div>

            <div className="md:col-span-2">
              <label className={labelClass}>
                <FiMapPin className="mr-1 inline" /> Địa chỉ
              </label>
              <input
                className={inputClass}
                value={restaurant.dia_chi || ""}
                onChange={(e) =>
                  updateRestaurant("dia_chi", e.target.value)
                }
                placeholder="Nhập địa chỉ nhà hàng"
              />
            </div>

            <div>
              <label className={labelClass}>
                <FiPhone className="mr-1 inline" /> Số điện thoại
              </label>
              <input
                className={inputClass}
                value={restaurant.so_dien_thoai || ""}
                onChange={(e) =>
                  updateRestaurant("so_dien_thoai", e.target.value)
                }
              />
            </div>

            <div>
              <label className={labelClass}>
                <FiMail className="mr-1 inline" /> Email
              </label>
              <input
                type="email"
                className={inputClass}
                value={restaurant.email || ""}
                onChange={(e) =>
                  updateRestaurant("email", e.target.value)
                }
              />
            </div>

            <div>
              <label className={labelClass}>Giờ mở cửa</label>
              <input
                type="time"
                className={inputClass}
                value={restaurant.gio_mo_cua || "09:00"}
                onChange={(e) =>
                  updateRestaurant("gio_mo_cua", e.target.value)
                }
              />
            </div>

            <div>
              <label className={labelClass}>Giờ đóng cửa</label>
              <input
                type="time"
                className={inputClass}
                value={restaurant.gio_dong_cua || "22:00"}
                onChange={(e) =>
                  updateRestaurant("gio_dong_cua", e.target.value)
                }
              />
            </div>
          </div>

          <div className="mt-6 flex justify-end border-t border-[#f0e9df] pt-5">
            <button disabled={saving} className={buttonClass}>
              <FiSave />
              {saving ? "Đang lưu..." : "Lưu thông tin"}
            </button>
          </div>
        </form>
      </div>

      <div className={cardClass}>
        <h2 className="mb-2 text-lg font-bold text-[#5c4033]">
          <FiImage className="mr-2 inline" /> Logo nhà hàng
        </h2>

        <p className="mb-5 text-sm text-[#927d6b]">
          Chọn hình ảnh logo, dung lượng tối đa 5MB.
        </p>

        <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
          <div className="flex h-32 w-32 items-center justify-center overflow-hidden rounded-2xl border border-dashed border-[#cdbba6] bg-[#faf7f2]">
            {logoPreview ? (
              <img
                src={layLogoUrl(logoPreview)}
                alt="Logo nhà hàng"
                className="h-full w-full object-contain p-2"
              />
            ) : (
              <FiImage className="text-4xl text-[#b19a82]" />
            )}
          </div>

          <div className="space-y-3">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#dfd2c2] bg-white px-4 py-3 text-sm font-semibold text-[#76533f] hover:bg-[#f7f1e9]">
              <FiUpload /> Chọn hình ảnh
              <input
                type="file"
                accept="image/*"
                hidden
                onChange={handleLogoChange}
              />
            </label>

            {logoFile && (
              <p className="text-sm text-[#927d6b]">
                {logoFile.name}
              </p>
            )}

            <div>
              <button
                type="button"
                onClick={handleUploadLogo}
                disabled={!logoFile || saving}
                className={buttonClass}
              >
                <FiUpload />
                Tải logo lên
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
