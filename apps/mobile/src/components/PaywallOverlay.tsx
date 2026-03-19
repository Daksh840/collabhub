/**
 * PaywallOverlay — shows a blurred preview + upgrade card when a feature is locked.
 */

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions } from 'react-native';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { FeatureKey, getUpgradeTarget, getFeatureLabel } from '../utils/featureGate';

interface PaywallOverlayProps {
  feature: FeatureKey;
  children: React.ReactNode;
}

export default function PaywallOverlay({ feature, children }: PaywallOverlayProps) {
  const router = useRouter();
  const planName = getUpgradeTarget(feature);
  const featureLabel = getFeatureLabel(feature);

  return (
    <View style={styles.container}>
      {/* Blurred content preview */}
      <View style={styles.contentWrap}>
        {children}
        <BlurView intensity={25} tint="dark" style={StyleSheet.absoluteFill} />
      </View>

      {/* Upgrade card overlay */}
      <View style={styles.cardWrap}>
        <View style={styles.card}>
          <View style={styles.iconCircle}>
            <Ionicons name="lock-closed" size={28} color="#6C5CE7" />
          </View>
          <Text style={styles.title}>Unlock {featureLabel}</Text>
          <Text style={styles.subtitle}>
            Upgrade to <Text style={styles.planHighlight}>{planName}</Text> to access this feature
          </Text>
          <TouchableOpacity
            style={styles.ctaButton}
            onPress={() => router.push('/subscription/plans' as any)}
          >
            <Ionicons name="rocket" size={18} color="#fff" style={{ marginRight: 8 }} />
            <Text style={styles.ctaText}>Upgrade to {planName}</Text>
          </TouchableOpacity>
          <Text style={styles.cancelNote}>Cancel anytime • 7-day free trial available</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    width: '100%',
    minHeight: 200,
  },
  contentWrap: {
    overflow: 'hidden',
    borderRadius: 16,
  },
  cardWrap: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  card: {
    backgroundColor: '#1a1333',
    borderRadius: 20,
    padding: 28,
    alignItems: 'center',
    width: '100%',
    borderWidth: 1,
    borderColor: '#2d2352',
    shadowColor: '#6C5CE7',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 12,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(108,92,231,0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: '#fff',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: '#8b8b9e',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  planHighlight: {
    color: '#6C5CE7',
    fontWeight: '700',
  },
  ctaButton: {
    flexDirection: 'row',
    backgroundColor: '#6C5CE7',
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderRadius: 14,
    alignItems: 'center',
    width: '100%',
    justifyContent: 'center',
  },
  ctaText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  cancelNote: {
    fontSize: 12,
    color: '#555',
    marginTop: 12,
    textAlign: 'center',
  },
});
