export const LAPORAN_TABLE_SQL = `
  CREATE TABLE IF NOT EXISTS laporan_warga (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    type ENUM('laporan', 'tamu') NOT NULL,
    category VARCHAR(40) NULL,
    title VARCHAR(160) NOT NULL,
    description TEXT NOT NULL,
    guest_name VARCHAR(100) NULL,
    guest_phone VARCHAR(20) NULL,
    guest_count TINYINT UNSIGNED NULL,
    visit_at DATETIME NULL,
    destination VARCHAR(160) NULL,
    vehicle_plate VARCHAR(20) NULL,
    reporter_user_id INT UNSIGNED NOT NULL,
    reporter_name VARCHAR(100) NOT NULL,
    rw VARCHAR(3) NOT NULL,
    rt VARCHAR(3) NOT NULL,
    status ENUM('menunggu', 'diproses', 'selesai', 'ditolak') NOT NULL DEFAULT 'menunggu',
    follow_up_note TEXT NULL,
    followed_up_by INT UNSIGNED NULL,
    followed_up_name VARCHAR(100) NULL,
    followed_up_at DATETIME NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_laporan_scope_status (rw, rt, status, created_at),
    KEY idx_laporan_reporter (reporter_user_id, created_at)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
`;

export const LAPORAN_ESCALATION_TABLE_SQL = `
  CREATE TABLE IF NOT EXISTS laporan_eskalasi (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    laporan_id BIGINT UNSIGNED NOT NULL,
    from_role ENUM('rt', 'rw') NOT NULL,
    to_role ENUM('rw', 'admin') NOT NULL,
    status ENUM('diproses', 'selesai', 'ditolak') NOT NULL DEFAULT 'diproses',
    note TEXT NOT NULL,
    actor_user_id INT UNSIGNED NOT NULL,
    actor_name VARCHAR(100) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_laporan_eskalasi_report (laporan_id, id),
    KEY idx_laporan_eskalasi_queue (to_role, created_at)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
`;

export async function ensureLaporanEscalationColumns(connection, databaseName) {
  const [statusColumn] = await connection.query(
    `SELECT COLUMN_NAME, COLUMN_TYPE FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'laporan_eskalasi' AND COLUMN_NAME = 'status' LIMIT 1`,
    [databaseName],
  );
  if (!statusColumn.length) {
    await connection.query("ALTER TABLE laporan_eskalasi ADD COLUMN status ENUM('diproses', 'selesai', 'ditolak') NOT NULL DEFAULT 'diproses' AFTER to_role");
  } else if (!statusColumn[0].COLUMN_TYPE.includes("'ditolak'")) {
    await connection.query("ALTER TABLE laporan_eskalasi MODIFY COLUMN status ENUM('diproses', 'selesai', 'ditolak') NOT NULL DEFAULT 'diproses'");
  }
}
