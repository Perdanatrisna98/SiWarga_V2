export const LAYANAN_TABLE_SQL = `
  CREATE TABLE IF NOT EXISTS pengajuan_surat (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    type ENUM('pengantar', 'domisili', 'usaha', 'tidak_mampu', 'lainnya') NOT NULL,
    title VARCHAR(160) NOT NULL,
    purpose VARCHAR(500) NOT NULL,
    description TEXT NULL,
    applicant_user_id INT UNSIGNED NOT NULL,
    applicant_name VARCHAR(100) NOT NULL,
    nik VARCHAR(32) NOT NULL,
    phone VARCHAR(30) NULL,
    address VARCHAR(255) NOT NULL,
    rw VARCHAR(3) NOT NULL,
    rt VARCHAR(3) NOT NULL,
    status ENUM('menunggu', 'diproses', 'disetujui', 'ditolak') NOT NULL DEFAULT 'menunggu',
    officer_note TEXT NULL,
    document_number VARCHAR(80) NULL,
    processed_by INT UNSIGNED NULL,
    processed_name VARCHAR(100) NULL,
    processed_at DATETIME NULL,
    rt_approved_by INT UNSIGNED NULL,
    rt_approved_name VARCHAR(100) NULL,
    rt_approved_at DATETIME NULL,
    rt_signature_data MEDIUMTEXT NULL,
    rw_approved_by INT UNSIGNED NULL,
    rw_approved_name VARCHAR(100) NULL,
    rw_approved_at DATETIME NULL,
    rw_signature_data MEDIUMTEXT NULL,
    admin_approved_by INT UNSIGNED NULL,
    admin_approved_name VARCHAR(100) NULL,
    admin_approved_at DATETIME NULL,
    verification_token CHAR(64) NULL,
    signature_hash CHAR(64) NULL,
    signature_created_at VARCHAR(30) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_surat_verification_token (verification_token),
    KEY idx_surat_scope_status (rw, rt, status, created_at),
    KEY idx_surat_applicant (applicant_user_id, created_at)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
`;

const APPROVAL_COLUMNS = {
  rt_approved_by: "INT UNSIGNED NULL",
  rt_approved_name: "VARCHAR(100) NULL",
  rt_approved_at: "DATETIME NULL",
  rt_signature_data: "MEDIUMTEXT NULL",
  rw_approved_by: "INT UNSIGNED NULL",
  rw_approved_name: "VARCHAR(100) NULL",
  rw_approved_at: "DATETIME NULL",
  rw_signature_data: "MEDIUMTEXT NULL",
  admin_approved_by: "INT UNSIGNED NULL",
  admin_approved_name: "VARCHAR(100) NULL",
  admin_approved_at: "DATETIME NULL",
  verification_token: "CHAR(64) NULL",
  signature_hash: "CHAR(64) NULL",
  signature_created_at: "VARCHAR(30) NULL",
};

export async function ensureLayananColumns(connection, dbName) {
  for (const [name, definition] of Object.entries(APPROVAL_COLUMNS)) {
    const [rows] = await connection.execute(
      "SELECT 1 FROM information_schema.columns WHERE table_schema = ? AND table_name = 'pengajuan_surat' AND column_name = ? LIMIT 1",
      [dbName, name],
    );
    if (rows.length === 0) {
      await connection.query(`ALTER TABLE pengajuan_surat ADD COLUMN ${name} ${definition}`);
    }
  }
  const [indexes] = await connection.execute(
    "SELECT 1 FROM information_schema.statistics WHERE table_schema = ? AND table_name = 'pengajuan_surat' AND index_name = 'uq_surat_verification_token' LIMIT 1",
    [dbName],
  );
  if (indexes.length === 0) {
    await connection.query("ALTER TABLE pengajuan_surat ADD UNIQUE KEY uq_surat_verification_token (verification_token)");
  }
}
