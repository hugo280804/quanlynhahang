
import { FiBell } from "react-icons/fi";
import { apiRequest } from "./DungChung/caiDatApi";
import { layLoi, tenThongBao, moTaThongBao } from "./DungChung/caiDatHelpers";
import { cardClass } from "./DungChung/caiDatStyles";

export default function CaiDatThongBao({
  notifications,
  setNotifications,
  showMessage,
}) {
  const handleChange = async (item, checked) => {
    const previous = notifications;

    setNotifications((current) =>
      current.map((notification) =>
        notification.id === item.id
          ? { ...notification, kich_hoat: checked ? 1 : 0 }
          : notification
      )
    );

    try {
      await apiRequest("/thong-bao", {
        method: "PUT",
        body: JSON.stringify({
          id: item.id,
          ma_thong_bao: item.ma_thong_bao,
          kich_hoat: checked ? 1 : 0,
        }),
      });

      showMessage("Cập nhật thông báo thành công.", "success");
    } catch (error) {
      setNotifications(previous);
      showMessage(layLoi(error), "error");
    }
  };

  return (
    <div className={cardClass}>
      <h2 className="text-lg font-bold text-[#5c4033]">
        <FiBell className="mr-2 inline" />
        Cài đặt thông báo
      </h2>

      <p className="mt-1 text-sm text-[#927d6b]">
        Bật hoặc tắt các loại thông báo trong hệ thống.
      </p>

      <div className="mt-6 space-y-3">
        {notifications.length === 0 ? (
          <p className="rounded-xl bg-[#faf6ef] p-6 text-center text-sm text-[#927d6b]">
            Chưa có cấu hình thông báo.
          </p>
        ) : (
          notifications.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-4 rounded-xl border border-[#eee5da] p-4"
            >
              <div>
                <p className="font-semibold text-[#5c4033]">
                  {tenThongBao(item)}
                </p>
                <p className="mt-1 text-sm text-[#927d6b]">
                  {moTaThongBao(item)}
                </p>
              </div>

              <label className="relative inline-flex shrink-0 cursor-pointer items-center">
                <input
                  type="checkbox"
                  className="peer sr-only"
                  checked={Number(item.kich_hoat) === 1}
                  onChange={(e) => handleChange(item, e.target.checked)}
                />
                <span className="h-6 w-11 rounded-full bg-gray-200 transition peer-checked:bg-[#8c6344] after:absolute after:left-[3px] after:top-[3px] after:h-[18px] after:w-[18px] after:rounded-full after:bg-white after:transition peer-checked:after:translate-x-5" />
              </label>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
