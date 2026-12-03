const db = require('./models/db');
async function check() {
  const [cols] = await db.query('SHOW COLUMNS FROM menu_items');
  console.log("Columns:", cols.map(c => c.Field));
  process.exit(0);
}
check();
