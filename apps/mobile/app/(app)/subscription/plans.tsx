/**
 * Subscription Plans Screen
 * Brand: 3 plan cards (Starter/Growth/Agency) with monthly/annual toggle
 * Influencer: Single Pro card
 * Payment via Razorpay
 */

import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Alert, Switch,
} from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../../../src/stores/authStore';
import RazorpayCheckout from 'react-native-razorpay';
import { env } from '../../../src/config/env';

const API_BASE = env.API_URL;

// ─── Plan Data ──────────────────────────────────────────────────────────────
const BRAND_PLANS = [
  {
    id: 'starter', name: 'Starter', badge: 'Most popular for small brands',
    monthly: 2999, annual: 29990, // ₹2999/mo or ₹29990/yr (2 months free)
    features: ['5 active campaigns', '1 team seat', 'Discover influencers', 'Basic analytics', 'Chat support', '7-day free trial'],
    color: '#6C5CE7',
  },
  {
    id: 'growth', name: 'Growth', badge: 'Best value',
    monthly: 5999, annual: 59990,
    features: ['20 active campaigns', '3 team seats', 'AI-powered matching', 'Advanced analytics', 'Priority support', 'Custom contracts'],
    color: '#00b894', highlighted: true,
  },
  {
    id: 'agency', name: 'Agency', badge: 'For agencies',
    monthly: 9999, annual: 99990,
    features: ['Unlimited campaigns', '10 team seats', 'White-label reports', 'API access', 'Dedicated account manager', 'Multi-brand dashboard'],
    color: '#e17055',
  },
];

const INFLUENCER_PLAN = {
  id: 'pro', name: 'CollabHub Pro',
  monthly: 499, annual: 3999, // ₹499/mo or ₹3999/yr
  features: ['AI-powered Media Kit', 'Priority Placement in search', 'Advanced Analytics & Benchmarks', 'Verified Pro Badge ✓', 'Early campaign access'],
};

const BRAND_COMPARISON = [
  { feature: 'Active Campaigns', free: '0', starter: '5', growth: '20', agency: '∞' },
  { feature: 'Team Seats', free: '1', starter: '1', growth: '3', agency: '10' },
  { feature: 'Discover', free: '✗', starter: '✓', growth: '✓', agency: '✓' },
  { feature: 'AI Matching', free: '✗', starter: '✗', growth: '✓', agency: '✓' },
  { feature: 'Analytics', free: 'Basic', starter: 'Basic', growth: 'Advanced', agency: 'Advanced' },
  { feature: 'Support', free: 'Email', starter: 'Chat', growth: 'Priority', agency: 'Dedicated' },
  { feature: 'Custom Contracts', free: '✗', starter: '✗', growth: '✓', agency: '✓' },
  { feature: 'API Access', free: '✗', starter: '✗', growth: '✗', agency: '✓' },
];

