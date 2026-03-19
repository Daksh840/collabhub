/**
 * Influencer Analytics Dashboard — 4 Sections
 * 1. Earnings (KPIs + chart + upcoming payouts + CSV export)
 * 2. Profile Performance (views, acceptance rate, avg match score, top niches)
 * 3. Campaign History (brand, campaign, rate, rating, date + portfolio button)
 * 4. Benchmarking (Pro only — engagement vs niche, pricing, completeness, AI tips)
 */

import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, Dimensions, RefreshControl, Linking, Alert,
} from 'react-native';
import { Stack } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { BarChart } from 'react-native-gifted-charts';
import { useAuthStore } from '../../../src/stores/authStore';

const API_BASE = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000/api/v1';
const { width: SW } = Dimensions.get('window');
const CW = SW - 64;

const KPI = ({ icon, label, value, color }: any) => (
  <View style={[s.kpi, { borderLeftColor: color }]}>
    <View style={[s.kpiIconWrap, { backgroundColor: color + '20' }]}>
      <Ionicons name={icon} size={18} color={color} />
    </View>
    <Text style={s.kpiVal}>{value}</Text>
    <Text style={s.kpiLbl}>{label}</Text>
  </View>
);
const SecHdr = ({ title, icon }: any) => (
  <View style={s.secHdr}><Ionicons name={icon} size={20} color="#6C5CE7" /><Text style={s.secTitle}>{title}</Text></View>
);

