
const troLyAIService = require("../services/troLyAIService");

exports.chat = async (req, res) => {
  try {
    const message = String(req.body?.message || "").trim();

    if (!message) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng nhập câu hỏi.",
      });
    }

    if (message.length > 2000) {
      return res.status(400).json({
        success: false,
        message: "Câu hỏi không được vượt quá 2000 ký tự.",
      });
    }

    // Chỉ nhận tối đa 6 lượt tin nhắn gần nhất
    const historyInput = Array.isArray(req.body?.history)
      ? req.body.history
      : [];

    const history = historyInput
      .slice(-6)
      .filter(
        (item) =>
          ["user", "assistant"].includes(item?.role) &&
          typeof item?.content === "string"
      )
      .map((item) => ({
        role: item.role,
        content: item.content.trim().slice(0, 1500),
      }))
      .filter((item) => item.content.length > 0);

    const result = await troLyAIService.chat({
      message,
      history,
    });

    if (!result || typeof result.reply !== "string") {
      throw new Error("AI không trả về nội dung hợp lệ.");
    }

    return res.status(200).json({
      success: true,
      data: {
        reply: result.reply,
        ngay_cap_nhat: result.data?.thoi_gian_cap_nhat || null,
      },
    });
  } catch (error) {
    console.error("========== LỖI TRỢ LÝ AI ==========");
    console.error("Message:", error.message);
    console.error("Status:", error.status);
    console.error("Code:", error.code);
    console.error("Type:", error.type);
    console.error("===================================");

    // Lỗi cấu hình API Key
    if (
      error.message?.includes("GROQ_API_KEY") ||
      error.message?.includes("OPENAI_API_KEY") ||
      error.status === 401 ||
      error.status === 403
    ) {
      return res.status(503).json({
        success: false,
        message: "Dịch vụ AI chưa được cấu hình hoặc xác thực hợp lệ.",
      });
    }

    // Groq từ chối vì nội dung đầu vào quá lớn
    if (error.status === 413) {
      return res.status(413).json({
        success: false,
        message:
          "Dữ liệu gửi đến AI quá lớn. Vui lòng rút gọn câu hỏi hoặc thử lại.",
      });
    }

    // Giới hạn tốc độ API
    if (error.status === 429) {
      return res.status(429).json({
        success: false,
        message:
          "AI đang nhận quá nhiều yêu cầu. Vui lòng chờ một chút rồi thử lại.",
      });
    }

    // Hết thời gian chờ
    if (
      error.code === "ETIMEDOUT" ||
      error.code === "ECONNABORTED" ||
      error.name === "APIConnectionTimeoutError"
    ) {
      return res.status(504).json({
        success: false,
        message: "AI phản hồi quá lâu. Vui lòng thử lại sau.",
      });
    }

    return res.status(502).json({
      success: false,
      message: "Trợ lý AI tạm thời không hoạt động. Vui lòng thử lại sau.",
    });
  }
};
