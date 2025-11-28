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
const { width, height } = Dimensions.get('window');
import Toast from 'react-native-toast-message';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';

const API_URL = 'http://192.168.1.60:2000/api';

export default function RegisterScreen({ navigation }) {
  // State Management
  const [step, setStep] = useState(1); // 1: Email Verification, 2: Account Setup
  const [email, setEmail] = useState('aman.singh@moondive.co');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState(0);
  const [focusedField, setFocusedField] = useState(null);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();

  // Validation regex
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  const phoneRegex = /^[+]?[\d\s\-().]{10,}$/;
  const passwordRegex = {
    minLength: /.{6,}/,
    hasUpperCase: /[A-Z]/,
    hasLowerCase: /[a-z]/,
    hasNumbers: /\d/,
    hasSpecial: /[!@#$%^&*(),.?":{}|<>]/,
  };

  // Validate Email
  const validateEmail = (emailValue) => {
    return emailRegex.test(emailValue) || phoneRegex.test(emailValue);
  };

  // Send OTP
  const handleSendOTP = async () => {
    if (!email.trim()) {
      setErrors({ email: 'Email is required' });
      Toast.show({
        type: 'fancyToast',
        text1: 'Email is required',
        position: 'bottom',
      });
      return;
    }

    if (!validateEmail(email)) {
      setErrors({ email: 'Please enter a valid email or phone number' });
      Toast.show({
        type: 'fancyToast',
        text1: 'Invalid email or phone',
        position: 'bottom',
      });
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(`${API_URL}/auth/send-otp`, {
        emailOrPhone: email.trim(),
      });

      if (response.data.success) {
        setOtpSent(true);
        setErrors({});
        Toast.show({
          type: 'fancyToast',
          text1: response.data.message,
          position: 'bottom',
        });
      } else {
        setErrors({ email: response.data.message });
        Toast.show({
          type: 'fancyToast',
          text1: response.data.message,
          position: 'bottom',
        });
      }
    } catch (err) {
      let msg =
        err.response?.data?.message ||
        'Unable to send OTP. Check your internet.';

      Toast.show({ type: 'fancyToast', text1: msg, position: 'bottom' });
    } finally {
      setLoading(false);
    }
  };

  // Verify OTP
  const handleVerifyOTP = async () => {
    if (!otp.trim() || otp.length !== 6) {
      setErrors({ otp: 'Please enter a valid 6-digit OTP' });
      Toast.show({
        type: 'fancyToast',
        text1: 'Invalid OTP',
        position: 'bottom',
      });
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(`${API_URL}/auth/verify-otp`, {
        emailOrPhone: email.trim(),
        otp: otp.trim(),
      });

      if (response.data.success) {
        setStep(2);
        setErrors({});
        setOtp('');
        Toast.show({
          type: 'fancyToast',
          text1: 'OTP Verified ✅',
          position: 'bottom',
        });
      } else {
        setErrors({ otp: response.data.message });
        Toast.show({
          type: 'fancyToast',
          text1: response.data.message,
          position: 'bottom',
        });
      }
    } catch (err) {
      let msg =
        err.response?.data?.message || 'Unable to verify OTP. Try again.';
      Toast.show({ type: 'fancyToast', text1: msg, position: 'bottom' });
    } finally {
      setLoading(false);
    }
  };

  // Calculate Password Strength
  const calculatePasswordStrength = (pwd) => {
    let strength = 0;
    Object.values(passwordRegex).forEach((regex) => {
      if (regex.test(pwd)) strength++;
    });
    return strength <= 2 ? 0 : strength <= 4 ? 1 : 2;
  };

  // Handle Password Change
  const handlePasswordChange = (pwd) => {
    setPassword(pwd);
    setPasswordStrength(calculatePasswordStrength(pwd));
    if (pwd) {
      delete errors.password;
    }
  };

  // Create Account
  // Create Account
  const handleCreateAccount = async () => {
    const newErrors = {};

    if (!fullName.trim()) newErrors.fullName = 'Full name is required';
    else if (fullName.trim().length < 2)
      newErrors.fullName = 'Name must be at least 2 characters';

    if (!password) newErrors.password = 'Password is required';
    else if (!passwordRegex.minLength.test(password))
      newErrors.password = 'Password must be at least 6 characters';
    else if (
      !/[A-Z]/.test(password) ||
      !/[a-z]/.test(password) ||
      !/\d/.test(password) ||
      !/[!@#$%^&*(),.?":{}|<>]/.test(password)
    ) {
      newErrors.password =
        'Password must include uppercase, lowercase, number & special character';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      Toast.show({
        type: 'fancyToast',
        text1: 'Please fill all required fields',
        position: 'bottom',
      });
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(`${API_URL}/auth/register`, {
        fullName: fullName.trim(),
        emailOrPhone: email.trim(),
        password,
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
            text1: 'Account Created 🎉',
            position: 'bottom',
          });
        }
      } else {
        let msg = response.data.errors
          ? Object.values(response.data.errors).join('\n')
          : response.data.message || 'Registration failed';

        Toast.show({ type: 'fancyToast', text1: msg, position: 'bottom' });
      }
    } catch (err) {
      let msg =
        err.response?.data?.message ||
        'Something went wrong. Please try again.';

      Toast.show({ type: 'fancyToast', text1: msg, position: 'bottom' });
    } finally {
      setLoading(false);
    }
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
            {/* <TouchableOpacity
              onPress={() => navigation.goBack()}
              style={styles.backButton}
            >
              <MaterialIcons name="arrow-back" size={24} color="white" />
            </TouchableOpacity> */}

            <View style={styles.headerText}>
              <Text style={styles.headerTitle}>
                {step === 1 ? 'Create Your Account' : 'Create Your Account'}
              </Text>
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
      <KeyboardAwareScrollView
        enableOnAndroid={true}
        extraScrollHeight={60}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps='handled'
      >
        <View
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps='handled'
        >
          {/* STEP 1: Email Verification */}
          {step === 1 ? (
            <View style={styles.formContainer}>
              <View>
                {/* Email Input */}
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Email</Text>
                  <View
                    style={[
                      styles.emailContainer,
                      errors.email && styles.emailContainerError,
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
                      placeholder='Enter your email address'
                      placeholderTextColor='#AAAAAA'
                      value={email}
                      onChangeText={setEmail}
                      keyboardType='email-address'
                      autoCapitalize='none'
                      editable={!otpSent}
                    />
                    {!otpSent && (
                      <TouchableOpacity
                        style={[
                          styles.verifyButton,
                          loading && styles.verifyButtonDisabled,
                        ]}
                        onPress={handleSendOTP}
                        disabled={loading}
                      >
                        <Text style={styles.verifyButtonText}>
                          {loading ? '...' : 'Verify'}
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                  {errors.email && (
                    <Text style={styles.errorText}>{errors.email}</Text>
                  )}
                </View>

                {/* OTP Message - ALWAYS VISIBLE */}
                <Text
                  style={[
                    styles.otpMessage,
                    !otpSent && styles.otpMessageDisabled,
                  ]}
                >
                  Check your inbox! A 6-digit OTP has been sent to your
                  registered email or phone number.
                </Text>

                {/* OTP Input - ALWAYS VISIBLE BUT DISABLED UNTIL otpSent */}
                <View style={styles.inputGroups}>
                  <TextInput
                    style={[
                      styles.otpInputUnderline,
                      errors.otp && styles.otpInputUnderlineError,
                      !otpSent && styles.otpInputUnderlineDisabled,
                    ]}
                    placeholder='Enter OTP'
                    placeholderTextColor={otpSent ? '#AAAAAA' : '#DDDDDD'}
                    value={otp}
                    onChangeText={setOtp}
                    maxLength={6}
                    keyboardType='number-pad'
                    editable={otpSent}
                  />
                  {errors.otp && (
                    <Text style={styles.errorText}>{errors.otp}</Text>
                  )}
                </View>
              </View>

              {/* Next Button - ALWAYS VISIBLE BUT DISABLED UNTIL OTP VERIFIED */}
              <View>
                <View style={styles.nextButtonContainer}>
                  <TouchableOpacity
                    style={[
                      styles.nextButton,
                      (!otpSent || loading) && styles.nextButtonDisabled,
                    ]}
                    onPress={handleVerifyOTP}
                    disabled={!otpSent || loading}
                  >
                    <Text style={styles.nextButtonText}>
                      {loading ? 'Verifying...' : 'Next'}
                    </Text>
                  </TouchableOpacity>
                </View>

                {/* Login Link */}
                <View style={styles.loginContainer}>
                  <Text style={styles.loginPromptText}>Have an account? </Text>
                  <TouchableOpacity
                    onPress={() => navigation?.navigate('Login')}
                  >
                    <Text style={styles.loginLinkText}>Log in</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          ) : (
            // STEP 2: Account Setup
            <View style={styles.formContainer}>
              {/* Email Display (Auto-filled) */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Email</Text>
                <View style={[styles.inputContainer, styles.disabledInput]}>
                  <MaterialIcons
                    name='email'
                    size={20}
                    color='#9CA3AF'
                    style={styles.inputIcon}
                  />
                  <TextInput
                    style={styles.textInput}
                    value={email}
                    editable={false}
                  />
                  <MaterialIcons
                    name='check-circle'
                    size={20}
                    color='#16525B'
                  />
                </View>
              </View>

              {/* Full Name Input */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Full Name</Text>
                <View
                  style={[
                    styles.inputContainer,
                    focusedField === 'fullName' && styles.focusedContainer,
                    errors.fullName && styles.errorContainer,
                  ]}
                >
                  <MaterialIcons
                    name='person-outline'
                    size={20}
                    color='#9CA3AF'
                    style={styles.inputIcon}
                  />
                  <TextInput
                    style={styles.textInput}
                    placeholder='Enter your full name'
                    placeholderTextColor='#AAAAAA'
                    value={fullName}
                    onChangeText={setFullName}
                    onFocus={() => setFocusedField('fullName')}
                    onBlur={() => setFocusedField(null)}
                    autoCapitalize='words'
                  />
                </View>
                {errors.fullName && (
                  <Text style={styles.errorText}>{errors.fullName}</Text>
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
                    placeholder='Create a strong password'
                    placeholderTextColor='#AAAAAA'
                    value={password}
                    onChangeText={handlePasswordChange}
                    onFocus={() => setFocusedField('password')}
                    onBlur={() => setFocusedField(null)}
                    secureTextEntry={!showPassword}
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

                {/* Password Strength Indicator */}
                {password.length > 0 && (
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
                  </View>
                )}

                {/* Password Requirements */}
                <Text style={styles.passwordRequirement}>
                  Password must be at least 6 characters long and include one
                  uppercase letter, one number, and one special character.
                </Text>
              </View>

              {/* Terms and Conditions */}
              <View style={styles.termsContainer}>
                <Text style={styles.termsText}>
                  By creating an account, you agree to our{' '}
                  <Text style={styles.termsLink}>Terms & Conditions</Text> and{' '}
                  <Text style={styles.termsLink}>Privacy Policy</Text>.
                </Text>
              </View>

              {/* Create Account Button */}
              <TouchableOpacity
                style={[
                  styles.createButton,
                  loading && styles.createButtonDisabled,
                ]}
                onPress={handleCreateAccount}
                disabled={loading}
              >
                <Text style={styles.createButtonText}>
                  {loading ? 'Creating Account...' : 'Create Account'}
                </Text>
              </TouchableOpacity>

              {/* Login Link */}
              <View style={styles.loginContainer}>
                <Text style={styles.loginPromptText}>Have an account? </Text>
                <TouchableOpacity onPress={() => navigation?.navigate('Login')}>
                  <Text style={styles.loginLinkText}>Log in</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      </KeyboardAwareScrollView>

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
    // backgroundColor:"#00000090"
  },
  headerContent: {
    paddingHorizontal: 20,
    paddingTop: Dimensions.get('window').height * 0.13,
  },
  backButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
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
        ? Dimensions.get('window').height * 0.08
        : Dimensions.get('window').height * 0.02,
    paddingHorizontal: 20,
    zIndex: 10,
    // gap: Dimensions.get('window').height * 0.13,
    gap: Platform.OS === 'ios' ? '' : 6,
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputGroups: {
    marginBottom: 20,
    marginTop: 40,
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
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    height: 52,
    backgroundColor: '#F9F9F9',
  },
  // Add or modify this style
  emailContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    height: 52,
    paddingRight: 4,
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
  disabledInput: {
    backgroundColor: '#F0F0F0',
  },
  inputIcon: {
    marginHorizontal: 12,
  },
  textInput: {
    flex: 1,
    fontSize: 15,
    color: '#333333',
    height: '100%',
    letterSpacing: 0,
  },
  verifyButton: {
    backgroundColor: '#4F7C82',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    marginRight: 6,
  },
  verifyButtonDisabled: {
    backgroundColor: '#9CA3AF',
  },
  verifyButtonText: {
    color: 'white',
    fontSize: 13,
    fontWeight: '600',
  },

  // OTP Styles
  otpMessage: {
    fontSize: 13,
    color: '#16525B',
    textAlign: 'center',
    marginBottom: 16,
    lineHeight: 18,
    fontWeight: '500',
    marginTop: 16,
  },
  otpInput: {
    borderWidth: 1,
    borderColor: '#16525B',
    borderRadius: 8,
    height: 52,
    paddingHorizontal: 16,
    fontSize: 18,
    textAlign: 'center',
    letterSpacing: 8,
    fontWeight: '600',
    color: '#16525B',
    backgroundColor: '#16525B',
  },
  otpInputError: {
    borderColor: '#EF4444',
    backgroundColor: '#FEF2F2',
  },
  otpInputUnderline: {
    borderWidth: 0,
    borderBottomWidth: 2,
    borderBottomColor: '#16525B',
    borderRadius: 0,
    height: 52,
    paddingHorizontal: 16,
    fontSize: 30,
    textAlign: 'center',
    letterSpacing: 18,
    fontWeight: '600',
    color: '#16525B',
    backgroundColor: 'transparent',
  },
  otpInputUnderlineError: {
    borderBottomColor: '#16525B',
  },
  otpInputUnderlineDisabled: {
    opacity: 0.5,
    borderBottomColor: '#16525B',
  },
  // Password Strength
  strengthContainer: {
    marginTop: 12,
    marginBottom: 8,
  },
  otpMessageDisabled: {
    color: '#4F7C82',
    fontSize: 16,
    lineHeight: 26,
    width: '100%',
    alignItems: 'left',
    textAlign: 'left',
  },
  otpInputDisabled: {
    opacity: 0.5,
    backgroundColor: '#F0F0F0',
  },

  // Add new emailContainerError style
  emailContainerError: {
    borderColor: '#EF4444',
    backgroundColor: '#FEF2F2',
  },

  strengthBars: {
    flexDirection: 'row',
    gap: 6,
  },
  strengthBar: {
    flex: 1,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: '#E0E0E0',
  },
  weakBar: { backgroundColor: '#EF4444' },
  mediumBar: { backgroundColor: '#F59E0B' },
  strongBar: { backgroundColor: '#10B981' },

  // Password Requirement
  passwordRequirement: {
    fontSize: 12,
    color: '#16525B',
    marginTop: 8,
    lineHeight: 16,
  },

  // Error Text
  errorText: {
    fontSize: 12,
    color: '#EF4444',
    marginTop: 6,
  },

  // Terms
  termsContainer: {
    marginVertical: 16,
  },
  termsText: {
    fontSize: 12,
    color: '#888888',
    textAlign: 'center',
    lineHeight: 16,
  },
  termsLink: {
    color: '#16525B',
    fontWeight: '600',
  },
  otpInputBottomBorder: {
    borderWidth: 0, // remove all borders
    borderBottomWidth: 2, // only bottom border
    borderColor: '#16525B', // your desired color
    backgroundColor: 'transparent', // no background
    height: 52,
    fontSize: 18,
    textAlign: 'center',
    letterSpacing: 8,
    fontWeight: '600',
    color: '#16525B',
  },

  // Buttons

  nextButton: {
    height: 50,
    width: width * 0.6, // 60% of screen width
    backgroundColor: '#16525B',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },

  nextButtonDisabled: {
    height: 40,
    width: width * 0.2, // 60% of screen width
    backgroundColor: '#16525B',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },

  nextButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  nextButtonContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 20,
  },

  createButton: {
    height: 50,
    backgroundColor: '#16525B',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  createButtonDisabled: {
    backgroundColor: '#9CA3AF',
  },
  createButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },

  // Footer
  loginContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loginPromptText: {
    fontSize: 14,
    color: '#888888',
  },
  loginLinkText: {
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
