
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Image,
  FlatList,
  ActivityIndicator,
  ScrollView
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Ionicons';
import { fetchProducts } from '../api';

const { width } = Dimensions.get('window');

const TABS = ['Women', 'Men', 'Kids'];

export default function ShopScreen({ navigation }) {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]); 
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('Women');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await fetchProducts();
      setProducts(data || []);

      
      const catMap = {};
      (data || []).forEach(p => {
        const cat = p.category || p._raw?.category || null;
        if (cat && cat.id) {
          if (!catMap[cat.id]) {
            catMap[cat.id] = {
              id: cat.id,
              name: cat.name || 'Category',
              image: cat.image || (p.images && p.images[0]) || ''
            };
          }
        }
      });

      const cats = [
        { id: 'new', name: 'New', image: (data && data[0] && (data[0].images && data[0].images[0])) || '' },
        ...Object.values(catMap)
      ];
      setCategories(cats);
    } catch (e) {
      console.warn('Shop load failed', e);
    } finally {
      setLoading(false);
    }
  };

  
  const onPressCategory = (category) => {
if (category.id === 'new') {
navigation.navigate('AllProducts', { type: 'new' });
} else {
navigation.navigate('AllProducts', { categoryId: category.id, categoryName: category.name });
}
};

  const renderCategoryCard = ({ item }) => {
    return (
      <TouchableOpacity style={styles.catCard} onPress={() => onPressCategory(item)} activeOpacity={0.9}>
        <View style={styles.catLeft}>
          <Text style={styles.catTitle}>{item.name}</Text>
        </View>

        <View style={styles.catRight}>
          {item.image ? (
            <Image source={{ uri: item.image }} style={styles.catImage} resizeMode="cover" />
          ) : (
            <View style={[styles.catImage, { backgroundColor: '#eee', justifyContent:'center', alignItems:'center' }]}>
              <Text style={{color:'#999'}}>No image</Text>
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={{flex:1, backgroundColor:'#fff'}}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Icon name="chevron-back" size={26} color="#111" />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>Categories</Text>

        <TouchableOpacity onPress={() => {/* optional search action */}}>
          <Icon name="search" size={22} color="#111" />
        </TouchableOpacity>
      </View>

      <View style={styles.tabRow}>
        {TABS.map(tab => (
          <TouchableOpacity key={tab} onPress={() => setActiveTab(tab)} style={styles.tabItem}>
            <Text style={[styles.tabText, activeTab === tab ? styles.tabTextActive : null]}>{tab}</Text>
            {activeTab === tab ? <View style={styles.tabUnderline} /> : <View style={{height:4}} />}
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView style={{flex:1}} contentContainerStyle={{paddingBottom:120}}>
        <View style={styles.bannerWrap}>
          <View style={styles.banner}>
            <Text style={styles.bannerTitle}>SUMMER SALES</Text>
            <Text style={styles.bannerSub}>Up to 50% off</Text>
          </View>
        </View>

        <View style={{paddingHorizontal:16, paddingTop:18}}>
          {loading ? (
            <ActivityIndicator />
          ) : (
            <FlatList
              data={categories}
              keyExtractor={i => String(i.id)}
              renderItem={renderCategoryCard}
              ItemSeparatorComponent={() => <View style={{height:14}} />}
              scrollEnabled={false} 
            />
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: {
    height: 64,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems:'center',
    justifyContent:'space-between',
    backgroundColor:'#fff'
  },
  headerTitle: { fontSize:22, fontWeight:'800', color:'#111' },

  tabRow: {
    flexDirection:'row',
    justifyContent:'space-around',
    alignItems:'center',
    paddingVertical: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: '#eee',
    backgroundColor:'#fff'
  },
  tabItem: { alignItems:'center', paddingHorizontal: 12 },
  tabText: { fontSize:16, color:'#666' },
  tabTextActive: { color:'#111', fontWeight:'800' },
  tabUnderline: { height:3, backgroundColor:'#D9342A', marginTop:8, width:60, borderRadius:4 },

  bannerWrap: { paddingHorizontal:16, paddingTop: 12 },
  banner: {
    height: 100,
    borderRadius:12,
    backgroundColor:'#D9342A',
    justifyContent:'center',
    alignItems:'center',
    shadowColor:'#000',
    shadowOpacity:0.06,
    shadowOffset:{width:0,height:6},
    shadowRadius:12,
    elevation:3
  },
  bannerTitle: { color:'#fff', fontSize:22, fontWeight:'900' },
  bannerSub: { color:'#fff', marginTop:6 },

  catCard: {
    flexDirection:'row',
    alignItems:'center',
    backgroundColor:'#fff',
    borderRadius:12,
    overflow:'hidden',
    shadowColor:'#000',
    shadowOpacity:0.03,
    shadowOffset:{width:0,height:6},
    shadowRadius:12,
    elevation:2,
    height: 110
  },
  catLeft: {
    flex:1,
    paddingLeft:18,
    justifyContent:'center'
  },
  catTitle: { fontSize:22, fontWeight:'800', color:'#111' },
  catRight: {
    width: (width - 32) * 0.4,
    height: '100%',
    overflow:'hidden'
  },
  catImage: {
    width: '100%',
    height: '100%'
  }
});

