import mysql from "mysql2/promise";
import { CCTV_RECORDINGS_TABLE_SQL, CCTV_TABLE_SQL, ensureCctvColumns } from "./cctv-table.mjs";
import { ensureForeignKeys } from "./foreign-keys.mjs";
import "./load-env.mjs";

const connection = await mysql.createConnection({
  host: process.env.DB_HOST || "127.0.0.1",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "siwarga_v2",
});

try {
  await connection.query(CCTV_TABLE_SQL);
  await connection.query(CCTV_RECORDINGS_TABLE_SQL);
  await ensureCctvColumns(connection, process.env.DB_NAME || "siwarga_v2");
  await ensureForeignKeys(connection, process.env.DB_NAME || "siwarga_v2");
  console.log("Tabel kamera CCTV, sumber rekaman, dan riwayat rekaman siap.");
} finally {
  await connection.end();
}
