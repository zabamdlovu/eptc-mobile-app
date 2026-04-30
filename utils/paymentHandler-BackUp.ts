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
  // 🔧 FIXED: allow undefined as well, so it matches React.SetStateAction<string | undefined>
  onSuccess: (reference: string | null | undefined) => void;
  onError?: (error: string) => void;
}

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

  // ✅ Common validation for MoMo
  if (selectedMethod.id === "momo") {
    const momoNumber = String(formData.momoNumber || formData.phoneNumber || "");
    if (momoNumber.length !== 8 || !momoNumber.startsWith("7")) {
      Alert.alert("Invalid MoMo Number", "MoMo number must start with 7 and be 8 digits long.");
      return;
    }
  }
//25559149
  setLoading(true);

  try {
    // ✅ Base payload
    const payload: any = {
      endpoint: "/api/pay",
      data: {
        id: "eptc1250", // static or dynamic system identifier
        paymentMethod: selectedMethod.name,
        amount: amt
      },
    };

    console.log('Attempting payment via ', selectedMethod.name);

    // ✅ Attach fields by payment type
    switch (paymentType) {
      case "dataPackage":
        const firstPackage = formData.packages[0];
        const { name, packageId, price, qty } = firstPackage;

        console.log("Name:", name);
        console.log("Package ID:", packageId);
        console.log("Price:", price);
        console.log("Quantity:", qty);

        payload.data = {
          ...payload.data,
          paymentType: "dataPackage",
          cellPhone: "268" + formData.momoNumber,
          telephoneNumber: formData.telephoneNumber,
          serviceId: packageId,
          packageName: name,
          reference:"Data Package - "+packageId+" - Mobile App",
          price: price,
        //  packages: formData.packages, // send full package info
        };
        
        break;
      

      case "policy":
        payload.data = {
          ...payload.data,
          paymentType: "policy",
          phoneNumber: "268" + formData.momoNumber,
          policyNumber: formData.policyNumber,
          premium: amt,
        };
        break;

      case "accountPayment":
        payload.data = {
          ...payload.data,
          paymentType: "account",
          account: formData.accountNumber,
          cellPhone: "268" + formData.momoNumber,
          reference: "Bill Payment - "+selectedMethod.name+" - Mobile App"
        };
        break;

      default:
        throw new Error("Unsupported payment type: " + paymentType);
    }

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