export default function SubscriptionPlansScreen() {
  const { session, userProfile } = useAuthStore();
  const router = useRouter();
  const [isAnnual, setIsAnnual] = useState(false);
  const [loading, setLoading] = useState(false);
  const [currentPlan, setCurrentPlan] = useState<string>('free');
  const [userRole, setUserRole] = useState<'brand' | 'influencer'>('brand');

  useEffect(() => {
    fetchCurrentPlan();
  }, []);

  const fetchCurrentPlan = async () => {
    try {
      const res = await fetch(`${API_BASE}/auth/me`, {
        headers: { Authorization: `Bearer ${session?.access_token}` },
      });
      if (res.ok) {
        const data = await res.json();
        const profile = data.data;
        const role = profile?.role || userProfile?.role || 'brand';
        setUserRole(role);
        if (role === 'brand') {
          setCurrentPlan(profile?.roleProfile?.subscription_tier || 'free');
        } else {
          setCurrentPlan(profile?.roleProfile?.is_pro ? 'pro' : 'free');
        }
      }
    } catch {}
  };

  const handleSubscribe = async (planId: string) => {
    setLoading(true);
    try {
      // 1. Create Razorpay subscription on backend
      const res = await fetch(`${API_BASE}/payments/subscriptions/create`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${session?.access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          planId,
          interval: isAnnual ? 'year' : 'month',
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || 'Failed to create subscription');
      }

      const response = await res.json();
      const subscriptionId = response?.data?.id;

      if (!subscriptionId) {
        throw new Error('Subscription session could not be created');
      }

      const selectedPlan =
        planId === 'pro'
          ? INFLUENCER_PLAN
          : BRAND_PLANS.find((plan) => plan.id === planId);
      const selectedAmount = selectedPlan
        ? (isAnnual ? selectedPlan.annual : selectedPlan.monthly)
        : 999;

      // 2. Open Razorpay Checkout
      const options = {
        description: `Subscription: ${planId}`,
        image: 'https://collabhub.in/logo.png',
        currency: 'INR',
        key: env.RAZORPAY_KEY_ID,
        amount: selectedAmount * 100,
        name: 'CollabHub',
        order_id: '', // Empty for subscriptions or ignored
        subscription_id: subscriptionId,
        prefill: {
          email: '',
          contact: '',
          name: ''
        },
        theme: { color: '#6C5CE7' }
      };

      await RazorpayCheckout.open(options);

      Alert.alert(
        '🎉 Payment Successful!',
        `You are now subscribed to the ${planId.charAt(0).toUpperCase() + planId.slice(1)} plan. Enjoy your new features!`,
        [{ text: 'Continue', onPress: () => router.back() }]
      );

      setCurrentPlan(planId);
    } catch (error: any) {
      Alert.alert('Payment Failed', error.message || 'Please try again or contact support.');
    } finally {
      setLoading(false);
    }
  };

  const isBrand = userRole === 'brand';

  return (
    <ScrollView style={styles.container}>
      <Stack.Screen options={{ title: 'Choose Your Plan' }} />

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>
          {isBrand ? 'Scale Your Brand' : 'Boost Your Career'}
        </Text>
        <Text style={styles.headerSub}>
          {isBrand
            ? 'Choose the perfect plan to connect with influencers'
            : 'Go Pro to unlock powerful tools and stand out'}
        </Text>
      </View>

      {isBrand ? (
        <>
          {/* Monthly / Annual Toggle */}
          <View style={styles.toggleRow}>
            <Text style={[styles.toggleLabel, !isAnnual && styles.toggleActive]}>Monthly</Text>
            <Switch
              value={isAnnual}
              onValueChange={setIsAnnual}
              trackColor={{ false: '#2d2352', true: '#6C5CE7' }}
              thumbColor="#fff"
            />
            <Text style={[styles.toggleLabel, isAnnual && styles.toggleActive]}>Annual</Text>
            {isAnnual && <View style={styles.saveBadge}><Text style={styles.saveBadgeText}>2 months free!</Text></View>}
          </View>

          {/* Plan Cards */}
          {BRAND_PLANS.map((plan) => {
            const price = isAnnual ? plan.annual : plan.monthly;
            const perMonth = isAnnual ? Math.round(plan.annual / 12) : plan.monthly;
            const isCurrent = currentPlan === plan.id;

            return (
              <View key={plan.id} style={[styles.planCard, plan.highlighted && styles.planCardHighlighted, isCurrent && styles.planCardCurrent]}>
                {plan.badge && (
                  <View style={[styles.badge, { backgroundColor: plan.color }]}>
                    <Text style={styles.badgeText}>{plan.badge}</Text>
                  </View>
                )}
                <Text style={styles.planName}>{plan.name}</Text>
                <View style={styles.priceRow}>
                  <Text style={styles.priceSymbol}>₹</Text>
                  <Text style={styles.priceAmount}>{perMonth.toLocaleString()}</Text>
                  <Text style={styles.pricePeriod}>/mo</Text>
                </View>
                {isAnnual && (
                  <Text style={styles.annualNote}>₹{price.toLocaleString()}/year (billed annually)</Text>
                )}
                {plan.id === 'starter' && (
                  <Text style={styles.trialNote}>✨ 7-day free trial</Text>
                )}

                <View style={styles.featureList}>
                  {plan.features.map((f, i) => (
                    <View key={i} style={styles.featureRow}>
                      <Ionicons name="checkmark-circle" size={16} color={plan.color} />
                      <Text style={styles.featureText}>{f}</Text>
                    </View>
                  ))}
                </View>

                <TouchableOpacity
                  style={[styles.planButton, { backgroundColor: isCurrent ? '#2d2352' : plan.color }]}
                  onPress={() => !isCurrent && handleSubscribe(plan.id)}
                  disabled={isCurrent || loading}
                >
                  <Text style={styles.planButtonText}>
                    {isCurrent ? 'Current Plan' : loading ? 'Processing...' : plan.id === 'starter' ? 'Start Free Trial' : `Choose ${plan.name}`}
                  </Text>
                </TouchableOpacity>
              </View>
            );
          })}

          {/* Feature Comparison Table */}
          <Text style={styles.compareTitle}>Compare Plans</Text>
          <View style={styles.table}>
            <View style={styles.tableHeaderRow}>
              <Text style={[styles.tableHeaderCell, { flex: 2 }]}>Feature</Text>
              <Text style={styles.tableHeaderCell}>Free</Text>
              <Text style={styles.tableHeaderCell}>Starter</Text>
              <Text style={styles.tableHeaderCell}>Growth</Text>
              <Text style={styles.tableHeaderCell}>Agency</Text>
            </View>
            {BRAND_COMPARISON.map((row, i) => (
              <View key={i} style={[styles.tableDataRow, i % 2 === 0 && styles.tableRowAlt]}>
                <Text style={[styles.tableCell, { flex: 2 }]}>{row.feature}</Text>
                <Text style={styles.tableCell}>{row.free}</Text>
                <Text style={styles.tableCell}>{row.starter}</Text>
                <Text style={[styles.tableCell, styles.tableCellHighlight]}>{row.growth}</Text>
                <Text style={styles.tableCell}>{row.agency}</Text>
              </View>
            ))}
          </View>
        </>
      ) : (
        /* Influencer Pro Card */
        <View style={styles.proCard}>
          <View style={styles.proBadge}>
            <Ionicons name="diamond" size={20} color="#fff" />
            <Text style={styles.proBadgeText}>PRO</Text>
          </View>
          <Text style={styles.proName}>{INFLUENCER_PLAN.name}</Text>
          <View style={styles.proPriceRow}>
            <View style={styles.proPriceOption}>
              <TouchableOpacity
                style={[styles.proPricePill, !isAnnual && styles.proPricePillActive]}
                onPress={() => setIsAnnual(false)}
              >
                <Text style={[styles.proPriceText, !isAnnual && styles.proPriceTextActive]}>₹{INFLUENCER_PLAN.monthly}/mo</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.proPriceOption}>
              <TouchableOpacity
                style={[styles.proPricePill, isAnnual && styles.proPricePillActive]}
                onPress={() => setIsAnnual(true)}
              >
                <Text style={[styles.proPriceText, isAnnual && styles.proPriceTextActive]}>₹{INFLUENCER_PLAN.annual}/yr</Text>
                <Text style={styles.proSaveText}>Save ₹{INFLUENCER_PLAN.monthly * 12 - INFLUENCER_PLAN.annual}</Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.featureList}>
            {INFLUENCER_PLAN.features.map((f, i) => (
              <View key={i} style={styles.featureRow}>
                <Ionicons name="checkmark-circle" size={18} color="#6C5CE7" />
                <Text style={styles.featureText}>{f}</Text>
              </View>
            ))}
          </View>

          <TouchableOpacity
            style={[styles.planButton, { backgroundColor: currentPlan === 'pro' ? '#2d2352' : '#6C5CE7' }]}
            onPress={() => currentPlan !== 'pro' && handleSubscribe('pro')}
            disabled={currentPlan === 'pro' || loading}
          >
            <Text style={styles.planButtonText}>
              {currentPlan === 'pro' ? 'Current Plan' : loading ? 'Processing...' : 'Start 7-Day Free Trial'}
            </Text>
          </TouchableOpacity>

          <Text style={styles.cancelNote}>Cancel anytime • No commitment</Text>
        </View>
      )}

      {/* Footer */}
      <View style={styles.footer}>
        <Text style={styles.footerText}>🔒 Secure payment powered by Razorpay</Text>
        <Text style={styles.footerText}>Questions? Email support@collabhub.in</Text>
      </View>

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f0a1e' },
  header: { paddingHorizontal: 24, paddingTop: 20, paddingBottom: 16 },
  headerTitle: { fontSize: 28, fontWeight: '800', color: '#fff', marginBottom: 8 },
  headerSub: { fontSize: 15, color: '#8b8b9e', lineHeight: 22 },
  toggleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, marginBottom: 20 },
  toggleLabel: { fontSize: 15, color: '#555' },
  toggleActive: { color: '#fff', fontWeight: '700' },
  saveBadge: { backgroundColor: '#00b894', paddingVertical: 3, paddingHorizontal: 10, borderRadius: 8 },
  saveBadgeText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  planCard: { marginHorizontal: 20, marginBottom: 16, backgroundColor: '#1a1333', borderRadius: 20, padding: 24, borderWidth: 1, borderColor: '#2d2352' },
  planCardHighlighted: { borderColor: '#00b894', borderWidth: 2 },
  planCardCurrent: { borderColor: '#6C5CE7', borderWidth: 2 },
  badge: { position: 'absolute', top: -10, alignSelf: 'center', left: '25%', paddingVertical: 4, paddingHorizontal: 14, borderRadius: 12 },
  badgeText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  planName: { fontSize: 22, fontWeight: '800', color: '#fff', marginBottom: 8, textAlign: 'center' },
  priceRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'baseline', marginBottom: 4 },
  priceSymbol: { fontSize: 18, color: '#8b8b9e', fontWeight: '700' },
  priceAmount: { fontSize: 40, fontWeight: '900', color: '#fff', marginHorizontal: 2 },
  pricePeriod: { fontSize: 16, color: '#8b8b9e' },
  annualNote: { textAlign: 'center', color: '#555', fontSize: 12, marginBottom: 4 },
  trialNote: { textAlign: 'center', color: '#fdcb6e', fontSize: 13, fontWeight: '600', marginBottom: 8 },
  featureList: { marginTop: 16, gap: 10 },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  featureText: { color: '#ccc', fontSize: 14 },
  planButton: { paddingVertical: 16, borderRadius: 14, alignItems: 'center', marginTop: 20 },
  planButtonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  compareTitle: { fontSize: 20, fontWeight: '700', color: '#fff', paddingHorizontal: 20, marginTop: 24, marginBottom: 12 },
  table: { marginHorizontal: 20, backgroundColor: '#1a1333', borderRadius: 14, overflow: 'hidden' },
  tableHeaderRow: { flexDirection: 'row', backgroundColor: '#2d2352', paddingVertical: 10, paddingHorizontal: 8 },
  tableHeaderCell: { flex: 1, color: '#8b8b9e', fontSize: 11, fontWeight: '600', textAlign: 'center' },
  tableDataRow: { flexDirection: 'row', paddingVertical: 10, paddingHorizontal: 8 },
  tableRowAlt: { backgroundColor: 'rgba(45,35,82,0.3)' },
  tableCell: { flex: 1, color: '#ccc', fontSize: 12, textAlign: 'center' },
  tableCellHighlight: { color: '#00b894', fontWeight: '600' },
  proCard: { marginHorizontal: 20, backgroundColor: '#1a1333', borderRadius: 24, padding: 28, borderWidth: 2, borderColor: '#6C5CE7', alignItems: 'center' },
  proBadge: { flexDirection: 'row', backgroundColor: '#6C5CE7', paddingVertical: 6, paddingHorizontal: 16, borderRadius: 20, alignItems: 'center', gap: 8, marginBottom: 16 },
  proBadgeText: { color: '#fff', fontSize: 16, fontWeight: '800', letterSpacing: 2 },
  proName: { fontSize: 24, fontWeight: '800', color: '#fff', marginBottom: 16 },
  proPriceRow: { flexDirection: 'row', gap: 12, marginBottom: 20 },
  proPriceOption: {},
  proPricePill: { paddingVertical: 12, paddingHorizontal: 20, borderRadius: 14, backgroundColor: '#2d2352', alignItems: 'center' },
  proPricePillActive: { backgroundColor: '#6C5CE7' },
  proPriceText: { color: '#8b8b9e', fontSize: 16, fontWeight: '700' },
  proPriceTextActive: { color: '#fff' },
  proSaveText: { color: '#00b894', fontSize: 11, fontWeight: '600', marginTop: 2 },
  cancelNote: { color: '#555', fontSize: 13, marginTop: 12, textAlign: 'center' },
  footer: { paddingHorizontal: 20, paddingVertical: 24, alignItems: 'center', gap: 6 },
  footerText: { color: '#555', fontSize: 12 },
});
