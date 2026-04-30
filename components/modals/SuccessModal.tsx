import React from 'react';
import { Modal, View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Ionicons from "@expo/vector-icons/Ionicons";
type SuccessModalProps = {
  visible: boolean;
  reference?: string;
  onClose: () => void;
};

export default function SuccessModal({ visible, reference, onClose }: SuccessModalProps) {
  return (

  <Modal animationType="fade" transparent visible={visible}>
    <View style={styles.overlay}>
      <View style={styles.successBox}>
        <Ionicons name="checkmark-circle-outline" size={64} color="#4BB543" />
        <Text style={{ fontSize: 18, fontWeight: "bold", marginVertical: 10 }}>
          Payment Successful
        </Text>
        <Text>Thank you for your payment!</Text>
        <TouchableOpacity
          style={{ marginTop: 15 }}
          onPress={() => onClose()}
        >
          <Text style={{ color: "#4BB543", fontWeight: "bold" }}>Close</Text>
        </TouchableOpacity>
      </View>
    </View>
  </Modal>

      
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },

  successBox: {
    width: 280,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  
  modal: {
    backgroundColor: '#222',
    borderRadius: 12,
    padding: 24,
    width: '80%',
    alignItems: 'center',
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#d4af37',
    marginBottom: 12,
  },
  message: {
    fontSize: 16,
    color: '#fff',
    marginBottom: 8,
    textAlign: 'center',
  },
  reference: {
    fontSize: 14,
    color: '#ccc',
    marginBottom: 20,
    textAlign: 'center',
  },
  button: {
    backgroundColor: '#d4af37',
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 30,
  },
  buttonText: {
    fontWeight: 'bold',
    color: '#000',
    fontSize: 16,
  },
});
