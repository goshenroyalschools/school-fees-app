// Run with: npm run init-db
// Reads schema.sql and executes it against the configured DATABASE_URL

const fs = require('fs');
const path = require('path');
const pool = require('./pool');

async function init() {
  const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  try {
    await pool.query(schema);
    console.log('Database schema created successfully.');
  } catch (err) {
    console.error('Failed to initialize database:', err.message);
  } finally {
    await pool.end();
  }
}

init();
