// Pick to Watch – farebná paleta prevzatá z dizajnu (tmavé pozadie + červená primárna farba)
export const colors = {
  // pozadia
  background: '#0B0B0D', // takmer čierne pozadie aplikácie
  backgroundGlow: '#3A0E12', // jemný červený nádych na splash/uvítacej obrazovke
  card: '#2A2A2E', // sivé zaoblené karty (kód izby, člen, zhoda)
  cardDark: '#1C1C20', // tmavšie karty / kruhové tlačidlá
  tabBar: '#17171A', // spodná navigácia

  // primárna červená
  primary: '#FF2E3C',
  primaryDark: '#D11F2C',

  // text
  text: '#FFFFFF',
  textMuted: '#9A9AA0',

  // akcenty
  purple: '#332F5E', // nevybraný žáner (tmavo-fialová)
  purpleBorder: '#4A4690',
  gold: '#F5C518', // ikona záložky (watchlist)
  success: '#3DDC84', // zelená pre "zhoda"

  // farby avatarov členov skupiny
  avatarRed: '#E0202E',
  avatarPurple: '#6C4BE0',
  avatarGreen: '#1FA955',
};

// farby pre fallback plagátu (keď sa nepodarí načítať obrázok)
export const posterGradients = [
  ['#C0392B', '#4A0E12'],
  ['#2C3E50', '#0B0B0D'],
  ['#8E44AD', '#1A0B2E'],
  ['#16A085', '#04231D'],
  ['#D35400', '#2E1303'],
  ['#2980B9', '#06131C'],
  ['#E67E22', '#2E1A05'],
  ['#C0392B', '#1A0508'],
];

export default colors;
