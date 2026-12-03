import { useEffect, useRef } from 'react';
import { View, ActivityIndicator, Animated, StyleSheet, Image } from 'react-native';
import { BrandText as Text } from '../src/components/BrandText';
import { Redirect } from 'expo-router';
import { useAuthStore } from '../src/store/useAuthStore';
import { Colors, FontSize, FontWeight, Spacing } from '../src/theme';

export default function Index() {
  const { isHydrated, isAuthenticated, user } = useAuthStore();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 6,
        useNativeDriver: true,
      })
    ]).start();
  }, []);

  if (!isHydrated) {
    return (
      <View style={styles.container}>
        <Animated.View style={[styles.content, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}>
          <Image source={require('../assets/nillarpay-black.png')} style={styles.logo} resizeMode="contain" />
          <Text style={styles.slogan}>Your Gateway to Financial Freedom</Text>
          <ActivityIndicator size="small" color={Colors.primary} style={styles.spinner} />
        </Animated.View>
      </View>
    );
  }

  if (!isAuthenticated) return <Redirect href="/(auth)/welcome" />;

  const status = user?.agentProfile?.status;
  if (!status || status === 'PENDING') return <Redirect href="/(agent)/pending" />;
  if (status === 'REJECTED' || status === 'SUSPENDED') return <Redirect href="/(agent)/suspended" />;

  return <Redirect href="/(agent)/dashboard" />;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
  },
  content: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: 220,
    height: 70,
    marginBottom: Spacing.md,
  },
  slogan: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    fontWeight: FontWeight.medium,
    letterSpacing: 0.5,
    marginBottom: Spacing.xxl,
  },
  spinner: {
    marginTop: Spacing.xl,
  },
});
