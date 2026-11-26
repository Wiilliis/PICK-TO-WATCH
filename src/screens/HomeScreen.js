import React, { useMemo, useRef, useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  Image,
  Pressable,
  ScrollView,
} from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import SwipeDeck from '../components/SwipeDeck';
import ActionButtons from '../components/ActionButtons';
import MovieDetailModal from '../components/MovieDetailModal';
import {
  movies,
  loadMoviesFromApi,
  getLocalizedMovieDescription,
} from '../data/mock';
import { posterSource } from '../data/localPosters';
import { addLike, removeLike, clearLikes } from '../data/likesStore';
import { useFilters, setFilters, matchesFilters } from '../data/filtersStore';
import { useT } from '../data/languageStore';
import {
  ensureRoomSynced,
  voteMovieInRoom,
  resetRoomMatches,
} from '../data/roomStore';
import useIsDesktop from '../hooks/useIsDesktop';
import { colors } from '../theme/colors';

const CARD_WIDTH = 300;
const CARD_HEIGHT = 400;

const HOME_STRINGS = {
  sk: {
    movieDetailLabel: (title) => `Detail filmu ${title}`,
    searchLabel: 'Vyhľadávanie',
    filtersLabel: 'Filtre a prispôsobenie',
    undoLabel: 'Vrátiť posledný swipe',
  },
  en: {
    movieDetailLabel: (title) => `Movie details ${title}`,
    searchLabel: 'Search',
    filtersLabel: 'Filters and customization',
    undoLabel: 'Undo last swipe',
  },
};

