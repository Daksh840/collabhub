/**
 * Root layout — wraps the entire app with providers.
 * Implements navigation guards: unauthenticated → (auth), not onboarded → (onboarding), else → (tabs).
 */

import '../global.css';
import { Slot, SplashScreen, useRouter, useSegments } from 'expo-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { useAuthStore } from '../src/stores/authStore';
import { usePushNotifications } from '../src/hooks/usePushNotifications';
import { StripeProvider } from '@stripe/stripe-react-native';
import ErrorBoundary from '../src/components/ErrorBoundary';
import OfflineBanner from '../src/components/OfflineBanner';

let Sentry: any;
try {
  Sentry = require('@sentry/react-native');
  Sentry.init({
    dsn: process.env.EXPO_PUBLIC_SENTRY_DSN || '',
    enableInExpoDevelopment: true,
    debug: false, // If `true`, Sentry will try to print out useful debugging information if something goes wrong with sending the event. Set it to `false` in production
  });
} catch {}

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      retry: 2,
    },
  },
});

function useProtectedRoute() {
  const router = useRouter();
  const segments = useSegments();
  const { session, isLoading, isOnboarded, role } = useAuthStore();

  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === '(auth)';
    const inOnboardingGroup = segments[0] === '(onboarding)';

    if (!session) {
      if (!inAuthGroup) router.replace('/(auth)');
    } else if (!isOnboarded) {
      if (!inOnboardingGroup) {
        if (role === 'brand') router.replace('/(onboarding)/brand/step1');
        else router.replace('/(onboarding)/influencer/step1');
      }
    } else {
      if (inAuthGroup || inOnboardingGroup) router.replace('/(tabs)');
    }
  }, [session, isLoading, isOnboarded, role, segments]);
}

export default function RootLayout() {
  const { hydrateSession } = useAuthStore();
  const { notification } = usePushNotifications();

  useEffect(() => {
    async function init() {
      await hydrateSession();
      SplashScreen.hideAsync();
    }
    init();
  }, []);

  useProtectedRoute();

  useEffect(() => {
    if (notification) {
      console.log('App received notification:', notification.request.content.title);
    }
  }, [notification]);

  return (
    <QueryClientProvider client={queryClient}>
      <StripeProvider
        publishableKey={process.env.EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY || ''}
      >
        <ErrorBoundary>
          <OfflineBanner>
            <StatusBar style="light" />
            <Slot />
          </OfflineBanner>
        </ErrorBoundary>
      </StripeProvider>
    </QueryClientProvider>
  );
}
