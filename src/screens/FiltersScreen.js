import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, StatusBar } from 'react-native';
import Slider from '@react-native-community/slider';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors } from '../theme/colors';
import { genres as mockGenres, movies, loadMoviesFromApi } from '../data/mock';
import { useFilters, setFilters, resetFilters, matchesFilters } from '../data/filtersStore';
import { useT, toggleLanguage } from '../data/languageStore';

const SAFE_GENRES = [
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

export default function FiltersScreen() {
  const filters = useFilters();
  const { lang, t, translateGenre } = useT();
  const [movieList, setMovieList] = useState(Array.isArray(movies) ? movies : []);

  const genreList =
    Array.isArray(mockGenres) && mockGenres.length > 0 ? mockGenres : SAFE_GENRES;
  const selectedGenres = Array.isArray(filters?.genres) ? filters.genres : [];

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

  const toggleGenre = (g) => {
    const next = selectedGenres.includes(g)
      ? selectedGenres.filter((x) => x !== g)
      : [...selectedGenres, g];
    setFilters({ genres: next });
  };

  const resetAll = () => resetFilters();

  const matchCount = Array.isArray(movieList)
    ? movieList.filter((m) => matchesFilters(m, filters)).length
    : 0;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <StatusBar barStyle="light-content" />

      <View style={styles.headerRow}>
        <View style={styles.headerTextCol}>
          <Text style={styles.title}>{t.filtersTitle}</Text>
          <Text style={styles.subtitle}>{t.filtersSubtitle}</Text>
        </View>
        <View style={styles.headerActions}>
          <Pressable style={styles.resetBtn} onPress={toggleLanguage}>
            <MaterialCommunityIcons name="translate" size={16} color={colors.text} />
            <Text style={styles.resetText}>{lang.toUpperCase()}</Text>
          </Pressable>
          <Pressable style={styles.resetBtn} onPress={resetAll}>
            <MaterialCommunityIcons name="restart" size={16} color={colors.text} />
            <Text style={styles.resetText}>{t.reset}</Text>
          </Pressable>
        </View>
      </View>

      {/* Minimálny rok vydania */}
      <View style={styles.lengthHeader}>
        <View style={styles.labelRow}>
          <MaterialCommunityIcons name="calendar-star" size={18} color={colors.primary} />
          <Text style={styles.label}>{t.yearFrom}</Text>
        </View>
        <Text style={styles.lengthValue}>{filters.yearFrom}</Text>
      </View>
      <Slider
        style={styles.slider}
        minimumValue={1950}
        maximumValue={2026}
        step={1}
        value={filters.yearFrom}
        onValueChange={(v) => setFilters({ yearFrom: Math.round(v) })}
        onSlidingComplete={(v) => setFilters({ yearFrom: Math.round(v) })}
        minimumTrackTintColor="#FFFFFF"
        maximumTrackTintColor="#3A3A3E"
        thumbTintColor="#8A8A8E"
      />

      {/* Minimálne hodnotenie */}
      <View style={styles.lengthHeader}>
        <View style={styles.labelRow}>
          <MaterialCommunityIcons name="star" size={18} color={colors.gold} />
          <Text style={styles.label}>{t.minRating}</Text>
        </View>
        <View style={styles.ratingValue}>
          <MaterialCommunityIcons name="star" size={16} color={colors.gold} />
          <Text style={[styles.lengthValue, { color: colors.gold }]}>
            {Number(filters.minRating ?? 0).toFixed(1)}
          </Text>
        </View>
      </View>
      <Slider
        style={styles.slider}
        minimumValue={0}
        maximumValue={10}
        step={0.1}
        value={filters.minRating}
        onValueChange={(v) => setFilters({ minRating: Math.round(v * 10) / 10 })}
        onSlidingComplete={(v) => setFilters({ minRating: Math.round(v * 10) / 10 })}
        minimumTrackTintColor="#F5C518"
        maximumTrackTintColor="#3A3A3E"
        thumbTintColor="#F5C518"
      />

      {/* Maximálna dĺžka */}
      <View style={styles.lengthHeader}>
        <View style={styles.labelRow}>
          <MaterialCommunityIcons name="clock-outline" size={18} color={colors.primary} />
          <Text style={styles.label}>{t.maxDuration}</Text>
        </View>
        <Text style={styles.lengthValue}>{filters.maxDuration}min</Text>
      </View>
      <Slider
        style={styles.slider}
        minimumValue={60}
        maximumValue={240}
        step={10}
        value={filters.maxDuration}
        onValueChange={(v) => setFilters({ maxDuration: Math.round(v) })}
        onSlidingComplete={(v) => setFilters({ maxDuration: Math.round(v) })}
        minimumTrackTintColor="#FFFFFF"
        maximumTrackTintColor="#3A3A3E"
        thumbTintColor="#8A8A8E"
      />

      {/* Obľúbené žánre */}
      <Text style={[styles.label, { marginTop: 34, marginBottom: 18 }]}>
        {t.favoriteGenres}
      </Text>
      <View style={styles.genreGrid}>
        {genreList.map((g) => {
          const active = selectedGenres.includes(g);
          return (
            <Pressable
              key={g}
              style={[styles.genre, active ? styles.genreActive : styles.genreInactive]}
              onPress={() => toggleGenre(g)}
            >
              <Text style={styles.genreText} numberOfLines={1}>
                {translateGenre(g)}
              </Text>
              {active && (
                <MaterialCommunityIcons
                  name="check"
                  size={20}
                  color="#FFFFFF"
                  style={styles.genreCheck}
                />
              )}
            </Pressable>
          );
        })}
      </View>

      {/* Súhrn aktuálnych filtrov */}
      <View style={styles.summary}>
        <Text style={styles.summaryTitle}>{t.currentFilters}</Text>
        <Text style={styles.summaryText}>
          {t.fromYear} {filters.yearFrom} • {t.ratingAtLeast}{' '}
          {Number(filters.minRating ?? 0).toFixed(1)} • {t.upTo} {filters.maxDuration} min
        </Text>
        <Text style={styles.summaryText}>
          {selectedGenres.length > 0
            ? selectedGenres.map((g) => translateGenre(g)).join(', ')
            : t.noFavoriteGenres}
        </Text>
        <Text style={styles.matchCount}>
          {matchCount > 0
            ? `🎯 ${matchCount} ${t.matchesCountSuffix}`
            : t.noMatchesFilter}
        </Text>
      </View>
    </ScrollView>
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
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  headerTextCol: {
    flex: 1,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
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
  resetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.card,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 18,
    marginTop: 4,
  },
  resetText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '800',
  },
  lengthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 30,
    marginBottom: 8,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  label: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '800',
  },
  ratingValue: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  lengthValue: {
    color: colors.primary,
    fontSize: 18,
    fontWeight: '900',
  },
  slider: {
    width: '100%',
    height: 40,
  },
  genreGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  genre: {
    width: '47.5%',
    height: 54,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  genreActive: {
    backgroundColor: colors.primary,
  },
  genreInactive: {
    backgroundColor: colors.purple,
  },
  genreText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '900',
  },
  genreCheck: {
    position: 'absolute',
    right: 12,
  },
  summary: {
    backgroundColor: colors.cardDark,
    borderRadius: 16,
    padding: 16,
    marginTop: 28,
    gap: 5,
    borderWidth: 1,
    borderColor: '#2A2A2E',
  },
  summaryTitle: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  summaryText: {
    color: colors.text,
    fontSize: 14.5,
    fontWeight: '700',
  },
  matchCount: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '800',
    marginTop: 6,
  },
});