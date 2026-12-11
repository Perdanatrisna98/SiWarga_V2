import "server-only";
import mysql from "mysql2/promise";

const globalForDb = globalThis as unknown as {
  siwargaPool?: mysql.Pool;
};

export const pool =
  globalForDb.siwargaPool ??
  mysql.createPool({
    host: process.env.DB_HOST || "127.0.0.1",
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "siwarga_v2",
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    charset: "utf8mb4",
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.siwargaPool = pool;
}
