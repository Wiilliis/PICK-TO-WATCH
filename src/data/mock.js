import { fetchMovies } from '../moviesApi';
import { posterGradients } from '../theme/colors';
import { getLanguage } from './languageStore';

const SK_SYNOPSES_BY_ID = {
  m1: 'Nový blade runner odhaľuje dlho pochované tajomstvo, ktoré môže zvyšky spoločnosti strhnúť do chaosu.',
  m2: 'Paul Atreides sa spája s Chani a Fremenmi, aby pomstil svojich rodičov a zastavil vojnu, ktorá ohrozuje vesmír.',
  m3: 'Skupina prieskumníkov cestuje červiou dierou vo vesmíre, aby našla nový domov pre ľudstvo umierajúcej Zeme.',
  m4: 'Batman čelí chaosu, ktorý do Gothamu prináša nebezpečný zločinec známy ako Joker.',
  m5: 'Zlodej, ktorý kradne tajomstvá cez sny, dostáva opačnú úlohu — vložiť myšlienku do cudzej mysle.',
  m6: 'Príbeh fyzika J. Roberta Oppenheimera a jeho kľúčovej úlohy pri vývoji atómovej bomby.',
  m7: 'V postapokalyptickej pustatine sa Furiosa snaží uniknúť tyranovi Immortanovi Joeovi a vrátiť sa domov.',
  m8: 'Programátor zistí, že jeho realita je v skutočnosti simulácia ovládaná strojmi.',
  m9: 'Miles Morales sa vydáva naprieč multivesmírom, kde stretáva tím Spider-ľudí chrániacich samotnú existenciu svetov.',
  m10: 'Lingvistka spolupracuje s armádou, aby porozumela jazyku mimozemšťanov po pristátí dvanástich lodí na Zemi.',
};

const SK_SYNOPSES_BY_TITLE = {
  'blade runner 2049': SK_SYNOPSES_BY_ID.m1,
  'dune: part two': SK_SYNOPSES_BY_ID.m2,
  'interstellar': SK_SYNOPSES_BY_ID.m3,
  'the dark knight': SK_SYNOPSES_BY_ID.m4,
  'inception': SK_SYNOPSES_BY_ID.m5,
  'oppenheimer': SK_SYNOPSES_BY_ID.m6,
  'mad max: fury road': SK_SYNOPSES_BY_ID.m7,
  'the matrix': SK_SYNOPSES_BY_ID.m8,
  'spider-man: across the spider-verse': SK_SYNOPSES_BY_ID.m9,
  'arrival': SK_SYNOPSES_BY_ID.m10,
  'the shawshank redemption':
    'Príbeh bankára neprávom odsúdeného na doživotie, ktorý si vo väzení získa rešpekt aj nádej na slobodu.',
  'pulp fiction':
    'Prepletené príbehy losangeleského podsvetia, nájomných vrahov, boxera a gangsterského páru.',
  'forrest gump':
    'Dobrosrdečný muž s veľkým srdcom nevedomky prechádza kľúčovými udalosťami amerických dejín.',
  'fight club':
    'Znechutený úradník a charizmatický výrobca mydla založia tajný podzemný klub bitiek.',
  'gladiator':
    'Zradený rímsky generál sa stáva gladiátorom, aby pomstil smrť svojej rodiny a cisára.',
  'the godfather':
    'Hlavný predstaviteľ mafiánskej rodiny odovzdáva kontrolu nad svojím impériom najmladšiemu synovi.',
  'parasite':
    'Chudobná rodina sa postupne infiltruje do domácnosti bohatej rodiny s nečakanými následkami.',
  'spirited away':
    'Desaťročné dievča zablúdi do tajomného sveta duchov, kde musí zachrániť svojich rodičov.',
  'the lord of the rings: the fellowship of the ring':
    'Mladý hobit sa vydáva na nebezpečnú cestu, aby v ohni Sopky zničil Prsteň moci.',
  'whiplash':
    'Mladý bubeník na prestížnom konzervatóriu naráža na bezkompromisného učiteľa, ktorý ho ženie na hranicu síl.',
  'se7en':
    'Dvaja detektívi pátrajú po sériovom vrahovi, ktorého vraždy vychádzajú zo siedmich smrteľných hriechov.',
  'the prestige':
    'Dvaja iluzionisti na prelome storočí sa zapletú do posadnutého súperenia o dokonalý trik.',
  'memento':
    'Muž trpiaci stratou krátkodobej pamäti hľadá vraha svojej ženy pomocou poznámok, fotografií a tetovaní.',
  'django unchained':
    'Oslobodený otrok spojí sily s nemeckým lovcom odmien, aby zachránil svoju ženu z plantáže.',
  'the silence of the lambs':
    'Mladá agentka FBI požiada o pomoc väzneného psychiatra a kanibala pri pátraní po sériovom vrahovi.',
};

