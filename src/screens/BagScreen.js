
import React, { useEffect, useMemo, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  FlatList,
  TextInput,
  Alert,
  Keyboard,
  TouchableWithoutFeedback,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Ionicons';
import {
  getCart,
  addToCart,
  updateQty,
  removeFromCart,
  getPromo,
  setPromo,
  calcTotals,
  clearCart,
} from '../utils/cart';

export default function BagScreen({ navigation }) {
  const [items, setItems] = useState([]);
  const [promo, setPromoState] = useState('');
  const [loading, setLoading] = useState(false);

  const [isSearch, setIsSearch] = useState(false);
  const [query, setQuery] = useState('');

  useEffect(() => {
    const unsub = navigation.addListener('focus', load);
    load();
    return unsub;
   
  }, []);

  const load = async () => {
    setLoading(true);
    try {
      const c = await getCart();
      setItems(c);
      const p = await getPromo();
      setPromoState(p);
    } finally {
      setLoading(false);
    }
  };

  const totals = useMemo(() => calcTotals(items, promo), [items, promo]);

  const changeQty = useCallback(
    async (id, diff) => {
      const current = items.find(i => i.id === id);
      if (!current) return;
      const next = (current.qty || 1) + diff;
      if (next <= 0) {
        const list = await removeFromCart(id);
        setItems(list);
      } else {
        const list = await updateQty(id, next);
        setItems(list);
      }
    },
    [items]
  );

  const applyPromo = async () => {
    await setPromo(promo);
    Alert.alert('Promo applied', promo ? `Code ${promo.toUpperCase()} applied` : 'Cleared');
  };

  const checkout = async () => {
    Alert.alert(
      'Checkout',
      `Subtotal: $${totals.subtotal.toFixed(0)}\nDiscount: $${totals.discount.toFixed(0)}\nTotal: $${totals.total.toFixed(0)}`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Place order',
          onPress: async () => {
            await clearCart();
            setItems([]);
            setPromoState('');
            Alert.alert('Success', 'Your order has been placed!');
          },
        },
      ]
    );
  };

  const openDetails = (item) => {
    navigation.navigate('ProductDetails', {
      product: { id: item.id, title: item.title, price: item.price, image: item.image },
      from: 'bag',
    });
  };

  
  const filteredItems = useMemo(() => {
    if (!query.trim()) return items;
    const q = query.trim().toLowerCase();
    return items.filter(i => (i.title || '').toLowerCase().includes(q));
  }, [items, query]);

  const handleOutsidePress = () => {
    if (isSearch) {
      Keyboard.dismiss();
      setIsSearch(false);
    }
  };

  const renderItem = ({ item }) => (
    <TouchableOpacity activeOpacity={0.9} onPress={() => openDetails(item)} style={styles.card}>
      <Image
        source={{ uri: item.image || 'https://placehold.co/200x200?text=Item' }}
        style={styles.cardImg}
        resizeMode="cover"
      />
      <View style={{ flex: 1, paddingHorizontal: 12 }}>
        <Text style={styles.cardTitle} numberOfLines={2}>{item.title}</Text>
        <View style={{ flexDirection: 'row', marginTop: 6 }}>
          {!!item?.variant?.color && (
            <Text style={styles.muted}>
              Color: <Text style={styles.bold}>{item.variant.color}</Text>
            </Text>
          )}
          {!!item?.variant?.size && (
            <Text style={[styles.muted, { marginLeft: 12 }]}>
              Size: <Text style={styles.bold}>{item.variant.size}</Text>
            </Text>
          )}
        </View>

        <View style={styles.qtyRow}>
          <TouchableOpacity style={styles.qtyBtn} onPress={() => changeQty(item.id, -1)}>
            <Text style={styles.qtyBtnText}>−</Text>
          </TouchableOpacity>
          <Text style={styles.qtyText}>{item.qty || 1}</Text>
          <TouchableOpacity style={styles.qtyBtn} onPress={() => changeQty(item.id, +1)}>
            <Text style={styles.qtyBtnText}>＋</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={{ alignItems: 'flex-end' }}>
        <TouchableOpacity onPress={() => {}} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <Icon name="ellipsis-vertical" size={18} color="#999" />
        </TouchableOpacity>
        <Text style={styles.priceText}>${(item.price * (item.qty || 1)).toFixed(0)}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <TouchableWithoutFeedback onPress={handleOutsidePress} accessible={false}>
      <SafeAreaView style={styles.safe}>
       
        <View style={styles.header}>
          {isSearch ? (
            <View style={styles.searchBar}>
              <Icon name="search" size={18} color="#888" />
              <TextInput
                style={styles.searchInput}
                placeholder="Search products"
                placeholderTextColor="#aaa"
                value={query}
                onChangeText={setQuery}
                autoFocus
                returnKeyType="search"
              />
              <TouchableOpacity onPress={() => { Keyboard.dismiss(); setIsSearch(false); setQuery(''); }}>
                <Icon name="close" size={20} color="#111" />
              </TouchableOpacity>
            </View>
          ) : (
            <>
              <Text style={styles.headerTitle}>My Bag</Text>
              <TouchableOpacity onPress={() => setIsSearch(true)}>
                <Icon name="search" size={22} color="#111" />
              </TouchableOpacity>
            </>
          )}
        </View>

       
        <FlatList
          data={filteredItems}
          keyExtractor={i => String(i.id)}
          renderItem={renderItem}
          ItemSeparatorComponent={() => <View style={{ height: 14 }} />}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 16 }}
          ListEmptyComponent={
            <View style={{ alignItems: 'center', marginTop: 40 }}>
              <Text style={{ color: '#666' }}>
                {loading ? 'Loading…' : (query ? 'No match found.' : 'Your bag is empty.')}
              </Text>
            </View>
          }
          keyboardShouldPersistTaps="handled"
        />

        
        <View style={styles.promoWrap}>
          <TextInput
            placeholder="Enter your promo code"
            placeholderTextColor="#aaa"
            value={promo}
            onChangeText={setPromoState}
            style={styles.promoInput}
            autoCapitalize="characters"
          />
          <TouchableOpacity style={styles.promoBtn} onPress={applyPromo}>
            <Icon name="arrow-forward" size={18} color="#fff" />
          </TouchableOpacity>
        </View>

        
        <View style={styles.totalsWrap}>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Subtotal:</Text>
            <Text style={styles.totalVal}>${totals.subtotal.toFixed(0)}</Text>
          </View>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Discount:</Text>
            <Text style={styles.totalVal}>− ${totals.discount.toFixed(0)}</Text>
          </View>
          <View style={[styles.totalRow, { marginTop: 6 }]}>
            <Text style={[styles.totalLabel, { fontWeight: '900' }]}>Total amount:</Text>
            <Text style={[styles.totalVal, { fontWeight: '900' }]}>${totals.total.toFixed(0)}</Text>
          </View>

          <TouchableOpacity style={styles.checkoutBtn} onPress={checkout} activeOpacity={0.9}>
            <Text style={styles.checkoutText}>CHECK OUT</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </TouchableWithoutFeedback>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#fff' },

  header: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: { fontSize: 40, fontWeight: '900', color: '#111' },

  searchBar: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#f2f2f2',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    alignItems: 'center',
    gap: 8,
  },
  searchInput: { flex: 1, color: '#111' },

  card: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 14,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 12,
    elevation: 3,
    padding: 12,
    alignItems: 'center',
  },
  cardImg: { width: 110, height: 90, borderRadius: 10, backgroundColor: '#eee' },
  cardTitle: { fontSize: 18, fontWeight: '900', color: '#111' },
  muted: { color: '#999' },
  bold: { color: '#111', fontWeight: '700' },

  qtyRow: { flexDirection: 'row', alignItems: 'center', marginTop: 10 },
  qtyBtn: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: '#fff',
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#000', shadowOpacity: 0.06, shadowOffset: { width: 0, height: 6 }, shadowRadius: 12, elevation: 2,
  },
  qtyBtnText: { fontSize: 22, fontWeight: '900', color: '#111', marginTop: -2 },
  qtyText: { width: 34, textAlign: 'center', fontSize: 16, fontWeight: '800', color: '#111' },

  priceText: { marginTop: 24, fontSize: 18, fontWeight: '900', color: '#111' },

  promoWrap: {
    marginHorizontal: 16,
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f6f6f6',
    borderRadius: 16,
    paddingLeft: 16,
  },
  promoInput: { flex: 1, height: 54, color: '#111' },
  promoBtn: {
    height: 54, width: 54, borderRadius: 27,
    backgroundColor: '#111', alignItems: 'center', justifyContent: 'center', margin: 6,
  },

  totalsWrap: { paddingHorizontal: 16, paddingVertical: 12 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
  totalLabel: { color: '#666', fontSize: 16 },
  totalVal: { color: '#111', fontSize: 16, fontWeight: '700' },

  checkoutBtn: {
    marginTop: 16,
    backgroundColor: '#D9342A',
    paddingVertical: 18,
    borderRadius: 40,
    alignItems: 'center',
    shadowColor: '#D9342A',
    shadowOpacity: 0.25,
    shadowOffset: { width: 0, height: 10 },
    shadowRadius: 12,
    elevation: 6,
  },
  checkoutText: { color: '#fff', fontWeight: '800', fontSize: 16 },
});
