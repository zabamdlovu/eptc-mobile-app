// utils/accountUtils.ts
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert } from "react-native";
import Toast from "react-native-toast-message";

const ACCOUNT_KEY = 'accountNumber';
const USER_DETAILS_KEY = 'userDetails';
const USER_TELS_KEY = 'userTelephoneNumbers';
const id = "eptc1250";
type AccountInput = { account?: string; telephone?: string } | string;

export async function saveAccountNumber(input?: AccountInput) {
  let account: string | undefined;
  let telephoneInput: string | undefined;

  // ✅ Accept both string and object
  if (typeof input === "string") {
    account = input.trim();
  } else {
    account = input?.account?.trim();
    telephoneInput = input?.telephone?.trim();
  }

  try {
    // Case 1: No account number, only telephone
    if (!account && telephoneInput) {
      // Fetch account via telephone first
      const res = await fetch("https://mr-elimis.serv00.net/mobile-api.php", {
        method: "POST",
        headers: { Accept: "application/json", "Content-Type": "application/json" },
        body: JSON.stringify({ endpoint: "/api/user-ocs-details", data: { telephone: telephoneInput, id: id } }),
      });
      const json = await res.json();
      if (!res.ok || !json?.accountNumber) {
        throw new Error(json?.error || "Account not found for this telephone number");
      }

      account = json.accountNumber?.trim(); // ✅ Trim fetched account
      console.log("ACCOUNT (fetched from tel):", account);
    }

    // Validate account number
    if (!account || !/^(V|VA|P|PA)[0-9]{6,7}$/.test(account)) {
      throw new Error("Invalid account format");
    }

    // Save account number locally
    await AsyncStorage.setItem(ACCOUNT_KEY, account);
    console.log("[accountUtils] Saved account:", account);

    // Fetch full user details via account
    const detailsRes = await fetch("https://mr-elimis.serv00.net/mobile-api.php", {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({ endpoint: "/api/userDetails", data: { accountNumber: account, id: id } }),
    });
    const userData = await detailsRes.json();
    if (!detailsRes.ok || !userData) throw new Error(userData?.error || "Failed to fetch user details");

    // Save user details
    await AsyncStorage.setItem(USER_DETAILS_KEY, JSON.stringify(userData));

    // Extract valid telephone numbers
    const validNumbers = [userData.BSD_TELEPHONE1, userData.BSD_TELEPHONE2]
      .map(n => n?.trim())
      .filter((n) => typeof n === "string" && /^2\d{7}$/.test(n));

    if (validNumbers.length > 0) {
      await AsyncStorage.multiSet([
        [USER_TELS_KEY, JSON.stringify(validNumbers)],
        ["selectedNumber", validNumbers[0]],
      ]);
    }

    console.log("[accountUtils] User details saved:", userData);

    Toast.show({
      type: "success",
      text1: "Account Linked",
      text2: `Account ${account} saved successfully.`,
      position: "bottom",
      visibilityTime: 3000,
    });

    return userData;
  } catch (err: any) {
    console.error("[accountUtils] Failed to save account:", err);
    Alert.alert("Error", err.message || "Failed to save account");
    throw err;
  }
}

export async function getAccountNumber(): Promise<string | null> {
  try {
    const value = await AsyncStorage.getItem(ACCOUNT_KEY);
    const trimmedValue = value?.trim() || null;
    console.log('[accountUtils] Retrieved account:', trimmedValue);
    return trimmedValue;
  } catch (err) {
    console.error('[accountUtils] Failed to retrieve account:', err);
    return null;
  }
}

export async function getUserDetails() {
  try {
    const details = await AsyncStorage.getItem(USER_DETAILS_KEY);
    return details ? JSON.parse(details) : null;
  } catch (err) {
    console.error('[accountUtils] Failed to get user details:', err);
    return null;
  }
}

export async function clearAccountNumber() {
  try {
    await AsyncStorage.multiRemove([ACCOUNT_KEY, USER_DETAILS_KEY, USER_TELS_KEY]);
    console.log('[accountUtils] Cleared account + details');
  } catch (err) {
    console.error('[accountUtils] Failed to clear account:', err);
  }
}
