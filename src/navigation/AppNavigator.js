import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { BackHandler, Alert } from 'react-native';
import { useAuth } from '../context/authContext';

// Screens
import SplashScreen from '../screens/SplashScreen';
import WelcomeScreen from '../screens/auth/WelcomeScreen';
import LoginScreen from '../screens/auth/LoginScreen';
import RegisterScreen from '../screens/auth/RegisterScreen';
import ExamSelectionScreen from '../screens/onboarding/ExamSelectionScreen';
import AIAssessmentScreen from '../screens/onboarding/AssessmentScreen.';
import TabNavigator from './TabNavigator';

const Stack = createStackNavigator();

function AppNavigator() {
  const { isAuthenticated, hasCompletedOnboarding, loading } = useAuth();
  const [showSplash, setShowSplash] = useState(true);

  // Hide splash after auth check completes
  useEffect(() => {
    if (!loading) {
      const timer = setTimeout(() => {
        setShowSplash(false);
      }, 1000); // Show splash for at least 1 second
      return () => clearTimeout(timer);
    }
  }, [loading]);

  // Show splash screen while loading
  if (loading || showSplash) {
    return (
      <NavigationContainer>
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Splash" component={SplashScreen} />
        </Stack.Navigator>
      </NavigationContainer>
    );
  }

  // Determine initial route based on auth state
  const getInitialRouteName = () => {
    if (isAuthenticated && hasCompletedOnboarding) {
      console.log('🏠 Navigating to Home (logged in + onboarding complete)');
      return 'Home';
    } else if (isAuthenticated && !hasCompletedOnboarding) {
      console.log('📝 Navigating to ExamSelection (logged in but no onboarding)');
      return 'ExamSelection';
    } else {
      console.log('👋 Navigating to Welcome (not logged in)');
      return 'Welcome';
    }
  };

  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName={getInitialRouteName()}
        screenOptions={{
          headerShown: false,
          gestureEnabled: false, // Disable swipe back gesture
        }}
      >
        {/* Auth Flow */}
        <Stack.Screen 
          name="Welcome" 
          component={WelcomeScreen}
          options={{ gestureEnabled: false }}
        />
        <Stack.Screen 
          name="Login" 
          component={LoginScreen}
        />
        <Stack.Screen 
          name="Register" 
          component={RegisterScreen}
        />
        
        {/* Onboarding Flow */}
        <Stack.Screen 
          name="ExamSelection" 
          component={ExamSelectionScreen}
          options={{ gestureEnabled: false }}
        />
        <Stack.Screen 
          name="AIAssessment" 
          component={AIAssessmentScreen}
          options={{ gestureEnabled: false }}
        />
        
        {/* Main App */}
        <Stack.Screen 
          name="Home" 
          component={TabNavigator}
          options={{ gestureEnabled: false }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

export default AppNavigator;