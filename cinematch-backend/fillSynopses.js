// fillSynopses.js – doplní chýbajúce popisy filmov (stĺpec synopsis)
// do tabuľky movies priamo z TMDB (search/movie vracia aj `overview`).
//
// Použitie:  node fillSynopses.js
// Skript je idempotentný – sťahuje IBA filmy, ktoré ešte nemajú vyplnený popis.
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

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const norm = (s) => String(s ?? '').trim().toLowerCase();

// Vyhľadá film na TMDB podľa názvu (a roka) a vráti jeho overview.
// Preferuje presnú zhodu názvu + rok, inak zhodu roka, inak prvý výsledok.
async function searchOverview(title, year) {
  const makeUrl = (withYear) => {
    const params = new URLSearchParams({
      api_key: apiKey,
      query: title,
      include_adult: 'false',
    });
    if (withYear && year) params.set('year', String(year));
    return `https://api.themoviedb.org/3/search/movie?${params.toString()}`;
  };

  let results = [];
  for (const withYear of [true, false]) {
    const res = await fetch(makeUrl(withYear));
    if (!res.ok) {
      throw new Error(`TMDB HTTP ${res.status} ${res.statusText}`);
    }
    const data = await res.json();
    results = Array.isArray(data.results) ? data.results : [];
    if (results.length > 0 || !year) break;
  }

  if (results.length === 0) return null;

  const yearStr = year ? String(year) : null;
  const sameYear = (m) =>
    yearStr && String(m.release_date || '').slice(0, 4) === yearStr;

  const chosen =
    results.find((m) => norm(m.title) === norm(title) && sameYear(m)) ||
    results.find((m) => sameYear(m)) ||
    results[0];

  const overview = typeof chosen.overview === 'string' ? chosen.overview.trim() : '';
  return overview || null;
}

(async () => {
  try {
    // Stĺpec musí existovať ešte pred dopĺňaním.
    await pool.query('ALTER TABLE movies ADD COLUMN IF NOT EXISTS synopsis text');

    const { rows } = await pool.query(
      `SELECT id, title, year
       FROM movies
       WHERE synopsis IS NULL OR btrim(synopsis) = ''
       ORDER BY id`
    );
    console.log(`Filmov bez popisu: ${rows.length}`);

    let updated = 0;
    let notFound = 0;

    for (const movie of rows) {
      try {
        const overview = await searchOverview(movie.title, movie.year);
        if (overview) {
          await pool.query('UPDATE movies SET synopsis = $1 WHERE id = $2', [
            overview,
            movie.id,
          ]);
          updated++;
        } else {
          notFound++;
        }
      } catch (err) {
        console.warn(`[CHYBA] #${movie.id} ${movie.title}: ${err.message}`);
      }

      const done = updated + notFound;
      if (done % 25 === 0) {
        console.log(`Priebežne: ${done}/${rows.length} (doplnených ${updated})`);
      }
      // Pauza kvôli rate limitom TMDB (~8 požiadaviek/s).
      await sleep(120);
    }

    const stats = await pool.query(
      'SELECT count(*)::int AS total, count(synopsis)::int AS with_synopsis FROM movies'
    );
    console.log(`Hotovo. Doplnených: ${updated}, bez nájdeného popisu: ${notFound}.`);
    console.log(
      `DB stav: ${stats.rows[0].with_synopsis}/${stats.rows[0].total} filmov má popis.`
    );
  } catch (err) {
    console.error('Chyba pri dopĺňaní popisov:', err);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
})();
