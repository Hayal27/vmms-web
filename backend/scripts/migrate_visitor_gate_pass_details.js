/**
 * Registered Database Schema Migration:
 * Visitor Gate Pass Details (Group Visitors, Structured Materials, Vehicle/Parking, Gate Logs, Early QR)
 * Idempotent: Safe to execute repeatedly at startup or manually.
 */

require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const db = require('../models/db');

const MIGRATION_NAME = '2026_12_03_visitor_gate_pass_details';

async function columnExists(tableName, columnName) {
  const [rows] = await db.execute(
    `SELECT COUNT(*) AS cnt
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = ?
       AND COLUMN_NAME = ?`,
    [tableName, columnName]
  );
  return rows[0].cnt > 0;
}

async function addColumnIfMissing(tableName, columnName, definitionSql) {
  const exists = await columnExists(tableName, columnName);
  if (!exists) {
    await db.execute(`ALTER TABLE ${tableName} ADD COLUMN ${columnName} ${definitionSql}`);
  }
}

async function indexExists(tableName, indexName) {
  const [rows] = await db.execute(
    `SELECT COUNT(*) AS cnt
     FROM INFORMATION_SCHEMA.STATISTICS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = ?
       AND INDEX_NAME = ?`,
    [tableName, indexName]
  );
  return rows[0].cnt > 0;
}

async function addIndexIfMissing(tableName, indexName, columnListSql) {
  const exists = await indexExists(tableName, indexName);
  if (!exists) {
    await db.execute(`CREATE INDEX ${indexName} ON ${tableName} (${columnListSql})`);
  }
}

async function runMigration() {
  try {
    await db.execute(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        id INT AUTO_INCREMENT PRIMARY KEY,
        migration_name VARCHAR(191) NOT NULL UNIQUE,
        executed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    // 1. Add vehicle, parking, gate pass, and badge columns to visitors
    await addColumnIfMissing('visitors', 'parking_requested', 'TINYINT(1) NOT NULL DEFAULT 0 AFTER vehicle_registration');
    await addColumnIfMissing('visitors', 'parking_zone', 'VARCHAR(150) NULL AFTER parking_requested');
    await addColumnIfMissing('visitors', 'vehicle_details', 'VARCHAR(200) NULL AFTER parking_zone');
    await addColumnIfMissing('visitors', 'gate_pass_code', 'VARCHAR(100) NULL AFTER badge_number');
    await addColumnIfMissing('visitors', 'badge_qr_code', 'LONGTEXT NULL AFTER qr_code');
    await addColumnIfMissing('visitors', 'badge_printed_at', 'DATETIME NULL AFTER badge_qr_code');
    await addColumnIfMissing('visitors', 'badge_printed_by', 'INT(11) NULL AFTER badge_printed_at');

    // Ensure qr_code can hold full PNG data URLs comfortably
    await db.execute('ALTER TABLE visitors MODIFY COLUMN qr_code LONGTEXT NULL');

    await addIndexIfMissing('visitors', 'idx_visitors_gate_pass_code', 'gate_pass_code');
    await addIndexIfMissing('visitors', 'idx_visitors_badge_number', 'badge_number');

    // 2. Group / Accompanying Visitors Table
    await db.execute(`
      CREATE TABLE IF NOT EXISTS visitor_group_members (
        id INT AUTO_INCREMENT PRIMARY KEY,
        visitor_id VARCHAR(36) NOT NULL,
        full_name VARCHAR(200) NOT NULL,
        organization VARCHAR(200) NULL,
        phone VARCHAR(30) NULL,
        email VARCHAR(120) NULL,
        id_type ENUM('national_id','fayda_id','passport','driving_license','diplomatic','other') NOT NULL DEFAULT 'national_id',
        id_number VARCHAR(100) NOT NULL,
        role_label VARCHAR(100) NOT NULL DEFAULT 'Accompanying Visitor',
        is_primary TINYINT(1) NOT NULL DEFAULT 0,
        check_in_status ENUM('pending','checked_in','checked_out') NOT NULL DEFAULT 'pending',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_vgm_visitor (visitor_id),
        INDEX idx_vgm_id_number (id_number)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    // 3. Structured Materials / Equipment Declared by Visitors
    await db.execute(`
      CREATE TABLE IF NOT EXISTS visitor_materials (
        id INT AUTO_INCREMENT PRIMARY KEY,
        visitor_id VARCHAR(36) NOT NULL,
        item_name VARCHAR(200) NOT NULL,
        category VARCHAR(100) NOT NULL DEFAULT 'Electronic Equipment',
        measurement VARCHAR(50) NOT NULL DEFAULT 'pcs',
        quantity INT NOT NULL DEFAULT 1,
        serial_number VARCHAR(120) NULL,
        is_returnable TINYINT(1) NOT NULL DEFAULT 1,
        description VARCHAR(500) NULL,
        gate_status ENUM('declared','checked_in','checked_out','held') NOT NULL DEFAULT 'declared',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_vm_visitor (visitor_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    // 4. Visitor Gate Scan / Check-In / Check-Out / Badge Print Logs
    await db.execute(`
      CREATE TABLE IF NOT EXISTS visitor_gate_logs (
        id INT AUTO_INCREMENT PRIMARY KEY,
        visitor_id VARCHAR(36) NOT NULL,
        action VARCHAR(50) NOT NULL,
        gate_name VARCHAR(150) NULL,
        badge_number VARCHAR(50) NULL,
        schedule_validation_status VARCHAR(50) NULL,
        performed_by INT(11) NULL,
        notes TEXT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_vgl_visitor (visitor_id),
        INDEX idx_vgl_action (action),
        INDEX idx_vgl_created (created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await db.execute(
      `INSERT IGNORE INTO schema_migrations (migration_name)
       VALUES (?)`,
      [MIGRATION_NAME]
    );

    console.log(`✅ Migration ${MIGRATION_NAME} completed successfully`);
  } catch (error) {
    console.error(`❌ Migration ${MIGRATION_NAME} failed:`, error.message);
    throw error;
  }
}

if (require.main === module) {
  runMigration()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

module.exports = runMigration;
