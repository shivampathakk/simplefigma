
import React, {useState, useEffect} from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { isFavorite, toggleFavoriteId } from '../utils/favorites';


export default function ProductCard({item, compact, isFirst}) {
const [fav, setFav] = useState(false);
const navigation = useNavigation();

useEffect(() => {
let mounted = true;
const readFav = async () => {
const val = await isFavorite(item?.id);
if (mounted) setFav(val);
};
readFav();
const unsub = navigation.addListener && navigation.addListener('focus', readFav);
return () => { mounted = false; if (typeof unsub === 'function') unsub(); };
}, [item, navigation]);

const onPress = () => {
navigation.navigate('ProductDetails', { product: item });
};


const toggleFav = async () => {
await toggleFavoriteId(item.id);
setFav(await isFavorite(item.id));
};


const imageUri = item?.image || (item?.images && item.images[0]) || 'https://placehold.co/400x300?text=No+Image';

if (compact) {
return (
<TouchableOpacity activeOpacity={0.9} style={styles.compactContainer} onPress={onPress}>
<View style={styles.compactCard}>
<Image source={{uri: imageUri}} style={styles.compactImage} />
<View style={styles.compactBody}>
<Text numberOfLines={1} style={styles.compactTitle}>{item?.title ?? 'No title'}</Text>
<View style={{flexDirection:'row', alignItems:'center', marginTop:6}}>
{item?.oldPrice ? <Text style={{textDecorationLine:'line-through', color:'#bbb', fontSize:12}}>${item.oldPrice}</Text> : null}
<Text style={{color:'#D9342A', fontWeight:'700', marginLeft: item?.oldPrice ? 8 : 0, fontSize:14}}>${item?.price ?? 0}</Text>
</View>
</View>
</View>
</TouchableOpacity>
);
}

return (
<TouchableOpacity activeOpacity={0.95} onPress={onPress} style={[styles.container, isFirst && styles.firstCard]}>
<View style={styles.card}>
<Image source={{uri: imageUri}} style={styles.image} />
<View style={styles.discount}><Text style={{color:'#fff', fontWeight:'700'}}> -{item.discount ?? 0}% </Text></View>


<TouchableOpacity
style={styles.heart}
onPress={(e) => { e.stopPropagation?.(); toggleFav(); }}
hitSlop={{top:8,left:8,right:8,bottom:8}}
>
<Text style={{fontSize:18, color: fav ? '#D9342A' : '#777' }}>{fav ? '♥' : '♡'}</Text>
</TouchableOpacity>


<View style={{padding:12}}>
<View style={{flexDirection:'row', alignItems:'center'}}>
<Text style={{marginLeft:8, color:'#111', fontWeight:'700'}}> {Array.from({length:Math.max(1, Math.min(5, item.rating || 4))}).map((_,i)=>'★').join('')}</Text>
<Text style={{color:'#aaa', marginLeft:8}}>({item.ratingCount ?? 10})</Text>
</View>


<Text style={{color:'#aaa', marginTop:8}}>{item.brand}</Text>
<Text style={{fontSize:18, fontWeight:'800', marginTop:4}} numberOfLines={2}>{item.title}</Text>


<View style={{flexDirection:'row', alignItems:'center', marginTop:8}}>
{item.oldPrice ? <Text style={{textDecorationLine:'line-through', color:'#bbb'}}>${item.oldPrice}</Text> : null}
<Text style={{color:'#D9342A', fontWeight:'900', marginLeft: item.oldPrice ? 10 : 0}}>${item.price}</Text>
</View>
</View>
</View>
</TouchableOpacity>
);
}


const styles = StyleSheet.create({
container:{ width:230, marginRight:14, marginBottom:8 },
firstCard: { marginLeft: 0 },
card:{
backgroundColor:'#fff',
borderRadius:12,
shadowColor:'#000',
shadowOpacity:0.06,
shadowOffset:{width:0,height:6},
shadowRadius:12,
elevation:3,
overflow:'hidden'
},
image:{ width:'100%', height:170 },
discount:{ position:'absolute', top:10, left:10, backgroundColor:'#D9342A', paddingHorizontal:10, paddingVertical:6, borderRadius:20 },
heart:{ position:'absolute', right:12, bottom:80, backgroundColor:'transparent', width:44, height:44, borderRadius:22, justifyContent:'center', alignItems:'center', zIndex: 20 },
compactContainer: { width: '48%' },
compactCard: { backgroundColor:'#fff', borderRadius:12, overflow:'hidden', shadowColor:'#000', shadowOpacity:0.04, shadowOffset:{width:0,height:4}, shadowRadius:8, elevation:2 },
compactImage: { width: '100%', height: 120 },
compactBody: { padding:8 },
compactTitle: { fontSize:14, fontWeight:'700', color:'#111' },
});