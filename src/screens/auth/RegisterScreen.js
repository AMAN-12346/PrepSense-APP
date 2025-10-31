import React, { useState, useEffect, useRef, useContext } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Dimensions,
  Animated,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
} from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
// If using context, import it: import { AuthContext } from '../context/AuthContext';

const API_URL = 'http://192.168.1.94:2000/api/auth/register'; // Change for prod

export default function RegisterScreen({ navigation }) {
  // const { login } = useContext(AuthContext); // If you use context, uncomment!

  const [formData, setFormData] = useState({
    fullName: '',
    emailOrPhone: '',
    password: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState(0);
  const [focusedField, setFocusedField] = useState(null);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const formAnims = useRef([
    new Animated.Value(0),
    new Animated.Value(0),
    new Animated.Value(0),
  ]).current;

  // Regex - strict
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  const phoneRegex = /^[+]?[\d\s\-().]{10,}$/;
  const passwordRegex = {
    minLength: /.{6,}/,
    hasUpperCase: /[A-Z]/,
    hasLowerCase: /[a-z]/,
    hasNumbers: /\d/,
    hasSpecial: /[!@#$%^&*(),.?":{}|<>]/,
  };

  useEffect(() => {
    startAnimations();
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
    ]).start();
    formAnims.forEach((anim, index) => {
      setTimeout(() => {
        Animated.timing(anim, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }).start();
      }, 200 + index * 100);
    });
  };

  const validateField = (field, value) => {
    const newErrors = { ...errors };

    switch (field) {
      case 'fullName':
        if (!value.trim()) newErrors.fullName = 'Full name is required';
        else if (value.trim().length < 2)
          newErrors.fullName = 'Name must be at least 2 characters';
        else delete newErrors.fullName;
        break;
      case 'emailOrPhone':
        if (!value.trim())
          newErrors.emailOrPhone = 'Email or phone is required';
        else if (!emailRegex.test(value) && !phoneRegex.test(value))
          newErrors.emailOrPhone = 'Please enter a valid email or phone number';
        else delete newErrors.emailOrPhone;
        break;
      case 'password':
        if (!value) newErrors.password = 'Password is required';
        else if (!passwordRegex.minLength.test(value))
          newErrors.password = 'Password must be at least 6 characters';
        else if (
          !(
            passwordRegex.hasUpperCase.test(value) &&
            passwordRegex.hasLowerCase.test(value) &&
            passwordRegex.hasNumbers.test(value) &&
            passwordRegex.hasSpecial.test(value)
          )
        )
          newErrors.password =
            'Password needs: uppercase, lowercase, number & special character';
        else delete newErrors.password;
        break;
    }
    setErrors(newErrors);
  };

  const calculatePasswordStrength = (password) => {
    let strength = 0;
    const checks = Object.values(passwordRegex);
    checks.forEach((regex) => {
      if (regex.test(password)) strength++;
    });
    if (strength <= 2) return 0; // Weak
    if (strength <= 4) return 1; // Medium
    return 2; // Strong
  };

  const handleInputChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    validateField(field, value);
    if (field === 'password') {
      setPasswordStrength(calculatePasswordStrength(value));
    }
  };

  const handleCreateAccount = async () => {
    Object.keys(formData).forEach((field) =>
      validateField(field, formData[field])
    );
    const hasErrors = Object.keys(errors).length > 0;
    const hasEmptyFields = Object.values(formData).some(
      (value) => !value.trim()
    );
    if (hasErrors || hasEmptyFields) {
      Alert.alert(
        'Validation Error',
        'Please fix all errors before proceeding.'
      );
      return;
    }
    setLoading(true);

    try {
      const result = await axios.post(`${API_URL}`, {
        fullName: formData.fullName.trim(),
        emailOrPhone: formData.emailOrPhone.trim(),
        password: formData.password,
      });
      console.log("result",result.data)
      const resData = result.data;
      if (resData.success) {
         const token = resData.data.accessToken;
      await AsyncStorage.setItem('accessToken', token);
        // If using context: await login(resData.data.accessToken, resData.data.profile)
        Alert.alert('Success', 'Account created successfully!', [
          { text: 'OK', onPress: () => navigation?.navigate('ExamSelection') },
        ]);
      } else {
        setErrors(resData.errors || {});
        Alert.alert(
          'Registration Failed',
          Object.values(resData.errors || {}).join('\n') ||
            'Something went wrong'
        );
      }
    } catch (err) {
      console.log("error",err)
      if (err.response && err.response.data && err.response.data.errors) {
        setErrors(err.response.data.errors);
        Alert.alert(
          'Registration Failed',
          Object.values(err.response.data.errors).join('\n')
        );
      } else {
        Alert.alert('Error', 'Network error. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const PrepSenseLogo = () => (
    <View style={styles.logoContainer}>
      <Svg width={40} height={40} viewBox='0 0 48 48'>
        <Path
          d='M24 6C14.0589 6 6 14.0589 6 24C6 33.9411 14.0589 42 24 42C33.9411 42 42 33.9411 42 24C42 16.9238 37.6699 10.9142 31.5 8.25'
          stroke='#343A40'
          strokeLinecap='round'
          strokeLinejoin='round'
          strokeWidth='3'
        />
        <Path
          d='M24 14V24H32'
          stroke='#00A99D'
          strokeLinecap='round'
          strokeLinejoin='round'
          strokeWidth='3'
        />
      </Svg>
      <Text style={styles.logoText}>PrepSense.ai</Text>
    </View>
  );



  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <StatusBar barStyle='dark-content' backgroundColor='#f6f7f8' />

      {/* Background - Exact HTML match */}
      <View style={styles.background}>
        {/* Subtle blur circles */}
        <View style={[styles.blurCircle, styles.purpleCircle]} />
        <View style={[styles.blurCircle, styles.tealCircle]} />
      </View>

      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.formContainer}>
            {/* Header Section */}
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
              <Text style={styles.title}>Create Your Account</Text>
              <Text style={styles.subtitle}>
                Join PrepSense.ai and start your journey!
              </Text>
            </Animated.View>

            {/* Form Section */}
            <View style={styles.form}>
              {/* Full Name Input */}
              <Animated.View
                style={[
                  styles.inputGroup,
                  {
                    opacity: formAnims[0],
                    transform: [
                      {
                        translateY: formAnims[0].interpolate({
                          inputRange: [0, 1],
                          outputRange: [20, 0],
                        }),
                      },
                    ],
                  },
                ]}
              >
                <Text style={styles.inputLabel}>Full Name</Text>
                <TextInput
                  style={[
                    styles.textInput,
                    focusedField === 'fullName' && styles.focusedInput,
                    errors.fullName && styles.errorInput,
                  ]}
                  placeholder='Enter your full name'
                  placeholderTextColor='#6C757D'
                  value={formData.fullName}
                  onChangeText={(text) => handleInputChange('fullName', text)}
                  onFocus={() => setFocusedField('fullName')}
                  onBlur={() => setFocusedField(null)}
                  autoCapitalize='words'
                />
                {errors.fullName && (
                  <Text style={styles.errorText}>{errors.fullName}</Text>
                )}
              </Animated.View>

              {/* Email/Phone Input */}
              <Animated.View
                style={[
                  styles.inputGroup,
                  {
                    opacity: formAnims[1],
                    transform: [
                      {
                        translateY: formAnims[1].interpolate({
                          inputRange: [0, 1],
                          outputRange: [20, 0],
                        }),
                      },
                    ],
                  },
                ]}
              >
                <Text style={styles.inputLabel}>Email or Phone Number</Text>
                <TextInput
                  style={[
                    styles.textInput,
                    focusedField === 'emailOrPhone' && styles.focusedInput,
                    errors.emailOrPhone && styles.errorInput,
                  ]}
                  placeholder='Enter your email or phone'
                  placeholderTextColor='#6C757D'
                  value={formData.emailOrPhone}
                  onChangeText={(text) =>
                    handleInputChange('emailOrPhone', text)
                  }
                  onFocus={() => setFocusedField('emailOrPhone')}
                  onBlur={() => setFocusedField(null)}
                  keyboardType='email-address'
                  autoCapitalize='none'
                />
                {errors.emailOrPhone && (
                  <Text style={styles.errorText}>{errors.emailOrPhone}</Text>
                )}
              </Animated.View>

              {/* Password Input */}
              <Animated.View
                style={[
                  styles.inputGroup,
                  {
                    opacity: formAnims[2],
                    transform: [
                      {
                        translateY: formAnims[2].interpolate({
                          inputRange: [0, 1],
                          outputRange: [20, 0],
                        }),
                      },
                    ],
                  },
                ]}
              >
                <Text style={styles.inputLabel}>Password</Text>
                <View
                  style={[
                    styles.passwordContainer,
                    focusedField === 'password' && styles.focusedInput,
                    errors.password && styles.errorInput,
                  ]}
                >
                  <TextInput
                    style={styles.passwordInput}
                    placeholder='Enter your password'
                    placeholderTextColor='#6C757D'
                    value={formData.password}
                    onChangeText={(text) => handleInputChange('password', text)}
                    onFocus={() => setFocusedField('password')}
                    onBlur={() => setFocusedField(null)}
                    secureTextEntry={!showPassword}
                    autoCapitalize='none'
                  />
                  <TouchableOpacity
                    style={styles.eyeButton}
                    onPress={() => setShowPassword(!showPassword)}
                  >
                    <MaterialIcons
                      name={showPassword ? 'visibility' : 'visibility_off'}
                      size={24}
                      color='#6C757D'
                    />
                  </TouchableOpacity>
                </View>
                {errors.password && (
                  <Text style={styles.errorText}>{errors.password}</Text>
                )}

                {/* Password Strength Indicator */}
                {formData.password.length > 0 && (
                  <View style={styles.strengthContainer}>
                    <View style={styles.strengthBars}>
                      <View
                        style={[
                          styles.strengthBar,
                          passwordStrength >= 0 && styles.weakBar,
                        ]}
                      />
                      <View
                        style={[
                          styles.strengthBar,
                          passwordStrength >= 1 && styles.mediumBar,
                        ]}
                      />
                      <View
                        style={[
                          styles.strengthBar,
                          passwordStrength >= 2 && styles.strongBar,
                        ]}
                      />
                    </View>
                    <Text
                      style={[
                        styles.strengthText,
                        passwordStrength === 0 && styles.weakText,
                        passwordStrength === 1 && styles.mediumText,
                        passwordStrength === 2 && styles.strongText,
                      ]}
                    >
                      {passwordStrength === 0
                        ? 'Weak'
                        : passwordStrength === 1
                        ? 'Medium'
                        : 'Strong'}
                    </Text>
                  </View>
                )}
              </Animated.View>

              {/* Create Account Button */}
              <TouchableOpacity
                style={styles.createButton}
                onPress={handleCreateAccount}
                activeOpacity={0.9}
              >
                <Text style={styles.createButtonText}>Create Account</Text>
              </TouchableOpacity>
              {/* Footer Links */}
              <View style={styles.footer}>
                <View style={styles.loginPrompt}>
                  <Text style={styles.loginPromptText}>
                    Already have an account?{' '}
                  </Text>
                  <TouchableOpacity
                    onPress={() => navigation?.navigate('Login')}
                  >
                    <Text style={styles.loginLink}>Log In</Text>
                  </TouchableOpacity>
                </View>

                <Text style={styles.termsText}>
                  By creating an account, you agree to our{' '}
                  <Text style={styles.linkText}>Terms of Service</Text> and{' '}
                  <Text style={styles.linkText}>Privacy Policy</Text>.
                </Text>
              </View>
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f6f7f8',
  },
  background: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#f6f7f8',
  },
  blurCircle: {
    position: 'absolute',
    width: 500,
    height: 500,
    borderRadius: 250,
  },
  purpleCircle: {},
  tealCircle: {},
  safeArea: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 20,
  },
  formContainer: {
    maxWidth: 400,
    width: '100%',
    alignSelf: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  logoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  logoText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#343A40',
    marginLeft: 12,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#343A40',
    textAlign: 'center',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 16,
    color: '#6C757D',
    textAlign: 'center',
    marginTop: 8,
  },
  form: {
    gap: 24,
  },
  inputGroup: {
    gap: 8,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#343A40',
    paddingBottom: 8,
  },
  textInput: {
    height: 56,
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    borderWidth: 1,
    borderColor: '#D1D5DB', // gray-300
    borderRadius: 12, // lg
    paddingHorizontal: 15,
    fontSize: 16,
    color: '#343A40',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
  },
  focusedInput: {
    borderColor: '#7A44CF', // HTML focus color
    borderWidth: 2,
    shadowColor: '#7A44CF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  errorInput: {
    borderColor: '#E02070',
    borderWidth: 2,
  },
  errorText: {
    fontSize: 12,
    color: '#E02070',
    marginTop: 4,
  },
  passwordContainer: {
    height: 56,
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
  },
  passwordInput: {
    flex: 1,
    paddingHorizontal: 15,
    fontSize: 16,
    color: '#343A40',
  },
  eyeButton: {
    paddingHorizontal: 15,
  },
  strengthContainer: {
    marginTop: 8,
    gap: 8,
  },
  strengthBars: {
    flexDirection: 'row',
    gap: 4,
  },
  strengthBar: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#E5E7EB',
  },
  weakBar: {
    backgroundColor: '#E02070',
  },
  mediumBar: {
    backgroundColor: '#FFC857',
  },
  strongBar: {
    backgroundColor: '#00A99D',
  },
  strengthText: {
    fontSize: 14,
    fontWeight: '500',
  },
  weakText: { color: '#E02070' },
  mediumText: { color: '#FFC857' },
  strongText: { color: '#00A99D' },
  createButton: {
    height: 56,
    backgroundColor: '#00A99D',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#00A99D',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
  createButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 8,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#D1D5DB',
  },
  dividerText: {
    paddingHorizontal: 16,
    fontSize: 14,
    color: '#6C757D',
    backgroundColor: '#f6f7f8',
  },
  googleButton: {
    height: 56,
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  googleButtonText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#343A40',
  },
  footer: {
    alignItems: 'center',
    gap: 16,
    marginTop: 8,
  },
  loginPrompt: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  loginPromptText: {
    fontSize: 14,
    color: '#6C757D',
  },
  loginLink: {
    fontSize: 14,
    fontWeight: '600',
    color: '#7A44CF',
  },
  termsText: {
    fontSize: 12,
    color: '#6C757D',
    textAlign: 'center',
    lineHeight: 16,
  },
  linkText: {
    textDecorationLine: 'underline',
    color: '#6C757D',
  },
});