export default function InfluencerAnalyticsScreen() {
  const { session } = useAuthStore();
  const token = session?.access_token;
  const H: any = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

  const [overview, setOverview] = useState<any>(null);
  const [earnings, setEarnings] = useState<any[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  const [benchmarks, setBenchmarks] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const f = (url: string) => fetch(`${API_BASE}${url}`, { headers: H }).then(r => r.ok ? r.json() : null).catch(() => null);

  const fetchAll = async () => {
    const [ov, ea] = await Promise.all([f('/analytics/influencer/overview'), f('/analytics/influencer/earnings')]);
    setOverview(ov); setEarnings(ea || []);
    // Non-critical
    const hi = await f('/analytics/influencer/history');
    if (Array.isArray(hi)) setHistory(hi);
    const bm = await f('/analytics/influencer/benchmarks');
    setBenchmarks(bm);
    setLoading(false); setRefreshing(false);
  };

  useEffect(() => { fetchAll(); }, []);
  const onRefresh = () => { setRefreshing(true); fetchAll(); };
  const downloadCSV = () => { Linking.openURL(`${API_BASE}/analytics/influencer/earnings/export`).catch(() => Alert.alert('Error', 'Could not download')); };

  if (loading) return <View style={s.center}><Stack.Screen options={{ title: 'Analytics' }} /><ActivityIndicator size="large" color="#6C5CE7" /></View>;

  const earningsChart = earnings.map(e => ({ value: e.amount, label: e.month?.substring(5), frontColor: '#6C5CE7' }));

  return (
    <ScrollView style={s.container} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
      <Stack.Screen options={{ title: 'My Analytics' }} />

      {/* ── Section 1: Earnings ── */}
      <SecHdr title="Earnings" icon="cash" />
      <View style={s.kpiGrid}>
        <KPI icon="wallet" label="Total Earned" value={`₹${((overview?.totalEarned || 0) / 1000).toFixed(1)}k`} color="#00b894" />
        <KPI icon="trending-up" label="This Month" value={`₹${(overview?.thisMonth || 0).toLocaleString()}`} color="#6C5CE7" />
        <KPI icon="trending-down" label="Last Month" value={`₹${(overview?.lastMonth || 0).toLocaleString()}`} color="#fdcb6e" />
        <KPI icon="document-text" label="Accept Rate" value={`${overview?.acceptedRate || 0}%`} color="#e17055" />
      </View>

      {earningsChart.length > 0 && (
        <View style={s.chartBox}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <Text style={s.chartTitle}>Earnings Trend</Text>
            <TouchableOpacity style={s.dlBtn} onPress={downloadCSV}>
              <Ionicons name="download" size={14} color="#6C5CE7" /><Text style={s.dlBtnText}>CSV</Text>
            </TouchableOpacity>
          </View>
          <BarChart data={earningsChart} width={CW} height={180} barWidth={22} spacing={14} roundedTop isAnimated animationDuration={800} yAxisTextStyle={s.ax} xAxisLabelTextStyle={s.ax} hideRules noOfSections={4} barBorderRadius={6} />
        </View>
      )}

      {/* Upcoming Payouts */}
      {overview?.upcomingPayouts?.length > 0 && (
        <View style={s.upcomingCard}>
          <Text style={s.upcomingTitle}>💰 Upcoming Payouts</Text>
          {overview.upcomingPayouts.map((p: any, i: number) => (
            <View key={i} style={s.upcomingRow}>
              <Text style={s.upcomingCampaign}>{p.campaign}</Text>
              <Text style={s.upcomingAmount}>₹{p.amount.toLocaleString()}</Text>
            </View>
          ))}
        </View>
      )}

      {/* ── Section 2: Profile Performance ── */}
      <SecHdr title="Profile Performance" icon="analytics" />
      <View style={s.perfCard}>
        <View style={s.perfRow}>
          <Text style={s.perfLbl}>Applications Submitted</Text>
          <Text style={s.perfVal}>{overview?.applicationsSubmitted || 0}</Text>
        </View>
        <View style={s.perfRow}>
          <Text style={s.perfLbl}>Acceptance Rate</Text>
          <View style={s.rateBar}><View style={[s.rateFill, { width: `${overview?.acceptedRate || 0}%` }]} /></View>
          <Text style={s.perfVal}>{overview?.acceptedRate || 0}%</Text>
        </View>
        {overview?.avgMatchScore !== null && (
          <View style={s.perfRow}>
            <Text style={s.perfLbl}>Avg Match Score</Text>
            <View style={s.rateBar}><View style={[s.rateFill, { width: `${overview?.avgMatchScore || 0}%`, backgroundColor: '#a29bfe' }]} /></View>
            <Text style={s.perfVal}>{overview?.avgMatchScore}%</Text>
          </View>
        )}
        {overview?.topNiches?.length > 0 && (
          <View style={{ marginTop: 10 }}>
            <Text style={s.perfLbl}>Most In-Demand Niches</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
              {overview.topNiches.map((n: any) => (
                <View key={n.niche} style={s.nichePill}><Text style={s.nichePillText}>{n.niche} ({n.count})</Text></View>
              ))}
            </View>
          </View>
        )}
      </View>

      {/* ── Section 3: Campaign History ── */}
      <SecHdr title="Campaign History" icon="time" />
      {history.length === 0 ? (
        <Text style={s.empty}>No completed campaigns yet</Text>
      ) : (
        <View style={s.historyList}>
          {history.slice(0, 15).map((item: any) => (
            <View key={item.id} style={s.histItem}>
              <View style={{ flex: 1 }}>
                <Text style={s.histTitle}>{item.campaignTitle}</Text>
                <Text style={s.histMeta}>{item.brandName} • {item.platform} • {new Date(item.date).toLocaleDateString()}</Text>
                {item.rating != null && <Text style={s.histRating}>⭐ {item.rating}/5</Text>}
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={s.histRate}>₹{item.rate?.toLocaleString()}</Text>
                <TouchableOpacity style={s.portfolioBtn}><Text style={s.portfolioBtnText}>+ Portfolio</Text></TouchableOpacity>
              </View>
            </View>
          ))}
        </View>
      )}

      {/* ── Section 4: Benchmarking (Pro) ── */}
      <SecHdr title="Benchmarking" icon="podium" />
      {benchmarks ? (
        <View style={s.benchCard}>
          <View style={s.benchRow}>
            <Text style={s.benchLbl}>Your Engagement</Text>
            <Text style={s.benchYou}>{benchmarks.yourEngagementRate}%</Text>
            <Text style={s.benchVs}>vs</Text>
            <Text style={s.benchAvg}>{benchmarks.nicheAvgEngagementRate}% avg</Text>
          </View>
          <View style={s.benchRow}>
            <Text style={s.benchLbl}>Your Pricing</Text>
            <Text style={s.benchYou}>₹{benchmarks.yourPriceRange?.min}-{benchmarks.yourPriceRange?.max}</Text>
            <Text style={s.benchVs}>vs</Text>
            <Text style={s.benchAvg}>₹{benchmarks.nicheAvgPriceRange?.min}-{benchmarks.nicheAvgPriceRange?.max}</Text>
          </View>
          <View style={s.benchRow}>
            <Text style={s.benchLbl}>Completeness</Text>
            <View style={s.compBar}><View style={[s.compFill, { width: `${benchmarks.profileCompleteness}%` }]} /></View>
            <Text style={s.benchYou}>{benchmarks.profileCompleteness}%</Text>
          </View>
          {benchmarks.tips?.length > 0 && (
            <View style={s.tipsBox}>
              <Text style={s.tipsTitle}>💡 AI Suggestions</Text>
              {benchmarks.tips.map((t: string, i: number) => <Text key={i} style={s.tipText}>• {t}</Text>)}
            </View>
          )}
        </View>
      ) : (
        <View style={s.lockBox}>
          <Ionicons name="lock-closed" size={30} color="#8b8b9e" />
          <Text style={s.lockText}>Benchmarking is a Pro feature</Text>
          <TouchableOpacity style={s.upgradeBtn}><Text style={s.upgradeBtnText}>Upgrade to Pro</Text></TouchableOpacity>
        </View>
      )}

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f0a1e' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0f0a1e' },
  secHdr: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 24, paddingBottom: 10 },
  secTitle: { fontSize: 19, fontWeight: '700', color: '#fff', marginLeft: 8 },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 12, gap: 8 },
  kpi: { width: (SW - 40) / 2, backgroundColor: '#1a1333', borderRadius: 14, padding: 14, borderLeftWidth: 4, marginBottom: 4 },
  kpiIconWrap: { width: 32, height: 32, borderRadius: 8, justifyContent: 'center', alignItems: 'center', marginBottom: 8 },
  kpiVal: { fontSize: 22, fontWeight: '800', color: '#fff' },
  kpiLbl: { fontSize: 12, color: '#8b8b9e', marginTop: 2 },
  chartBox: { marginHorizontal: 20, marginTop: 16, backgroundColor: '#1a1333', borderRadius: 14, padding: 14, overflow: 'hidden' },
  chartTitle: { color: '#fff', fontSize: 15, fontWeight: '600' },
  ax: { color: '#8b8b9e', fontSize: 9 },
  dlBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#2d2352', paddingVertical: 5, paddingHorizontal: 10, borderRadius: 8 },
  dlBtnText: { color: '#6C5CE7', fontSize: 12, fontWeight: '600', marginLeft: 4 },
  upcomingCard: { marginHorizontal: 20, marginTop: 16, backgroundColor: '#1a1333', borderRadius: 14, padding: 14 },
  upcomingTitle: { color: '#fdcb6e', fontSize: 15, fontWeight: '700', marginBottom: 8 },
  upcomingRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  upcomingCampaign: { color: '#fff', fontSize: 14 },
  upcomingAmount: { color: '#00b894', fontWeight: '700', fontSize: 14 },
  perfCard: { marginHorizontal: 20, backgroundColor: '#1a1333', borderRadius: 14, padding: 14 },
  perfRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  perfLbl: { color: '#8b8b9e', fontSize: 13, width: 140 },
  perfVal: { color: '#fff', fontSize: 14, fontWeight: '700', width: 50, textAlign: 'right' },
  rateBar: { flex: 1, height: 7, backgroundColor: '#2d2352', borderRadius: 4, overflow: 'hidden', marginHorizontal: 6 },
  rateFill: { height: '100%', backgroundColor: '#00b894', borderRadius: 4 },
  nichePill: { backgroundColor: '#2d2352', paddingVertical: 4, paddingHorizontal: 10, borderRadius: 8 },
  nichePillText: { color: '#a29bfe', fontSize: 12, fontWeight: '600' },
  empty: { color: '#8b8b9e', textAlign: 'center', paddingVertical: 20, fontSize: 14 },
  historyList: { paddingHorizontal: 20, gap: 8 },
  histItem: { flexDirection: 'row', backgroundColor: '#1a1333', borderRadius: 12, padding: 14, alignItems: 'center' },
  histTitle: { color: '#fff', fontSize: 14, fontWeight: '600' },
  histMeta: { color: '#8b8b9e', fontSize: 12, marginTop: 3 },
  histRating: { color: '#fdcb6e', fontSize: 12, marginTop: 2 },
  histRate: { color: '#00b894', fontSize: 15, fontWeight: '700' },
  portfolioBtn: { marginTop: 4, backgroundColor: '#2d2352', paddingVertical: 3, paddingHorizontal: 8, borderRadius: 6 },
  portfolioBtnText: { color: '#6C5CE7', fontSize: 11, fontWeight: '600' },
  benchCard: { marginHorizontal: 20, backgroundColor: '#1a1333', borderRadius: 14, padding: 14, gap: 12 },
  benchRow: { flexDirection: 'row', alignItems: 'center' },
  benchLbl: { color: '#8b8b9e', fontSize: 12, width: 120 },
  benchYou: { color: '#fff', fontSize: 13, fontWeight: '700' },
  benchVs: { color: '#555', fontSize: 11, marginHorizontal: 6 },
  benchAvg: { color: '#8b8b9e', fontSize: 12 },
  compBar: { flex: 1, height: 7, backgroundColor: '#2d2352', borderRadius: 4, overflow: 'hidden', marginHorizontal: 6 },
  compFill: { height: '100%', backgroundColor: '#6C5CE7', borderRadius: 4 },
  tipsBox: { marginTop: 6, backgroundColor: '#0f0a1e', borderRadius: 10, padding: 12 },
  tipsTitle: { color: '#fdcb6e', fontSize: 14, fontWeight: '700', marginBottom: 6 },
  tipText: { color: '#ccc', fontSize: 12, lineHeight: 20 },
  lockBox: { marginHorizontal: 20, backgroundColor: '#1a1333', borderRadius: 14, padding: 28, alignItems: 'center' },
  lockText: { color: '#8b8b9e', fontSize: 14, marginTop: 8 },
  upgradeBtn: { marginTop: 14, backgroundColor: '#6C5CE7', paddingVertical: 10, paddingHorizontal: 22, borderRadius: 10 },
  upgradeBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
});
