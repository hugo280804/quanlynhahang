
import { useState } from "react";
import { FiLock, FiEye, FiEyeOff, FiSave } from "react-icons/fi";

import { apiRequest } from "./DungChung/caiDatApi";
import { layLoi } from "./DungChung/caiDatHelpers";
import {
  inputClass,
  labelClass,
  buttonClass,
  cardClass,
} from "./DungChung/caiDatStyles";

export default function DoiMatKhau({ showMessage }) {
  const [form, setForm] = useState({
    mat_khau_hien_tai: "",
    mat_khau_moi: "",
    xac_nhan_mat_khau: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);

  const update = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (form.mat_khau_moi.length < 8) {
      showMessage("Mật khẩu mới phải có ít nhất 8 ký tự.", "error");
      return;
    }

    if (form.mat_khau_moi !== form.xac_nhan_mat_khau) {
      showMessage("Mật khẩu xác nhận không khớp.", "error");
      return;
    }

    try {
      setSaving(true);

      const result = await apiRequest("/doi-mat-khau", {
        method: "PUT",
        body: JSON.stringify(form),
      });

      showMessage(
        result?.message || "Đổi mật khẩu thành công.",
        "success"
      );

      setForm({
        mat_khau_hien_tai: "",
        mat_khau_moi: "",
        xac_nhan_mat_khau: "",
      });
    } catch (error) {
      showMessage(layLoi(error), "error");
    } finally {
      setSaving(false);
    }
  };

  const passwordType = showPassword ? "text" : "password";

  return (
    <div className={cardClass}>
      <h2 className="text-lg font-bold text-[#5c4033]">
        <FiLock className="mr-2 inline" />
        Đổi mật khẩu
      </h2>

      <p className="mt-1 text-sm text-[#927d6b]">
        Thay đổi mật khẩu tài khoản quản trị viên.
      </p>

      <form onSubmit={handleSubmit} className="mt-6 max-w-xl space-y-5">
        {[
          ["mat_khau_hien_tai", "Mật khẩu hiện tại"],
          ["mat_khau_moi", "Mật khẩu mới"],
          ["xac_nhan_mat_khau", "Xác nhận mật khẩu mới"],
        ].map(([key, label]) => (
          <div key={key}>
            <label className={labelClass}>{label}</label>

            <div className="relative">
              <input
                required
                type={passwordType}
                className={`${inputClass} pr-12`}
                value={form[key]}
                onChange={(e) => update(key, e.target.value)}
                autoComplete="new-password"
              />

              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-[#927d6b]"
                aria-label="Hiện hoặc ẩn mật khẩu"
              >
                {showPassword ? <FiEyeOff /> : <FiEye />}
              </button>
            </div>
          </div>
        ))}

        <p className="text-xs text-[#927d6b]">
          Mật khẩu mới nên có ít nhất 8 ký tự, gồm chữ hoa, chữ thường,
          chữ số và ký tự đặc biệt.
        </p>

        <div className="flex justify-end border-t border-[#f0e9df] pt-5">
          <button disabled={saving} className={buttonClass}>
            <FiSave />
            {saving ? "Đang cập nhật..." : "Đổi mật khẩu"}
          </button>
        </div>
      </form>
    </div>
  );
}
