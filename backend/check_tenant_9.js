const db = require('./models/db');

async function checkTenant() {
  try {
    const [tenants] = await db.execute('SELECT id, name, deleted_at FROM tenants WHERE id = 9');
    console.log('Tenant 9 info:', JSON.stringify(tenants, null, 2));
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

checkTenant();
