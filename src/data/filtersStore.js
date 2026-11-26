// Pick to Watch – úložisko filtrov výberu filmov (zdieľaný stav).
//
// Obrazovka „Nastavenie filtrov" sem zapisuje hodnoty (rok, hodnotenie,
// dĺžka, obľúbené žánre, režim OR/AND, limit počtu filmov) a Home balíček
// + Spoločné zhody cez useFilters() + matchesFilters() ukazujú IBA filmy,
// ktoré spĺňajú zvolené filtre.

import { useSyncExternalStore } from 'react';

export const DEFAULT_FILTERS = {
  yearFrom: 1950,
  minRating: 0,
  maxDuration: 240,
  genres: [],
  genreMode: 'OR',
  deckLimit: null,
};

const GENRE_ALIASES = {
  'sci-fi': 'sci-fi',
  'scifi': 'sci-fi',
  'science fiction': 'sci-fi',
  'akčný': 'action',
  'akcny': 'action',
  'akčné': 'action',
  'akcne': 'action',
  'action': 'action',
  'thriller': 'thriller',
  'triler': 'thriller',
  'komédia': 'comedy',
  'komedia': 'comedy',
  'comedy': 'comedy',
  'dráma': 'drama',
  'drama': 'drama',
  'animovaný': 'animation',
  'animovany': 'animation',
  'animované': 'animation',
  'animovane': 'animation',
  'animation': 'animation',
  'dobrodružný': 'adventure',
  'dobrodruzny': 'adventure',
  'dobrodružné': 'adventure',
  'dobrodruzne': 'adventure',
  'adventure': 'adventure',
  'horor': 'horror',
  'horror': 'horror',
  'romantický': 'romance',
  'romanticky': 'romance',
  'romantické': 'romance',
  'romanticke': 'romance',
  'romance': 'romance',
  'fantasy': 'fantasy',
  'krimi': 'crime',
  'crime': 'crime',
  'mysteriózny': 'mystery',
  'mysteriozny': 'mystery',
  'mystery': 'mystery',
  'dokumentárny': 'documentary',
  'dokumentarny': 'documentary',
  'documentary': 'documentary',
  'rodinný': 'family',
  'rodinny': 'family',
  'family': 'family',
  'historický': 'history',
  'historicky': 'history',
  'history': 'history',
  'vojnový': 'war',
  'vojnovy': 'war',
  'war': 'war',
};

function canonicalGenre(value) {
  const cleaned = String(value ?? '').trim().toLowerCase();
  if (!cleaned) return '';
  return GENRE_ALIASES[cleaned] || cleaned;
}

let filters = {
  ...DEFAULT_FILTERS,
  genres: [],
};
const listeners = new Set();

export function getFilters() {
  return filters;
}

const sameGenres = (a, b) =>
  Array.isArray(a) &&
  Array.isArray(b) &&
  a.length === b.length &&
  a.every((g) => b.includes(g));

const normalizeGenreMode = (mode) => (mode === 'AND' ? 'AND' : 'OR');

const normalizeDeckLimit = (limit) => {
  if (limit === null || limit === undefined || limit === '') return null;
  const n = Number(limit);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : null;
};

export function setFilters(partial = {}) {
  const nextGenres =
    partial.genres !== undefined
      ? [...(Array.isArray(partial.genres) ? partial.genres : [])]
      : filters.genres;

  const nextGenreMode =
    partial.genreMode !== undefined
      ? normalizeGenreMode(partial.genreMode)
      : filters.genreMode;

  const nextDeckLimit =
    partial.deckLimit !== undefined
      ? normalizeDeckLimit(partial.deckLimit)
      : filters.deckLimit;

  const changed =
    (partial.yearFrom !== undefined && partial.yearFrom !== filters.yearFrom) ||
    (partial.minRating !== undefined && partial.minRating !== filters.minRating) ||
    (partial.maxDuration !== undefined && partial.maxDuration !== filters.maxDuration) ||
    (partial.genreMode !== undefined && nextGenreMode !== filters.genreMode) ||
    (partial.deckLimit !== undefined && nextDeckLimit !== filters.deckLimit) ||
    (partial.genres !== undefined && !sameGenres(nextGenres, filters.genres));

  if (!changed) return;

  filters = {
    yearFrom: partial.yearFrom !== undefined ? partial.yearFrom : filters.yearFrom,
    minRating: partial.minRating !== undefined ? partial.minRating : filters.minRating,
    maxDuration: partial.maxDuration !== undefined ? partial.maxDuration : filters.maxDuration,
    genres: nextGenres,
    genreMode: nextGenreMode,
    deckLimit: nextDeckLimit,
  };

  listeners.forEach((notify) => notify());
}

export function resetFilters() {
  setFilters({
    ...DEFAULT_FILTERS,
    genres: [],
  });
}

function subscribe(notify) {
  listeners.add(notify);
  return () => listeners.delete(notify);
}

export function useFilters() {
  return useSyncExternalStore(subscribe, getFilters, getFilters);
}

function normalizeGenres(genresInput) {
  if (Array.isArray(genresInput)) {
    return genresInput
      .flatMap((g) => String(g).split(/[,/•|]/))
      .map(canonicalGenre)
      .filter(Boolean);
  }
  if (typeof genresInput === 'string') {
    return genresInput
      .split(/[,/•|]/)
      .map(canonicalGenre)
      .filter(Boolean);
  }
  return [];
}

function toFiniteNumber(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'string' && value.trim() !== '') {
    const normalized = value.trim().replace(',', '.');
    const n = Number(normalized);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

export function matchesFilters(movie, f = filters) {
  if (!movie) return false;

  const year = toFiniteNumber(movie.year);
  if (year !== null && f.yearFrom != null && year < f.yearFrom) {
    return false;
  }

  const rating = toFiniteNumber(movie.rating);
  if (rating !== null && f.minRating != null && rating < f.minRating) {
    return false;
  }
  if (rating === null && (f.minRating ?? 0) > 0) {
    return false;
  }

  const duration = toFiniteNumber(movie.duration);
  if (duration !== null && f.maxDuration != null && duration > f.maxDuration) {
    return false;
  }

  const selectedGenres = Array.isArray(f.genres)
    ? f.genres.map(canonicalGenre).filter(Boolean)
    : [];

  if (selectedGenres.length > 0) {
    const movieGenres = normalizeGenres(movie.genres);
    const mode = normalizeGenreMode(f.genreMode);

    const hasMatch =
      mode === 'AND'
        ? selectedGenres.every((g) => movieGenres.includes(g))
        : selectedGenres.some((g) => movieGenres.includes(g));

    if (!hasMatch) return false;
  }

  return true;
}