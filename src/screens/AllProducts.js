
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator
} from 'react-native';
import { fetchProducts } from '../api';
import ProductCard from '../components/ProductCard';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function AllProducts({ route, navigation }) {

  const { categoryId, categoryName, type } = route.params || {};
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadProducts();
   
    if (categoryName) navigation.setOptions({ title: categoryName });
    else if (type === 'sale') navigation.setOptions({ title: 'Sale' });
    else if (type === 'new') navigation.setOptions({ title: 'New Arrivals' });
    else navigation.setOptions({ title: 'Products' });
    
  }, [categoryId, type, categoryName]);

  const loadProducts = async () => {
    setLoading(true);
    try {
      const data = await fetchProducts();
      let list = Array.isArray(data) ? data.slice() : [];

      if (type === 'sale') {
      
        const sale = list.filter(p => typeof p.discount === 'number' ? p.discount > 0 : false);
        list = sale.length ? sale : list.slice(0, 50);
      } else if (type === 'new') {
        
        list = list.sort((a, b) => {
          const da = new Date(a.creationAt || a.updatedAt || 0).getTime();
          const db = new Date(b.creationAt || b.updatedAt || 0).getTime();
          return db - da;
        });
      } else if (categoryId) {
       
        list = list.filter(p => {
          const cat = p.category || p._raw?.category;
          if (!cat) return false;
          return String(cat.id) === String(categoryId);
        });
      }

      setProducts(list);
    } catch (e) {
      console.warn('AllProducts load failed', e);
      setProducts([]);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator />
      </View>
    );
  }

  if (!products.length) {
    return (
      <SafeAreaView style={styles.emptySafe}>
        <Text style={styles.emptyText}>No products found</Text>
      </SafeAreaView>
    );
  }

  
  const renderItem = ({ item }) => <ProductCard compact item={item} />;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.headerWrap}>
        <Text style={styles.headerTitle}>
          {categoryName || (type === 'sale' ? 'Sale' : type === 'new' ? 'New Arrivals' : 'Products')}
        </Text>
      </View>

      <FlatList
        data={products}
        keyExtractor={i => String(i.id)}
        numColumns={2}
        columnWrapperStyle={styles.columnWrapper}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#fff' },
  center: { flex:1, justifyContent:'center', alignItems:'center' },
  emptySafe: { flex:1, backgroundColor:'#fff', justifyContent:'center', alignItems:'center' },
  emptyText: { color:'#666' },
  headerWrap: { padding: 12 },
  headerTitle: { fontSize:22, fontWeight:'900', color:'#111', marginBottom:8 },
  columnWrapper: { justifyContent:'space-between', paddingHorizontal:16, marginBottom:12 },
  listContent: { paddingBottom: 120 }
});
