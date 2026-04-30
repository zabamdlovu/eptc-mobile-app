import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  FlatList,
  TextInput,
  Image,
  BackHandler,
  Dimensions,
  Platform,
  Alert,
  ScrollView,
  KeyboardAvoidingView
} from "react-native";
import React, { useState, useCallback } from "react";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useFocusEffect } from "@react-navigation/native";
import { router } from "expo-router";
import * as Contacts from "expo-contacts";
import { handlePaymentSubmit } from "../utils/paymentHandler";
import { Package, normalizePackages } from "../utils/packages";
import { paymentMethods, type PaymentMethod } from "../utils/paymentMethods";
import { BlurView } from "expo-blur";

export default function BroadbandPackages(): JSX.Element {
  const id = "eptc1250";

  // --- STATE ---
  const [paymentVisible, setPaymentVisible] = useState(false);
  const [checkoutVisible, setCheckoutVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [paymentReference, setPaymentReference] = useState<string | null>(null);
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod | null>(null);
  //Package fetch state
  const [packages, setPackages] = useState<Package[]>([]);
  const [pkgLoading, setPkgLoading] = useState(true);
  
  const [contactsVisible, setContactsVisible] = useState(false);
  const [contactsList, setContactsList] = useState<any[]>([]);
  const [retryData, setRetryData] = useState<{ telephone: string; id: string } | null>(null);
  const [contactTarget, setContactTarget] = useState<"telephoneNumber" | "momoNumber" | null>(null);
  const [telephone, setTelephone] = useState("");

  const [searchQuery, setSearchQuery] = useState("");
  const filteredContacts = contactsList.filter((c) =>
    c.name?.toLowerCase().includes(searchQuery.toLowerCase())
  );


  // --- PHONE NUMBER SANITIZER ---
  const sanitizePhoneNumber = (raw: string) => {
    if (!raw) return "";
    let cleaned = raw.replace(/\D/g, "").replace(/\u200E/g, "");
    if (cleaned.startsWith("268")) cleaned = cleaned.slice(3);
    if (cleaned.startsWith("0")) cleaned = cleaned.slice(1);
    if (cleaned.length > 8) cleaned = cleaned.slice(-8);
    return cleaned;
  };

  interface PackageItem {
    name: string;
    packageId: number;
    price: number;
    qty: number;
  }
  
  interface FormData {
    telephoneNumber?: string;
    momoNumber?: string;
    voucher?: string;
    pin?: string;
    packages: PackageItem[];
  }
  
  const [formData, setFormData] = useState<FormData>({
    telephoneNumber: "",
    momoNumber: "",
    voucher: "",
    pin: "",
    packages: [],
  });
  



  // --- PAYMENT HANDLER ---
  const handlePaymentConfirm = async () => {
    if (!selectedMethod) {
      Alert.alert("No Payment Method", "Please select a payment method.");
      return;
    }

    // Validate required fields based on payment method
    const required = selectedMethod.requires;
    
    if (required.includes('telephoneNumber') && !formData.telephoneNumber) {
      Alert.alert("Validation Error", "Please enter your telephone number.");
      return;
    }
    
    if (required.includes('momoNumber') && !formData.momoNumber) {
      Alert.alert("Validation Error", "Please enter your MoMo number.");
      return;
    }
    
    if (required.includes('voucher') && !formData.voucher) {
      Alert.alert("Validation Error", "Please enter your voucher number.");
      return;
    }
    
    if (required.includes('pin') && !formData.pin) {
      Alert.alert("Validation Error", "Please enter your PIN.");
      return;
    }
  
    await handlePaymentSubmit({
      amount: String(formData.packages?.[0]?.price ?? "0"),
      paymentType: "dataPackage",
      selectedMethod,
      setLoading,
      formData,
      onSuccess: (ref?: string | null) => {
        setPaymentReference(ref ?? "");
        setPaymentVisible(false);
        setCheckoutVisible(true);
        setTimeout(() => setCheckoutVisible(false), 3000);
        
        // Clear form after success
        setFormData({
          telephoneNumber: "",
          momoNumber: "",
          voucher: "",
          pin: "",
          packages: [],
        });
        setSelectedMethod(null);
      },
      onError: (msg?: string) => Alert.alert("Payment Failed", msg || "Something went wrong."),
    });
  };
  

  // --- ACCOUNT CHECK ---
  const handleConfirmWithAccountCheck = () => {
    const tel = formData.telephoneNumber;
    if (!tel) {
      Alert.alert("Missing Number", "Please enter a telephone number first.");
      return;
    }
    retrieveAndConfirmUser(tel, id);
  };

  const retrieveAndConfirmUser = async (tel: string, id: string) => {
    try {
      setLoading(true);
      const response = await fetch("https://mr-elimis.serv00.net/mobile-api.php", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ endpoint: "/api/user-ocs-details", data: { telephone: tel, id } }),
      });
      const data = await response.json();
      if (data?.accountNumber && data?.fullName) {
        Alert.alert(
          "Confirm",
          `Is this you?\n\nName: ${data.fullName}\nAccount: ${data.accountNumber}`,
          [{ text: "No", style: "cancel" }, { text: "Yes", onPress: () => handlePaymentConfirm() }]
        );
      } else {
        setRetryData({ telephone: tel, id });
        Alert.alert("User Not Found", "No account matches this number.");
      }
    } catch {
      setRetryData({ telephone: tel, id });
      Alert.alert("Request Failed", "Check your internet connection or try again.");
    } finally {
      setLoading(false);
    }
  };

  // --- CONTACT PICKER ---
  const handlePickContact = async () => {
    const { status } = await Contacts.requestPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission denied", "Cannot access contacts");
      return;
    }
    const { data } = await Contacts.getContactsAsync({ fields: [Contacts.Fields.PhoneNumbers] });
    const filtered = data.filter((c) => c.phoneNumbers?.length);
    setContactsList(filtered);
    setContactsVisible(true);
  };

  const selectContact = (number: string) => {
    const cleaned = sanitizePhoneNumber(number);
    if (cleaned.length === 8 && contactTarget) {
      setFormData((prev) => ({ ...prev, [contactTarget]: cleaned }));
      setContactsVisible(false);
      setContactTarget(null);
    } else {
      Alert.alert("Invalid Number", "Picked number is not 8 digits long");
    }
  };

  // --- BACK HANDLER ---
  useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        if (router.canGoBack()) {
          router.back();
          return true;
        }
        return false;
      };
      const subscription = BackHandler.addEventListener("hardwareBackPress", onBackPress);
      return () => subscription.remove();
    }, [router])
  );

  React.useEffect(() => {
    const fetchPackages = async () => {
      try {
        const res = await fetch("https://mr-elimis.serv00.net/packages.json");
        const json = await res.json();
  
        const list = Array.isArray(json) ? json : json.bundles;
        console.log('Package Listing: ', json);
        if (!Array.isArray(list)) {
          console.log("Invalid JSON format:", json);
          return;
        }
  
        setPackages(normalizePackages(list));
      } catch (err) {
        console.error("Failed to fetch packages:", err);
        Alert.alert("Error", "Unable to load broadband packages.");
      }
       
       finally {
        setPkgLoading(false);
      }
    };
  
    fetchPackages();
  }, []);

  
  const { height } = Dimensions.get("window");
  const isTablet = height > 800;

  // --- PACKAGE FILTERS ---
  const popularPackages = packages.filter((p) => p.category === "popular");
  const homeFibre = packages.filter((p) => p.category === "home");
  const business = packages.filter((p) => p.category === "business");

  return (
    <View style={styles.container}>
      {pkgLoading && (
        <Text style={{ textAlign: "center", marginTop: 20 }}>
          Loading packages...
        </Text>
      )}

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
          <Text style={styles.appBarTitle}>Broadband Packages</Text>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        <Text style={styles.description}>
          Choose the perfect internet plan for your home or business.
        </Text>

        {/* POPULAR PACKAGES */}
        <Text style={styles.sectionTitle}>🔥 Popular Packages</Text>
        <FlatList
          data={popularPackages}
          keyExtractor={(item) => item.packageId.toString()}
          numColumns={2}
          scrollEnabled={false}
          columnWrapperStyle={{ justifyContent: "space-between" }}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <Ionicons name={item.icon} size={60} color="#d4af37" style={{ marginBottom: 10, alignSelf: "center" }} />
              <Text style={styles.pkgTitle}>{item.name}</Text>
              <Text style={styles.speed}>{item.speed}</Text>
              <Text style={styles.price}>E{item.price.toFixed(2)}/month</Text>
              <TouchableOpacity
                style={styles.addButton}
                onPress={() => {
                  setFormData({
                    telephoneNumber: "",
                    momoNumber: "",
                    voucher: "",
                    pin: "",
                    packages: [{ packageId: item.packageId, name: item.name, price: item.price, qty: 1 }],
                  });
                  setSelectedMethod(null);
                  setPaymentVisible(true);
                }}
              >
                <Text style={styles.addButtonText}>Buy Now</Text>
              </TouchableOpacity>
            </View>
          )}
        />

        {/* HOME FIBRE */}
        <Text style={styles.sectionTitle}>🏠 Home Fibre Plans</Text>
        <FlatList
          data={homeFibre}
          keyExtractor={(item) => item.packageId.toString()}
          numColumns={2}
          scrollEnabled={false}
          columnWrapperStyle={{ justifyContent: "space-between" }}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <Ionicons name={item.icon} size={60} color="#fff" style={{ marginBottom: 10, alignSelf: "center" }} />
              <Text style={styles.pkgTitle}>{item.name}</Text>
              <Text style={styles.speed}>{item.speed}</Text>
              <Text style={styles.price}>E{item.price.toFixed(2)}/month</Text>
              <TouchableOpacity
                style={styles.addButton}
                onPress={() => {
                  setFormData({
                    telephoneNumber: "",
                    momoNumber: "",
                    voucher: "",
                    pin: "",
                    packages: [{ packageId: item.packageId, name: item.name, price: item.price, qty: 1 }],
                  });
                  setSelectedMethod(null);
                  setPaymentVisible(true);
                }}
              >
                <Text style={styles.addButtonText}>Buy Now</Text>
              </TouchableOpacity>
            </View>
          )}
        />

        {/* BUSINESS SOLUTIONS */}
        <Text style={styles.sectionTitle}>💼 Business Solutions</Text>
        <FlatList
          data={business}
          keyExtractor={(item) => item.packageId.toString()}
          numColumns={2}
          scrollEnabled={false}
          columnWrapperStyle={{ justifyContent: "space-between" }}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <Ionicons name={item.icon} size={60} color="#74a4d2" style={{ marginBottom: 10, alignSelf: "center" }} />
              <Text style={styles.pkgTitle}>{item.name}</Text>
              <Text style={styles.speed}>{item.speed}</Text>
              <Text style={styles.price}>E{item.price.toFixed(2)}/month</Text>
              <TouchableOpacity
                style={styles.addButton}
                onPress={() => {
                  setFormData({
                    telephoneNumber: "",
                    momoNumber: "",
                    voucher: "",
                    pin: "",
                    packages: [{ packageId: item.packageId, name: item.name, price: item.price, qty: 1 }],
                  });
                  setSelectedMethod(null);
                  setPaymentVisible(true);
                }}
              >
                <Text style={styles.addButtonText}>Buy Now</Text>
              </TouchableOpacity>
            </View>
          )}
        />

        <View style={{ height: 120 }} />
      </ScrollView>

      {/* Payment Modal */}
      <Modal visible={paymentVisible} animationType="slide" transparent>
        <View style={styles.modalContainer}>
          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            style={{ flex: 1 }}
          >
            <ScrollView
              contentContainerStyle={{ flexGrow: 1, justifyContent: "center" }}
              keyboardShouldPersistTaps="handled"
            >
              <View style={styles.paymentModal}>
                <Text style={styles.cartTitle}>Select Payment Method</Text>

                {/* Payment methods list */}
                <FlatList
                  data={paymentMethods}
                  keyExtractor={(item) => item.id}
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  renderItem={({ item }) => {
                    const isActive = item.active;
                    return (
                      <TouchableOpacity
                        style={[
                          styles.methodCard,
                          selectedMethod?.id === item.id && styles.methodSelected,
                          !isActive && { opacity: 0.4 },
                        ]}
                        onPress={() => {
                          if (!isActive) {
                            Alert.alert(
                              "Not Available",
                              `${item.name} is not available right now.`
                            );
                            return;
                          }
                          setSelectedMethod(item);
                          setFormData((prev) => ({
                            ...prev,
                            telephoneNumber: "",
                            momoNumber: "",
                            voucher: "",
                            pin: "",
                          }));
                        }}
                        disabled={!isActive}
                      >
                        <Image
                          source={item.icon}
                          style={{ width: 50, height: 50, marginBottom: 6 }}
                          resizeMode="contain"
                        />
                        <Text style={{ fontSize: 12, textAlign: 'center' }}>{item.name}</Text>
                        {!isActive && (
                          <View style={styles.comingSoonBadge}>
                            <Text style={styles.comingSoonText}>Soon</Text>
                          </View>
                        )}
                      </TouchableOpacity>
                    );
                  }}
                />

                {selectedMethod && (
                  <View style={{ marginTop: 20 }}>
                    <Text
                      style={{
                        fontWeight: "600",
                        fontSize: 16,
                        marginBottom: 10,
                        textAlign: "center",
                      }}
                    >
                      {formData.packages?.[0]?.name || "Selected Package"}
                    </Text>

                    {/* Common inputs */}
                    {selectedMethod.requires.includes('telephoneNumber') && (
                      <View
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          marginBottom: 10,
                        }}
                      >
                        <TextInput
                          style={[styles.input, { flex: 1 }]}
                          placeholder="Enter Telephone Number"
                          keyboardType="phone-pad"
                          value={formData.telephoneNumber || ""}
                          onChangeText={(val) => {
                            const cleaned = sanitizePhoneNumber(val);
                            setFormData((prev) => ({ ...prev, telephoneNumber: cleaned }));
                          }}
                        />
                        <TouchableOpacity
                          onPress={() => {
                            setContactTarget("telephoneNumber");
                            handlePickContact();
                          }}
                          style={{ marginLeft: 8 }}
                        >
                          <Ionicons name="person-circle-outline" size={30} color="#444" />
                        </TouchableOpacity>
                      </View>
                    )}

                    {selectedMethod.requires.includes('momoNumber') && (
                      <View
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          marginBottom: 10,
                        }}
                      >
                        <TextInput
                          style={[styles.input, { flex: 1 }]}
                          placeholder="Enter MoMo Number"
                          keyboardType="phone-pad"
                          value={formData.momoNumber || ""}
                          onChangeText={(val) => {
                            const cleaned = sanitizePhoneNumber(val);
                            setFormData((prev) => ({ ...prev, momoNumber: cleaned }));
                          }}
                        />
                        <TouchableOpacity
                          onPress={() => {
                            setContactTarget("momoNumber");
                            handlePickContact();
                          }}
                          style={{ marginLeft: 8 }}
                        >
                          <Ionicons name="person-circle-outline" size={30} color="#444" />
                        </TouchableOpacity>
                      </View>
                    )}

                    {selectedMethod.requires.includes("voucher") && (
                      <TextInput
                        style={styles.input}
                        placeholder="Enter Voucher Number"
                        keyboardType="numeric"
                        value={formData.voucher || ""}
                        onChangeText={(val) =>
                          setFormData((prev) => ({ ...prev, voucher: val }))
                        }
                      />
                    )}

                    {selectedMethod.requires.includes("pin") && (
                      <TextInput
                        style={styles.input}
                        placeholder="Enter PIN"
                        keyboardType="numeric"
                        secureTextEntry
                        value={formData.pin || ""}
                        onChangeText={(val) =>
                          setFormData((prev) => ({ ...prev, pin: val }))
                        }
                      />
                    )}

                    {selectedMethod.requires.includes("amount") && (
                      <View>
                        <Text style={{ fontSize: 12, color: '#666', marginTop: 10, marginBottom: 4 }}>Amount</Text>
                        <TextInput
                          style={[styles.input, { backgroundColor: "#eee", marginTop: 0 }]}
                          value={
                            formData.packages?.[0]?.price
                              ? `E${formData.packages[0].price.toFixed(2)}`
                              : ""
                          }
                          editable={false}
                        />
                      </View>
                    )}
                  </View>
                )}

                <View style={styles.cartFooter}>
                  <TouchableOpacity
                    style={[styles.addButton, { backgroundColor: "#1f1f1f" }]}
                    disabled={!selectedMethod || loading}
                    onPress={handleConfirmWithAccountCheck}
                  >
                    <Text style={styles.addButtonText}>
                      {loading ? "Processing..." : "Confirm Payment"}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.addButton, { backgroundColor: "#999" }]}
                    onPress={() => {
                      setPaymentVisible(false);
                      setSelectedMethod(null);
                    }}
                  >
                    <Text style={styles.addButtonText}>Cancel</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </ScrollView>
          </KeyboardAvoidingView>
        </View>
      </Modal>

      {/* Contacts Modal */}
      <Modal visible={contactsVisible} animationType="slide" transparent>
        <BlurView intensity={100} tint="dark" style={styles.modalWrapper}>
          <View style={[styles.modalContent, { maxHeight: "80%" }]}>
            <Text style={[styles.modalHeader, { marginBottom: 10 }]}>Select a Contact</Text>

            <TextInput
              style={[styles.input, { marginBottom: 8, color: '#fff', backgroundColor: 'rgba(255,255,255,0.1)' }]}
              placeholder="Search contacts..."
              placeholderTextColor="#aaa"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />

            <ScrollView keyboardShouldPersistTaps="handled">
              {filteredContacts.map((contact, index) => (
                <TouchableOpacity
                  key={index}
                  style={{
                    paddingVertical: 10,
                    borderBottomColor: "#ccc",
                    borderBottomWidth: 1,
                  }}
                  onPress={() => {
                    const firstPhone = contact.phoneNumbers?.[0]?.number;
                    if (!firstPhone) {
                      Alert.alert("Invalid Number", "No phone number found for this contact.");
                      return;
                    }

                    const phone = sanitizePhoneNumber(firstPhone);
                    if (phone.length === 8) {
                      if (contactTarget) {
                        setFormData((prev) => ({ ...prev, [contactTarget]: phone }));
                      }
                      setContactsVisible(false);
                      setContactTarget(null);
                      setSearchQuery("");
                    } else {
                      Alert.alert("Invalid Number", "Selected number must be 8 digits long.");
                    }
                  }}
                >
                  <Text style={{ color: "#fff" }}>
                    {contact.name} - {contact.phoneNumbers?.[0]?.number}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <TouchableOpacity onPress={() => {
              setContactsVisible(false);
              setSearchQuery("");
            }}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </BlurView>
      </Modal>

      {/* Success Modal */}
      <Modal visible={checkoutVisible} animationType="fade" transparent>
        <View style={styles.overlay}>
          <View style={styles.confirmationModal}>
            <Ionicons
              name="checkmark-circle-outline"
              size={64}
              color="#4BB543"
            />
            <Text style={{ fontSize: 18, fontWeight: "bold", marginVertical: 10 }}>
              Payment Successful
            </Text>
            <Text style={{ fontSize: 14, color: "#555" }}>
              Thank you for your purchase!
            </Text>
            {paymentReference && (
              <Text style={{ fontSize: 12, color: "#777", marginTop: 8 }}>
                Reference: {paymentReference}
              </Text>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: "#fff" },
  description: { fontSize: 14, color: "#000", marginBottom: 20 },
  card: {
    backgroundColor: "#000",
    width: "48%",
    borderRadius: 8,
    padding: 10,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  pkgTitle: {
    fontWeight: "bold",
    fontSize: 14,
    color: "#fff",
    marginBottom: 4,
    textAlign: "center",
  },
  speed: { fontSize: 12, marginBottom: 4, color: "#aaa", textAlign: "center" },
  price: { fontSize: 12, marginBottom: 10, color: "#d4af37", textAlign: "center" },
  addButton: {
    backgroundColor: "#d4af37",
    paddingVertical: 8,
    borderRadius: 6,
    alignItems: "center",
    margin: 4,
  },
  addButtonText: { color: "#fff", fontWeight: "bold" },
  cartIcon: {
    position: "absolute",
    bottom: 30,
    right: 20,
    backgroundColor: "#000",
    padding: 12,
    borderRadius: 30,
    elevation: 5,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "bold",
    marginVertical: 10,
    color: "#333",
  },
  cartBadge: {
    position: "absolute",
    top: -5,
    right: -5,
    backgroundColor: "#d62828",
    borderRadius: 10,
    paddingHorizontal: 6,
  },
  cartCount: { color: "white", fontSize: 12, fontWeight: "bold" },
  modalContainer: {
    flex: 1,
    backgroundColor: "#000000aa",
    justifyContent: "center",
    paddingHorizontal: 20,
  },
  cartModal: {
    backgroundColor: "white",
    borderRadius: 12,
    padding: 20,
    maxHeight: "80%",
  },
  cartTitle: { fontSize: 18, fontWeight: "bold", marginBottom: 16 },
  cartItem: { flexDirection: "row", alignItems: "center", marginBottom: 10 },
  qtyControl: { flexDirection: "row", alignItems: "center", marginHorizontal: 8 },
  qtyBtn: { fontSize: 20, fontWeight: "bold", color: "#333" },
  cartFooter: { marginTop: 20 },
  totalText: { fontWeight: "bold", marginBottom: 10 },
  paymentModal: {
    backgroundColor: "white",
    borderRadius: 12,
    padding: 20,
    maxHeight: "80%",
  },
  methodCard: {
    backgroundColor: "#f4f4f4",
    borderRadius: 10,
    padding: 12,
    marginRight: 10,
    alignItems: "center",
    width: 100,
    position: 'relative',
  },
  methodSelected: { borderWidth: 2, borderColor: "#d4af37" },
  comingSoonBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: '#d4af37',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  comingSoonText: {
    color: '#000',
    fontSize: 9,
    fontWeight: 'bold',
  },
  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 6,
    padding: 10,
    marginTop: 10,
  },
  overlay: {
    flex: 1,
    backgroundColor: "#000000aa",
    justifyContent: "center",
    alignItems: "center",
  },
  confirmationModal: {
    backgroundColor: "white",
    padding: 30,
    borderRadius: 12,
    alignItems: "center",
  },
  appBar: { flexDirection: "row", alignItems: "center", marginBottom: 10 },
  appBarTitle: { marginLeft: 10, fontSize: 18, fontWeight: "bold" },
  contactItem: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#ddd",
  },
  phoneOption: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 6,
  },
  modalWrapper: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.4)",
    paddingHorizontal: 20,
  },
  modalContent: {
    backgroundColor: "rgba(30, 30, 30, 0.9)",
    borderRadius: 12,
    padding: 20,
    width: "100%",
  },
  modalHeader: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#fff",
    textAlign: "center",
  },
  cancelText: {
    color: "#d4af37",
    fontSize: 16,
    textAlign: "center",
    marginTop: 12,
  },
});