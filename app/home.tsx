import React, { useState, useEffect,useCallback } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  TextInput,
  ScrollView,
  TouchableOpacity,
  Alert,
  Modal,
  Pressable,
  Platform,
  ActivityIndicator
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Toast from 'react-native-toast-message';
import { Linking, Dimensions } from 'react-native';
import { SearchBar } from 'react-native-elements';
import  Ionicons from '@expo/vector-icons/Ionicons';
import FontAwesome5 from '@expo/vector-icons/FontAwesome5';
import { Link, router } from 'expo-router';
import FloatingMenu from '@/components/FloatingMenu';
import FontAwesome6 from '@expo/vector-icons/FontAwesome6';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { BlurView } from 'expo-blur';
import * as Font from 'expo-font';
import { useFocusEffect } from '@react-navigation/native';
import PhoneNumberManagerModal from '@/components/modals/PhoneNumberManagerModal';
import { saveAccountNumber, getUserDetails, getAccountNumber } from '../utils/accountUtils';
import { color } from 'react-native-elements/dist/helpers';
import { blue } from 'react-native-reanimated/lib/typescript/Colors';



export default function Home() {
  const [manageModalVisible, setManageModalVisible] = useState(false);

  const [modalVisible, setModalVisible] = useState(false);
  const [accountModalVisible, setAccountModalVisible] = useState(false);
  const [accountInput, setAccountInput] = useState('');
  const [accountNumber, setAccountNumber] = useState<string | null>(null);
  const [dataBalance, setDataBalance] = useState<any>(null);
  const [userDetails, setUserDetails] = useState<any>(null);
  const [fontsLoaded, setFontsLoaded] = useState(false);
  const [search, setSearch] = useState<string>('');
  let [selectedNumber, setSelectedNumber] = useState('');
  const [numbers, setNumbers] = useState<string[]>([]);
  const [walletBalance, setWalletBalance] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [checkModalVisible, setCheckModalVisible] = useState(false);
  const [checkNumber, setCheckNumber] = useState('');
  const [checkError, setCheckError] = useState('');
  const [numberModalVisible, setNumberModalVisible] = useState(false);
  const [newNumberInput, setNewNumberInput] = useState('');
  const [newNumberError, setNewNumberError] = useState('');
  const [numberToDelete, setNumberToDelete] = useState<string | null>(null);
  const [confirmDeleteVisible, setConfirmDeleteVisible] = useState(false);
  const [hasNotifications, setHasNotifications] = useState(false);
  const id = "eptc1250";
  const [modalBuyPay, setModalBuyPay] = useState(false);
  const [lastCheckNumber, setLastCheckNumber] = useState<string | null>(null);
  const [fallbackCycle, setFallbackCycle] = useState<"prepaidFirst" | "postpaidFirst">("prepaidFirst");

  const fetchDataBalanceSmart = async (
    tel: string,
    userDetails: any
  ): Promise<{ message: string }> => {
    const phpProxyUrl = "https://mr-elimis.serv00.net/mobile-api.php";
  
    if (!userDetails) {
      setDataBalance({
        package_name: "Error",
        used: "-",
        total: "Please add an account first",
        endDateTime: "N/A",
      });
      return { message: "Please add an account first" };
    }
  
    try {
      const telSanitized = tel.replaceAll("268", "");
      const ratePlan: string | undefined = userDetails?.RATE_PLAN?.toLowerCase();
  
      // ✅ Known plan → no need for cycle
      if (ratePlan?.includes("postpaid")) {
        return await fetchPostpaidUsage(telSanitized, phpProxyUrl);
      }
      if (ratePlan?.includes("prepaid")) {
        return await fetchPrepaidBalance(telSanitized, phpProxyUrl);
      }
  
      // ✅ Unknown plan → cycle
      console.warn("RATE_PLAN unknown, cycling fallback:", fallbackCycle);
  
      let result;
      if (fallbackCycle === "prepaidFirst") {
        result = await fetchPrepaidBalance(telSanitized, phpProxyUrl);
        if (result.message.toLowerCase().includes("not registered")) {
          result = await fetchPostpaidUsage(telSanitized, phpProxyUrl);
        }
        if (result.message.toLowerCase().includes("unexpected")) {
          result = await fetchPrepaidBalance(telSanitized, phpProxyUrl);
        }
      } else {
        result = await fetchPostpaidUsage(telSanitized, phpProxyUrl);
        if (result.message.toLowerCase().includes("unexpected")) {
          result = await fetchPrepaidBalance(telSanitized, phpProxyUrl);
        }
        if (result.message.toLowerCase().includes("not registered")) {
          result = await fetchPostpaidUsage(telSanitized, phpProxyUrl);
        }
      }
  
      return result;
    } catch (error) {
      console.error("Smart balance fetch error:", error);
      return { message: "Unable to fetch data balance at this time." };
    }
  };
  
  const checkBalance = async () => {
    if (!userDetails?.MSISDN) {
      Alert.alert("Account Required", "Please add an account first.");
      setDataBalance({
        package_name: "Error",
        used: "-",
        total: "Please add an account first",
        endDateTime: "N/A",
      });
      return;
    }
  
    const lockedNumber = userDetails.MSISDN.replaceAll("268", "");
    setLoading(true);
    setLastCheckNumber(lockedNumber);
  
    try {
      const result = await fetchDataBalanceSmart(lockedNumber, userDetails);
  
      if (result.message.includes("Unable") || result.message.includes("Unexpected")) {
        Alert.alert("Balance Check Failed", result.message, [
          {
            text: "Retry",
            onPress: () => {
              // Flip the cycle for retry
              setFallbackCycle((prev) =>
                prev === "prepaidFirst" ? "postpaidFirst" : "prepaidFirst"
              );
              retryBalanceCheck();
            },
          },
          { text: "OK", style: "cancel" },
        ]);
      } else {
        Alert.alert("Balance Result", result.message);
      }
    } catch (e) {
      console.error("Check balance error:", e);
      Alert.alert("Error", "Unable to check balance.", [
        {
          text: "Retry",
          onPress: () => {
            setFallbackCycle((prev) =>
              prev === "prepaidFirst" ? "postpaidFirst" : "prepaidFirst"
            );
            retryBalanceCheck();
          },
        },
        { text: "OK", style: "cancel" },
      ]);
    } finally {
      setLoading(false);
    }
  };
  
  
  

  const retryBalanceCheck = async () => {
    if (!lastCheckNumber || !userDetails) {
      Alert.alert("Error", "No number or account to retry.");
      return;
    }
  
    setLoading(true);
    try {
      const result = await fetchDataBalanceSmart(lastCheckNumber, userDetails);
      console.log("Retry Balance Result:", result);
  
      Alert.alert("Balance Result", result.message);
    } catch (err) {
      console.error("Retry balance check error:", err);
      Alert.alert("Error", "Retry failed.");
    } finally {
      setLoading(false);
    }
  };
  

  const handleSearch = (text: string): void => setSearch(text);
  
  useFocusEffect(
    useCallback(() => {
      const checkNotifications = async () => {
        const stored = await AsyncStorage.getItem('notifications');
        if (stored) {
          const parsed = JSON.parse(stored);
          setHasNotifications(parsed.length > 0);
        } else setHasNotifications(false);
      };
      checkNotifications();
    }, [])
  );
  
    useEffect(() => {
      if (selectedNumber) {
        fetchDataBalanceSmart(selectedNumber, userDetails);
      }
    }, [selectedNumber]);
    
  

  
    const getWalletText = () => {
      return walletBalance.toFixed(2);
    };
    

   // ✅ Initial data load
useEffect(() => {
  async function loadInitialData() {
    try {
      await Font.loadAsync({
        ...Ionicons.font,
        ...FontAwesome5.font,
        ...FontAwesome6.font,
        ...MaterialCommunityIcons.font,
      });

      const storedAccount = await AsyncStorage.getItem("accountNumber");
      if (storedAccount) setAccountNumber(storedAccount);

      const cachedDetails = await AsyncStorage.getItem("userDetails");
      let parsedUserDetails: any = null;

      if (cachedDetails) {
        parsedUserDetails = JSON.parse(cachedDetails);
        setUserDetails(parsedUserDetails);
        console.log("[USER DETAILS]", parsedUserDetails);
      }

      // ✅ Centralized telephone number loading
      const tel1 = parsedUserDetails?.MSISDN?.trim();
      let parsed: string[] = [];

      console.log("[TELEPHONE NUMBER]", tel1);

      if (tel1) {
        parsed = [tel1];
        await AsyncStorage.setItem("userTelephoneNumbers", JSON.stringify(parsed));
      } else {
        const storedNumbers = await AsyncStorage.getItem("userTelephoneNumbers");
        parsed = storedNumbers ? JSON.parse(storedNumbers) : [];

        if (!parsed || parsed.length === 0) {
          parsed = ["24041188", "25053424"];
          await AsyncStorage.setItem("userTelephoneNumbers", JSON.stringify(parsed));
        }
      }

      setNumbers(parsed);
      setSelectedNumber(parsed[0]); // this will trigger balance auto-fetch
      setFontsLoaded(true);
    } catch (e) {
      console.warn("Error loading fonts or account data:", e);
    }
  }

  loadInitialData();
}, []);





    
// 🔹 Prepaid helper (UPDATED for new balance-query response)
const fetchPrepaidBalance = async (
  tel: string,
  phpProxyUrl: string
): Promise<{ message: string }> => {
  const prepaidPayload = {
    endpoint: "/api/balance-query",
    data: {
      telephoneNumber: tel.replaceAll("268", ""),
      id: id,
    },
  };

  const prepaidRes = await fetch(phpProxyUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(prepaidPayload),
  });

  const prepaidJson = await prepaidRes.json();

  // ❌ Backend failure
  if (!prepaidJson?.success) {
    return { message: prepaidJson?.message || "Prepaid balance unavailable" };
  }

  const text: string = prepaidJson.data;

  // 🔍 Extract values from USSD-style text
// Parse the multi-line response text
const lines = text.split('\n');
let packageName = "Prepaid Data";
let balance = "N/A";
let expiry = "N/A";

for (let i = 0; i < lines.length; i++) {
  const line = lines[i].trim();
  
  // Extract package name from "Package: Data_National (Uncapped)"
  if (line.startsWith('Package:')) {
    packageName = line.replace('Package:', '').trim();
  }
  
  // Extract remaining balance from "Remaining: 97656.25 TB"
  if (line.startsWith('Remaining:')) {
    balance = line.replace('Remaining:', '').trim();
  }
  
  // Extract expiry date from "Expires: 2026-02-14"
  if (line.startsWith('Expires:')) {
    expiry = line.replace('Expires:', '').trim();
  }
}

// Convert TB to GB if needed for better readability
let displayBalance = balance;
if (balance.includes('TB')) {
  const tbValue = parseFloat(balance.replace('TB', '').trim());
  if (!isNaN(tbValue)) {
    const gbValue = tbValue * 1024;
    displayBalance = `${tbValue.toFixed(2)} TB (${gbValue.toFixed(2)} GB)`;
  }
}

setDataBalance({
  package_name: packageName,
  used: "-",
  total: displayBalance,
  endDateTime: expiry,
});

return {
  message: `${packageName}: ${balance} remaining${expiry !== "N/A" ? `, valid until ${expiry}` : ''}`
};

};

    
    // 🔹 Postpaid helper
    const fetchPostpaidUsage = async (
      tel: string,
      phpProxyUrl: string
    ): Promise<{ message: string }> => {
      const postpaidPayload = {
        endpoint: "/api/data",
        data: { action: "postpaidUsage", telephone: tel.replaceAll("268",""), id: id },
      };
    
      const postpaidRes = await fetch(phpProxyUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(postpaidPayload),
      });
    
      const usageResponse = await postpaidRes.json();
    
      let usageGB: number | null = null;
    
      if (typeof usageResponse === "number") {
        usageGB = usageResponse;
      } else if (typeof usageResponse?.detail === "string") {
        // ✅ Extract number from "Invalid status code: 55.99"
        const match = usageResponse.detail.match(/([\d.]+)/);
        if (match) usageGB = parseFloat(match[1]);
      }
    
      if (usageGB !== null && !isNaN(usageGB)) {
        setDataBalance({
          package_name: "Postpaid",
          used: `${usageGB} GB`,
          total: "N/A",
          endDateTime: "N/A",
        });
        return { message: `Postpaid usage: ${usageGB} GB` };
      } else {
        console.warn("Unexpected postpaid response:", usageResponse);
        setDataBalance({
          package_name: "Postpaid",
          used: "N/A",
          total: "N/A",
          endDateTime: "N/A",
        });
        return { message: "Unexpected postpaid response." };
      }
    };
    
    
    


      useEffect(() => {
        const restoreAccount = async () => {
          const storedAccount = await getAccountNumber();
          if (storedAccount) {
            setAccountInput(storedAccount);
            await saveAccountNumber(storedAccount); // ✅ always use utils version
          }
        };
      
        restoreAccount();
      }, []);
      
      useEffect(() => {
        const autoSave = async () => {
          const isValid = /^(V|VA|P|PA)[0-9]{6,7}$/.test(accountInput);
          if (isValid) {
            // Save account number
            await saveAccountNumber(accountInput);
      
            // Refresh user details
            const details = await getUserDetails();
            setUserDetails(details);
      
            // 🔹 Sync MSISDN under Active Subscriptions
            if (details?.MSISDN) {
              const msisdn = details.MSISDN.trim();
              setNumbers([msisdn]); // replace list with new MSISDN
              setSelectedNumber(msisdn); // set as active
              await AsyncStorage.setItem("userTelephoneNumbers", JSON.stringify([msisdn]));
            }
          }
        };
      
        if (accountInput.length >= 7) {
          autoSave();
        }
      }, [accountInput]);
      
      
    

    

  if (!fontsLoaded) return null;

  const getRatePlanText = () => {
    return userDetails?.RATE_PLAN ? `${userDetails.RATE_PLAN}` : "";
  };
  

  
  const routes = [
    { id: '1', name: 'Broadband', path: '/broad_band', icon: 'wifi-outline' },
    { id: '2', name: 'Broadband Packages', path: '/broad_band_packages', icon: 'albums-outline' },
    { id: '3', name: 'Voucher Recharge', path: '/broad_band', icon: 'card-outline' },
    { id: '4', name: 'Account Payments', path: '/payments_history', icon: 'cash-outline' },
   // { id: '5', name: 'Payments History', path: '/payments_history', icon: 'receipt-outline' },
    { id: '6', name: 'Report Fault', path: '/fault_reporting', icon: 'warning-outline' },
    { id: '7', name: 'Courier Service', path: '/courier', icon: 'cube-outline' },
    { id: '8', name: 'Postal Services', path: '/postal', icon: 'mail-outline' },
    //{ id: '9', name: 'Auction', path: '/auction', icon: 'hammer-outline' },
    { id: '10', name: 'Status Check', path: '/status_check', icon: 'search-outline' },
  //  { id: '11', name: 'Update Information', path: '/update_info', icon: 'create-outline' },
    { id: '12', name: 'Whistle Blowing', path: '/whistle_blowing', icon: 'megaphone-outline' },
    { id: '13', name: 'Takealot', path: '/takealot', icon: 'cart-outline' },
    { id: '14', name: 'Retrieve Account', path: '/retrieveuseraccount', icon: 'key-outline' },
    { id: '15', name: 'About', path: '/about', icon: 'information-circle-outline' },
    { id: '16', name: 'Inbox', path: '/inboxscreen', icon: 'chatbubble-ellipses-outline' },
  ];
  
  
  

  if (!fontsLoaded) return null;
  const { height } = Dimensions.get('window');
  const isTablet = height > 800; // Simple heuristic for tablets
  return (
    <View style={{ flex: 1 }}>  
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 120 }}>
      
            {/* Header */}
    <View
        style={[
          styles.header,
          Platform.select({
            ios: { marginTop: isTablet ? 60 : 40 },
            android: { marginTop: isTablet ? 40 : 20 },
            default: { marginTop: 10 }, // web or other
          }),
        ]}
      >        
      <SearchBar
      platform={Platform.OS as 'android' | 'ios'}
      containerStyle={{
        backgroundColor: 'black',
        flex: 1,
        borderTopLeftRadius: 6,
        borderBottomLeftRadius: 6,
      }}
      inputContainerStyle={{ backgroundColor: '#000' }}
      inputStyle={{ color: 'white' }}
      placeholder="Search..."
      onChangeText={handleSearch} // ✅ wrapped for TS
      value={search}
      placeholderTextColor="#d4af3799"
      searchIcon={{ name: 'search', size: 20, color: '#d4af37' }}

    />
    

      <View style={styles.userInfo}>
        {accountNumber && (
          <TouchableOpacity onPress={() => setModalVisible(true)}>
            <Ionicons name="person-circle-outline" size={24} color="#d4af37" />
          </TouchableOpacity>
        )}
        <TouchableOpacity onPress={() => setAccountModalVisible(true)} style={{ marginLeft: 8 }}>
          <Text style={styles.userId}>
            {accountNumber ? `${accountNumber} ✎` : '+ Add account'}
          </Text>
        </TouchableOpacity>
      </View>

      </View>
      {/* User Info Modal */}

      <Modal animationType="slide" transparent={true} visible={modalVisible} onRequestClose={() => setModalVisible(false)}>
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
    <BlurView intensity={80} tint="dark" style={styles.modalBlurContainer}>
          <Image
            style={{ height: 50, marginBottom: 10 }}
            resizeMode='contain'
            source={require('../assets/images/logo.png')}
          />

          {/* Title case utility */}
          {(() => {
            const toTitleCase = (str: string) =>
              str?.toLowerCase().replace(/\b\w/g, (char) => char.toUpperCase());

            return (     
                <ScrollView showsVerticalScrollIndicator={true}>
                  <Text style={styles.label}>
                    NAMES: <Text style={styles.value}>{userDetails?.NAME ? toTitleCase(userDetails.NAME) : '-'}</Text>
                  </Text>
                  <Text style={styles.label}>
                    SURNAME: <Text style={styles.value}>{userDetails?.SURNAME ? toTitleCase(userDetails.SURNAME) : '-'}</Text>
                  </Text>
                  <Text style={styles.label}>
                    NATIONAL ID: <Text style={styles.value}>{userDetails?.ID_NUMBER || '-'}</Text>
                  </Text>
                  <Text style={styles.label}>
                    CELL 1: <Text style={styles.value}>{userDetails?.BSD_TELEPHONE1 || '-'}</Text>
                  </Text>
                  <Text style={styles.label}>
                    CELL 2: <Text style={styles.value}>{userDetails?.BSD_TELEPHONE2 || '-'}</Text>
                  </Text>
                  <Text style={styles.label}>
                    MSISDN: <Text style={styles.value}>{userDetails?.MSISDN || '-'}</Text>
                  </Text>
                  <Text style={styles.label}>
                    CATEGORY: <Text style={styles.value}>{userDetails?.SUBSCRIBER_TYPE ? toTitleCase(userDetails.SUBSCRIBER_TYPE) : '-'}</Text>
                  </Text>
                </ScrollView>           
            );
          })()}

          {/* Action Buttons 
          <TouchableOpacity onPress={() => { setModalVisible(false); router.push('/update_info'); }}>
            <Text style={styles.buttonText}>Update Info</Text>
          </TouchableOpacity>*/}

          <TouchableOpacity onPress={() => { setModalVisible(false); router.push('/change_password'); }}>
          <Text style={{ color: '#89CFF0', margin: 8 }}>Change Password</Text>
          </TouchableOpacity>

          <Pressable onPress={() => setModalVisible(false)}>
             <Ionicons name="close-circle-outline" size={24} color="white" />
          </Pressable>
          </BlurView>
  </View>
      </Modal>


      <Modal visible={accountModalVisible} transparent animationType="fade">
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
    <BlurView intensity={80} tint="dark" style={styles.modalBlurContainer}>
          <Text style={styles.label}>Enter Account Number</Text>

          <TextInput
            style={[styles.input, { borderColor: colors.accent, borderWidth: 1 }]} 
            value={accountInput}
            onChangeText={setAccountInput}
            placeholder="e.g. VA123456"
            placeholderTextColor={'#E1E1E1'}
            maxLength={8}
            autoCapitalize="characters"
          />

          {/* Live validation feedback */}
          {accountInput.length === 8 && !/^(V|VA|P|PA)[0-9]{6,7}$/.test(accountInput) && (
            <Text style={{ color: 'red', marginTop: 5 }}>Invalid format</Text>
          )}
          {accountInput.length === 8 && /^(V|VA|P|PA)[0-9]{6,7}$/.test(accountInput) && (
            <Text style={{ color: 'lime', marginTop: 5 }}>Valid format</Text>
          )}

          {/* Optional Save button (fallback, not required with auto-save) */}
          <TouchableOpacity
              style={[styles.buttonModal, { opacity: loading ? 0.6 : 1 }]}
              onPress={async () => {
                try {
                  setLoading(true);

                  // ✅ Save account and fetch fresh details
                  const details = await saveAccountNumber(accountInput);
                  setUserDetails(details);          // update userDetails state
                  setAccountNumber(accountInput);   // reflect in header
                  console.log("Account saved successfully");

                  // ✅ Show success toast
                  Toast.show({
                    type: "success",
                    text1: "Account Linked",
                    text2: `Account ${accountInput} saved successfully.`,
                    position: "bottom",
                  });

                  // ✅ Hide modal immediately
                  setAccountModalVisible(false);

                } catch (err) {
                  console.error("Failed to save account:", err);
                  Toast.show({
                    type: "error",
                    text1: "Save Failed",
                    text2: "Something went wrong while saving your account.",
                    position: "bottom",
                  });
                } finally {
                  setLoading(false);
                }
              }}
              disabled={loading || !/^(V|VA|P|PA)[0-9]{6,7}$/.test(accountInput)}
            >
              <Text style={styles.buttonText}>Save</Text>
            </TouchableOpacity>



          {loading && (
            <ActivityIndicator size="small" color="#d4af37" style={{ marginTop: 10 }} />
          )}

          <TouchableOpacity onPress={() => {
            setAccountModalVisible(false);
            router.push('/retrieveuseraccount');
          }}>
            <Text style={styles.dontKnowLink}>
              Don’t know your account number?
            </Text>
          </TouchableOpacity>

          <Pressable onPress={() => setAccountModalVisible(false)} style={{ marginTop: 12 }}>
            <Ionicons name="close-circle-outline" size={24} color="white" />
          </Pressable>
          </BlurView>
  </View>
      </Modal>

      {/*CHECK BALANCE MODAL*/}
      <Modal visible={checkModalVisible} transparent animationType="slide">
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <BlurView intensity={90} tint="dark" style={styles.modalBlurContainer}>
            <Text style={styles.label}>Check Balance</Text>
            <TextInput
              style={[styles.input, { borderColor: checkError ? 'red' : colors.accent, borderWidth: 1 }]}
              placeholder="Enter MSISDN (e.g. 24000000)"
              value={checkNumber}
              onChangeText={setCheckNumber}
              keyboardType="numeric"
              maxLength={8}
            />
            {checkNumber.length > 0 && !/^2\d{7}$/.test(checkNumber) && (
              <Text style={{ color: 'red', marginTop: 5 }}>Invalid number format</Text>
            )}
            <TouchableOpacity style={styles.buttonModal} onPress={checkBalance}>
              <Text style={styles.buttonText}>Check Now</Text>
            </TouchableOpacity>
            <Pressable onPress={() => setCheckModalVisible(false)} style={{ marginTop: 12 }}>
              <Ionicons name="close-circle-outline" size={24} color="white" />
            </Pressable>
          </BlurView>
        </View>
      </Modal>

