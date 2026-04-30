import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  Pressable,
  Platform,
  Dimensions,
  BackHandler,
  Linking,
} from 'react-native';
import { Ionicons, FontAwesome5 } from '@expo/vector-icons';
import FontAwesome6 from '@expo/vector-icons/FontAwesome6';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import * as Font from 'expo-font';
import { SearchBar } from 'react-native-elements';
import { useFocusEffect } from '@react-navigation/native';
import { router } from 'expo-router';
import FloatingMenu from '@/components/FloatingMenu';

export default function Guest() {
  const [applyModalVisible, setApplyModalVisible] = useState(false);
  const [modalBuyPay, setModalBuyPay] = useState(false);
  const [fontsLoaded, setFontsLoaded] = useState(false);
  const [search, setSearch] = useState('');
  const [currentAdIndex, setCurrentAdIndex] = useState(0);

  const scrollRef = useRef<ScrollView>(null);
  const screenWidth = Dimensions.get('window').width;
  const { height } = Dimensions.get('window');
  const isTablet = height > 800;

  const ads = [
    { id: 1, image: require('../assets/images/ad1.jpg') },
    { id: 2, image: require('../assets/images/ad2.jpg') },
  ];

  const routes = [
    { id: '1', name: 'Broadband', path: '/broad_band', icon: 'wifi-outline' },
    { id: '2', name: 'Broadband Packages', path: '/broad_band_packages', icon: 'albums-outline' },
    { id: '3', name: 'Voucher Recharge', path: '/broad_band', icon: 'card-outline' },
    { id: '4', name: 'Account Payments', path: '/payments_history', icon: 'cash-outline' },
    { id: '6', name: 'Report Fault', path: '/fault_reporting', icon: 'warning-outline' },
    { id: '7', name: 'Courier Service', path: '/courier', icon: 'cube-outline' },
    { id: '8', name: 'Postal Services', path: '/postal', icon: 'mail-outline' },
    { id: '10', name: 'Status Check', path: '/status_check', icon: 'search-outline' },
    { id: '12', name: 'Whistle Blowing', path: '/whistle_blowing', icon: 'megaphone-outline' },
    { id: '13', name: 'Takealot', path: '/takealot', icon: 'cart-outline' },
    { id: '15', name: 'About', path: '/about', icon: 'information-circle-outline' },
  ];

  useEffect(() => {
    (async () => {
      await Font.loadAsync({
        ...Ionicons.font,
        ...FontAwesome5.font,
        ...FontAwesome6.font,
        ...MaterialCommunityIcons.font,
      });
      setFontsLoaded(true);
    })();
  }, []);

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
      return () => backHandler.remove();
    }, [])
  );

  useEffect(() => {
    const interval = setInterval(() => {
      const nextIndex = (currentAdIndex + 1) % ads.length;
      setCurrentAdIndex(nextIndex);
      scrollRef.current?.scrollTo({ x: nextIndex * screenWidth, animated: true });
    }, 4000);
    return () => clearInterval(interval);
  }, [currentAdIndex]);

  if (!fontsLoaded) return null;
  const filteredRoutes = routes.filter((route) =>
  route.name.toLowerCase().includes(search.toLowerCase())
);

  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 100 }}>
        {/* Header */}
        <View
          style={[
            styles.header,
            Platform.select({
              ios: { marginTop: isTablet ? 60 : 40 },
              android: { marginTop: isTablet ? 40 : 20 },
              default: { marginTop: 10 },
            }),
          ]}
        >

      <SearchBar
          platform={Platform.OS as 'android' | 'ios'}
          containerStyle={{
            backgroundColor: 'black',
            flex: 1,
            borderTopLeftRadius: 6,
            borderBottomLeftRadius: 6,
          }}
          inputContainerStyle={{ backgroundColor: '#000' }}
          inputStyle={{ color: 'white' }}
          placeholder="Search..."
          onChangeText={setSearch}
          value={search}
          placeholderTextColor="#d4af3799"
          searchIcon={{ name: 'search', size: 20, color: '#d4af37' }}
        />
        <TouchableOpacity onPress={() => setApplyModalVisible(true)} style={{ padding: 16 }}>
              <Text style={styles.applyText}>Apply Online</Text>
        </TouchableOpacity>
      </View>
      {search.length > 0 && (
        <View style={styles.searchResults}>
          <ScrollView
            nestedScrollEnabled
            style={{ maxHeight: 250 }}
            showsVerticalScrollIndicator={false}
          >
            {filteredRoutes.length > 0 ? (
              filteredRoutes.map((route) => (
                <TouchableOpacity
                  key={route.id}
                  style={styles.resultItem}
                  onPress={() => {
                    router.push(route.path);
                    setSearch('');
                  }}
                >
                  <Ionicons name={route.icon} size={18} color="#d4af37" />
                  <Text style={styles.resultText}>{route.name}</Text>
                </TouchableOpacity>
              ))
            ) : (
              <Text style={styles.noResultText}>No routes found</Text>
            )}
          </ScrollView>
        </View>
      )}
        <View>  

          {/* Apply Online Modal */}
          <View style={styles.userInfo}>
            <Modal
              animationType="slide"
              transparent={true}
              visible={applyModalVisible}
              onRequestClose={() => setApplyModalVisible(false)}
            >
              <View style={styles.modalOverlay}>
                <View style={styles.modalView}>
                  <Text style={styles.modalTitle}>Choose Application Type</Text>

                  <TouchableOpacity style={styles.optionButton} onPress={() => Linking.openURL('https://whatsform.com/crz_fh')}>
                    <Text style={styles.optionText}>Prepaid</Text>
                  </TouchableOpacity>

                  <TouchableOpacity style={styles.optionButton} onPress={() => Linking.openURL('https://whatsform.com/qe0sy9')}>
                    <Text style={styles.optionText}>Postpaid</Text>
                  </TouchableOpacity>

                  <Pressable onPress={() => setApplyModalVisible(false)}>
                    <Ionicons name="close-circle-outline" size={24} color="white" />
                  </Pressable>
                </View>
              </View>
            </Modal>
          </View>
        </View>

        {/* Scrolling Adverts */}
        <View style={{ height: 100 }}>
          <ScrollView
            ref={scrollRef}
            horizontal
            pagingEnabled
            scrollEnabled={false}
            showsHorizontalScrollIndicator={false}
          >
            {ads.map((ad) => (
              <Image key={ad.id} source={ad.image} style={{ width: screenWidth, height: 100, resizeMode: 'contain' }} />
            ))}
          </ScrollView>
        </View>

        {/* Buy or Pay / Live Chat */}
        <View style={styles.actionRow}>
          <TouchableOpacity style={styles.button} onPress={() => setModalBuyPay(true)}>
            <Text style={styles.textStyle}>Buy or Pay</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.button} onPress={() => Linking.openURL('https://wa.me/26878092000')}>
            <Ionicons name="chatbubble-ellipses-outline" size={16} color="white" style={{ marginRight: 6 }} />
            <Text style={styles.textStyle}>Live Chat</Text>
          </TouchableOpacity>
        </View>

        {/* Services */}
        <View style={styles.servicesGrid}>
          <TouchableOpacity style={styles.serviceCard} onPress={() => router.push('/broad_band')}>
            <Image source={require('../assets/icons/telecom.png')} style={styles.takealotLogo} resizeMode="contain" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.serviceCard} onPress={() => router.push('/postal')}>
            <Image source={require('../assets/icons/eswatinipost.png')} style={styles.takealotLogo} resizeMode="contain" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.serviceCard} onPress={() => router.push('/courier')}>
            <Image source={require('../assets/icons/phutfumani.png')} style={styles.takealotLogo} resizeMode="contain" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.serviceCard} onPress={() => router.push('/takealot')}>
            <Image source={require('../assets/icons/takealot.png')} style={styles.takealotLogo} resizeMode="contain" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.serviceCard} onPress={() => router.push('/fault_reporting')}>
            <FontAwesome6 name="screwdriver-wrench" size={16} color="#d4af37" />
            <Text style={styles.serviceText}>Faults</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.serviceCard} onPress={() => Linking.openURL('tel:8002323')}>
            <MaterialCommunityIcons name="whistle" size={16} color="#d4af37" />
            <Text style={styles.serviceText}>Whistle</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      <View style={styles.fabContainer}>
        <FloatingMenu />
      </View>

      {/* Buy or Pay Modal */}
      <Modal visible={modalBuyPay} transparent animationType="slide" onRequestClose={() => setModalBuyPay(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalView}>
            <Text style={styles.modalTitle}>Choose an option</Text>
            <TouchableOpacity style={styles.optionButton} onPress={() => { setModalBuyPay(false); router.push('/broad_band'); }}>
              <Text style={styles.optionText}>Account Payments</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.optionButton} onPress={() => { setModalBuyPay(false); router.push('/broad_band_packages'); }}>
              <Text style={styles.optionText}>Broadband Packages</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.optionButton, { backgroundColor: '#444' }]} onPress={() => setModalBuyPay(false)}>
              <Text style={{ color: '#fff' }}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const colors = {
  background: '#000',
  card: '#1a1a1a',
  text: '#d4af37',
  accent: '#d4af37',
};

