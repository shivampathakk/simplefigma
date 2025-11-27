
import React, {useEffect, useState} from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Dimensions,
  ScrollView
} from 'react-native';
import ProductCard from '../components/ProductCard';
import { fetchProducts } from '../api';

const { width } = Dimensions.get('window');

export default function HomeScreen({ navigation }){
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(()=>{
    fetchProductsFromServer();
  },[]);

  const fetchProductsFromServer = async () => {
    setLoading(true);
    try {
      const data = await fetchProducts();
      setProducts(Array.isArray(data) ? data : []);
    } catch(e){
      console.warn('Fetch products failed:', e.message || e);
    } finally {
      setLoading(false);
    }
  };


  const saleCandidates = products.filter(p => typeof p.discount === 'number' ? p.discount > 0 : false);
  const saleItems = saleCandidates.length >= 1 ? saleCandidates.slice(0, 12) : products.slice(0, 6);

  
  const saleIds = new Set(saleItems.map(s => s.id));
  const newItemsAll = products.filter(p => !saleIds.has(p.id));
  const newItems = newItemsAll.length ? newItemsAll : products.slice(6);

  return (
    <ScrollView style={{flex:1, backgroundColor:'#fff'}} contentContainerStyle={{paddingBottom:120}}>
      <Image source={require('../../assets/Main2.jpg')} style={{width:width, height:200}} resizeMode="cover" />
      <View style={{paddingHorizontal:16, paddingTop:12}}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Sale</Text>
          <TouchableOpacity onPress={() => navigation.navigate('AllProducts', { type: 'sale' })}>
            <Text style={styles.viewAll}>View all</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.subtitle}>Super summer sale</Text>

        <FlatList
          data={saleItems}
          keyExtractor={i=>String(i.id)}
          horizontal
          showsHorizontalScrollIndicator={false}
          renderItem={({item, index}) => <ProductCard item={item} isFirst={index === 0} />}
          contentContainerStyle={{ paddingLeft: 0 }}
          style={{marginTop:12}}
        />

        <View style={[styles.sectionHeader, {marginTop:18}]}>
          <Text style={styles.sectionTitle}>New</Text>
          <TouchableOpacity onPress={() => navigation.navigate('AllProducts', { type: 'new' })}>
            <Text style={styles.viewAll}>View all</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.subtitle}>You've never seen it before!</Text>

        <FlatList
          data={newItems}
          keyExtractor={i=>String(i.id)}
          horizontal
          showsHorizontalScrollIndicator={false}
          renderItem={({item, index}) => <ProductCard item={item} isFirst={index === 0} />}
          contentContainerStyle={{ paddingLeft: 0 }}
          style={{marginTop:12}}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  sectionHeader:{flexDirection:'row', justifyContent:'space-between', alignItems:'center'},
  sectionTitle:{fontSize:40, fontWeight:'900', color:'#111'},
  viewAll:{color:'#333'},
  subtitle:{color:'#bfbfbf', marginTop:6}
});
