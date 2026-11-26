import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  FlatList,
  Image,
  Pressable,
  StatusBar,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { movies as initialMovies, loadMoviesFromApi } from '../data/mock';
import { posterSource } from '../data/localPosters';
import { addLike } from '../data/likesStore';
import { useT } from '../data/languageStore';
import MovieDetailModal from '../components/MovieDetailModal';
import { colors } from '../theme/colors';

const MOVIES_LIST_STRINGS = {
  sk: {
    heading: 'FILMY',
    searchPlaceholder: 'Hľadať podľa názvu...',
    backLabel: 'Späť',
    movieDetailLabel: (title) => `Detail filmu ${title}`,
    addFavoriteLabel: (title) => `Pridať ${title} do obľúbených`,
    emptySearch: (q) => `Nenašli sa žiadne filmy pre „${q}“`,
  },
  en: {
    heading: 'MOVIES',
    searchPlaceholder: 'Search by title...',
    backLabel: 'Back',
    movieDetailLabel: (title) => `Movie details ${title}`,
    addFavoriteLabel: (title) => `Add ${title} to favorites`,
    emptySearch: (q) => `No movies found for „${q}“`,
  },
};

function MovieRow({ movie, onPress, onLike, isLiked, translateGenre, strings }) {
  const [imgFailed, setImgFailed] = useState(false);
  const posterSrc = posterSource(movie.poster);

  const localizedGenres =
    Array.isArray(movie.genres) && movie.genres.length > 0
      ? movie.genres.slice(0, 2).map((g) => translateGenre(g)).join(' • ')
      : '';

  const metaText = [
    movie.year ?? '',
    localizedGenres,
    Number.isFinite(movie.duration)
      ? `${Math.floor(movie.duration / 60)}h ${movie.duration % 60}m`
      : '',
  ]
    .filter(Boolean)
    .join(' • ');

  return (
    <Pressable
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
      onPress={() => onPress(movie)}
      accessibilityLabel={strings.movieDetailLabel(movie.title ?? '')}
    >
      {!imgFailed && posterSrc != null ? (
        <Image
          source={posterSrc}
          style={styles.thumb}
          resizeMode="cover"
          onError={() => setImgFailed(true)}
        />
      ) : (
        <View style={[styles.thumb, styles.thumbFallback]}>
          <MaterialCommunityIcons name="filmstrip" size={24} color={colors.textMuted} />
        </View>
      )}

      <View style={styles.rowContent}>
        <Text style={styles.movieTitle} numberOfLines={1}>
          {movie.title ?? ''}
        </Text>
        <Text style={styles.movieMeta} numberOfLines={1}>
          {metaText}
        </Text>
        {Number.isFinite(movie.rating) && (
          <View style={styles.ratingRow}>
            <MaterialCommunityIcons name="star" size={14} color={colors.gold} />
            <Text style={styles.ratingText}>{movie.rating.toFixed(1)}</Text>
          </View>
        )}
      </View>

      <Pressable
        style={({ pressed }) => [
          styles.likeBtn,
          isLiked && styles.likeBtnActive,
          pressed && styles.pressed,
        ]}
        onPress={(e) => {
          e.stopPropagation?.();
          onLike(movie);
        }}
        accessibilityLabel={strings.addFavoriteLabel(movie.title ?? '')}
      >
        <MaterialCommunityIcons
          name={isLiked ? 'heart' : 'heart-outline'}
          size={20}
          color="#FFFFFF"
        />
      </Pressable>
    </Pressable>
  );
}

export default function MoviesListScreen({ navigation }) {
  const { lang, translateGenre } = useT();
  const strings = MOVIES_LIST_STRINGS[lang] || MOVIES_LIST_STRINGS.sk;

  const [movieList, setMovieList] = useState(initialMovies);
  const [query, setQuery] = useState('');
  const [likedIds, setLikedIds] = useState(() => new Set());
  const [selectedMovie, setSelectedMovie] = useState(null);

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

  const filteredMovies = useMemo(() => {
    const list = Array.isArray(movieList) ? movieList : [];
    const normalized = query.trim().toLowerCase();
    if (!normalized) return list;
    return list.filter((m) => String(m.title ?? '').toLowerCase().includes(normalized));
  }, [movieList, query]);

  const handleLikeMovie = (movie) => {
    if (!movie || movie.id == null) return;
    addLike(movie.id);
    setLikedIds((prev) => {
      const next = new Set(prev);
      next.add(movie.id);
      return next;
    });
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      <View style={styles.header}>
        <View style={styles.headerLeft}>
          {navigation?.canGoBack() && (
            <Pressable
              style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
              onPress={() => navigation.goBack()}
              accessibilityLabel={strings.backLabel}
            >
              <MaterialCommunityIcons name="arrow-left" size={20} color={colors.text} />
            </Pressable>
          )}
          <Text style={styles.heading}>{strings.heading}</Text>
        </View>
        <Text style={styles.count}>
          {filteredMovies.length} / {movieList.length}
        </Text>
      </View>

      <View style={styles.searchBox}>
        <MaterialCommunityIcons name="magnify" size={20} color={colors.textMuted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={strings.searchPlaceholder}
          placeholderTextColor={colors.textMuted}
          style={styles.input}
          autoCorrect={false}
          clearButtonMode="while-editing"
        />
        {query.length > 0 && (
          <Pressable onPress={() => setQuery('')} hitSlop={8}>
            <MaterialCommunityIcons name="close-circle" size={18} color={colors.textMuted} />
          </Pressable>
        )}
      </View>

      <FlatList
        data={filteredMovies}
        keyExtractor={(item, index) => String(item.id ?? `movie-${index}`)}
        renderItem={({ item }) => (
          <MovieRow
            movie={item}
            translateGenre={translateGenre}
            strings={strings}
            onPress={(movie) => setSelectedMovie(movie)}
            onLike={handleLikeMovie}
            isLiked={likedIds.has(item.id)}
          />
        )}
        contentContainerStyle={styles.listContent}
        initialNumToRender={12}
        maxToRenderPerBatch={15}
        windowSize={7}
        removeClippedSubviews
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <MaterialCommunityIcons name="movie-search-outline" size={48} color={colors.textMuted} />
            <Text style={styles.emptyText}>{strings.emptySearch(query)}</Text>
          </View>
        }
      />

      <MovieDetailModal
        movie={selectedMovie}
        visible={Boolean(selectedMovie)}
        onClose={() => setSelectedMovie(null)}
        onLike={handleLikeMovie}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    paddingTop: 56,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.cardDark,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#2C2C2C',
  },
  heading: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: 2,
  },
  count: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '700',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    marginBottom: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: colors.cardDark,
    borderWidth: 1,
    borderColor: '#2C2C2C',
  },
  input: {
    flex: 1,
    color: colors.text,
    fontSize: 15,
    padding: 0,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 28,
    gap: 10,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.cardDark,
    borderRadius: 14,
    padding: 10,
    borderWidth: 1,
    borderColor: '#24242B',
  },
  rowPressed: {
    opacity: 0.85,
  },
  thumb: {
    width: 52,
    height: 76,
    borderRadius: 8,
    backgroundColor: '#161922',
  },
  thumbFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowContent: {
    flex: 1,
    marginLeft: 12,
    marginRight: 8,
  },
  movieTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '800',
  },
  movieMeta: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 3,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 5,
  },
  ratingText: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '700',
  },
  likeBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  likeBtnActive: {
    opacity: 0.9,
  },
  pressed: {
    opacity: 0.75,
    transform: [{ scale: 0.96 }],
  },
  emptyBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    gap: 10,
  },
  emptyText: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
});