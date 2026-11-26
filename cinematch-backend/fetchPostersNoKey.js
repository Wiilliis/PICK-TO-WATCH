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

async function findWikipediaImage(title, year) {
  const queries = [
    year ? `${title} (${year} film) poster` : `${title} film poster`,
    year ? `${title} (${year} film)` : `${title} film`,
    title,
  ];

  for (const q of queries) {
    try {
      const url =
        'https://en.wikipedia.org/w/api.php?' +
        new URLSearchParams({
          action: 'query',
          format: 'json',
          origin: '*',
          generator: 'search',
          gsrsearch: q,
          gsrlimit: '3',
          prop: 'pageimages',
          piprop: 'original|thumbnail',
          pithumbsize: '500',
        }).toString();

      const res = await fetch(url, {
        headers: {
          'User-Agent': 'CinematchApp/1.0 (contact@example.com)',
        },
      });
      if (!res.ok) continue;

      const data = await res.json();
      const pages = data?.query?.pages ? Object.values(data.query.pages) : [];

      for (const page of pages) {
        const img = page?.thumbnail?.source || page?.original?.source;
        if (img && /^https?:\/\//i.test(img)) {
          return img;
        }
      }
    } catch (_) {
      // skúsi ďalší dopyt
    }
  }

  return null;
}

async function run() {
  try {
    const { rows } = await pool.query(
      `SELECT id, title, year FROM movies WHERE id BETWEEN 1 AND 100 ORDER BY id`
    );

    let updated = 0;
    let skipped = 0;

    for (const movie of rows) {
      const posterUrl = await findWikipediaImage(movie.title, movie.year);

      if (posterUrl) {
        await pool.query(`UPDATE movies SET poster_url = $1 WHERE id = $2`, [
          posterUrl,
          movie.id,
        ]);
        updated++;
        console.log(`[OK] #${movie.id} ${movie.title} -> ${posterUrl}`);
      } else {
        skipped++;
        console.log(`[NECHÁVAM PLACEHOLDER] #${movie.id} ${movie.title}`);
      }

      await new Promise((r) => setTimeout(r, 150));
    }

    console.log(`Hotovo. Aktualizovaných: ${updated}, ponechaných placeholderov: ${skipped}`);
  } catch (err) {
    console.error('Chyba pri aktualizácii plagátov:', err);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

run();