const styles = StyleSheet.create({
  container: { flex: 1, padding: 8 },
  header: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  searchResults: { maxHeight: 250, backgroundColor: '#111', borderRadius: 6, padding: 4 },
  resultItem: { padding: 10, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 0.5, borderBottomColor: '#333' },
  resultText: { marginLeft: 10, color: 'white' },
  userInfo: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'black' },
  applyText: { color: 'white', fontWeight: 'bold' },
  actionRow: { flexDirection: 'row', justifyContent: 'space-between', marginVertical: 16 },
  button: { backgroundColor: colors.accent, padding: 12, borderRadius: 30, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', flex: 1, margin: 4 },
  textStyle: { color: 'white', fontWeight: 'bold' },
  servicesGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: 12 },
  serviceCard: { width: '30%', backgroundColor: '#fff', borderRadius: 8, paddingVertical: 16, marginBottom: 12, alignItems: 'center', justifyContent: 'center' },
  serviceText: { color: '#000', fontWeight: 'bold', fontSize: 12 },
  takealotLogo: { width: 100, height: 36 },
  fabContainer: { position: 'absolute', bottom: 20, right: 20},
  modalOverlay: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.7)' },
  modalView: { backgroundColor: '#1a1a1a', borderRadius: 20, padding: 20, borderWidth: 1, borderColor: colors.accent, alignItems: 'center' },
  modalTitle: { color: 'white', fontWeight: 'bold', marginBottom: 10 },
  optionButton: { backgroundColor: colors.accent, padding: 12, borderRadius: 30, marginTop: 10, alignItems: 'center', width: 200 },
  optionText: { color: 'white' },
  noResultText: { color: 'white', padding: 10, textAlign: 'center' },
});
