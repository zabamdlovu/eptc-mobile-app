import { BackHandler, Dimensions, Platform } from 'react-native';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Modal,
  TextInput,
} from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useRouter } from "expo-router";
import auctionItems from "../assets/data/auctionItems.json";
import { useFocusEffect } from '@react-navigation/native';
import React, { useState, useEffect,useCallback } from 'react';
type AuctionItem = {
  id: string;
  lot: number;
  description: string;
  qty: number;
  amount: number;
  bids?: { amount: number; timestamp: string }[];
};

export default function Auction(): JSX.Element {
  const router = useRouter();
  const [items, setItems] = useState<AuctionItem[]>(auctionItems);
  const [selectedItem, setSelectedItem] = useState<AuctionItem | null>(null);
  const [bidAmount, setBidAmount] = useState("");
  const [modalVisible, setModalVisible] = useState(false);
  const [expanded, setExpanded] = useState<{ [key: string]: boolean }>({});
  const [timeLeft, setTimeLeft] = useState(6 * 24 * 60 * 60); // 6 days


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
  
      return () => backHandler.remove(); // ✅ Correct way to remove listener
    }, [])
  );
  
  // Countdown timer
  useEffect(() => {
    if (timeLeft <= 0) return;
    const timer = setInterval(() => setTimeLeft((prev) => prev - 1), 1000);
    return () => clearInterval(timer);
  }, [timeLeft]);

  const formatTime = (sec: number) => {
    const days = Math.floor(sec / (3600 * 24));
    const hours = Math.floor((sec % (3600 * 24)) / 3600);
    const minutes = Math.floor((sec % 3600) / 60);
    const seconds = sec % 60;
    return `${days}d ${hours}h ${minutes}m ${seconds}s`;
  };

  const placeBid = (item: AuctionItem) => {
    if (timeLeft <= 0) {
      alert("Auction is closed.");
      return;
    }
    setSelectedItem(item);
    setBidAmount("");
    setModalVisible(true);
  };

  const confirmBid = () => {
    if (!selectedItem) return;
    const newBid = parseFloat(bidAmount);
    if (isNaN(newBid) || newBid <= selectedItem.amount) {
      alert("Your bid must be higher than the current bid.");
      return;
    }

    const timestamp = new Date().toLocaleString();

    setItems((prev) =>
      prev.map((it) =>
        it.id === selectedItem.id
          ? {
              ...it,
              amount: newBid,
              bids: [...(it.bids || []), { amount: newBid, timestamp }],
            }
          : it
      )
    );

    setModalVisible(false);
  };
  const { height } = Dimensions.get('window');
  const isTablet = height > 800; // Simple heuristic for tablet
  return (
    <View style={styles.container}>
      {/* Header with Back button */}

s
              {/* Header */}
              <View
              style={[
                styles.header,
                Platform.select({
                  ios: { marginTop: isTablet ? 60 : 40 },
                  android: { marginTop: isTablet ? 40 : 20 },
                  default: { marginTop: 10 }, // web or other
                }),
              ]}
            >
          <View style={styles.appBar}>
              <TouchableOpacity onPress={() => router.back()}>
                <Ionicons name="arrow-back" size={24} color="#fff" />
              </TouchableOpacity>
              <Text style={styles.appBarTitle}>Auction</Text>
            </View>
            </View>

      {/* Auction Timer */}
      <View style={styles.timerBox}>
        <Text style={styles.timerLabel}>Auction Ends In:</Text>
        <Text style={styles.timerText}>
          {timeLeft > 0 ? formatTime(timeLeft) : "Auction Closed"}
        </Text>
      </View>

      {/* Auction Items */}
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingBottom: 100 }}
        renderItem={({ item }) => {
          const showAll = expanded[item.id];
          const bids = item.bids || [];
          const visibleBids = showAll ? bids : bids.slice(-3);

          return (
            <View style={styles.card}>
              <Ionicons name="cube-outline" size={40} color="#007bff" />
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={styles.title}>Lot #{item.lot}</Text>
                <Text style={styles.desc}>{item.description}</Text>
                <Text style={styles.qty}>Qty: {item.qty}</Text>
                <Text style={styles.amount}>
                  Current Bid: E{item.amount.toFixed(2)}
                </Text>

                {/* Bid History */}
                {bids.length > 0 && (
                <View style={styles.historyWrapper}>
                    {/* Divider */}
                    <View style={styles.divider} />

                    <View
                    style={[
                        styles.historyBox,
                        showAll && bids.length > 3 ? { maxHeight: 120 } : null,
                    ]}
                    >
                    <FlatList
                        data={visibleBids}
                        keyExtractor={(_, idx) => idx.toString()}
                        renderItem={({ item }) => (
                        <Text style={styles.historyText}>
                            {item.timestamp} - E{item.amount.toFixed(2)}
                        </Text>
                        )}
                        scrollEnabled={showAll && bids.length > 3}
                        showsVerticalScrollIndicator={false}
                    />
                    </View>

                    {bids.length > 3 && (
                    <TouchableOpacity
                        onPress={() =>
                        setExpanded((prev) => ({
                            ...prev,
                            [item.id]: !prev[item.id],
                        }))
                        }
                    >
                        <Text style={styles.toggleHistory}>
                        {showAll ? "Hide bids ▲" : "View all bids ▼"}
                        </Text>
                    </TouchableOpacity>
                    )}
                </View>
                )}

              </View>

              <TouchableOpacity
                style={[
                  styles.bidButton,
                  timeLeft <= 0 && { backgroundColor: "#aaa" },
                ]}
                onPress={() => placeBid(item)}
                disabled={timeLeft <= 0}
              >
                <Text style={styles.bidText}>
                  {timeLeft <= 0 ? "Closed" : "Place Bid"}
                </Text>
              </TouchableOpacity>
            </View>
          );
        }}
      />

      {/* Bid Modal */}
      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            {selectedItem && (
              <>
                <Text style={styles.modalTitle}>
                  Place Bid - Lot #{selectedItem.lot}
                </Text>
                <Text style={{ marginBottom: 10 }}>
                  {selectedItem.description}
                </Text>
                <Text>
                  Current Highest Bid: E{selectedItem.amount.toFixed(2)}
                </Text>

                <TextInput
                  style={styles.input}
                  placeholder="Enter your bid"
                  keyboardType="numeric"
                  value={bidAmount}
                  onChangeText={setBidAmount}
                />

                <View style={styles.modalActions}>
                  <TouchableOpacity
                    style={styles.confirmButton}
                    onPress={confirmBid}
                  >
                    <Text style={{ color: "white", fontWeight: "bold" }}>
                      Submit Bid
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.confirmButton, { backgroundColor: "#999" }]}
                    onPress={() => setModalVisible(false)}
                  >
                    <Text style={{ color: "white" }}>Cancel</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f4f6f9" },

  header: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#007bff",
    paddingVertical: 14,
    paddingHorizontal: 16,
    justifyContent: "space-between",
  },
  headerText: { color: "#fff", fontSize: 18, fontWeight: "bold" },

  timerBox: {
    backgroundColor: "#fff",
    margin: 16,
    padding: 12,
    borderRadius: 10,
    elevation: 2,
    alignItems: "center",
  },
  timerLabel: { fontSize: 14, color: "#666" },
  timerText: { fontSize: 18, fontWeight: "bold", color: "#d9534f" },

  card: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: "#fff",
    padding: 15,
    borderRadius: 10,
    marginHorizontal: 16,
    marginBottom: 12,
    elevation: 2,
  },
  appBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 0,
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  appBarTitle: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
    marginLeft: 12,
  },
  title: { fontWeight: "bold", fontSize: 16 },
  desc: { fontSize: 14, color: "#444" },
  qty: { fontSize: 13, color: "#555" },
  amount: { marginTop: 4, fontWeight: "bold", color: "#007bff" },
  historyBox: { marginTop: 6 },
  historyWrapper: { marginTop: 6 },
  historyText: { fontSize: 12, color: "#666" },
  toggleHistory: {
    marginTop: 4,
    fontSize: 12,
    fontWeight: "600",
    color: "#007bff",
  },

  bidButton: {
    backgroundColor: "#007bff",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    alignSelf: "center",
  },
  bidText: { color: "white", fontWeight: "bold" },

  modalOverlay: {
    flex: 1,
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.5)",
    padding: 20,
  },
  modalBox: {
    backgroundColor: "white",
    borderRadius: 12,
    padding: 20,
  },
  divider: {
    height: 1,
    backgroundColor: "#e0e0e0",
    marginVertical: 8,
  },
  
  modalTitle: { fontSize: 18, fontWeight: "bold", marginBottom: 10 },
  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 6,
    padding: 10,
    marginTop: 10,
    marginBottom: 20,
  },
  modalActions: { flexDirection: "row", justifyContent: "space-between" },
  confirmButton: {
    flex: 1,
    backgroundColor: "#007bff",
    padding: 12,
    borderRadius: 8,
    marginHorizontal: 5,
    alignItems: "center",
  },
});
