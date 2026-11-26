require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

// ---------- pomocné funkcie ----------

function clampCapacity(value) {
  return Math.max(2, Math.min(8, Number(value) || 3));
}

function normalizeMatchRule(value) {
  return value === 'all' ? 'all' : 'any2';
}

function computeRequiredVotes(matchRule, members) {
  return matchRule === 'all' ? members : Math.min(2, members);
}

// Vypočíta pole matches z hlasov: [{ movieId, likesCount, isMatch, isNearMatch }]
// Zahrnieme len filmy s aspoň jedným „like“ (pass-only filmy nie sú zhoda).
function computeMatches(votes, requiredVotes) {
  const matches = [];
  for (const [movieId, memberVotes] of Object.entries(votes || {})) {
    const likesCount = Object.values(memberVotes || {}).filter(
      (v) => v === 'like'
    ).length;
    if (likesCount <= 0) continue;
    const isMatch = likesCount >= requiredVotes;
    matches.push({
      movieId: String(movieId),
      likesCount,
      isMatch,
      isNearMatch: !isMatch,
    });
  }
  return matches;
}

// Prevedie DB riadok izby na tvar očakávaný frontendom (roomStore.setRoomState)
function toRoomDto(row, memberId) {
  const capacity = clampCapacity(row.capacity);
  const membersList = Array.isArray(row.members_list) ? row.members_list : [];
  const members = Math.max(
    1,
    Math.min(capacity, membersList.length || Number(row.members) || 1)
  );
  const matchRule = normalizeMatchRule(row.match_rule);
  const requiredVotes = computeRequiredVotes(matchRule, members);
  const votes =
    row.votes && typeof row.votes === 'object' && !Array.isArray(row.votes)
      ? row.votes
      : {};

  const myVotes = {};
  if (memberId) {
    for (const [movieId, memberVotes] of Object.entries(votes)) {
      const v = memberVotes && memberVotes[memberId];
      if (v === 'like' || v === 'pass') myVotes[String(movieId)] = v;
    }
  }

  return {
    code: row.code,
    capacity,
    members,
    platforms: Array.isArray(row.platforms) ? row.platforms : [],
    isMatchStarted: Boolean(row.is_match_started),
    matchRule,
    requiredVotes,
    matches: computeMatches(votes, requiredVotes),
    myVotes,
    updatedAt: row.updated_at ? new Date(row.updated_at).getTime() : Date.now(),
  };
}

async function getRoomRow(code) {
  const r = await pool.query('SELECT * FROM rooms WHERE code = $1', [code]);
  return r.rows[0] || null;
}

// Pridá člena do izby, ak tam ešte nie je a je voľné miesto.
// Vráti aktuálny riadok izby (aj keby sa nepodarilo pridať).
async function addMemberIfPossible(code, memberId) {
  if (!memberId) return null;
  const row = await getRoomRow(code);
  if (!row) return null;

  const list = Array.isArray(row.members_list) ? row.members_list : [];
  if (list.includes(memberId)) return row;

  const capacity = clampCapacity(row.capacity);
  if (list.length >= capacity) return row; // izba plná – nepridávaj

  const next = [...list, memberId];
  const updated = await pool.query(
    `UPDATE rooms
     SET members_list = $1::jsonb, members = $2, updated_at = now()
     WHERE code = $3
     RETURNING *`,
    [JSON.stringify(next), next.length, code]
  );
  return updated.rows[0] || row;
}

async function generateUniqueCode() {
  for (let i = 0; i < 20; i += 1) {
    const code = `PICK-${Math.floor(1000 + Math.random() * 9000)}`;
    const existing = await getRoomRow(code);
    if (!existing) return code;
  }
  return `PICK-${Date.now().toString(36).toUpperCase()}`;
}

// ---------- zdravie + filmy ----------

app.get('/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', database: 'connected' });
  } catch (err) {
    console.error('Chyba pri kontrole databázy:', err);
    res.status(500).json({ status: 'error', message: 'Databáza nie je dostupná' });
  }
});

