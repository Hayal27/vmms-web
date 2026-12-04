/**
 * Registered Database Schema Migration
 * Public Visitors Portal, Google OAuth, Tenant/ITPC Separation & LMS Service Desk Integration
 * Ethiopian IT Park Corporation - VMMS
 */

const db = require('../models/db');
const AppConfig = require('../config/appConfig');

const MIGRATION_NAME = '2026_12_03_public_visitors_and_lms_integration';

/**
 * Helper to check if a column exists on a table in the active database
 */
async function columnExists(tableName, columnName) {
  const dbName = AppConfig.database.database;
  const [rows] = await db.execute(
    `SELECT COUNT(*) AS cnt
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
    [dbName, tableName, columnName]
  );
  return rows[0]?.cnt > 0;
}

/**
 * Helper to add a column only if it does not already exist
 */
async function addColumnIfMissing(tableName, columnName, columnDef) {
  const exists = await columnExists(tableName, columnName);
  if (!exists) {
    await db.query(`ALTER TABLE \`${tableName}\` ADD COLUMN \`${columnName}\` ${columnDef}`);
  }
}

/**
 * Helper to add an index only if it does not already exist
 */
async function addIndexIfMissing(tableName, indexName, columnList) {
  const dbName = AppConfig.database.database;
  const [rows] = await db.execute(
    `SELECT COUNT(*) AS cnt
     FROM INFORMATION_SCHEMA.STATISTICS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND INDEX_NAME = ?`,
    [dbName, tableName, indexName]
  );
  if (rows[0]?.cnt === 0) {
    await db.query(`ALTER TABLE \`${tableName}\` ADD INDEX \`${indexName}\` (${columnList})`);
  }
}

/**
 * Ensure a menu item exists and assign role permissions
 */
async function ensureMenuWithPermissions({ name, path, icon, parentId, sortOrder, componentName, moduleName, roleIds }) {
  const [existing] = await db.execute('SELECT id FROM menu_items WHERE path = ?', [path]);
  let menuId;

  if (existing.length === 0) {
    const [result] = await db.execute(
      `INSERT INTO menu_items (name, path, icon, parent_id, sort_order, component_name, module_name, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1)`,
      [name, path, icon, parentId, sortOrder, componentName, moduleName]
    );
    menuId = result.insertId;
  } else {
    menuId = existing[0].id;
  }

  for (const roleId of roleIds) {
    const [perm] = await db.execute(
      'SELECT id FROM role_permissions WHERE role_id = ? AND menu_item_id = ?',
      [roleId, menuId]
    );
    if (perm.length === 0) {
      await db.execute(
        `INSERT INTO role_permissions (role_id, menu_item_id, can_view, can_create, can_edit, can_delete, can_approve, can_export)
         VALUES (?, ?, 1, 1, 1, 0, 1, 1)`,
        [roleId, menuId]
      );
    }
  }

  return menuId;
}

