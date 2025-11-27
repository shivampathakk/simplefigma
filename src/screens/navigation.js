
import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import SplashScreen from './SplashScreen';
import LoginScreen from './LoginScreen';
import SignUpScreen from './SignUpScreen';
import BottomTabs from '../components/BottomTabs';
import AllProducts from './AllProducts';
import ProductDetails from './ProductDetails';

const Stack = createNativeStackNavigator();

export default function Navigation({ isAuthed = false }) {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {isAuthed ? (
        <>
          <Stack.Screen name="Main" component={BottomTabs} />
          <Stack.Screen name="AllProducts" component={AllProducts} />
          <Stack.Screen name="ProductDetails" component={ProductDetails} />
          <Stack.Screen name="Splash" component={SplashScreen} />
        </>
      ) : (
        <>
          <Stack.Screen name="Splash" component={SplashScreen} />
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="SignUp" component={SignUpScreen} />
        </>
      )}
    </Stack.Navigator>
  );
}





