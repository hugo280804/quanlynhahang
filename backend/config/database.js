
const mysql = require("mysql2/promise");
require("dotenv").config();

// ======================================================
// KIỂM TRA CẤU HÌNH DATABASE
// ======================================================

const requiredEnv = [
  "DB_HOST",
  "DB_USER",
  "DB_NAME",
];

for (const key of requiredEnv) {
  if (!process.env[key]) {
    throw new Error(`Thiếu biến môi trường ${key}`);
  }
}

// ======================================================
// MYSQL CONNECTION POOL
// ======================================================

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME,

  timezone: "+07:00",

  waitForConnections: true,
  connectionLimit: 10,
  maxIdle: 5,
  idleTimeout: 60000,
  queueLimit: 0,

  connectTimeout: 15000,

  enableKeepAlive: true,
  keepAliveInitialDelay: 10000,
});

// ======================================================
// THIẾT LẬP MÚI GIỜ CHO TỪNG KẾT NỐI
// ======================================================

pool.pool.on("connection", (connection) => {
  connection.query(
    "SET time_zone = '+07:00'",
    (error) => {
      if (error) {
        console.error(
          "Không thể thiết lập múi giờ MySQL:",
          error.message
        );
      }
    }
  );
});

// ======================================================
// THEO DÕI KẾT NỐI
// ======================================================

pool.pool.on("acquire", (connection) => {
  // Kết nối được lấy ra sử dụng
});

pool.pool.on("release", (connection) => {
  // Kết nối được trả về pool
});

// ======================================================
// KIỂM TRA DATABASE KHI KHỞI ĐỘNG
// ======================================================

async function kiemTraDatabase() {
  let connection;

  try {
    connection = await pool.getConnection();

    const [rows] = await connection.query(`
      SELECT
        DATABASE() AS database_name,
        @@hostname AS mysql_host,
        @@port AS mysql_port,
        @@session.time_zone AS session_tz,
        NOW() AS gio_hien_tai
    `);

    console.log("========== DATABASE CONNECTED ==========");
    console.log(rows[0]);
    console.log("========================================");

    return true;
  } catch (error) {
    console.error(
      "DATABASE CONNECTION ERROR:",
      error.code,
      error.message
    );

    return false;
  } finally {
    if (connection) {
      connection.release();
    }
  }
}

kiemTraDatabase();

// ======================================================
// EXPORT
// ======================================================

module.exports = pool;
