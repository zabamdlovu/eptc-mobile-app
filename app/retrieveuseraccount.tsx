import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import Toast from 'react-native-toast-message';
import { saveAccountNumber } from '../utils/accountUtils'; // 👈 adjust the path if needed
import { useFocusEffect } from '@react-navigation/native';
import { BackHandler, StyleSheet, Dimensions, Platform } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { MotiView } from 'moti';

export default function RetrieveUserAccount() {
  const [telephone, setTelephone] = useState('');
  const [loading, setLoading] = useState(false);
  const [retryData, setRetryData] = useState<{ telephone: string, id: string } | null>(null);
  const id = "eptc1250";
  const validateNumber = (num: string) => /^2\d{7}$/.test(num);

  const handleRetrieve = async (retryTel?: string) => {
    const tel = retryTel || telephone;
  
    console.log("[Retrieve] Input Telephone:", tel);
  
    if (!validateNumber(tel)) {
      console.warn("[Retrieve] Invalid format for:", tel);
      Toast.show({
        type: "error",
        text1: "Invalid Number",
        text2: "Must start with 2 and be 8 digits.",
        position: "bottom",
      });
      return;
    }
  
    setLoading(true);
    console.log("[Retrieve] Sending request to OCS lookup API...");
  
    try {
      const response = await fetch("https://mr-elimis.serv00.net/mobile-api.php", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          endpoint: "/api/user-ocs-details",
          data: { telephone: tel, id: id },
        }),
      });
  
      console.log("[Retrieve] Raw Response:", response);
  
      const data = await response.json();
      console.log("[Retrieve] JSON Response:", data);
  
      if (data?.accountNumber && data?.fullName) {
        console.log("[Retrieve] Valid response, showing confirmation modal...");
        setRetryData(null);
  
        Alert.alert(
          "Confirm",
          `Is this you?\n\nName: ${data.fullName}\nAccount: ${data.accountNumber}`,
          [
            {
              text: "No",
              style: "cancel",
              onPress: () => console.log("[User] Rejected confirmation"),
            },
            {
              text: "Yes",
              onPress: async () => {
                try {
                  console.log("[User] Confirmed. Saving account...");
                  console.log("[Data] : " , data);
                  setLoading(true);
            
                  const details = await saveAccountNumber(data.accountNumber); // ✅ save + get details
                  console.log("[Details] : ", details);
                  console.log("[Data] : " , data);
                  // ✅ Push into state immediately
                  await AsyncStorage.setItem("accountNumber", data.accountNumber);
                  await AsyncStorage.setItem("userDetails", JSON.stringify(details));
            
                  Toast.show({
                    type: "success",
                    text1: "Account Linked",
                    text2: `Welcome, ${details.fullName}`,
                    position: "bottom",
                  });
            
                  // ✅ Instead of redirecting blindly, pass details back
                  router.replace({
                    pathname: "/home",
                    params: { refreshed: "1" }, // optional param to trigger reload if needed
                  });
                } catch (e) {
                  console.error("[Save Error] Failed to save account:", e);
                  Toast.show({
                    type: "error",
                    text1: "Save Failed",
                    text2: "Something went wrong while saving your account.",
                    position: "bottom",
                  });
                } finally {
                  setLoading(false);
                }
              },
            }
            ,
          ]
        );
      } else {
        console.warn("[Retrieve] User not found or empty response");
        setRetryData({ telephone: tel, id: id });
        Toast.show({
          type: "error",
          text1: "User Not Found",
          text2: "No account matches this number.",
          position: "bottom",
        });
      }
    } catch (error) {
      console.error("[Retrieve] Fetch Error:", error);
      setRetryData({ telephone: tel, id: id });
      Toast.show({
        type: "error",
        text1: "Request Failed",
        text2: "Check your internet or try again.",
        position: "bottom",
      });
    } finally {
      setLoading(false);
      console.log("[Retrieve] Done");
    }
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
        <Text style={styles.appBarTitle}>Account Lookup</Text>
      </View>
  </View>
    <View style={styles.iconContainer}>
    <MotiView
      from={{ translateY: 0 }}
      animate={{ translateY: -10 }}
      transition={{
        type: 'timing',
        duration: 600,
        loop: true,
        repeatReverse: true,
        delay: 3000, // bounce every 3 seconds
      }}
    >
      <Ionicons name="binoculars" size={80} color="#000" />
    </MotiView>
  </View>


  
    <View style={{ padding: 20, flex: 1}}>

      <Text style={{ fontSize: 16, marginBottom: 10, textAlign: 'center' }}>
        Enter your telephone number to retrieve your account:
      </Text>

      <TextInput
        value={telephone}
        onChangeText={setTelephone}
        keyboardType="numeric"
        maxLength={8}
        placeholder="e.g. 24000000"
        style={{
          borderColor: '#d4af37',
          borderWidth: 1,
          padding: 10,
          marginBottom: 15,
          borderRadius: 8,
          color:"#000"
        }}
      />

      <TouchableOpacity
        onPress={() => handleRetrieve()}
        disabled={loading}
        style={{
          backgroundColor: '#d4af37',
          padding: 12,
          borderRadius: 8,
          alignItems: 'center',
          opacity: loading ? 0.6 : 1,
        }}
      >
        {loading ? (
          <ActivityIndicator color="#000" />
        ) : (
          <Text style={{ fontWeight: 'bold', color: '#000' }}>Retrieve Account</Text>
        )}
      </TouchableOpacity>

      {retryData && !loading && (
        <TouchableOpacity
          onPress={() => {
            console.log('[Retry] Retrying with:', retryData.telephone);
            handleRetrieve(retryData.telephone);
          }}
          style={{
            marginTop: 10,
            padding: 10,
            borderRadius: 8,
            borderColor: '#d4af37',
            borderWidth: 1,
            alignItems: 'center',
          }}
        >
          <Text style={{ color: '#d4af37' }}>Retry</Text>
        </TouchableOpacity>
      )}

      <Toast />
    </View>
    </View>
  );
}
const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  header: { fontSize: 24, fontWeight: 'bold', color: '#d4af37', marginBottom: 20 },
  card: {
    backgroundColor: '#000',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
  },

  loadingOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  loadingContainer: {
    backgroundColor: '#222',
    padding: 20,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#d4af37',
  },
  loadingText: {
    color: '#fff',
    fontSize: 16,
  },
  
  cardTitle: { fontSize: 18, fontWeight: 'bold', color: '#d4af37', marginBottom: 8 },
  cardText: { color: '#FFF', fontSize: 14 },
  cardTextTitle: {color: '#d4af37', fontSize: 14},
  buttonGold: {
    backgroundColor: '#000',
    borderWidth: 1,
    borderColor: '#d4af37',
    padding: 12,
    borderRadius: 8,
    marginTop: 10,
    alignItems: 'center',
  },
  buttonText: { color: '#fff' },
  modalWrapper: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: 'rgba(100,100,100,0.8)',
    borderRadius: 12,
    padding: 20,
    width: '90%',
    borderColor: '#fff',
    borderWidth: 1,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  headerIcon: {
    width: 24,
    height: 24,
    marginRight: 10,
  },
  modalHeader: { fontSize: 20, fontWeight: 'bold', color: '#fff' },
  input: {
    borderWidth: 1,
    borderColor: 'white',
    borderRadius: 8,
    padding: 10,
    color: 'white',
    marginBottom: 12,
  },
  cancelText: { color: 'white', marginTop: 10, textAlign: 'center' },
  paymentOptionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  paymentOption: {
    width: '30%',
    alignItems: 'center',
    marginVertical: 10,
  },
  paymentIcon: {
    width: 50,
    height: 50,
    resizeMode: 'contain',
    marginBottom: 5,
  },
  paymentLabel: {
    color: '#fff',
    fontSize: 12,
    textAlign: 'center',
  },
  radioGroup: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginVertical: 12,
  },
  radioOption: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  radioCircle: {
    height: 16,
    width: 16,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#fff',
    marginRight: 8,
  },
  radioSelected: {
    backgroundColor: '#fff',
  },
  radioLabel: {
    color: '#fff',
  },
  appBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 16,
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  appBarTitle: {
    color: '#000',
    fontSize: 20,
    fontWeight: 'bold',
    marginLeft: 12,
  },
  paymentCard: {
    flexDirection: 'row',
    backgroundColor: '#000',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
  },
  
  paymentCardLeft: {
    flex: 1,
    paddingRight: 10,

  },
  
  paymentCardRight: {
    flex: 1,
    paddingLeft: 10,
  },
  
  mapButton: {
    backgroundColor: '#d4af37',
    padding: 10,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 10,
  },
  
  mapButtonText: {
    color: '#000',
    

  },

  iconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 40,

  },
  
  
});
