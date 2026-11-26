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

// Normalizácia názvu (malé písmená, bez zbytočných medzier)
function normalizeTitle(title = '') {
  return title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

// Priame URL podľa názvu filmu – sem môžeš dopĺňať ďalšie filmy
const POSTERS_BY_TITLE = {
  'interstellar':
    'https://upload.wikimedia.org/wikipedia/en/b/bc/Interstellar_film_poster.jpg',
  'the dark knight':
    'https://upload.wikimedia.org/wikipedia/en/1/1c/The_Dark_Knight_%282008_film%29.jpg',
  'inception':
    'https://upload.wikimedia.org/wikipedia/en/2/2e/Inception_%28film%29.jpg',
  'the matrix':
    'https://upload.wikimedia.org/wikipedia/en/c/c1/The_Matrix_Poster.jpg',
  'dune part two':
    'https://upload.wikimedia.org/wikipedia/en/5/52/Dune_Part_Two_poster.jpg',
  'blade runner 2049':
    'https://upload.wikimedia.org/wikipedia/en/9/9b/Blade_Runner_2049_poster.png',
  'oppenheimer':
    'https://upload.wikimedia.org/wikipedia/en/4/4a/Oppenheimer_%28film%29.jpg',
  'mad max fury road':
    'https://upload.wikimedia.org/wikipedia/en/6/6e/Mad_Max_Fury_Road.jpg',
};

// Záložné hľadanie plagátu z anglickej Wikipédie (hľadá v názve slovo "poster")
async function searchPosterFallback(title, year) {
  const queries = [
    year ? `${title} ${year} film poster` : `${title} film poster`,
    `${title} poster`,
  ];

  for (const q of queries) {
    try {
      const apiUrl =
        'https://en.wikipedia.org/w/api.php?' +
        new URLSearchParams({
          action: 'query',
          format: 'json',
          origin: '*',
          list: 'search',
          srnamespace: '6', // File: priestor
          srsearch: q,
          srlimit: '5',
        }).toString();

      const res = await fetch(apiUrl, {
        headers: { 'User-Agent': 'CinematchApp/1.0' },
      });
      if (!res.ok) continue;

      const data = await res.json();
      const hits = data?.query?.search || [];

      const posterHit = hits.find((item) =>
        /poster/i.test(item.title || '') &&
        !/portrait|actor|director|cast|photo/i.test(item.title || '')
      );

      if (!posterHit) continue;

      const infoUrl =
        'https://en.wikipedia.org/w/api.php?' +
        new URLSearchParams({
          action: 'query',
          format: 'json',
          origin: '*',
          titles: posterHit.title,
          prop: 'imageinfo',
          iiprop: 'url',
        }).toString();

      const infoRes = await fetch(infoUrl, {
        headers: { 'User-Agent': 'CinematchApp/1.0' },
      });
      if (!infoRes.ok) continue;

      const infoData = await infoRes.json();
      const pages = infoData?.query?.pages ? Object.values(infoData.query.pages) : [];
      const imgUrl = pages[0]?.imageinfo?.[0]?.url;

      if (imgUrl && /^https?:\/\//i.test(imgUrl)) {
        return imgUrl;
      }
    } catch (_) {
      // skúsi ďalší výraz
    }
  }

  return null;
}

async function run() {
  try {
    const { rows } = await pool.query(
      `SELECT id, title, year, poster_url FROM movies ORDER BY id`
    );

    let fromMap = 0;
    let fromSearch = 0;
    let kept = 0;

    for (const movie of rows) {
      const key = normalizeTitle(movie.title);

      if (POSTERS_BY_TITLE[key]) {
        await pool.query(`UPDATE movies SET poster_url = $1 WHERE id = $2`, [
          POSTERS_BY_TITLE[key],
          movie.id,
        ]);
        fromMap++;
        console.log(`[ZOZNAM] #${movie.id} ${movie.title} -> OK`);
        continue;
      }

      const foundUrl = await searchPosterFallback(movie.title, movie.year);
      if (foundUrl) {
        await pool.query(`UPDATE movies SET poster_url = $1 WHERE id = $2`, [
          foundUrl,
          movie.id,
        ]);
        fromSearch++;
        console.log(`[HĽADANIE] #${movie.id} ${movie.title} -> ${foundUrl}`);
      } else {
        kept++;
        console.log(`[BEZ ZMENY] #${movie.id} ${movie.title}`);
      }

      await new Promise((r) => setTimeout(r, 150));
    }

    console.log(
      `Hotovo. Zo zoznamu: ${fromMap}, z vyhľadávania: ${fromSearch}, ponechaných: ${kept}`
    );
  } catch (err) {
    console.error('Chyba:', err);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

run();