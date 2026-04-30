import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Image,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';

const { width, height } = Dimensions.get('window');

const NUM_BUBBLES = 10;

export default function SplashScreen() {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const scaleAnim = useRef(new Animated.Value(0.6)).current;
  const glowAnim = useRef(new Animated.Value(0.7)).current;

  const bubbleAnims = useRef(
    [...Array(NUM_BUBBLES)].map(() => ({
      translateY: new Animated.Value(0),
      opacity: new Animated.Value(0.3),
    }))
  ).current;

  useEffect(() => {
    // Intro animations
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 1200,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 1200,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 5,
        tension: 80,
        useNativeDriver: true,
      }),
    ]).start();

    // Glow pulse loop
    Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(glowAnim, {
          toValue: 0.7,
          duration: 800,
          useNativeDriver: true,
        }),
      ])
    ).start();

    // Floating bubble animation
    bubbleAnims.forEach((bubble, i) => {
      const duration = 3000 + Math.random() * 2000;
      const delay = Math.random() * 1000;

      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.parallel([
            Animated.timing(bubble.translateY, {
              toValue: -height,
              duration,
              useNativeDriver: true,
            }),
            Animated.timing(bubble.opacity, {
              toValue: 0,
              duration,
              useNativeDriver: true,
            }),
          ]),
          Animated.timing(bubble.translateY, {
            toValue: 0,
            duration: 0,
            useNativeDriver: true,
          }),
          Animated.timing(bubble.opacity, {
            toValue: 0.3,
            duration: 0,
            useNativeDriver: true,
          }),
        ])
      ).start();
    });

    const timer = setTimeout(() => {
      router.replace('/login');
    }, 5000);

    return () => clearTimeout(timer);
  }, []);

  return (
    <LinearGradient
      colors={['#0f0f0f', '#1a1a1a', '#000']}
      style={styles.container}
    >
      {/* Floating Bubbles */}
      {bubbleAnims.map((bubble, index) => (
        <Animated.View
          key={index}
          style={[
            styles.bubble,
            {
              backgroundColor: index % 2 === 0 ? '#FFD70040' : '#ffffff20',
              left: Math.random() * width,
              transform: [{ translateY: bubble.translateY }],
              opacity: bubble.opacity,
              width: 10 + Math.random() * 20,
              height: 10 + Math.random() * 20,
              borderRadius: 50,
            },
          ]}
        />
      ))}

      {/* Logo + Text + Spinner */}
      <Animated.View
        style={[
          styles.logoWrapper,
          {
            transform: [{ scale: scaleAnim }],
            opacity: fadeAnim,
          },
        ]}
      >
        <Animated.Image
          source={require('../assets/images/logo.png')}
          style={[
            styles.logo,
            {
              transform: [{ scale: glowAnim }],
            },
          ]}
        />
      </Animated.View>

      <Animated.Text
        style={[
          styles.text,
          {
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
          },
        ]}
      >
        Eswatini Post & Telecommunications Corporation
      </Animated.Text>

      {/* Spinner */}
      <Animated.View style={{ marginTop: 30, opacity: fadeAnim }}>
        <ActivityIndicator size="small" color="#FFD700" />
      </Animated.View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  logoWrapper: {
    marginBottom: 20,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  logo: {
    width: 140,
    height: 140,
    resizeMode: 'contain',
  },
  text: {
    fontSize: 14,
    color: '#FFD700',
    fontWeight: '600',
    textAlign: 'center',
    paddingHorizontal: 24,
    letterSpacing: 0.8,
    zIndex: 10,
  },
  bubble: {
    position: 'absolute',
    bottom: -30,
  },
});
