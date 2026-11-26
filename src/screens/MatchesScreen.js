import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Alert,
  StatusBar,
  Pressable,
  Platform,
} from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import MatchListItem from '../components/MatchListItem';
import MovieDetailModal from '../components/MovieDetailModal';
import { movies, loadMoviesFromApi, groupMembers, formatDuration } from '../data/mock';
import { useLikedIds, clearLikes } from '../data/likesStore';
import { useFilters, matchesFilters } from '../data/filtersStore';
import { useT } from '../data/languageStore';
import {
  useRoom,
  refreshRoomFromApi,
  updateRoomOnApi,
  resetRoomMatches,
} from '../data/roomStore';
import { colors } from '../theme/colors';
import useIsDesktop from '../hooks/useIsDesktop';

const MATCHES_STRINGS = {
  sk: {
    filterAll: 'Všetky',
    filterFull: 'Zhoda všetkých',
    filterPartial: 'Takmer zhoda',
    title: 'Spoločné zhody',
    subtitleGroup: (code, membersCount, cap) =>
      `Izba ${code} • ${membersCount}/${cap} členov`,
    subtitleSolo: 'Filmy, ktoré si označil/a srdcom (sólo režim)',
    resetBtn: 'Reset',
    playTitle: 'Prehrať',
    playBody: (movieTitle, platform) =>
      `Spúšťam „${movieTitle}“${platform ? ` cez ${platform}` : ''}.`,
    resetConfirmGroup: (code) =>
      `Naozaj chceš vymazať zhody a hlasy v izbe ${code}?`,
    resetConfirmSolo:
      'Naozaj chceš vymazať všetky svoje lajknuté filmy a zhody?',
    resetDialogTitle: 'Resetovať zhody',
    cancel: 'Zrušiť',
    resetAction: 'Resetovať',
    me: 'Ty',
    memberPrefix: 'Člen',
    memberInitialPrefix: 'Č',
    matchRuleLabel: 'Pravidlo zhody:',
    matchAllMembers: (count) => `Všetci v izbe (${count})`,
    matchAtLeast2: 'Aspoň 2 členovia',
    switchRule: 'Prepnúť',
    hiddenPrefix: 'Podľa aktuálnych filtrov • skrytých',
    movieOne: 'film',
    movieFew: 'filmy',
    movieMany: 'filmov',
    topPickGroup: 'TOP TIP SKUPINY',
    topPickSolo: 'TVÔJ TOP TIP',
    topMetaGroup: (matched, total) =>
      `${matched}/${total} členov chce tento film`,
    topMetaSolo: 'Tvoj výber ❤️',
    emptyFiltered:
      'Žiadne filmy nezodpovedajú\naktuálnym filtrom 🔍\nUvoľni filtre v Nastavenie filtrov',
    emptyPartial:
      'Zatiaľ žiadny film v takmer zhode\n(napr. 1/2 alebo 2/3 hlasov)',
    emptyGroup: (code) =>
      `Zatiaľ žiadna spoločná zhoda v izbe ${code}\nOznačte srdcom ❤️ film na zariadeniach`,
    emptySolo:
      'Zatiaľ žiadne lajknuté filmy\nLajkni film na Home obrazovke ❤️',
  },
  en: {
    filterAll: 'All',
    filterFull: 'Full Match',
    filterPartial: 'Near Match',
    title: 'Matches',
    subtitleGroup: (code, membersCount, cap) =>
      `Room ${code} • ${membersCount}/${cap} members`,
    subtitleSolo: 'Movies you liked with a heart (solo mode)',
    resetBtn: 'Reset',
    playTitle: 'Play',
    playBody: (movieTitle, platform) =>
      `Playing „${movieTitle}“${platform ? ` on ${platform}` : ''}.`,
    resetConfirmGroup: (code) =>
      `Are you sure you want to clear matches and votes in room ${code}?`,
    resetConfirmSolo:
      'Are you sure you want to clear all your liked movies and matches?',
    resetDialogTitle: 'Reset matches',
    cancel: 'Cancel',
    resetAction: 'Reset',
    me: 'You',
    memberPrefix: 'Member',
    memberInitialPrefix: 'M',
    matchRuleLabel: 'Match rule:',
    matchAllMembers: (count) => `Everyone in room (${count})`,
    matchAtLeast2: 'At least 2 members',
    switchRule: 'Switch',
    hiddenPrefix: 'Filtered • hidden',
    movieOne: 'movie',
    movieFew: 'movies',
    movieMany: 'movies',
    topPickGroup: 'TOP GROUP PICK',
    topPickSolo: 'YOUR TOP PICK',
    topMetaGroup: (matched, total) =>
      `${matched}/${total} members want this movie`,
    topMetaSolo: 'Your pick ❤️',
    emptyFiltered:
      'No movies match your\ncurrent filters 🔍\nLoosen filters in Filter Settings',
    emptyPartial:
      'No near-match movies yet\n(e.g. 1/2 or 2/3 votes)',
    emptyGroup: (code) =>
      `No shared matches in room ${code} yet\nLike a movie with ❤️ on your devices`,
    emptySolo:
      'No liked movies yet\nLike a movie on the Home screen ❤️',
  },
};

