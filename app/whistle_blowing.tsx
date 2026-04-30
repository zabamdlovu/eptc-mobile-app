// EPTCExpoApp/screens/WhistleBlowingScreen.js
import React, { useState, useCallback } from 'react';
import { View, Text, TextInput, StyleSheet, Button, Alert, TouchableOpacity, 
  Dimensions, Platform, BackHandler } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
export default function whistle_blowing() {
  const [name, setName] = useState('');
  const [cell, setCell] = useState('');
  const [info, setInfo] = useState('');
//8002323 --> Whistle 
  const handleSubmit = () => {
    const trimmedInfo = info.trim();
    const trimmedName = name.trim() || 'Anonymous';
    const trimmedCell = cell.trim();

    if (!trimmedInfo) {
      Alert.alert('Error', 'Please provide the information.');
      return;
    }

    if (trimmedCell && !/^\d{8,}$/.test(trimmedCell)) {
      Alert.alert('Error', 'Cell number must be at least 8 digits and numeric only.');
      return;
    }

    Alert.alert(
      'Submitted',
      `Thank you for trusting EPTC.\n\nName: ${trimmedName}\nCell: ${trimmedCell || 'N/A'}\n\nYour identity will be kept anonymous.`
    );

    setName('');
    setCell('');
    setInfo('');
  };


  useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        if (router.canGoBack()) {
          router.back(); // Navigate back
          return true; // Prevent default exit
        }
        return false; // Let default behavior occur
      };
  
      // Add listener and store subscription
      const subscription = BackHandler.addEventListener(
        'hardwareBackPress',
        onBackPress
      );
  
      // Cleanup on unfocus
      return () => subscription.remove();
    }, [router])
  );


  const { height } = Dimensions.get('window');
  const isTablet = height > 800; // Simple heuristic for tablets
  return (

    <View style={styles.container}>

            {/* Header */}
  <View
        style={[
         
          Platform.select({
            ios: { marginTop: isTablet ? 60 : 40 },
            android: { marginTop: isTablet ? 40 : 20 },
            default: { marginTop: 10 }, // web or other
          }),
        ]}
      >
    <View style={styles.appBar}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#000" />
        </TouchableOpacity>
        <Text style={styles.appBarTitle}>Whistle Blowing</Text>
      </View>
  </View>

      <TextInput
        style={styles.input}
        placeholder="Name (Optional)"
        value={name}
        onChangeText={setName}
      />

      <TextInput
        style={styles.input}
        placeholder="Cell Number (Optional)"
        value={cell}
        onChangeText={setCell}
        keyboardType="phone-pad"
      />

      <TextInput
        style={styles.textArea}
        placeholder="Enter information..."
        value={info}
        onChangeText={setInfo}
        multiline
        numberOfLines={5}
      />

      <Button title="Submit" onPress={handleSubmit} color="#C7A43F" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  input: {
    borderColor: '#ccc',
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    marginBottom: 15,
  },
  textArea: {
    borderColor: '#ccc',
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    marginBottom: 20,
    textAlignVertical: 'top',
  },
  appBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 0,
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  appBarTitle: {
    color: '#000',
    fontSize: 20,
    fontWeight: 'bold',
    marginLeft: 12,
  },
});
