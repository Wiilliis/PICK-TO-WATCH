import { useSyncExternalStore } from 'react';
import { API_BASE_URL } from '../moviesApi';
import { group as initialGroup } from './mock';

function generateMemberId() {
  return `m_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function generateRoomCode() {
  const randomNum = Math.floor(1000 + Math.random() * 9000);
  return `PICK-${randomNum}`;
}

let currentMemberId = null;

export function getMemberId() {
  if (currentMemberId) return currentMemberId;

  if (typeof window !== 'undefined' && window.sessionStorage) {
    try {
      const saved = window.sessionStorage.getItem('cinematch_member_id');
      if (saved) {
        currentMemberId = saved;
        return currentMemberId;
      }
      currentMemberId = generateMemberId();
      window.sessionStorage.setItem('cinematch_member_id', currentMemberId);
      return currentMemberId;
    } catch (e) {
      // ignoruj chybu storage
    }
  }

  currentMemberId = generateMemberId();
  return currentMemberId;
}

function createFreshRoomState(overrides = {}) {
  return {
    code: generateRoomCode(),
    capacity: initialGroup?.capacity || 3,
    members: 1,
    platforms: ['netflix', 'hbo'],
    isMatchStarted: false,
    matchRule: 'any2',
    requiredVotes: 2,
    matches: [],
    myVotes: {},
    updatedAt: Date.now(),
    ...overrides,
  };
}

let roomState = createFreshRoomState();
let initialized = false;
let initializingPromise = null;
let localResetUntil = 0;
const listeners = new Set();

function emit() {
  listeners.forEach((fn) => fn());
}

function setRoomState(nextRoom) {
  const capacity = Math.max(2, Math.min(8, Number(nextRoom.capacity) || 3));
  const members = Math.max(1, Math.min(capacity, Number(nextRoom.members) || 1));
  const matchRule = nextRoom.matchRule === 'all' ? 'all' : 'any2';
  const requiredVotes =
    Number(nextRoom.requiredVotes) ||
    (matchRule === 'all' ? members : Math.min(2, members));

  const isWithinResetWindow = Date.now() < localResetUntil;
  const nextMatches = Array.isArray(nextRoom.matches)
    ? nextRoom.matches
    : roomState.matches;
  const nextVotes =
    nextRoom.myVotes && typeof nextRoom.myVotes === 'object'
      ? nextRoom.myVotes
      : roomState.myVotes;

  roomState = {
    ...roomState,
    ...nextRoom,
    capacity,
    members,
    platforms: Array.isArray(nextRoom.platforms)
      ? nextRoom.platforms
      : roomState.platforms,
    isMatchStarted: Boolean(nextRoom.isMatchStarted),
    matchRule,
    requiredVotes,
    matches: isWithinResetWindow ? [] : nextMatches,
    myVotes: isWithinResetWindow ? {} : nextVotes,
    updatedAt: nextRoom.updatedAt || Date.now(),
  };
  emit();
  return roomState;
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 5000) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timeoutId);
  }
}

export function getRoom() {
  return roomState;
}

export async function ensureRoomSynced() {
  if (initialized) return roomState;
  if (initializingPromise) return initializingPromise;

  initializingPromise = (async () => {
    try {
      const freshCode = generateRoomCode();
      const memberId = getMemberId();

      // Nastavíme nový lokálny kód hneď, aby appka/web vždy začínal s novou izbou
      setRoomState(
        createFreshRoomState({
          code: freshCode,
          capacity: roomState.capacity,
          platforms: roomState.platforms,
          matchRule: roomState.matchRule,
        })
      );

      const createRes = await fetchWithTimeout(`${API_BASE_URL}/api/rooms`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: freshCode,
          memberId,
          capacity: roomState.capacity,
          platforms: roomState.platforms,
          matchRule: roomState.matchRule,
        }),
      });

      if (createRes.ok) {
        const created = await createRes.json();
        setRoomState({
          ...createFreshRoomState(),
          ...created,
          code: created?.code || freshCode,
          members: 1,
          matches: [],
          myVotes: {},
        });
      }
    } catch (e) {
      // ak backend nie je dostupný, ostane čerstvá lokálna izba s novým kódom
    } finally {
      initialized = true;
      initializingPromise = null;
    }
    return roomState;
  })();

  return initializingPromise;
}

export async function refreshRoomFromApi(code = roomState.code) {
  try {
    const memberId = getMemberId();
    const res = await fetchWithTimeout(
      `${API_BASE_URL}/api/rooms/${encodeURIComponent(
        code
      )}?memberId=${encodeURIComponent(memberId)}`
    );
    if (!res.ok) return null;
    const data = await res.json();
    return setRoomState(data);
  } catch (e) {
    return null;
  }
}

export async function updateRoomOnApi(partial) {
  const optimistic = setRoomState({
    ...roomState,
    ...(typeof partial === 'function' ? partial(roomState) : partial),
  });

  try {
    const res = await fetchWithTimeout(
      `${API_BASE_URL}/api/rooms/${encodeURIComponent(optimistic.code)}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          memberId: getMemberId(),
          capacity: optimistic.capacity,
          platforms: optimistic.platforms,
          isMatchStarted: optimistic.isMatchStarted,
          matchRule: optimistic.matchRule,
        }),
      }
    );
    if (res.ok) {
      const updated = await res.json();
      return setRoomState(updated);
    }
  } catch (e) {
    // ponechaj optimistický stav
  }
  return optimistic;
}