{/* Search Results - separate container */}
{search.length > 0 && (
  <View
    style={{
      maxHeight: 250,        // limit vertical space
      marginTop: 6,
      backgroundColor: '#111',
      borderRadius: 6,
      padding: 4,
    }}
  >
    <ScrollView nestedScrollEnabled >
      {routes
        .filter((route) =>
          route.name.toLowerCase().includes(search.toLowerCase())
        )
        .map((route) => (
          <TouchableOpacity
            key={route.id}
            style={{
              padding: 10,
              flexDirection: 'row',
              alignItems: 'center',
              borderBottomWidth: 0.5,
              borderBottomColor: '#333',
              
            }}
            onPress={() => router.push(route.path)}
          >
            <Ionicons name={route.icon} size={20} color="#d4af37" />
            <Text style={{ marginLeft: 10, color: 'white' }}>{route.name}</Text>
          </TouchableOpacity>
        ))}
      {routes.filter((route) =>
        route.name.toLowerCase().includes(search.toLowerCase())
      ).length === 0 && (
        <Text style={{ color: 'white', padding: 10 }}>No routes found</Text>
      )}
    </ScrollView>
  </View>
)}
      {/* Scrolling Adverts */}
      <View style={styles.adScrollContainer}>
        <Image
          source={require('../assets/images/ad.jpg')}
          style={{
            height: 95,
            width: '100%',
            alignSelf: 'center',
            resizeMode: 'contain',
          }}
        />
      </View>

