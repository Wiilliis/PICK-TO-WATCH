import React, { useEffect, useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  Image,
  ScrollView,
  Pressable,
  useWindowDimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { posterSource } from '../data/localPosters';
import { addLike } from '../data/likesStore';
import { useT } from '../data/languageStore';
import { colors } from '../theme/colors';

const MODAL_STRINGS = {
  sk: {
    topLabel: 'DETAIL FILMU',
    closeLabel: 'Zavrieť detail filmu',
    untitled: 'Bez názvu',
    availableOn: 'Dostupné na:',
    descriptionHeading: 'Popis filmu',
    noDescription: 'Popis pre tento film zatiaľ nie je dostupný.',
    addToFavorites: 'Pridať do obľúbených',
  },
  en: {
    topLabel: 'MOVIE DETAILS',
    closeLabel: 'Close movie details',
    untitled: 'Untitled',
    availableOn: 'Available on:',
    descriptionHeading: 'Movie description',
    noDescription: 'No description is available for this movie yet.',
    addToFavorites: 'Add to favorites',
  },
};

function resolveMovieDescription(movie) {
  if (!movie) return '';
  const raw =
    movie.description ??
    movie.overview ??
    movie.plot ??
    movie.synopsis ??
    '';
  return typeof raw === 'string' ? raw.trim() : '';
}

export default function MovieDetailModal({ movie, visible, onClose, onLike }) {
  const [imgFailed, setImgFailed] = useState(false);
  const { width } = useWindowDimensions();
  const isWide = width >= 700;
  const { lang, translateGenre } = useT();
  const s = MODAL_STRINGS[lang] || MODAL_STRINGS.sk;

  useEffect(() => {
    setImgFailed(false);
  }, [movie?.id]);

  if (!movie) return null;

  const posterSrc = posterSource(movie.poster);
  const genres = Array.isArray(movie.genres) ? movie.genres : [];
  const platforms = Array.isArray(movie.platforms) ? movie.platforms : [];
  const durationText = Number.isFinite(movie.duration)
    ? `${Math.floor(movie.duration / 60)}h ${movie.duration % 60}m`
    : null;
  const description = resolveMovieDescription(movie);

  const handleAddToLikes = () => {
    if (movie.id != null) {
      addLike(movie.id);
    }
    if (onLike) {
      onLike(movie);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <Pressable style={styles.backdropTap} onPress={onClose} />

        <View style={[styles.sheet, isWide && styles.sheetWide]}>
          <View style={styles.topBar}>
            <Text style={styles.topLabel} numberOfLines={1}>
              {s.topLabel}
            </Text>
            <Pressable
              style={({ pressed }) => [styles.closeBtn, pressed && styles.pressed]}
              onPress={onClose}
              accessibilityLabel={s.closeLabel}
            >
              <MaterialCommunityIcons name="close" size={22} color={colors.text} />
            </Pressable>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.content}
          >
            <View style={[styles.posterBox, isWide && styles.posterBoxWide]}>
              <LinearGradient
                colors={movie.gradient || ['#232530', '#0B0B0D']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />

              {!imgFailed && posterSrc != null ? (
                <Image
                  source={posterSrc}
                  style={styles.poster}
                  resizeMode="contain"
                  onError={() => setImgFailed(true)}
                />
              ) : (
                <View style={styles.posterFallback}>
                  <MaterialCommunityIcons
                    name="filmstrip"
                    size={54}
                    color={colors.textMuted}
                  />
                </View>
              )}
            </View>

            <View style={styles.titleBlock}>
              <Text style={styles.title}>{movie.title ?? s.untitled}</Text>
              {movie.year ? <Text style={styles.year}>{movie.year}</Text> : null}
            </View>

            <View style={styles.badgesRow}>
              {Number.isFinite(movie.rating) && (
                <View style={styles.ratingBadge}>
                  <MaterialCommunityIcons name="star" size={16} color={colors.gold} />
                  <Text style={styles.ratingText}>{movie.rating.toFixed(1)}</Text>
                </View>
              )}

              {durationText && (
                <View style={styles.metaBadge}>
                  <MaterialCommunityIcons
                    name="clock-outline"
                    size={15}
                    color={colors.textMuted}
                  />
                  <Text style={styles.metaBadgeText}>{durationText}</Text>
                </View>
              )}
            </View>

            {genres.length > 0 && (
              <View style={styles.genresWrap}>
                {genres.map((genre) => (
                  <View key={String(genre)} style={styles.genreChip}>
                    <Text style={styles.genreText}>{translateGenre(genre)}</Text>
                  </View>
                ))}
              </View>
            )}

            {platforms.length > 0 && (
              <View style={styles.platformsWrap}>
                <Text style={styles.platformLabel}>{s.availableOn}</Text>
                <Text style={styles.platformValue}>{platforms.join(', ')}</Text>
              </View>
            )}

            <View style={styles.descriptionCard}>
              <Text style={styles.sectionHeading}>{s.descriptionHeading}</Text>
              <Text style={styles.overview}>
                {description || s.noDescription}
              </Text>
            </View>

            <Pressable
              style={({ pressed }) => [styles.likeActionBtn, pressed && styles.pressed]}
              onPress={handleAddToLikes}
            >
              <MaterialCommunityIcons name="heart" size={20} color="#FFFFFF" />
              <Text style={styles.likeActionText}>{s.addToFavorites}</Text>
            </Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
  },
  backdropTap: {
    flex: 1,
  },
  sheet: {
    maxHeight: '90%',
    backgroundColor: colors.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderColor: '#26262F',
    overflow: 'hidden',
  },
  sheetWide: {
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
    borderRadius: 24,
    marginBottom: 24,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#1E1E26',
  },
  topLabel: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.cardDark,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#2E2E38',
  },
  content: {
    padding: 18,
    paddingBottom: 32,
  },
  posterBox: {
    width: 210,
    height: 310,
    alignSelf: 'center',
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: colors.cardDark,
    borderWidth: 1,
    borderColor: '#2A2A35',
  },
  posterBoxWide: {
    width: 225,
    height: 330,
  },
  poster: {
    width: '100%',
    height: '100%',
  },
  posterFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleBlock: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 16,
  },
  title: {
    flex: 1,
    color: colors.text,
    fontSize: 24,
    fontWeight: '900',
  },
  year: {
    color: colors.textMuted,
    fontSize: 16,
    fontWeight: '700',
  },
  badgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 10,
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.cardDark,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#2E2E38',
  },
  ratingText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '800',
  },
  metaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.cardDark,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#2E2E38',
  },
  metaBadgeText: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '700',
  },
  genresWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 14,
  },
  genreChip: {
    backgroundColor: colors.cardDark,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#2F2F3A',
  },
  genreText: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '700',
  },
  platformsWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 12,
  },
  platformLabel: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '700',
  },
  platformValue: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '800',
  },
  descriptionCard: {
    marginTop: 16,
    backgroundColor: colors.cardDark,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#2B2B36',
  },
  sectionHeading: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 6,
  },
  overview: {
    color: 'rgba(255,255,255,0.86)',
    fontSize: 14,
    lineHeight: 21,
  },
  likeActionBtn: {
    marginTop: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.primary,
    paddingVertical: 14,
    borderRadius: 14,
  },
  likeActionText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  pressed: {
    opacity: 0.78,
    transform: [{ scale: 0.97 }],
  },
});