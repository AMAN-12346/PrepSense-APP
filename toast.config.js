import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

export const toastConfig = {
  fancyToast: ({ text1 }) => (
    <View style={styles.box}>
      <MaterialIcons name="favorite-border" size={20} color="white" />
      <Text style={styles.text}>{text1}</Text>
    </View>
  ),
};

const styles = StyleSheet.create({
  box: {
    backgroundColor: '#2F2F2F',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 30,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    alignSelf: 'center',
  },
  text: {
    color: 'white',
    fontWeight: '600',
  },
});
