import React from 'react';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import TimerScreen from './app/timer';
import HistoryScreen from './app/history';
import { useNBStore } from './store/store'; // Changed from './app/store/store'
import { t } from './app/locales';

const Tab = createBottomTabNavigator();

function TabNavigator() {
  const { lang } = useNBStore();

  return (
    <Tab.Navigator>
      <Tab.Screen 
        name="Timer" 
        component={TimerScreen} 
        options={{ title: t(lang, 'timer.title') }} 
      />
      <Tab.Screen 
        name="History" 
        component={HistoryScreen} 
        options={{ title: t(lang, 'history.title') }} 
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
