import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  Image,
  ScrollView,
  Modal,
  ActivityIndicator,
  Linking,
  Platform,
  ToastAndroid,
  Alert,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as MailComposer from 'expo-mail-composer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import { BackHandler, Dimensions } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';

const STORAGE_KEY = 'faultReports';

export default function FaultReportingScreen() {
  const [description, setDescription] = useState('');
  const [type, setType] = useState('Internet');
  const [image, setImage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [sendMethodModal, setSendMethodModal] = useState(false);
  const [refNumber, setRefNumber] = useState('');
  const [history, setHistory] = useState<
  { reference: string; type: string; timestamp: string; description: string; image: string | null }[]
>([]);


  const faultTypes = ['Internet', 'Telephone', 'PABX'];

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      base64: false,
      quality: 0.5,
    });

    if (!result.canceled) {
      setImage(result.assets[0].uri);
    }
  };

  const generateReference = () => 'FT-' + Math.floor(100000 + Math.random() * 900000);

  const finalizeTicket = async (ref: string) => {
    setSubmitting(true);
    const newTicket = {
      reference: ref,
      type,
      timestamp: new Date().toLocaleString(),
      description,
      image,
    };

    try {
      const existingRaw = await AsyncStorage.getItem(STORAGE_KEY);
      const parsed = existingRaw ? JSON.parse(existingRaw) : [];
      const updated = [newTicket, ...parsed];
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      setModalVisible(true);
      setDescription('');
      setImage(null);
    } catch (e) {
      console.error('Saving fault failed:', e);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async () => {
    if (!description.trim()) return;
    setRefNumber(generateReference());
    setSendMethodModal(true);
  };

  const shareViaEmail = async () => {
    const options: MailComposer.MailComposerOptions = {
      recipients: ['complaints@sptc.co.sz'],
      subject: `Fault Report - ${type}`,
      body: `Reference: ${refNumber}\nType: ${type}\nDescription: ${description}`,
      attachments: image ? [image] : [],
    };

    const isAvailable = await MailComposer.isAvailableAsync();
    if (isAvailable) {
      await MailComposer.composeAsync(options);
      setSendMethodModal(false);
      finalizeTicket(refNumber);
    } else {
      Alert.alert('Error', 'Email app is not available on this device.');
    }
  };

  const shareViaWhatsApp = async () => {
    const message = `Reference: ${refNumber}\nType: ${type}\nDescription: ${description}`;
    const waURL = `https://wa.me/26878092200?text=${encodeURIComponent(message)}`;

    const supported = await Linking.canOpenURL('whatsapp://send');
    if (supported) {
      await Linking.openURL(waURL);
      setSendMethodModal(false);
      finalizeTicket(refNumber);
    } else {
      const toast = 'WhatsApp is not installed on this device.';
      Platform.OS === 'android' ? ToastAndroid.show(toast, ToastAndroid.SHORT) : Alert.alert('Error', toast);
    }
  };

  const loadHistory = async () => {
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      if (stored) setHistory(JSON.parse(stored));
    } catch (e) {
      console.error('Failed to load history:', e);
    }
  };

  const clearHistory = async () => {
    await AsyncStorage.removeItem(STORAGE_KEY);
    setHistory([]);
  };

  

  useEffect(() => {
    loadHistory();
  }, [modalVisible]);

  useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        if (router.canGoBack()) {
          router.back(); // Navigate back
          return true; // Prevent default exit
        }
        return false; // Let default behavior occur
      };
  
      // Add listener and store subscription
      const subscription = BackHandler.addEventListener(
        'hardwareBackPress',
        onBackPress
      );
  
      // Cleanup on unfocus
      return () => subscription.remove();
    }, [router])
  );

  const { height } = Dimensions.get('window');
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
        <Text style={styles.appBarTitle}>Report Fault</Text>
      </View>
  </View>

      <Text style={styles.label}>Issue Type</Text>
      <View style={styles.radioGroup}>
        {faultTypes.map((t) => (
          <TouchableOpacity
            key={t}
            onPress={() => setType(t)}
            style={[styles.radioOption, { borderColor: type === t ? '#d4af37' : '#ccc' }]}
          >
            <Text style={{ color: type === t ? '#d4af37' : '#000' }}>{t}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.label}>More Details</Text>
      <TextInput
        style={styles.textArea}
        placeholder="Describe the issue..."
        value={description}
        onChangeText={setDescription}
        multiline
      />

      <TouchableOpacity style={styles.imageButton} onPress={pickImage}>
        <Text style={{ color: '#000' }}>{image ? 'Change Screenshot' : 'Add Screenshot'}</Text>
      </TouchableOpacity>

      {image && <Image source={{ uri: image }} style={styles.previewImage} />}

      <TouchableOpacity
        onPress={handleSubmit}
        style={[styles.submitButton, { opacity: submitting ? 0.6 : 1 }]}
        disabled={submitting}
      >
        {submitting ? (
          <ActivityIndicator color="#000" />
        ) : (
          <Text style={styles.buttonText}>Submit Fault</Text>
        )}
      </TouchableOpacity>

      {history.length > 0 && (
        <View style={styles.historyBox}>
          <Text style={styles.historyTitle}>📋 Fault Ticket History</Text>
          <ScrollView style={{ maxHeight: 200 }}>
            {history.map((ticket, index) => (
              <View key={index} style={styles.ticketCard}>
                <Text style={styles.ticketText}>Ref: {ticket.reference}</Text>
                <Text style={styles.ticketText}>Type: {ticket.type}</Text>
                <Text style={styles.ticketText}>Time: {ticket.timestamp}</Text>
                <Text style={styles.ticketText}>Note: {ticket.description}</Text>
              </View>
            ))}
          </ScrollView>
          <TouchableOpacity onPress={clearHistory}>
            <Text style={{ color: 'red', textAlign: 'right', marginTop: 8 }}>Clear History</Text>
          </TouchableOpacity>
        </View>
      )}

      <Modal visible={modalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Ionicons name="checkmark-circle-outline" size={48} color="green" />
            <Text style={{ fontSize: 18, fontWeight: 'bold', marginVertical: 10 }}>
              Fault Logged Successfully
            </Text>
            <Text style={{ marginBottom: 10, textAlign: 'center' }}>
              Ref: {refNumber}{"\n"}Our technical team will contact you shortly.
            </Text>
            <TouchableOpacity onPress={() => setModalVisible(false)} style={{ marginTop: 10 }}>
              <Text style={{ color: '#d4af37', fontWeight: 'bold' }}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={sendMethodModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={{ fontSize: 16, fontWeight: 'bold', marginBottom: 12 }}>
              Choose how to send this fault
            </Text>
            <TouchableOpacity onPress={shareViaEmail} style={{ marginBottom: 10 }}>
              <Text style={{ color: '#000', fontWeight: 'bold' }}>Send via Email</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={shareViaWhatsApp}>
              <Text style={{ color: 'green', fontWeight: 'bold' }}>Send via WhatsApp</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setSendMethodModal(false)} style={{ marginTop: 20 }}>
              <Text style={{ color: 'red' }}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#fff' },
  appBar: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  appBarTitle: { color: '#000', fontSize: 20, fontWeight: 'bold', marginLeft: 12 },
  label: { fontWeight: 'bold', marginTop: 10, marginBottom: 5, color: '#000' },
  radioGroup: { flexDirection: 'row', marginBottom: 15, gap: 8 },
  radioOption: { borderWidth: 1, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 8 },
  textArea: {
    borderColor: '#ccc',
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    minHeight: 100,
    textAlignVertical: 'top',
    marginBottom: 12,
  },
  imageButton: {
    borderWidth: 1,
    borderColor: '#d4af37',
    padding: 10,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 10,
  },
  previewImage: {
    width: '100%',
    height: 150,
    borderRadius: 8,
    marginBottom: 10,
  },
  submitButton: {
    backgroundColor: '#d4af37',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  buttonText: { fontWeight: 'bold', color: '#000' },
  modalOverlay: {
    flex: 1,
    backgroundColor: '#00000099',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalCard: {
    backgroundColor: '#fff',
    padding: 24,
    borderRadius: 16,
    alignItems: 'center',
    width: '80%',
  },
  historyBox: {
    marginTop: 24,
    padding: 12,
    borderWidth: 1,
    borderColor: '#eee',
    borderRadius: 10,
    backgroundColor: '#fafafa',
  },
  historyTitle: {
    fontWeight: 'bold',
    fontSize: 16,
    marginBottom: 10,
  },
  ticketCard: {
    padding: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#ddd',
  },
  ticketText: {
    fontSize: 13,
    color: '#333',
  },
});
