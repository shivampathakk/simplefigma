



// src/screens/FavoritesScreen.js
import React, { useEffect, useMemo, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  ScrollView,
  TextInput,
  Image,
  Keyboard,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Ionicons';
import { fetchProducts } from '../api';
import ProductCard from '../components/ProductCard';
import { getFavoritesIds, toggleFavoriteId } from '../utils/favorites';

// ---- Header as a separate memoized component ----
const ListHeader = React.memo(function ListHeader({
  query,
  setQuery,
  categoryChips,
  activeCategory,
  setActiveCategory,
  sortMode,
  setSortMode,
  gridMode,
  setGridMode,
}) {
  return (
    <View>
      {/* Search */}
      <View style={styles.searchWrap}>
        <Icon name="search" size={18} color="#888" />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search by title…"
          placeholderTextColor="#aaa"
          style={styles.searchInput}
          autoCorrect={false}
          autoCapitalize="none"
          returnKeyType="search"
          blurOnSubmit={false}
          onSubmitEditing={Keyboard.dismiss}
        />
        {query.length > 0 && (
          <TouchableOpacity onPress={() => setQuery('')}>
            <Icon name="close-circle" size={18} color="#bbb" />
          </TouchableOpacity>
        )}
      </View>

      {/* Category chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ marginTop: 6 }}
        contentContainerStyle={styles.chipsRow}
        keyboardShouldPersistTaps="handled"
      >
        {categoryChips.map((c) => {
          const active = c === activeCategory;
          return (
            <TouchableOpacity
              key={c}
              style={[styles.chipH, active && styles.chipHActive]}
              onPress={() => setActiveCategory(c)}
              activeOpacity={0.9}
            >
              <Text
                numberOfLines={1}
                ellipsizeMode="tail"
                style={[styles.chipHText, active && styles.chipHTextActive]}
              >
                {c}
              </Text>
            </TouchableOpacity>
          );
        })}
        <View style={{ width: 12 }} />
      </ScrollView>

      {/* Controls */}
      <View style={styles.controls}>
        <TouchableOpacity style={styles.controlBtn} onPress={() => { /* future filter modal */ }}>
          <Icon name="filter-outline" size={18} />
          <Text style={{ marginLeft: 8 }}>Filters</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.controlBtn}
          onPress={() => setSortMode((s) => (s === 'low' ? 'high' : 'low'))}
        >
          <Icon name="swap-vertical-outline" size={18} />
          <Text style={{ marginLeft: 8 }}>
            Price: {sortMode === 'low' ? 'low → high' : 'high → low'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.iconBtn} onPress={() => setGridMode((g) => !g)}>
          <Icon name={gridMode ? 'grid' : 'list'} size={20} />
        </TouchableOpacity>
      </View>
    </View>
  );
});

