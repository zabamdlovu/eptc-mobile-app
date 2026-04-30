import React, { useRef } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  Alert,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface Props {
  visible: boolean;
  numbers: string[];
  selected: string;
  onSelect: (tel: string) => void;
  onDelete: (tel: string) => void;
  onClose: () => void;
}

export default function PhoneNumberManagerModal({
  visible,
  numbers,
  selected,
  onSelect,
  onDelete,
  onClose,
}: Props) {
  const disabled = numbers.length === 1;

  // Keep animated values per item in a ref map
  const animations = useRef<{ [key: string]: Animated.Value }>({}).current;

  const getAnimation = (key: string) => {
    if (!animations[key]) {
      animations[key] = new Animated.Value(1); // full visible by default
    }
    return animations[key];
  };

  const confirmDelete = (tel: string) => {
    if (disabled) return;

    Alert.alert('Confirm Delete', `Remove ${tel}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => animateAndDelete(tel),
      },
    ]);
  };

  const animateAndDelete = (tel: string) => {
    const animation = getAnimation(tel);

    Animated.timing(animation, {
      toValue: 0,
      duration: 300,
      useNativeDriver: false,
    }).start(() => {
      // Once animation is done, call onDelete prop to update parent state
      onDelete(tel);
      // Optional: cleanup animated value
      delete animations[tel];
    });
  };

  const renderItem = ({ item }: { item: string }) => {
    const animation = getAnimation(item);

    const height = animation.interpolate({
      inputRange: [0, 1],
      outputRange: [0, 56], // item height, adjust if needed
    });
    const opacity = animation;

    return (
      <Animated.View style={[styles.numberItem, { height, opacity, overflow: 'hidden' }]}>
        <View
          style={[
            selected === item && styles.selected,
            { flexDirection: 'row', alignItems: 'center', flex: 1, justifyContent: 'space-between' },
          ]}
        >
          <TouchableOpacity
            style={styles.selectTouchable}
            onPress={() => onSelect(item)}
            activeOpacity={0.7}
          >
            <Ionicons
              name={selected === item ? 'radio-button-on' : 'radio-button-off'}
              color={selected === item ? '#d4af37' : '#aaa'}
              size={18}
            />
            <Text
              style={[
                styles.numberText,
                { color: selected === item ? '#d4af37' : 'white' },
              ]}
            >
              {item}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => confirmDelete(item)}
            disabled={disabled}
            style={[styles.deleteButton, { opacity: disabled ? 0.3 : 1 }]}
          >
            <Ionicons name="trash-outline" size={22} color="crimson" />
          </TouchableOpacity>
        </View>
      </Animated.View>
    );
  };

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={styles.overlay}>
        <View style={styles.container}>
          <Text style={styles.title}>Manage My Subscriptions</Text>
          <Text style={styles.helper}>
            Tap a number to select, tap trash icon to delete
          </Text>

          <FlatList
            data={numbers}
            keyExtractor={(item) => item}
            renderItem={renderItem}
            scrollEnabled={numbers.length > 3}
          />

          <TouchableOpacity style={styles.closeButton} onPress={onClose}>
            <Ionicons name="close-circle-outline" size={28} color="white" />
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: '#000a',
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: {
    backgroundColor: '#1e1e1e',
    borderRadius: 14,
    width: '90%',
    padding: 20,
    maxHeight: '70%',
  },
  title: {
    fontSize: 14,
    color: '#d4af37',
    fontWeight: 'bold',
    marginBottom: 4,
  },
  helper: {
    color: '#ccc',
    fontSize: 12,
    marginBottom: 12,
  },
  numberItem: {
    marginVertical: 4,
    borderRadius: 10,
    backgroundColor: '#2a2a2a',
    paddingHorizontal: 12,
    // height is animated
  },
  selectTouchable: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  selected: {
  
    borderWidth: 0,
  },
  numberText: {
    marginLeft: 10,
    fontSize: 16,
  },
  deleteButton: {
    marginLeft: 12,
    padding: 6,
    borderRadius: 6,
  },
  closeButton: {
    marginTop: 12,
    alignSelf: 'center',
  },
});
