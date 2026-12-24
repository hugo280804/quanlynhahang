// ======================================================
// 1. IMPORT SERVICE
// ======================================================

const troLyAIService = require("../services/troLyAIService");

// ======================================================
// 2. XỬ LÝ CHAT VỚI TRỢ LÝ AI
// ======================================================

exports.chat = async (req, res) => {
  try {
    // ==================================================
    // 2.1. KIỂM TRA NỘI DUNG CÂU HỎI
    // ==================================================

    const message = String(req.body?.message || "").trim();

    // Không cho phép gửi câu hỏi rỗng.
    if (!message) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng nhập câu hỏi.",
      });
    }

    // Giới hạn độ dài câu hỏi tối đa 2000 ký tự.
    if (message.length > 2000) {
      return res.status(400).json({
        success: false,
        message: "Câu hỏi không được vượt quá 2000 ký tự.",
      });
    }

    // ==================================================
    // 2.2. LỌC VÀ CHUẨN HÓA LỊCH SỬ HỘI THOẠI
    // ==================================================

    // Chỉ nhận tối đa 6 lượt tin nhắn gần nhất.
    const historyInput = Array.isArray(req.body?.history)
      ? req.body.history
      : [];

    const history = historyInput
      .slice(-6)
      // Chỉ chấp nhận tin nhắn từ user và assistant.
      .filter(
        (item) =>
          ["user", "assistant"].includes(item?.role) &&
          typeof item?.content === "string"
      )
      // Chuẩn hóa nội dung và giới hạn 1500 ký tự mỗi tin.
      .map((item) => ({
        role: item.role,
        content: item.content.trim().slice(0, 1500),
      }))
      // Loại bỏ tin nhắn không có nội dung.
      .filter((item) => item.content.length > 0);

    // ==================================================
    // 2.3. GỬI YÊU CẦU ĐẾN AI SERVICE
    // ==================================================

    const result = await troLyAIService.chat({
      message,
      history,
    });

    // Kiểm tra nội dung phản hồi từ AI.
    if (!result || typeof result.reply !== "string") {
      throw new Error("AI không trả về nội dung hợp lệ.");
    }

    // ==================================================
    // 2.4. TRẢ KẾT QUẢ CHO CLIENT
    // ==================================================

    return res.status(200).json({
      success: true,
      data: {
        reply: result.reply,
        ngay_cap_nhat: result.data?.thoi_gian_cap_nhat || null,
      },
    });
  } catch (error) {
    // ==================================================
    // 3. GHI NHẬN THÔNG TIN LỖI AI
    // ==================================================

    console.error("========== LỖI TRỢ LÝ AI ==========");
    console.error("Message:", error.message);
    console.error("Status:", error.status);
    console.error("Code:", error.code);
    console.error("Type:", error.type);
    console.error("===================================");

    // ==================================================
    // 4. XỬ LÝ LỖI CẤU HÌNH VÀ XÁC THỰC API
    // ==================================================

    // API Key chưa được cấu hình hoặc xác thực không hợp lệ.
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

    // ==================================================
    // 5. XỬ LÝ LỖI DUNG LƯỢNG VÀ GIỚI HẠN API
    // ==================================================

    // 5.1. Nội dung gửi đến AI vượt quá giới hạn.
    if (error.status === 413) {
      return res.status(413).json({
        success: false,
        message:
          "Dữ liệu gửi đến AI quá lớn. Vui lòng rút gọn câu hỏi hoặc thử lại.",
      });
    }

    // 5.2. API vượt quá giới hạn số lượng yêu cầu.
    if (error.status === 429) {
      return res.status(429).json({
        success: false,
        message:
          "AI đang nhận quá nhiều yêu cầu. Vui lòng chờ một chút rồi thử lại.",
      });
    }

    // ==================================================
    // 6. XỬ LÝ LỖI KẾT NỐI VÀ THỜI GIAN CHỜ
    // ==================================================

    // AI không phản hồi trong thời gian cho phép.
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

    // ==================================================
    // 7. XỬ LÝ CÁC LỖI AI KHÁC
    // ==================================================

    return res.status(502).json({
      success: false,
      message: "Trợ lý AI tạm thời không hoạt động. Vui lòng thử lại sau.",
    });
  }
};