import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, FlatList, RefreshControl, StyleSheet, TouchableOpacity } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { BackHandler, Platform, Dimensions } from 'react-native';
import { ScrollView, } from 'react-native-gesture-handler';
type NotificationItem = {
  title: string;
  message: string;
  timestamp: string;
};

export default function InboxScreen() {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const router = useRouter();

  const loadNotifications = async () => {
    try {
      const stored = await AsyncStorage.getItem('notifications');
      if (stored) {
        const parsed: NotificationItem[] = JSON.parse(stored);
        setNotifications(parsed);
      } else {
        setNotifications([]);
      }
    } catch (err) {
      console.error('Failed to load notifications:', err);
      setNotifications([]);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadNotifications();
    setRefreshing(false);
  }, []);

  useEffect(() => {
    loadNotifications();
  }, []);

  const renderItem = ({ item }: { item: NotificationItem }) => (
    <View style={styles.notification}>
      <Text style={styles.title}>{item.title}</Text>
      <Text style={styles.message}>{item.message}</Text>
      <Text style={styles.timestamp}>{item.timestamp}</Text>
    </View>
  );

  useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        if (router.canGoBack()) {
          router.back();
          return true;
        }
        return false;
      };
      const subscription = BackHandler.addEventListener(
        'hardwareBackPress',
        onBackPress
      );
      return () => subscription.remove();
    }, [router])
  );

  const { height } = Dimensions.get('window');
  const isTablet = height > 800;

  // Header as a ListHeaderComponent
  const renderHeader = () => (
    <View
      style={{
        marginTop: Platform.select({ ios: isTablet ? 60 : 40, android: isTablet ? 40 : 20, default: 10 }),
      }}
    >
      <View style={styles.appBar}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#000" />
        </TouchableOpacity>
        <Text style={styles.appBarTitle}>Inbox</Text>
      </View>
    </View>
  );

  const renderFooter = () =>
    notifications.length > 0 ? (
      <TouchableOpacity
        style={styles.clearButton}
        onPress={async () => {
          await AsyncStorage.removeItem('notifications');
          setNotifications([]);
        }}
      >
        <Text style={{ color: 'red', fontWeight: 'bold' }}>Clear All</Text>
      </TouchableOpacity>
    ) : null;

  return (
    <FlatList
      data={notifications}
      keyExtractor={(_, index) => index.toString()}
      renderItem={renderItem}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      contentContainerStyle={[styles.container, { paddingBottom: 60 }]}
      ListHeaderComponent={renderHeader}
      ListEmptyComponent={<Text style={styles.emptyText}>No notifications yet.</Text>}
      ListFooterComponent={renderFooter}
    />
  );
}


const styles = StyleSheet.create({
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
  container: {
    padding: 16,
    paddingBottom: 60,
  },
  notification: {
    backgroundColor: '#111',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 3,
    borderLeftColor: '#d4af37',
  },
  title: {
    color: '#d4af37',
    fontWeight: 'bold',
    fontSize: 16,
  },
  message: {
    color: '#fff',
    marginTop: 4,
  },
  timestamp: {
    color: '#aaa',
    fontSize: 12,
    marginTop: 6,
  },
  emptyText: {
    textAlign: 'center',
    color: '#666',
    marginTop: 40,
    fontStyle: 'italic',
  },
  clearButton: {
    alignSelf: 'center',
    marginVertical: 10,
  },
});
