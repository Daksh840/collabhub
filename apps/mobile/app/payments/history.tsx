import { useState } from 'react';
import { View, ScrollView, Text, TouchableOpacity, ActivityIndicator, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '../../src/stores/authStore';
import { api } from '../../src/services/api';
import { ArrowUpRight, ArrowDownLeft, Clock, AlertCircle, ChevronRight } from 'lucide-react-native';

interface PaymentRecord {
  id: string;
  contract_id: string;
  amount: number;
  platform_fee: number;
  status: 'pending' | 'held' | 'released' | 'refunded' | 'disputed';
  created_at: string;
  contracts?: {
    contract_number: string;
    campaigns?: { title: string };
    influencer_profiles?: { first_name: string; last_name: string };
  };
}

type TabKey = 'all' | 'held' | 'released' | 'disputed';

const STATUS_CONFIG: Record<string, { color: string; bg: string; icon: any }> = {
  pending: { color: '#f39c12', bg: '#fef9e7', icon: Clock },
  held: { color: '#6C5CE7', bg: '#f0eeff', icon: Clock },
  released: { color: '#00b894', bg: '#eafaf1', icon: ArrowUpRight },
  refunded: { color: '#e17055', bg: '#fdecea', icon: ArrowDownLeft },
  disputed: { color: '#d63031', bg: '#fdecea', icon: AlertCircle },
};

export default function PaymentHistoryScreen() {
  const router = useRouter();
  const { role } = useAuthStore();
  const [activeTab, setActiveTab] = useState<TabKey>('all');

  const { data: payments, isLoading } = useQuery({
    queryKey: ['payments', 'history'],
    queryFn: async () => {
      const { data } = await api.get('/payments/history');
      return data.data as PaymentRecord[];
    },
  });

  const tabs: { key: TabKey; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'held', label: 'In Escrow' },
    { key: 'released', label: 'Completed' },
    { key: 'disputed', label: 'Disputed' },
  ];

  const filtered = payments?.filter(p => activeTab === 'all' || p.status === activeTab) || [];

  // Aggregate stats
  const totalEarned = payments?.filter(p => p.status === 'released').reduce((s, p) => s + (p.amount - p.platform_fee), 0) || 0;
  const inEscrow = payments?.filter(p => p.status === 'held').reduce((s, p) => s + p.amount, 0) || 0;
  const totalSpent = payments?.filter(p => p.status === 'released' || p.status === 'held').reduce((s, p) => s + p.amount, 0) || 0;

  const isBrand = role === 'brand';

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 100 }}>
      <StatusBar style="dark" />

      {/* Header */}
      <Text style={styles.title}>{isBrand ? 'Payment History' : 'Earnings'}</Text>

      {/* KPI Cards */}
      <View style={styles.kpiRow}>
        <View style={[styles.kpiCard, { backgroundColor: '#f0eeff' }]}>
          <Text style={[styles.kpiLabel, { color: '#6C5CE7' }]}>In Escrow</Text>
          <Text style={[styles.kpiValue, { color: '#6C5CE7' }]}>₹{inEscrow.toLocaleString()}</Text>
        </View>
        <View style={[styles.kpiCard, { backgroundColor: '#eafaf1' }]}>
          <Text style={[styles.kpiLabel, { color: '#00b894' }]}>{isBrand ? 'Total Spent' : 'Total Earned'}</Text>
          <Text style={[styles.kpiValue, { color: '#00b894' }]}>₹{(isBrand ? totalSpent : totalEarned).toLocaleString()}</Text>
        </View>
      </View>

      {/* Tab Switcher */}
      <View style={styles.tabRow}>
        {tabs.map(tab => (
          <TouchableOpacity
            key={tab.key}
            onPress={() => setActiveTab(tab.key)}
            style={[styles.tab, activeTab === tab.key && styles.tabActive]}
          >
            <Text style={[styles.tabText, activeTab === tab.key && styles.tabTextActive]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Payment List */}
      {isLoading ? (
        <ActivityIndicator size="large" color="#6C5CE7" style={{ marginTop: 40 }} />
      ) : filtered.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>No transactions yet</Text>
          <Text style={styles.emptySubtitle}>
            {isBrand ? 'Fund your first campaign escrow to see history.' : 'Complete a campaign to start earning.'}
          </Text>
        </View>
      ) : (
        filtered.map((payment) => {
          const cfg = (STATUS_CONFIG[payment.status] || STATUS_CONFIG.pending)!;
          const Icon = cfg.icon;
          const netAmount = isBrand ? payment.amount : (payment.amount - payment.platform_fee);

          return (
            <TouchableOpacity
              key={payment.id}
              style={styles.card}
              onPress={() => payment.contracts && router.push(`/contract/${payment.contract_id}`)}
            >
              <View style={[styles.iconCircle, { backgroundColor: cfg.bg }]}>
                <Icon size={20} color={cfg.color} />
              </View>

              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.cardTitle} numberOfLines={1}>
                  {payment.contracts?.campaigns?.title || payment.contracts?.contract_number || 'Payment'}
                </Text>
                <Text style={styles.cardDate}>
                  {new Date(payment.created_at).toLocaleDateString()} · {payment.status.toUpperCase()}
                </Text>
              </View>

              <View style={{ alignItems: 'flex-end' }}>
                <Text style={[styles.cardAmount, { color: payment.status === 'released' ? '#00b894' : '#333' }]}>
                  {isBrand ? '-' : '+'}₹{netAmount.toLocaleString()}
                </Text>
                {!isBrand && payment.platform_fee > 0 && (
                  <Text style={styles.feeText}>Fee: ₹{payment.platform_fee.toLocaleString()}</Text>
                )}
              </View>

              <ChevronRight size={16} color="#ccc" style={{ marginLeft: 8 }} />
            </TouchableOpacity>
          );
        })
      )}

      {/* Payout Setup CTA for Influencers */}
      {!isBrand && (
        <TouchableOpacity
          style={styles.payoutCta}
          onPress={() => router.push('/payments/payout-setup')}
        >
          <Text style={styles.payoutCtaText}>⚙️ Manage Payout Settings</Text>
        </TouchableOpacity>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f9fa', padding: 20 },
  title: { fontSize: 26, fontWeight: '800', color: '#1a1a2e', marginBottom: 20 },
  kpiRow: { flexDirection: 'row', gap: 12, marginBottom: 20 },
  kpiCard: { flex: 1, padding: 16, borderRadius: 16, alignItems: 'center' },
  kpiLabel: { fontSize: 12, fontWeight: '600', marginBottom: 4 },
  kpiValue: { fontSize: 22, fontWeight: '800' },
  tabRow: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  tab: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: '#eee' },
  tabActive: { backgroundColor: '#6C5CE7' },
  tabText: { fontSize: 13, fontWeight: '600', color: '#666' },
  tabTextActive: { color: '#fff' },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#f0f0f0',
  },
  iconCircle: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  cardTitle: { fontSize: 14, fontWeight: '700', color: '#333', marginBottom: 2 },
  cardDate: { fontSize: 11, color: '#999' },
  cardAmount: { fontSize: 16, fontWeight: '800' },
  feeText: { fontSize: 10, color: '#aaa', marginTop: 2 },
  emptyState: { alignItems: 'center', marginTop: 60 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: '#333', marginBottom: 8 },
  emptySubtitle: { fontSize: 14, color: '#999', textAlign: 'center', maxWidth: 260 },
  payoutCta: {
    marginTop: 20,
    padding: 16,
    borderRadius: 16,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    alignItems: 'center',
  },
  payoutCtaText: { fontSize: 14, fontWeight: '700', color: '#6C5CE7' },
});
