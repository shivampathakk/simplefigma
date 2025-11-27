


import { auth } from '../config/firebase';
import { dbRoot } from '../config/firebase';

const requireUid = () => {
  const uid = auth().currentUser?.uid;
  if (!uid) throw new Error('No authenticated user');
  return uid;
};

const favRoot = () => dbRoot().child(`users/${requireUid()}/favorites`);


export async function getFavoritesIds() {
  const snap = await favRoot().once('value');
  const obj = snap.val() || {};
 
  return Object.keys(obj).map(n => Number(n));
}

export async function isFavorite(id) {
  const snap = await favRoot().child(String(id)).once('value');
  return snap.exists();
}

export async function addFavoriteId(id) {
  await favRoot().child(String(id)).set({ addedAt: Date.now() });
  return getFavoritesIds();
}

export async function removeFavoriteId(id) {
  await favRoot().child(String(id)).remove();
  return getFavoritesIds();
}

export async function toggleFavoriteId(id) {
  const ref = favRoot().child(String(id));
  const snap = await ref.once('value');
  if (snap.exists()) {
    await ref.remove();
  } else {
    await ref.set({ addedAt: Date.now() });
  }
  return getFavoritesIds();
}
