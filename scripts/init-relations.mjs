import mysql from "mysql2/promise";
import { ensureForeignKeys } from "./foreign-keys.mjs";
import "./load-env.mjs";

const DB_NAME = process.env.DB_NAME || "siwarga_v2";
const connection = await mysql.createConnection({
  host: process.env.DB_HOST || "127.0.0.1",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: DB_NAME,
});

try {
  await ensureForeignKeys(connection, DB_NAME);
  console.log(`Relasi foreign key pada database "${DB_NAME}" siap.`);
} finally {
  await connection.end();
}
