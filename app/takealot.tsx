import React, { useRef, useState, useCallback, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  RefreshControl,
  ScrollView,
  BackHandler,
  Platform,
  Pressable,
  Alert
} from "react-native";
import { WebView } from "react-native-webview";
import Ionicons from "@expo/vector-icons/Ionicons";
import * as Clipboard from "expo-clipboard";
export default function takealot() {
  const webViewRef = useRef(null);
  const [canGoBack, setCanGoBack] = useState(false);
  const [canGoForward, setCanGoForward] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [showAddressInfo, setShowAddressInfo] = useState(false);
  const [showFabOptions, setShowFabOptions] = useState(false);

  const copyToClipboard = async (text: string) => { 
    await Clipboard.setStringAsync(text); 
    Alert.alert("Copied", `"${text}" copied to clipboard`); }; 
    const infoItems = [ 
      { label: "RECEPIENT NAME", value: "Name Surname SwaziNumber", copy: false }, 
    { label: "RECEPIENT MOBILE NUMBER", value: "073 007 7855", copy: true }, 
    { label: "STREET ADDRESS", value: "68 Rigger Road", copy: true }, 
    { label: "BUSINESS NAME", value: "Phutfumani Couriers", copy: true }, 
    { label: "COMPLEX/BUILDING", value: "Block D MSI Business Park", copy: true, }, 
    { label: "SUBURB", value: "Spartan", copy: true }, 
    { label: "CITY/TOWN", value: "Kempton Park", copy: true }, 
    { label: "PROVINCE", value: "Gauteng", copy: true }, 
    { label: "POSTAL CODE", value: "1619", copy: true }, ];
  // Handle Android hardware back button
  useEffect(() => {
    const backHandler = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        if (canGoBack && webViewRef.current) {
          webViewRef.current.goBack();
          return true;
        }
        return false;
      }
    );
    return () => backHandler.remove();
  }, [canGoBack]);

  // Pull to refresh
  const onRefresh = useCallback(() => {
    setRefreshing(true);
    webViewRef.current?.reload();
    setTimeout(() => setRefreshing(false), 1000);
  }, []);

  return (
    <View style={{ flex: 1 }}>
      {/* WebView */}
      <WebView
        ref={webViewRef}
        source={{ uri: "https://www.takealot.com/" }}
        style={{ flex: 1 }}
        onNavigationStateChange={(navState) => {
          setCanGoBack(navState.canGoBack);
          setCanGoForward(navState.canGoForward);
        }}
        pullToRefreshEnabled={true}
        refreshControl={
          Platform.OS === "ios" ? (
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          ) : undefined
        }
      />

      {/* Back/Forward Navigation */}
      <View style={styles.navBar}>
        <TouchableOpacity
          onPress={() => webViewRef.current?.goBack()}
          disabled={!canGoBack}
        >
          <Ionicons
            name="arrow-back"
            size={24}
            color={canGoBack ? "#000" : "#ccc"}
          />
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => webViewRef.current?.goForward()}
          disabled={!canGoForward}
        >
          <Ionicons
            name="arrow-forward"
            size={24}
            color={canGoForward ? "#000" : "#ccc"}
          />
        </TouchableOpacity>
      </View>

      {/* Floating Action Button */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => setShowFabOptions(true)}
      >
        <Ionicons name="ellipsis-vertical" size={28} color="white" />
      </TouchableOpacity>

      {/* FAB Options Modal */}
      <Modal
        visible={showFabOptions}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setShowFabOptions(false)}
      >
        <Pressable
          style={styles.modalOverlay}
          onPress={() => setShowFabOptions(false)}
        >
          <View style={styles.optionModal}>
            <Text style={styles.optionTitle}>Choose an Option</Text>

            <TouchableOpacity
              style={styles.optionButton}
              onPress={() => {
                setShowFabOptions(false);
                setShowAddressInfo(true);
              }}
            >
              <Text style={styles.optionText}>📍 Addressing Info</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.optionButton}
              onPress={() => {
                setShowFabOptions(false);
                webViewRef.current?.reload();
              }}
            >
              <Text style={styles.optionText}>🔄 Refresh Page</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.optionButton, { backgroundColor: "#ccc" }]}
              onPress={() => setShowFabOptions(false)}
            >
              <Text style={[styles.optionText, { color: "#000" }]}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Modal>

      {/* Address Info Modal */}
      <Modal
  visible={showAddressInfo}
  animationType="slide"
  transparent={true}
  onRequestClose={() => setShowAddressInfo(false)}
>
  <Pressable
    style={styles.modalOverlay}
    onPress={() => setShowAddressInfo(false)}
  >
    <View style={styles.modalContent}>
      <Text style={styles.modalTitle}>Addressing Info</Text>

      {/* Scrollable Content */}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 16 }}
        showsVerticalScrollIndicator={true}
      >
        <Text style={styles.heading}>📦 Delivery Address Instructions</Text>
        {infoItems.map((item, index) => (
          <View key={index} style={styles.line}>
            <Text style={styles.label}>{item.label}:</Text>
            <Text style={styles.value}>{item.value}</Text>
            {item.copy && (
              <TouchableOpacity
                style={styles.copyBtn}
                onPress={() => copyToClipboard(item.value)}
              >
                <Ionicons name="copy-outline" size={18} color="#000" />
              </TouchableOpacity>
            )}
          </View>
        ))}
        <Text style={styles.footer}>
          ➡ Please ensure you add this as your delivery address in Takealot
          before placing orders.
        </Text>
      </ScrollView>

      {/* Fixed Button */}
      <TouchableOpacity
        style={styles.closeButton}
        onPress={() => setShowAddressInfo(false)}
      >
        <Text style={{ color: "#fff", fontWeight: "bold" }}>Close</Text>
      </TouchableOpacity>
    </View>
  </Pressable>
</Modal>

    </View>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: "absolute",
    bottom: 30,
    right: 20,
    backgroundColor: "#000",
    padding: 16,
    borderRadius: 30,
    elevation: 5,
  },
  container: { padding: 16, },
  navBar: {
    position: "absolute",
    bottom: 100,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "space-around",
    backgroundColor: "#fff",
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: "#ddd",
  },
  heading: { fontSize: 16, fontWeight: "bold", marginBottom: 12, color: "#000", }, 
  line: { flexDirection: "row", alignItems: "center", marginBottom: 12, flexWrap: "wrap", }, 
  label: { fontWeight: "bold", marginRight: 6, color: "#333", }, 
  value: { color: "#000", flexShrink: 1, }, 
  copyBtn: { marginLeft: 8, padding: 4, }, 
  footer: { marginTop: 16, 
    fontSize: 13, 
    color: "#555", },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    padding: 20,
  },
  optionModal: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 20,
  },
  optionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 12,
  },
  optionButton: {
    backgroundColor: "#000",
    padding: 20,
    borderRadius: 8,
    alignItems: "center",
    marginVertical: 6,
  },
  optionText: {
    color: "#fff",
    fontWeight: "bold",
    padding:20
  },

  
  modalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 12,
  },
  modalText: {
    fontSize: 14,
    color: "#333",
    marginBottom: 20,
  },
  modalContent: {
    backgroundColor: "#fff",
    borderRadius: 12,
    width: "90%",
    maxHeight: "80%",
    alignSelf: "center",
    paddingVertical: 10,
    flexDirection: "column",
    flex: 1,
  },
  closeButton: {
    backgroundColor: "#000",
    padding: 12,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 8,
  },
  
});

