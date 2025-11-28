import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
} from 'react-native';
import welcome from '../../assets/images/Welcome.jpg';
export default function WelcomeScreen({ navigation }) {

  const handleGetStarted = () => navigation.navigate('Register');

  return (
    <View style={styles.container}>

      {/* Scrollable Content Image */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <Image
          source={welcome}
          style={styles.welcomeImage}
          resizeMode="contain"
        />
      </ScrollView>

      {/* Floating Button (Always visible at bottom) */}
      <View style={styles.buttonWrapper}>
        <TouchableOpacity style={styles.button} onPress={handleGetStarted}>
          <Text style={styles.buttonText}>Get Started</Text>
        </TouchableOpacity>
      </View>

    </View>
  );
}

/* STYLES */
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },

  scrollContent: {
    paddingBottom: 80, // space to avoid overlap with button
    alignItems: 'start',
  },

  welcomeImage: {
    width: '90%',
    height: undefined,
    aspectRatio: 0.49, // Adjust this based on your image proportion (0.55-1.2 range)
    // If image looks too small, increase this number; if too tall, decrease it.
  },

  buttonWrapper: {
    position: 'absolute',
    bottom: 100,
    width: '100%',
    alignItems: 'center',
  },

  button: {
    backgroundColor: '#204E54',
    paddingVertical: 16,
    borderRadius: 14,
    width: '85%',
  },

  buttonText: {
    color: 'white',
    textAlign: 'center',
    fontSize: 18,
    fontWeight: '600',
  },
});