const EN_SYNOPSES_BY_ID = {
  m1: 'A young blade runner’s discovery of a long-buried secret leads him to track down former blade runner Rick Deckard.',
  m2: 'Paul Atreides unites with Chani and the Fremen while on a warpath of revenge against the conspirators who destroyed his family.',
  m3: 'A team of explorers travel through a wormhole in space in an attempt to ensure humanity’s survival.',
  m4: 'When the menace known as the Joker wreaks havoc and chaos on the people of Gotham, Batman must accept one of the greatest psychological and physical tests.',
  m5: 'A thief who steals corporate secrets through the use of dream-sharing technology is given the inverse task of planting an idea.',
  m6: 'The story of American scientist J. Robert Oppenheimer and his role in the development of the atomic bomb.',
  m7: 'In a post-apocalyptic wasteland, a woman rebels against a tyrannical ruler in search for her homeland with the aid of a group of female prisoners.',
  m8: 'A computer hacker learns from mysterious rebels about the true nature of his reality and his role in the war against its controllers.',
  m9: 'Miles Morales catapults across the multiverse, where he encounters a team of Spider-People charged with protecting its very existence.',
  m10: 'A linguist works with the military to communicate with alien lifeforms after twelve mysterious spacecraft appear around the world.',
};

const builtInMovies = [
  {
    id: 'm1',
    title: 'Blade Runner 2049',
    year: 2017,
    genres: ['Sci-Fi', 'Thriller'],
    duration: 164,
    rating: 8.0,
    platform: 'NETFLIX',
    synopsis: SK_SYNOPSES_BY_ID.m1,
    synopsisSk: SK_SYNOPSES_BY_ID.m1,
    synopsisEn: EN_SYNOPSES_BY_ID.m1,
    poster: 'https://image.tmdb.org/t/p/w500/gajva2L0rPYkEWjzgFlBXCAVBE5.jpg',
    gradient: ['#C0392B', '#0B2A3B'],
  },
  {
    id: 'm2',
    title: 'Dune: Part Two',
    year: 2024,
    genres: ['Sci-Fi', 'Dobrodružný'],
    duration: 166,
    rating: 8.5,
    platform: 'NETFLIX',
    synopsis: SK_SYNOPSES_BY_ID.m2,
    synopsisSk: SK_SYNOPSES_BY_ID.m2,
    synopsisEn: EN_SYNOPSES_BY_ID.m2,
    poster: 'https://image.tmdb.org/t/p/w500/1pdfLvkbY9ohJlCjQH2CZjjYVvJ.jpg',
    gradient: ['#D68910', '#4A2704'],
  },
  {
    id: 'm3',
    title: 'Interstellar',
    year: 2014,
    genres: ['Sci-Fi', 'Drama'],
    duration: 169,
    rating: 8.7,
    platform: 'HBO MAX',
    synopsis: SK_SYNOPSES_BY_ID.m3,
    synopsisSk: SK_SYNOPSES_BY_ID.m3,
    synopsisEn: EN_SYNOPSES_BY_ID.m3,
    poster: 'https://image.tmdb.org/t/p/w500/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg',
    gradient: ['#5D6D7E', '#0B0B0D'],
  },
  {
    id: 'm4',
    title: 'The Dark Knight',
    year: 2008,
    genres: ['Akčný', 'Thriller'],
    duration: 152,
    rating: 9.0,
    platform: 'NETFLIX',
    synopsis: SK_SYNOPSES_BY_ID.m4,
    synopsisSk: SK_SYNOPSES_BY_ID.m4,
    synopsisEn: EN_SYNOPSES_BY_ID.m4,
    poster: 'https://image.tmdb.org/t/p/w500/qJ2tW6WMUDux911r6m7haRef0WH.jpg',
    gradient: ['#34495E', '#05070A'],
  },
  {
    id: 'm5',
    title: 'Inception',
    year: 2010,
    genres: ['Sci-Fi', 'Akčný'],
    duration: 148,
    rating: 8.8,
    platform: 'HBO MAX',
    synopsis: SK_SYNOPSES_BY_ID.m5,
    synopsisSk: SK_SYNOPSES_BY_ID.m5,
    synopsisEn: EN_SYNOPSES_BY_ID.m5,
    poster: 'https://image.tmdb.org/t/p/w500/9gk7adHYeDvHkCSEqAvQNLV5Uge.jpg',
    gradient: ['#1A5276', '#05070A'],
  },
  {
    id: 'm6',
    title: 'Oppenheimer',
    year: 2023,
    genres: ['Drama', 'Thriller'],
    duration: 181,
    rating: 8.3,
    platform: 'PRIME VIDEO',
    synopsis: SK_SYNOPSES_BY_ID.m6,
    synopsisSk: SK_SYNOPSES_BY_ID.m6,
    synopsisEn: EN_SYNOPSES_BY_ID.m6,
    poster: 'https://image.tmdb.org/t/p/w500/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg',
    gradient: ['#922B21', '#1A0505'],
  },
  {
    id: 'm7',
    title: 'Mad Max: Fury Road',
    year: 2015,
    genres: ['Akčný', 'Dobrodružný'],
    duration: 120,
    rating: 8.1,
    platform: 'NETFLIX',
    synopsis: SK_SYNOPSES_BY_ID.m7,
    synopsisSk: SK_SYNOPSES_BY_ID.m7,
    synopsisEn: EN_SYNOPSES_BY_ID.m7,
    poster: 'https://image.tmdb.org/t/p/w500/hA2ple9q4qnwxp3hKVNhroipsir.jpg',
    gradient: ['#CA6F1E', '#2E1303'],
  },
  {
    id: 'm8',
    title: 'The Matrix',
    year: 1999,
    genres: ['Sci-Fi', 'Akčný'],
    duration: 136,
    rating: 8.7,
    platform: 'HBO MAX',
    synopsis: SK_SYNOPSES_BY_ID.m8,
    synopsisSk: SK_SYNOPSES_BY_ID.m8,
    synopsisEn: EN_SYNOPSES_BY_ID.m8,
    poster: 'https://image.tmdb.org/t/p/w500/f89U3ADr1oiB1s9GkdPOEpXUk5H.jpg',
    gradient: ['#196F3D', '#041507'],
  },
  {
    id: 'm9',
    title: 'Spider-Man: Across the Spider-Verse',
    year: 2023,
    genres: ['Akčný', 'Animovaný'],
    duration: 140,
    rating: 8.6,
    platform: 'NETFLIX',
    synopsis: SK_SYNOPSES_BY_ID.m9,
    synopsisSk: SK_SYNOPSES_BY_ID.m9,
    synopsisEn: EN_SYNOPSES_BY_ID.m9,
    poster: 'https://image.tmdb.org/t/p/w500/8Vt6mWEReuy4Of61Lnj5Xj704m8.jpg',
    gradient: ['#7D3C98', '#140629'],
  },
  {
    id: 'm10',
    title: 'Arrival',
    year: 2016,
    genres: ['Sci-Fi', 'Drama'],
    duration: 116,
    rating: 7.9,
    platform: 'PRIME VIDEO',
    synopsis: SK_SYNOPSES_BY_ID.m10,
    synopsisSk: SK_SYNOPSES_BY_ID.m10,
    synopsisEn: EN_SYNOPSES_BY_ID.m10,
    poster: 'https://image.tmdb.org/t/p/w500/x2FJsf1ElAgr63Y3PNPtJrcmpoe.jpg',
    gradient: ['#5499C7', '#081A26'],
  },
];