{/* 💳 Balances Section */}
<View style={styles.balanceBox}>
  <View
    style={{
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 12,
    }}
  >
    <Text
      style={{
        fontSize: 12,
        fontWeight: 'bold',
        color: 'white',
      }}
    >
      Active Subscriptions
    </Text>

    <TouchableOpacity
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#2a2a2a',
        paddingVertical: 6,
        paddingHorizontal: 10,
        borderRadius: 8,
      }}
      onPress={() => setManageModalVisible(true)}
    >
      <Ionicons name="settings-outline" size={16} color="#ccc" />
      <Text style={{ marginLeft: 4, color: '#ccc', fontWeight: '600' }}>
        Manage
      </Text>
    </TouchableOpacity>
  </View>


  

{/* 📱 MSISDN Selector */}
{accountNumber && numbers.length > 0 && (
  <View style={styles.msisdnContainer}>
    {numbers.map((num, index) => (
      <TouchableOpacity
        key={index}
        style={[
          styles.msisdnItem,
          selectedNumber === num && styles.msisdnSelected,
        ]}
        onPress={() => setSelectedNumber(num)}
      >
        <Ionicons
          name={selectedNumber === num ? 'radio-button-on' : 'radio-button-off'}
          size={16}
          color={selectedNumber === num ? '#d4af37' : '#888'}
        />
        <Text
          style={{
            marginLeft: 6,
            color: selectedNumber === num ? '#d4af37' : '#ccc',
            fontWeight: '600',
          }}
        >
          {num}
        </Text>
      </TouchableOpacity>
    ))}

    {/* ➕ Add Number 
    <TouchableOpacity
      style={styles.msisdnAdd}
      onPress={() => {
        setNewNumberInput('');
        setNewNumberError('');
        setNumberModalVisible(true);
      }}
    >
      <Ionicons name="add-circle-outline" size={16} color="#d4af37" />
      <Text style={{ marginLeft: 4, color: '#d4af37' }}>Add</Text>
    </TouchableOpacity>*/}

    {/* ⚙️ Manage Subscriptions */}

    <PhoneNumberManagerModal
        visible={manageModalVisible}
        numbers={numbers}
        selected={selectedNumber}
        onSelect={(tel) => {
          setSelectedNumber(tel.replaceAll("268",""));
          setManageModalVisible(false);
        }}
        onDelete={async (tel) => {
          const updated = numbers.filter((n) => n !== tel);
          setNumbers(updated);
          await AsyncStorage.setItem('savedNumbers', JSON.stringify(updated));
        
          if (selectedNumber === tel && updated.length > 0) {
            setSelectedNumber(updated[0]);
          } else if (updated.length === 0) {
            setSelectedNumber('');
          }
        }}
        
        onClose={() => setManageModalVisible(false)}
      />

  </View>
)}

  {/* Data + Check Balance Cards */}
  <View style={styles.balanceCardContainer}>
    {/* 📦 Data Card */}
    <View style={styles.balanceCardFancy}>
      <View style={styles.cardHeader}>
        <Ionicons name="wifi" size={18} color="#d4af37" />
        <Text style={styles.cardTitle}>Rate Plan</Text>
      </View>
      <Text style={styles.cardValue}>
          {dataBalance
          ? `📦 ${dataBalance.package_name.toUpperCase()
          }`
          : accountNumber
            ? 'Loading...'
            : 'Please add an account first'}

      </Text>
      <Text style={styles.cardDetail}>{getRatePlanText()}</Text>


    </View>

    {/* 🔍 Check Balance */}
    <TouchableOpacity
      style={[styles.balanceCardFancy, { backgroundColor: '#1a1a1a' }]}
      onPress={checkBalance}
    >
      <View style={styles.cardHeader}>
        <Ionicons name="search" size={18} color="#d4af37" />
        <Text style={styles.cardTitle}>Check Balance</Text>
      </View>
      <Text style={[styles.cardValue, { fontSize: 12, color: '#bbb' }]}>
        Tap to check data balance
      </Text>
    </TouchableOpacity>
  </View>
