

import axios from 'axios';
import { auth } from '../config/firebase';
import { dbRoot } from '../config/firebase';
import { setStoredUser } from '../utils/userStore';


export let API_PRODUCTS = 'https://api.escuelajs.co/api/v1';
let productsApi = axios.create({ baseURL: API_PRODUCTS, timeout: 12000 });

export function configureApi(productsBaseUrl) {
  if (productsBaseUrl) {
    API_PRODUCTS = productsBaseUrl;
    productsApi = axios.create({ baseURL: API_PRODUCTS, timeout: 12000 });
  }
}

export async function fetchProducts() {
  const res = await productsApi.get('/products');
  const raw = res.data || [];
  return raw.map(p => {
    const price = typeof p.price === 'number' ? p.price : Number(p.price) || 0;
    const oldPrice = Math.round(price * 1.15);
    const discount = oldPrice > 0 ? Math.round(((oldPrice - price) / oldPrice) * 100) : 0;
    return {
      id: p.id,
      title: p.title || p.name || '',
      brand: p.category?.name || p.brand || '',
      price,
      oldPrice,
      discount,
      rating: Math.round((p.rating && p.rating.rate) || 4),
      ratingCount: (p.rating && p.rating.count) || 10,
      image: Array.isArray(p.images) && p.images.length ? p.images[0] : (p.image || ''),
      images: Array.isArray(p.images) ? p.images : (p.image ? [p.image] : []),
      description: p.description || p.longDescription || '',
      _raw: p,
    };
  });
}

export async function fetchProductById(id) {
  const { data: p } = await productsApi.get(`/products/${id}`);
  if (!p) return null;
  const price = typeof p.price === 'number' ? p.price : Number(p.price) || 0;
  const oldPrice = Math.round(price * 1.15);
  const discount = oldPrice > 0 ? Math.round(((oldPrice - price) / oldPrice) * 100) : 0;
  return {
    id: p.id,
    title: p.title || p.name || '',
    brand: p.category?.name || p.brand || '',
    price,
    oldPrice,
    discount,
    rating: Math.round((p.rating && p.rating.rate) || 4),
    ratingCount: (p.rating && p.rating.count) || 10,
    image: Array.isArray(p.images) && p.images.length ? p.images[0] : (p.image || ''),
    images: Array.isArray(p.images) ? p.images : (p.image ? [p.image] : []),
    description: p.description || p.longDescription || '',
    _raw: p,
  };
}

export async function ensureUserDoc() {
  const u = auth().currentUser;
  if (!u) throw new Error('Not logged in');

  const profileRef = dbRoot().child(`users/${u.uid}/profile`);
  const snap = await profileRef.once('value');
  if (!snap.exists()) {
    await profileRef.set({
      uid: u.uid,
      name: u.displayName || 'User',
      email: (u.email || '').trim(),
      emailLower: (u.email || '').trim().toLowerCase(),
      photoURL: u.photoURL || '',
      createdAt: Date.now(),
      promo: '', 
    });
  } else {
    
    await profileRef.update({
      name: u.displayName || 'User',
      photoURL: u.photoURL || '',
      email: (u.email || '').trim(),
      emailLower: (u.email || '').trim().toLowerCase(),
    });
  }

  await setStoredUser({
    uid: u.uid,
    name: u.displayName || 'User',
    email: u.email || '',
    photoURL: u.photoURL || '',
  });
}
