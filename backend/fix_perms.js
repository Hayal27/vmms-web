const con = require('./models/db');

async function fixPermissions() {
  try {
    const [rows] = await con.execute('SELECT id FROM menu_items WHERE path = "/"');
    if (rows.length > 0) {
      const menuId = rows[0].id;
      await con.execute('INSERT INTO role_permissions (role_id, menu_item_id, can_view) VALUES (4, ?, 1) ON DUPLICATE KEY UPDATE can_view = 1', [menuId]);
      console.log('Permission added for role 4 on root path /');
    } else {
      console.log('Menu item for / not found');
    }
  } catch (e) {
    console.error(e);
  } finally {
    process.exit(0);
  }
}

fixPermissions();