</View>


      {/* Buy or Pay and Live Chat */}

      <View style={styles.actionRow}>
      <TouchableOpacity
        style={styles.button}
        onPress={() => setModalBuyPay(true)}
      >
        <Text style={{ color: "white" }}>Buy or Pay</Text>
      </TouchableOpacity>
        <TouchableOpacity style={styles.button} onPress={()=>Linking.openURL("https://wa.me/26878092000")}>
          <Ionicons name="chatbubble-ellipses-outline" size={16} color="white" style={{ textAlign: 'center', marginRight:6}} />
          <Text style={{ color: 'white' }}>Live Chat</Text>
        </TouchableOpacity>
      </View>

        {/* Notifications Button */}
        <TouchableOpacity style={styles.button} onPress={() => router.push('/inboxscreen')}>
          <View style={{ position: 'relative', flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ position: 'relative' }}>
              <Ionicons
                name="notifications-outline"
                size={20}
                color="white"
                style={{ marginRight: 6 }}
              />
              {hasNotifications && <View style={styles.badge} />}
            </View>
            <Text style={{ color: 'white' }}>Inbox</Text>
          </View>
        </TouchableOpacity>

      {/* Services */}
      {/* Our Services */}
<View style={styles.servicesCard}>
  <View style={styles.servicesGrid}>
  <TouchableOpacity style={styles.serviceCard} onPress={() => router.push("/broad_band")} > 
      <Image source={require("../assets/icons/telecom.png")} // adjust path if needed 
      style={styles.takealotLogo} resizeMode="contain"/> 
    </TouchableOpacity>
    <TouchableOpacity style={styles.serviceCard} onPress={() => router.push("/postal")} > 
      <Image source={require("../assets/icons/eswatinipost.png")} // adjust path if needed 
      style={styles.takealotLogo} resizeMode="contain"/> 
    </TouchableOpacity>
    <TouchableOpacity style={styles.serviceCard} onPress={() => router.push("/courier")} > 
      <Image source={require("../assets/icons/phutfumani.png")} // adjust path if needed 
      style={styles.takealotLogo} resizeMode="contain"/> 
    </TouchableOpacity>
    <TouchableOpacity style={styles.serviceCard} onPress={() => router.push("/takealot")} > 
      <Image source={require("../assets/icons/takealot.png")} // adjust path if needed 
      style={styles.takealotLogo} resizeMode="contain" /> 
    </TouchableOpacity>
    <TouchableOpacity style={styles.serviceCard} onPress={() => router.push('/fault_reporting')}>

      <FontAwesome6 name="screwdriver-wrench" size={16} color="#d4af37" style={{ marginRight: 6 }}/>
        <Text style={styles.serviceText}>Faults</Text>

    </TouchableOpacity>
    <TouchableOpacity style={styles.serviceCard} onPress={() => Linking.openURL('tel:8002323')}>
 
      <MaterialCommunityIcons name="whistle" size={16} color="#d4af37" style={{ marginRight: 6 }}/>
        <Text style={styles.serviceText}>Whistle</Text>
   
    </TouchableOpacity>
  </View>
