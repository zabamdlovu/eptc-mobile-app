import { View, Text, StyleSheet, Image, ScrollView, TouchableOpacity } from 'react-native'
import React, {useCallback} from 'react'
import {router} from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { BackHandler, Platform, Dimensions } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

export default function about() {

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

    <ScrollView style={styles.container}>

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
        <Text style={styles.appBarTitle}>About</Text>
      </View>
  </View>
        <Image
          source={require('../assets/images/logo.png')} // Replace with your logo path
          style={styles.logo}
          resizeMode="contain"
        />
        <Text style={styles.title}>Eswatini Post & Telecommunications Corporation</Text>
        <Text style={styles.subtitle}>Connecting Eswatini to the world.</Text>
        
        <Text style={styles.sectionTitle}>About Us</Text>
        <Text style={styles.paragraph}>
          Eswatini Post & Telecommunications Corporation (EPTC) is a government-owned company committed
          to delivering innovative, efficient, and customer-focused postal and telecommunications services
          across Eswatini. With decades of experience, EPTC plays a vital role in national development through
          reliable communication infrastructure.
        </Text>
  
        <Text style={styles.sectionTitle}>Our Mission</Text>
        <Text style={styles.paragraph}>
          To provide accessible, affordable, and quality communication solutions that empower individuals,
          businesses, and communities across Eswatini.
        </Text>
  
        <Text style={styles.sectionTitle}>Contact Us</Text>
        <Text style={styles.paragraph}>
          📍 Mbabane, Eswatini{"\n"}
          📞 +268 2405 2000{"\n"}
          📧 info@eptc.co.sz{"\n"}
          🌐 www.eptc.co.sz
        </Text>
  
        <Text style={styles.footer}>© 2025 Eswatini Post & Telecommunications Corporation. All rights reserved.</Text>
      </ScrollView>
    );
  };
  
  const styles = StyleSheet.create({
    container: {
      padding: 20,
      backgroundColor: '#ffffff',
      //alignItems: 'center',
    },

    logo: {
      width: 80,
      height: 80,
      marginBottom: 10,
      
    },
    title: {
      fontSize: 22,
      fontWeight: '700',
      textAlign: 'center',
      color: '#333',
    },
    subtitle: {
      fontSize: 16,
      fontStyle: 'italic',
      color: '#666',
      marginVertical: 10,
      textAlign: 'center',
    },
    sectionTitle: {
      marginTop: 10,
      fontSize: 18,
      fontWeight: '600',
      alignSelf: 'center',
      color: '#2a2a2a',
    },
    paragraph: {
      fontSize: 15,
      lineHeight: 22,
      color: '#444',
      marginTop: 6,
      textAlign: 'center',
      alignSelf: 'center',
    },
    footer: {
      marginTop: 20,
      fontSize: 13,
      color: '#999',
      textAlign: 'center',
    },
    appBar: {
      flexDirection: 'row',
      alignItems: 'center',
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
  

  