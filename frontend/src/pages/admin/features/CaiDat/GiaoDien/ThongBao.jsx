
import { FiCheckCircle, FiAlertCircle } from "react-icons/fi";

export default function ThongBao({ message, onClose }) {
  if (!message?.text) return null;

  const success = message.type === "success";

  return (
    <div
      className={`flex items-center justify-between gap-3 rounded-xl border p-4 ${
        success
          ? "border-green-200 bg-green-50 text-green-700"
          : "border-red-200 bg-red-50 text-red-700"
      }`}
    >
      <div className="flex items-center gap-2 text-sm font-medium">
        {success ? <FiCheckCircle /> : <FiAlertCircle />}
        {message.text}
      </div>

      <button
        type="button"
        onClick={onClose}
        aria-label="Đóng thông báo"
      >
        ×
      </button>
    </div>
  );
}
