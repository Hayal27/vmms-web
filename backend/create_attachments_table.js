const pool = require('./models/db');

async function createTable() {
  try {
    const query = `
      CREATE TABLE IF NOT EXISTS material_attachments (
        id INT AUTO_INCREMENT PRIMARY KEY,
        material_id VARCHAR(36) NOT NULL,
        file_name VARCHAR(255) NOT NULL,
        file_type VARCHAR(50) NOT NULL,
        file_path VARCHAR(500) NOT NULL,
        file_size INT NOT NULL,
        mime_type VARCHAR(100) NOT NULL,
        uploaded_by INT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_material_id (material_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `;
    console.log('Executing table creation query...');
    await pool.execute(query);
    console.log('Table material_attachments created successfully.');
  } catch (err) {
    console.error('Failed to create table:', err);
  }
}

module.exports = createTable;
