import { useState } from 'react';
import { View, ScrollView, Text, TouchableOpacity, ActivityIndicator, StyleSheet, Linking, Alert } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '../../src/stores/authStore';
import { api } from '../../src/services/api';
import { CheckCircle, XCircle, ExternalLink, Shield, CreditCard, Banknote } from 'lucide-react-native';

interface ConnectStatus {
  onboarded: boolean;
  charges_enabled?: boolean;
  payouts_enabled?: boolean;
}

export default function PayoutSetupScreen() {
  const { role } = useAuthStore();
  const queryClient = useQueryClient();

  const { data: status, isLoading } = useQuery({
    queryKey: ['connect', 'status'],
    queryFn: async () => {
      const { data } = await api.get('/payments/connect/status');
      return data.data as ConnectStatus;
    },
  });

  const onboardMutation = useMutation({
    mutationFn: async () => {
      const { data } = await api.post('/payments/connect/onboard');
      return data.data.url as string;
    },
    onSuccess: (url) => {
      Linking.openURL(url);
    },
    onError: () => {
      Alert.alert('Error', 'Could not start payout setup. Please try again.');
    },
  });

  if (role !== 'influencer') {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Payout Setup</Text>
        <Text style={{ color: '#999', textAlign: 'center', marginTop: 40 }}>
          Payout setup is only available for creators.
        </Text>
      </View>
    );
  }

  if (isLoading) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#6C5CE7" />
      </View>
    );
  }

  const isFullyOnboarded = status?.onboarded && status?.charges_enabled && status?.payouts_enabled;

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 80 }}>
      <StatusBar style="dark" />

      <Text style={styles.title}>Payout Setup</Text>
      <Text style={styles.subtitle}>
        Connect your bank to receive campaign earnings directly via Stripe.
      </Text>

      {/* Status Card */}
      <View style={[styles.statusCard, { borderColor: isFullyOnboarded ? '#00b894' : '#fdcb6e' }]}>
        <View style={styles.statusRow}>
          {isFullyOnboarded ? (
            <CheckCircle size={24} color="#00b894" />
          ) : (
            <XCircle size={24} color="#fdcb6e" />
          )}
          <View style={{ marginLeft: 12 }}>
            <Text style={styles.statusTitle}>
              {isFullyOnboarded ? 'Payouts Active' : 'Setup Required'}
            </Text>
            <Text style={styles.statusSubtitle}>
              {isFullyOnboarded
                ? 'Your account is verified and ready to receive funds.'
                : 'Complete KYC verification to start receiving payouts.'}
            </Text>
          </View>
        </View>
      </View>

      {/* Checklist */}
      <View style={styles.checklistCard}>
        <Text style={styles.sectionTitle}>Verification Checklist</Text>

        <ChecklistItem
          label="Identity Verified (KYC)"
          done={!!status?.onboarded}
          icon={<Shield size={18} color={status?.onboarded ? '#00b894' : '#ccc'} />}
        />
        <ChecklistItem
          label="Charges Enabled"
          done={!!status?.charges_enabled}
          icon={<CreditCard size={18} color={status?.charges_enabled ? '#00b894' : '#ccc'} />}
        />
        <ChecklistItem
          label="Payouts Enabled"
          done={!!status?.payouts_enabled}
          icon={<Banknote size={18} color={status?.payouts_enabled ? '#00b894' : '#ccc'} />}
        />
      </View>

      {/* Info Cards */}
      <View style={styles.infoCard}>
        <Text style={styles.infoTitle}>How CollabHub Pays You</Text>
        <Text style={styles.infoText}>
          1. Brand funds the campaign into escrow when the contract is signed.{'\n\n'}
          2. You deliver the agreed content and the brand approves.{'\n\n'}
          3. Platform releases 92% of the agreed rate to your bank account. The 8% platform fee is deducted automatically.{'\n\n'}
          4. Payouts are processed via Stripe within 2-7 business days.
        </Text>
      </View>

      <View style={styles.infoCard}>
        <Text style={styles.infoTitle}>Supported Payout Methods</Text>
        <Text style={styles.infoText}>
          • Bank Transfer (NEFT/IMPS){'\n'}
          • UPI (via Stripe India){'\n'}
          • International Wire (for creators outside India)
        </Text>
      </View>

      {/* CTA */}
      {!isFullyOnboarded && (
        <TouchableOpacity
          style={styles.ctaButton}
          onPress={() => onboardMutation.mutate()}
          disabled={onboardMutation.isPending}
        >
          {onboardMutation.isPending ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <ExternalLink size={18} color="#fff" />
              <Text style={styles.ctaText}>
                {status?.onboarded ? 'Continue Verification' : 'Start Stripe Onboarding'}
              </Text>
            </>
          )}
        </TouchableOpacity>
      )}

      {isFullyOnboarded && (
        <View style={styles.doneCard}>
          <CheckCircle size={20} color="#00b894" />
          <Text style={styles.doneText}>
            You're all set! Payouts will be deposited automatically after campaign completion.
          </Text>
        </View>
      )}
    </ScrollView>
  );
}

function ChecklistItem({ label, done, icon }: { label: string; done: boolean; icon: React.ReactNode }) {
  return (
    <View style={styles.checklistRow}>
      {icon}
      <Text style={[styles.checklistLabel, done && { color: '#333' }]}>{label}</Text>
      {done ? (
        <CheckCircle size={16} color="#00b894" />
      ) : (
        <View style={styles.pendingDot} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f9fa', padding: 20 },
  title: { fontSize: 26, fontWeight: '800', color: '#1a1a2e', marginBottom: 6 },
  subtitle: { fontSize: 14, color: '#999', marginBottom: 24, lineHeight: 20 },
  statusCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1.5,
  },
  statusRow: { flexDirection: 'row', alignItems: 'center' },
  statusTitle: { fontSize: 16, fontWeight: '700', color: '#333' },
  statusSubtitle: { fontSize: 12, color: '#999', marginTop: 2, maxWidth: 260 },
  checklistCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#f0f0f0',
  },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#333', marginBottom: 14 },
  checklistRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f5f5f5',
  },
  checklistLabel: { flex: 1, marginLeft: 12, fontSize: 14, fontWeight: '600', color: '#999' },
  pendingDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#eee' },
  infoCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 18,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#f0f0f0',
  },
  infoTitle: { fontSize: 14, fontWeight: '700', color: '#333', marginBottom: 10 },
  infoText: { fontSize: 13, color: '#666', lineHeight: 20 },
  ctaButton: {
    marginTop: 10,
    flexDirection: 'row',
    backgroundColor: '#6C5CE7',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  ctaText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  doneCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#eafaf1',
    borderRadius: 14,
    padding: 16,
    marginTop: 10,
    gap: 10,
  },
  doneText: { flex: 1, color: '#00b894', fontWeight: '600', fontSize: 13 },
});