</View>


<Toast />
</ScrollView>
{/* In-progress loading modal */}
<Modal visible={loading} transparent animationType="fade">
  <View style={styles.loadingOverlay}>
    <View style={styles.loadingContainer}>
      <Text style={styles.loadingText}>Please wait...</Text>
    </View>
  </View>
</Modal>

{/* Add MSISDN modal*/}
<Modal visible={numberModalVisible} transparent animationType="slide">
  <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
    <BlurView intensity={90} tint="dark" style={styles.modalBlurContainer}>
      <Text style={styles.label}>Enter New Number</Text>

      <TextInput
        style={[styles.input, { borderColor: newNumberError ? 'red' : colors.accent, borderWidth: 1 }]}
        placeholder="e.g. 24123456"
        value={newNumberInput}
        onChangeText={(text) => {
          setNewNumberInput(text);
          if (!/^2\d{7}$/.test(text)) {
            setNewNumberError('Invalid format: must start with 2 and be 8 digits.');
          } else {
            setNewNumberError('');
          }
        }}
        keyboardType="numeric"
        maxLength={8}
      />

      {newNumberError !== '' && (
        <Text style={{ color: 'red', marginTop: 6 }}>{newNumberError}</Text>
      )}

      <TouchableOpacity
        style={[styles.buttonModal, { marginTop: 12 }]}
        onPress={async () => {
          const trimmed = newNumberInput.trim();
          if (!/^2\d{7}$/.test(trimmed)) {
            setNewNumberError('Invalid format: must start with 2 and be 8 digits.');
            return;
          }

          const updated = Array.from(new Set([trimmed, ...numbers]));
          await AsyncStorage.setItem('userTelephoneNumbers', JSON.stringify(updated));
          setNumbers(updated);
          setSelectedNumber(trimmed);
          setNumberModalVisible(false);
        }}
      >
        <Text style={styles.buttonText}>Save Number</Text>
      </TouchableOpacity>

      <Pressable onPress={() => setNumberModalVisible(false)} style={{ marginTop: 16 }}>
        <Ionicons name="close-circle-outline" size={24} color="white" />
      </Pressable>
    </BlurView>
  </View>
