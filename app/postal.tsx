import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Modal,
  Alert,
  ScrollView,
  Dimensions,
  Platform,
  BackHandler,
  Image,
} from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useFocusEffect } from "@react-navigation/native";
import { router } from "expo-router";
import { handlePaymentSubmit } from "@/utils/paymentHandler"; 
export default function InsurancePremium() {
  const [policyNumber, setPolicyNumber] = useState("");
  const [policyData, setPolicyData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [paymentVisible, setPaymentVisible] = useState(false);
  const [checkoutVisible, setCheckoutVisible] = useState(false);
  const [momoNumber, setMomoNumber] = useState("");
  const [selectedMethod, setSelectedMethod] = useState("momo");

  // --- PAYMENT METHODS ---
  const paymentMethods = [
    { id: "momo", active:true, name: "MoMo", requires: ["amount", "momoNumber", "telephoneNumber"], icon: require("../assets/icons/momo.png") },
    { id: "unayo",active:false, name: "Unayo", requires: ["voucher", "pin", "amount"], icon: require("../assets/icons/unayo.png") },
    { id: "epocket",active:false, name: "ePocket", requires: ["voucher", "pin", "amount"], icon: require("../assets/icons/epocket.jpg") },
    { id: "emali",active:false, name: "e-Mali", requires: ["amount"], icon: require("../assets/icons/emali.jpg") },
  ];


  const fetchPolicyDetails = async () => {
    if (!policyNumber) {
      Alert.alert("Missing Field", "Please enter your policy number.");
      return;
    }

    try {
      setLoading(true);
      const res = await fetch("https://mr-elimis.serv00.net/mobile-api.php", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          endpoint: "/api/policy-details", 
          data: {
            policyNumber,        
            id:"eptc1250",  
          },
        }),
      });
      
      const data = await res.json();

      if (data?.customerName) {
        setPolicyData(data);
        setPaymentVisible(true);
      } else {
        Alert.alert("Not Found", "No policy found for this number.");
      }
    } catch (err) {
      Alert.alert("Error", "Unable to fetch policy details. Try again later.");
    } finally {
      setLoading(false);
    }
  };

  const handlePayment = async () => {
    if (!momoNumber || momoNumber.length !== 8 || !momoNumber.startsWith("7")) {
      Alert.alert("Invalid MoMo", "MoMo number must be 8 digits starting with 7.");
      return;
    }
  
    setLoading(true); // ✅ start loading
    try {
      await handlePaymentSubmit({
        amount: policyData.premium.toString(),
        paymentType: "policy",
        selectedMethod: { id: "momo", name: "MoMo", requires: [] },
        setLoading, // ✅ allow payment handler to toggle loading
        formData: { momoNumber, policyNumber },
        onSuccess: (ref) => {
          setPaymentVisible(false); // ✅ close payment modal
          setCheckoutVisible(true); // ✅ show success modal
          setTimeout(() => setCheckoutVisible(false), 3000);
        },
        onError: (msg) => Alert.alert("Payment Failed", msg),
      });
    } finally {
      setLoading(false); // ✅ ensure loading stops if error occurs
    }
  };
  

  useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        if (router.canGoBack()) {
          router.back();
          return true;
        }
        return false;
      };
      const sub = BackHandler.addEventListener("hardwareBackPress", onBackPress);
      return () => sub.remove();
    }, [router])
  );
  const { height } = Dimensions.get('window');
  const isTablet = height > 800; // Simple heuristic for tablets
  return (
    <ScrollView style={styles.container}>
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
          <Text style={styles.appBarTitle}>Insurance Premium</Text>
        </View>
      </View>

      <View style={styles.form}>
        <Text style={styles.label}>Policy Number</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter Policy Number"
          value={policyNumber}
          onChangeText={setPolicyNumber}
        />

        <TouchableOpacity
          style={[styles.submitButton, { opacity: loading ? 0.7 : 1 }]}
          disabled={loading}
          onPress={fetchPolicyDetails}
        >
          <Text style={styles.submitText}>
            {loading ? "Checking..." : "Continue"}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Payment Modal */}
      <Modal visible={paymentVisible} transparent animationType="slide">
        <View style={styles.overlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Confirm Your Details</Text>
            <Text>Name: {policyData?.customerName}</Text>
            <Text>Policy: {policyData?.policyNumber}</Text>
            <Text>Premium: E{policyData?.premium}</Text>

            <Text style={[styles.label, { marginTop: 10 }]}>Select Payment Method</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {paymentMethods.map((m) => (
                <TouchableOpacity
                  key={m.id}
                  style={[styles.methodCard, !m.active && { opacity: 0.4 }]}
                  onPress={() => {
                    if (!m.active) return Alert.alert("Unavailable", "Only MoMo is available for now.");
                    setSelectedMethod(m.id);
                  }}
                >
                  <Image source={m.icon} style={{ width: 40, height: 40 }} resizeMode="contain" />
                  <Text>{m.name}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {selectedMethod === "momo" && (
              <TextInput
                style={styles.input}
                placeholder="Enter MoMo Number"
                value={momoNumber}
                onChangeText={setMomoNumber}
                keyboardType="numeric"
              />
            )}

            <TouchableOpacity
              style={[styles.submitButton, { opacity: loading ? 0.6 : 1 }]}
              disabled={loading}
              onPress={handlePayment}
            >
              <Text style={styles.submitText}>
                {loading ? "Processing..." : `Pay E${policyData?.premium}`}
              </Text>
            </TouchableOpacity>


            <TouchableOpacity
              style={[styles.submitButton, { backgroundColor: "#999" }]}
              onPress={() => setPaymentVisible(false)}
            >
              <Text style={styles.submitText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Success Modal */}
      <Modal visible={checkoutVisible} transparent animationType="fade">
        <View style={styles.overlay}>
          <View style={styles.successBox}>
            <Ionicons name="checkmark-circle-outline" size={64} color="#4BB543" />
            <Text style={{ fontSize: 18, fontWeight: "bold", marginVertical: 10 }}>
              Payment Successful
            </Text>
            <Text>Thank you for your payment!</Text>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: "#fff" },
  appBar: { flexDirection: "row", alignItems: "center", marginBottom: 20 },
  appBarTitle: { fontSize: 20, fontWeight: "bold", marginLeft: 10 },
  form: { marginTop: 20 },
  label: { fontSize: 14, fontWeight: "600", color: "#333", marginBottom: 5 },
  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  submitButton: {
    backgroundColor: "#000",
    paddingVertical: 14,
    marginBottom:8,
    borderRadius: 8,
    alignItems: "center",
  },
  submitText: { color: "#fff", fontWeight: "600" },
  overlay: {
    flex: 1,
    backgroundColor: "#000000aa",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalContent: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 20,
    width: "100%",
  },
  modalTitle: { fontSize: 18, fontWeight: "bold", marginBottom: 10 },
  methodCard: {
    alignItems: "center",
    padding: 10,
    margin: 6,
    borderRadius: 10,
    backgroundColor: "#f4f4f4",
    width: 90,
  },
  successBox: {
    backgroundColor: "white",
    padding: 30,
    borderRadius: 12,
    alignItems: "center",
  },
});
