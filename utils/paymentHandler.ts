import { Alert } from "react-native";

type PaymentMethod = {
  id: string;
  name: string;
  requires: string[];
};

type PaymentType = "dataPackage" | "accountPayment" | "policy";

interface PaymentPayload {
  amount: string;
  formData: Record<string, any>;
  selectedMethod: PaymentMethod | null;
  paymentType: PaymentType;
  setLoading: (loading: boolean) => void;
  onSuccess: (reference: string | null | undefined) => void;
  onError?: (error: string) => void;
}

// Field mapping for consistent payload structure
const fieldMappings = {
  momo: {
    phoneField: 'momoNumber',
    phonePrefix: '268',
  },
  unayo: {
    phoneField: 'telephoneNumber',
    phonePrefix: '',
  },
  epocket: {
    phoneField: 'telephoneNumber',
    phonePrefix: '',
  },
  default: {
    phoneField: 'telephoneNumber',
    phonePrefix: '',
  }
};

// Field labels for user-friendly error messages
const fieldLabels: Record<string, string> = {
  telephoneNumber: "telephone number",
  momoNumber: "MoMo number",
  voucher: "voucher number",
  pin: "PIN",
  amount: "amount",
  accountNumber: "account number",
  policyNumber: "policy number",
  cellNumber: "mobile number",
  voucherNumber: "voucher number"
};

// Sanitize phone number (remove non-digits and normalize)
const sanitizePhoneNumber = (phone: string): string => {
  if (!phone) return '';
  return phone.replace(/\D/g, '');
};

// Format phone number based on payment method
const formatPhoneForMethod = (phone: string, methodId: string): string => {
  const cleaned = sanitizePhoneNumber(phone);
  const mapping = fieldMappings[methodId as keyof typeof fieldMappings] || fieldMappings.default;
  
  // Remove existing prefix if present
  let number = cleaned;
  if (cleaned.startsWith('268')) {
    number = cleaned.slice(3);
  }
  
  // Add prefix if required
  return mapping.phonePrefix ? mapping.phonePrefix + number : number;
};

// Get the appropriate phone field from formData based on method
const getPhoneFromFormData = (formData: Record<string, any>, methodId: string): string => {
  const mapping = fieldMappings[methodId as keyof typeof fieldMappings] || fieldMappings.default;
  
  // Try multiple possible field names
  const possibleFields = [mapping.phoneField, 'telephoneNumber', 'phoneNumber', 'momoNumber', 'cellNumber'];
  
  for (const field of possibleFields) {
    if (formData[field]) {
      return formData[field];
    }
  }
  
  return '';
};

export async function handlePaymentSubmit({
  amount,
  formData,
  selectedMethod,
  paymentType,
  setLoading,
  onSuccess,
  onError,
}: PaymentPayload) {
  if (!selectedMethod) {
    Alert.alert("Validation Error", "Please select a payment method.");
    return;
  }

  // ✅ Validate amount
  const amt = parseFloat(amount);
  if (isNaN(amt) || amt <= 0) {
    Alert.alert("Invalid Amount", "Please enter a valid payment amount.");
    return;
  }

  // ✅ Field validations based on payment method
  const requiredFields = selectedMethod.requires;
  
  // Check each required field
  for (const field of requiredFields) {
    let value = formData[field];
    
    // Handle special cases
    if (field === 'momoNumber' && !value) {
      // Try alternative field names for momo number
      value = formData.cellNumber || formData.phoneNumber;
    }
    
    if (field === 'voucher' && !value) {
      // Try alternative field name for voucher
      value = formData.voucherNumber;
    }
    
    if (!value) {
      Alert.alert("Validation Error", `Please enter your ${fieldLabels[field] || field}.`);
      return;
    }
    
    // Method-specific validations
    if (selectedMethod.id === "momo" && field === "momoNumber") {
      const cleaned = sanitizePhoneNumber(value);
      if (cleaned.length !== 8 || !cleaned.startsWith("7")) {
        Alert.alert("Invalid MoMo Number", "MoMo number must start with 7 and be 8 digits long.");
        return;
      }
    }
    
    if ((selectedMethod.id === "unayo" || selectedMethod.id === "epocket") && 
        (field === "voucher" || field === "pin")) {
      if (value.length < 4) {
        Alert.alert("Invalid Input", `Please enter a valid ${fieldLabels[field]}.`);
        return;
      }
    }
  }

  setLoading(true);

  try {
    // Get phone number dynamically based on method
    const rawPhone = getPhoneFromFormData(formData, selectedMethod.id);
    const formattedPhone = formatPhoneForMethod(rawPhone, selectedMethod.id);

    // ✅ Base payload with common fields
    const payload: any = {
      endpoint: "/api/pay",
      data: {
        id: "eptc1250", // static system identifier
        paymentMethod: selectedMethod.name,
        amount: amt,
        phoneNumber: formattedPhone,
        timestamp: new Date().toISOString(),
      },
    };

    console.log(`Attempting ${paymentType} payment via ${selectedMethod.name}`);

    // ✅ Add method-specific fields to payload
    if (selectedMethod.id === "unayo" || selectedMethod.id === "epocket") {
      payload.data.voucher = formData.voucher || formData.voucherNumber;
      payload.data.pin = formData.pin;
    }

    if (selectedMethod.id === "momo") {
      payload.data.momoNumber = formattedPhone;
    }

    // ✅ Attach fields by payment type
    switch (paymentType) {
      case "dataPackage":
        const firstPackage = formData.packages?.[0];
        if (!firstPackage) {
          throw new Error("No package selected");
        }

        const { name, packageId, price } = firstPackage;

        console.log("Package Details:", { name, packageId, price });

        payload.data = {
          ...payload.data,
          paymentType: "dataPackage",
          serviceId: packageId,
          packageName: name,
          telephoneNumber: formData.telephoneNumber || formattedPhone,
          reference: `Data Package - ${packageId} - Mobile App (${selectedMethod.name})`,
          price: price,
        };
        break;

      case "policy":
        payload.data = {
          ...payload.data,
          paymentType: "policy",
          policyNumber: formData.policyNumber,
          premium: amt,
        };
        break;

      case "accountPayment":
        payload.data = {
          ...payload.data,
          paymentType: "account",
          account: formData.accountNumber,
          telephoneNumber: formData.telephoneNumber || formattedPhone,
          reference: `Bill Payment - ${selectedMethod.name} - Mobile App`,
        };
        break;

      default:
        throw new Error("Unsupported payment type: " + paymentType);
    }

    // ✅ Log payload for debugging
    console.log("Payment Payload:", JSON.stringify(payload, null, 2));

    // ✅ Send to backend proxy
    const response = await fetch("https://mr-elimis.serv00.net/mobile-api.php", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const text = await response.text();
    console.log("[Payment Response]", text);

    let result;
    try {
      result = JSON.parse(text);
    } catch {
      throw new Error(text);
    }

    if (response.ok && !result.error) {
      onSuccess(result.reference || null);
    } else {
      const msg = result.error || "Payment failed, please try again.";
      Alert.alert("Payment Failed", msg);
      onError?.(msg);
    }
  } catch (error: any) {
    console.error("Payment Error:", error.message);
    Alert.alert("Error", error.message || "Payment request failed. Please try again.");
    onError?.(error.message);
  } finally {
    setLoading(false);
  }
}