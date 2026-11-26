import React from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { colors } from '../theme/colors';

// Dvojica tlačidiel pod swipe kartou: preskočiť (X) a páči sa mi (srdce).
// Obe majú ROVNAKÚ veľkosť aj rovnaké zvýraznenie (červené pozadie + žiara).
// Watchlist (záložka / swipe nahor) bol odstránený – ostáva len Like / Dislike.
// Prop `only`: undefined = obe tlačidlá vedľa seba (mobil);
// 'nope' | 'like' = len jedno (desktope – bočné ovládanie pri karte).
export default function ActionButtons({ onNope, onLike, only }) {
  const showNope = only !== 'like';
  const showLike = only !== 'nope';

  return (
    <View style={[styles.row, only && styles.rowSolo]}>
      {showNope && (
        <Pressable
          style={({ pressed }) => [styles.circle, styles.nope, pressed && styles.pressed]}
          onPress={onNope}
          accessibilityLabel="Preskočiť"
        >
          <Ionicons name="close" size={40} color="#FFFFFF" />
        </Pressable>
      )}

      {showLike && (
        <Pressable
          style={({ pressed }) => [styles.circle, styles.accent, pressed && styles.pressed]}
          onPress={onLike}
          accessibilityLabel="Páči sa mi"
        >
          <MaterialCommunityIcons name="heart" size={42} color="#FFFFFF" />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 34,
    paddingVertical: 16,
    // Odstup od spodnej lišty rieši HomeScreen cez pružnú medzeru (spacerBottom)
  },
  // Spoločný kruh pre OBE tlačidlá – identická veľkosť 76×76.
  circle: {
    width: 76,
    height: 76,
    borderRadius: 100,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.cardDark,
  },
  // Keď sa renderuje len jedno tlačidlo (bočné ovládanie na desktope).
  rowSolo: {
    paddingVertical: 0,
  },
  // Zvýraznenie ako malo „srdce": červené pozadie + červená žiara.
  accent: {
    backgroundColor: colors.primary,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.5,
    shadowRadius: 12,
    elevation: 8,
  },
  // Dislike: ČIERNE pozadie + biely X (bez žiary).
  nope: {
    backgroundColor: '#000000',
  },
  pressed: {
    transform: [{ scale: 0.94 }],
    opacity: 0.9,
  },
});
