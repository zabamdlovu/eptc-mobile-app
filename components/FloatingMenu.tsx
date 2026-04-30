import React, { useContext, useState, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Linking, Animated, Easing, Alert } from 'react-native';
import { BlurView } from 'expo-blur';
import { Ionicons, FontAwesome5, MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { AuthContext } from '../contexts/AuthContext';

export default function FloatingMenu() {
  const { isGuest, signOut, userMSISDN, email } = useContext(AuthContext);
  const [visible, setVisible] = useState(false);
  const slideAnim = useRef(new Animated.Value(300)).current;

  // Consider user "logged in" if not guest and has either mobile or email
  const isLoggedIn = !isGuest && (userMSISDN || email);

  const toggleMenu = () => {
    if (visible) {
      Animated.timing(slideAnim, {
        toValue: 300,
        duration: 200,
        useNativeDriver: false,
        easing: Easing.ease,
      }).start(() => setVisible(false));
    } else {
      setVisible(true);
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: false,
        easing: Easing.out(Easing.ease),
      }).start();
    }
  };

  const actions = [
    ...(isLoggedIn
      ? [
          {
            icon: <Ionicons name="log-out-outline" size={22} color="#fff" />,
            text: 'Sign Out',
            action: () => {
              toggleMenu();
              signOut();
              Alert.alert('Signed Out', 'You have been signed out.');
              router.replace('/guest');
            },
          },
        ]
      : [
          {
            icon: <Ionicons name="log-in-outline" size={22} color="#fff" />,
            text: 'Sign In / Register',
            action: () => router.push('/login'),
          },
        ]),
    {
      icon: <Ionicons name="checkmark-circle" size={22} color="#fff" />,
      text: 'Status Check',
      action: () => router.push('/status_check'),
    },
    {
      icon: <FontAwesome5 name="whatsapp" size={22} color="#fff" />,
      text: 'WhatsApp',
      action: () => Linking.openURL('https://wa.me/26878092200'),
    },
    {
      icon: <Ionicons name="call" size={22} color="#fff" />,
      text: 'Call',
      action: () => Linking.openURL('tel:8002000'),
    },
    {
      icon: <MaterialIcons name="email" size={22} color="#fff" />,
      text: 'Email',
      action: () => Linking.openURL('mailto:complaints@sptc.co.sz'),
    },
    {
      icon: <Ionicons name="globe-outline" size={22} color="#fff" />,
      text: 'Website',
      action: () => Linking.openURL('https://www.sptc.co.sz/'),
    },
    {
      icon: <Ionicons name="information-circle-outline" size={22} color="#fff" />,
      text: 'About',
      action: () => router.push('/about'),
    },
  ];

  return (
    <View style={styles.container}>
      {visible && (
        <Animated.View style={[styles.menu, { transform: [{ translateY: slideAnim }] }]}>
          <BlurView intensity={60} tint="dark" style={styles.blur}>
            {actions.map((item, index) => (
              <TouchableOpacity
                key={index}
                style={styles.menuItem}
                onPress={() => {
                  toggleMenu();
                  item.action();
                }}
              >
                {item.icon}
                <Text style={styles.menuText}>{item.text}</Text>
              </TouchableOpacity>
            ))}
          </BlurView>
        </Animated.View>
      )}

      <TouchableOpacity style={styles.fab} onPress={toggleMenu}>
        <Ionicons name={visible ? 'close' : 'add'} size={24} color="#fff" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 30,
    right: 20,
    alignItems: 'flex-end',
    zIndex: 1000,
  },
  fab: {
    backgroundColor: '#000',
    padding: 16,
    borderRadius: 28,
    elevation: 6,
    zIndex: 10,
  },
  menu: {
    position: 'absolute',
    bottom: 70,
    right: 0,
    width: 260,
    borderRadius: 16,
    overflow: 'hidden',
  },
  blur: {
    backgroundColor: 'rgba(0,0,0,0.5)',
    padding: 12,
    borderRadius: 16,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
  },
  menuText: {
    color: 'white',
    marginLeft: 10,
    fontSize: 14,
    flexShrink: 1,
  },
});