function buildFallbackDescription(m, lang = getLanguage()) {
  const isEn = lang === 'en';
  const bits = [];

  if (m.year) {
    bits.push(isEn ? `Movie from ${m.year}` : `Film z roku ${m.year}`);
  }
  if (Array.isArray(m.genres) && m.genres.length > 0) {
    const list = m.genres.slice(0, 3).join(', ');
    bits.push(isEn ? `genres: ${list}` : `žánre: ${list}`);
  }
  if (bits.length === 0) {
    return isEn
      ? 'Description for this movie is not available yet.'
      : 'Popis pre tento film zatiaľ nie je dostupný.';
  }
  return isEn
    ? `${bits.join(' • ')}. Detailed synopsis is not available yet.`
    : `${bits.join(' • ')}. Podrobný popis zatiaľ nie je k dispozícii.`;
}

function getTranslatedSkSynopsis(movie) {
  if (!movie) return '';
  const idKey = String(movie.id ?? '').trim();
  const titleKey = String(movie.title ?? '').trim().toLowerCase();

  return (
    movie.synopsisSk ||
    movie.synopsis_sk ||
    movie.descriptionSk ||
    movie.description_sk ||
    SK_SYNOPSES_BY_ID[idKey] ||
    SK_SYNOPSES_BY_TITLE[titleKey] ||
    movie.synopsis ||
    movie.description ||
    movie.overview ||
    movie.plot ||
    ''
  );
}