// Získanie všetkých filmov (vrátane camelCase aliasu posterUrl pre kompatibilitu s appkou)
app.get('/api/movies', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        id,
        title,
        year,
        duration,
        genres,
        rating,
        synopsis,
        poster_url,
        poster_url AS "posterUrl"
      FROM movies
      ORDER BY id ASC
    `);
    res.json(result.rows);
  } catch (err) {
    console.error('Chyba pri načítaní filmov:', err);
    res.status(500).json({ error: 'Nepodarilo sa načítať filmy z databázy' });
  }
});

// Získanie jedného filmu podľa ID
app.get('/api/movies/:id', async (req, res) => {
  const movieId = Number(req.params.id);
  if (!Number.isInteger(movieId)) {
    return res.status(400).json({ error: 'Neplatné ID filmu' });
  }

  try {
    const result = await pool.query(
      `
      SELECT
        id,
        title,
        year,
        duration,
        genres,
        rating,
        synopsis,
        poster_url,
        poster_url AS "posterUrl"
      FROM movies
      WHERE id = $1
      `,
      [movieId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Film sa nenašiel' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error('Chyba pri načítaní filmu:', err);
    res.status(500).json({ error: 'Nepodarilo sa načítať film' });
  }
});

// ---------- izby (skupinové hlasovanie) ----------

// GET /api/rooms/:code?memberId=... – stav izby (404 ak neexistuje)
app.get('/api/rooms/:code', async (req, res) => {
  const code = String(req.params.code || '').trim().toUpperCase();
  const memberId = req.query.memberId ? String(req.query.memberId) : null;

  try {
    let row = await getRoomRow(code);
    if (!row) {
      return res.status(404).json({ error: `Izba „${code}“ neexistuje.` });
    }
    if (memberId) {
      row = (await addMemberIfPossible(code, memberId)) || row;
    }
    res.json(toRoomDto(row, memberId));
  } catch (err) {
    console.error('Chyba pri načítaní izby:', err);
    res.status(500).json({ error: 'Nepodarilo sa načítať izbu' });
  }
});

// POST /api/rooms – vytvorenie izby (alebo pripojenie k existujúcej s rovnakým kódom)
app.post('/api/rooms', async (req, res) => {
  const body = req.body || {};
  const memberId = body.memberId ? String(body.memberId) : null;
  let code = body.code ? String(body.code).trim().toUpperCase() : null;
  const capacity = clampCapacity(body.capacity);
  const platforms = Array.isArray(body.platforms)
    ? body.platforms
    : ['netflix', 'hbo'];
  const matchRule = normalizeMatchRule(body.matchRule);

  try {
    if (!code) {
      code = await generateUniqueCode();
    }

    let row = await getRoomRow(code);
    if (!row) {
      const membersList = memberId ? [memberId] : [];
      try {
        const inserted = await pool.query(
          `INSERT INTO rooms
             (code, capacity, members, platforms, is_match_started, match_rule, members_list, votes)
           VALUES ($1, $2, $3, $4::jsonb, false, $5, $6::jsonb, '{}'::jsonb)
           RETURNING *`,
          [
            code,
            capacity,
            Math.max(1, membersList.length),
            JSON.stringify(platforms),
            matchRule,
            JSON.stringify(membersList),
          ]
        );
        row = inserted.rows[0];
      } catch (insertErr) {
        if (insertErr.code !== '23505') throw insertErr; // iná ako unique violation
        row = await getRoomRow(code); // medzitým ju niekto vytvoril
      }
    }

    row = (await addMemberIfPossible(code, memberId)) || row;
    if (!row) {
      return res.status(500).json({ error: 'Nepodarilo sa vytvoriť izbu' });
    }
    res.json(toRoomDto(row, memberId));
  } catch (err) {
    console.error('Chyba pri vytváraní izby:', err);
    res.status(500).json({ error: 'Nepodarilo sa vytvoriť izbu' });
  }
});

// PATCH /api/rooms/:code – úprava nastavení izby
app.patch('/api/rooms/:code', async (req, res) => {
  const code = String(req.params.code || '').trim().toUpperCase();
  const body = req.body || {};
  const memberId = body.memberId ? String(body.memberId) : null;

  try {
    const row = await getRoomRow(code);
    if (!row) {
      return res.status(404).json({ error: `Izba „${code}“ neexistuje.` });
    }

    const capacity =
      body.capacity !== undefined ? clampCapacity(body.capacity) : clampCapacity(row.capacity);
    const platforms = Array.isArray(body.platforms)
      ? body.platforms
      : Array.isArray(row.platforms)
        ? row.platforms
        : [];
    const isMatchStarted =
      body.isMatchStarted !== undefined
        ? Boolean(body.isMatchStarted)
        : Boolean(row.is_match_started);
    const matchRule =
      body.matchRule !== undefined
        ? normalizeMatchRule(body.matchRule)
        : normalizeMatchRule(row.match_rule);

    const updated = await pool.query(
      `UPDATE rooms
       SET capacity = $1,
           platforms = $2::jsonb,
           is_match_started = $3,
           match_rule = $4,
           updated_at = now()
       WHERE code = $5
       RETURNING *`,
      [capacity, JSON.stringify(platforms), isMatchStarted, matchRule, code]
    );

    res.json(toRoomDto(updated.rows[0], memberId));
  } catch (err) {
    console.error('Chyba pri úprave izby:', err);
    res.status(500).json({ error: 'Nepodarilo sa upraviť izbu' });
  }
});

// POST /api/rooms/:code/join – pripojenie sa do izby
app.post('/api/rooms/:code/join', async (req, res) => {
  const code = String(req.params.code || '').trim().toUpperCase();
  const memberId = req.body && req.body.memberId ? String(req.body.memberId) : null;

  if (!memberId) {
    return res.status(400).json({ error: 'Chýba memberId.' });
  }

  try {
    const row = await getRoomRow(code);
    if (!row) {
      return res.status(404).json({ error: `Izba „${code}“ neexistuje.` });
    }

    const list = Array.isArray(row.members_list) ? row.members_list : [];
    const isMember = list.includes(memberId);
    if (!isMember && list.length >= clampCapacity(row.capacity)) {
      return res.status(409).json({ error: `Izba „${code}“ je plná.` });
    }

    const finalRow = (await addMemberIfPossible(code, memberId)) || row;
    res.json(toRoomDto(finalRow, memberId));
  } catch (err) {
    console.error('Chyba pri pripájaní do izby:', err);
    res.status(500).json({ error: 'Nepodarilo sa pripojiť k izbe' });
  }
});

// POST /api/rooms/:code/vote – hlas za film (like/pass)
app.post('/api/rooms/:code/vote', async (req, res) => {
  const code = String(req.params.code || '').trim().toUpperCase();
  const body = req.body || {};
  const memberId = body.memberId ? String(body.memberId) : null;
  const movieId = body.movieId !== undefined && body.movieId !== null
    ? String(body.movieId)
    : null;
  const vote = body.vote === 'like' || body.vote === 'pass' ? body.vote : null;

  if (!memberId || !movieId || !vote) {
    return res
      .status(400)
      .json({ error: 'Chýba memberId, movieId alebo platný vote (like/pass).' });
  }

  try {
    let row = await getRoomRow(code);
    if (!row) {
      return res.status(404).json({ error: `Izba „${code}“ neexistuje.` });
    }

    // Kto hlasuje, je automaticky členom izby (ak je voľné miesto).
    row = (await addMemberIfPossible(code, memberId)) || row;

    const votes =
      row.votes && typeof row.votes === 'object' && !Array.isArray(row.votes)
        ? JSON.parse(JSON.stringify(row.votes))
        : {};
    const prevMovieVotes = votes[movieId] && typeof votes[movieId] === 'object'
      ? votes[movieId]
      : {};
    const prevLikes = Object.values(prevMovieVotes).filter(
      (v) => v === 'like'
    ).length;

    const nextMovieVotes = { ...prevMovieVotes, [memberId]: vote };
    votes[movieId] = nextMovieVotes;

    const membersList = Array.isArray(row.members_list) ? row.members_list : [];
    const members = Math.max(
      1,
      Math.min(clampCapacity(row.capacity), membersList.length || Number(row.members) || 1)
    );
    const requiredVotes = computeRequiredVotes(
      normalizeMatchRule(row.match_rule),
      members
    );
    const likesCount = Object.values(nextMovieVotes).filter(
      (v) => v === 'like'
    ).length;
    const wasMatch = prevLikes >= requiredVotes;
    const isMatch = likesCount >= requiredVotes;
    const isNewMatch = isMatch && !wasMatch;

    await pool.query(
      'UPDATE rooms SET votes = $1::jsonb, updated_at = now() WHERE code = $2',
      [JSON.stringify(votes), code]
    );
    // Audit log hlasov (bez závislosti na unique constrainte).
    await pool.query(
      'DELETE FROM room_votes WHERE room_code = $1 AND member_id = $2 AND movie_id = $3',
      [code, memberId, movieId]
    );
    await pool.query(
      'INSERT INTO room_votes (room_code, member_id, movie_id, vote) VALUES ($1, $2, $3, $4)',
      [code, memberId, movieId, vote]
    );

    const updated = await getRoomRow(code);
    res.json({
      room: toRoomDto(updated || row, memberId),
      isNewMatch,
      matchedMovieId: isNewMatch ? movieId : null,
    });
  } catch (err) {
    console.error('Chyba pri ukladaní hlasu:', err);
    res.status(500).json({ error: 'Nepodarilo sa uložiť hlas' });
  }
});

app.listen(PORT, () => {
  console.log(`Server beží na http://localhost:${PORT}`);
});
