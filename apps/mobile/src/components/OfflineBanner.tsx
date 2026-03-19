/**
 * OfflineBanner — shows a "No Connection" banner when the device is offline.
 * Uses @react-native-community/netinfo to detect connectivity.
 * Renders at the top of any screen it wraps.
 */

import React, { useState, useEffect, ReactNode } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

let NetInfo: any;
try { NetInfo = require('@react-native-community/netinfo'); } catch {}

interface Props {
  children: ReactNode;
}

export default function OfflineBanner({ children }: Props) {
  const [isOffline, setIsOffline] = useState(false);
  const slideAnim = React.useRef(new Animated.Value(-60)).current;

  useEffect(() => {
    if (!NetInfo?.addEventListener) return;

    const unsubscribe = NetInfo.addEventListener((state: any) => {
      const offline = !(state.isConnected && state.isInternetReachable !== false);
      setIsOffline(offline);
      Animated.timing(slideAnim, {
        toValue: offline ? 0 : -60,
        duration: 300,
        useNativeDriver: true,
      }).start();
    });

    return () => unsubscribe();
  }, []);

  return (
    <View style={{ flex: 1 }}>
      <Animated.View style={[styles.banner, { transform: [{ translateY: slideAnim }] }]}>
        <Ionicons name="cloud-offline" size={18} color="#fff" />
        <Text style={styles.bannerText}>No internet connection</Text>
      </Animated.View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    position: 'absolute',
    top: 0, left: 0, right: 0,
    zIndex: 9999,
    backgroundColor: '#e17055',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    gap: 8,
  },
  bannerText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
});
