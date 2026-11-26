import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { loginUser, loginGuest } from '../data/authStore';
import { useT } from '../data/languageStore';
import Logo from '../components/Logo';

const LOGIN_STRINGS = {
  sk: {
    missingCredentials: 'Prosím, zadaj svoj e-mail a heslo.',
    missingUsername: 'Prosím, zadaj svoju prezývku.',
    subtitleRegister: 'Vytvor si účet a vyberajte filmy spoločne',
    subtitleLogin: 'Vitaj späť! Prihlás sa do svojho účtu',
    usernamePlaceholder: 'Tvoja prezývka',
    emailPlaceholder: 'E-mail',
    passwordPlaceholder: 'Heslo',
    submitRegister: 'ZAREGISTROVAŤ SA',
    submitLogin: 'PRIHLÁSIŤ SA',
    guestButton: 'Pokračovať ako hosť',
    haveAccount: 'Už máš účet? ',
    noAccount: 'Ešte nemáš účet? ',
    switchToLogin: 'Prihlás sa',
    switchToRegister: 'Zaregistruj sa',
  },
  en: {
    missingCredentials: 'Please enter your email and password.',
    missingUsername: 'Please enter your nickname.',
    subtitleRegister: 'Create an account and pick movies together',
    subtitleLogin: 'Welcome back! Sign in to your account',
    usernamePlaceholder: 'Your nickname',
    emailPlaceholder: 'Email',
    passwordPlaceholder: 'Password',
    submitRegister: 'SIGN UP',
    submitLogin: 'LOGIN',
    guestButton: 'Continue as guest',
    haveAccount: 'Already have an account? ',
    noAccount: "Don't have an account yet? ",
    switchToLogin: 'Login',
    switchToRegister: 'Sign up',
  },
};

