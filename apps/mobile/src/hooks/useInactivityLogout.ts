/**
 * useInactivityLogout — auto-logout after 30 days of inactivity.
 *
 * Tracks the last user interaction timestamp in SecureStore.
 * On app foreground, checks if the threshold has been exceeded
 * and redirects to the login screen if so.
 */

import { useEffect, useRef, useCallback } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';

const INACTIVITY_KEY = 'last_activity_timestamp';
const INACTIVITY_THRESHOLD_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

export function useInactivityLogout() {
  const router = useRouter();
  const appState = useRef(AppState.currentState);

  const recordActivity = useCallback(async () => {
    try {
      await AsyncStorage.setItem(INACTIVITY_KEY, Date.now().toString());
    } catch {
      // Storage failure is non-critical
    }
  }, []);

  const checkInactivity = useCallback(async () => {
    try {
      const lastActivity = await AsyncStorage.getItem(INACTIVITY_KEY);
      if (!lastActivity) {
        // First launch — record now
        await recordActivity();
        return;
      }

      const elapsed = Date.now() - parseInt(lastActivity, 10);
      if (elapsed > INACTIVITY_THRESHOLD_MS) {
        // User has been inactive for > 30 days — force logout
        await AsyncStorage.removeItem(INACTIVITY_KEY);
        router.replace('/login' as any);
      }
    } catch {
      // Non-critical
    }
  }, [recordActivity, router]);

  useEffect(() => {
    // Record activity on mount
    recordActivity();

    // Check inactivity on app foreground
    const subscription = AppState.addEventListener('change', (nextState: AppStateStatus) => {
      if (appState.current.match(/inactive|background/) && nextState === 'active') {
        checkInactivity();
      }
      appState.current = nextState;
    });

    return () => {
      subscription.remove();
    };
  }, [recordActivity, checkInactivity]);

  return { recordActivity };
}
