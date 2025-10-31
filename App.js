import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider } from './src/context/authContext';
import AppNavigator from './src/navigation/AppNavigator';

export default function App() {
 return (
    <AuthProvider>
      <StatusBar
        barStyle="dark-content"
        backgroundColor="transparent"
        translucent
      />
      <AppNavigator />
    </AuthProvider>
  );
}
