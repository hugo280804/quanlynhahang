
import { useEffect, useState } from "react";
import { FiDollarSign, FiCreditCard, FiSave } from "react-icons/fi";

import {
  inputClass,
  labelClass,
  buttonClass,
  cardClass,
} from "./DungChung/caiDatStyles";

import { dinhDangNgay } from "./DungChung/caiDatHelpers";

export default function ThueThanhToan({
  taxes,
  activeTax,
  payment,
  updatePayment,
  handleSavePayment,
  handleSaveTax,
  saving,
}) {
  const [taxForm, setTaxForm] = useState({
    id: "",
    ten: "VAT",
    ty_le: 8,
    dang_ap_dung: 1,
  });

  useEffect(() => {
    if (activeTax) {
      setTaxForm({
        id: activeTax.id || "",
        ten: activeTax.ten || "VAT",
        ty_le: activeTax.ty_le ?? 8,
        dang_ap_dung: Number(activeTax.dang_ap_dung) === 1 ? 1 : 0,
      });
    }
  }, [activeTax]);

  const submitTax = (event) => {
    handleSaveTax(event, taxForm);
  };

  return (
    <>
      <div className={cardClass}>
        <h2 className="text-lg font-bold text-[#5c4033]">
          <FiDollarSign className="mr-2 inline" />
          Cấu hình thuế
        </h2>

        <p className="mt-1 text-sm text-[#927d6b]">
          Quản lý mức thuế áp dụng cho hóa đơn.
        </p>

        <div className="mt-5 rounded-xl bg-[#faf6ef] p-4">
          <p className="text-sm text-[#927d6b]">
            Mức thuế hiện đang áp dụng
          </p>
          <p className="mt-1 text-3xl font-bold text-[#8c6344]">
            {activeTax ? `${activeTax.ty_le}%` : "Chưa thiết lập"}
          </p>
        </div>

        <form onSubmit={submitTax} className="mt-6 space-y-5">
          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label className={labelClass}>Tên loại thuế</label>
              <input
                required
                className={inputClass}
                value={taxForm.ten}
                onChange={(e) =>
                  setTaxForm((prev) => ({
                    ...prev,
                    ten: e.target.value,
                  }))
                }
              />
            </div>

            <div>
              <label className={labelClass}>Tỷ lệ thuế (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.01"
                required
                className={inputClass}
                value={taxForm.ty_le}
                onChange={(e) =>
                  setTaxForm((prev) => ({
                    ...prev,
                    ty_le: e.target.value,
                  }))
                }
              />
            </div>
          </div>

          <label className="flex items-center gap-3 rounded-xl border border-[#eee5da] p-4">
            <input
              type="checkbox"
              checked={Number(taxForm.dang_ap_dung) === 1}
              onChange={(e) =>
                setTaxForm((prev) => ({
                  ...prev,
                  dang_ap_dung: e.target.checked ? 1 : 0,
                }))
              }
              className="h-4 w-4 accent-[#8c6344]"
            />
            <span className="text-sm font-medium text-[#5c4033]">
              Áp dụng mức thuế này
            </span>
          </label>

          <div className="flex justify-end border-t border-[#f0e9df] pt-5">
            <button disabled={saving} className={buttonClass}>
              <FiSave />
              Lưu cấu hình thuế
            </button>
          </div>
        </form>

        <div className="mt-7 overflow-x-auto">
          <h3 className="mb-3 font-bold text-[#5c4033]">
            Danh sách thuế
          </h3>

          <table className="w-full min-w-[480px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#eee5da] text-[#927d6b]">
                <th className="px-3 py-3">Tên thuế</th>
                <th className="px-3 py-3">Tỷ lệ</th>
                <th className="px-3 py-3">Trạng thái</th>
                <th className="px-3 py-3">Cập nhật</th>
              </tr>
            </thead>
            <tbody>
              {taxes.map((tax) => (
                <tr key={tax.id} className="border-b border-[#f3eee7]">
                  <td className="px-3 py-4 font-semibold text-[#5c4033]">
                    {tax.ten}
                  </td>
                  <td className="px-3 py-4">{tax.ty_le}%</td>
                  <td className="px-3 py-4">
                    {Number(tax.dang_ap_dung) === 1
                      ? "Đang áp dụng"
                      : "Không áp dụng"}
                  </td>
                  <td className="px-3 py-4 text-[#927d6b]">
                    {dinhDangNgay(tax.ngay_cap_nhat)}
                  </td>
                </tr>
              ))}

              {taxes.length === 0 && (
                <tr>
                  <td colSpan="4" className="py-5 text-center text-[#927d6b]">
                    Chưa có dữ liệu thuế.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className={cardClass}>
        <h2 className="text-lg font-bold text-[#5c4033]">
          <FiCreditCard className="mr-2 inline" />
          Cấu hình thanh toán
        </h2>

        <form onSubmit={handleSavePayment} className="mt-5 space-y-5">
          <div>
            <label className={labelClass}>Đơn vị tiền tệ</label>
            <input
              disabled
              value="VND - Việt Nam đồng"
              className={`${inputClass} bg-gray-100`}
            />
          </div>

          <div>
            <label className={labelClass}>Phụ thu (%)</label>
            <input
              type="number"
              min="0"
              max="100"
              step="0.01"
              className={inputClass}
              value={payment.phu_thu ?? 0}
              onChange={(e) => updatePayment("phu_thu", e.target.value)}
            />
          </div>

          <div className="rounded-xl border border-[#eee5da] bg-[#fdfbf8] p-4">
            <h3 className="font-bold text-[#5c4033]">
              Tài khoản ngân hàng nhận tiền
            </h3>

            <div className="mt-4 grid gap-5 md:grid-cols-2">
              <div>
                <label className={labelClass}>Mã ngân hàng</label>
                <input
                  className={inputClass}
                  value={payment.ma_ngan_hang || ""}
                  onChange={(e) =>
                    updatePayment("ma_ngan_hang", e.target.value.toUpperCase())
                  }
                  placeholder="Ví dụ: VCB"
                />
              </div>

              <div>
                <label className={labelClass}>Số tài khoản</label>
                <input
                  className={inputClass}
                  value={payment.so_tai_khoan || ""}
                  onChange={(e) =>
                    updatePayment("so_tai_khoan", e.target.value)
                  }
                  placeholder="Nhập số tài khoản"
                />
              </div>

              <div className="md:col-span-2">
                <label className={labelClass}>Tên chủ tài khoản</label>
                <input
                  className={inputClass}
                  value={payment.ten_tai_khoan || ""}
                  onChange={(e) =>
                    updatePayment("ten_tai_khoan", e.target.value.toUpperCase())
                  }
                  placeholder="Tên chủ tài khoản không dấu"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end border-t border-[#f0e9df] pt-5">
            <button disabled={saving} className={buttonClass}>
              <FiSave /> Lưu thanh toán
            </button>
          </div>
        </form>
      </div>
    </>
  );
}
