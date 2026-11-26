require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL?.includes('localhost')
    ? false
    : { rejectUnauthorized: false },
});

const TMDB_API_KEY = process.env.TMDB_API_KEY;

async function findPoster(title, year) {
  const params = new URLSearchParams({
    api_key: TMDB_API_KEY,
    query: title,
    language: 'en-US',
  });
  if (year) params.set('year', String(year));

  const res = await fetch(`https://api.themoviedb.org/3/search/movie?${params}`);
  if (!res.ok) return null;

  const data = await res.json();
  const hit = data.results?.[0];
  if (!hit?.poster_path) return null;

  return `https://image.tmdb.org/t/p/w500${hit.poster_path}`;
}

async function run() {
  if (!TMDB_API_KEY) {
    console.error('Chýba TMDB_API_KEY v .env súbore!');
    process.exit(1);
  }

  const { rows } = await pool.query(
    `SELECT id, title, year FROM movies WHERE id BETWEEN 1 AND 100 ORDER BY id`
  );

  console.log(`Hľadám plagáty pre ${rows.length} filmov...`);

  for (const movie of rows) {
    const posterUrl = await findPoster(movie.title, movie.year);
    if (posterUrl) {
      await pool.query(`UPDATE movies SET poster_url = $1 WHERE id = $2`, [
        posterUrl,
        movie.id,
      ]);
      console.log(`[OK] #${movie.id} ${movie.title} -> ${posterUrl}`);
    } else {
      console.log(`[NENAŠLO SA] #${movie.id} ${movie.title} (${movie.year})`);
    }
    await new Promise((r) => setTimeout(r, 120));
  }

  await pool.end();
  console.log('Hotovo.');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});