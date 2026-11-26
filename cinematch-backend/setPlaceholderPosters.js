require('dotenv').config();
const { Pool } = require('pg');

if (!process.env.DATABASE_URL) {
  console.error('Chýba DATABASE_URL v .env súbore.');
  process.exit(1);
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL.includes('localhost')
    ? false
    : { rejectUnauthorized: false },
});

async function run() {
  try {
    const res = await pool.query(`
      UPDATE movies
      SET poster_url = 'https://placehold.co/500x750/181824/ffffff?text=' || replace(title, ' ', '+')
      WHERE id BETWEEN 1 AND 100
      RETURNING id, title, poster_url
    `);

    console.log(`Aktualizovaných filmov: ${res.rowCount}`);
  } catch (err) {
    console.error('Chyba pri aktualizácii poster_url:', err);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

run();