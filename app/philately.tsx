import React, { useState, useCallback } from 'react';
import { BackHandler, Dimensions, Platform } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  Modal,
  FlatList,
  ImageSourcePropType,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';

type Stamp = {
  id: string;
  name: string;
  price: number;
  image: ImageSourcePropType;
  qty?: number; // only in cart
};

const mockStamps: Stamp[] = [
  {
    id: '1',
    name: 'King Mswati III Commemorative',
    price: 25.0,
    image: require('../assets/stamps/stamp1.jpg'),
  },
  {
    id: '2',
    name: 'Wildlife of Eswatini',
    price: 15.5,
    image: require('../assets/stamps/stamp2.jpg'),
  },
  {
    id: '3',
    name: 'Traditional Dances Series',
    price: 12.0,
    image: require('../assets/stamps/stamp3.jpg'),
  },
  {
    id: '4',
    name: 'Incwala 1968',
    price: 12.0,
    image: require('../assets/stamps/stamp4.jpg'),
  },
];

export default function philately(): JSX.Element {
  const [cartItems, setCartItems] = useState<Stamp[]>([]);
  const [cartVisible, setCartVisible] = useState(false);
  const [checkoutVisible, setCheckoutVisible] = useState(false);



  const addToCart = (stamp: Stamp) => {
    setCartItems((prev) => {
      const exists = prev.find((item) => item.id === stamp.id);
      if (exists) {
        return prev.map((item) =>
          item.id === stamp.id ? { ...item, qty: (item.qty || 1) + 1 } : item
        );
      }
      return [...prev, { ...stamp, qty: 1 }];
    });
  };

  const removeFromCart = (id: string) => {
    setCartItems((prev) => prev.filter((item) => item.id !== id));
  };

  const changeQuantity = (id: string, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((item) =>
          item.id === id
            ? { ...item, qty: Math.max(1, (item.qty || 1) + delta) }
            : item
        )
        .filter((item) => (item.qty || 1) > 0)
    );
  };

  const getTotal = () => {
    return cartItems
      .reduce((sum, item) => sum + (item.qty || 1) * item.price, 0)
      .toFixed(2);
  };

  const handleCheckout = () => {
    setCartVisible(false);
    setCheckoutVisible(true);
    setCartItems([]);
    setTimeout(() => setCheckoutVisible(false), 3000);
  };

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
        <Text style={styles.appBarTitle}>Philately</Text>
      </View>
  </View>

      <Text style={styles.description}>
        Discover the beauty and history of Eswatini through our exclusive postage stamp collection. Each stamp tells a unique story.
      </Text>

      <FlatList
        data={mockStamps}
        keyExtractor={(item) => item.id}
        numColumns={2}
        columnWrapperStyle={{ justifyContent: 'space-between' }}
        contentContainerStyle={{ paddingBottom: 100 }}
        renderItem={({ item }: { item: Stamp }) => (
          <View style={styles.card}>
            <Image source={item.image} style={styles.stampImage} />
            <Text style={styles.stampTitle}>{item.name}</Text>
            <Text style={styles.price}>E{item.price.toFixed(2)}</Text>
            <TouchableOpacity style={styles.addButton} onPress={() => addToCart(item)}>
              <Text style={styles.addButtonText}>Add to Cart</Text>
            </TouchableOpacity>
          </View>
        )}
      />

      {/* Floating Cart Icon */}
      <TouchableOpacity style={styles.cartIcon} onPress={() => setCartVisible(true)}>
        <Ionicons name="cart-outline" size={28} color="white" />
        {cartItems.length > 0 && (
          <View style={styles.cartBadge}>
            <Text style={styles.cartCount}>{cartItems.length}</Text>
          </View>
        )}
      </TouchableOpacity>

      {/* Cart Modal */}
      <Modal visible={cartVisible} animationType="slide" transparent={true}>
        <View style={styles.modalContainer}>
          <View style={styles.cartModal}>
            <Text style={styles.cartTitle}>Your Cart</Text>

            {cartItems.length === 0 ? (
              <Text style={{ textAlign: 'center', color: '#999' }}>Your cart is empty</Text>
            ) : (
              <FlatList
                data={cartItems}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                  <View style={styles.cartItem}>
                    <Text style={{ flex: 1 }}>{item.name}</Text>
                    <Text style={{ width: 60 }}>E{item.price.toFixed(2)}</Text>
                    <View style={styles.qtyControl}>
                      <TouchableOpacity onPress={() => changeQuantity(item.id, -1)}>
                        <Text style={styles.qtyBtn}>−</Text>
                      </TouchableOpacity>
                      <Text style={{ marginHorizontal: 8 }}>{item.qty}</Text>
                      <TouchableOpacity onPress={() => changeQuantity(item.id, 1)}>
                        <Text style={styles.qtyBtn}>+</Text>
                      </TouchableOpacity>
                    </View>
                    <TouchableOpacity onPress={() => removeFromCart(item.id)}>
                      <Ionicons name="trash" size={18} color="#c62828" />
                    </TouchableOpacity>
                  </View>
                )}
              />
            )}

            <View style={styles.cartFooter}>
              <Text style={styles.totalText}>Total: E{getTotal()}</Text>
              <TouchableOpacity
                style={[styles.addButton, { backgroundColor: '#1f1f1f' }]}
                onPress={handleCheckout}
              >
                <Text style={styles.addButtonText}>Checkout</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.addButton, { backgroundColor: '#999' }]}
                onPress={() => setCartVisible(false)}
              >
                <Text style={styles.addButtonText}>Close</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Checkout Confirmation Modal */}
      <Modal visible={checkoutVisible} animationType="fade" transparent={true}>
        <View style={styles.overlay}>
          <View style={styles.confirmationModal}>
            <Ionicons name="checkmark-circle-outline" size={64} color="#4BB543" />
            <Text style={{ fontSize: 18, fontWeight: 'bold', marginVertical: 10 }}>
              Payment Successful
            </Text>
            <Text style={{ fontSize: 14, color: '#555' }}>
              Thank you for your purchase!
            </Text>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#fff' },
  header: { fontSize: 24, fontWeight: 'bold', marginBottom: 10, color: '#000' },
  description: { fontSize: 14, color: '#000', marginBottom: 20 },
  card: {
    backgroundColor: '#000',
    width: '48%',
    borderRadius: 8,
    padding: 10,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  stampImage: {
    width: '100%',
    height: 100,
    resizeMode: 'cover',
    borderRadius: 6,
    marginBottom: 10,
  },
  stampTitle: {
    fontWeight: 'bold',
    fontSize: 13,
    color: '#fff',
    marginBottom: 4,
  },
  price: {
    fontSize: 12,
    marginBottom: 10,
    color: '#d4af37',
  },
  addButton: {
    backgroundColor: '#d4af37',
    paddingVertical: 8,
    borderRadius: 6,
    alignItems: 'center',
    margin: 4,
  },
  addButtonText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  cartIcon: {
    position: 'absolute',
    bottom: 30,
    right: 20,
    backgroundColor: '#000',
    padding: 12,
    borderRadius: 30,
    elevation: 5,
  },
  cartBadge: {
    position: 'absolute',
    top: -5,
    right: -5,
    backgroundColor: '#d62828',
    borderRadius: 10,
    paddingHorizontal: 6,
  },
  cartCount: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#000000aa',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  cartModal: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 20,
    maxHeight: '80%',
  },
  cartTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  cartItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  qtyControl: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 8,
  },
  qtyBtn: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  cartFooter: {
    marginTop: 16,
  },
  totalText: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  confirmationModal: {
    backgroundColor: 'white',
    padding: 30,
    borderRadius: 16,
    alignItems: 'center',
  },
  appBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingTop: 0,
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  appBarTitle: {
    color: '#000',
    fontSize: 20,
    fontWeight: 'bold',
    marginLeft: 12,
  },
});
