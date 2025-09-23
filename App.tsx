import React from 'react';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import TimerScreen from './app/timer';
import HistoryScreen from './app/history';
import { useNBStore } from './store/store';
import { t } from './app/locales';
import { Text } from 'react-native';

const Tab = createBottomTabNavigator();

function TabNavigator() {
  const { lang } = useNBStore();

  return (
    <Tab.Navigator
      screenOptions={{
        headerTitleStyle: {
          fontSize: 20, // Change this value to make it bigger (currently 18)
          fontWeight: 'bold', // You can also add font weight
          color: '#333', // Custom color
        },
      }}
    >
      <Tab.Screen 
        name="Timer" 
        component={TimerScreen} 
        options={{ 
          title: t(lang, 'app.title'), // Use consistent app title
          tabBarLabel: t(lang, 'timer.title'), // Tab label still shows "Timer"
          tabBarIcon: ({ color, size }) => (
            <Text style={{ fontSize: size, color }}>⏱️</Text>
          ),
        }} 
      />
      <Tab.Screen 
        name="History" 
        component={HistoryScreen} 
        options={{ 
          title: t(lang, 'app.title'), // Use consistent app title
          tabBarLabel: t(lang, 'history.title'), // Tab label still shows "History"
          tabBarIcon: ({ color, size }) => (
            <Text style={{ fontSize: size, color }}>📉</Text>
          ),
        }} 
      />
    </Tab.Navigator>
  );
}

export default function App() {
  return (
    <NavigationContainer theme={DefaultTheme}>
      <TabNavigator />
    </NavigationContainer>
  );
}
