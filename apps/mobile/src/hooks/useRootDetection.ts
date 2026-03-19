/**
 * useRootDetection — warns users on jailbroken/rooted devices.
 * Uses react-native-jail-monkey to detect compromised environments.
 */

import { useEffect, useState } from 'react';
import { Alert, Platform } from 'react-native';

let JailMonkey: any = null;
try {
  JailMonkey = require('react-native-jail-monkey').default;
} catch {
  // Not available in Expo Go — only works in standalone builds
}

export function useRootDetection() {
  const [isCompromised, setIsCompromised] = useState(false);

  useEffect(() => {
    if (!JailMonkey) return;

    const check = async () => {
      try {
        const jailbroken = JailMonkey.isJailBroken();
        const debugged = JailMonkey.isDebuggedMode?.() || false;
        const mockLocation = JailMonkey.canMockLocation?.() || false;

        if (jailbroken || debugged) {
          setIsCompromised(true);
          Alert.alert(
            'Security Warning',
            'This device appears to be jailbroken or rooted. For your security, some features may be restricted.',
            [{ text: 'OK' }]
          );
        }
      } catch {
        // Silently fail — detection not critical path
      }
    };

    check();
  }, []);

  return { isCompromised };
}
