import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Animated,
  StatusBar,
  Alert,
  ActivityIndicator,
  BackHandler,
} from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import Svg, { Path } from 'react-native-svg';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CommonActions } from '@react-navigation/native';
import { useAuth } from '../../context/authContext';

const { width, height } = Dimensions.get('window');
const API_URL = 'http://192.168.1.94:2000/api';

export default function LoginScreen({ navigation }) {
  const { login, completeOnboarding } = useAuth();
  
  const [formData, setFormData] = useState({
    emailOrPhone: '',
    password: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [focusedField, setFocusedField] = useState(null);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const cardAnim = useRef(new Animated.Value(0)).current;

  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  const phoneRegex = /^[+]?[\d\s\-().]{10,}$/;

  useEffect(() => {
    startAnimations();

    // Handle back button on Login screen
    const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
      navigation.navigate('Welcome');
      return true;
    });

    return () => backHandler.remove();
  }, []);

  const startAnimations = () => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 500,
        useNativeDriver: true,
      }),
      Animated.timing(cardAnim, {
        toValue: 1,
        duration: 700,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const validateField = (field, value) => {
    const newErrors = { ...errors };

    switch (field) {
      case 'emailOrPhone':
        if (!value.trim()) {
          newErrors.emailOrPhone = 'Email or phone is required';
        } else if (!emailRegex.test(value) && !phoneRegex.test(value)) {
          newErrors.emailOrPhone = 'Please enter a valid email or phone number';
        } else {
          delete newErrors.emailOrPhone;
        }
        break;

      case 'password':
        if (!value) {
          newErrors.password = 'Password is required';
        } else if (value.length < 6) {
          newErrors.password = 'Password must be at least 6 characters';
        } else {
          delete newErrors.password;
        }
        break;
    }

    setErrors(newErrors);
  };

  const handleInputChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleInputBlur = (field, value) => {
    validateField(field, value);
  };

  const handleLogin = async () => {
    Object.keys(formData).forEach((field) => {
      validateField(field, formData[field]);
    });

    const hasErrors = Object.keys(errors).length > 0;
    const hasEmptyFields = Object.values(formData).some(
      (value) => !value.trim()
    );

    if (hasErrors || hasEmptyFields) {
      Alert.alert(
        'Login Error',
        'Please check your credentials and try again.'
      );
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(`${API_URL}/auth/login`, {
        emailOrPhone: formData.emailOrPhone.trim(),
        password: formData.password,
      });

      if (response.data.success) {
        const { accessToken, profile } = response.data.data;
        
        // Save token
        await AsyncStorage.setItem('accessToken', accessToken);
        
        // Mark onboarding as completed (since they're logging in)
        await AsyncStorage.setItem('onboardingCompleted', 'true');
        
        // Update auth context
        await login(profile, accessToken);
        await completeOnboarding();

        // Reset navigation stack and go to Home
        navigation.dispatch(
          CommonActions.reset({
            index: 0,
            routes: [{ name: 'Home' }],
          })
        );
      } else {
        Alert.alert(
          'Login Failed',
          response.data.message || 'Invalid credentials'
        );
      }
    } catch (error) {
      console.error('Login error:', error);
      if (error.response && error.response.data) {
        const backendErrors = error.response.data.errors;
        if (backendErrors) {
          setErrors(backendErrors);
          Alert.alert('Login Failed', Object.values(backendErrors).join('\n'));
        } else {
          Alert.alert(
            'Login Failed',
            error.response.data.message || 'Something went wrong'
          );
        }
      } else {
        Alert.alert(
          'Network Error',
          'Please check your connection and try again.'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const PrepSenseLogo = () => (
    <View style={styles.logoContainer}>
      <Svg width={32} height={32} viewBox='0 0 48 48'>
        <Path
          d='M24 6C14.0589 6 6 14.0589 6 24C6 33.9411 14.0589 42 24 42C33.9411 42 42 33.9411 42 24C42 16.9238 37.6699 10.9142 31.5 8.25'
          stroke='#4A90E2'
          strokeLinecap='round'
          strokeLinejoin='round'
          strokeWidth='3'
        />
        <Path
          d='M24 14V24H32'
          stroke='#50E3C2'
          strokeLinecap='round'
          strokeLinejoin='round'
          strokeWidth='3'
        />
      </Svg>
      <Text style={styles.logoText}>PrepSense.ai</Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle='dark-content' backgroundColor='#F7F9FC' />

      <SafeAreaView style={styles.safeArea}>
        <KeyboardAwareScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps='handled'
          enableOnAndroid={true}
          enableAutomaticScroll={true}
          extraScrollHeight={20}
        >
          <View style={styles.content}>
            <View style={styles.formWrapper}>
              <Animated.View
                style={[
                  styles.header,
                  {
                    opacity: fadeAnim,
                    transform: [{ translateY: slideAnim }],
                  },
                ]}
              >
                <PrepSenseLogo />
              </Animated.View>

              <Animated.View
                style={[
                  styles.card,
                  {
                    opacity: cardAnim,
                    transform: [
                      {
                        scale: cardAnim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [0.9, 1],
                        }),
                      },
                    ],
                  },
                ]}
              >
                <View style={styles.welcomeSection}>
                  <Text style={styles.welcomeTitle}>Welcome Back!</Text>
                  <Text style={styles.welcomeSubtitle}>
                    Login to continue your preparation journey.
                  </Text>
                </View>

                <View style={styles.form}>
                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Email or Phone Number</Text>
                    <View
                      style={[
                        styles.inputContainer,
                        focusedField === 'emailOrPhone' && styles.focusedContainer,
                        errors.emailOrPhone && styles.errorContainer,
                      ]}
                    >
                      <MaterialIcons
                        name='mail'
                        size={20}
                        color='#888888'
                        style={styles.inputIcon}
                      />
                      <TextInput
                        style={styles.textInput}
                        value={formData.emailOrPhone}
                        onChangeText={(text) => handleInputChange('emailOrPhone', text)}
                        onBlur={() => handleInputBlur('emailOrPhone', formData.emailOrPhone)}
                        onFocus={() => setFocusedField('emailOrPhone')}
                        placeholder='Enter your email or phone'
                        placeholderTextColor='#9CA3AF'
                        keyboardType='email-address'
                        autoCapitalize='none'
                        editable={!loading}
                      />
                    </View>
                    {errors.emailOrPhone && (
                      <Text style={styles.errorText}>{errors.emailOrPhone}</Text>
                    )}
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Password</Text>
                    <View
                      style={[
                        styles.inputContainer,
                        focusedField === 'password' && styles.focusedContainer,
                        errors.password && styles.errorContainer,
                      ]}
                    >
                      <MaterialIcons
                        name='lock'
                        size={20}
                        color='#888888'
                        style={styles.inputIcon}
                      />
                      <TextInput
                        style={styles.textInput}
                        value={formData.password}
                        onChangeText={(text) => handleInputChange('password', text)}
                        onBlur={() => handleInputBlur('password', formData.password)}
                        onFocus={() => setFocusedField('password')}
                        placeholder='Enter your password'
                        placeholderTextColor='#9CA3AF'
                        secureTextEntry={!showPassword}
                        autoCapitalize='none'
                        editable={!loading}
                      />
                      <TouchableOpacity
                        onPress={() => setShowPassword(!showPassword)}
                        style={styles.eyeButton}
                        disabled={loading}
                      >
                        <MaterialIcons
                          name={showPassword ? 'visibility' : 'visibility-off'}
                          size={20}
                          color='#888888'
                        />
                      </TouchableOpacity>
                    </View>
                    {errors.password && (
                      <Text style={styles.errorText}>{errors.password}</Text>
                    )}
                  </View>

                  <View style={styles.formOptions}>
                    <TouchableOpacity
                      style={styles.checkboxContainer}
                      onPress={() => setRememberMe(!rememberMe)}
                      disabled={loading}
                    >
                      <View
                        style={[
                          styles.checkbox,
                          rememberMe && styles.checkedCheckbox,
                        ]}
                      >
                        {rememberMe && (
                          <MaterialIcons name='check' size={14} color='white' />
                        )}
                      </View>
                      <Text style={styles.checkboxLabel}>Remember Me</Text>
                    </TouchableOpacity>

                    <TouchableOpacity disabled={loading}>
                      <Text style={styles.forgotPasswordLink}>
                        Forgot Password?
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <TouchableOpacity
                    style={[
                      styles.loginButton,
                      loading && styles.loginButtonDisabled,
                    ]}
                    onPress={handleLogin}
                    activeOpacity={0.9}
                    disabled={loading}
                  >
                    {loading ? (
                      <ActivityIndicator color='white' size='small' />
                    ) : (
                      <Text style={styles.loginButtonText}>Login</Text>
                    )}
                  </TouchableOpacity>
                </View>
              </Animated.View>

              <View style={styles.footer}>
                <Text style={styles.footerText}>
                  Don't have an account?{' '}
                </Text>
                <TouchableOpacity
                  onPress={() => navigation.navigate('Register')}
                  disabled={loading}
                >
                  <Text style={styles.signUpLink}>Sign Up</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </KeyboardAwareScrollView>
      </SafeAreaView>
    </View>
  );
}


const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F7F9FC',
  },
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  content: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 20,
    minHeight: height * 0.9,
  },
  formWrapper: {
    width: '100%',
    maxWidth: 400,
    gap: 16,
  },
  header: {
    alignItems: 'center',
    paddingBottom: 16,
  },
  logoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  logoText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333333',
  },
  card: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 32,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 3,
    borderWidth: 1,
    borderColor: 'rgba(228, 228, 231, 0.3)',
  },
  welcomeSection: {
    alignItems: 'center',
    marginBottom: 24,
  },
  welcomeTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 8,
    letterSpacing: -0.5,
  },
  welcomeSubtitle: {
    fontSize: 16,
    color: '#888888',
    textAlign: 'center',
    lineHeight: 24,
  },
  form: {
    gap: 16,
  },
  inputGroup: {
    gap: 8,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#888888',
    paddingBottom: 8,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    height: 48,
    paddingHorizontal: 14,
    backgroundColor: 'transparent',
  },
  focusedContainer: {
    borderColor: '#4A90E2',
    borderWidth: 2,
    shadowColor: '#4A90E2',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  errorContainer: {
    borderColor: '#FF4444',
    borderWidth: 2,
  },
  inputIcon: {
    marginRight: 12,
  },
  textInput: {
    flex: 1,
    fontSize: 16,
    color: '#333333',
    paddingVertical: 0,
    textAlignVertical: 'center',
  },
  eyeButton: {
    padding: 4,
  },
  errorText: {
    fontSize: 12,
    color: '#FF4444',
    marginTop: 4,
  },
  formOptions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  checkbox: {
    width: 16,
    height: 16,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 3,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'white',
  },
  checkedCheckbox: {
    backgroundColor: '#4A90E2',
    borderColor: '#4A90E2',
  },
  checkboxLabel: {
    fontSize: 14,
    color: '#888888',
  },
  forgotPasswordLink: {
    fontSize: 14,
    fontWeight: '500',
    color: '#4A90E2',
  },
  loginButton: {
    backgroundColor: '#4A90E2',
    height: 48,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
    shadowColor: '#4A90E2',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.39,
    shadowRadius: 14,
    elevation: 8,
  },
  loginButtonDisabled: {
    opacity: 0.6,
  },
  loginButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: 'white',
  },
  footer: {
    alignItems: 'center',
    paddingTop: 16,
  },
  footerText: {
    fontSize: 14,
    color: '#888888',
    textAlign: 'center',
  },
  signUpLink: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#4A90E2',
  },
});
