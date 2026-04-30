import React, { createContext, useState, useEffect, ReactNode } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import NetInfo from "@react-native-community/netinfo";
import { Alert } from "react-native";

interface AuthContextType {
  isGuest: boolean;
  setIsGuest: (guest: boolean) => void;
  signIn: (identity: { mobile?: string; email?: string }) => Promise<void>;
  signOut: () => Promise<void>;
  userMSISDN: string | null;
  email: string | null;
  isConnected: boolean;
}

export const AuthContext = createContext<AuthContextType>({
  isGuest: true,
  setIsGuest: () => {},
  signIn: async () => {},
  signOut: async () => {},
  userMSISDN: null,
  email: null,
  isConnected: true,
});

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [isGuest, setIsGuest] = useState(true);
  const [userMSISDN, setUserMSISDN] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [isConnected, setIsConnected] = useState(true);

  // Monitor internet connection
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      setIsConnected(!!state.isConnected);
    });
    return () => unsubscribe();
  }, []);

  // Load saved auth info
  useEffect(() => {
    const loadAuthState = async () => {
      try {
        const storedMobile = await AsyncStorage.getItem("userMSISDN");
        const storedEmail = await AsyncStorage.getItem("email");

        if (storedMobile || storedEmail) {
          setUserMSISDN(storedMobile);
          setEmail(storedEmail);
          setIsGuest(false);
        } else {
          setIsGuest(true);
        }
      } catch (e) {
        console.warn("Failed to load auth state", e);
      }
    };

    loadAuthState();
  }, []);

  // Sign in with connectivity check
  const signIn = async (identity: { mobile?: string; email?: string }) => {
    if (!isConnected) {
      Alert.alert("No Internet", "Please check your connection and try again.");
      return;
    }

    try {
      if (identity.mobile) {
        await AsyncStorage.setItem("userMSISDN", identity.mobile);
        setUserMSISDN(identity.mobile);
      }
      if (identity.email) {
        await AsyncStorage.setItem("email", identity.email);
        setEmail(identity.email);
      }
      setIsGuest(false);
    } catch (e) {
      console.error("SignIn failed:", e);
      Alert.alert("Sign In Error", "Something went wrong during sign in.");
    }
  };

  // Sign out
  const signOut = async () => {
    try {
      await AsyncStorage.multiRemove(["userMSISDN", "email"]);
      setUserMSISDN(null);
      setEmail(null);
      setIsGuest(true);
    } catch (e) {
      console.error("SignOut failed:", e);
      Alert.alert("Sign Out Error", "Unable to sign out. Please try again.");
    }
  };

  return (
    <AuthContext.Provider
      value={{
        isGuest,
        setIsGuest,
        signIn,
        signOut,
        userMSISDN,
        email,
        isConnected,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
