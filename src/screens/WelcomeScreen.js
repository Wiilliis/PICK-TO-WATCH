import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useT, setLanguage } from '../data/languageStore';
import { colors } from '../theme/colors';

export default function WelcomeScreen({
  navigation,
  onEnterRoom,
  onContinue,
  onLogin,
  onRegister,
}) {
  const { lang } = useT();
  const currentLang = (lang || 'sk').toLowerCase();

  const handleSelectLang = (code) => {
    setLanguage(code);
  };

  const handlePrimaryAction = () => {
    if (typeof onEnterRoom === 'function') {
      onEnterRoom();
      return;
    }
    if (typeof onLogin === 'function') {
      onLogin();
      return;
    }
    navigation?.navigate?.('Login');
  };

  const handleSecondaryAction = () => {
    if (typeof onContinue === 'function') {
      onContinue();
      return;
    }
    if (typeof onRegister === 'function') {
      onRegister();
      return;
    }
    navigation?.navigate?.('Main', { screen: 'Home' });
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <View style={styles.container}>
        {/* Horný riadok – prepínač jazyka vpravo */}
        <View style={styles.topBar}>
          <View style={styles.langSwitch}>
            {['sk', 'en'].map((code) => {
              const active = currentLang === code;
              return (
                <Pressable
                  key={code}
                  style={[styles.langChip, active && styles.langChipActive]}
                  onPress={() => handleSelectLang(code)}
                >
                  <Text style={[styles.langText, active && styles.langTextActive]}>
                    {code.toUpperCase()}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Stredná časť – vycentrované logo */}
        <View style={styles.centerBlock}>
          <View style={styles.logoBox}>
            <MaterialCommunityIcons
              name="movie-open"
              size={64}
              color="#0B0B0D"
            />
          </View>
        </View>

        {/* Spodná akčná časť */}
        <View style={styles.bottomBlock}>
          <Pressable
            style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}
            onPress={handlePrimaryAction}
          >
            <Text style={styles.primaryBtnText}>
              {currentLang === 'en' ? 'LOGIN' : 'PRIHLÁSIŤ SA'}
            </Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [styles.secondaryBtn, pressed && styles.pressed]}
            onPress={handleSecondaryAction}
          >
            <Text style={styles.secondaryBtnText}>
              {currentLang === 'en' ? 'SIGN UP' : 'ZAREGISTROVAŤ SA'}
            </Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 14,
    paddingBottom: 44,
    justifyContent: 'space-between',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: 6,
  },
  langSwitch: {
    flexDirection: 'row',
    backgroundColor: '#16161A',
    borderRadius: 10,
    padding: 3,
    borderWidth: 1,
    borderColor: '#2B2B32',
  },
  langChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  langChipActive: {
    backgroundColor: colors.primary,
  },
  langText: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '800',
  },
  langTextActive: {
    color: '#FFFFFF',
  },
  centerBlock: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 24,
  },
  logoBox: {
    width: 132,
    height: 132,
    borderRadius: 30,
    backgroundColor: '#FF2E3B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomBlock: {
    width: '100%',
    maxWidth: 360,
    alignSelf: 'center',
    gap: 12,
    marginBottom: 16,
  },
  primaryBtn: {
    backgroundColor: '#FF2E3B',
    paddingVertical: 15,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  secondaryBtn: {
    backgroundColor: 'rgba(255,255,255,0.04)',
    paddingVertical: 15,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#FF2E3B',
  },
  secondaryBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  pressed: {
    opacity: 0.8,
    transform: [{ scale: 0.98 }],
  },
});