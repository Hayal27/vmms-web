const db = require('../models/db');
const fs = require('fs');
const path = require('path');

async function migrate() {
  try {
    console.log('Starting migration for Zones, Buildings, Floors, Rooms...');

    // Create Tables
    await db.query(`
      CREATE TABLE IF NOT EXISTS zones (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        is_active TINYINT(1) DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);
    // Add is_active if missing (idempotent)
    await db.query(`ALTER TABLE zones ADD COLUMN IF NOT EXISTS is_active TINYINT(1) DEFAULT 1`);
    console.log('✅ zones table created');

    await db.query(`
      CREATE TABLE IF NOT EXISTS buildings (
        id INT AUTO_INCREMENT PRIMARY KEY,
        zone_id INT,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        floors INT DEFAULT 0,
        is_active TINYINT(1) DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (zone_id) REFERENCES zones(id) ON DELETE SET NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);
    await db.query(`ALTER TABLE buildings ADD COLUMN IF NOT EXISTS is_active TINYINT(1) DEFAULT 1`);
    console.log('✅ buildings table created');

    await db.query(`
      CREATE TABLE IF NOT EXISTS floors (
        id INT AUTO_INCREMENT PRIMARY KEY,
        building_id INT,
        name VARCHAR(255) NOT NULL,
        level INT DEFAULT 0,
        is_active TINYINT(1) DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (building_id) REFERENCES buildings(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);
    await db.query(`ALTER TABLE floors ADD COLUMN IF NOT EXISTS is_active TINYINT(1) DEFAULT 1`);
    console.log('✅ floors table created');

    await db.query(`
      CREATE TABLE IF NOT EXISTS rooms (
        id INT AUTO_INCREMENT PRIMARY KEY,
        floor_id INT,
        name VARCHAR(255) NOT NULL,
        capacity INT DEFAULT 0,
        is_active TINYINT(1) DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (floor_id) REFERENCES floors(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);
    await db.query(`ALTER TABLE rooms ADD COLUMN IF NOT EXISTS is_active TINYINT(1) DEFAULT 1`);
    console.log('✅ rooms table created');

    // Add Menu Item for "Manage Zones"
    const [menuExists] = await db.query('SELECT id FROM menu_items WHERE path = "/zones"');
    let menuId;
    if (menuExists.length === 0) {
      const [result] = await db.query(`
        INSERT INTO menu_items (name, path, icon, parent_id, sort_order, component_name)
        VALUES ('Manage Zones', '/zones', 'fa-map-marker-alt', NULL, 15, 'ManageZones')
      `);
      menuId = result.insertId;
      console.log('✅ "Manage Zones" menu item added with ID', menuId);
    } else {
      menuId = menuExists[0].id;
      console.log('ℹ️ "Manage Zones" menu already exists with ID', menuId);
    }

    // Assign to Admin role (Role ID: 1 usually, we can check or apply to all admins)
    const [roles] = await db.query('SELECT role_id FROM roles WHERE role_name IN ("Admin", "Super Admin")');
    for (const role of roles) {
      const [permExists] = await db.query('SELECT id FROM role_permissions WHERE role_id = ? AND menu_item_id = ?', [role.role_id, menuId]);
      if (permExists.length === 0) {
        await db.query(`
          INSERT INTO role_permissions (role_id, menu_item_id, can_view, can_create, can_edit, can_delete, can_approve, can_export)
          VALUES (?, ?, 1, 1, 1, 1, 0, 0)
        `, [role.role_id, menuId]);
        console.log(`✅ Permission assigned to role ${role.role_id}`);
      }
    }

    // Insert Default Data to test the UI (Building A, etc)
    const [existingZones] = await db.query('SELECT id FROM zones');
    if (existingZones.length === 0) {
      const [z1] = await db.query("INSERT INTO zones (name, description) VALUES ('Technology Zone', 'Main tech area')");
      await db.query(`
        INSERT INTO buildings (zone_id, name, description, floors) 
        VALUES 
        (${z1.insertId}, 'Building A', 'Main Technology Hub', 12),
        (${z1.insertId}, 'Building B', 'Innovation Center', 8),
        (${z1.insertId}, 'Building C', 'Startup Incubator', 6),
        (${z1.insertId}, 'Building D', 'Research & Development', 10)
      `);
      console.log('✅ Dummy zones and buildings inserted');
    }

    console.log('Migration complete!');
  } catch (err) {
    console.error('Migration failed:', err);
  }
}

module.exports = migrate;
