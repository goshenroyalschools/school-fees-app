// Run with: npm run create-admin
// Prompts for an email and password, then inserts an admin row with a hashed password.
// This is intentionally NOT exposed as a public API route.

const readline = require('readline');
const bcrypt = require('bcrypt');
const pool = require('./pool');

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

function ask(question) {
  return new Promise((resolve) => rl.question(question, resolve));
}

async function main() {
  const email = await ask('Admin email: ');
  const password = await ask('Admin password: ');
  rl.close();

  const hash = await bcrypt.hash(password, 10);

  try {
    await pool.query(
      'INSERT INTO admins (email, password_hash) VALUES ($1, $2) ON CONFLICT (email) DO UPDATE SET password_hash = $2',
      [email, hash]
    );
    console.log(`Admin account ready for ${email}`);
  } catch (err) {
    console.error('Failed to create admin:', err.message);
  } finally {
    await pool.end();
  }
}

main();
