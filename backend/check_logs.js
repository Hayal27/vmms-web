const db = require('./models/db');

async function checkActivities() {
  const tenantId = 9;
  const query = 'SELECT * FROM tenant_activity_logs WHERE tenant_id = ?';
  try {
    const [results] = await db.execute(query, [tenantId]);
    console.log('--- Activity Logs for Tenant 9 ---');
    console.log(JSON.stringify(results, null, 2));
    
    const [total] = await db.execute('SELECT COUNT(*) as total FROM tenant_activity_logs');
    console.log('Total logs in system:', total[0].total);
    
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

checkActivities();
