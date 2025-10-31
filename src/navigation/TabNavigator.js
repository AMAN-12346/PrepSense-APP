import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, Text, StyleSheet } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import HomeScreen from '../screens/dashboard/HomeScreen';

const Tab = createBottomTabNavigator();

// Temporary placeholder screens
const ExamsScreen = () => (
  <View style={styles.placeholder}>
    <Text style={styles.placeholderText}>📚 Exams Screen</Text>
    <Text style={styles.placeholderSubText}>Coming Soon...</Text>
  </View>
);

const PracticeScreen = () => (
  <View style={styles.placeholder}>
    <Text style={styles.placeholderText}>📝 Practice Screen</Text>
    <Text style={styles.placeholderSubText}>Coming Soon...</Text>
  </View>
);

const WellnessScreen = () => (
  <View style={styles.placeholder}>
    <Text style={styles.placeholderText}>🧘‍♂️ Wellness Screen</Text>
    <Text style={styles.placeholderSubText}>Coming Soon...</Text>
  </View>
);

const ProfileScreen = () => (
  <View style={styles.placeholder}>
    <Text style={styles.placeholderText}>👤 Profile Screen</Text>
    <Text style={styles.placeholderSubText}>Coming Soon...</Text>
  </View>
);

export default function TabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: styles.tabBar,
        tabBarActiveTintColor: '#00A99D',
        tabBarInactiveTintColor: '#94A3B8',
        tabBarLabelStyle: styles.tabLabel,
        tabBarIconStyle: styles.tabIcon,
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{
          tabBarIcon: ({ color, focused }) => (
            <MaterialIcons
              name="home"
              size={24}
              color={color}
              style={{ fontVariationSettings: focused ? "'FILL' 1" : "'FILL' 0" }}
            />
          ),
        }}
      />
      <Tab.Screen
        name="Exams"
        component={ExamsScreen}
        options={{
          tabBarIcon: ({ color }) => (
            <MaterialIcons name="school" size={24} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Practice"
        component={PracticeScreen}
        options={{
          tabBarIcon: ({ color }) => (
            <MaterialIcons name="quiz" size={24} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Wellness"
        component={WellnessScreen}
        options={{
          tabBarIcon: ({ color }) => (
            <MaterialIcons name="spa" size={24} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          tabBarIcon: ({ color }) => (
            <MaterialIcons name="person" size={24} color={color} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: 'white',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingTop: 8,
    paddingBottom: 8,
    height: 70,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 10,
  },
  tabLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
  },
  tabIcon: {
    marginBottom: -4,
  },
  placeholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'white',
    gap: 8,
  },
  placeholderText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111418',
  },
  placeholderSubText: {
    fontSize: 16,
    color: '#617589',
  },
});
