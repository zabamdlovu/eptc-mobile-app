// Login.tsx
import React, { useState, useContext, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  Image,
  StyleSheet,
  ActivityIndicator,
  Switch,
  Modal
} from 'react-native';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { router } from 'expo-router';
import { AuthContext } from '../contexts/AuthContext';
import { saveItem, getItem, deleteItem } from '../utils/loginUtils'; // <-- adjust path if needed
import Toast from 'react-native-toast-message';

export default function Login() {
  const { signIn, signOut } = useContext(AuthContext);

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const id = "eptc1250";

  // Load saved credentials (if rememberMe was used previously)
  useEffect(() => {
    const loadSaved = async () => {
      try {
        const savedRemember = await getItem('rememberMe');
        const savedIdentifier = await getItem('identifier');
        const savedPassword = await getItem('password');

        if (savedRemember === 'true') {
          setRememberMe(true);
          if (savedIdentifier) setIdentifier(savedIdentifier);
          if (savedPassword) setPassword(savedPassword);
        } else {
          // If user saved only identifier before (optional behavior)
          if (savedIdentifier) setIdentifier(savedIdentifier);
        }
      } catch (err) {
        console.error('[Login] loadSaved error', err);
      }
    };

    loadSaved();
  }, []);

  const handleLogin = async () => {
    if (!identifier || !password) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('https://mr-elimis.serv00.net/auth-api.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          endpoint: '/api/login',
          data: { identifier, password, id },
        }),
      });

      const rawText = await response.text();
      let result: any;
      try {
        result = JSON.parse(rawText);
      } catch {
        result = { message: rawText };
      }

      if (response.ok) {
        const payload: { mobile?: string; email?: string } = /^[0-9]+$/.test(identifier)
          ? { mobile: identifier }
          : { email: identifier };

        await signIn(payload);

        // REMEMBER ME handling
        try {
          if (rememberMe) {
            await saveItem('identifier', identifier);
            await saveItem('password', password);
            await saveItem('rememberMe', 'true');
          } else {
            // clear stored credentials
            await deleteItem('password');
            // optionally keep identifier, but here we delete both for privacy
            await deleteItem('identifier');
            await deleteItem('rememberMe');
          }
        } catch (err) {
          console.error('[Login] secure store error', err);
        }
              

        
        setTimeout(() => {
          Toast.show({
            type: 'success',
            text1: 'Login Successful',
            visibilityTime: 1000,
            position: 'top',
          });
          router.replace('/home');
        }, 1500);
        

        
      } else {
        Alert.alert('Login Failed', result.error || result.message || 'Invalid credentials');
      }
    } catch (error: any) {
      Alert.alert('Error', 'Login request failed. Please try again.');
      console.error('[Login Error]', error?.message ?? error);
    } finally {
      setLoading(false);
    }
  };

  const handleGuest = async () => {
    await signOut(); // resets context + storage
    router.replace('/guest');
  };

  return (
    <View style={styles.container}>
      <View style={styles.logoContainer}>
        <Image
          source={require('../assets/images/logo.png')}
          style={styles.logo}
          resizeMode="contain"
        />
      </View>

      <Text style={styles.title}>Welcome Back</Text>

      {/* Identifier Input */}
      <View style={styles.inputWrapper}>
        <FontAwesome name="user" size={20} color="gold" style={styles.icon} />
        <TextInput
          style={styles.input}
          placeholder="Email or Mobile Number"
          placeholderTextColor="#aaa"
          value={identifier}
          onChangeText={setIdentifier}
          autoCapitalize="none"
          editable={!loading}
        />
      </View>

      {/* Password Input */}
      <View style={styles.inputWrapper}>
        <FontAwesome name="lock" size={20} color="gold" style={styles.icon} />
        <TextInput
          style={styles.input}
          placeholder="Password"
          placeholderTextColor="#aaa"
          secureTextEntry={!showPassword}
          value={password}
          onChangeText={setPassword}
          autoCapitalize="none"
          editable={!loading}
        />
        <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
          <FontAwesome
            name={showPassword ? 'eye-slash' : 'eye'}
            size={20}
            color="gold"
            style={styles.icon}
          />
        </TouchableOpacity>
      </View>

      {/* Remember Me */}
      <View style={styles.rememberRow}>
        <Text style={styles.rememberText}>Remember me</Text>
        <Switch
          value={rememberMe}
          onValueChange={setRememberMe}
          disabled={loading}
        />
      </View>
      {/* Forgot Password Link */}
      <TouchableOpacity onPress={() => router.push('/forgot_password')} disabled={loading}>
        <Text style={styles.linkText}>
          <Text style={{ color: '#72a4d2' }}>Forgot Password</Text>
        </Text>
      </TouchableOpacity>

      {/* Login Button */}
      <TouchableOpacity style={styles.button} onPress={handleLogin} disabled={loading}>
        <Text style={styles.buttonText}>{loading ? 'Logging in...' : 'Login'}</Text>
      </TouchableOpacity>

      {/* Register Link */}
      <TouchableOpacity onPress={() => router.replace('/register')} disabled={loading}>
        <Text style={styles.linkText}>
          Don&apos;t have an account? <Text style={{ color: 'gold' }}>Register</Text>
        </Text>
      </TouchableOpacity>

      {/* Guest Button */}
      <TouchableOpacity style={styles.buttonGuest} onPress={handleGuest} disabled={loading}>
        <Text style={styles.buttonTextGuest}>Guest</Text>
      </TouchableOpacity>

      {/* Loading Overlay */}
      {loading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#d4af37" />
        </View>
      )}


    </View>
    
  );
}

const styles = StyleSheet.create({
  container: {
    paddingLeft: 60,
    paddingRight: 60,
    flex: 1,
    justifyContent: 'center',
    backgroundColor: '#000',
    paddingBottom: 100,
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 10,
  },
  logo: {
    width: 80,
    height: 80,
  },
  title: {
    fontSize: 18,
    marginBottom: 30,
    fontWeight: 'bold',
    textAlign: 'center',
    color: '#d4af37',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderColor: '#d4af37',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    marginBottom: 15,
    backgroundColor: '#1a1a1a',
  },
  icon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    color: 'white',
    paddingVertical: 10,
  },
  rememberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  rememberText: {
    color: '#fff',
    fontSize: 14,
  },
  button: {
    backgroundColor: '#d4af37',
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginVertical: 20,
  },
  buttonText: {
    color: '#000',
    fontWeight: 'bold',
    fontSize: 16,
  },
  buttonGuest: {
    backgroundColor: '#fff',
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginVertical: 20,
  },
  buttonTextGuest: {
    color: '#000',
    fontWeight: 'bold',
    fontSize: 16,
  },
  linkText: {
    color: '#fff',
    textAlign: 'center',
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#00000066',
    justifyContent: 'center',
    alignItems: 'center',
  },
  successModalWrapper: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0, 0, 0, 0.4)",
  },
  successModalBox: {
    backgroundColor: "#2ecc71",
    paddingVertical: 20,
    paddingHorizontal: 40,
    borderRadius: 10,
    elevation: 5,
  },
  successModalText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "600",
  },
  
});
