import React, { useState, useCallback } from 'react';
import { Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, View } from 'react-native';
import  {Picker}  from '@react-native-picker/picker';
import {router} from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { BackHandler } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
export default function update_info() {
  const [info, setInfo] = useState({
    name: 'Sizwe S Maseko',
    nationalID: '820808333515351',
    cell: '780299999',
    email:'mhlangasimile@gmail.com',

    address: '22 Allister Miller, Mbabane',
    account: 'R898989',
    category: 'Household',
  });

  const categories = ['Household', 'Business', 'SMME'];

  const handleChange = (field: string, value: string) => {
    setInfo({ ...info, [field]: value });
  };

  const handleSubmit = () => {
    // Handle update logic here
    console.log('Updated Info:', info);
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


  return (
    <ScrollView contentContainerStyle={styles.container}>
          <View style={styles.appBar}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#000" />
        </TouchableOpacity>
        <Text style={styles.appBarTitle}>Update Info</Text>
      </View>

      <TextInput style={styles.input} value={info.name} onChangeText={(text) => handleChange('name', text)} placeholder="Name" />
      <TextInput style={styles.input} value={info.nationalID} onChangeText={(text) => handleChange('nationalID', text)} placeholder="National ID" />
      <TextInput style={styles.input} value={info.cell} onChangeText={(text) => handleChange('cell', text)} placeholder="Cell Number" keyboardType="phone-pad" />
      <TextInput style={styles.input} value={info.account} onChangeText={(text) => handleChange('email', text)} placeholder="Email Address" />

 
      <TextInput style={styles.input} value={info.address} onChangeText={(text) => handleChange('address', text)} placeholder="Physical Address" />
      <TextInput style={styles.input} value={info.account} onChangeText={(text) => handleChange('account', text)} placeholder="Account Number" />

      <Text style={styles.label}>Category:</Text>
      <Picker
        selectedValue={info.category}
        style={styles.picker}
        onValueChange={(itemValue: string) => handleChange('category', itemValue)}
      >
        {categories.map((cat) => (
          <Picker.Item label={cat} value={cat} key={cat} />
        ))}
      </Picker>

      <TouchableOpacity style={styles.button} onPress={handleSubmit}>
        <Text style={styles.buttonText}>Save Info</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20 },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 20 },
  input: { borderWidth: 1, borderColor: '#ccc', padding: 10, marginBottom: 15, borderRadius: 8 },
  picker: { height: 50, marginBottom: 20 },
  label: { fontWeight: '600', marginBottom: 5 },
  button: { backgroundColor: '#000', padding: 15, borderRadius: 8 },
  buttonText: { color: '#fff', textAlign: 'center', fontWeight: 'bold' },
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