export default function FavoritesScreen({ navigation }) {
  const [allProducts, setAllProducts] = useState([]);
  const [favIds, setFavIds] = useState([]);
  const [loading, setLoading] = useState(false);

  const [gridMode, setGridMode] = useState(true);
  const [sortMode, setSortMode] = useState('low'); // <-- plain JS
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');

  useEffect(() => {
    const unsub = navigation.addListener('focus', loadData);
    loadData();
    return unsub;
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const prods = await fetchProducts();
      setAllProducts(Array.isArray(prods) ? prods : []);
      const ids = await getFavoritesIds();
      setFavIds(ids);
    } catch (e) {
      console.warn('Favorites load failed', e);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleFav = useCallback(async (productId) => {
    await toggleFavoriteId(productId);
    const ids = await getFavoritesIds();
    setFavIds(ids);
  }, []);

  const favoriteProducts = useMemo(
    () => allProducts.filter((p) => favIds.includes(Number(p.id))),
    [allProducts, favIds]
  );

  const categoryChips = useMemo(() => {
    const set = new Set();
    favoriteProducts.forEach((p) => {
      const name = p.brand || p._raw?.category?.name;
      if (name) set.add(name);
    });
    return ['All', ...Array.from(set)];
  }, [favoriteProducts]);

  const visibleProducts = useMemo(() => {
    let list = favoriteProducts.slice();

    if (activeCategory !== 'All') {
      list = list.filter((p) => {
        const name = p.brand || p._raw?.category?.name || '';
        return name === activeCategory;
      });
    }

    const q = query.trim().toLowerCase();
    if (q) list = list.filter((p) => (p.title || '').toLowerCase().includes(q));

    list.sort((a, b) => {
      const pa = Number(a.price) || 0;
      const pb = Number(b.price) || 0;
      return sortMode === 'low' ? pa - pb : pb - pa;
    });

    return list;
  }, [favoriteProducts, activeCategory, query, sortMode]);

  const renderGridItem = ({ item }) => <ProductCard compact item={item} />;

  const renderListItem = ({ item }) => {
    const img =
      item?.image || (item?.images && item.images[0]) || 'https://placehold.co/400x300?text=No+Image';
    const isFav = favIds.includes(Number(item.id));
    return (
      <TouchableOpacity
        activeOpacity={0.9}
        style={styles.listItem}
        onPress={() => navigation.navigate('ProductDetails', { product: item })}
      >
        <Image source={{ uri: img }} style={styles.listImage} />
        <View style={{ flex: 1, marginHorizontal: 12 }}>
          <Text numberOfLines={2} style={styles.listTitle}>
            {item.title}
          </Text>
          {!!item.brand && <Text style={styles.listBrand}>{item.brand}</Text>}
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6 }}>
            {item.oldPrice ? <Text style={styles.oldPrice}>${item.oldPrice}</Text> : null}
            <Text style={styles.price}>${item.price}</Text>
          </View>
        </View>
        <TouchableOpacity
          onPress={() => handleToggleFav(item.id)}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          style={styles.heartBtn}
        >
          <Text style={{ fontSize: 18, color: isFav ? '#D9342A' : '#777' }}>
            {isFav ? '♥' : '♡'}
          </Text>
        </TouchableOpacity>
      </TouchableOpacity>
    );
  };

  const HeaderBar = () => (
    <View style={styles.header}>
      <TouchableOpacity onPress={() => navigation.goBack()}>
        <Icon name="chevron-back" size={26} color="#111" />
      </TouchableOpacity>
      <Text style={styles.title}>Favorites</Text>
      <View style={{ width: 26 }} />
    </View>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <HeaderBar />
        <View style={styles.center}>
          <ActivityIndicator />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <HeaderBar />

      <FlatList
        data={visibleProducts}
        key={gridMode ? 'GRID' : 'LIST'}
        keyExtractor={(i) => String(i.id)}
        numColumns={gridMode ? 2 : 1}
        columnWrapperStyle={
          gridMode ? { justifyContent: 'space-between', paddingHorizontal: 16 } : undefined
        }
        renderItem={gridMode ? renderGridItem : renderListItem}
        contentContainerStyle={{ paddingTop: 8, paddingBottom: 120 }}
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            <Text style={{ color: '#666' }}>No items found.</Text>
          </View>
        }
        ItemSeparatorComponent={!gridMode ? () => <View style={{ height: 10 }} /> : undefined}
        keyboardShouldPersistTaps="always"
        keyboardDismissMode="none"
        // header element to keep focus stable
        ListHeaderComponent={
          <ListHeader
            query={query}
            setQuery={setQuery}
            categoryChips={categoryChips}
            activeCategory={activeCategory}
            setActiveCategory={setActiveCategory}
            sortMode={sortMode}
            setSortMode={setSortMode}
            gridMode={gridMode}
            setGridMode={setGridMode}
          />
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#fff' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  header: {
    height: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  title: { fontSize: 22, fontWeight: '800', color: '#111' },

  searchWrap: {
    marginTop: 6,
    marginHorizontal: 16,
    marginBottom: 2,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f6f6f6',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
  },
  searchInput: { marginLeft: 8, flex: 1, color: '#111', fontSize: 15 },

  chipsRow: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    alignItems: 'center',
  },
  chipH: {
    backgroundColor: '#f1f1f1',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 18,
    marginRight: 10,
    minHeight: 36,
    justifyContent: 'center',
    maxWidth: 180,
  },
  chipHActive: { backgroundColor: '#111' },
  chipHText: { color: '#333', fontWeight: '700', fontSize: 13.5 },
  chipHTextActive: { color: '#fff' },

  controls: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 0.5,
    borderBottomColor: '#eee',
  },
  controlBtn: { flexDirection: 'row', alignItems: 'center' },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
  },

  listItem: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 8,
    elevation: 2,
    padding: 10,
    alignItems: 'center',
    marginHorizontal: 16,
    marginTop: 10,
  },
  listImage: {
    width: 84,
    height: 84,
    borderRadius: 10,
    backgroundColor: '#eee',
  },
  listTitle: { fontSize: 15, fontWeight: '800', color: '#111' },
  listBrand: { color: '#777', marginTop: 4 },
  oldPrice: { textDecorationLine: 'line-through', color: '#bbb', marginRight: 8 },
  price: { color: '#D9342A', fontWeight: '900' },

  heartBtn: {
    width: 42,
    height: 42,
    borderRadius: 10,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#eee',
    alignItems: 'center',
    justifyContent: 'center',
  },

  emptyWrap: {
    paddingTop: 28,
    alignItems: 'center',
  },
});
