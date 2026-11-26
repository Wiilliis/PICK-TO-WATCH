import { useSyncExternalStore } from 'react';

let currentLang = 'sk';
const listeners = new Set();

export function getLanguage() {
  return currentLang;
}

export function setLanguage(nextLang) {
  const normalized = nextLang === 'en' ? 'en' : 'sk';
  if (normalized === currentLang) return;
  currentLang = normalized;
  listeners.forEach((fn) => fn());
}

export function toggleLanguage() {
  setLanguage(currentLang === 'sk' ? 'en' : 'sk');
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useLanguage() {
  return useSyncExternalStore(subscribe, getLanguage, getLanguage);
}

export const TRANSLATIONS = {
  sk: {
    // HomeScreen
    restart: 'Začať znova',
    searchPlaceholder: 'Hľadať film alebo žáner...',
    modeAll: 'Všetko',
    modeRecent: 'Novinky',
    modeShuffle: 'Náhodne',
    countLabel: 'Počet:',
    limitAll: 'Všetko',
    emptyFiltered: 'Žiadne filmy nezodpovedajú zvolenému výberu 🔍',
    emptyDone: 'Prešiel si všetky filmy 🎬',

    // FiltersScreen
    filtersTitle: 'Nastavenie Filtrov',
    filtersSubtitle: 'Prispôsob si výber filmov',
    reset: 'Reset',
    yearFrom: 'Rok vydania od',
    minRating: 'Minimálne hodnotenie',
    maxDuration: 'Maximálna dĺžka',
    favoriteGenres: 'Obľúbené Žánre',
    currentFilters: 'Aktuálne filtre',
    fromYear: 'od roku',
    ratingAtLeast: 'hodnotenie ≥',
    upTo: 'do',
    noFavoriteGenres: 'bez obľúbených žánrov',
    noMatchesFilter: 'Žiadny film nezodpovedá filtrom – skús ich uvoľniť',
    matchesCountSuffix: 'filmov zodpovedá tvojim filtrom',

    // GroupScreen
    groupTitle: 'Skupinová Relácia',
    groupSubtitle: 'Vyber priateľov pre spoločný Match',
    roomCode: 'KÓD IZBY',
    copy: 'kopírovať',
    copied: 'skopírované',
    haveFriendCode: 'Máš kód od kamoša?',
    enterRoomCode: 'Zadaj kód izby',
    join: 'Pridať sa',
    joining: 'Pripájam...',
    roomCapacity: 'Kapacita miestnosti',
    membersCount: 'Počet členov',
    matchAt: 'Zhoda pri:',
    matchAllInRoom: 'Všetci v izbe',
    matchAtLeast2: 'Aspoň 2 členovia',
    change: 'Zmeniť',
    startMatch: 'Spustiť Match',
  },
  en: {
    // HomeScreen
    restart: 'Start over',
    searchPlaceholder: 'Search movie or genre...',
    modeAll: 'All',
    modeRecent: 'New Releases',
    modeShuffle: 'Shuffle',
    countLabel: 'Count:',
    limitAll: 'All',
    emptyFiltered: 'No movies match your selected filters 🔍',
    emptyDone: 'You have gone through all movies 🎬',

    // FiltersScreen
    filtersTitle: 'Filter Settings',
    filtersSubtitle: 'Customize your movie selection',
    reset: 'Reset',
    yearFrom: 'Release year from',
    minRating: 'Minimum rating',
    maxDuration: 'Maximum duration',
    favoriteGenres: 'Favorite Genres',
    currentFilters: 'Active filters',
    fromYear: 'from',
    ratingAtLeast: 'rating ≥',
    upTo: 'up to',
    noFavoriteGenres: 'no favorite genres selected',
    noMatchesFilter: 'No movies match your filters – try loosening them',
    matchesCountSuffix: 'movies match your filters',

    // GroupScreen
    groupTitle: 'Group Session',
    groupSubtitle: 'Invite friends for a shared Match',
    roomCode: 'ROOM CODE',
    copy: 'copy',
    copied: 'copied',
    haveFriendCode: 'Have a code from a friend?',
    enterRoomCode: 'Enter room code',
    join: 'Join',
    joining: 'Joining...',
    roomCapacity: 'Room capacity',
    membersCount: 'Members',
    matchAt: 'Match when:',
    matchAllInRoom: 'Everyone in room',
    matchAtLeast2: 'At least 2 members',
    change: 'Change',
    startMatch: 'Start Match',
  },
};

export const GENRE_LABELS = {
  'Sci-Fi': { sk: 'Sci-Fi', en: 'Sci-Fi' },
  'Akčný': { sk: 'Akčný', en: 'Action' },
  'Thriller': { sk: 'Thriller', en: 'Thriller' },
  'Komédia': { sk: 'Komédia', en: 'Comedy' },
  'Drama': { sk: 'Dráma', en: 'Drama' },
  'Animovaný': { sk: 'Animovaný', en: 'Animation' },
  'Dobrodružný': { sk: 'Dobrodružný', en: 'Adventure' },
  'Horor': { sk: 'Horor', en: 'Horror' },
  'Romantický': { sk: 'Romantický', en: 'Romance' },
  'Fantasy': { sk: 'Fantasy', en: 'Fantasy' },
  'Krimi': { sk: 'Krimi', en: 'Crime' },
  'Mysteriózny': { sk: 'Mysteriózny', en: 'Mystery' },
  'Dokumentárny': { sk: 'Dokumentárny', en: 'Documentary' },
  'Rodinný': { sk: 'Rodinný', en: 'Family' },
  'Historický': { sk: 'Historický', en: 'History' },
  'Vojnový': { sk: 'Vojnový', en: 'War' },
};

export function translateGenre(genreKey, lang = currentLang) {
  return GENRE_LABELS[genreKey]?.[lang] || genreKey;
}

export function useT() {
  const lang = useLanguage();
  return {
    lang,
    t: TRANSLATIONS[lang] || TRANSLATIONS.sk,
    translateGenre: (g) => translateGenre(g, lang),
  };
}

export default {
  getLanguage,
  setLanguage,
  toggleLanguage,
  useLanguage,
  TRANSLATIONS,
  GENRE_LABELS,
  translateGenre,
  useT,
};