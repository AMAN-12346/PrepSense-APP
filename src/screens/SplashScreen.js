import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  Animated,
  StatusBar,
  Easing,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import Svg, { Path } from 'react-native-svg';

const { width, height } = Dimensions.get('window');

export default function SplashScreen() {
  // Animation values
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(0.5)).current;
  const appNameOpacity = useRef(new Animated.Value(0)).current;
  const appNameTranslateY = useRef(new Animated.Value(30)).current;
  const taglineOpacity = useRef(new Animated.Value(0)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;
  const glowPulse = useRef(new Animated.Value(0.5)).current;

  useEffect(() => {
    console.log('🎬 Starting splash animations...');
    startAnimations();
  }, []);

  const startAnimations = () => {
    // 1. Logo appears first (0.5s delay)
    setTimeout(() => {
      Animated.parallel([
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.spring(logoScale, {
          toValue: 1,
          tension: 100,
          friction: 8,
          useNativeDriver: true,
        }),
      ]).start();
    }, 500);

    // 2. App name appears (1s delay)
    setTimeout(() => {
      Animated.parallel([
        Animated.timing(appNameOpacity, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.timing(appNameTranslateY, {
          toValue: 0,
          duration: 600,
          easing: Easing.out(Easing.back(1.1)),
          useNativeDriver: true,
        }),
      ]).start();
    }, 1000);

    // 3. Tagline appears (1.5s delay)
    setTimeout(() => {
      Animated.timing(taglineOpacity, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }).start();
    }, 1500);

    // 4. Progress bar animation (0.5s delay)
    setTimeout(() => {
      Animated.timing(progressAnim, {
        toValue: 1,
        duration: 2000,
        easing: Easing.out(Easing.quad),
        useNativeDriver: false,
      }).start();
    }, 500);

    // 5. Glow pulse effect (continuous)
    setTimeout(() => {
      startGlowPulse();
    }, 800);
  };

  const startGlowPulse = () => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(glowPulse, {
          toValue: 1,
          duration: 1200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(glowPulse, {
          toValue: 0.5,
          duration: 1200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    ).start();
  };

  const PrepSenseLogo = () => (
    <Animated.View
      style={[
        styles.logoContainer,
        {
          opacity: logoOpacity,
          transform: [{ scale: logoScale }],
        },
      ]}
    >
      <Svg width={80} height={80} viewBox="0 0 48 48">
        <Path
          d="M24 6C14.0589 6 6 14.0589 6 24C6 33.9411 14.0589 42 24 42C33.9411 42 42 33.9411 42 24C42 16.9238 37.6699 10.9142 31.5 8.25"
          stroke="white"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="3"
        />
        <Path
          d="M24 14V24H32"
          stroke="white"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="3"
        />
      </Svg>
    </Animated.View>
  );

  return (
    <View style={styles.container}>
      <StatusBar 
        barStyle="light-content" 
        backgroundColor="transparent" 
        translucent 
      />
      
      <LinearGradient
        colors={['#0891b2', '#0e7490', '#065f6b']}
        style={StyleSheet.absoluteFillObject}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />

      <SafeAreaView style={styles.safeArea}>
        <View style={styles.contentContainer}>
          
          {/* Logo with Glow Effect */}
          <View style={styles.logoSection}>
            <Animated.View
              style={[
                styles.glowContainer,
                {
                  opacity: glowPulse.interpolate({
                    inputRange: [0.5, 1],
                    outputRange: [0.2, 0.5],
                  }),
                  transform: [
                    {
                      scale: glowPulse.interpolate({
                        inputRange: [0.5, 1],
                        outputRange: [1, 1.15],
                      }),
                    },
                  ],
                },
              ]}
            />
            
            <PrepSenseLogo />
          </View>

          {/* App Name */}
          <Animated.View
            style={[
              styles.appNameContainer,
              {
                opacity: appNameOpacity,
                transform: [{ translateY: appNameTranslateY }],
              },
            ]}
          >
            <Text style={styles.appName}>PrepSense.ai</Text>
          </Animated.View>

          {/* Tagline */}
          <Animated.View
            style={[
              styles.taglineContainer,
              {
                opacity: taglineOpacity,
              },
            ]}
          >
            <Text style={styles.tagline}>AI-Powered Exam Preparation</Text>
            <View style={styles.underline} />
          </Animated.View>

          {/* Feature Highlights */}
          <Animated.View
            style={[
              styles.featuresContainer,
              { opacity: taglineOpacity }
            ]}
          >
            <View style={styles.featureRow}>
              <MaterialIcons name="psychology" size={16} color="rgba(255,255,255,0.8)" />
              <Text style={styles.featureText}>Smart AI Assessment</Text>
            </View>
            <View style={styles.featureRow}>
              <MaterialIcons name="trending-up" size={16} color="rgba(255,255,255,0.8)" />
              <Text style={styles.featureText}>Personalized Learning</Text>
            </View>
            <View style={styles.featureRow}>
              <MaterialIcons name="emoji-events" size={16} color="rgba(255,255,255,0.8)" />
              <Text style={styles.featureText}>Track Your Success</Text>
            </View>
          </Animated.View>
        </View>

        {/* Progress Section */}
        <View style={styles.progressSection}>
          <Text style={styles.loadingText}>Preparing your experience...</Text>
          
          <View style={styles.progressContainer}>
            <Animated.View
              style={[
                styles.progressBar,
                {
                  width: progressAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0%', '100%'],
                  }),
                },
              ]}
            />
          </View>

          {/* Loading Dots */}
          <View style={styles.dotsContainer}>
            <Animated.View 
              style={[
                styles.dot, 
                { 
                  opacity: glowPulse.interpolate({
                    inputRange: [0.5, 1],
                    outputRange: [0.3, 1]
                  })
                }
              ]} 
            />
            <Animated.View 
              style={[
                styles.dot, 
                { 
                  opacity: glowPulse.interpolate({
                    inputRange: [0.5, 1],
                    outputRange: [0.5, 0.8]
                  })
                }
              ]} 
            />
            <Animated.View 
              style={[
                styles.dot, 
                { 
                  opacity: glowPulse.interpolate({
                    inputRange: [0.5, 1],
                    outputRange: [0.8, 0.5]
                  })
                }
              ]} 
            />
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0891b2',
  },
  safeArea: {
    flex: 1,
  },
  contentContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 30,
  },
  logoSection: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 40,
  },
  glowContainer: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
  },
  logoContainer: {
    width: 80,
    height: 80,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  appNameContainer: {
    alignItems: 'center',
    marginBottom: 16,
  },
  appName: {
    fontSize: 38,
    fontWeight: 'bold',
    color: 'white',
    textAlign: 'center',
    letterSpacing: -1,
    ...Platform.select({
      ios: { fontFamily: 'System' },
      android: { fontFamily: 'Roboto' },
    }),
  },
  taglineContainer: {
    alignItems: 'center',
    marginBottom: 32,
  },
  tagline: {
    fontSize: 18,
    color: 'rgba(255, 255, 255, 0.9)',
    textAlign: 'center',
    marginBottom: 12,
    fontWeight: '500',
    ...Platform.select({
      ios: { fontFamily: 'System' },
      android: { fontFamily: 'Roboto' },
    }),
  },
  underline: {
    width: 80,
    height: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    borderRadius: 2,
  },
  featuresContainer: {
    alignItems: 'center',
    gap: 8,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  featureText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    fontWeight: '400',
    ...Platform.select({
      ios: { fontFamily: 'System' },
      android: { fontFamily: 'Roboto' },
    }),
  },
  progressSection: {
    paddingHorizontal: 40,
    paddingBottom: Platform.OS === 'ios' ? 40 : 60,
    alignItems: 'center',
  },
  loadingText: {
    color: 'rgba(255, 255, 255, 0.9)',
    fontSize: 15,
    textAlign: 'center',
    marginBottom: 24,
    fontWeight: '400',
    ...Platform.select({
      ios: { fontFamily: 'System' },
      android: { fontFamily: 'Roboto' },
    }),
  },
  progressContainer: {
    height: 4,
    width: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: 20,
  },
  progressBar: {
    height: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 2,
  },
  dotsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
  },
});