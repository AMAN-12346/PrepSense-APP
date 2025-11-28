import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, Text, StyleSheet, Platform, TouchableOpacity } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import HomeScreen from '../screens/dashboard/HomeScreen';
import ProfileScreen from '../screens/profile/ProfileScreen';
import PracticeScreen from '../screens/practice/PracticeScreen';

const Tab = createBottomTabNavigator();

// Placeholder Screens
const ExamsScreen = () => (
  <View style={styles.placeholder}>
    <LinearGradient
      colors={['#0891b2', '#059669', '#0e7490']}
      style={styles.placeholderGradient}
    />
    <Text style={styles.placeholderText}>📚 Exams Screen</Text>
    <Text style={styles.placeholderSubText}>Coming Soon...</Text>
  </View>
);

const WellnessScreen = () => (
  <View style={styles.placeholder}>
    <LinearGradient
      colors={['#0891b2', '#059669', '#0e7490']}
      style={styles.placeholderGradient}
    />
    <Text style={styles.placeholderText}>🧘‍♂️ Wellness Screen</Text>
    <Text style={styles.placeholderSubText}>Coming Soon...</Text>
  </View>
);

// Custom Tab Bar Component
const CustomTabBar = ({ state, descriptors, navigation }) => {
  return (
    <View style={styles.tabBarContainer}>
      <View style={styles.tabBarWrapper}>
        <BlurView intensity={80} tint="light" style={styles.tabBarBlur}>
          <LinearGradient
            colors={['rgba(255,255,255,0.8)', 'rgba(255,255,255,0.6)']}
            style={styles.tabBarGradient}
          >
            <View style={styles.tabBarContent}>
              {state.routes.map((route, index) => {
                const { options } = descriptors[route.key];
                const label = options.tabBarLabel || route.name;
                const isFocused = state.index === index;

                const onPress = () => {
                  const event = navigation.emit({
                    type: 'tabPress',
                    target: route.key,
                    canPreventDefault: true,
                  });

                  if (!isFocused && !event.defaultPrevented) {
                    navigation.navigate(route.name);
                  }
                };

                // Icon mapping
                const getIcon = () => {
                  switch (route.name) {
                    case 'Home':
                      return 'home';
                    case 'Exams':
                      return 'school';
                    case 'Practice':
                      return 'quiz';
                    case 'Wellness':
                      return 'spa';
                    case 'Profile':
                      return 'person';
                    default:
                      return 'home';
                  }
                };

                return (
                  <TouchableOpacity
                    key={index}
                    onPress={onPress}
                    style={styles.tabItem}
                    activeOpacity={0.7}
                  >
                    <View style={[
                      styles.tabIconContainer,
                      isFocused && styles.activeTabIconContainer
                    ]}>
                      <MaterialIcons
                        name={getIcon()}
                        size={24}
                        color={isFocused ? '#059669' : '#64748b'}
                        style={{
                          fontVariationSettings: isFocused ? "'FILL' 1" : "'FILL' 0",
                        }}
                      />
                    </View>
                    <Text style={[
                      styles.tabLabel,
                      isFocused && styles.activeTabLabel
                    ]}>
                      {label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </LinearGradient>
        </BlurView>
      </View>
    </View>
  );
};

export default function TabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
      }}
      tabBar={(props) => <CustomTabBar {...props} />}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Exams" component={ExamsScreen} />
      <Tab.Screen name="Practice" component={PracticeScreen} />
      <Tab.Screen name="Wellness" component={WellnessScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  // Tab Bar Styles
  tabBarContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    paddingBottom: Platform.OS === 'ios' ? 20 : 16,
  },
  tabBarWrapper: {
    borderRadius: 24,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 10,
  },
  tabBarBlur: {
    flex: 1,
  },
  tabBarGradient: {
    flex: 1,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
    borderRadius: 24,
  },
  tabBarContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingVertical: 12,
    paddingHorizontal: 8,
  },
  tabItem: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    paddingVertical: 8,
  },
  tabIconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  activeTabIconContainer: {
    // Add any active state styling if needed
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '500',
    color: '#64748b',
    textAlign: 'center',
  },
  activeTabLabel: {
    color: '#059669',
    fontWeight: '600',
  },

  // Placeholder Styles
  placeholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  placeholderGradient: {
    position: 'absolute',
    width: '100%',
    height: '100%',
  },
  placeholderText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
    textAlign: 'center',
  },
  placeholderSubText: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.8)',
    textAlign: 'center',
  },
});
