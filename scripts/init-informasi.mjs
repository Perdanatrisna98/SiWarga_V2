import mysql from "mysql2/promise";
import { ensureInformasiTable } from "./informasi-table.mjs";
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
  await ensureInformasiTable(connection);
  await ensureForeignKeys(connection, process.env.DB_NAME || "siwarga_v2");
  console.log("Tabel informasi_warga siap.");
} finally {
  await connection.end();
}
