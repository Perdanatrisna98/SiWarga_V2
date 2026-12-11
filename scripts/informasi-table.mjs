export const INFORMASI_TABLE_SQL = `CREATE TABLE IF NOT EXISTS informasi_warga (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  category ENUM('pengumuman', 'kegiatan', 'galeri') NOT NULL,
  title VARCHAR(160) NOT NULL,
  body TEXT NOT NULL,
  event_at DATETIME NULL,
  image_path VARCHAR(255) NULL,
  rw CHAR(3) NULL,
  rt CHAR(3) NULL,
  is_published TINYINT(1) NOT NULL DEFAULT 0,
  is_important TINYINT(1) NOT NULL DEFAULT 0,
  approval_status ENUM('not_required', 'pending', 'approved', 'rejected') NOT NULL DEFAULT 'not_required',
  reviewed_by INT UNSIGNED NULL,
  reviewed_at DATETIME NULL,
  review_note VARCHAR(500) NULL,
  created_by INT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_informasi_scope (is_published, rw, rt, event_at),
  KEY idx_informasi_category (category, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`;

export async function ensureInformasiTable(connection) {
  await connection.query(INFORMASI_TABLE_SQL);
  const [columns] = await connection.execute(
    `SELECT COLUMN_NAME FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'informasi_warga'`,
  );
  if (!columns.some((column) => column.COLUMN_NAME === "is_important")) {
    await connection.query(
      `ALTER TABLE informasi_warga
         ADD COLUMN is_important TINYINT(1) NOT NULL DEFAULT 0 AFTER is_published`,
    );
  }

  const [updatedColumns] = await connection.execute(
    `SELECT COLUMN_NAME FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'informasi_warga'`,
  );
  const existing = new Set(updatedColumns.map((column) => column.COLUMN_NAME));
  if (!existing.has("approval_status")) {
    await connection.query(
      `ALTER TABLE informasi_warga
         ADD COLUMN approval_status ENUM('not_required', 'pending', 'approved', 'rejected')
         NOT NULL DEFAULT 'not_required' AFTER is_important`,
    );
    await connection.query(
      `UPDATE informasi_warga
          SET approval_status = CASE
            WHEN category = 'pengumuman' AND is_important = 1
              THEN IF(is_published = 1, 'approved', 'pending')
            ELSE 'not_required'
          END`,
    );
  }
  if (!existing.has("reviewed_by")) {
    await connection.query("ALTER TABLE informasi_warga ADD COLUMN reviewed_by INT UNSIGNED NULL AFTER approval_status");
  }
  if (!existing.has("reviewed_at")) {
    await connection.query("ALTER TABLE informasi_warga ADD COLUMN reviewed_at DATETIME NULL AFTER reviewed_by");
  }
  if (!existing.has("review_note")) {
    await connection.query("ALTER TABLE informasi_warga ADD COLUMN review_note VARCHAR(500) NULL AFTER reviewed_at");
  }
}
