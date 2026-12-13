import mysql from "mysql2/promise";
import { ensureLaporanEscalationColumns, LAPORAN_ESCALATION_TABLE_SQL, LAPORAN_TABLE_SQL } from "./laporan-table.mjs";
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
  await connection.query(LAPORAN_TABLE_SQL);
  await connection.query(LAPORAN_ESCALATION_TABLE_SQL);
  await ensureLaporanEscalationColumns(connection, process.env.DB_NAME || "siwarga_v2");
  await ensureForeignKeys(connection, process.env.DB_NAME || "siwarga_v2");
  console.log("Tabel laporan_warga dan laporan_eskalasi siap.");
} finally {
  await connection.end();
}
