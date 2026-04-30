import React, { useState, useEffect, useRef, useContext } from 'react';
import { useLocalSearchParams, router } from 'expo-router';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  StyleSheet,
  Animated,
} from 'react-native';
import { AuthContext } from '../contexts/AuthContext';

// ✅ Custom hook for countdown timer
const useCountdown = (initial: number) => {
  const [timer, setTimer] = useState(initial);
  const [canResend, setCanResend] = useState(false);

  useEffect(() => {
    if (timer === 0) {
      setCanResend(true);
      return;
    }

    setCanResend(false);
    const interval = setInterval(() => {
      setTimer(prev => (prev <= 1 ? 0 : prev - 1));
    }, 1000);

    return () => clearInterval(interval);
  }, [timer]);

  const reset = () => setTimer(initial);

  return { timer, canResend, reset };
};

// ✅ Custom hook for shake animation
const useShake = () => {
  const shakeAnimation = useRef(new Animated.Value(0)).current;

  const triggerShake = () => {
    Animated.sequence([
      { toValue: 10, duration: 100 },
      { toValue: -10, duration: 100 },
      { toValue: 6, duration: 100 },
      { toValue: -6, duration: 100 },
      { toValue: 0, duration: 100 },
    ].map(cfg =>
      Animated.timing(shakeAnimation, { ...cfg, useNativeDriver: true })
    )).start();
  };

  return { shakeAnimation, triggerShake };
};

// ✅ API helper
const apiRequest = async (endpoint: string, data: any) => {
  const payload = { endpoint, data };
  console.log(`[OTP Debug] Sending payload to ${endpoint}:`, payload);

  const response = await fetch('https://mr-elimis.serv00.net/auth-api.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const rawText = await response.text();
  console.log(`[OTP Debug] Raw response for ${endpoint}:`, rawText);

  try {
    return { ok: response.ok, data: JSON.parse(rawText) };
  } catch {
    console.warn(`[OTP Debug] Response not JSON, using raw text.`);
    return { ok: response.ok, data: { message: rawText } };
  }
};

export default function Otp() {
  const { signIn } = useContext(AuthContext);
  const { email: emailParam, mobile: mobileParam } = useLocalSearchParams();

  const mobile = Array.isArray(mobileParam) ? mobileParam[0] : mobileParam || '';
  const email = Array.isArray(emailParam) ? emailParam[0] : emailParam || '';
  const id = "eptc1250";
  const [otp, setOTP] = useState('');
  const { timer, canResend, reset } = useCountdown(30);
  const { shakeAnimation, triggerShake } = useShake();

  // Send OTP on screen load
  useEffect(() => {
    if (mobile) handleResendOTP();
  }, [mobile]);

  const handleVerify = async () => {
    if (!otp.trim()) {
      Alert.alert('Error', 'Please enter the OTP');
      triggerShake();
      return;
    }

    try {
      const { ok, data } = await apiRequest('/api/otp-verify', {
        phoneNumber: `268${mobile}`,
        otp: otp.trim(),
        id
      });

      if (ok) {
        Alert.alert('Success', data.message || 'OTP verified');
        await signIn({ mobile }); // properly typed
        router.replace('/login');
      }
       else {
        Alert.alert('Verification Failed', data.error || data.message || 'Invalid OTP');
        triggerShake();
      }
    } catch (error: any) {
      console.error('[OTP Debug] Verification Error:', error.message);
      Alert.alert('Error', 'Failed to verify OTP. Please try again.');
      triggerShake();
    }
  };

  const handleResendOTP = async () => {
    reset();
    try {
      const { ok, data } = await apiRequest('/api/otp', {
        phoneNumber: `268${mobile}`,
        id
      });

      if (ok) {
        Alert.alert('OTP Sent', 'A new OTP has been sent to your mobile number.');
      } else {
        Alert.alert('Failed to Send OTP', data.error || data.message || 'Please try again later.');
      }
    } catch (error: any) {
      console.error('[OTP Debug] Resend Error:', error.message);
      Alert.alert('Error', 'Failed to resend OTP. Please try again.');
    }
  };

  
  return (
    <View style={styles.container}>
      <Text style={styles.title}>OTP Verification</Text>
      <Text style={styles.info}>
        We’ve sent an OTP to <Text style={styles.bold}>268{mobile}</Text>. Please enter it below.
      </Text>

      <Animated.View style={{ transform: [{ translateX: shakeAnimation }] }}>
        <TextInput
          style={styles.input}
          placeholder="Enter 6-digit OTP"
          placeholderTextColor="#aaa"
          keyboardType="number-pad"
          value={otp}
          onChangeText={setOTP}
          maxLength={6}
        />
      </Animated.View>

      <TouchableOpacity style={styles.button} onPress={handleVerify}>
        <Text style={styles.buttonText}>Verify OTP</Text>
      </TouchableOpacity>

      <View style={styles.resendContainer}>
        {canResend ? (
          <TouchableOpacity onPress={handleResendOTP}>
            <Text style={styles.resendText}>Resend OTP</Text>
          </TouchableOpacity>
        ) : (
          <Text style={styles.timerText}>Resend in {timer}s</Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    flex: 1,
    justifyContent: 'center',
    backgroundColor: '#000',
  },
  title: {
    fontSize: 24,
    marginBottom: 15,
    fontWeight: 'bold',
    color: '#d4af37',
    textAlign: 'center',
  },
  info: {
    fontSize: 16,
    marginBottom: 25,
    textAlign: 'center',
    color: '#ccc',
  },
  bold: {
    color: '#d4af37',
    fontWeight: '600',
  },
  input: {
    backgroundColor: '#1a1a1a',
    padding: 14,
    borderRadius: 8,
    borderColor: '#d4af37',
    borderWidth: 1,
    fontSize: 18,
    color: '#fff',
    textAlign: 'center',
    marginBottom: 20,
  },
  button: {
    backgroundColor: '#d4af37',
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 10,
  },
  buttonText: {
    color: '#000',
    fontSize: 16,
    fontWeight: 'bold',
  },
  resendContainer: {
    marginTop: 20,
    alignItems: 'center',
  },
  resendText: {
    color: '#d4af37',
    fontWeight: '600',
    fontSize: 15,
  },
  timerText: {
    color: '#ccc',
    fontSize: 15,
  },
});
