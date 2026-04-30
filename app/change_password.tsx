import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Alert,
  Platform,
  Dimensions,
  BackHandler,
} from 'react-native';
import { router } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect } from '@react-navigation/native';

export default function ChangePassword() {
  const [passwords, setPasswords] = useState({ current: '', new: '', confirm: '' });
  const [otp, setOtp] = useState('');
  const [otpVisible, setOtpVisible] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState(''); // should be auto-filled from user data later

  const SERVER = 'https://mr-elimis.serv00.net/api';

  const handleChange = (field: string, value: string) => {
    setPasswords({ ...passwords, [field]: value });
  };

  const handlePasswordChange = async () => {
    if (!phoneNumber || !passwords.current || !passwords.new || !passwords.confirm) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }
    if (passwords.new !== passwords.confirm) {
      Alert.alert('Error', 'New passwords do not match');
      return;
    }

    try {
      const res = await fetch(`${SERVER}/otp.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          endpoint: '/api/otp',
          data: { phoneNumber },
        }),
      });

      const data = await res.json();
      console.log('[OTP Debug]', data);
      if (!res.ok || data.error) throw new Error(data.error || 'Failed to send OTP');

      Alert.alert('OTP Sent', 'Please enter the OTP sent to your phone.');
      setOtpVisible(true);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to request OTP');
    }
  };

  const confirmPasswordChange = async () => {
    if (!otp) {
      Alert.alert('Error', 'Please enter the OTP');
      return;
    }

    try {
      const res = await fetch(`${SERVER}/reset_password.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          endpoint: '/api/reset_password',
          data: {
            phoneNumber,
            otp,
            currentPassword: passwords.current,
            newPassword: passwords.new,
          },
        }),
      });

      const data = await res.json();
      console.log('[Reset Debug]', data);
      if (!res.ok || data.error) throw new Error(data.error || 'Failed to change password');

      Alert.alert('Success', 'Password changed successfully.');
      setOtpVisible(false);
      router.back();
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Password change failed');
    }
  };

  // Handle Android back button
  useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        if (router.canGoBack()) {
          router.back();
          return true;
        }
        return false;
      };
      const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
      return () => sub.remove();
    }, [])
  );

  const { height } = Dimensions.get('window');
  const isTablet = height > 800;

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
          <Text style={styles.appBarTitle}>Change Password</Text>
        </View>
      </View>

      <TextInput
        style={styles.input}
        placeholder="Phone Number"
        keyboardType="phone-pad"
        value={phoneNumber}
        onChangeText={setPhoneNumber}
      />
      <TextInput
        style={styles.input}
        placeholder="Current Password"
        secureTextEntry
        value={passwords.current}
        onChangeText={(text) => handleChange('current', text)}
      />
      <TextInput
        style={styles.input}
        placeholder="New Password"
        secureTextEntry
        value={passwords.new}
        onChangeText={(text) => handleChange('new', text)}
      />
      <TextInput
        style={styles.input}
        placeholder="Confirm New Password"
        secureTextEntry
        value={passwords.confirm}
        onChangeText={(text) => handleChange('confirm', text)}
      />

      <TouchableOpacity style={styles.button} onPress={handlePasswordChange}>
        <Text style={styles.buttonText}>Request OTP</Text>
      </TouchableOpacity>

      {/* OTP Modal */}
      <Modal visible={otpVisible} transparent animationType="slide">
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Enter OTP</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter OTP"
              keyboardType="numeric"
              value={otp}
              onChangeText={setOtp}
            />
            <TouchableOpacity style={styles.button} onPress={confirmPasswordChange}>
              <Text style={styles.buttonText}>Confirm Change</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setOtpVisible(false)}>
              <Text style={{ marginTop: 10, color: '#555', textAlign: 'center' }}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, backgroundColor: '#fff', flex: 1 },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    padding: 10,
    marginBottom: 15,
    borderRadius: 8,
  },
  button: { backgroundColor: '#000', padding: 15, borderRadius: 8 },
  buttonText: { color: '#fff', textAlign: 'center', fontWeight: 'bold' },
  appBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  appBarTitle: { color: '#000', fontSize: 20, fontWeight: 'bold', marginLeft: 12 },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  modalContent: { backgroundColor: '#fff', padding: 20, borderRadius: 10, width: '80%' },
  modalTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 10, textAlign: 'center' },
});
