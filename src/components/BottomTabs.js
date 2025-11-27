
import React from 'react';
import { View } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import Icon from 'react-native-vector-icons/Ionicons';
import { Badge } from 'react-native-paper';

import HomeScreen from '../screens/HomeScreen';
import ShopScreen from '../screens/ShopScreen';
import BagScreen from '../screens/BagScreen';
import FavoritesScreen from '../screens/FavoritesScreen';
import ProfileScreen from '../screens/Profile';

import useCartCount from '../hooks/useCartCount'; 

const Tab = createBottomTabNavigator();

function TabIconWithBadge({ name, color, size = 26, badgeCount }) {
  return (
    <View style={{ width: 28, height: 28, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={name} color={color} size={size} />
      {!!badgeCount && badgeCount > 0 && (
        <Badge
          visible
          size={16}
          style={{
            position: 'absolute',
            top: -2,
            right: -10,
            backgroundColor: '#D9342A',
          }}
        >
          {badgeCount}
        </Badge>
      )}
    </View>
  );
}

export default function BottomTabs() {
 
  const cartCount = useCartCount();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarShowLabel: true,
        tabBarActiveTintColor: '#D9342A',
        tabBarStyle: {
          height: 110,
          paddingBottom: 8,
          paddingTop: 6,
          backgroundColor: '#fff',
          borderTopWidth: 0,
        },
        tabBarIcon: ({ focused, color }) => {
          let name = 'home-outline';
          if (route.name === 'Home') name = focused ? 'home' : 'home-outline';
          if (route.name === 'Shop') name = focused ? 'cart' : 'cart-outline';
          if (route.name === 'Bag') name = focused ? 'bag' : 'bag-outline';
          if (route.name === 'Favorites') name = focused ? 'heart' : 'heart-outline';
          if (route.name === 'Profile') name = focused ? 'person' : 'person-outline';

         
          const badgeCount = route.name === 'Bag' ? cartCount : 0;

          return <TabIconWithBadge name={name} color={color} badgeCount={badgeCount} />;
        },
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Shop" component={ShopScreen} />
      <Tab.Screen name="Bag" component={BagScreen} />
      <Tab.Screen name="Favorites" component={FavoritesScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}
