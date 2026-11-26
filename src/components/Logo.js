import React from 'react';
import { View, StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors } from '../theme/colors';

// Logo Pick to Watch – červený zaoblený štvorci s čiernou filmovou klapkou.
export default function Logo({ size = 200, iconSize = 110 }) {
  return (
    <View
      style={[
        styles.box,
        {
          width: size,
          height: size,
          borderRadius: size * 0.24,
        },
      ]}
    >
      <MaterialCommunityIcons
        name="movie-open"
        size={iconSize}
        color="#0B0B0D"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    // jemný tieň, aby logo "vystúpilo" z pozadia
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.4,
    shadowRadius: 25,
    elevation: 10,
  },
});