</Modal>
{/** Add Confirmation Modal */}
<Modal visible={confirmDeleteVisible} transparent animationType="fade">
  <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
    <BlurView intensity={80} tint="dark" style={styles.modalBlurContainer}>
      <Text style={styles.label}>Delete Number?</Text>
      <Text style={{ color: '#ccc', marginVertical: 8 }}>
        Are you sure you want to delete {numberToDelete}?
      </Text>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <TouchableOpacity
          style={[styles.buttonModal, { backgroundColor: 'tomato' }]}
          onPress={async () => {
            if (numberToDelete) {
              const filtered = numbers.filter((n) => n !== numberToDelete);
              await AsyncStorage.setItem('userTelephoneNumbers', JSON.stringify(filtered));
              setNumbers(filtered);

              // If deleted number was selected, change selected
              if (selectedNumber === numberToDelete) {
                setSelectedNumber(filtered[0] || '');
              }
            }

            setNumberToDelete(null);
            setConfirmDeleteVisible(false);
          }}
        >
          <Text style={styles.buttonText}>Yes, Delete</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.buttonModal, { backgroundColor: '#555' }]}
          onPress={() => {
            setConfirmDeleteVisible(false);
            setNumberToDelete(null);
          }}
        >
          <Text style={styles.buttonText}>Cancel</Text>
        </TouchableOpacity>
      </View>
    </BlurView>
  </View>
