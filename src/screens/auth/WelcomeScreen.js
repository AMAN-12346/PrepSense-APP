import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  Animated,
  StatusBar,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { SafeAreaView } from 'react-native-safe-area-context';

const { width, height } = Dimensions.get('window');

export default function WelcomeScreen({ navigation }) {
  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const featureAnims = useRef([
    new Animated.Value(0),
    new Animated.Value(0),
    new Animated.Value(0),
  ]).current;
  const buttonAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    startAnimations();
  }, []);

  const startAnimations = () => {
    // Header animation
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();

    // Feature cards animation (staggered)
    featureAnims.forEach((anim, index) => {
      setTimeout(() => {
        Animated.timing(anim, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }).start();
      }, 400 + index * 150);
    });

    // Button animation
    setTimeout(() => {
      Animated.timing(buttonAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }).start();
    }, 1200);
  };

  const handleGetStarted = () => {
    navigation?.navigate('Register');
  };

  const handleLogin = () => {
    // Navigate to login screen
    navigation?.navigate('Login');
  };

  return (
    <View style={styles.container}>
      <StatusBar
        barStyle='light-content'
        backgroundColor='transparent'
        translucent
      />

      {/* Gradient Background - Exact HTML match */}
      <LinearGradient
        colors={['#4A00E0', '#8E2DE2', '#ff7e5f', '#feb47b']}
        style={StyleSheet.absoluteFillObject}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.content}>
          {/* Main Content Area */}
          <View style={styles.centerContent}>
            {/* Header Section */}
            <Animated.View
              style={[
                styles.headerSection,
                {
                  opacity: fadeAnim,
                  transform: [{ translateY: slideAnim }],
                },
              ]}
            >
              <Text style={styles.headlineText}>Welcome to PrepSense.ai</Text>
              <Text style={styles.bodyText}>
                Your journey to smarter, balanced exam prep starts here.
              </Text>
            </Animated.View>

            {/* Feature Cards Grid */}
            <View style={styles.featuresGrid}>
              {/* AI Personalization Card */}
              <Animated.View
                style={[
                  styles.featureCard,
                  {
                    opacity: featureAnims[0],
                    transform: [
                      {
                        translateY: featureAnims[0].interpolate({
                          inputRange: [0, 1],
                          outputRange: [20, 0],
                        }),
                      },
                    ],
                  },
                ]}
              >
                <View style={[styles.featureIcon, styles.saffronBg]}>
                  <MaterialIcons name='psychology' size={24} color='white' />
                </View>
                <View style={styles.featureContent}>
                  <Text style={styles.featureTitle}>AI Personalization</Text>
                  <Text style={styles.featureDescription}>
                    Our AI creates a custom study plan tailored just for you.
                  </Text>
                </View>
              </Animated.View>

              {/* Mental Wellness Card */}
              <Animated.View
                style={[
                  styles.featureCard,
                  {
                    opacity: featureAnims[1],
                    transform: [
                      {
                        translateY: featureAnims[1].interpolate({
                          inputRange: [0, 1],
                          outputRange: [20, 0],
                        }),
                      },
                    ],
                  },
                ]}
              >
                <View style={[styles.featureIcon, styles.tealBg]}>
                  <MaterialIcons
                    name='self-improvement'
                    size={24}
                    color='white'
                  />
                </View>
                <View style={styles.featureContent}>
                  <Text style={styles.featureTitle}>Mental Wellness</Text>
                  <Text style={styles.featureDescription}>
                    Tools and resources to manage stress and stay focused.
                  </Text>
                </View>
              </Animated.View>

              {/* Flexible Learning Card */}
              <Animated.View
                style={[
                  styles.featureCard,
                  {
                    opacity: featureAnims[2],
                    transform: [
                      {
                        translateY: featureAnims[2].interpolate({
                          inputRange: [0, 1],
                          outputRange: [20, 0],
                        }),
                      },
                    ],
                  },
                ]}
              >
                <View style={[styles.featureIcon, styles.indigoBg]}>
                  <MaterialIcons name='schedule' size={24} color='white' />
                </View>
                <View style={styles.featureContent}>
                  <Text style={styles.featureTitle}>Flexible Learning</Text>
                  <Text style={styles.featureDescription}>
                    Learn anytime, anywhere, at your own pace.
                  </Text>
                </View>
              </Animated.View>
            </View>
          </View>

          {/* Button Group */}
          <Animated.View
            style={[
              styles.buttonGroup,
              {
                opacity: buttonAnim,
                transform: [
                  {
                    translateY: buttonAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [30, 0],
                    }),
                  },
                ],
              },
            ]}
          >
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={handleGetStarted}
              activeOpacity={0.9}
            >
              <Text style={styles.primaryButtonText}>Get Started</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={handleLogin}
              activeOpacity={0.8}
            >
              <Text style={styles.secondaryButtonText}>Login</Text>
            </TouchableOpacity>
          </Animated.View>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  content: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingVertical: 24,
  },
  centerContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerSection: {
    alignItems: 'center',
    marginBottom: 40,
  },
  headlineText: {
    color: 'white',
    fontSize: 36,
    fontWeight: 'bold',
    textAlign: 'center',
    letterSpacing: -0.5,
    marginBottom: 8,
    lineHeight: 42,
  },
  bodyText: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 16,
    fontWeight: '400',
    textAlign: 'center',
    lineHeight: 24,
    maxWidth: 320,
  },
  featuresGrid: {
    width: '100%',
    gap: 16,
  },
  featureCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    backdropFilter: 'blur(10px)', // Note: Limited support in RN
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    padding: 16,
    gap: 16,
  },
  featureIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saffronBg: {
    backgroundColor: '#FF9900',
  },
  tealBg: {
    backgroundColor: '#008080',
  },
  indigoBg: {
    backgroundColor: '#4B0082',
  },
  featureContent: {
    flex: 1,
  },
  featureTitle: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4,
    lineHeight: 20,
  },
  featureDescription: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 14,
    fontWeight: '400',
    lineHeight: 20,
  },
  buttonGroup: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    gap: 12,
    paddingVertical: 12,
  },
  primaryButton: {
    backgroundColor: '#00A99D',
    borderRadius: 12,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#00A99D',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
  primaryButtonText: {
    color: 'white', // indigo text
    fontSize: 16,
    fontWeight: 'bold',
    letterSpacing: 0.015,
  },
  secondaryButton: {
    backgroundColor: 'transparent',
    borderRadius: 12,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.5)',
  },
  secondaryButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
    letterSpacing: 0.015,
  },
});
