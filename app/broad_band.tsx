import React, { useState, useCallback, useEffect } from 'react';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { BackHandler } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useLocalSearchParams } from 'expo-router';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Modal,
  TextInput,
  TouchableOpacity,
  Alert,
  Image,
  Platform,
  ImageSourcePropType,
  Dimensions
} from 'react-native';
import { BlurView } from 'expo-blur';
import { addNotification } from '../utils/notifications';
import SuccessModal from '../components/modals/SuccessModal';
import { handlePaymentSubmit } from "@/utils/paymentHandler";
import { paymentMethods, PaymentMethod } from "@/utils/paymentMethods";

type PaymentOption = {
  label: string;
  image: ImageSourcePropType;
  id: string;
  active: boolean;
  requires: string[];
};

export default function broad_band(): JSX.Element {
  const [paymentMethodModalVisible, setPaymentMethodModalVisible] = useState(false);
  const [paymentDetailsModalVisible, setPaymentDetailsModalVisible] = useState(false);
  const [accountNumber, setAccountNumber] = useState('');
  const [telephoneNumber, setTelephoneNumber] = useState('');
  const [cellNumber, setCellNumber] = useState('');
  const [amount, setAmount] = useState('');
  const [voucherNumber, setVoucherNumber] = useState('');
  const [pin, setPin] = useState('');
  const [selectedPayment, setSelectedPayment] = useState<PaymentMethod | null>(null);
  const [loading, setLoading] = useState(false);
  const [successModalVisible, setSuccessModalVisible] = useState(false);
  const [paymentReference, setPaymentReference] = useState<string | undefined>(undefined);
  
  const { fromGuest } = useLocalSearchParams();
  const id = "eptc1250";
  
  const isValidTelephone = (num: string) => /^2\d{7}$/.test(num);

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
      return () => backHandler.remove();
    }, [])
  );

  const handleRetrieveAccount = async (tel: string) => {
    if (!isValidTelephone(tel)) {
      Alert.alert("Invalid Number", "Telephone must start with 2 and be 8 digits.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("https://mr-elimis.serv00.net/mobile-api.php", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          endpoint: "/api/user-ocs-details",
          data: { telephone: tel, id },
        }),
      });

      const data = await response.json();

      if (data?.accountNumber && data?.fullName) {
        Alert.alert(
          "Confirm Account",
          `Name: ${data.fullName}\nAccount: ${data.accountNumber}\n\nIs this you?`,
          [
            { text: "No", style: "cancel" },
            {
              text: "Yes",
              onPress: () => {
                setAccountNumber(data.accountNumber);
              },
            },
          ]
        );
      } else {
        Alert.alert("Not Found", "No account matches this telephone number.");
      }
    } catch (error) {
      console.error(error);
      Alert.alert("Error", "Failed to retrieve account. Try again.");
    } finally {
      setLoading(false);
    }
  };

  const handlePaymentMethodSelect = (method: PaymentMethod) => {
    if (!method.active) {
      Alert.alert("Unavailable", `${method.name} is not available right now.`);
      return;
    }
    setSelectedPayment(method);
    setPaymentMethodModalVisible(false);
    setPaymentDetailsModalVisible(true);
    
    // Clear form fields
    setVoucherNumber('');
    setPin('');
    setCellNumber('');
  };

  const handlePaymentSubmitWrapper = async () => {

  console.log("=== Payment Submission Debug ===");
  console.log("Selected Payment:", selectedPayment?.id);
  console.log("Amount value:", amount);
  console.log("Amount type:", typeof amount);
  console.log("Amount as float:", parseFloat(amount));
  console.log("Telephone Number:", telephoneNumber);
  console.log("Account Number:", accountNumber);
  console.log("Cell Number:", cellNumber);
  console.log("================================");

    if (!selectedPayment) {
      Alert.alert("Error", "No payment method selected.");
      return;
    }

// Validate required fields based on payment method
const required = selectedPayment.requires;

// Validate amount if required by payment method
if (required.includes('amount') && (!amount || amount.trim() === '' || parseFloat(amount) <= 0)) {
  Alert.alert("Validation Error", "Please enter a valid amount.");
  return;
}

    
    if (required.includes('telephoneNumber') && !telephoneNumber) {
      Alert.alert("Validation Error", "Please enter your telephone number.");
      return;
    }
    
    if (!accountNumber) {
      Alert.alert("Validation Error", "Please retrieve your account number.");
      return;
    }
    
    if (required.includes('momoNumber') && !cellNumber) {
      Alert.alert("Validation Error", "Please enter your MoMo number.");
      return;
    }
    
    if (required.includes('voucher') && !voucherNumber) {
      Alert.alert("Validation Error", "Please enter your voucher number.");
      return;
    }
    
    if (required.includes('pin') && !pin) {
      Alert.alert("Validation Error", "Please enter your PIN.");
      return;
    }

    // Build formData based on payment method
    const formData: any = { accountNumber,  amount: parseFloat(amount)
    };
    
    if (selectedPayment.id === 'momo') {
      formData.momoNumber = cellNumber;
    } else if (selectedPayment.id === 'unayo' || selectedPayment.id === 'epocket') {
      formData.voucherNumber = voucherNumber;
      formData.pin = pin;
    }

    await handlePaymentSubmit({
      amount: parseFloat(amount),
      paymentType: "accountPayment",
      selectedMethod: selectedPayment,
      setLoading,
      formData,
      onSuccess: async (ref?: string | null) => {
        setPaymentReference(ref ?? undefined);
        setSuccessModalVisible(true);
        setPaymentDetailsModalVisible(false);
        // Clear form
        setAccountNumber('');
        setTelephoneNumber('');
        setCellNumber('');
        setAmount('');
        setVoucherNumber('');
        setPin('');
        await addNotification("Payment Initiated", `Reference: ${ref ?? "N/A"}`);
      },
      onError: (msg: any) => Alert.alert("Payment Failed", msg || "Something went wrong."),
    });
  };

  const paymentOptions: PaymentOption[] = paymentMethods.map(method => ({
    label: method.name,
    image: method.icon,
    id: method.id,
    active: method.active,
    requires: method.requires,
  }));

  const { height } = Dimensions.get('window');
  const isTablet = height > 800;

  return (
    <ScrollView style={styles.container}>
      {/* Header */}
      <View
        style={[
          styles.header,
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
          <Text style={styles.appBarTitle}>Broadband Services</Text>
        </View>
      </View>

      {/* Buy Package Card */}
      <View style={styles.mainCard}>
        <View style={styles.cardIconContainer}>
          <Ionicons name="wifi" size={40} color="#d4af37" />
        </View>
        <Text style={styles.mainCardTitle}>Get Connected</Text>
        <Text style={styles.mainCardSubtitle}>Browse our broadband packages and find the perfect plan for you</Text>
        <TouchableOpacity 
          style={styles.primaryButton}
          onPress={() => router.push("/broad_band_packages")}
        >
          <Text style={styles.primaryButtonText}>Browse Packages</Text>
          <Ionicons name="arrow-forward" size={18} color="#000" style={{ marginLeft: 8 }} />
        </TouchableOpacity>
      </View>

      {/* Payment Card */}
      <View style={styles.mainCard}>
        <View style={styles.cardIconContainer}>
          <Ionicons name="card" size={40} color="#d4af37" />
        </View>
        <Text style={styles.mainCardTitle}>Pay Your Bill</Text>
        <Text style={styles.mainCardSubtitle}>Make a payment towards your broadband account</Text>
        <TouchableOpacity 
          style={styles.primaryButton}
          onPress={() => setPaymentMethodModalVisible(true)}
        >
          <Text style={styles.primaryButtonText}>Make Payment</Text>
          <Ionicons name="arrow-forward" size={18} color="#000" style={{ marginLeft: 8 }} />
        </TouchableOpacity>
      </View>

      {/* Payment Method Selection Modal */}
      <Modal visible={paymentMethodModalVisible} animationType="slide" transparent>
        <BlurView intensity={90} tint="dark" style={styles.modalWrapper}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Select Payment Method</Text>
            <Text style={styles.modalSubtitle}>Choose how you'd like to pay</Text>
            
            <View style={styles.paymentGrid}>
              {paymentOptions.map((option, idx) => {
                const method = paymentMethods.find(m => m.id === option.id);
                const isEnabled = method?.active || false;
                return (
                  <TouchableOpacity
                    key={idx}
                    style={[
                      styles.paymentMethodCard,
                      !isEnabled && styles.paymentMethodDisabled,
                    ]}
                    onPress={() => {
                      if (method) handlePaymentMethodSelect(method);
                    }}
                    disabled={!isEnabled}
                  >
                    <Image source={option.image} style={styles.paymentMethodIcon} />
                    <Text style={styles.paymentMethodLabel}>{option.label}</Text>
                    {!isEnabled && (
                      <View style={styles.comingSoonBadge}>
                        <Text style={styles.comingSoonText}>Soon</Text>
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity 
              style={styles.cancelButton}
              onPress={() => setPaymentMethodModalVisible(false)}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </BlurView>
      </Modal>

      {/* Payment Details Modal */}
      <Modal visible={paymentDetailsModalVisible} animationType="slide" transparent>
        <BlurView intensity={90} tint="dark" style={styles.modalWrapper}>
          <ScrollView contentContainerStyle={styles.modalScrollContent}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                {selectedPayment && (
                  <Image source={selectedPayment.icon} style={styles.modalHeaderIcon} />
                )}
                <View style={styles.modalHeaderText}>
                  <Text style={styles.modalTitle}>Payment Details</Text>
                  <Text style={styles.modalSubtitle}>
                    {selectedPayment?.name || 'Enter your payment information'}
                  </Text>
                </View>
              </View>

              <View style={styles.formSection}>
                <Text style={styles.inputLabel}>Telephone Number</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter telephone number"
                  value={telephoneNumber}
                  onChangeText={setTelephoneNumber}
                  keyboardType="numeric"
                  placeholderTextColor="#999"
                />

                <TouchableOpacity
                  style={styles.secondaryButton}
                  onPress={() => handleRetrieveAccount(telephoneNumber)}
                >
                  <Ionicons name="search" size={18} color="#d4af37" style={{ marginRight: 8 }} />
                  <Text style={styles.secondaryButtonText}>Retrieve Account</Text>
                </TouchableOpacity>

                <Text style={styles.inputLabel}>Account Number</Text>
                <TextInput
                  style={[styles.input, styles.inputDisabled]}
                  placeholder="Auto-filled after retrieval"
                  value={accountNumber}
                  editable={false}
                  placeholderTextColor="#666"
                />

                {/* Conditional fields based on payment method */}
                {selectedPayment?.id === 'momo' && (
                  <>
                    <Text style={styles.inputLabel}>MoMo Number</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="Enter MoMo number"
                      value={cellNumber}
                      onChangeText={setCellNumber}
                      keyboardType="numeric"
                      placeholderTextColor="#999"
                    />
                  </>
                )}

                {(selectedPayment?.id === 'unayo' || selectedPayment?.id === 'epocket') && (
                  <>
                    <Text style={styles.inputLabel}>Voucher Number</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="Enter voucher number"
                      value={voucherNumber}
                      onChangeText={setVoucherNumber}
                      keyboardType="numeric"
                      placeholderTextColor="#999"
                    />
                    
                    <Text style={styles.inputLabel}>PIN</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="Enter PIN"
                      value={pin}
                      onChangeText={setPin}
                      keyboardType="numeric"
                      secureTextEntry
                      placeholderTextColor="#999"
                    />
                  </>
                )}

                <Text style={styles.inputLabel}>Amount (E)</Text>
<TextInput
  style={[styles.input, !amount && amount !== '' && styles.inputError]}
  placeholder="Enter amount"
  value={amount}
  onChangeText={(text) => {
    // Only allow numbers and decimal point
    const cleaned = text.replace(/[^0-9.]/g, '');
    // Prevent multiple decimal points
    const parts = cleaned.split('.');
    const formatted = parts.length > 1 ? `${parts[0]}.${parts.slice(1).join('')}` : cleaned;
    setAmount(formatted);
  }}
  keyboardType="decimal-pad"
  placeholderTextColor="#999"
/>
              </View>

              <TouchableOpacity 
                style={styles.primaryButton} 
                onPress={handlePaymentSubmitWrapper}
              >
                <Text style={styles.primaryButtonText}>Submit Payment</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.cancelButton}
                onPress={() => setPaymentDetailsModalVisible(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </BlurView>
      </Modal>

      {/* Loading Modal */}
      <Modal visible={loading} transparent animationType="fade">
        <View style={styles.loadingOverlay}>
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>Processing...</Text>
          </View>
        </View>
      </Modal>

      {/* Success Modal */}
      <SuccessModal
        visible={successModalVisible}
        reference={paymentReference}
        onClose={() => setSuccessModalVisible(false)}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: '#FFF', 
    padding: 20 
  },
  header: { 
    marginBottom: 20 
  },
  appBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  appBarTitle: {
    color: '#000',
    fontSize: 20,
    fontWeight: 'bold',
    marginLeft: 12,
  },
  mainCard: {
    backgroundColor: '#000',
    borderRadius: 16,
    padding: 24,
    marginBottom: 20,
    elevation: 8,
    shadowColor: '#d4af37',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.3)',
  },
  cardIconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(212, 175, 55, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  mainCardTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#d4af37',
    marginBottom: 8,
  },
  mainCardSubtitle: {
    fontSize: 14,
    color: '#ccc',
    marginBottom: 20,
    lineHeight: 20,
  },
  primaryButton: {
    backgroundColor: '#d4af37',
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    color: '#000',
    fontSize: 16,
    fontWeight: '600',
  },
  secondaryButton: {
    backgroundColor: 'transparent',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#d4af37',
    marginBottom: 20,
  },
  secondaryButtonText: {
    color: '#d4af37',
    fontSize: 14,
    fontWeight: '600',
  },
  modalWrapper: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalScrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: 'rgba(20, 20, 20, 0.95)',
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxWidth: 400,
    borderColor: '#d4af37',
    borderWidth: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  modalHeaderIcon: {
    width: 40,
    height: 40,
    marginRight: 12,
    borderRadius: 8,
  },
  modalHeaderText: {
    flex: 1,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 4,
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#aaa',
  },
  paymentGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  paymentMethodCard: {
    width: '48%',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.3)',
    position: 'relative',
  },
  paymentMethodDisabled: {
    opacity: 0.4,
  },
  paymentMethodIcon: {
    width: 48,
    height: 48,
    resizeMode: 'contain',
    marginBottom: 8,
  },
  paymentMethodLabel: {
    color: '#fff',
    fontSize: 12,
    textAlign: 'center',
    fontWeight: '500',
  },
  comingSoonBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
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
  formSection: {
    marginBottom: 20,
  },
  inputLabel: {
    color: '#d4af37',
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 6,
    marginTop: 12,
  },
  input: {
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 8,
    padding: 14,
    color: '#fff',
    fontSize: 15,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  inputDisabled: {
  backgroundColor: 'rgba(136, 136, 136, 0.2)',
  borderColor: 'rgba(136, 136, 136, 0.3)',
},
inputError: {
  borderColor: '#ff4444',
  borderWidth: 2,
},
  cancelButton: {
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  cancelButtonText: {
    color: '#aaa',
    fontSize: 14,
  },
  loadingOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
  },
  loadingContainer: {
    backgroundColor: '#000',
    padding: 24,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#d4af37',
  },
  loadingText: {
    color: '#fff',
    fontSize: 16,
  },
});