// Prihlásenie / Registrácia v jednej obrazovke (prepínač hore dole).
// – Firebase Auth zatiaľ nie je nakonfigurované, používa sa lokálny stav
//   v src/data/authStore.js (pri presmerovaní na hlavnú obrazovku).
// – Chyby sa ukazujú priamo vo formulári (Alert na webe nevidno).
export default function LoginScreen({ navigation, route, onLoginSuccess }) {
  const { lang } = useT();
  const s = LOGIN_STRINGS[lang] || LOGIN_STRINGS.sk;

  // mode: 'login' | 'register' (z Welcome obrazovky)
  const [isRegistering, setIsRegistering] = useState(
    route?.params?.mode === 'register'
  );
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const finishLogin = (user) => {
    if (onLoginSuccess) {
      // Voliteľný callback (napr. pre testy) – inak štandardná cesta.
      onLoginSuccess(user);
      return;
    }
    // Lokálny stav prihlásenia. Keď bude Firebase:
    //   await signInWithEmailAndPassword(auth, email, password)
    //   alebo createUserWithEmailAndPassword(auth, email, password)
    if (user.guest) loginGuest();
    else loginUser(user);
    // Priamo na hlavnú Swipe obrazovku (bez možnosti ísť späť na login).
    navigation?.replace('Main');
  };

  const handleAuth = () => {
    if (!email.trim() || !password.trim()) {
      setError(s.missingCredentials);
      return;
    }
    if (isRegistering && !username.trim()) {
      setError(s.missingUsername);
      return;
    }
    setError('');
    finishLogin({
      email: email.trim(),
      username: isRegistering ? username.trim() : undefined,
    });
  };

  const handleGuest = () => {
    setError('');
    finishLogin({ guest: true });
  };

  const change = (setter) => (value) => {
    setter(value);
    if (error) setError('');
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.innerContainer}
      >
        {/* Horné tlačidlo späť */}
        {navigation?.canGoBack?.() && (
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
          </TouchableOpacity>
        )}

        {/* Logo a nadpis */}
        <View style={styles.header}>
          <View style={styles.logoWrap}>
            <Logo size={88} iconSize={46} />
          </View>
          <Text style={styles.appName}>PICK TO WATCH</Text>
          <Text style={styles.subtitle}>
            {isRegistering ? s.subtitleRegister : s.subtitleLogin}
          </Text>
        </View>

        {/* Formulár */}
        <View style={styles.form}>
          {isRegistering && (
            <View style={styles.inputContainer}>
              <Ionicons name="person-outline" size={20} color="#888" style={styles.icon} />
              <TextInput
                style={styles.input}
                placeholder={s.usernamePlaceholder}
                placeholderTextColor="#777"
                value={username}
                onChangeText={change(setUsername)}
                autoCapitalize="none"
              />
            </View>
          )}

          <View style={styles.inputContainer}>
            <Ionicons name="mail-outline" size={20} color="#888" style={styles.icon} />
            <TextInput
              style={styles.input}
              placeholder={s.emailPlaceholder}
              placeholderTextColor="#777"
              value={email}
              onChangeText={change(setEmail)}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>

          <View style={styles.inputContainer}>
            <Ionicons name="lock-closed-outline" size={20} color="#888" style={styles.icon} />
            <TextInput
              style={styles.input}
              placeholder={s.passwordPlaceholder}
              placeholderTextColor="#777"
              value={password}
              onChangeText={change(setPassword)}
              secureTextEntry={!showPassword}
            />
            <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
              <Ionicons
                name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                size={20}
                color="#888"
              />
            </TouchableOpacity>
          </View>

          {/* Chyba formulára (viditeľná aj na webe) */}
          {!!error && (
            <Text style={styles.errorText}>{error}</Text>
          )}

          {/* Hlavné tlačidlo */}
          <TouchableOpacity style={styles.primaryButton} onPress={handleAuth}>
            <Text style={styles.primaryButtonText}>
              {isRegistering ? s.submitRegister : s.submitLogin}
            </Text>
          </TouchableOpacity>

          {/* Hosťovský režim – rýchle testovanie bez účtu */}
          <TouchableOpacity style={styles.guestButton} onPress={handleGuest}>
            <Ionicons name="person-outline" size={18} color="#FF2E4C" />
            <Text style={styles.guestText}>{s.guestButton}</Text>
          </TouchableOpacity>

          {/* Prepínač Prihlásenie / Registrácia */}
          <TouchableOpacity
            style={styles.switchContainer}
            onPress={() => {
              setError('');
              setIsRegistering(!isRegistering);
            }}
          >
            <Text style={styles.switchText}>
              {isRegistering ? s.haveAccount : s.noAccount}
              <Text style={styles.switchHighlight}>
                {isRegistering ? s.switchToLogin : s.switchToRegister}
              </Text>
            </Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
  },
  innerContainer: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: 'center',
  },
  backButton: {
    position: 'absolute',
    top: 20,
    left: 20,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#1E1E1E',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  header: {
    alignItems: 'center',
    marginBottom: 36,
  },
  logoWrap: {
    marginBottom: 14,
  },
  appName: {
    fontSize: 26,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 2,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#999999',
    textAlign: 'center',
  },
  form: {
    width: '100%',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E1E1E',
    borderRadius: 14,
    paddingHorizontal: 16,
    height: 54,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#2C2C2C',
  },
  icon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 15,
  },
  errorText: {
    color: '#FF2E4C',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 6,
  },
  primaryButton: {
    backgroundColor: '#FF2E4C',
    height: 54,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
    shadowColor: '#FF2E4C',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 6,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 1,
  },
  guestButton: {
    flexDirection: 'row',
    gap: 8,
    height: 50,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#FF2E4C',
    backgroundColor: '#1E1E1E',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 12,
  },
  guestText: {
    color: '#FF2E4C',
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  switchContainer: {
    marginTop: 22,
    alignItems: 'center',
  },
  switchText: {
    color: '#999999',
    fontSize: 14,
  },
  switchHighlight: {
    color: '#FF2E4C',
    fontWeight: '700',
  },
});