// Pick to Watch – lokálne kópie plagátov.
//
// Plagáty sú bundlované priamo do appky (require), aby sa zobrazili VŽDY –
// aj keď telefón nemá prístup na internet (prípojka len k Metru cez LAN)
// alebo je TMDB nedostupné. Kľúč v slovníku = názov súbora z URL,
// napr. https://image.tmdb.org/t/p/w500/gEU2Q….jpg → 'gEU2Q….jpg',
// takže funguje pre akúkoľvek veľkosť obrázku (w185 / w500 / w780).
//
// Ako pridať plagát nového filmu:
//   1. ulož súbor do assets/posters/nazov.jpg
//   2. pridaj riadok do slovníka localPosters nižšie
//   3. (voliteľné) nechaj aj vzdialenú URL v movies.json ako zálohu

const localPosters = {
  'gajva2L0rPYkEWjzgFlBXCAVBE5.jpg': require('../../assets/posters/gajva2L0rPYkEWjzgFlBXCAVBE5.jpg'),
  '1pdfLvkbY9ohJlCjQH2CZjjYVvJ.jpg': require('../../assets/posters/1pdfLvkbY9ohJlCjQH2CZjjYVvJ.jpg'),
  'gEU2QniE6E77NI6lCU6MxlNBvIx.jpg': require('../../assets/posters/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg'),
  'qJ2tW6WMUDux911r6m7haRef0WH.jpg': require('../../assets/posters/qJ2tW6WMUDux911r6m7haRef0WH.jpg'),
  '9gk7adHYeDvHkCSEqAvQNLV5Uge.jpg': require('../../assets/posters/9gk7adHYeDvHkCSEqAvQNLV5Uge.jpg'),
  '8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg': require('../../assets/posters/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg'),
  'hA2ple9q4qnwxp3hKVNhroipsir.jpg': require('../../assets/posters/hA2ple9q4qnwxp3hKVNhroipsir.jpg'),
  'f89U3ADr1oiB1s9GkdPOEpXUk5H.jpg': require('../../assets/posters/f89U3ADr1oiB1s9GkdPOEpXUk5H.jpg'),
  '8Vt6mWEReuy4Of61Lnj5Xj704m8.jpg': require('../../assets/posters/8Vt6mWEReuy4Of61Lnj5Xj704m8.jpg'),
  'x2FJsf1ElAgr63Y3PNPtJrcmpoe.jpg': require('../../assets/posters/x2FJsf1ElAgr63Y3PNPtJrcmpoe.jpg'),
};

// Vráť zdroj pre <Image source={…}>:
//   – lokálna kópia (číslo assetu) → funguje offline, okamžite
//   – inak { uri: url } → vzdialený obrázok zo siete
//   – null ak URL chýba → zostane gradient + názov filmu
export function posterSource(url) {
  if (!url || typeof url !== 'string') return null;
  const file = url.split('/').filter(Boolean).pop();
  const local = localPosters[file];
  return local != null ? local : { uri: url };
}

export default localPosters;
