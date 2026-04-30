import React, { useState, useCallback, useRef, useEffect } from "react";
import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { BackHandler, Dimensions, Platform, Animated } from "react-native";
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

export default function StatusCheck() {
  const [reference, setReference] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [modalVisible, setModalVisible] = useState<boolean>(false);
  const [responseData, setResponseData] = useState<any[]>([]);
  const [progress, setProgress] = useState<number>(0);

  const animatedValue = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(animatedValue, {
      toValue: progress,
      duration: 1200,
      useNativeDriver: false,
    }).start();
  }, [progress]);

  const handleCheckStatus = async (): Promise<void> => {
    if (!reference) {
      Alert.alert("Missing Reference", "Please enter a valid reference number.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch("https://mr-elimis.serv00.net/mobile-api.php", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          endpoint: "/api/application_status",
          data: { reference, id: "eptc1250" },
        }),
      });

      if (!response.ok) throw new Error("Failed to fetch status.");

      const data = await response.json();
      if (!Array.isArray(data) || data.length === 0) {
        throw new Error("No status information found for this reference.");
      }

      console.log("STATUS RESPONSE:", data);

      // Extract and normalize step progress
      const completedSteps = data
        .map((item) => parseInt(item.STEP))
        .filter((n) => !isNaN(n));
      const latestProgress = Math.min(Math.max(Math.max(...completedSteps), 0), 100);

      setProgress(latestProgress);
      setResponseData(data);
      setModalVisible(true);
    } catch (err: any) {
      console.error("Status Check Error:", err.message);
      setError(err.message);
      Alert.alert("Error", err.message || "Could not fetch application status.");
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
    if (!responseData || responseData.length === 0) return null;

    const animatedWidth = animatedValue.interpolate({
      inputRange: [0, 100],
      outputRange: ["0%", "100%"],
    });

    // Color transition: Red → Amber → Green
    const animatedColor = animatedValue.interpolate({
      inputRange: [0, 50, 100],
      outputRange: ["#ff4d4d", "#ffcc00", "#33cc66"],
    });

    // Sort by STEP order just in case
    const sortedSteps = [...responseData].sort(
      (a, b) => parseInt(a.STEP) - parseInt(b.STEP)
    );

    const visibleSteps = sortedSteps.map((item, idx) => ({
      index: idx + 1,
      rawStep: item.STEP,
      name: item.SS_NAME,
      date: item.CMSEA_COMPLETED_DATE,
    }));

    // Determine current active step
    const lastCompleted = visibleSteps
      .map((s) => s.date ? s.index : 0)
      .reduce((a, b) => Math.max(a, b), 0);

    return (
      <Modal
        animationType="slide"
        transparent
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalBackground}>
          <View style={styles.modalContainer}>
            <Text style={styles.modalTitle}>Application Progress</Text>

            {/* Animated Progress Bar */}
            <View style={styles.progressBarContainer}>
              <Animated.View
                style={[styles.progressBarFill, { width: animatedWidth, backgroundColor: animatedColor }]}
              />
            </View>
            <Text style={styles.progressText}>{Math.round(progress)}% Complete</Text>

            <ScrollView
              style={styles.modalScroll}
              contentContainerStyle={styles.modalScrollContent}
              showsVerticalScrollIndicator={true}
            >
              {visibleSteps.map((item) => {
                const isActive = item.index === lastCompleted + 1;
                const isCompleted = !!item.date;

                return (
                  <View
                    key={`${item.rawStep}-${item.index}`}
                    style={[
                      styles.stepCard,
                      isCompleted && styles.stepCompleted,
                      isActive && styles.stepActive,
                    ]}
                  >
                    <View style={styles.stepHeader}>
                      <View
                        style={[
                          styles.stepBadge,
                          isCompleted && styles.badgeCompleted,
                          isActive && styles.badgeActive,
                        ]}
                      >
                        <Text
                          style={[
                            styles.stepBadgeText,
                            isActive && { color: "#000" },
                          ]}
                        >
                          {item.index}
                        </Text>
                      </View>
                      <Text
                        style={[
                          styles.stepName,
                          isActive && styles.stepNameActive,
                        ]}
                      >
                        {item.name}
                      </Text>
                    </View>

                    <Text style={styles.stepDate}>
                      {item.date
                        ? `✅ Completed: ${item.date}`
                        : isActive
                        ? "🔸 In progress..."
                        : "⏳ Pending..."}
                    </Text>
                    <Text style={styles.stepRaw}>Code: {item.rawStep}</Text>
                  </View>
                );
              })}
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
  const isTablet = height > 800;

  return (
    <View style={styles.container}>
      {/* Header */}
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
          <Text style={styles.appBarTitle}>Application Status</Text>
        </View>
      </View>

      <ScrollView
        style={styles.container}
        contentContainerStyle={{ paddingBottom: 40 }}
      >
        <View style={styles.section}>
          <Text style={styles.subHeader}>Enter Application Reference</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter Reference Number (e.g., 517900)"
            placeholderTextColor="#888"
            value={reference}
            onChangeText={setReference}
            keyboardType="number-pad"
          />
          <TouchableOpacity
            style={styles.button}
            onPress={handleCheckStatus}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#000" />
            ) : (
              <Text style={styles.buttonText}>Check Status</Text>
            )}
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
  modalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#d4af37",
    textAlign: "center",
    marginBottom: 10,
  },

  // Progress bar styles
  progressBarContainer: {
    height: 10,
    width: "100%",
    backgroundColor: "#333",
    borderRadius: 5,
    marginBottom: 10,
    overflow: "hidden",
  },
  progressBarFill: {
    height: "100%",
    borderRadius: 5,
  },
  progressText: {
    color: "#d4af37",
    fontSize: 12,
    textAlign: "center",
    marginBottom: 10,
  },

  modalScroll: { width: "100%", maxHeight: "60%" },
  modalScrollContent: { paddingBottom: 8, paddingTop: 4 },

  stepCard: {
    backgroundColor: "#222",
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#333",
    marginBottom: 10,
  },
  stepCompleted: { borderColor: "#4CAF50" },
  stepActive: { borderColor: "#d4af37", backgroundColor: "#2a2a2a" },

  stepHeader: { flexDirection: "row", alignItems: "center", marginBottom: 6 },
  stepBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#555",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },
  badgeCompleted: { backgroundColor: "#4CAF50" },
  badgeActive: { backgroundColor: "#d4af37" },

  stepBadgeText: { color: "#fff", fontWeight: "700" },
  stepName: { color: "#d4af37", fontWeight: "700", flexShrink: 1 },
  stepNameActive: { color: "#fff" },
  stepDate: { color: "#ccc", fontSize: 13, marginTop: 4 },
  stepRaw: { color: "#999", fontSize: 11, marginTop: 4 },

  closeButton: {
    marginTop: 10,
    paddingVertical: 10,
    backgroundColor: "#d4af37",
    borderRadius: 8,
    alignItems: "center",
  },
  closeButtonText: { color: "#000", fontWeight: "bold" },
});
