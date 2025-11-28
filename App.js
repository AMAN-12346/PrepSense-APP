import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider } from './src/context/authContext';
import AppNavigator from './src/navigation/AppNavigator';
import Toast from 'react-native-toast-message';
import { toastConfig } from './toast.config';

export default function App() {
  return (
    <AuthProvider>
      <StatusBar
        barStyle='dark-content'
        backgroundColor='transparent'
        translucent
      />

      <AppNavigator />
      <Toast config={toastConfig} />
    </AuthProvider>
  );
}