</Modal>
{/**Manage subscriptions Modal */}

{/* Bottom Sheet Modal */}
<Modal
        visible={modalBuyPay}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setModalBuyPay(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.bottomSheet}>
            <Text style={styles.modalTitle}>Choose an option</Text>

            <TouchableOpacity
              style={styles.optionButton}
              onPress={() => {
                setModalBuyPay(false);
                router.push("/broad_band");
              }}
            >
              <Text style={styles.optionText}>Account Payments</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.optionButton}
              onPress={() => {
                setModalBuyPay(false);
                router.push("/broad_band_packages");
              }}
            >
              <Text style={styles.optionText}>Broadband Packages</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.optionButton, { backgroundColor: "#ccc" }]}
              onPress={() => setModalBuyPay(false)}
            >
              <Text style={{ color: "#333" }}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    <FloatingMenu />


</View>
   
  );

  
}

const colors = {
  background: '#ffffff',
  card: '#fff',
  text: '#d4af37',
  accent: '#d4af37',
  danger: '#c62828',
  border: '#d4af37',
};

const styles = StyleSheet.create({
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
  bottomSheet: {
    textAlign: 'center',
    elevation: 10,
  },
  loadingText: {
    color: '#fff',
    fontSize: 16,
  },
  optionButton: {
    backgroundColor: "#d4af37",
    padding: 12,
    borderRadius: 30,
    marginTop: 10,
    alignItems: "center",
  },
  optionText: {
    color: "white",
    fontSize: 14,
  },
  label: {
    fontSize: 12,
    marginBottom: 4,
    color: '#fff',
    lineHeight: 20,
    fontWeight:'bold'
  },
  value: {
    fontWeight:'bold',
    color: '#fff',
  },
  modalBlurContainer: {
    borderRadius: 20,
    padding: 30,
    marginHorizontal: 30,
    alignItems: 'center',
    overflow: 'hidden',
    width: '80%',
    maxHeight: '80%',
  },
  
  input: {
    width: 200,
    height: 40,
    paddingHorizontal: 10,
    marginBottom: 10,
    color:'white',
    borderRadius: 20,
    marginTop: 10,
  },

  buttonContainer: {
    marginTop: 10,
    width: '100%',
    alignItems: 'stretch',
    padding: 20,
  },

// Glassmorphic Modal
modalView: {
  backgroundColor: 'rgba(0,0,0,0.5)',
  borderRadius: 20,
  padding: 30,
  margin: 40,
  alignItems: 'center',
  borderWidth: 1,
  borderColor: colors.accent,
},
takealotLogo: { width: 100, // adjust size as needed 
height: 36, },

button: {
  backgroundColor: '#d4af37',
  paddingVertical: 12,
  paddingHorizontal: 20,
  borderRadius: 30,
  alignItems: 'center',
  justifyContent: 'center',
  flexDirection: 'row', // 'row' is usually better for text + icon layout
  marginVertical: 6,
  marginHorizontal: 4,
  flex:1,
  // Removed: flex: 1 and duplicate padding/margin
},

buttonModal: {
  backgroundColor: '#d4af37',
  paddingVertical: 6,
  paddingHorizontal: 6,
  borderRadius: 30,
  alignItems: 'center',
  justifyContent: 'center',
  marginVertical: 6,
  marginHorizontal: 6,
},

dontKnowLink: {
  color:  '#87CEEB' ,
  marginTop: 10,
  textAlign: 'center',
},
 
  textStyle: {
    color: 'white',
    fontWeight: 'bold',
    textAlign: 'center',
  },
  container: {
    flex: 1,
    padding: 8,
    marginTop: 0,
  },
// Header Gradient Background
header: {
  flexDirection: 'row',
  justifyContent: 'space-between',
  marginBottom: 10,
  elevation: 6,
},
  logo: {
    color: colors.accent,
    fontWeight: 'bold',
    fontSize: 18,
    marginBottom: 8,
  },
  searchContainer: {
    flexDirection: 'row',
    backgroundColor: 'colors.card',
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    alignItems: 'center',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#000',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    overflow: 'hidden',
  },
  
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#fff',
  },
  
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'black',
    borderTopRightRadius: 6,
    borderBottomRightRadius: 6
    
  },
  userId: {
    color: colors.text,
    marginLeft: 5,
    marginRight:15
  },


  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  buttonText: {
    color: 'fff',
    textAlign:'center',
  },
  servicesCard: {
    backgroundColor: 'black',
    borderColor: 'black',
    borderWidth: 1,
    borderRadius: 6,
    padding: 12,
    marginBottom: 20,
  },
  
  servicesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginTop: 12
  
 
  },
  
  serviceCard: {
    width: '30%',
    backgroundColor: '#fff',
    borderRadius: 8,
    paddingVertical: 16,
    marginBottom: 12,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 1,
    
  },

  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },

  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  balanceRow: {
    flexDirection: 'row',
    marginTop: 12,
    gap: 10,
  },
  balanceCard: {
    flex: 1,
    backgroundColor: '#000',
    borderRadius: 8,
    padding: 10,
    borderWidth:1,
    borderColor:"#d4af37",
    elevation: 2,
  },
  
  serviceText: {
    fontWeight: 'bold',
    color: 'black',
    textAlign: 'center',
    fontSize: 12,
  },
  pickerWrapper: {
    borderWidth: 1,
    borderColor: '#d4af37',
    borderRadius: 8,
    backgroundColor: '#000',
    height: 44,
    paddingHorizontal: 4, // added
    justifyContent: 'center',
    overflow: 'hidden',    // added to prevent clipping
    flex: 0.5,
  },
  
  
  pickerStyle: {
    color: '#d4af37',
    width: '100%',
    backgroundColor: '#000',
    height: 44, // match wrapper height
    paddingHorizontal: 10,
    fontSize: 12,
    justifyContent: 'center', // added
    textAlignVertical: 'center', // added - only works on Android
  },
  
  
  fabContainer: {
    position: 'absolute',
    backdropFilter: "rgba(0,0,0,0.4)",
    bottom: 20,
    right: 20,
    zIndex: 999,
  },
  
    
    fabBlur: {
      borderRadius: 30,
      overflow: 'hidden',
      padding: 10,
      backgroundColor: 'rgba(0,0,0,0.4)', // fallback if blur fails
    },
    balanceBox: {
      marginBottom: 20,
      padding: 12,
      borderRadius: 12,
      backgroundColor: '#0a0a0a',
      elevation: 3,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.3,
      shadowRadius: 4,
    },
    
    sectionTitleBalance: {
      fontSize: 12,
      fontWeight: 'bold',
      color: '#d4af37',
      marginBottom: 8,
    },
    msisdnAdd: {
      marginTop: 8,
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'flex-start',
    },
    
    msisdnContainer: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 10,
      marginBottom: 14,
    },
    
    msisdnItem: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: '#1a1a1a',
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: '#444',
    },
    
    msisdnSelected: {
      borderColor: '#d4af37',
      backgroundColor: '#222',
    },
    
    balanceCardContainer: {
      flexDirection: 'row',
      gap: 12,
      justifyContent: 'space-between',
    },
    
    balanceCardFancy: {
      flex: 1,
      backgroundColor: '#111',
      borderRadius: 12,
      padding: 12,
      borderWidth: 1,
      borderColor: '#333',
      shadowColor: '#000',
      shadowOpacity: 0.2,
      shadowOffset: { width: 0, height: 2 },
      shadowRadius: 4,
      elevation: 4,
    },
    
    cardHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 8,
    },
    
    cardTitle: {
      marginLeft: 6,
      fontWeight: 'bold',
      fontSize: 12,
      color: '#fff',
    },
    
    cardValue: {
      fontSize: 16,
      color: '#d4af37',
      marginBottom: 4,
    },
    
    cardDetail: {
      color: '#bbb',
      fontSize: 13,
    },
    
    cardFooter: {
      color: '#888',
      fontSize: 12,
      marginTop: 6,
    },
    modalOverlay: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      textAlign:'center',
      backgroundColor: 'rgba(0, 0, 0, 0.7)',
    },
    modalContent: {
      backgroundColor: '#1a1a1a',
      width: '90%',
      borderRadius: 12,
      padding: 20,
      maxHeight: '80%',
    },
    modalTitle: {
      color: 'white',
      fontSize: 14,
      fontWeight: 'bold',
      textAlign: 'center',
      marginBottom: 10,
    },
    modalHint: {
      color: '#aaa',
      fontSize: 13,
      marginBottom: 10,
      fontStyle: 'italic',
    },
    modalItem: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      backgroundColor: '#2a2a2a',
      padding: 12,
      borderRadius: 8,
    },
    modalItemText: {
      color: 'white',
    },
    deleteButton: {
      backgroundColor: 'tomato',
      justifyContent: 'center',
      alignItems: 'center',
      width: 80,
      borderRadius: 8,
      marginLeft: 4,
    },
    closeButton: {
      marginTop: 20,
      alignSelf: 'center',
      backgroundColor: '#d4af37',
      paddingVertical: 10,
      paddingHorizontal: 20,
      borderRadius: 8,
    },
    
    adScrollContainer: {
      paddingBottom: 10,
     
  
    },
    
    adImage: {
      height: 95,
      width: 400,
      borderRadius: 0,
    },
    
    badge: {
      position: 'absolute',
      top: -3,
      right: -3,
      backgroundColor: 'red',
      borderRadius: 8,
      width: 10,
      height: 10,
      borderWidth: 1,
      borderColor: 'white', // gives a nice border around badge
    },
    
    
});
