import { useSyncExternalStore } from 'react';

let likedIds = [];
const listeners = new Set();

export function addLike(id) {
  if (id == null) return;
  const sid = String(id);
  if (likedIds.includes(sid)) return;
  likedIds = [...likedIds, sid];
  listeners.forEach((notify) => notify());
}

export function removeLike(id) {
  if (id == null) return;
  const sid = String(id);
  if (!likedIds.includes(sid)) return;
  likedIds = likedIds.filter((itemId) => itemId !== sid);
  listeners.forEach((notify) => notify());
}

export function getLikedIds() {
  return likedIds;
}

export function clearLikes() {
  if (likedIds.length === 0) return;
  likedIds = [];
  listeners.forEach((notify) => notify());
}

function subscribe(notify) {
  listeners.add(notify);
  return () => listeners.delete(notify);
}

export function useLikedIds() {
  return useSyncExternalStore(subscribe, getLikedIds, getLikedIds);
}