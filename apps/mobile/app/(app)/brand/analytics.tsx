/**
 * Brand Analytics Dashboard — 4 Sections
 * 1. Campaign Performance Overview (KPIs + spend line chart + top niches bar chart)
 * 2. Per-Campaign ROI Report (dropdown + influencer table)
 * 3. Influencer Insights (best niches, recommended size, top performers, quick-invite)
 * 4. Application Funnel (per-campaign dropdown + funnel chart)
 */

import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, Dimensions, RefreshControl, FlatList,
} from 'react-native';
import { Stack } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { BarChart, LineChart } from 'react-native-gifted-charts';
import { useAuthStore } from '../../../src/stores/authStore';
import { AnalyticsSkeleton } from '../../../src/components/SkeletonLoader';

const API_BASE = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000/api/v1';
const { width: SW } = Dimensions.get('window');
const CW = SW - 64;

// ─── Shared widgets ─────────────────────────────────────────────────────────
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

// ─── Main screen ────────────────────────────────────────────────────────────
export default function BrandAnalyticsScreen() {
  const { session } = useAuthStore();
  const token = session?.access_token;
  const H: any = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

  const [overview, setOverview] = useState<any>(null);
  const [spend, setSpend] = useState<any[]>([]);
  const [niches, setNiches] = useState<any[]>([]);
  const [funnel, setFunnel] = useState<any>(null);
  const [insights, setInsights] = useState<any>(null);
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [selectedCampaign, setSelectedCampaign] = useState<string | null>(null);
  const [campaignReport, setCampaignReport] = useState<any>(null);
  const [selectedFunnelCampaign, setSelectedFunnelCampaign] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const f = (url: string) => fetch(`${API_BASE}${url}`, { headers: H }).then(r => r.json()).catch(() => null);

  const fetchAll = async () => {
    const [ov, sp, ni, fn, ins] = await Promise.all([
      f('/analytics/brand/overview'), f('/analytics/brand/spend'),
      f('/analytics/brand/niches'), f('/analytics/brand/funnel'),
      f('/analytics/brand/insights'),
    ]);
    setOverview(ov); setSpend(sp || []); setNiches(ni || []); setFunnel(fn); setInsights(ins);
    // Also load campaign list for dropdowns
    const camps = await f('/campaigns?brand=mine');
    if (Array.isArray(camps)) setCampaigns(camps);
    else if (camps?.data) setCampaigns(camps.data);
    setLoading(false); setRefreshing(false);
  };

  useEffect(() => { fetchAll(); }, []);
  const onRefresh = () => { setRefreshing(true); fetchAll(); };

  const loadCampaignReport = async (id: string) => {
    setSelectedCampaign(id);
    const data = await f(`/analytics/brand/campaign/${id}`);
    setCampaignReport(data);
  };

  const loadFunnel = async (campaignId: string | null) => {
    setSelectedFunnelCampaign(campaignId);
    const url = campaignId ? `/analytics/brand/funnel?campaignId=${campaignId}` : '/analytics/brand/funnel';
    const data = await f(url);
    setFunnel(data);
  };

  if (loading) return (
    <View style={s.container}>
      <Stack.Screen options={{ title: 'Brand Analytics' }} />
      <AnalyticsSkeleton />
    </View>
  );

  const spendChart = spend.map((x: any) => ({ value: x.amount, label: x.month?.substring(5), frontColor: '#6C5CE7' }));
  const nicheChart = niches.map((x: any) => ({ value: x.count, label: x.niche?.substring(0, 8), frontColor: '#a29bfe' }));

  const funnelStages = funnel ? [
    { label: 'Received', value: funnel.received, color: '#6C5CE7' },
    { label: 'Shortlisted', value: funnel.shortlisted, color: '#a29bfe' },
    { label: 'Accepted', value: funnel.accepted, color: '#00b894' },
    { label: 'Completed', value: funnel.completed, color: '#00cec9' },
  ] : [];

  return (
    <ScrollView style={s.container} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
      <Stack.Screen options={{ title: 'Brand Analytics' }} />

      {/* ── Section 1: Campaign Performance Overview ── */}
      <SecHdr title="Campaign Performance" icon="stats-chart" />
      <View style={s.kpiGrid}>
        <KPI icon="megaphone" label="Campaigns" value={overview?.totalCampaigns || 0} color="#6C5CE7" />
        <KPI icon="people" label="Influencers" value={overview?.totalInfluencers || 0} color="#00b894" />
        <KPI icon="wallet" label="Total Spent" value={`₹${((overview?.totalSpent || 0) / 1000).toFixed(1)}k`} color="#e17055" />
        <KPI icon="checkmark-circle" label="Success Rate" value={`${overview?.successRate || 0}%`} color="#00cec9" />
      </View>
      {overview?.avgMatchScore && (
        <View style={s.matchBar}>
          <Text style={s.matchLbl}>Avg Match Score</Text>
          <View style={s.matchTrack}><View style={[s.matchFill, { width: `${overview.avgMatchScore}%` }]} /></View>
          <Text style={s.matchVal}>{overview.avgMatchScore}%</Text>
        </View>
      )}
      {spendChart.length > 0 && (
        <View style={s.chartBox}>
          <Text style={s.chartTitle}>Spend by Month</Text>
          <LineChart data={spendChart} width={CW} height={180} color="#6C5CE7" dataPointsColor="#6C5CE7" startFillColor="rgba(108,92,231,0.2)" endFillColor="rgba(108,92,231,0.01)" areaChart curved isAnimated animationDuration={800} spacing={CW / Math.max(spendChart.length, 1)} yAxisTextStyle={s.ax} xAxisLabelTextStyle={s.ax} hideRules noOfSections={4} />
        </View>
      )}
      {nicheChart.length > 0 && (
        <View style={s.chartBox}>
          <Text style={s.chartTitle}>Top Performing Niches</Text>
          <BarChart data={nicheChart} width={CW} height={180} barWidth={24} spacing={14} roundedTop isAnimated animationDuration={800} yAxisTextStyle={s.ax} xAxisLabelTextStyle={s.ax} hideRules noOfSections={4} barBorderRadius={6} />
        </View>
      )}

      {/* ── Section 2: Per-Campaign ROI Report ── */}
      <SecHdr title="Per-Campaign ROI Report" icon="document-text" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.dropdownRow}>
        {campaigns.map((c: any) => (
          <TouchableOpacity key={c.id} style={[s.dropdownPill, selectedCampaign === c.id && s.dropdownPillActive]} onPress={() => loadCampaignReport(c.id)}>
            <Text style={[s.dropdownPillText, selectedCampaign === c.id && s.dropdownPillTextActive]}>{c.title}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
      {campaignReport && (
        <View style={s.reportCard}>
          <View style={s.reportSummary}>
            <Text style={s.reportSummaryText}>Reach: {campaignReport.summary?.totalReach?.toLocaleString()}</Text>
            <Text style={s.reportSummaryText}>Cost/Reach: ₹{campaignReport.summary?.costPerReach?.toFixed(2)}</Text>
            <Text style={s.reportSummaryText}>{campaignReport.summary?.totalInfluencers} influencers</Text>
          </View>
          {/* Influencer table */}
          <View style={s.tableHeader}>
            <Text style={[s.th, { flex: 2 }]}>Handle</Text>
            <Text style={s.th}>Followers</Text>
            <Text style={s.th}>Eng %</Text>
            <Text style={s.th}>Paid</Text>
          </View>
          {(campaignReport.influencers || []).map((inf: any, i: number) => (
            <View key={i} style={s.tableRow}>
              <Text style={[s.td, { flex: 2 }]} numberOfLines={1}>{inf.handle}</Text>
              <Text style={s.td}>{(inf.followers / 1000).toFixed(1)}k</Text>
              <Text style={s.td}>{inf.engagementRate}%</Text>
              <Text style={s.td}>₹{inf.amountPaid}</Text>
            </View>
          ))}
        </View>
      )}

      {/* ── Section 3: Influencer Insights ── */}
      <SecHdr title="Influencer Insights" icon="bulb" />
      {insights && (
        <View style={s.insightsCard}>
          <Text style={s.insightLabel}>Best niches for your brand:</Text>
          {(insights.bestNiches || []).map((n: any) => (
            <View key={n.niche} style={s.insightRow}>
              <Text style={s.insightNiche}>{n.niche}</Text>
              <Text style={s.insightScore}>Avg score: {n.avgScore}%</Text>
            </View>
          ))}
          <Text style={[s.insightLabel, { marginTop: 16 }]}>Recommended influencer size</Text>
          <View style={s.recSizePill}><Text style={s.recSizeText}>{insights.recommendedSize}</Text></View>

          {insights.topPerformers?.length > 0 && (
            <>
              <Text style={[s.insightLabel, { marginTop: 16 }]}>⭐ Top Performers</Text>
              {insights.topPerformers.map((tp: any) => (
                <View key={tp.influencerId} style={s.topPerfRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={s.topPerfHandle}>@{tp.handle}</Text>
                    <Text style={s.topPerfMeta}>{tp.niche} • {(tp.followerCount / 1000).toFixed(1)}k • ⭐ {tp.rating}</Text>
                  </View>
                  <TouchableOpacity style={s.inviteBtn}>
                    <Text style={s.inviteBtnText}>Work Again</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </>
          )}
        </View>
      )}

      {/* ── Section 4: Application Funnel ── */}
      <SecHdr title="Application Funnel" icon="funnel" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.dropdownRow}>
        <TouchableOpacity style={[s.dropdownPill, !selectedFunnelCampaign && s.dropdownPillActive]} onPress={() => loadFunnel(null)}>
          <Text style={[s.dropdownPillText, !selectedFunnelCampaign && s.dropdownPillTextActive]}>All Campaigns</Text>
        </TouchableOpacity>
        {campaigns.map((c: any) => (
          <TouchableOpacity key={c.id} style={[s.dropdownPill, selectedFunnelCampaign === c.id && s.dropdownPillActive]} onPress={() => loadFunnel(c.id)}>
            <Text style={[s.dropdownPillText, selectedFunnelCampaign === c.id && s.dropdownPillTextActive]}>{c.title}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
      <View style={s.funnelWrap}>
        {funnelStages.map((stage) => {
          const maxVal = funnelStages[0]?.value || 1;
          const pct = Math.max((stage.value / maxVal) * 100, 25);
          return (
            <View key={stage.label} style={s.funnelRow}>
              <View style={[s.funnelBar, { width: `${pct}%`, backgroundColor: stage.color }]}>
                <Text style={s.funnelBarText}>{stage.label}: {stage.value}</Text>
              </View>
            </View>
          );
        })}
      </View>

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
  matchBar: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 20, marginTop: 14, backgroundColor: '#1a1333', borderRadius: 12, padding: 12 },
  matchLbl: { color: '#8b8b9e', fontSize: 12, width: 90 },
  matchTrack: { flex: 1, height: 8, backgroundColor: '#2d2352', borderRadius: 4, overflow: 'hidden' },
  matchFill: { height: '100%', backgroundColor: '#6C5CE7', borderRadius: 4 },
  matchVal: { color: '#fff', fontWeight: '700', marginLeft: 10, width: 40, textAlign: 'right' },
  chartBox: { marginHorizontal: 20, marginTop: 16, backgroundColor: '#1a1333', borderRadius: 14, padding: 14, overflow: 'hidden' },
  chartTitle: { color: '#fff', fontSize: 15, fontWeight: '600', marginBottom: 10 },
  ax: { color: '#8b8b9e', fontSize: 9 },
  dropdownRow: { paddingHorizontal: 16, marginBottom: 12 },
  dropdownPill: { backgroundColor: '#1a1333', paddingVertical: 8, paddingHorizontal: 16, borderRadius: 20, marginRight: 8 },
  dropdownPillActive: { backgroundColor: '#6C5CE7' },
  dropdownPillText: { color: '#8b8b9e', fontSize: 13 },
  dropdownPillTextActive: { color: '#fff', fontWeight: '600' },
  reportCard: { marginHorizontal: 20, backgroundColor: '#1a1333', borderRadius: 14, padding: 14 },
  reportSummary: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 12 },
  reportSummaryText: { color: '#a29bfe', fontSize: 13, fontWeight: '600' },
  tableHeader: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#2d2352', paddingBottom: 8 },
  th: { flex: 1, color: '#8b8b9e', fontSize: 11, fontWeight: '600' },
  tableRow: { flexDirection: 'row', paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#2d2352' },
  td: { flex: 1, color: '#fff', fontSize: 13 },
  insightsCard: { marginHorizontal: 20, backgroundColor: '#1a1333', borderRadius: 14, padding: 16 },
  insightLabel: { color: '#8b8b9e', fontSize: 13, fontWeight: '600', marginBottom: 8 },
  insightRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  insightNiche: { color: '#fff', fontSize: 14 },
  insightScore: { color: '#a29bfe', fontSize: 13 },
  recSizePill: { backgroundColor: '#2d2352', alignSelf: 'flex-start', paddingVertical: 6, paddingHorizontal: 14, borderRadius: 8 },
  recSizeText: { color: '#6C5CE7', fontWeight: '700', fontSize: 14 },
  topPerfRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10, paddingVertical: 6 },
  topPerfHandle: { color: '#fff', fontWeight: '600', fontSize: 14 },
  topPerfMeta: { color: '#8b8b9e', fontSize: 12, marginTop: 2 },
  inviteBtn: { backgroundColor: '#6C5CE7', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 8 },
  inviteBtnText: { color: '#fff', fontSize: 12, fontWeight: '600' },
  funnelWrap: { paddingHorizontal: 20, gap: 8 },
  funnelRow: { width: '100%', alignItems: 'center' },
  funnelBar: { paddingVertical: 12, borderRadius: 10, paddingHorizontal: 16, alignSelf: 'center' },
  funnelBarText: { color: '#fff', fontWeight: '600', fontSize: 14, textAlign: 'center' },
});