function shuffleArray(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const MovieCard = React.memo(function MovieCard({
  movie,
  onOpenDetail,
  detailA11yLabel,
}) {
  const { lang, translateGenre } = useT();
  const [imgFailed, setImgFailed] = useState(false);
  const posterSrc = posterSource(movie.poster);
  const description = getLocalizedMovieDescription(movie, lang);

  const localizedGenres =
    Array.isArray(movie.genres) && movie.genres.length > 0
      ? movie.genres.map((g) => translateGenre(g)).join(' • ')
      : '';

  return (
    <Pressable
      style={styles.card}
      onPress={() => onOpenDetail?.(movie)}
      accessibilityLabel={detailA11yLabel(movie.title ?? '')}
    >
      <LinearGradient
        colors={movie.gradient || ['#C0392B', '#0B0B0D']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {!imgFailed && posterSrc != null && (
        <Image
          source={posterSrc}
          style={styles.poster}
          resizeMode="cover"
          onError={() => setImgFailed(true)}
        />
      )}

      <LinearGradient
        colors={['transparent', 'rgba(0,0,0,0.22)', 'rgba(0,0,0,0.94)']}
        style={styles.scrim}
      />

      <View style={styles.info}>
        <View style={styles.titleRow}>
          <Text style={styles.title} numberOfLines={1}>
            {movie.title ?? ''}
          </Text>
          <Text style={styles.year}>{movie.year ?? ''}</Text>
        </View>

        <View style={styles.metaRow}>
          {Number.isFinite(movie.rating) && (
            <View style={styles.rating}>
              <MaterialCommunityIcons name="star" size={14} color={colors.gold} />
              <Text style={styles.ratingText}>{movie.rating.toFixed(1)}</Text>
            </View>
          )}
          <Text style={styles.meta} numberOfLines={1}>
            {[
              localizedGenres,
              Number.isFinite(movie.duration)
                ? `${Math.floor(movie.duration / 60)}h ${movie.duration % 60}m`
                : '',
            ]
              .filter(Boolean)
              .join(' • ')}
          </Text>
        </View>

        {Boolean(description) && (
          <Text style={styles.description} numberOfLines={3}>
            {description}
          </Text>
        )}
      </View>
    </Pressable>
  );
});

export default function HomeScreen({ navigation }) {
  const deckRef = useRef(null);
  const historyRef = useRef([]);
  const isFocused = useIsFocused();
  const isDesktop = useIsDesktop();
  const filters = useFilters();
  const { lang, t } = useT();
  const extra = HOME_STRINGS[lang] || HOME_STRINGS.sk;

  const [movieList, setMovieList] = useState(movies);
  const [detailMovie, setDetailMovie] = useState(null);
  const [deckMode, setDeckMode] = useState('default');
  const [shuffleSeed, setShuffleSeed] = useState(0);
  const [canUndo, setCanUndo] = useState(false);

  const limitOptions = useMemo(
    () => [
      { label: '10', value: 10 },
      { label: '25', value: 25 },
      { label: '50', value: 50 },
      { label: '100', value: 100 },
      { label: t.limitAll, value: null },
    ],
    [t.limitAll]
  );

  const deckModes = useMemo(
    () => [
      { key: 'default', label: t.modeAll, icon: 'movie-open-outline' },
      { key: 'recent', label: t.modeRecent, icon: 'new-box' },
      { key: 'shuffle', label: t.modeShuffle, icon: 'shuffle-variant' },
    ],
    [t.modeAll, t.modeRecent, t.modeShuffle]
  );

  useEffect(() => {
    ensureRoomSynced();
  }, []);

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

  const shuffledBase = useMemo(() => {
    const base = Array.isArray(movieList) ? movieList : [];

    let matched = base.filter((m) => {
      if (!matchesFilters(m, filters)) return false;
      if (deckMode === 'recent' && !(Number(m.year) >= 2020)) return false;
      return true;
    });

    if (deckMode === 'recent') {
      matched = [...matched].sort(
        (a, b) => (Number(b.year) || 0) - (Number(a.year) || 0)
      );
    } else if (deckMode === 'shuffle') {
      matched = shuffleArray(matched);
    }

    return matched;
  }, [movieList, filters, deckMode, shuffleSeed]);

  const deckData = useMemo(() => {
    if (Number.isFinite(filters.deckLimit) && filters.deckLimit > 0) {
      return shuffledBase.slice(0, filters.deckLimit);
    }
    return shuffledBase;
  }, [shuffledBase, filters.deckLimit]);

  const filteredEmpty = deckData.length === 0;
  const [liked, setLiked] = useState(0);
  const [passed, setPassed] = useState(0);
  const [deckKey, setDeckKey] = useState(0);

  const filtersKey =
    `${filters.genreMode ?? 'OR'}|${filters.deckLimit ?? 'ALL'}|${filters.yearFrom}|${filters.minRating}|${filters.maxDuration}|` +
    `${deckMode}|${shuffleSeed}|` +
    [...filters.genres].sort().join(',');

  useEffect(() => {
    setLiked(0);
    setPassed(0);
    historyRef.current = [];
    setCanUndo(false);
  }, [filtersKey]);

  const submitRoomVote = useCallback(async (movie, isLike) => {
    if (!movie || movie.id == null) return;
    try {
      await voteMovieInRoom(movie.id, isLike);
    } catch (e) {
      // chyba hlasovania v izbe neblokuje lokálny swipe
    }
  }, []);

  const handleSwiped = useCallback(
    (dir, item) => {
      historyRef.current.push({ dir, item });
      setCanUndo(historyRef.current.length > 0);

      if (dir === 'right') {
        setLiked((n) => n + 1);
        if (item && item.id != null) {
          addLike(item.id);
          submitRoomVote(item, true);
        }
      } else if (dir === 'left') {
        setPassed((n) => n + 1);
        if (item && item.id != null) {
          submitRoomVote(item, false);
        }
      }
    },
    [submitRoomVote]
  );

  const handleUndo = useCallback(() => {
    const last = historyRef.current.pop();
    setCanUndo(historyRef.current.length > 0);
    if (!last) return;

    if (last.dir === 'right') {
      setLiked((n) => Math.max(0, n - 1));
      if (last.item?.id != null) {
        removeLike(last.item.id);
      }
    } else if (last.dir === 'left') {
      setPassed((n) => Math.max(0, n - 1));
    }

    deckRef.current?.undo?.();
  }, []);

  const restartDeck = useCallback(() => {
    if (deckMode === 'shuffle') {
      setShuffleSeed((s) => s + 1);
    }
    historyRef.current = [];
    setCanUndo(false);
    setDeckKey((k) => k + 1);
    setLiked(0);
    setPassed(0);
    clearLikes();
  }, [deckMode]);

  const handleSelectLimit = async (nextLimit) => {
    setFilters({ deckLimit: nextLimit });
    historyRef.current = [];
    setCanUndo(false);
    setDeckKey((k) => k + 1);
    setLiked(0);
    setPassed(0);
    clearLikes();
    try {
      await resetRoomMatches();
    } catch (e) {
      // lokálne vyčistenie ostane zachované aj pri výpadku API
    }
  };

  const handleSelectMode = (modeKey) => {
    setDeckMode(modeKey);
    if (modeKey === 'shuffle') {
      setShuffleSeed((s) => s + 1);
    }
  };

  const activeFiltersCount =
    (filters.genres?.length ?? 0) +
    (filters.yearFrom && filters.yearFrom > 1950 ? 1 : 0) +
    (filters.minRating && filters.minRating > 0 ? 1 : 0) +
    (filters.maxDuration && filters.maxDuration < 300 ? 1 : 0);

  const handleOpenDetail = useCallback((selected) => {
    setDetailMovie(selected);
  }, []);

  const renderMovieCard = useCallback(
    (movie) => (
      <MovieCard
        movie={movie}
        detailA11yLabel={extra.movieDetailLabel}
        onOpenDetail={handleOpenDetail}
      />
    ),
    [extra.movieDetailLabel, handleOpenDetail]
  );

  const swipeDeck = (
    <SwipeDeck
      key={`${deckKey}-${filtersKey}`}
      ref={deckRef}
      data={deckData}
      onSwiped={handleSwiped}
      cardStyle={[styles.cardSize, isDesktop && styles.cardFrame]}
      renderItem={renderMovieCard}
      emptyText={filteredEmpty ? t.emptyFiltered : t.emptyDone}
      onRestart={filteredEmpty ? undefined : restartDeck}
    />
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      <View style={[styles.header, isDesktop && styles.headerDesktop]}>
        <View style={styles.topBar}>
          <View style={styles.rightActions}>
            <Pressable
              style={({ pressed }) => [styles.iconBtn, pressed && styles.btnPressed]}
              onPress={restartDeck}
              accessibilityLabel={t.restart}
            >
              <MaterialCommunityIcons name="restart" size={20} color={colors.text} />
            </Pressable>

            <Pressable
              disabled={!canUndo}
              style={({ pressed }) => [
                styles.iconBtn,
                !canUndo && styles.iconBtnDisabled,
                pressed && canUndo && styles.btnPressed,
              ]}
              onPress={handleUndo}
              accessibilityLabel={extra.undoLabel}
            >
              <MaterialCommunityIcons
                name="undo"
                size={20}
                color={canUndo ? colors.text : colors.textMuted}
              />
            </Pressable>
          </View>

          <View style={styles.rightActions}>
            <Pressable
              style={({ pressed }) => [styles.iconBtn, pressed && styles.btnPressed]}
              onPress={() => navigation.navigate('MoviesList')}
              accessibilityLabel={extra.searchLabel}
            >
              <MaterialCommunityIcons
                name="magnify"
                size={20}
                color={colors.text}
              />
            </Pressable>

            <Pressable
              style={({ pressed }) => [
                styles.iconBtn,
                activeFiltersCount > 0 && styles.iconBtnAccent,
                pressed && styles.btnPressed,
              ]}
              onPress={() => navigation.navigate('Filters')}
              accessibilityLabel={extra.filtersLabel}
            >
              <MaterialCommunityIcons name="tune" size={20} color={colors.text} />
              {activeFiltersCount > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{activeFiltersCount}</Text>
                </View>
              )}
            </Pressable>
          </View>
        </View>

        <View style={styles.controlsBar}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalRow}
          >
            {deckModes.map((mode) => {
              const active = deckMode === mode.key;
              return (
                <Pressable
                  key={mode.key}
                  style={[styles.modeChip, active && styles.modeChipActive]}
                  onPress={() => handleSelectMode(mode.key)}
                >
                  <MaterialCommunityIcons
                    name={mode.icon}
                    size={14}
                    color={active ? '#FFFFFF' : colors.textMuted}
                  />
                  <Text style={[styles.modeText, active && styles.modeTextActive]}>
                    {mode.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <View style={styles.bottomMetaRow}>
            <Text style={styles.counter} numberOfLines={1}>
              ❤️ {liked} • ✕ {passed} • {Math.max(0, deckData.length - liked - passed)}
            </Text>

            <View style={styles.limitRow}>
              <Text style={styles.limitLabel}>{t.countLabel}</Text>
              {limitOptions.map((opt) => {
                const active = (filters.deckLimit ?? null) === opt.value;
                return (
                  <Pressable
                    key={String(opt.value ?? 'all')}
                    style={[styles.limitChip, active && styles.limitChipActive]}
                    onPress={() => handleSelectLimit(opt.value)}
                  >
                    <Text
                      style={[
                        styles.limitChipText,
                        active && styles.limitChipTextActive,
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>
      </View>

      <View style={styles.cardArea}>
        <View style={styles.deckWrapper}>{swipeDeck}</View>

        {isFocused && (
          <View style={styles.actionsWrapper}>
            <ActionButtons
              onNope={() => deckRef.current?.swipe('left')}
              onLike={() => deckRef.current?.swipe('right')}
            />
          </View>
        )}
      </View>

      <MovieDetailModal
        movie={detailMovie}
        visible={Boolean(detailMovie)}
        onClose={() => setDetailMovie(null)}
        onLike={(movie) => {
          if (movie?.id != null) {
            addLike(movie.id);
            setLiked((n) => n + 1);
            submitRoomVote(movie, true);
          }
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: 'column',
    backgroundColor: colors.background,
    overflow: 'visible',
  },
  header: {
    paddingTop: 44,
    paddingHorizontal: 16,
    gap: 8,
  },
  headerDesktop: {
    paddingTop: 22,
    maxWidth: 740,
    width: '100%',
    alignSelf: 'center',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  rightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.cardDark,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#2C2C32',
  },
  iconBtnDisabled: {
    opacity: 0.4,
  },
  iconBtnAccent: {
    borderColor: 'rgba(224,32,46,0.6)',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 4,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '900',
  },
  btnPressed: {
    opacity: 0.75,
    transform: [{ scale: 0.96 }],
  },
  controlsBar: {
    backgroundColor: colors.cardDark,
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#242429',
    gap: 7,
  },
  horizontalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 2,
  },
  modeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: '#2E2E35',
  },
  modeChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  modeText: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '700',
  },
  modeTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  bottomMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: 2,
  },
  counter: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '700',
  },
  limitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  limitLabel: {
    color: colors.textMuted,
    fontSize: 11.5,
    fontWeight: '700',
  },
  limitChip: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: '#2E2E35',
  },
  limitChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  limitChipText: {
    color: colors.textMuted,
    fontSize: 11.5,
    fontWeight: '700',
  },
  limitChipTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  cardArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'space-evenly',
    paddingTop: 14,
    paddingBottom: 16,
    overflow: 'visible',
  },
  deckWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionsWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 6,
  },
  cardSize: {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    alignSelf: 'center',
  },
  cardFrame: {
    borderWidth: 2,
    borderColor: '#2C2C2C',
    borderRadius: 22,
  },
  card: {
    ...StyleSheet.absoluteFill,
    backgroundColor: '#161922',
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 12,
  },
  poster: {
    width: '100%',
    height: '100%',
  },
  scrim: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 210,
  },
  info: {
    position: 'absolute',
    left: 18,
    right: 18,
    bottom: 16,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    color: colors.text,
    fontSize: 21,
    fontWeight: '900',
    flex: 1,
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 6,
  },
  year: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: '700',
    marginLeft: 8,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 5,
  },
  rating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  ratingText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '800',
  },
  meta: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 12.5,
    fontWeight: '600',
  },
  description: {
    color: 'rgba(255,255,255,0.86)',
    fontSize: 12,
    lineHeight: 16,
    marginTop: 7,
    fontWeight: '500',
  },
});