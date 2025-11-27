
import { auth } from '../config/firebase';
import { dbRoot } from '../config/firebase';

const requireUid = () => {
  const uid = auth().currentUser?.uid;
  if (!uid) throw new Error('No authenticated user');
  return uid;
};

const userRoot = () => dbRoot().child(`users/${requireUid()}`);
const cartRoot = () => userRoot().child('cart'); 

export async function getCart() {
  const snap = await cartRoot().once('value');
  const obj = snap.val() || {};
  return Object.keys(obj).map(id => ({ id, ...obj[id] }));
}

export async function addToCart(item, qty = 1) {
  const id = String(item.id);
  const ref = cartRoot().child(id);

  await ref.transaction(current => {
    if (current) {
      const nextQty = (current.qty || 1) + qty;
      return { ...current, qty: nextQty };
    }
    return {
      id,
      title: item.title || '',
      price: Number(item.price) || 0,
      image: item.image || (Array.isArray(item.images) && item.images[0]) || '',
      qty,
      variant: item.variant || null,
      createdAt: Date.now(),
    };
  });
  return getCart();
}

export async function updateQty(id, nextQty) {
  const ref = cartRoot().child(String(id));
  if (nextQty <= 0) {
    await ref.remove();
  } else {
    await ref.update({ qty: nextQty });
  }
  return getCart();
}

export async function removeFromCart(id) {
  await cartRoot().child(String(id)).remove();
  return getCart();
}

export async function clearCart() {
  await cartRoot().remove();
}


export function calcTotals(items, promoCode) {
  const subtotal = items.reduce(
    (s, i) => s + (Number(i.price) || 0) * (i.qty || 1),
    0
  );
  const discount =
    (promoCode?.trim().toUpperCase() === 'SALE10')
      ? Math.round(subtotal * 0.10)
      : 0;
  const total = Math.max(0, subtotal - discount);
  return { subtotal, discount, total };
}


export async function getPromo() {
  const snap = await userRoot().child('profile/promo').once('value');
  return snap.val() || '';
}
export async function setPromo(code) {
  await userRoot().child('profile').update({ promo: code || '' });
}
