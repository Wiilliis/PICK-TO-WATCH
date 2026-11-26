require('dotenv').config();
const { Pool } = require('pg');

const TMDB_API_KEY = process.env.TMDB_API_KEY;
const DATABASE_URL = process.env.DATABASE_URL;

if (!TMDB_API_KEY) {
  console.error('Chýba TMDB_API_KEY v .env súbore.');
  process.exit(1);
}

if (!DATABASE_URL) {
  console.error('Chýba DATABASE_URL v .env súbore.');
  process.exit(1);
}

const pool = new Pool({
  connectionString: DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

// Mapovanie TMDB genre_ids na názvy žánrov v štýle existujúcich záznamov
const GENRE_MAP = {
  28: 'Akčný',
  12: 'Dobrodružný',
  16: 'Animovaný',
  35: 'Comedy',
  80: 'Crime',
  99: 'Documentary',
  18: 'Drama',
  10751: 'Family',
  14: 'Fantasy',
  36: 'History',
  27: 'Horror',
  10402: 'Music',
  9648: 'Mystery',
  10749: 'Romance',
  878: 'Sci-Fi',
  10770: 'TV Movie',
  53: 'Thriller',
  10752: 'War',
  37: 'Western',
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchDiscoverPage(page) {
  const url =
    `https://api.themoviedb.org/3/discover/movie` +
    `?api_key=${encodeURIComponent(TMDB_API_KEY)}` +
    `&language=en-US` +
    `&sort_by=popularity.desc` +
    `&vote_count.gte=50` +
    `&include_adult=false` +
    `&page=${page}`;

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`TMDB discover chyba na strane ${page}: ${res.status} ${res.statusText}`);
  }
  return res.json();
}

async function fetchMovieDetails(tmdbId) {
  const url =
    `https://api.themoviedb.org/3/movie/${tmdbId}` +
    `?api_key=${encodeURIComponent(TMDB_API_KEY)}` +
    `&language=en-US`;

  const res = await fetch(url);
  if (!res.ok) {
    return null;
  }
  return res.json();
}

function buildGenresJson(genreIds = []) {
  const mapped = genreIds
    .map((id) => GENRE_MAP[id])
    .filter(Boolean);
  return JSON.stringify(mapped.length > 0 ? mapped : ['Drama']);
}

async function run() {
  const TARGET_TOTAL = 1000;
  const MAX_PAGES = 100;

  try {
    const countRes = await pool.query('SELECT COUNT(*)::int AS count FROM movies');
    let currentCount = countRes.rows[0].count;
    console.log(`Aktuálny počet filmov v tabuľke movies: ${currentCount}`);

    if (currentCount >= TARGET_TOTAL) {
      console.log(`V databáze už je ${currentCount} filmov (cieľ ${TARGET_TOTAL} je splnený).`);
      return;
    }

    const maxIdRes = await pool.query('SELECT COALESCE(MAX(id), 0)::int AS max_id FROM movies');
    let nextId = maxIdRes.rows[0].max_id + 1;

    const existingRes = await pool.query('SELECT id, title, year FROM movies');
    const existingKeys = new Set(
      existingRes.rows.map((r) => `${String(r.title).trim().toLowerCase()}__${r.year ?? ''}`)
    );

    let newlyInserted = 0;

    for (let page = 1; page <= MAX_PAGES; page++) {
      if (currentCount >= TARGET_TOTAL) break;

      const data = await fetchDiscoverPage(page);
      const movies = Array.isArray(data.results) ? data.results : [];
      if (movies.length === 0) break;

      for (const movie of movies) {
        if (currentCount >= TARGET_TOTAL) break;
        if (!movie.poster_path) continue;

        const title = (movie.title || movie.original_title || '').trim();
        if (!title) continue;

        const year = movie.release_date ? Number(movie.release_date.slice(0, 4)) : null;
        const key = `${title.toLowerCase()}__${year ?? ''}`;

        if (existingKeys.has(key)) {
          continue;
        }

        const details = await fetchMovieDetails(movie.id);
        const runtimeMinutes =
          details && typeof details.runtime === 'number' && details.runtime > 0
            ? details.runtime
            : 110;
        const duration = `${runtimeMinutes} min`;

        const rating =
          typeof movie.vote_average === 'number'
            ? Number(movie.vote_average.toFixed(1))
            : null;

        const genresJson = buildGenresJson(movie.genre_ids);
        const posterUrl = `https://image.tmdb.org/t/p/w500${movie.poster_path}`;

        // Popis filmu (overview) – discover aj details ho obsahujú.
        const synopsis =
          (typeof movie.overview === 'string' && movie.overview.trim()) ||
          (details && typeof details.overview === 'string' && details.overview.trim()) ||
          null;

        await pool.query(
          `INSERT INTO movies (id, title, year, duration, genres, rating, synopsis, poster_url)
           VALUES ($1, $2, $3, $4, $5::jsonb, $6, $7, $8)`,
          [nextId++, title, year, duration, genresJson, rating, synopsis, posterUrl]
        );

        existingKeys.add(key);
        currentCount++;
        newlyInserted++;

        if (newlyInserted % 25 === 0 || currentCount === TARGET_TOTAL) {
          console.log(`Pridaných nových filmov: ${newlyInserted} | Spolu v DB: ${currentCount}/${TARGET_TOTAL}`);
        }

        await sleep(60);
      }

      await sleep(120);
    }

    const finalRes = await pool.query('SELECT COUNT(*)::int AS count FROM movies');
    console.log(`Hotovo! Novo pridané filmy: ${newlyInserted}. Celkový počet v DB: ${finalRes.rows[0].count}`);
  } catch (err) {
    console.error('Chyba pri importe filmov:', err);
  } finally {
    await pool.end();
  }
}

run();