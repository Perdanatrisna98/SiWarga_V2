export const CCTV_TABLE_SQL = `CREATE TABLE IF NOT EXISTS cctv_cameras (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL,
  location VARCHAR(160) NOT NULL,
  description VARCHAR(500) NULL,
  stream_url TEXT NULL,
  record_url TEXT NULL,
  stream_type ENUM('embed', 'hls', 'mjpeg') NOT NULL DEFAULT 'embed',
  rw CHAR(3) NULL,
  rt CHAR(3) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_by INT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_cctv_scope (rw, rt, is_active),
  KEY idx_cctv_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`;

export const CCTV_RECORDINGS_TABLE_SQL = `CREATE TABLE IF NOT EXISTS cctv_recordings (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  camera_id INT UNSIGNED NULL,
  camera_name VARCHAR(100) NOT NULL,
  file_path VARCHAR(255) NOT NULL,
  mime_type VARCHAR(80) NOT NULL,
  file_size BIGINT UNSIGNED NOT NULL DEFAULT 0,
  duration_seconds INT UNSIGNED NOT NULL DEFAULT 0,
  status ENUM('recording', 'ready', 'failed') NOT NULL DEFAULT 'ready',
  started_at DATETIME NULL,
  ended_at DATETIME NULL,
  failure_reason VARCHAR(255) NULL,
  rw CHAR(3) NULL,
  rt CHAR(3) NULL,
  recorded_by INT UNSIGNED NULL,
  recorded_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_cctv_recording_camera (camera_id, recorded_at),
  KEY idx_cctv_recording_scope (rw, rt, recorded_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`;

export async function ensureCctvColumns(connection, dbName) {
  const columns = {
    cctv_cameras: {
      record_url: "TEXT NULL",
    },
    cctv_recordings: {
      status: "ENUM('recording', 'ready', 'failed') NOT NULL DEFAULT 'ready'",
      started_at: "DATETIME NULL",
      ended_at: "DATETIME NULL",
      failure_reason: "VARCHAR(255) NULL",
    },
  };
  for (const [table, tableColumns] of Object.entries(columns)) {
    for (const [name, definition] of Object.entries(tableColumns)) {
      const [rows] = await connection.execute(
        "SELECT 1 FROM information_schema.columns WHERE table_schema = ? AND table_name = ? AND column_name = ? LIMIT 1",
        [dbName, table, name],
      );
      if (rows.length === 0) {
        await connection.query(`ALTER TABLE ${table} ADD COLUMN ${name} ${definition}`);
      }
    }
  }
}
