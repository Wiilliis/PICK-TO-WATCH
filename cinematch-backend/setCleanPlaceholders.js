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
    const { rows } = await pool.query(
      `SELECT id, title FROM movies WHERE id BETWEEN 1 AND 100 ORDER BY id`
    );

    for (const movie of rows) {
      const safeText = encodeURIComponent(movie.title || `Movie ${movie.id}`);
      const posterUrl = `https://placehold.co/500x750/181824/ffffff?text=${safeText}`;

      await pool.query(
        `UPDATE movies SET poster_url = $1 WHERE id = $2`,
        [posterUrl, movie.id]
      );
    }

    console.log(`Aktualizovaných filmov: ${rows.length}`);
  } catch (err) {
    console.error('Chyba pri aktualizácii:', err);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

run();