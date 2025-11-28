import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
  Image,
  ScrollView,
} from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { SafeAreaView } from 'react-native-safe-area-context';
import axios from 'axios';
import { useAuth } from '../../context/authContext';
import newWave from '../../assets/images/newWave.png';
import bottomNewWave from '../../assets/images/newBottomWave.png';
import Toast from 'react-native-toast-message';

const { width, height } = Dimensions.get('window');
const API_URL = 'http://192.168.1.60:2000/api';

export default function LoginScreen({ navigation }) {
  // State Management
  const [email, setEmail] = useState('aman.singh@moondive.co');
  const [password, setPassword] = useState('Moondive@1');
  const [showPassword, setShowPassword] = useState(false);
  const [focusedField, setFocusedField] = useState(null);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();

  // Validation regex
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  const phoneRegex = /^[+]?[\d\s\-().]{10,}$/;

  // Validate Email
  const validateEmail = (emailValue) => {
    return emailRegex.test(emailValue) || phoneRegex.test(emailValue);
  };

  // Handle Login
  const handleLogin = async () => {
    const newErrors = {};

    if (!email.trim()) {
      newErrors.email = 'Email or phone is required';
    } else if (!validateEmail(email)) {
      newErrors.email = 'Please enter a valid email or phone number';
    }

    if (!password) {
      newErrors.password = 'Password is required';
    } else if (password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);

      Toast.show({
        type: 'fancyToast',
        text1: 'Please fix all errors',
        position: 'bottom',
      });

      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(`${API_URL}/auth/login`, {
        emailOrPhone: email.trim(),
        password: password,
      });

      if (response.data.success) {
        const userData = response.data.data.user;
        const token = response.data.data.accessToken;

        const success = await login(userData, token);
        if (success) {
          setErrors({});
          navigation.navigate('ExamSelection');

          Toast.show({
            type: 'fancyToast',
            text1: 'Login Successful',
            position: 'bottom',
          });
        }
      } else {
        if (response.data.errors) {
          setErrors(response.data.errors);
          const errorMsg = Object.values(response.data.errors).join('\n');

          Toast.show({
            type: 'fancyToast',
            text1: errorMsg,
            position: 'bottom',
          });
        } else {
          Toast.show({
            type: 'fancyToast',
            text1: response.data.message || 'Login failed',
            position: 'bottom',
          });
        }
      }
    } catch (err) {
      let msg =
        err.response?.data?.message ||
        'Something went wrong. Please try again.';

      if (err.response?.status === 400 && err.response.data?.errors) {
        setErrors(err.response.data.errors);
        msg = Object.values(err.response.data.errors).join('\n');
      } else if (err.response?.status === 401) {
        msg = 'Email / Phone or Password is incorrect';
      } else if (err.response?.status === 404) {
        msg = 'User not found. Please register first.';
      } else if (!err.response) {
        msg = 'Please check your internet connection';
      }

      Toast.show({
        type: 'fancyToast',
        text1: msg,
        position: 'bottom',
      });
    } finally {
      setLoading(false);
    }
  };

  // Handle Forgot Password
  const handleForgotPassword = () => {
    navigation.navigate('ForgotPassword');
  };

  return (
    <View style={styles.container}>
      <StatusBar
        barStyle='light-content'
        backgroundColor='#16525B'
        translucent
      />

      {/* Header Section */}
      <View style={styles.headerContainer}>
        <SafeAreaView style={styles.headerSafeArea}>
          <View style={styles.headerContent}>
            <View style={styles.headerText}>
              <Text style={styles.headerTitle}>Login</Text>
              <Text style={styles.headerSubtitle}>
                Start your journey towards smarter learning today.
              </Text>
            </View>
          </View>
        </SafeAreaView>

        {/* Top Wave */}
        <Image source={newWave} style={styles.topWave} />
      </View>

      {/* Main Content */}
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps='handled'
        >
          {/* Form Container */}
          <View style={styles.formContainer}>
            {/* Email Input */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Email</Text>
              <View
                style={[
                  styles.inputContainer,
                  focusedField === 'email' && styles.focusedContainer,
                  errors.email && styles.errorContainer,
                ]}
              >
                <MaterialIcons
                  name='email'
                  size={20}
                  color='#9CA3AF'
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.textInput}
                  placeholder='Enter your email or phone'
                  placeholderTextColor='#AAAAAA'
                  value={email}
                  onChangeText={setEmail}
                  keyboardType='email-address'
                  autoCapitalize='none'
                  onFocus={() => setFocusedField('email')}
                  onBlur={() => setFocusedField(null)}
                />
              </View>
              {errors.email && (
                <Text style={styles.errorText}>{errors.email}</Text>
              )}
            </View>

            {/* Password Input */}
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
                  name='lock-outline'
                  size={20}
                  color='#9CA3AF'
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.textInput}
                  placeholder='Enter your password'
                  placeholderTextColor='#AAAAAA'
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                  onFocus={() => setFocusedField('password')}
                  onBlur={() => setFocusedField(null)}
                />
                <TouchableOpacity
                  onPress={() => setShowPassword(!showPassword)}
                >
                  <MaterialIcons
                    name={showPassword ? 'visibility' : 'visibility-off'}
                    size={20}
                    color='#9CA3AF'
                  />
                </TouchableOpacity>
              </View>
              {errors.password && (
                <Text style={styles.errorText}>{errors.password}</Text>
              )}
            </View>

            {/* Forgot Password Link */}
            <TouchableOpacity
              onPress={handleForgotPassword}
              style={styles.forgotPasswordContainer}
            >
              <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
            </TouchableOpacity>

            {/* Login Button */}
            <TouchableOpacity
              style={[
                styles.loginButton,
                loading && styles.loginButtonDisabled,
              ]}
              onPress={handleLogin}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color='white' size='small' />
              ) : (
                <Text style={styles.loginButtonText}>Login</Text>
              )}
            </TouchableOpacity>

            {/* Divider */}
            <View style={styles.dividerContainer}>
              <View style={styles.divider} />
              <Text style={styles.dividerText}>OR</Text>
              <View style={styles.divider} />
            </View>

            {/* Register Link */}
            <View style={styles.registerContainer}>
              <Text style={styles.registerPromptText}>
                Don't have an account?{' '}
              </Text>
              <TouchableOpacity
                onPress={() => navigation?.navigate('Register')}
              >
                <Text style={styles.registerLinkText}>Sign up</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Bottom Wave */}
      <Image
        source={bottomNewWave}
        style={styles.bottomWave}
        resizeMode='cover'
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },

  // Header
  headerContainer: {
    height: height * 0.32,
    position: 'relative',
  },
  headerSafeArea: {
    flex: 1,
    zIndex: 2,
  },
  headerContent: {
    paddingHorizontal: 20,
    paddingTop: Dimensions.get('window').height * 0.13,
  },
  headerText: {
    paddingBottom: 20,
  },
  headerTitle: {
    fontSize: 42,
    fontWeight: '700',
    color: '#16525B',
    marginBottom: 8,
    width: '65%',
  },
  headerSubtitle: {
    fontSize: 18,
    color: '#9A9A9A',
    lineHeight: 22,
    width: '80%',
  },
  topWave: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: width,
    height: 150,
    zIndex: 1,
  },

  // Main Content
  keyboardView: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 20,
  },

  // Form Container
  formContainer: {
    borderRadius: 24,
    padding:
      Platform.OS === 'ios'
        ? Dimensions.get('window').height * 0.06
        : Dimensions.get('window').height * 0.01,
    paddingHorizontal: 2,
    zIndex: 10,
    gap: Platform.OS === 'ios' ? '' : 6,
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#9A9A9A',
    marginBottom: 8,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    height: 52,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000', // Shadow color
    shadowOffset: { width: 0, height: 2 }, // Offset for shadow
    shadowOpacity: 0.1, // Opacity
    shadowRadius: 3, // Blur radius
    elevation: 2, // Android shadow
  },
  focusedContainer: {
    borderColor: '#16525B',
    backgroundColor: 'white',
  },
  errorContainer: {
    borderColor: '#EF4444',
    backgroundColor: '#FEF2F2',
  },
  inputIcon: {
    marginHorizontal: 12,
  },
  textInput: {
    flex: 1,
    fontSize: 15,
    color: '#333333',
    height: '100%',
  },

  // Error Text
  errorText: {
    fontSize: 12,
    color: '#EF4444',
    marginTop: 6,
  },

  // Forgot Password
  forgotPasswordContainer: {
    alignItems: 'flex-end',
    marginBottom: 20,
    marginTop: -10,
  },
  forgotPasswordText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#16525B',
  },

  // Button
  loginButton: {
    height: 50,
    backgroundColor: '#16525B',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  loginButtonDisabled: {
    backgroundColor: '#9CA3AF',
    opacity: 0.7,
  },
  loginButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },

  // Divider
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 24,
  },
  divider: {
    flex: 1,
    height: 1,
    backgroundColor: '#E0E0E0',
  },
  dividerText: {
    marginHorizontal: 12,
    fontSize: 13,
    color: '#888888',
    fontWeight: '600',
  },

  // Register Link
  registerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  registerPromptText: {
    fontSize: 14,
    color: '#888888',
  },
  registerLinkText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#16525B',
  },

  // Bottom Wave
  bottomWave: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: width * 0.23,
    height: height * 0.35,
    zIndex: 5,
  },
});
