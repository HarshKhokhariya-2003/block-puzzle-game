import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../types/navigation';
import { SplashScreen } from '../screens/SplashScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { StatisticsScreen } from '../screens/StatisticsScreen';
import { GameScreen } from '../screens/GameScreen';
import { DevPreviewScreen } from '../screens/DevPreviewScreen';
import { CustomGameScreen } from '../screens/CustomGameScreen';
import { colors } from '../theme';

const Stack = createNativeStackNavigator<RootStackParamList>();

export function RootNavigator() {
  return (
    <Stack.Navigator
      initialRouteName="Splash"
      screenOptions={{ headerShown: false, animation: 'fade', contentStyle: { backgroundColor: colors.bgTop } }}
    >
      <Stack.Screen name="Splash" component={SplashScreen} />
      <Stack.Screen name="Home" component={HomeScreen} />
      <Stack.Screen name="CustomGame" component={CustomGameScreen} options={{ animation: 'slide_from_right' }} />
      <Stack.Screen name="Settings" component={SettingsScreen} options={{ animation: 'slide_from_right' }} />
      <Stack.Screen name="Statistics" component={StatisticsScreen} options={{ animation: 'slide_from_right' }} />
      <Stack.Screen
        name="Game"
        component={GameScreen}
        options={{ animation: 'slide_from_bottom', gestureEnabled: false }}
      />
      {__DEV__ && <Stack.Screen name="DevPreview" component={DevPreviewScreen} options={{ animation: 'slide_from_right' }} />}
    </Stack.Navigator>
  );
}
