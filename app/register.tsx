import React, { useState, useContext, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  StyleSheet,
  ScrollView,
  Image,
  KeyboardTypeOptions, ActivityIndicator, Platform, Dimensions
} from 'react-native';

import FontAwesome  from '@expo/vector-icons/FontAwesome';
import { router, useLocalSearchParams } from 'expo-router';
import { AuthContext } from '../contexts/AuthContext'; // adjust path if needed
import Checkbox from 'expo-checkbox';

type FormKeys =
  | 'name'
  | 'surname'
  | 'email'
  | 'mobile'
  | 'password'
  | 'confirmPassword';

interface FormData {
  name: string;
  surname: string;
  email: string;
  mobile: string;
  password: string;
  confirmPassword: string;
}

interface InputField {
  icon: keyof typeof FontAwesome.glyphMap;
  placeholder: string;
  key: FormKeys;
  keyboardType?: KeyboardTypeOptions;
  secureTextEntry?: boolean;
}

export default function Register() {
  const { signIn } = useContext(AuthContext);

  const [form, setForm] = useState<FormData>({
    name: '',
    surname: '',
    email: '',
    mobile: '',
    password: '',
    confirmPassword: '',
  });
  const [passwordValidation, setPasswordValidation] = useState({
    length: false,
    uppercase: false,
    lowercase: false,
    number: false,
    specialChar: false,
    isValid: false,
  });
  

  const validatePassword = (password: string) => {
    return {
      length: password.length >= 8,
      uppercase: /[A-Z]/.test(password),
      lowercase: /[a-z]/.test(password),
      number: /[0-9]/.test(password),
      specialChar: /[!@#$%^&*(),.?":{}|<>]/.test(password),
      isValid:
        password.length >= 8 &&
        /[A-Z]/.test(password) &&
        /[a-z]/.test(password) &&
        /[0-9]/.test(password) &&
        /[!@#$%^&*(),.?":{}|<>]/.test(password),
    };
  };
  
  const params = useLocalSearchParams();

  useEffect(() => {
    if (params.accepted === 'true') {
      setAcceptedTerms(true);
    }
  }, [params]);


  const [showPasswordFields, setShowPasswordFields] = useState<{
    [K in FormKeys]?: boolean;
  }>({
    password: false,
    confirmPassword: false,
  });

  const togglePasswordVisibility = (key: FormKeys) => {
    setShowPasswordFields((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleChange = (key: FormKeys, value: string) => {
    setForm({ ...form, [key]: value });
    if (key === 'password') {
      setPasswordValidation(validatePassword(value));
    }
  };
  // inside component
  const [loading, setLoading] = useState(false);
  const id = "eptc1250";
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const handleSubmit = async () => {
    const { name, surname, email, mobile, password, confirmPassword } = form;
  
    if (!name || !surname || !email || !mobile || !password || !confirmPassword) {
      console.log("[Register Debug] Missing fields:", form);
      Alert.alert('Error', 'Please fill all fields');
      return;
    }
  
    if (password !== confirmPassword) {
      console.log("[Register Debug] Password mismatch:", { password, confirmPassword });
      Alert.alert('Error', 'Passwords do not match');
      return;
    }
    if (!acceptedTerms) {
      Alert.alert('Agreement Required', 'You must accept the Terms & Conditions to continue.');
      return;
    }
    
    setLoading(true);
  
    try {
      const payload = {
        endpoint: "/api/register", // Node.js proxy endpoint
        data: {
          phoneNumber: `268${mobile}`,
          password,
          name,
          surname,
          email,
          id
        }
      };
  
      console.log("[Register Debug] Sending payload:", payload);
  
      const response = await fetch('https://mr-elimis.serv00.net/auth-api.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
  
      // Get raw text first
      const text = await response.text();
      console.log("[Register Debug] Raw API Response:", text);
  
      let result;
      try {
        result = JSON.parse(text);
      } catch (err) {
        console.error("[Register Debug] Failed to parse JSON:", err);
        Alert.alert("Error", "Invalid server response: " + text);
        return;
      }
  
      // Handle parsed JSON
      if (response.ok) {
        console.log("[Register Debug] Registration success");
        Alert.alert('Success', result.message || 'Registration successful');
  
        router.push({
          pathname: '/otp',
          params: { mobile },
        });
      } else {
        console.log("[Register Debug] Registration failed:", result.error || 'Unknown error');
        Alert.alert('Registration Failed', result.error || 'Unknown error');
      }
    } catch (error: any) {
      console.error('[Register Debug] Registration Error:', error.message);
      Alert.alert('Error', 'Failed to register. Please try again later.');
    } finally {
      setLoading(false);
    }
  };
  
  
  
  
  
  

  const inputFields: InputField[] = [
    { icon: 'user', placeholder: 'First Name', key: 'name' },
    { icon: 'user-o', placeholder: 'Surname', key: 'surname' },
    { icon: 'envelope', placeholder: 'Email', key: 'email', keyboardType: 'email-address' },
    { icon: 'phone', placeholder: 'Mobile Number', key: 'mobile', keyboardType: 'phone-pad' },
    { icon: 'lock', placeholder: 'Password', key: 'password', secureTextEntry: true },
    { icon: 'lock', placeholder: 'Confirm Password', key: 'confirmPassword', secureTextEntry: true },
  ];
  const { height } = Dimensions.get('window');
  const isTablet = height > 800; // Simple heuristic for tablets
  return (
    <ScrollView contentContainerStyle={styles.container}>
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
      <View style={styles.logoContainer}>
        <Image
          source={require('../assets/images/logo.png')}
          style={styles.logo}
          resizeMode="contain"
        />
      </View>

      <Text style={styles.title}>Create Account</Text>
      </View>

      {inputFields.map(({ icon, placeholder, key, secureTextEntry, ...props }) => (
  <View key={key} style={{ marginBottom: 12 }}> {/* Parent wrapper for spacing */}
    {key === 'mobile' ? (
      <View style={styles.inputWrapper}>
        <FontAwesome name={icon} size={20} color="#d4af37" style={styles.icon} />
        <View style={styles.flagContainer}>
          <Image
            source={require('../assets/images/swazi-flag.png')}
            style={styles.flag}
          />
          <Text style={styles.countryCode}>+268</Text>
        </View>
        <TextInput
          style={styles.input}
          placeholder={placeholder}
          placeholderTextColor="#aaa"
          value={form[key]}
          onChangeText={(v) => handleChange(key, v.replace(/[^0-9]/g, ''))} // only digits
          keyboardType="phone-pad"
        />
      </View>
    ) : (
        <View style={styles.inputWrapper}>
          <FontAwesome name={icon} size={20} color="#d4af37" style={styles.icon} />
          <TextInput
            style={styles.input}
            placeholder={placeholder}
            placeholderTextColor="#aaa"
            value={form[key]}
            onChangeText={(v) => handleChange(key, v)}
            secureTextEntry={secureTextEntry ? !showPasswordFields[key] : false}
            {...props}
          />
          {secureTextEntry && (
            <TouchableOpacity onPress={() => togglePasswordVisibility(key)}>
              <FontAwesome
                name={showPasswordFields[key] ? 'eye-slash' : 'eye'}
                size={20}
                color="#d4af37"
                style={styles.icon}
              />
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Password validation below input */}
      {key === 'password' && (
        <View style={{ marginTop: 4, marginLeft: 35 }}>
          <Text style={{ color: passwordValidation.length ? '#a6e22e' : '#ff5555', fontSize: 12 }}>
            {'\u2022'} At least 8 characters
          </Text>
          <Text style={{ color: passwordValidation.uppercase ? '#a6e22e' : '#ff5555', fontSize: 12 }}>
            {'\u2022'} 1 uppercase letter
          </Text>
          <Text style={{ color: passwordValidation.lowercase ? '#a6e22e' : '#ff5555', fontSize: 12 }}>
            {'\u2022'} 1 lowercase letter
          </Text>
          <Text style={{ color: passwordValidation.number ? '#a6e22e' : '#ff5555', fontSize: 12 }}>
            {'\u2022'} 1 number
          </Text>
          <Text style={{ color: passwordValidation.specialChar ? '#a6e22e' : '#ff5555', fontSize: 12 }}>
            {'\u2022'} 1 special character
          </Text>
        </View>
      )}
    </View>
  ))}


    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10 }}>
      <Checkbox
        value={acceptedTerms}
        onValueChange={setAcceptedTerms}
        color={acceptedTerms ? '#d4af37' : undefined}
      />
      <Text style={{ color: '#fff', marginLeft: 8, flex: 1 }}>
        I agree to the{' '}
        <Text
          style={{ color: '#d4af37', textDecorationLine: 'underline' }}
          onPress={() => router.push({ pathname: '/terms', params: { from: 'register' } })}
        >
          Terms & Conditions
        </Text>
      </Text>
    </View>


    <TouchableOpacity style={styles.button} onPress={handleSubmit} disabled={loading}>
      <Text style={styles.buttonText}>{loading ? 'Registering...' : 'Register'}</Text>
    </TouchableOpacity>

      <TouchableOpacity onPress={() => router.replace('/login')}>
        <Text style={styles.loginText}>
          Already have an account?{' '}
          <Text style={{ color: '#d4af37' }}>Login</Text>
        </Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.buttonGuest} onPress={() => router.navigate('/guest')}>
        <Text style={styles.buttonTextGuest}>Guest</Text>
      </TouchableOpacity>
      {loading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#d4af37" />
        </View>
      )}
    </ScrollView>
    
  );
}

const styles = StyleSheet.create({
  container: {
    paddingLeft: 60,
    paddingRight: 60,
    flexGrow: 1,
    justifyContent: 'center',
    backgroundColor: '#000',
    paddingBottom:100
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 10
  },
  logo: {
    width: 80,
    height: 80
  },
  title: {
    fontSize: 18,
    marginBottom: 30,
    fontWeight: 'bold',
    alignSelf: 'center',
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
    backgroundColor: '#1a1a1a'
  },
  icon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    color: 'white',
    paddingVertical: 10,
  },
  button: {
    backgroundColor: '#d4af37',
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginVertical: 20
  },
  buttonText: {
    color: '#000',
    fontWeight: 'bold',
    fontSize: 16
  },
  buttonGuest: {
    backgroundColor: '#fff',
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginVertical: 20
  },
  buttonTextGuest: {
    color: '#000',
    fontWeight: 'bold',
    fontSize: 16
  },
  loginText: {
    color: '#fff',
    textAlign: 'center'
  },
  flagContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 8,
  },
  flag: {
    width: 24,
    height: 16,
    marginRight: 4,
    borderRadius: 2,
  },
  countryCode: {
    color: 'white',
    fontSize: 14,
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#00000066', // semi-transparent
    justifyContent: 'center',
    alignItems: 'center',
  },
});
