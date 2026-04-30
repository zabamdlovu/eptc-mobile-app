import React, { useState, useCallback, useEffect } from 'react';
import { View, Text, TextInput, 
    TouchableOpacity, StyleSheet, 
    Modal, Alert, Image, BackHandler, Dimensions,
    Platform } from 'react-native';
import { router } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect } from '@react-navigation/native';
export default function ForgotPassword() {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [step, setStep] = useState(1);
  const SERVER = 'https://mr-elimis.serv00.net/api';

  useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        if (router.canGoBack()) {
          router.back();
          return true;
        }
        return false;
      };
  
      const backHandler = BackHandler.addEventListener('hardwareBackPress', onBackPress);
  
      return () => backHandler.remove(); // ✅ Correct way to remove listener
    }, [])
  );
  const requestOtp = async () => {
    if (!phoneNumber) {
      Alert.alert('Error', 'Please enter your phone number');
      return;
    }

    try {
      const res = await fetch(`${SERVER}/forgot_password.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ endpoint: '/api/forgot_password', data: { phoneNumber } }),
      });

      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error);
      Alert.alert('OTP Sent', 'Please check your phone for the OTP.');
      setStep(2);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to send OTP');
    }
  };

  const resetPassword = async () => {
    if (!otp || !newPassword) {
      Alert.alert('Error', 'Please fill all fields');
      return;
    }

    try {
      const res = await fetch(`${SERVER}/reset_password.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          endpoint: '/api/reset_password',
          data: { phoneNumber, otp, newPassword },
        }),
      });

      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error);
      Alert.alert('Success', 'Password reset successfully.');
      router.replace('/login');
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to reset password');
    }
  };

  const { height } = Dimensions.get('window');
  const isTablet = height > 800; // Simple heuristic for tablets
  
  return (
    
    <View style={styles.container}>
              <View
        style={[
          Platform.select({
            ios: { marginTop: isTablet ? 60 : 40 },
            android: { marginTop: isTablet ? 40 : 20 },
            default: { marginTop: 10 },
          }),
        ]}
      >
        <View style={styles.appBar}>
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color="#000" />
          </TouchableOpacity>
          <Text style={styles.appBarTitle}>Forgot Password</Text>
        </View>
      </View>
      <View style={styles.containerInner}> 
      <View style={styles.logoContainer}>
        <Image
          source={require('../assets/images/logo.png')}
          style={styles.logo}
          resizeMode="contain"
        />
      </View>
      

      {step === 1 ? (
        <>
          <TextInput
            style={styles.input}
            placeholder="Enter your phone number"
            keyboardType="phone-pad"
            value={phoneNumber}
            onChangeText={setPhoneNumber}
          />
          <TouchableOpacity style={styles.button} onPress={requestOtp}>
            <Text style={styles.buttonText}>Request OTP</Text>
          </TouchableOpacity>
        </>
      ) : (
        <>
          <TextInput
            style={styles.input}
            placeholder="Enter OTP"
            keyboardType="numeric"
            value={otp}
            onChangeText={setOtp}
          />
          <TextInput
            style={styles.input}
            placeholder="New Password"
            secureTextEntry
            value={newPassword}
            onChangeText={setNewPassword}
          />
          <TouchableOpacity style={styles.button} onPress={resetPassword}>
            <Text style={styles.buttonText}>Reset Password</Text>
          </TouchableOpacity>
        </>
      )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
    container: { padding: 20, backgroundColor: '#fff', flex: 1 },
    containerInner: { flex: 1, padding: 20, marginTop: 30, backgroundColor: '#fff' },
  title: { fontSize: 18, fontWeight: 'bold', marginBottom: 30, textAlign: 'center' },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    padding: 10,
    marginBottom: 15,
  },
  appBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  appBarTitle: { color: '#000', fontSize: 20, fontWeight: 'bold', marginLeft: 12 },
  button: {
    backgroundColor: '#000',
    padding: 15,
    borderRadius: 8,
  },
  buttonText: { color: '#fff', textAlign: 'center', fontWeight: 'bold' },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 10,
  },
  logo: {
    width: 80,
    height: 80,
  },
});
