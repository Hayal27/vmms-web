const db = require('./models/db');

async function checkUserAssignment() {
  const userId = 20;
  const tenantId = 9;
  try {
    const [assignments] = await db.execute('SELECT * FROM tenant_users WHERE user_id = ?', [userId]);
    console.log('--- Assignments for User 20 ---');
    console.log(JSON.stringify(assignments, null, 2));
    
    const [allTenants] = await db.execute('SELECT id, name FROM tenants');
    console.log('--- All Tenants ---');
    console.log(JSON.stringify(allTenants, null, 2));
    
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

checkUserAssignment();
