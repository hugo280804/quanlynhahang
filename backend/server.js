require("dotenv").config();

const express = require("express");
// Cấu hình Render Reverse Proxy
const http = require("http");
const { Server } = require("socket.io");
const setupChatSocket = require("./sockets/chatSocket");
const cors = require("cors");
const path = require("path");
const db = require("./config/database");
const datBanModel = require("./models/datBanModel");
const banAnRoutes = require("./routes/banAnRoutes");
const khuVucRoutes = require("./routes/khuVucRoutes");
const danhMucRoutes = require("./routes/danhMucRoutes");
const monAnRoutes = require("./routes/monAnRoutes");
const uploadRoutes = require("./routes/uploadRoutes");
const staffRoutes = require("./routes/staffRoutes");
const thanhToanRoutes = require("./routes/thanhToanRoutes");
const authRoutes = require("./routes/authRoutes");
const troLyAIRoutes = require("./routes/troLyAIRoutes");
const app = express();
app.set("trust proxy", 1);
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_URL
      ? process.env.FRONTEND_URL.split(",").map((url) => url.trim())
      : true,
    methods: ["GET", "POST"],
    credentials: true,
  },
});

setupChatSocket(io);
const comboRoutes = require("./routes/comboRoutes");
const khuyenMaiRoutes = require("./routes/khuyenMaiRoutes");
const khachHangRoutes = require("./routes/khachHangRoutes");
const KhoNguyenLieuRoutes = require("./routes/khoNguyenLieuRoutes");
const datBanRoutes = require("./routes/datBanRoutes");
const nhanVienRoutes = require("./routes/nhanVienRoutes");
const thongBaoRoutes = require("./routes/thongBaoRoutes");
const thongKeRoutes = require("./routes/thongKeRoutes");
const caiDatRoutes = require("./routes/caiDatRoutes");
const sepayRoutes = require("./routes/sepayRoutes");
const lienHeRoutes = require("./routes/lienHeRoutes");
const qrBanRoutes = require("./routes/qrBanRoutes");

// Cấu hình Render Reverse Proxy
app.set("trust proxy", 1);
// Middleware
app.use(cors());
app.use(express.json());

// Phục vụ ảnh đã tải lên
app.use(
  "/uploads",
  express.static(path.join(__dirname, "uploads"))
);

// Kiểm tra backend và kết nối MySQL
app.get("/api/health", async (req, res) => {
  try {
    await db.query("SELECT 1");

    res.json({
      success: true,
      message: "Backend và MySQL đang hoạt động",
    });
  } catch (error) {
    console.error("Lỗi kiểm tra MySQL:", error);

    res.status(500).json({
      success: false,
      message: "Không thể kết nối MySQL",
    });
  }
});


app.use("/api/ban-an", banAnRoutes);


app.use("/api/khu-vuc", khuVucRoutes);

app.use("/api/danh-muc", danhMucRoutes);

app.use("/api/mon-an", monAnRoutes);

app.use("/api/upload", uploadRoutes);

app.use("/api/staff", staffRoutes);



app.use("/api/auth", authRoutes);

app.use("/api/combo", comboRoutes);

app.use("/api/thanh-toan", thanhToanRoutes);

app.use("/api/khuyen-mai", khuyenMaiRoutes);

app.use("/api/khach-hang", khachHangRoutes);


app.use("/api/dat-ban", datBanRoutes);
console.log("KHO ROUTER:", typeof KhoNguyenLieuRoutes);

app.use("/api/khonguyenlieu", (req, res, next) => {
  console.log("ĐÃ VÀO ROUTE KHO:", req.method, req.originalUrl);
  next();
}, KhoNguyenLieuRoutes);
// app.use("/api", KhoNguyenLieuRoutes);

app.use("/api/nhanvien", nhanVienRoutes);

app.use("/api/thong-bao", thongBaoRoutes);

app.use("/api/thong-ke", thongKeRoutes);

app.use("/api/cai-dat", caiDatRoutes);

app.use("/api/lien-he", lienHeRoutes);
// Webhook SePay báo tiền cọc vào tài khoản.
// Route công khai, được bảo vệ bằng SEPAY_API_KEY trong .env.
// URL cấu hình trên SePay: https://TEN-MIEN/api/webhook/sepay
app.use("/api/webhook", sepayRoutes);

app.use("/api/qr-ban", qrBanRoutes);

app.use("/api/chat", require("./routes/chatRoutes"));

app.use("/api/tro-ly-ai", troLyAIRoutes);
app.use(
  "/uploads",
  express.static(path.join(__dirname, "uploads"))
);
// API không tồn tại
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API không tồn tại",
  });
});

// Xử lý lỗi toàn hệ thống
app.use((err, req, res, next) => {
  console.error("========== BACKEND ERROR ==========");
  console.error("URL:", req.originalUrl);
  console.error("METHOD:", req.method);
  console.error("MESSAGE:", err.message);
  console.error("CODE:", err.code);
  console.error("SQL MESSAGE:", err.sqlMessage);
  console.error("STACK:", err.stack);
  console.error("===================================");

  res.status(err.status || 500).json({
    success: false,
    message: err.message || "Lỗi máy chủ",
    code: err.code || null,
    sqlMessage: err.sqlMessage || null,
  });
});
// =============================================
// TỰ ĐỘNG HỦY ĐƠN ĐẶT BÀN QUÁ HẠN CỌC
// =============================================

const chayHuyDonQuaHanCoc = async () => {
  try {
    const soDonDaHuy =
      await datBanModel.huyDonQuaHanCoc();

    if (soDonDaHuy > 0) {
      console.log(
        `Đã tự động hủy ${soDonDaHuy} đơn đặt bàn quá hạn cọc.`
      );
    }
  } catch (error) {
    console.error(
      "Lỗi tự động hủy đơn quá hạn cọc:",
      error.message
    );
  }
};

// Chạy ngay khi backend khởi động
chayHuyDonQuaHanCoc();

// Sau đó kiểm tra mỗi phút
setInterval(chayHuyDonQuaHanCoc, 60 * 1000);

// =============================================
// KHỞI ĐỘNG SERVER
// =============================================

const PORT = process.env.PORT || 5000;

// Kiểm tra kết nối MySQL
db.getConnection()
  .then(connection => {
    console.log("MySQL Railway connected successfully!");
    connection.release();
  })
  .catch(error => {
    console.error("MySQL connection failed:", error.message);
  });

// Khởi động server
server.listen(PORT, () => {
  console.log(`Server đang chạy tại cổng ${PORT}`);
});