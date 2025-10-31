import React, { useEffect } from 'react';
import { View, Text } from 'react-native';
import Animated, { 
  useSharedValue, 
  useAnimatedStyle, 
  withTiming, 
  withSpring,
  withSequence,
  withDelay 
} from 'react-native-reanimated';
import Svg, { Path, LinearGradient, Stop, Defs } from 'react-native-svg';

const BrainIcon = ({ size = 32, animated = false }) => {
  const scale = useSharedValue(animated ? 0 : 1);
  const rotation = useSharedValue(0);

  useEffect(() => {
    if (animated) {
      scale.value = withSequence(
        withTiming(1.2, { duration: 600 }),
        withSpring(1, { damping: 8, stiffness: 100 })
      );
      rotation.value = withDelay(
        300,
        withTiming(360, { duration: 800 })
      );
    }
  }, [animated]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: scale.value },
      { rotate: `${rotation.value}deg` }
    ],
  }));

  return (
    <Animated.View style={animatedStyle}>
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Defs>
          <LinearGradient id="brainGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor="#1e3a8a" />
            <Stop offset="100%" stopColor="#14b8a6" />
          </LinearGradient>
        </Defs>
        <Path
          d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"
          fill="url(#brainGradient)"
        />
      </Svg>
    </Animated.View>
  );
};

export default function Logo({ 
  size = 'medium', 
  animated = false, 
  showText = true,
  style = {} 
}) {
  const opacity = useSharedValue(animated ? 0 : 1);
  const translateY = useSharedValue(animated ? 30 : 0);

  useEffect(() => {
    if (animated) {
      opacity.value = withDelay(400, withTiming(1, { duration: 800 }));
      translateY.value = withDelay(400, withSpring(0, { damping: 8 }));
    }
  }, [animated]);

  const animatedTextStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  const sizes = {
    small: { icon: 24, text: 18 },
    medium: { icon: 32, text: 22 },
    large: { icon: 48, text: 32 },
    xlarge: { icon: 64, text: 40 }
  };

  const currentSize = sizes[size] || sizes.medium;

  return (
    <View style={[{ alignItems: 'center', flexDirection: 'row' }, style]}>
      <View style={{
        width: currentSize.icon + 16,
        height: currentSize.icon + 16,
        backgroundColor: 'white',
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: showText ? 12 : 0,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 4,
      }}>
        <BrainIcon size={currentSize.icon} animated={animated} />
      </View>
      
      {showText && (
        <Animated.View style={animatedTextStyle}>
          <Text style={{
            fontSize: currentSize.text,
            fontWeight: 'bold',
            color: '#14b8a6',
          }}>
            PrepSense
            <Text style={{ color: '#14b8a6' }}>.ai</Text>
          </Text>
        </Animated.View>
      )}
    </View>
  );
}
