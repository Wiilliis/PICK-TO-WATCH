// Pick to Watch – úložisko prihlásenia používateľa (lokalny stav počas relácie).
//
// Firebase Auth zatiaľ nie je nakonfigurované, preto je tu jednoduchý
// modulový store (rovnaký vzor ako likesStore / filtersStore).
// Keď bude Firebase:
//   import { initializeApp } from 'firebase/app';
//   import { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';
// a namiesto loginUser()/loginGuest() zavoláš príslušnú Firebase funkciu.
import { useSyncExternalStore } from 'react';

// { user: null } = neprihlásený
// { user: { email, username, guest } } = prihlásený (hosť = rýchly testovací režim)
let auth = { user: null };
const listeners = new Set();

export function getAuth() {
  return auth;
}

function notify() {
  listeners.forEach((notifyOne) => notifyOne());
}

function subscribe(notifyOne) {
  listeners.add(notifyOne);
  return () => listeners.delete(notifyOne);
}

// Prihlásenie e-mailom (registrácia aj existujúci účet).
export function loginUser({ email, username }) {
  auth = {
    user: {
      email: email || null,
      username: username || (email || '').split('@')[0] || 'Používateľ',
      guest: false,
    },
  };
  notify();
}

// Pokračovanie ako hosť – rýchle testovanie bez účtu.
export function loginGuest() {
  auth = {
    user: { email: null, username: 'Hosť', guest: true },
  };
  notify();
}

// Odhlásenie (vráti na Welcome obrazovku).
export function logout() {
  auth = { user: null };
  notify();
}

// Hook – prekreslí komponent pri zmene prihlásenia.
export function useAuth() {
  return useSyncExternalStore(subscribe, getAuth, getAuth);
}
