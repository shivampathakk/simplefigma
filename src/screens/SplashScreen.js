
import React, {useEffect} from 'react';
import { View, Image, StyleSheet } from 'react-native';
import { getStoredUser, setStoredUser, getUserById } from '../api';

export default function SplashScreen({navigation}) {
  useEffect(()=>{
    (async ()=>{
      try {
        const rawUser = await getStoredUser();
        setTimeout(async () => {
          if (!rawUser) {
            navigation.replace('Login');
            return;
          }
         
          try {
            const fresh = await getUserById(rawUser.id);
            if (fresh && fresh.id) {
              await setStoredUser(fresh);
              navigation.replace('Main');
            } else {
              navigation.replace('Login');
            }
          } catch (e) {
           
            console.warn('Splash user refresh failed:', e);
            navigation.replace('Main');
          }
        }, 1000);
      } catch(e){
        console.warn(e);
        navigation.replace('Login');
      }
    })();
  }, []);

  return (
    <View style={styles.container}>
      <Image source={require('../../assets/logo.png')} style={styles.banner} resizeMode="cover" />
    </View>
  );
}

const styles = StyleSheet.create({
  container:{flex:1,justifyContent:'center',alignItems:'center',backgroundColor:'#fff'},
  banner:{width:260,height:200,borderRadius:12}
});





