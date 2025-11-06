import React, { useEffect } from 'react';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import TimerScreen from './app/timer';
import HistoryScreen from './app/history';
import { useNBStore } from './store/store';
import { t, type Lang } from './app/locales';
import { Text } from 'react-native';
import mobileAds, { TestIds } from 'react-native-google-mobile-ads';
import { AdBanner } from './app/components/AdBanner';
import * as Localization from 'expo-localization';

const Tab = createBottomTabNavigator();

function TabNavigator() {
  const { lang } = useNBStore();
  const currentLang = ((lang || 'en') as Lang);

  return (
    <Tab.Navigator
      screenOptions={{
        headerTitleStyle: {
          fontSize: 18,
          fontWeight: 'bold',
          color: '#E05A47',
        },
        headerTitleAlign: 'center',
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
            <Text style={{ fontSize: size, color }}>T</Text>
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
            <Text style={{ fontSize: size, color }}>H</Text>
          ),
        }}
      />
    </Tab.Navigator>
  );
}

export default function App() {
  const { lang, setLang } = useNBStore();

  useEffect(() => {
    // Initialize language from device locale if not already set
    if (!lang) {
      const locale = Localization.getLocales()[0];
      let detected: Lang = 'en';
      const code = locale?.languageCode;
      const region = locale?.regionCode;
      const script = (locale as any)?.scriptCode as string | undefined;
      switch (code) {
        case 'ja': detected = 'ja'; break;
        case 'es': detected = 'es'; break;
        default: detected = 'en';
      }
      setLang(detected);
      console.log('Device locale detected:', code, region, '-> Setting app language to:', detected);
    }

    // Initialize Google Mobile Ads with enhanced configuration
    mobileAds()
      .initialize()
      .then(adapterStatuses => {
        console.log('AdMob initialized successfully:', adapterStatuses);

        // Log initialization status for debugging
        adapterStatuses.forEach((status, index) => {
          console.log(`Adapter ${index}: ${status.name} - State: ${status.state} - ${status.description}`);
        });
      })
      .catch(error => {
        console.error('AdMob initialization failed:', error);
      });

    // Set additional global settings for better ad performance
    if (__DEV__) {
      console.log('Running in development mode - using test ads');
    }
  }, [lang, setLang]);

  return (
    <NavigationContainer theme={DefaultTheme}>
      <TabNavigator />
    </NavigationContainer>
  );
}
