import React, { useEffect } from 'react';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import TimerScreen from './app/timer';
import HistoryScreen from './app/history';
import { useNBStore } from './store/store';
import { t } from './app/locales';
import { Text } from 'react-native';
import mobileAds, { TestIds } from 'react-native-google-mobile-ads';
import { AdBanner } from './app/components/AdBanner';

const Tab = createBottomTabNavigator();

function TabNavigator() {
  const { lang } = useNBStore();
  const currentLang = (lang || 'en') as 'en' | 'ja'; // Default to 'en' if lang is undefined

  return (
    <Tab.Navigator
      screenOptions={{
        headerTitleStyle: {
          fontSize: 16,
          fontWeight: 'bold',
          color: '#333',
          marginTop: 4,
        },
        headerStyle: {
          height: 70,
        },
        tabBarStyle: {
          height: 50,
        },
        tabBarLabelStyle: {
          fontSize: 11,
        },
      }}
    >
      <Tab.Screen 
        name="Timer" 
        component={TimerScreen} 
        options={{ 
          title: t(currentLang, 'app.title'),
          tabBarLabel: t(currentLang, 'timer.title'),
          tabBarIcon: ({ color, size }) => (
            <Text style={{ fontSize: size, color }}>⏱️</Text>
          ),
        }} 
      />
      <Tab.Screen 
        name="History" 
        component={HistoryScreen} 
        options={{ 
          title: t(currentLang, 'app.title'),
          tabBarLabel: t(currentLang, 'history.title'),
          tabBarIcon: ({ color, size }) => (
            <Text style={{ fontSize: size, color }}>📉</Text>
          ),
        }} 
      />
    </Tab.Navigator>
  );
}

export default function App() {
  useEffect(() => {
    mobileAds()
      .initialize()
      .then(adapterStatuses => {
        console.log('AdMob initialized:', adapterStatuses);
      });
  }, []);

  return (
    <NavigationContainer theme={DefaultTheme}>
      <TabNavigator />
    </NavigationContainer>
  );
}
