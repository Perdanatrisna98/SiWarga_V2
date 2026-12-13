const NULLABLE_USER_REFERENCES = [
  ["pengajuan_surat", "applicant_user_id", "INT UNSIGNED"],
  ["laporan_warga", "reporter_user_id", "INT UNSIGNED"],
  ["laporan_eskalasi", "actor_user_id", "INT UNSIGNED"],
];

const RELATIONSHIPS = [
  ["fk_warga_family_head", "warga", "family_head_id", "warga", "id", "SET NULL"],
  ["fk_warga_user", "warga", "user_id", "users", "id", "SET NULL"],
  ["fk_informasi_created_by", "informasi_warga", "created_by", "users", "id", "SET NULL"],
  ["fk_informasi_reviewed_by", "informasi_warga", "reviewed_by", "users", "id", "SET NULL"],
  ["fk_keuangan_created_by", "keuangan_transaksi", "created_by", "users", "id", "SET NULL"],
  ["fk_iuran_jenis_created_by", "iuran_jenis", "created_by", "users", "id", "SET NULL"],
  ["fk_iuran_tagihan_jenis", "iuran_tagihan", "jenis_id", "iuran_jenis", "id", "RESTRICT"],
  ["fk_iuran_tagihan_warga", "iuran_tagihan", "warga_id", "warga", "id", "RESTRICT"],
  ["fk_iuran_tagihan_transaksi", "iuran_tagihan", "transaksi_id", "keuangan_transaksi", "id", "SET NULL"],
  ["fk_iuran_tagihan_paid_by", "iuran_tagihan", "paid_by", "users", "id", "SET NULL"],
  ["fk_iuran_tagihan_created_by", "iuran_tagihan", "created_by", "users", "id", "SET NULL"],
  ["fk_cctv_camera_created_by", "cctv_cameras", "created_by", "users", "id", "SET NULL"],
  ["fk_cctv_recording_camera", "cctv_recordings", "camera_id", "cctv_cameras", "id", "SET NULL"],
  ["fk_cctv_recording_user", "cctv_recordings", "recorded_by", "users", "id", "SET NULL"],
  ["fk_laporan_reporter", "laporan_warga", "reporter_user_id", "users", "id", "SET NULL"],
  ["fk_laporan_followed_up_by", "laporan_warga", "followed_up_by", "users", "id", "SET NULL"],
  ["fk_laporan_eskalasi_report", "laporan_eskalasi", "laporan_id", "laporan_warga", "id", "RESTRICT"],
  ["fk_laporan_eskalasi_actor", "laporan_eskalasi", "actor_user_id", "users", "id", "SET NULL"],
  ["fk_surat_applicant", "pengajuan_surat", "applicant_user_id", "users", "id", "SET NULL"],
  ["fk_surat_processed_by", "pengajuan_surat", "processed_by", "users", "id", "SET NULL"],
  ["fk_surat_rt_approver", "pengajuan_surat", "rt_approved_by", "users", "id", "SET NULL"],
  ["fk_surat_rw_approver", "pengajuan_surat", "rw_approved_by", "users", "id", "SET NULL"],
  ["fk_surat_admin_approver", "pengajuan_surat", "admin_approved_by", "users", "id", "SET NULL"],
];

async function tableColumns(connection, dbName) {
  const [rows] = await connection.execute(
    `SELECT TABLE_NAME, COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE
       FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = ?`,
    [dbName],
  );
  const result = new Map();
  for (const row of rows) {
    const columns = result.get(row.TABLE_NAME) ?? new Map();
    columns.set(row.COLUMN_NAME, row);
    result.set(row.TABLE_NAME, columns);
  }
  return result;
}

export async function ensureForeignKeys(connection, dbName) {
  let columns = await tableColumns(connection, dbName);

  for (const [table, column, type] of NULLABLE_USER_REFERENCES) {
    const current = columns.get(table)?.get(column);
    if (
      current &&
      (current.IS_NULLABLE !== "YES" ||
        current.COLUMN_TYPE.toLowerCase() !== type.toLowerCase())
    ) {
      await connection.query(
        `ALTER TABLE \`${table}\` MODIFY COLUMN \`${column}\` ${type} NULL`,
      );
    }
  }

  columns = await tableColumns(connection, dbName);
  for (const [name, table, column, parent, parentColumn, onDelete] of RELATIONSHIPS) {
    if (!columns.get(table)?.has(column) || !columns.get(parent)?.has(parentColumn)) {
      continue;
    }

    const [existing] = await connection.execute(
      `SELECT CONSTRAINT_NAME
         FROM information_schema.KEY_COLUMN_USAGE
        WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ?
          AND REFERENCED_TABLE_NAME = ? AND REFERENCED_COLUMN_NAME = ?
        LIMIT 1`,
      [dbName, table, column, parent, parentColumn],
    );
    if (existing.length) continue;

    const [orphans] = await connection.query(
      `SELECT COUNT(*) AS count
         FROM \`${table}\` child
         LEFT JOIN \`${parent}\` parent ON child.\`${column}\` = parent.\`${parentColumn}\`
        WHERE child.\`${column}\` IS NOT NULL AND parent.\`${parentColumn}\` IS NULL`,
    );
    if (Number(orphans[0].count) > 0) {
      throw new Error(
        `Relasi ${table}.${column} → ${parent}.${parentColumn} memiliki ${orphans[0].count} ID yatim. Data tidak diubah; perbaiki ID tersebut lalu jalankan migrasi lagi.`,
      );
    }

    await connection.query(
      `ALTER TABLE \`${table}\` ADD CONSTRAINT \`${name}\`
         FOREIGN KEY (\`${column}\`) REFERENCES \`${parent}\` (\`${parentColumn}\`)
         ON DELETE ${onDelete} ON UPDATE CASCADE`,
    );
    console.log(`Relasi ${table}.${column} → ${parent}.${parentColumn} ditambahkan.`);
  }
}
