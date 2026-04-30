import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import termsData from '../assets/data/terms.json';

export default function TermsScreen() {
  const [terms, setTerms] = useState<any>(termsData);
  const [hasScrolledToBottom, setHasScrolledToBottom] = useState(false);
  const router = useRouter();


  const handleScroll = (event: any) => {
    const { layoutMeasurement, contentOffset, contentSize } = event.nativeEvent;
    const isBottom =
      layoutMeasurement.height + contentOffset.y >= contentSize.height - 40;
    if (isBottom) setHasScrolledToBottom(true);
  };

  if (!terms) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color="#d4af37" />
      </View>
    );
  }

  return (
    <View style={styles.wrapper}>
      <ScrollView
        style={styles.scrollContainer}
        contentContainerStyle={styles.container}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>{terms.title}</Text>
        <Text style={styles.date}>Last updated: {terms.lastUpdated}</Text>

        {terms.sections.map((section: any, index: number) => (
          <View key={index} style={styles.section}>
            <Text style={styles.heading}>{section.heading}</Text>
            <Text style={styles.content}>{section.content}</Text>
          </View>
        ))}

        <View style={{ height: 100 }} /> {/* Spacer for button */}
      </ScrollView>

      {/* Sticky Button */}
      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={[
            styles.button,
            { backgroundColor: hasScrolledToBottom ? '#d4af37' : '#555', marginBottom: 40 },
          ]}
          disabled={!hasScrolledToBottom}
          onPress={() => router.replace({ pathname: '/register', params: { accepted: 'true' } })}

        >
          <Text style={styles.buttonText}>Accept & Continue</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const { width } = Dimensions.get('window');

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    backgroundColor: '#000',
  },
  scrollContainer: {
    flex: 1,
  },
  container: {
    padding: 20,
    paddingBottom: 40,
    marginTop: 20,
    marginBottom: 20
  },
  loader: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000',
  },
  title: {
    color: '#d4af37',
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  date: {
    color: '#aaa',
    fontSize: 12,
    marginBottom: 20,
  },
  section: {
    marginBottom: 20,
  },
  heading: {
    color: '#d4af37',
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 6,
  },
  content: {
    color: '#fff',
    fontSize: 14,
    lineHeight: 20,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    width,
    backgroundColor: '#000',
    borderTopWidth: 0.5,
    borderTopColor: '#333',
    padding: 16,
  },
  button: {
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  buttonText: {
    color: '#000',
    fontWeight: 'bold',
    fontSize: 16,
  },
});
