import React, { createContext, useState, useContext, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
const API_URL = 'http://192.168.1.60:2000/api';

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState(false);

  useEffect(() => {
    checkAuthState();
  }, []);

  const checkAuthState = async () => {
    try {
      console.log('🔍 Checking auth state...');
      setLoading(true);

      const token = await AsyncStorage.getItem('accessToken');
      console.log('TOKEN:', token);
      const onboardingCompleted = await AsyncStorage.getItem(
        'onboardingCompleted'
      );

      console.log('Token found:', token ? 'Yes' : 'No');
      console.log('Onboarding completed:', onboardingCompleted ? 'Yes' : 'No');

      if (token) {
        try {
          const response = await axios.get(`${API_URL}/auth/profile`, {
            headers: { Authorization: `Bearer ${token}` },
            timeout: 5000,
          });

          if (response.data.success) {
            console.log('✅ Token valid, user authenticated');
            setUser(response.data.data);
            setIsAuthenticated(true);
            setHasCompletedOnboarding(onboardingCompleted === 'true');
          } else {
            console.log('❌ Token invalid, logging out');
            await logout();
          }
        } catch (error) {
          console.log('⚠️ Token verification failed:', error.message);
          // If network error, keep token but mark as not authenticated
          if (
            error.code === 'ECONNABORTED' ||
            error.message.includes('Network')
          ) {
            console.log('📶 Network issue, keeping local session');
            setIsAuthenticated(false);
          } else {
            await logout();
          }
        }
      } else {
        console.log('ℹ️ No token found - new user');
        setIsAuthenticated(false);
        setUser(null);
        setHasCompletedOnboarding(false);
      }
    } catch (error) {
      console.log('❌ Auth check error:', error);
      setIsAuthenticated(false);
      setUser(null);
      setHasCompletedOnboarding(false);
    } finally {
      setTimeout(() => setLoading(false), 3500); // 3.5 second delay
      console.log('✅ Auth check completed');
      console.log('✅ Auth check completed');
    }
  };

  const login = async (userData, token) => {
    try {
      console.log('🔐 Logging in user...');
      await AsyncStorage.setItem('accessToken', token);
      setUser(userData);
      setIsAuthenticated(true);
      console.log('✅ Login successful');
      return true;
    } catch (error) {
      console.log('❌ Login error:', error);
      return false;
    }
  };

  const completeOnboarding = async () => {
    try {
      console.log('✅ Marking onboarding as completed');
      await AsyncStorage.setItem('onboardingCompleted', 'true');
      setHasCompletedOnboarding(true);
    } catch (error) {
      console.log('❌ Error saving onboarding status:', error);
    }
  };

  const logout = async () => {
    try {
      console.log('🚪 Logging out user...');
      await AsyncStorage.multiRemove([
        'accessToken',
        'refreshToken',
        'selectedExams',
        'onboardingCompleted',
        'assessmentCompleted',
      ]);
      setUser(null);
      setIsAuthenticated(false);
      setHasCompletedOnboarding(false);
      console.log('✅ Logout successful');
    } catch (error) {
      console.log('❌ Logout error:', error);
    }
  };

  const value = {
    user,
    loading,
    isAuthenticated,
    hasCompletedOnboarding,
    login,
    logout,
    checkAuthState,
    completeOnboarding,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
