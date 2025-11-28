import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  StatusBar,
  Platform,
  Animated,
  Easing,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

const { width, height } = Dimensions.get('window');

export default function SplashScreen({ navigation }) {
  // Animation values
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(0.8)).current;
  const titleOpacity = useRef(new Animated.Value(0)).current;
  const progressWidth = useRef(new Animated.Value(0)).current;
  const loadingOpacity = useRef(new Animated.Value(0)).current;
  
  // Floating icons animations
  const iconAnims = useRef([
    { translateY: new Animated.Value(0), opacity: new Animated.Value(0) },
    { translateY: new Animated.Value(0), opacity: new Animated.Value(0) },
    { translateY: new Animated.Value(0), opacity: new Animated.Value(0) },
    { translateY: new Animated.Value(0), opacity: new Animated.Value(0) },
  ]).current;

  const featureIcons = [
    { icon: 'psychology', color: '#4A90E2', delay: 0 },
    { icon: 'quiz', color: '#10B981', delay: 200 },
    { icon: 'timer', color: '#F59E0B', delay: 400 },
    { icon: 'school', color: '#EF4444', delay: 600 },
  ];

  useEffect(() => {
    startAnimationSequence();
    
    // Auto navigation after 3 seconds
    const timer = setTimeout(() => {
      navigation?.navigate('Welcome');
    }, 3000);

    return () => clearTimeout(timer);
  }, [navigation]);

  const startAnimationSequence = () => {
    // 1. Logo appears (500ms delay)
    setTimeout(() => {
      Animated.parallel([
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 800,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.spring(logoScale, {
          toValue: 1,
          tension: 80,
          friction: 7,
          useNativeDriver: true,
        }),
      ]).start();
    }, 500);

    // 2. Title appears (1000ms delay)
    setTimeout(() => {
      Animated.timing(titleOpacity, {
        toValue: 1,
        duration: 600,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }).start();
    }, 1000);

    // 3. Progress bar animation (1200ms delay)
    setTimeout(() => {
      Animated.timing(progressWidth, {
        toValue: 1,
        duration: 1500,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }).start();
    }, 1200);

    // 4. Loading text appears (1400ms delay)
    setTimeout(() => {
      Animated.timing(loadingOpacity, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }).start();
    }, 1400);

    // 5. Floating icons animation (1600ms delay)
    setTimeout(() => {
      startFloatingIcons();
    }, 1600);
  };

  const startFloatingIcons = () => {
    iconAnims.forEach((anim, index) => {
      setTimeout(() => {
        // Fade in
        Animated.timing(anim.opacity, {
          toValue: 0.8,
          duration: 400,
          useNativeDriver: true,
        }).start();

        // Floating motion
        Animated.loop(
          Animated.sequence([
            Animated.timing(anim.translateY, {
              toValue: -10,
              duration: 1500,
              easing: Easing.inOut(Easing.sin),
              useNativeDriver: true,
            }),
            Animated.timing(anim.translateY, {
              toValue: 0,
              duration: 1500,
              easing: Easing.inOut(Easing.sin),
              useNativeDriver: true,
            }),
          ])
        ).start();
      }, featureIcons[index].delay);
    });
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Floating Feature Icons */}
      <View style={styles.floatingIconsContainer}>
        {featureIcons.map((item, index) => (
          <Animated.View
            key={index}
            style={[
              styles.floatingIcon,
              {
                opacity: iconAnims[index].opacity,
                transform: [{ translateY: iconAnims[index].translateY }],
              },
              index === 0 && styles.iconTopLeft,
              index === 1 && styles.iconTopRight,
              index === 2 && styles.iconBottomLeft,
              index === 3 && styles.iconBottomRight,
            ]}
          >
            <MaterialIcons 
              name={item.icon} 
              size={24} 
              color={item.color} 
            />
          </Animated.View>
        ))}
      </View>

      <SafeAreaView style={styles.safeArea}>
        <View style={styles.contentContainer}>
          
          {/* Logo Section */}
          <View style={styles.logoSection}>
            <Animated.View
              style={[
                styles.logoContainer,
                {
                  opacity: logoOpacity,
                  transform: [{ scale: logoScale }],
                },
              ]}
            >
              <MaterialIcons 
                name="school" 
                size={48} 
                color="#4A90E2" 
              />
            </Animated.View>

            {/* App Name */}
            <Animated.Text
              style={[
                styles.mainTitle,
                {
                  opacity: titleOpacity,
                  transform: [
                    {
                      translateY: titleOpacity.interpolate({
                        inputRange: [0, 1],
                        outputRange: [20, 0],
                      }),
                    },
                  ],
                },
              ]}
            >
              PrepSense.ai
            </Animated.Text>
          </View>

          {/* Progress Section */}
          <View style={styles.progressSection}>
            {/* Progress Bar */}
            <View style={styles.progressContainer}>
              <View style={styles.progressTrack}>
                <Animated.View
                  style={[
                    styles.progressFill,
                    {
                      width: progressWidth.interpolate({
                        inputRange: [0, 1],
                        outputRange: ['0%', '100%'],
                      }),
                    },
                  ]}
                />
              </View>
            </View>

            {/* Loading Text */}
            <Animated.Text
              style={[
                styles.loadingText,
                { opacity: loadingOpacity },
              ]}
            >
              Loading your learning experience...
            </Animated.Text>

            {/* Animated Dots */}
            <View style={styles.dotsContainer}>
              {[0, 1, 2].map((index) => (
                <Animated.View
                  key={index}
                  style={[
                    styles.dot,
                    {
                      opacity: loadingOpacity,
                      transform: [
                        {
                          scale: loadingOpacity.interpolate({
                            inputRange: [0, 1],
                            outputRange: [0.5, 1],
                          }),
                        },
                      ],
                    },
                  ]}
                />
              ))}
            </View>
          </View>

          {/* Footer */}
          <Animated.View 
            style={[
              styles.footer,
              { opacity: loadingOpacity }
            ]}
          >
            <Text style={styles.footerText}>AI-Powered Learning Platform</Text>
          </Animated.View>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  safeArea: {
    flex: 1,
  },
  contentContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingVertical: 40,
  },

  // Floating Icons
  floatingIconsContainer: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    zIndex: 1,
  },
  floatingIcon: {
    position: 'absolute',
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#F9FAFB',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  iconTopLeft: {
    top: '20%',
    left: '10%',
  },
  iconTopRight: {
    top: '25%',
    right: '15%',
  },
  iconBottomLeft: {
    bottom: '30%',
    left: '15%',
  },
  iconBottomRight: {
    bottom: '25%',
    right: '10%',
  },
  
  // Logo Section
  logoSection: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  logoContainer: {
    width: 120,
    height: 120,
    borderRadius: 24,
    backgroundColor: '#F0F9FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#E0F2FE',
  },
  mainTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#111827',
    textAlign: 'center',
    letterSpacing: -0.5,
  },
  
  // Progress Section
  progressSection: {
    alignItems: 'center',
    gap: 16,
    zIndex: 2,
  },
  progressContainer: {
    width: width * 0.7,
    alignItems: 'center',
  },
  progressTrack: {
    width: '100%',
    height: 4,
    backgroundColor: '#F3F4F6',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#4A90E2',
    borderRadius: 2,
  },
  loadingText: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
    textAlign: 'center',
  },
  dotsContainer: {
    flexDirection: 'row',
    gap: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#4A90E2',
  },

  // Footer Section
  footer: {
    alignItems: 'center',
    zIndex: 2,
  },
  footerText: {
    fontSize: 12,
    color: '#9CA3AF',
    textAlign: 'center',
  },
});
