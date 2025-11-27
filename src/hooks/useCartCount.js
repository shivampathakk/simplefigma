import { useEffect, useState } from 'react';
import auth from '@react-native-firebase/auth';
import { dbRoot } from '../config/firebase';

export default function useCartCount() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const uid = auth().currentUser?.uid;
    if (!uid) { setCount(0); return; }

    const ref = dbRoot().child(`users/${uid}/cart`);
    const handler = ref.on('value', snap => {
      const obj = snap.val() || {};
      setCount(Object.keys(obj).length); 
    });

    return () => ref.off('value', handler);
  }, []);

  return count;
}