function pluralMovies(count, s) {
  if (count === 1) return s.movieOne;
  if (count >= 2 && count <= 4) return s.movieFew;
  return s.movieMany;
}

export default function MatchesScreen() {
  const [filter, setFilter] = useState('all');
  const [detailMovie, setDetailMovie] = useState(null);
  const likedIds = useLikedIds();
  const isFocused = useIsFocused();
  const isDesktop = useIsDesktop();
  const filters = useFilters();
  const room = useRoom();
  const { lang, translateGenre } = useT();
  const s = MATCHES_STRINGS[lang] || MATCHES_STRINGS.sk;

  const filterTabs = useMemo(
    () => [
      { key: 'all', label: s.filterAll },
      { key: 'full', label: s.filterFull },
      { key: 'partial', label: s.filterPartial },
    ],
    [s.filterAll, s.filterFull, s.filterPartial]
  );

  const [movieList, setMovieList] = useState(movies);

  useEffect(() => {
    let active = true;
    loadMoviesFromApi().then((apiMovies) => {
      if (active && Array.isArray(apiMovies) && apiMovies.length > 0) {
        setMovieList(apiMovies);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!isFocused || !room?.code) return undefined;
    refreshRoomFromApi(room.code);
    const interval = setInterval(() => {
      refreshRoomFromApi(room.code);
    }, 2500);
    return () => clearInterval(interval);
  }, [isFocused, room?.code]);

  const roomMembersCount = Math.max(1, Number(room?.members) || 1);
  const inGroupRoom = roomMembersCount > 1;
  const requiredVotes =
    Number(room?.requiredVotes) ||
    (room?.matchRule === 'all' ? roomMembersCount : Math.min(2, roomMembersCount));

  const members = useMemo(() => {
    if (!inGroupRoom) return groupMembers.slice(0, 1);
    return Array.from({ length: roomMembersCount }, (_, idx) => ({
      id: idx === 0 ? 'u1' : `member-${idx + 1}`,
      name: idx === 0 ? s.me : `${s.memberPrefix} ${idx + 1}`,
      initials: idx === 0 ? s.me : `${s.memberInitialPrefix}${idx + 1}`,
      color: idx === 0 ? '#E0202E' : '#3B82F6',
      isHost: idx === 0,
    }));
  }, [inGroupRoom, roomMembersCount, s.me, s.memberPrefix, s.memberInitialPrefix]);

  const play = (match) =>
    Alert.alert(
      s.playTitle,
      s.playBody(match.title, match.platform)
    );

  const performReset = async () => {
    clearLikes();
    await resetRoomMatches();
    setFilter('all');
  };

  const handleResetMatches = () => {
    const message = inGroupRoom
      ? s.resetConfirmGroup(room?.code)
      : s.resetConfirmSolo;

    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm(message)) {
        performReset();
      }
      return;
    }

    Alert.alert(s.resetDialogTitle, message, [
      { text: s.cancel, style: 'cancel' },
      {
        text: s.resetAction,
        style: 'destructive',
        onPress: performReset,
      },
    ]);
  };

  const roomMatchesMap = useMemo(() => {
    const map = new Map();
    for (const m of Array.isArray(room?.matches) ? room.matches : []) {
      const likesCount = Number(m.likesCount) || 1;
      const isMatch =
        typeof m.isMatch === 'boolean' ? m.isMatch : likesCount >= requiredVotes;
      const isNearMatch =
        typeof m.isNearMatch === 'boolean'
          ? m.isNearMatch
          : likesCount > 0 && !isMatch;

      map.set(String(m.movieId), {
        likesCount,
        isMatch,
        isNearMatch,
      });
    }
    return map;
  }, [room?.matches, requiredVotes]);

  const candidateMovies = useMemo(() => {
    if (inGroupRoom) {
      return movieList.filter((m) => roomMatchesMap.has(String(m.id)));
    }
    return movieList.filter((m) => likedIds.includes(String(m.id)));
  }, [inGroupRoom, movieList, roomMatchesMap, likedIds]);

  const visibleMovies = candidateMovies.filter((m) => matchesFilters(m, filters));
  const hiddenCount = candidateMovies.length - visibleMovies.length;

  const withStats = visibleMovies.map((m) => {
    const idStr = String(m.id);
    const entry = roomMatchesMap.get(idStr);
    const matchedCount = inGroupRoom
      ? Math.min(roomMembersCount, entry?.likesCount ?? 1)
      : 1;

    return {
      id: idStr,
      title: m.title,
      genres:
        Array.isArray(m.genres) && m.genres.length > 0
          ? m.genres.map((g) => translateGenre(g)).join('/')
          : '',
      duration: formatDuration(m.duration),
      year: m.year,
      rating: m.rating,
      platform: m.platform,
      poster: m.poster,
      gradient: m.gradient,
      likedBy: members.slice(0, matchedCount).map((mem) => mem.id),
      matched: matchedCount,
      total: roomMembersCount,
      isMatch: inGroupRoom ? Boolean(entry?.isMatch) : true,
      isNearMatch: inGroupRoom ? Boolean(entry?.isNearMatch) : false,
    };
  });

  const full = withStats.filter((m) => m.isMatch);
  const partial = withStats.filter((m) => m.isNearMatch);

  const data =
    filter === 'full' ? full : filter === 'partial' ? partial : withStats;

  const topPick = [...withStats].sort((a, b) => b.matched - a.matched)[0];

  const toggleMatchRule = () => {
    const nextRule = room?.matchRule === 'all' ? 'any2' : 'all';
    updateRoomOnApi({ matchRule: nextRule });
  };

  const emptyText =
    withStats.length === 0 && candidateMovies.length > 0
      ? s.emptyFiltered
      : filter === 'partial' && inGroupRoom
      ? s.emptyPartial
      : inGroupRoom
      ? s.emptyGroup(room?.code)
      : s.emptySolo;

  const hasAnyMatches = candidateMovies.length > 0 || likedIds.length > 0;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      <FlatList
        data={data}
        key={isDesktop ? 'grid-2' : 'list-1'}
        numColumns={isDesktop ? 2 : 1}
        columnWrapperStyle={isDesktop ? styles.columnWrapper : undefined}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[styles.content, isDesktop && styles.contentDesktop]}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View>
            <View style={styles.headerRow}>
              <View style={styles.headerTextWrap}>
                <Text style={styles.title}>{s.title}</Text>
                <Text style={styles.subtitle}>
                  {inGroupRoom
                    ? s.subtitleGroup(room?.code, roomMembersCount, room?.capacity)
                    : s.subtitleSolo}
                </Text>
              </View>

              {hasAnyMatches && (
                <Pressable
                  style={({ pressed }) => [
                    styles.resetBtn,
                    pressed && styles.resetBtnPressed,
                  ]}
                  onPress={handleResetMatches}
                >
                  <MaterialCommunityIcons
                    name="delete-sweep-outline"
                    size={18}
                    color={colors.text}
                  />
                  <Text style={styles.resetBtnText}>{s.resetBtn}</Text>
                </Pressable>
              )}
            </View>

            {inGroupRoom && (
              <Pressable style={styles.ruleCard} onPress={toggleMatchRule}>
                <MaterialCommunityIcons
                  name="account-group"
                  size={18}
                  color={colors.primary}
                />
                <Text style={styles.ruleText}>
                  {s.matchRuleLabel}{' '}
                  {room?.matchRule === 'all'
                    ? s.matchAllMembers(roomMembersCount)
                    : s.matchAtLeast2}
                </Text>
                <Text style={styles.ruleAction}>{s.switchRule}</Text>
              </Pressable>
            )}

            {hiddenCount > 0 && (
              <View style={styles.filterNote}>
                <MaterialCommunityIcons
                  name="filter-variant"
                  size={16}
                  color={colors.primary}
                />
                <Text style={styles.filterNoteText}>
                  {s.hiddenPrefix} {hiddenCount} {pluralMovies(hiddenCount, s)}
                </Text>
              </View>
            )}

            {topPick && (
              <View style={styles.topCard}>
                <View style={styles.topIcon}>
                  <MaterialCommunityIcons
                    name="crown"
                    size={22}
                    color={colors.gold}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.topLabel}>
                    {inGroupRoom ? s.topPickGroup : s.topPickSolo}
                  </Text>
                  <Text style={styles.topTitle} numberOfLines={1}>
                    {topPick.title}
                  </Text>
                  <Text style={styles.topMeta}>
                    {inGroupRoom
                      ? s.topMetaGroup(topPick.matched, topPick.total)
                      : s.topMetaSolo}
                  </Text>
                </View>
              </View>
            )}

            {inGroupRoom && (
              <View style={styles.filterRow}>
                {filterTabs.map((f) => {
                  const active = filter === f.key;
                  return (
                    <Pressable
                      key={f.key}
                      style={[styles.filterChip, active && styles.filterChipActive]}
                      onPress={() => setFilter(f.key)}
                    >
                      <Text
                        style={[
                          styles.filterText,
                          active && styles.filterTextActive,
                        ]}
                      >
                        {f.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            )}
          </View>
        }
        renderItem={({ item }) => (
          <View style={isDesktop ? styles.colItem : undefined}>
            <MatchListItem
              match={item}
              members={members}
              onPlay={play}
              onPress={() => {
                const fullMovie = movieList.find((m) => String(m.id) === item.id);
                setDetailMovie(fullMovie || item);
              }}
            />
          </View>
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <MaterialCommunityIcons
              name="heart-off"
              size={56}
              color={colors.textMuted}
            />
            <Text style={styles.emptyText}>{emptyText}</Text>
          </View>
        }
      />

      <MovieDetailModal
        movie={detailMovie}
        visible={detailMovie != null}
        onClose={() => setDetailMovie(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 20,
    paddingTop: 60,
    paddingBottom: 40,
  },
  contentDesktop: {
    maxWidth: 1100,
    width: '100%',
    alignSelf: 'center',
    paddingHorizontal: 36,
  },
  columnWrapper: {
    gap: 16,
  },
  colItem: {
    flex: 1,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 18,
  },
  headerTextWrap: {
    flex: 1,
  },
  resetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.cardDark,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#34343C',
  },
  resetBtnPressed: {
    opacity: 0.78,
    transform: [{ scale: 0.97 }],
  },
  resetBtnText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '800',
  },
  ruleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.cardDark,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#2A2A2E',
  },
  ruleText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '700',
    flex: 1,
  },
  ruleAction: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '800',
  },
  filterNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.cardDark,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#2A2A2E',
  },
  filterNoteText: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '700',
    flex: 1,
  },
  title: {
    color: colors.text,
    fontSize: 26,
    fontWeight: '900',
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: 15,
    marginTop: 4,
  },
  topCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(245,197,24,0.35)',
  },
  topIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(245,197,24,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topLabel: {
    color: colors.gold,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1.5,
  },
  topTitle: {
    color: colors.text,
    fontSize: 19,
    fontWeight: '900',
    marginTop: 2,
  },
  topMeta: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '600',
    marginTop: 2,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 18,
  },
  filterChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: colors.cardDark,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  filterChipActive: {
    backgroundColor: colors.primary,
  },
  filterText: {
    color: colors.textMuted,
    fontSize: 12.5,
    fontWeight: '800',
    textAlign: 'center',
  },
  filterTextActive: {
    color: '#FFFFFF',
  },
  empty: {
    alignItems: 'center',
    gap: 12,
    marginTop: 60,
  },
  emptyText: {
    color: colors.textMuted,
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
    lineHeight: 24,
  },
});