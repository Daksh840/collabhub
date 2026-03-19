/**
 * SkeletonLoader — animated shimmer placeholder for loading states.
 * Displays pulsing placeholder blocks while data is being fetched.
 */

import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Dimensions, ViewStyle } from 'react-native';

const { width: SW } = Dimensions.get('window');

interface SkeletonProps {
  width?: number | string;
  height?: number;
  borderRadius?: number;
  style?: ViewStyle;
}

function SkeletonBlock({ width = '100%', height = 16, borderRadius = 8, style }: SkeletonProps) {
  const opacity = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.7, duration: 800, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.3, duration: 800, useNativeDriver: true }),
      ])
    );
    anim.start();
    return () => anim.stop();
  }, []);

  return (
    <Animated.View
      style={[
        { width: width as any, height, borderRadius, backgroundColor: '#2d2352', opacity },
        style,
      ]}
    />
  );
}

// ─── Pre-built Skeletons ────────────────────────────────────────────────────

/** KPI cards skeleton (4 cards in 2×2 grid) */
export function KPIGridSkeleton() {
  const cardWidth = (SW - 40) / 2;
  return (
    <View style={styles.kpiGrid}>
      {[0, 1, 2, 3].map(i => (
        <View key={i} style={[styles.kpiCard, { width: cardWidth }]}>
          <SkeletonBlock width={32} height={32} borderRadius={8} />
          <SkeletonBlock width="60%" height={24} style={{ marginTop: 10 }} />
          <SkeletonBlock width="40%" height={12} style={{ marginTop: 6 }} />
        </View>
      ))}
    </View>
  );
}

/** Chart area skeleton */
export function ChartSkeleton() {
  return (
    <View style={styles.chartBox}>
      <SkeletonBlock width="40%" height={16} />
      <SkeletonBlock width="100%" height={180} style={{ marginTop: 12 }} borderRadius={12} />
    </View>
  );
}

/** List item skeleton */
export function ListItemSkeleton({ count = 3 }: { count?: number }) {
  return (
    <View style={{ paddingHorizontal: 20, gap: 10 }}>
      {Array.from({ length: count }).map((_, i) => (
        <View key={i} style={styles.listItem}>
          <SkeletonBlock width={44} height={44} borderRadius={22} />
          <View style={{ flex: 1, gap: 6, marginLeft: 12 }}>
            <SkeletonBlock width="70%" height={14} />
            <SkeletonBlock width="45%" height={12} />
          </View>
          <SkeletonBlock width={60} height={28} borderRadius={8} />
        </View>
      ))}
    </View>
  );
}

/** Full-page analytics skeleton */
export function AnalyticsSkeleton() {
  return (
    <View style={styles.container}>
      <KPIGridSkeleton />
      <ChartSkeleton />
      <ListItemSkeleton count={4} />
    </View>
  );
}

/** Profile skeleton */
export function ProfileSkeleton() {
  return (
    <View style={[styles.container, { alignItems: 'center', paddingTop: 40 }]}>
      <SkeletonBlock width={80} height={80} borderRadius={40} />
      <SkeletonBlock width="50%" height={20} style={{ marginTop: 16 }} />
      <SkeletonBlock width="35%" height={14} style={{ marginTop: 8 }} />
      <View style={{ width: '100%', marginTop: 24 }}>
        <ListItemSkeleton count={5} />
      </View>
    </View>
  );
}

export { SkeletonBlock };

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f0a1e', paddingTop: 16 },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 12, gap: 8 },
  kpiCard: {
    backgroundColor: '#1a1333', borderRadius: 14, padding: 14,
    borderLeftWidth: 4, borderLeftColor: '#2d2352', marginBottom: 4,
  },
  chartBox: {
    marginHorizontal: 20, marginTop: 20,
    backgroundColor: '#1a1333', borderRadius: 14, padding: 14,
  },
  listItem: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#1a1333', borderRadius: 12, padding: 14,
  },
});
