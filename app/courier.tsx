import React, { useState, useCallback } from "react";
import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { BackHandler, Dimensions, Platform } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Modal,
  ActivityIndicator,
  Alert,
} from "react-native";

export default function TrackAndTrace() {
  const [waybill, setWaybill] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [modalVisible, setModalVisible] = useState<boolean>(false);
  const [responseData, setResponseData] = useState<any>(null);

  const handleTrackParcel = async (): Promise<void> => {
    if (!waybill) {
      Alert.alert("Missing waybill number", "Please enter a valid Item Code.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // 🔒 Call secure PHP proxy instead of direct HTTP
      const response = await fetch("https://mr-elimis.serv00.net/track.php", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ waybill }),
      });

      const data = await response.json();

      if (!response.ok || data.error) {
        const message = data.error || `Server responded with status ${response.status}`;
        setError(message);
        Alert.alert("Tracking Info", message);
        return;
      }

      console.log("TRACKING RESPONSE:", data);

      setResponseData(data.data); // response.data.data.result inside the PHP file
      setModalVisible(true);
    } catch (err: any) {
      console.error("Track Error:", err.message);
      setError(err.message || "Error fetching item status.");
      Alert.alert("Error", err.message || "Could not fetch item status.");
    } finally {
      setLoading(false);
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

      const subscription = BackHandler.addEventListener("hardwareBackPress", onBackPress);
      return () => subscription.remove();
    }, [router])
  );

  const renderResponseModal = () => {
    if (!responseData) return null;

    const result = responseData?.data?.result || responseData?.result || {};
    const nonNullFields = Object.entries(result)
      .filter(([key, value]) => value !== null && key !== "Events" && key !== "deliveryProof")
      .map(([key, value]) => (
        <View key={key} style={styles.detailRow}>
          <Text style={styles.detailLabel}>{key.replace(/([A-Z])/g, " $1")}: </Text>
          <Text style={styles.detailValue}>{String(value)}</Text>
        </View>
      ));

    const events = Array.isArray(result.Events)
      ? result.Events.map((event: any, index: number) => (
          <View key={index} style={styles.eventItem}>
            <Text style={styles.eventDesc}>📦 {event.Description}</Text>
            <Text style={styles.eventDate}>{event.Date}</Text>
            <Text style={styles.eventLocation}>📍 {event.Location}</Text>
          </View>
        ))
      : null;

    return (
      <Modal
        animationType="slide"
        transparent
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalBackground}>
          <View style={styles.modalContainer}>
            <Text style={styles.modalTitle}>Parcel Details</Text>

            <ScrollView
              style={styles.modalScroll}
              contentContainerStyle={styles.modalScrollContent}
              showsVerticalScrollIndicator={true}
            >
              {nonNullFields.length > 0 ? nonNullFields : (
                <Text style={styles.modalText}>No parcel details available.</Text>
              )}

              {events && events.length > 0 && (
                <>
                  <Text style={[styles.modalTitle, { fontSize: 16, marginTop: 12 }]}>
                    Tracking Events
                  </Text>
                  {events}
                </>
              )}
            </ScrollView>

            <TouchableOpacity
              style={styles.closeButton}
              onPress={() => setModalVisible(false)}
            >
              <Text style={styles.closeButtonText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    );
  };

  const { height } = Dimensions.get("window");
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
          <Text style={styles.appBarTitle}>Track & Trace</Text>
        </View>
      </View>

      <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 40 }}>
        <View style={styles.section}>
          <Text style={styles.subHeader}>Enter Waybill Number</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter Item Code (e.g., CP000002345SZ)"
            placeholderTextColor="#888"
            value={waybill}
            onChangeText={setWaybill}
          />
          <TouchableOpacity style={styles.button} onPress={handleTrackParcel} disabled={loading}>
            {loading ? <ActivityIndicator color="#000" /> : <Text style={styles.buttonText}>Track Item</Text>}
          </TouchableOpacity>
          {error && <Text style={styles.errorText}>{error}</Text>}
        </View>

        {renderResponseModal()}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  appBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingBottom: 16,
  },
  appBarTitle: { color: "#000", fontSize: 20, fontWeight: "bold", marginLeft: 8 },
  section: { marginTop: 20 },
  subHeader: { fontSize: 14, fontWeight: "600", color: "#d4af37", marginBottom: 8 },
  input: {
    borderWidth: 1,
    borderColor: "#d4af37",
    borderRadius: 8,
    padding: 10,
    color: "#000",
    marginBottom: 10,
  },
  button: {
    backgroundColor: "#d4af37",
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
  },
  buttonText: { color: "#000", fontWeight: "bold" },
  errorText: { color: "#FF6B6B", marginTop: 10 },
  modalText: { color: "#fff", fontSize: 13 },
  modalBackground: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    paddingHorizontal: 10,
  },
  modalContainer: {
    backgroundColor: "#111",
    borderRadius: 12,
    borderColor: "#d4af37",
    borderWidth: 1,
    width: "90%",
    maxHeight: "80%",
    padding: 15,
  },
  modalScroll: {
    flexGrow: 0,
    maxHeight: "70%",
  },
  modalScrollContent: {
    paddingBottom: 10,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#d4af37",
    textAlign: "center",
    marginBottom: 10,
  },
  detailRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginBottom: 4,
  },
  detailLabel: { color: "#d4af37", fontWeight: "600", width: "40%" },
  detailValue: { color: "#fff", width: "60%" },
  eventItem: {
    backgroundColor: "#222",
    padding: 8,
    borderRadius: 6,
    marginVertical: 4,
  },
  eventDesc: { color: "#d4af37", fontWeight: "600" },
  eventDate: { color: "#ccc", fontSize: 12 },
  eventLocation: { color: "#aaa", fontSize: 12 },
  closeButton: {
    marginTop: 10,
    paddingVertical: 10,
    backgroundColor: "#d4af37",
    borderRadius: 8,
    alignItems: "center",
  },
  closeButtonText: { color: "#000", fontWeight: "bold" },
});
