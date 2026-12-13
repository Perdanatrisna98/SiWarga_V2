import mysql from "mysql2/promise";
import { KEUANGAN_TABLE_STATEMENTS } from "./keuangan-table.mjs";
import { ensureForeignKeys } from "./foreign-keys.mjs";
import "./load-env.mjs";

const DB_NAME = process.env.DB_NAME || "siwarga_v2";

const connection = await mysql.createConnection({
  host: process.env.DB_HOST || "127.0.0.1",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  multipleStatements: false,
});

try {
  await connection.query(
    `CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
  );
  await connection.query(`USE \`${DB_NAME}\``);

  for (const statement of KEUANGAN_TABLE_STATEMENTS) {
    await connection.query(statement);
  }

  const [columns] = await connection.execute(
    `SELECT COLUMN_NAME, COLUMN_TYPE
       FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'iuran_tagihan'`,
    [DB_NAME],
  );
  const names = new Map(
    columns.map((column) => [column.COLUMN_NAME, column.COLUMN_TYPE]),
  );

  const statusType = names.get("status") ?? "";
  if (!statusType.includes("menunggu")) {
    await connection.query(
      `ALTER TABLE iuran_tagihan
         MODIFY COLUMN status ENUM('belum', 'menunggu', 'lunas')
         NOT NULL DEFAULT 'belum'`,
    );
    console.log('Status "menunggu" ditambahkan ke tabel "iuran_tagihan".');
  }

  const paymentMethodType = names.get("payment_method") ?? "";
  if (names.has("payment_method") && !paymentMethodType.includes("midtrans")) {
    await connection.query(
      `ALTER TABLE iuran_tagihan
         MODIFY COLUMN payment_method ENUM('cash', 'transfer', 'qris', 'midtrans') NULL`,
    );
    console.log('Metode pembayaran "midtrans" ditambahkan ke "iuran_tagihan".');
  }

  const migrations = [
    {
      column: "payment_method",
      sql: `ALTER TABLE iuran_tagihan
              ADD COLUMN payment_method ENUM('cash', 'transfer', 'qris', 'midtrans') NULL
              AFTER status`,
    },
    {
      column: "midtrans_order_id",
      sql: `ALTER TABLE iuran_tagihan
              ADD COLUMN midtrans_order_id VARCHAR(64) NULL
              AFTER payment_method`,
    },
    {
      column: "midtrans_transaction_id",
      sql: `ALTER TABLE iuran_tagihan
              ADD COLUMN midtrans_transaction_id VARCHAR(64) NULL
              AFTER midtrans_order_id`,
    },
    {
      column: "midtrans_payment_type",
      sql: `ALTER TABLE iuran_tagihan
              ADD COLUMN midtrans_payment_type VARCHAR(32) NULL
              AFTER midtrans_transaction_id`,
    },
    {
      column: "proof_path",
      sql: `ALTER TABLE iuran_tagihan
              ADD COLUMN proof_path VARCHAR(255) NULL
              AFTER midtrans_payment_type`,
    },
    {
      column: "submitted_at",
      sql: `ALTER TABLE iuran_tagihan
              ADD COLUMN submitted_at TIMESTAMP NULL DEFAULT NULL
              AFTER proof_path`,
    },
    {
      column: "submitted_note",
      sql: `ALTER TABLE iuran_tagihan
              ADD COLUMN submitted_note VARCHAR(255) NULL
              AFTER submitted_at`,
    },
    {
      column: "rejection_reason",
      sql: `ALTER TABLE iuran_tagihan
              ADD COLUMN rejection_reason VARCHAR(255) NULL
              AFTER submitted_note`,
    },
  ];

  for (const migration of migrations) {
    if (!names.has(migration.column)) {
      await connection.query(migration.sql);
      console.log(`Kolom "${migration.column}" ditambahkan ke "iuran_tagihan".`);
    }
  }

  const [midtransIndexes] = await connection.execute(
    `SELECT INDEX_NAME
       FROM information_schema.STATISTICS
      WHERE TABLE_SCHEMA = ?
        AND TABLE_NAME = 'iuran_tagihan'
        AND INDEX_NAME = 'uq_iuran_tagihan_midtrans_order'
      LIMIT 1`,
    [DB_NAME],
  );

  if (midtransIndexes.length === 0) {
    await connection.query(
      `ALTER TABLE iuran_tagihan
         ADD UNIQUE KEY uq_iuran_tagihan_midtrans_order (midtrans_order_id)`,
    );
    console.log('Indeks unik "midtrans_order_id" ditambahkan ke "iuran_tagihan".');
  }

  await ensureForeignKeys(connection, DB_NAME);

  console.log(`Tabel keuangan dan iuran siap di database "${DB_NAME}".`);
} finally {
  await connection.end();
}
