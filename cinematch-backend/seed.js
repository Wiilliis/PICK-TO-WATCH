require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function seedMovies() {
  const jsonPath = path.join(__dirname, 'movies.json');
  const rawData = fs.readFileSync(jsonPath, 'utf-8');
  const movies = JSON.parse(rawData);

  for (const movie of movies) {
    await pool.query(
      `INSERT INTO movies (id, title, year, duration, genres, rating, poster_url)
       VALUES ($1, $2, $3, $4, $5::jsonb, $6, $7)
       ON CONFLICT (id) DO UPDATE SET
         title = EXCLUDED.title,
         year = EXCLUDED.year,
         duration = EXCLUDED.duration,
         genres = EXCLUDED.genres,
         rating = EXCLUDED.rating,
         poster_url = EXCLUDED.poster_url`,
      [
        Number(movie.id),
        movie.title,
        Number(movie.year),
        movie.duration,
        JSON.stringify(movie.genres || []),
        Number(movie.rating),
        movie.posterUrl
      ]
    );
  }

  console.log(`Hotovo! Nahraných alebo aktualizovaných filmov: ${movies.length}`);
  await pool.end();
}

seedMovies().catch((err) => {
  console.error('Chyba pri nahrávaní dát:', err);
  pool.end();
});