async function migratePublicVisitorsLms() {
  try {
    // 0. Ensure schema_migrations registry table exists
    await db.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        id INT AUTO_INCREMENT PRIMARY KEY,
        migration_name VARCHAR(191) NOT NULL UNIQUE,
        applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // 1. Public users table (supports both Google OAuth and Email/OTP accounts)
    await db.query(`
      CREATE TABLE IF NOT EXISTS public_users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        full_name VARCHAR(200) NOT NULL,
        email VARCHAR(191) NOT NULL UNIQUE,
        phone VARCHAR(30) NULL,
        organization VARCHAR(200) NULL,
        access_category VARCHAR(50) DEFAULT 'individual_visitor',
        auth_provider ENUM('local','google') NOT NULL DEFAULT 'local',
        google_id VARCHAR(128) NULL UNIQUE,
        avatar_url VARCHAR(500) NULL,
        password_hash VARCHAR(255) NULL,
        is_verified TINYINT(1) NOT NULL DEFAULT 0,
        otp_code VARCHAR(10) NULL,
        otp_expires_at DATETIME NULL,
        status ENUM('active','suspended') NOT NULL DEFAULT 'active',
        last_login TIMESTAMP NULL DEFAULT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_public_users_email (email),
        INDEX idx_public_users_google (google_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // 2. Idempotency table for duplicate submission protection
    await db.query(`
      CREATE TABLE IF NOT EXISTS public_request_idempotency (
        id INT AUTO_INCREMENT PRIMARY KEY,
        idempotency_key VARCHAR(128) NOT NULL,
        public_user_id INT NOT NULL,
        visitor_id VARCHAR(36) NOT NULL,
        response_json LONGTEXT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_public_user_idem (public_user_id, idempotency_key)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // 3. Extend visitors table cleanly and idempotently
    const visitorColumns = [
      ['public_user_id', 'INT NULL AFTER id'],
      ['destination_type', "ENUM('itpc_admin','tenant') NOT NULL DEFAULT 'tenant' AFTER tenant_id"],
      ['is_self_visit', 'TINYINT(1) NOT NULL DEFAULT 0 AFTER destination_type'],
      ['arrival_time', 'VARCHAR(20) NULL AFTER visit_date'],
      ['departure_time', 'VARCHAR(20) NULL AFTER arrival_time'],
      ['is_overnight', 'TINYINT(1) NOT NULL DEFAULT 0 AFTER departure_time'],
      ['access_category', 'VARCHAR(100) NULL AFTER is_overnight'],
      ['purpose_category', 'VARCHAR(100) NULL AFTER access_category'],
      ['building_wing', 'VARCHAR(200) NULL AFTER purpose_category'],
      ['designated_gate', 'VARCHAR(150) NULL AFTER building_wing'],
      ['declared_equipment', 'TEXT NULL AFTER designated_gate'],
      ['special_notes', 'TEXT NULL AFTER declared_equipment'],
      ['id_document_path', 'VARCHAR(500) NULL AFTER id_type'],
      ['rejection_reason', 'TEXT NULL AFTER status'],
      ['cancellation_reason', 'TEXT NULL AFTER rejection_reason'],
      ['external_reference', 'VARCHAR(100) NULL AFTER cancellation_reason'],
      ['lms_issue_code', 'VARCHAR(100) NULL AFTER external_reference'],
      ['lms_appointment_code', 'VARCHAR(100) NULL AFTER lms_issue_code'],
      ['lms_officer_id', 'VARCHAR(100) NULL AFTER lms_appointment_code'],
      ['lms_officer_name', 'VARCHAR(200) NULL AFTER lms_officer_id'],
      ['lms_send_to_ceo', 'TINYINT(1) NOT NULL DEFAULT 0 AFTER lms_officer_name'],
      ['lms_status', 'VARCHAR(100) NULL AFTER lms_send_to_ceo'],
      ['lms_queue_position', 'INT NULL AFTER lms_status'],
      ['lms_payload', 'LONGTEXT NULL AFTER lms_queue_position'],
      ['lms_last_synced_at', 'DATETIME NULL AFTER lms_payload'],
      ['telegram', 'VARCHAR(100) NULL AFTER phone'],
      ['metadata', 'LONGTEXT NULL'],
      ['check_in_gate', 'VARCHAR(100) NULL'],
      ['temperature', 'VARCHAR(20) NULL'],
      ['check_in_notes', 'TEXT NULL'],
      ['check_out_gate', 'VARCHAR(100) NULL'],
      ['check_out_notes', 'TEXT NULL'],
      ['deleted_at', 'TIMESTAMP NULL DEFAULT NULL']
    ];

    for (const [col, def] of visitorColumns) {
      await addColumnIfMissing('visitors', col, def);
    }

    // Safely extend status and id_type enums
    await db.query(`
      ALTER TABLE visitors
      MODIFY COLUMN status ENUM('pending','pre_registered','approved','checked_in','checked_out','expired','cancelled','rejected') DEFAULT 'pending'
    `);
    await db.query(`
      ALTER TABLE visitors
      MODIFY COLUMN id_type ENUM('national_id','fayda_id','passport','driving_license','diplomatic','other') DEFAULT 'national_id'
    `);

    await addIndexIfMissing('visitors', 'idx_visitors_public_user', 'public_user_id');
    await addIndexIfMissing('visitors', 'idx_visitors_dest_type', 'destination_type');
    await addIndexIfMissing('visitors', 'idx_visitors_lms_issue', 'lms_issue_code');
    await addIndexIfMissing('visitors', 'idx_visitors_lms_appt', 'lms_appointment_code');
    await addIndexIfMissing('visitors', 'idx_visitors_tenant_dest', 'tenant_id, destination_type');

    // 4. Register dedicated ITPC Admin and Tenant Visitor Menus
    // Ensure parent menu Visitor Management (id=2 or path='/visitors') exists and is active
    const [parentRows] = await db.execute("SELECT id FROM menu_items WHERE path = '/visitors' AND parent_id IS NULL LIMIT 1");
    const visitorParentId = parentRows.length > 0 ? parentRows[0].id : 2;
    await db.execute('UPDATE menu_items SET is_active = 1 WHERE id = ?', [visitorParentId]);

    // Ensure all roles receiving visitor submenus can view the parent Visitor Management menu
    for (const parentRoleId of [1, 2, 3, 4, 6, 9]) {
      const [parentPerm] = await db.execute(
        'SELECT id, can_view FROM role_permissions WHERE role_id = ? AND menu_item_id = ?',
        [parentRoleId, visitorParentId]
      );
      if (parentPerm.length === 0) {
        await db.execute(
          `INSERT INTO role_permissions (role_id, menu_item_id, can_view, can_create, can_edit, can_delete, can_approve, can_export)
           VALUES (?, ?, 1, 0, 0, 0, 1, 1)`,
          [parentRoleId, visitorParentId]
        );
      } else if (parentPerm[0].can_view !== 1) {
        await db.execute('UPDATE role_permissions SET can_view = 1 WHERE id = ?', [parentPerm[0].id]);
      }
    }

    // ITPC Administration dedicated menu (roles: 1 Super Admin, 2 Admin, 6 Receptionist, 9 Internal Security)
    await ensureMenuWithPermissions({
      name: 'ITPC Visitor Applications',
      path: '/visitors/itpc-applications',
      icon: 'bi-building-check',
      parentId: visitorParentId,
      sortOrder: 5,
      componentName: 'ITPCVisitorApplications',
      moduleName: 'visitors',
      roleIds: [1, 2, 6, 9]
    });

    // ITPC Tenant Companies dedicated menu (roles: 3 Tenant Manager, 4 Tenant Staff, plus 1 Super Admin)
    await ensureMenuWithPermissions({
      name: 'Tenant Visitor Applications',
      path: '/visitors-tenant',
      icon: 'bi-person-check',
      parentId: visitorParentId,
      sortOrder: 6,
      componentName: 'TenantVisitorApplications',
      moduleName: 'visitors',
      roleIds: [1, 3, 4]
    });

    // 5. Record migration in schema_migrations
    await db.execute(
      'INSERT IGNORE INTO schema_migrations (migration_name) VALUES (?)',
      [MIGRATION_NAME]
    );

    console.log(`✅ Migration ${MIGRATION_NAME} completed successfully`);
  } catch (error) {
    console.error(`❌ Migration ${MIGRATION_NAME} failed:`, error);
  }
}

module.exports = migratePublicVisitorsLms;
