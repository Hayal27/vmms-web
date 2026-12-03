const db = require('./backend/models/db'); 
async function check() { 
  try { 
    const [tables] = await db.execute('SHOW TABLES LIKE "tenant_activity_logs"'); 
    console.log('Table "tenant_activity_logs" exists:', tables.length > 0); 
    if (tables.length > 0) {
      const [rows] = await db.execute('SELECT COUNT(*) as count FROM tenant_activity_logs'); 
      console.log('Log count:', rows[0].count); 
    }
  } catch (e) { 
    console.error('Database Check Error:', e.message); 
  } finally {
    process.exit(0);
  }
} 
check();
