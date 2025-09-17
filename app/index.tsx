import React from 'react';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import TimerScreen from './timer';
import HistoryScreen from './history';
import { Text } from 'react-native';

const Tab = createBottomTabNavigator();

export default function App() {
  return (
    <NavigationContainer theme={DefaultTheme}>
      <Tab.Navigator>
        <Tab.Screen name="Timer" component={TimerScreen} options={{ title: 'Timer' }} />
        <Tab.Screen name="History" component={HistoryScreen} options={{ title: 'History' }} />
      </Tab.Navigator>
    </NavigationContainer>
  );
}
