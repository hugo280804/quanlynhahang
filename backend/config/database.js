
const mysql = require("mysql2/promise");
require("dotenv").config();

const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "nhahang_db",

  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  enableKeepAlive: true,
  keepAliveInitialDelay: 0
});

console.log("MySQL đang kết nối:", {
  host: process.env.DB_HOST || "localhost",
  port: process.env.DB_PORT || 3306,
  database: process.env.DB_NAME || "nhahang_db"
});
pool.getConnection()
  .then(async (connection) => {
    const [rows] = await connection.query(`
      SELECT
        DATABASE() AS database_name,
        @@hostname AS mysql_host,
        @@port AS mysql_port
    `);

    console.log("========== DATABASE CONNECTED ==========");
    console.log(rows[0]);
    console.log("========================================");

    connection.release();
  })
  .catch((error) => {
    console.error("DATABASE CONNECTION ERROR:", error.message);
  });
module.exports = pool;
