import { Platform } from 'react-native';
import Constants from 'expo-constants';

const FALLBACK_LAN_IP = '10.91.80.115';

function getDevServerHost() {
  if (Platform.OS === 'web') {
    return typeof window !== 'undefined' && window.location?.hostname
      ? window.location.hostname
      : 'localhost';
  }

  const hostUri =
    Constants.expoConfig?.hostUri ||
    Constants.manifest2?.extra?.expoGo?.debuggerHost ||
    Constants.manifest?.debuggerHost ||
    '';

  if (typeof hostUri === 'string' && hostUri.includes(':')) {
    return hostUri.split(':')[0];
  }

  return FALLBACK_LAN_IP;
}

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL || `http://${getDevServerHost()}:3000`;

export async function fetchMovies() {
  const response = await fetch(`${API_BASE_URL}/api/movies`);
  if (!response.ok) {
    throw new Error(`Chyba API (${response.status}): nepodarilo sa načítať filmy`);
  }
  return await response.json();
}

export async function fetchMovieById(id) {
  const response = await fetch(`${API_BASE_URL}/api/movies/${id}`);
  if (!response.ok) {
    throw new Error(`Chyba API (${response.status}): film sa nenašiel`);
  }
  return await response.json();
}