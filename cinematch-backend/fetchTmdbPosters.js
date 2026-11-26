require('dotenv').config();
const { Pool } = require('pg');

const apiKey = process.env.TMDB_API_KEY;
if (!apiKey) {
  console.error('Chýba TMDB_API_KEY v .env súbore.');
  process.exit(1);
}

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

const TMDB_IMAGE_BASE = 'https://image.tmdb.org/t/p/w500';

async function findPosterOnTmdb(title, year) {
  const params = new URLSearchParams({
    api_key: apiKey,
    query: title,
    include_adult: 'false',
  });

  if (year) {
    params.set('year', String(year));
  }

  let res = await fetch(`https://api.themoviedb.org/3/search/movie?${params.toString()}`);
  if (!res.ok) {
    throw new Error(`TMDB HTTP ${res.status} pri filme "${title}"`);
  }

  let data = await res.json();
  let results = Array.isArray(data.results) ? data.results : [];

  // Ak s rokom nič nenašiel, skús ešte vyhľadanie bez roka
  if (results.length === 0 && year) {
    const fallbackParams = new URLSearchParams({
      api_key: apiKey,
      query: title,
      include_adult: 'false',
    });
    res = await fetch(`https://api.themoviedb.org/3/search/movie?${fallbackParams.toString()}`);
    if (res.ok) {
      data = await res.json();
      results = Array.isArray(data.results) ? data.results : [];
    }
  }

  const withPoster = results.find((m) => Boolean(m.poster_path));
  return withPoster ? `${TMDB_IMAGE_BASE}${withPoster.poster_path}` : null;
}

async function run() {
  try {
    const { rows } = await pool.query(
      'SELECT id, title, year, poster_url FROM movies ORDER BY id'
    );

    let updated = 0;
    let skipped = 0;

    for (const movie of rows) {
      const posterUrl = await findPosterOnTmdb(movie.title, movie.year);

      if (posterUrl) {
        await pool.query('UPDATE movies SET poster_url = $1 WHERE id = $2', [
          posterUrl,
          movie.id,
        ]);
        updated++;
        console.log(`[OK] #${movie.id} ${movie.title} -> ${posterUrl}`);
      } else {
        skipped++;
        console.log(`[BEZ ZMENY] #${movie.id} ${movie.title}`);
      }

      // Krátka pauza kvôli rate limitom TMDB
      await new Promise((r) => setTimeout(r, 120));
    }

    console.log(`Hotovo. Aktualizovaných: ${updated}, ponechaných: ${skipped}`);
  } catch (err) {
    console.error('Chyba pri sťahovaní plagátov z TMDB:', err);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

run();