export function getLocalizedMovieDescription(movie, lang = getLanguage()) {
  if (!movie) return '';
  const isEn = lang === 'en';

  const skText = getTranslatedSkSynopsis(movie);

  const enText =
    movie.synopsisEn ||
    movie.synopsis_en ||
    movie.descriptionEn ||
    movie.description_en ||
    EN_SYNOPSES_BY_ID[String(movie.id ?? '').trim()] ||
    movie.overview ||
    movie.plot ||
    movie.description ||
    movie.synopsis ||
    '';

  const chosen = isEn ? (enText || skText) : (skText || enText);
  return chosen || buildFallbackDescription(movie, isEn ? 'en' : 'sk');
}

function toFiniteRating(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'string' && value.trim() !== '') {
    const n = Number(value.trim().replace(',', '.'));
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

export const mapDbMovie = (m, i) => {
  const activeLang = getLanguage();
  const rawApiText = m.overview || m.plot || m.description || m.synopsis || '';

  const movieWithLangs = {
    ...m,
    id: String(m.id),
    synopsisSk: getTranslatedSkSynopsis(m),
    synopsisEn:
      m.synopsisEn ||
      m.synopsis_en ||
      m.descriptionEn ||
      m.description_en ||
      EN_SYNOPSES_BY_ID[String(m.id ?? '').trim()] ||
      rawApiText,
  };

  const description = getLocalizedMovieDescription(movieWithLangs, activeLang);

  return {
    id: String(m.id),
    title: m.title,
    year: m.year,
    duration:
      typeof m.duration === 'number'
        ? m.duration
        : parseInt(m.duration, 10) || 120,
    genres: Array.isArray(m.genres) ? m.genres : [],
    rating: toFiniteRating(m.rating),
    platform: m.platform || null,
    synopsis: description,
    description,
    synopsisSk: movieWithLangs.synopsisSk,
    synopsisEn: movieWithLangs.synopsisEn,
    poster: m.posterUrl || m.poster_url || m.poster || null,
    gradient: Array.isArray(m.gradient)
      ? m.gradient
      : posterGradients[i % posterGradients.length],
  };
};

export const movies = builtInMovies;

export async function loadMoviesFromApi() {
  try {
    const data = await fetchMovies();
    if (Array.isArray(data) && data.length > 0) {
      return data.map(mapDbMovie);
    }
    return builtInMovies;
  } catch (err) {
    console.warn('Nepodarilo sa načítať filmy z API, používam záložný zoznam:', err);
    return builtInMovies;
  }
}

export const groupMembers = [
  { id: 'u1', name: 'Ty', initials: 'Ty', color: '#E0202E', isHost: true },
];

export const group = {
  code: 'PICK-8842',
  members: groupMembers,
  capacity: 4,
};

export const platforms = [
  { id: 'disney', name: 'Disney+', short: 'Disney+', colors: ['#0C1E4E', '#0A63C9'] },
  { id: 'hbo', name: 'HBO Max', short: 'HBO', colors: ['#0A0D12', '#0E1218'] },
  { id: 'netflix', name: 'Netflix', short: 'NETFLIX', colors: ['#000000', '#000000'] },
  { id: 'prime', name: 'Prime Video', short: 'prime video', colors: ['#0B4F9E', '#2299E8'] },
];

export const genres = [
  'Sci-Fi',
  'Thriller',
  'Akčný',
  'Komédia',
  'Drama',
  'Animovaný',
  'Dobrodružný',
  'Horor',
  'Romantický',
  'Fantasy',
  'Krimi',
  'Mysteriózny',
  'Dokumentárny',
  'Rodinný',
  'Historický',
  'Vojnový',
];

export const currentUser = {
  name: 'Ty',
  initials: 'Ty',
  color: '#E0202E',
};

export function formatDuration(minutes) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h}h ${m.toString().padStart(2, '0')}m`;
}

export default { movies, group, groupMembers, platforms, genres, currentUser };