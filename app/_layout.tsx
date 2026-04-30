import React from 'react';
import { Stack } from 'expo-router';
import { AuthProvider } from '../contexts/AuthContext';
import { MD3DarkTheme, Provider as PaperProvider } from 'react-native-paper';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Toast from 'react-native-toast-message'; 

const customTheme = {
  ...MD3DarkTheme,
  colors: {
    ...MD3DarkTheme.colors,
    primary: '#d4af37',         // Gold
    background: '#000000',      // Black
    surface: '#121212',         // Slightly lighter dark background
    onSurface: '#ffffff',       // White text on dark
    error: '#CF6679',
  },
};

export default function Layout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <PaperProvider theme={customTheme}>
        <AuthProvider>
          <Stack
            screenOptions={{
              headerShown: false,
            }}
          />
          {/* ✅ Toast goes here */}
          <Toast />
        </AuthProvider>
      </PaperProvider>
    </GestureHandlerRootView>
  );
}
