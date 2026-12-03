const con = require('./models/db');

async function listMenus() {
  try {
    const [rows] = await con.execute('SELECT id, name, path FROM menu_items');
    console.table(rows);
  } catch (e) {
    console.error(e);
  } finally {
    process.exit(0);
  }
}

listMenus();
