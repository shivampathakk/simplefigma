

// src/screens/ProductDetails.js
import React, { useEffect, useState } from 'react';
import {
  View, Text, Image, StyleSheet, ScrollView, TouchableOpacity,
  Dimensions, ActivityIndicator, Platform, StatusBar, Alert
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { fetchProductById } from '../api';
import { isFavorite, toggleFavoriteId } from '../utils/favorites';
import { addToCart, getCart } from '../utils/cart'; // ⬅️ getCart added

const { width } = Dimensions.get('window');
const IMAGE_AREA_HEIGHT = 320;

export default function ProductDetails({ route, navigation }) {
  const initialProduct = route.params?.product || null;
  const [product, setProduct] = useState(initialProduct);
  const [loading, setLoading] = useState(false);
  const [isFav, setIsFav] = useState(false);
  const [inBagQty, setInBagQty] = useState(0); // ⬅️ track how many of THIS item are in the bag

  useEffect(() => {
    const init = async () => {
      const pid = initialProduct?.id;

      // fav state
      if (pid) setIsFav(await isFavorite(pid));

      // fetch full detail if needed
      const needsFetch =
        !product ||
        (!product.description && !(product.images && product.images.length)) ||
        (product._raw && !product._raw.description && (!product.description || product.description.trim().length === 0));
      if (needsFetch && pid) await loadFullProduct(pid);

      // load current cart qty for this product
      if (pid) await refreshThisItemQty(pid);
    };
    init();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const refreshThisItemQty = async (pid) => {
    try {
      const cart = await getCart();
      const item = cart.find(i => String(i.id) === String(pid));
      setInBagQty(item?.qty || 0);
    } catch (e) {
      // ignore
    }
  };

  const toggleFavLocal = async () => {
    const pid = product?.id || initialProduct?.id;
    if (!pid) return;
    await toggleFavoriteId(pid);
    setIsFav(await isFavorite(pid));
  };

  const loadFullProduct = async (id) => {
    setLoading(true);
    try {
      const full = await fetchProductById(id);
      if (full) setProduct(full);
    } catch (e) {
      console.warn('Failed to load product details:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleAddToBag = async () => {
    const p = product || initialProduct;
    if (!p) return;

    // add + read back updated cart (your util returns getCart())
    const cart = await addToCart(p, 1);
    const thisItem = cart.find(i => String(i.id) === String(p.id));
    const qtyNow = thisItem?.qty || 1;
    setInBagQty(qtyNow);

    Alert.alert(
      'Added to bag',
      `This item is now in your bag ${qtyNow} time${qtyNow > 1 ? 's' : ''}.`,
      [
        { text: 'Keep shopping', style: 'cancel' },
        { text: 'Go to Bag', onPress: () => navigation.navigate('Main', { screen: 'Bag' }) },
      ]
    );
  };

  if (!product && loading) return (<View style={styles.center}><ActivityIndicator size="large" /></View>);
  if (!product) return (<View style={styles.center}><Text>No product data</Text></View>);

  const mainImage = (product.images && product.images.length) ? product.images[0] : (product.image || '');
  const description = product.description || product._raw?.description || '';
  const topPadding = Platform.OS === 'android' ? (StatusBar.currentHeight || 16) : 16;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={[styles.pageHeader, { paddingTop: topPadding }]}>
          <Text style={styles.pageTitle}>Product detail</Text>
        </View>

        <View style={styles.imageWrap}>
          <Image
            source={{ uri: mainImage || 'https://placehold.co/800x600?text=No+Image' }}
            style={styles.image}
            resizeMode="cover"
          />
        </View>

        <View style={styles.contentCard}>
          <Text style={styles.title}>{product.title}</Text>
          <Text style={styles.brand}>{product.brand ?? product._raw?.category?.name}</Text>

          <View style={styles.priceRow}>
            <Text style={styles.price}>${product.price}</Text>
            {product.oldPrice ? <Text style={styles.oldPrice}>${product.oldPrice}</Text> : null}
            <View style={styles.ratingWrap}>
              <Text style={styles.ratingStars}>
                {Array.from({ length: Math.max(1, Math.min(5, product.rating || 4)) }).map(() => '★').join('')}
              </Text>
              <Text style={styles.ratingCount}>({product.ratingCount ?? 0})</Text>
            </View>
          </View>

          <View style={styles.descContainer}>
            {loading ? <ActivityIndicator /> : <Text style={styles.descText}>{description || 'No description available.'}</Text>}
          </View>

          {product._raw?.category?.name ? (
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>Category</Text>
              <Text style={styles.metaValue}>{product._raw.category.name}</Text>
            </View>
          ) : null}

          <View style={styles.actionsRow}>
            <TouchableOpacity style={styles.buyBtn} onPress={handleAddToBag}>
              <Text style={styles.buyBtnText}>Add to Bag</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.wishlistBtn} onPress={toggleFavLocal}>
              <Text style={styles.wishlistText}>{isFav ? '♥' : '♡'}</Text>
            </TouchableOpacity>
          </View>

          {/* Small indicator: how many of this item are in the bag */}
          <Text style={styles.inBagHint}>
            {inBagQty > 0 ? `In bag: ${inBagQty}` : 'Not in bag yet'}
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#fff' },
  scrollContent: { paddingBottom: 36 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  pageHeader: { paddingHorizontal: 16, paddingBottom: 8, backgroundColor: '#fff' },
  pageTitle: { fontSize: 28, fontWeight: '900', color: '#111' },
  imageWrap: {
    marginTop: 8, paddingHorizontal: 16,
    shadowColor: '#000', shadowOpacity: 0.04, shadowOffset: { width: 0, height: 6 },
    shadowRadius: 12, elevation: 2, backgroundColor: '#fff',
    borderRadius: 12, overflow: 'hidden'
  },
  image: { width: width - 32, height: IMAGE_AREA_HEIGHT, alignSelf: 'center' },
  contentCard: {
    marginTop: 16, marginHorizontal: 16, backgroundColor: '#fff',
    borderRadius: 12, padding: 16,
    shadowColor: '#000', shadowOpacity: 0.03, shadowOffset: { width: 0, height: 6 },
    shadowRadius: 10, elevation: 1
  },
  title: { fontSize: 20, fontWeight: '900', color: '#111' },
  brand: { color: '#666', marginTop: 6 },
  priceRow: { flexDirection: 'row', alignItems: 'center', marginTop: 10 },
  price: { fontSize: 20, fontWeight: '900', color: '#D9342A' },
  oldPrice: { marginLeft: 12, textDecorationLine: 'line-through', color: '#aaa', fontSize: 15 },
  ratingWrap: { marginLeft: 12, flexDirection: 'row', alignItems: 'center' },
  ratingStars: { color: '#f3b000', fontWeight: '700' },
  ratingCount: { color: '#999', marginLeft: 6 },
  descContainer: { marginTop: 14 },
  descText: { color: '#444', lineHeight: 20 },
  metaRow: { marginTop: 12, flexDirection: 'row', justifyContent: 'space-between' },
  metaLabel: { color: '#999' },
  metaValue: { color: '#333', fontWeight: '700' },
  actionsRow: { marginTop: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  buyBtn: {
    flex: 1, maxWidth: 420, backgroundColor: '#D9342A', paddingVertical: 14, borderRadius: 12,
    alignItems: 'center', marginRight: 12, shadowColor: '#D9342A', shadowOpacity: 0.14,
    shadowOffset: { width: 0, height: 8 }, shadowRadius: 12, elevation: 3
  },
  buyBtnText: { color: '#fff', fontWeight: '800', fontSize: 16 },
  wishlistBtn: {
    width: 56, height: 56, borderRadius: 12, backgroundColor: '#fff',
    borderWidth: 1, borderColor: '#eee', alignItems: 'center', justifyContent: 'center'
  },
  wishlistText: { fontSize: 22, color: '#D9342A' },

  inBagHint: { marginTop: 8, textAlign: 'center', color: '#666', fontWeight: '600' },
});
