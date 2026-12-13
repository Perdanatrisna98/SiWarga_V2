import mysql from "mysql2/promise";
import { ensureLayananColumns, LAYANAN_TABLE_SQL } from "./layanan-table.mjs";
import { ensureForeignKeys } from "./foreign-keys.mjs";
import "./load-env.mjs";

const DB_NAME = process.env.DB_NAME || "siwarga_v2";
const connection = await mysql.createConnection({
  host: process.env.DB_HOST || "127.0.0.1",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
});

try {
  await connection.query(`CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  await connection.query(`USE \`${DB_NAME}\``);
  await connection.query(LAYANAN_TABLE_SQL);
  await ensureLayananColumns(connection, DB_NAME);
  await ensureForeignKeys(connection, DB_NAME);
  console.log(`Tabel "pengajuan_surat" pada database "${DB_NAME}" siap.`);
} finally {
  await connection.end();
}
