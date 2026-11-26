import React, { useEffect } from 'react';
import { View, Text, StyleSheet, StatusBar } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Logo from '../components/Logo';
import { colors } from '../theme/colors';

// Úvodná (splash) obrazovka – po chvíli sama prejde na uvítaciu obrazovku.
export default function SplashScreen({ navigation }) {
  useEffect(() => {
    const t = setTimeout(() => {
      navigation.replace('Welcome');
    }, 2200);
    return () => clearTimeout(t);
  }, [navigation]);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      {/* jemný červený „glow" za logom */}
      <LinearGradient
        colors={[colors.backgroundGlow, 'transparent']}
        style={styles.glow}
        pointerEvents="none"
      />
      <Text style={styles.title}>PICK TO WATCH</Text>
      <Logo size={190} iconSize={104} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glow: {
    position: 'absolute',
    top: '0%',
    left: 0,
    right: 0,
    height: 560,
  },
  title: {
    color: colors.text,
    fontSize: 40,
    fontWeight: '900',
    letterSpacing: 2,
    marginBottom: 60,
  },
});