export async function joinRoomByCode(rawCode) {
  const normalized = String(rawCode || '').trim().toUpperCase();
  if (!normalized) {
    return {
      ok: false,
      message: 'Zadaj kód izby, ktorý ti poslal kamoš.',
    };
  }

  localResetUntil = 0;

  try {
    const res = await fetchWithTimeout(
      `${API_BASE_URL}/api/rooms/${encodeURIComponent(normalized)}/join`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ memberId: getMemberId() }),
      },
      5000
    );
    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      return {
        ok: false,
        message: data.error || `Izba „${normalized}“ neexistuje.`,
      };
    }

    const joined = setRoomState(data);
    return {
      ok: true,
      room: joined,
      message: `Pripojil/a si sa k izbe ${joined.code} (${joined.members}/${joined.capacity}).`,
    };
  } catch (e) {
    const isTimeout = e?.name === 'AbortError';
    return {
      ok: false,
      message: isTimeout
        ? `Server (${API_BASE_URL}) neodpovedal včas.`
        : `Nepodarilo sa spojiť so serverom (${API_BASE_URL}).`,
    };
  }
}

export async function createNewRoom() {
  localResetUntil = 0;
  const nextCode = generateRoomCode();

  try {
    const res = await fetchWithTimeout(`${API_BASE_URL}/api/rooms`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: nextCode,
        memberId: getMemberId(),
        capacity: roomState.capacity,
        platforms: roomState.platforms,
        matchRule: roomState.matchRule,
      }),
    });
    if (res.ok) {
      const created = await res.json();
      return setRoomState({
        ...createFreshRoomState(),
        ...created,
        code: created?.code || nextCode,
        members: 1,
        matches: [],
        myVotes: {},
      });
    }
  } catch (e) {
    // záložný lokálny nový kód
  }

  return setRoomState(
    createFreshRoomState({
      code: nextCode,
      capacity: roomState.capacity,
    })
  );
}

export async function voteMovieInRoom(movieId, liked) {
  const id = String(movieId);
  const vote = liked ? 'like' : 'pass';
  localResetUntil = 0;

  setRoomState({
    myVotes: {
      ...roomState.myVotes,
      [id]: vote,
    },
  });

  try {
    const res = await fetchWithTimeout(
      `${API_BASE_URL}/api/rooms/${encodeURIComponent(roomState.code)}/vote`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          memberId: getMemberId(),
          movieId: id,
          vote,
        }),
      }
    );
    if (res.ok) {
      const data = await res.json();
      setRoomState(data.room || data);
      return {
        ok: true,
        isNewMatch: Boolean(data.isNewMatch),
        matchedMovieId: data.matchedMovieId || null,
      };
    }
  } catch (e) {
    // ak server neodpovedá, hlas ostane aspoň lokálne
  }

  return { ok: false, isNewMatch: false, matchedMovieId: null };
}

export async function resetRoomMatches() {
  const code = roomState.code;
  const memberId = getMemberId();
  localResetUntil = Date.now() + 15000;

  const cleared = setRoomState({
    ...roomState,
    matches: [],
    myVotes: {},
    updatedAt: Date.now(),
  });

  try {
    const res = await fetchWithTimeout(
      `${API_BASE_URL}/api/rooms/${encodeURIComponent(code)}/reset`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ memberId }),
      }
    );
    if (res.ok) {
      localResetUntil = 0;
      const data = await res.json();
      return setRoomState(data.room || data);
    }
  } catch (e) {
    // ak endpoint na backende ešte nie je, lokálny reset ostane v platnosti
  }

  return cleared;
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useRoom() {
  return useSyncExternalStore(subscribe, getRoom, getRoom);
}