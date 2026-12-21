
import { useState } from "react";
import { FiDatabase, FiDownload, FiAlertCircle } from "react-icons/fi";

import { apiRequest } from "./DungChung/caiDatApi";
import { layLoi } from "./DungChung/caiDatHelpers";
import {
  buttonClass,
  cardClass,
} from "./DungChung/caiDatStyles";

export default function SaoLuuDuLieu({ showMessage }) {
  const [loading, setLoading] = useState(false);

  const handleBackup = async () => {
    try {
      setLoading(true);

      const token = sessionStorage.getItem("token");
      const response = await fetch(
        `${(
          import.meta.env.VITE_API_URL || "http://localhost:5000/api"
        ).replace(/\/+$/, "")}/cai-dat/sao-luu`,
        {
          method: "GET",
          headers: token
            ? { Authorization: `Bearer ${token}` }
            : {},
        }
      );

      if (!response.ok) {
        let message = "Không thể sao lưu dữ liệu.";

        try {
          const result = await response.json();
          message = result.message || message;
        } catch {
          // Phản hồi không phải JSON.
        }

        throw new Error(message);
      }

      const blob = await response.blob();
      const disposition = response.headers.get("content-disposition") || "";
      const match = disposition.match(/filename="?([^"]+)"?/i);

      const fileName =
        match?.[1] || `sao-luu-com-viet-${Date.now()}.sql`;

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = fileName;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);

      showMessage("Tải bản sao lưu thành công.", "success");
    } catch (error) {
      showMessage(layLoi(error), "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={cardClass}>
      <h2 className="text-lg font-bold text-[#5c4033]">
        <FiDatabase className="mr-2 inline" />
        Sao lưu dữ liệu
      </h2>

      <p className="mt-1 text-sm text-[#927d6b]">
        Tạo và tải bản sao lưu cơ sở dữ liệu nhà hàng.
      </p>

      <div className="mt-6 rounded-2xl border border-[#eee5da] bg-[#faf7f2] p-5 sm:p-6">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#eadfce] text-2xl text-[#76533f]">
          <FiDatabase />
        </div>

        <h3 className="mt-4 text-base font-bold text-[#5c4033]">
          Sao lưu cơ sở dữ liệu
        </h3>

        <p className="mt-2 max-w-xl text-sm leading-6 text-[#927d6b]">
          Hệ thống sẽ yêu cầu máy chủ tạo bản sao lưu cơ sở dữ liệu và
          tải tệp sao lưu về máy tính của bạn.
        </p>

        <div className="mt-5 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          <FiAlertCircle className="mt-0.5 shrink-0" />
          <p>
            Nên lưu bản sao lưu ở nơi an toàn. Không chia sẻ tệp sao lưu
            vì tệp có thể chứa dữ liệu hoạt động của nhà hàng.
          </p>
        </div>

        <div className="mt-6">
          <button
            type="button"
            onClick={handleBackup}
            disabled={loading}
            className={buttonClass}
          >
            <FiDownload />
            {loading ? "Đang tạo bản sao lưu..." : "Sao lưu và tải xuống"}
          </button>
        </div>
      </div>
    </div>
  );
}
