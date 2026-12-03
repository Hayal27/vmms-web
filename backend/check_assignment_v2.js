const db = require('./models/db');

async function checkUserAssignment() {
  const userId = 20;
  const tenantId = 9;
  try {
    const [assignments] = await db.execute('SELECT * FROM tenant_users WHERE user_id = ? AND tenant_id = ?', [userId, tenantId]);
    console.log('Assignment count for user 20 and tenant 9:', assignments.length);
    if (assignments.length > 0) {
      console.log('Assignment details:');
      console.log('Role:', assignments[0].tenant_role);
      console.log('Status:', assignments[0].status);
      console.log('Deleted At:', assignments[0].deleted_at);
    }
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

checkUserAssignment();
