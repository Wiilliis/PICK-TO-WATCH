import React, { useState } from 'react';
import { View, Image, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { posterSource } from '../data/localPosters';
import { colors } from '../theme/colors';

// Komponent plagátu filmu.
// Zobrazí lokálnu kópiu plagátu (offline) alebo vzdialený obrázok;
// ak sa nič nenačíta, zostane farebný gradient s názvom filmu.
export default function Poster({ movie, style, borderRadius = 24, showTitle = true }) {
  const [failed, setFailed] = useState(false);
  const gradient = movie.gradient || ['#C0392B', '#0B0B0D'];
  const src = posterSource(movie.poster);

  return (
    <View style={[styles.container, { borderRadius }, style]}>
      <LinearGradient
        colors={gradient}
        style={[StyleSheet.absoluteFill, { borderRadius }]}
      />
      {showTitle && (
        <View style={styles.titleWrap} pointerEvents="none">
          <Text style={styles.title} numberOfLines={3}>
            {movie.title}
          </Text>
          {movie.genres ? (
            <Text style={styles.genres}>
              {Array.isArray(movie.genres) ? movie.genres.join(' • ') : movie.genres}
            </Text>
          ) : null}
        </View>
      )}
      {!failed && src != null && (
        <Image
          source={src}
          // width/height 100% je NUTNÉ: react-native-web vloží do stylu
          // prirodzené rozmery assetu (napr. 780×1170) a bez explicitnej
          // veľkosti by sa plagát vykreslil v rohu a kontajner ho orezal
          // („zoom"). S 100% + resizeMode="cover" sedí presne v miniatúre.
          style={[StyleSheet.absoluteFill, { borderRadius, width: '100%', height: '100%' }]}
          resizeMode="cover"
          onError={() => setFailed(true)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    backgroundColor: colors.card,
  },
  titleWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  title: {
    color: colors.text,
    fontSize: 26,
    fontWeight: '900',
    textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 6,
  },
  genres: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 14,
    marginTop: 8,
    fontWeight: '600',
  },
});
