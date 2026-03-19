/**
 * Admin Analytics Dashboard
 * Platform KPIs: GMV, revenue, MAU, signups, campaigns, match score distribution, geographic breakdown
 */

import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  ActivityIndicator, Dimensions, RefreshControl,
} from 'react-native';
import { Stack } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { BarChart, PieChart } from 'react-native-gifted-charts';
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

const GEO_COLORS = ['#6C5CE7', '#a29bfe', '#00b894', '#00cec9', '#fdcb6e', '#e17055', '#fab1a0', '#ff7675', '#74b9ff', '#55efc4'];

export default function AdminAnalyticsScreen() {
  const { session } = useAuthStore();
  const token = session?.access_token;
  const H: any = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = async () => {
    try {
      const res = await fetch(`${API_BASE}/analytics/admin/overview`, { headers: H });
      if (!res.ok) throw new Error('Unauthorized');
      setData(await res.json());
    } catch (err) { console.error(err); }
    finally { setLoading(false); setRefreshing(false); }
  };

  useEffect(() => { fetchData(); }, []);
  const onRefresh = () => { setRefreshing(true); fetchData(); };

  if (loading) return <View style={s.center}><Stack.Screen options={{ title: 'Admin' }} /><ActivityIndicator size="large" color="#6C5CE7" /></View>;
  if (!data) return <View style={s.center}><Stack.Screen options={{ title: 'Admin' }} /><Ionicons name="lock-closed" size={40} color="#8b8b9e" /><Text style={{ color: '#8b8b9e', marginTop: 12 }}>Admin access required</Text></View>;

  const histogramData = Object.entries(data.matchScoreDistribution || {}).map(([range, count]: any) => ({
    value: count, label: range, frontColor: '#6C5CE7',
  }));
  const signupsChart = (data.signupsByWeek || []).map((x: any) => ({
    value: x.count, label: x.week?.substring(5), frontColor: '#00b894',
  }));
  const geoPie = (data.geographicBreakdown || []).slice(0, 8).map((g: any, i: number) => ({
    value: g.count, text: g.country, color: GEO_COLORS[i % GEO_COLORS.length], shiftTextX: -10,
  }));

  return (
    <ScrollView style={s.container} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
      <Stack.Screen options={{ title: 'Admin Dashboard' }} />

      <SecHdr title="Platform Overview" icon="globe" />
      <View style={s.kpiGrid}>
        <KPI icon="cash" label="Total GMV" value={`₹${(data.totalGMV / 100000).toFixed(1)}L`} color="#00b894" />
        <KPI icon="trending-up" label="Revenue" value={`₹${(data.platformRevenue / 1000).toFixed(1)}k`} color="#6C5CE7" />
        <KPI icon="people" label="MAU" value={`${data.mau}`} color="#e17055" />
        <KPI icon="person-add" label="New (30d)" value={`${data.newSignups30d}`} color="#fdcb6e" />
        <KPI icon="business" label="Brands" value={`${data.totalBrands}`} color="#00cec9" />
        <KPI icon="star" label="Influencers" value={`${data.totalInfluencers}`} color="#a29bfe" />
        <KPI icon="megaphone" label="Campaigns" value={`${data.totalCampaigns}`} color="#ff7675" />
        <KPI icon="card" label="Subscriptions" value={`${data.activeSubscriptions}`} color="#fab1a0" />
      </View>

      {signupsChart.length > 0 && (
        <View style={s.chartBox}>
          <Text style={s.chartTitle}>New Signups (Weekly)</Text>
          <BarChart data={signupsChart} width={CW} height={170} barWidth={18} spacing={12} roundedTop isAnimated animationDuration={800} yAxisTextStyle={s.ax} xAxisLabelTextStyle={s.ax} hideRules noOfSections={4} barBorderRadius={5} />
        </View>
      )}

      <SecHdr title="Campaign Creation Rate" icon="rocket" />
      <View style={s.rateCard}>
        <Text style={s.rateVal}>{data.recentCampaigns30d}</Text>
        <Text style={s.rateLbl}>campaigns created in last 30 days</Text>
        <Text style={s.rateTotal}>{data.totalCampaigns} total campaigns</Text>
      </View>

      {histogramData.length > 0 && (
        <View style={s.chartBox}>
          <Text style={s.chartTitle}>Match Score Distribution</Text>
          <BarChart data={histogramData} width={CW} height={170} barWidth={30} spacing={18} roundedTop isAnimated animationDuration={800} yAxisTextStyle={s.ax} xAxisLabelTextStyle={s.ax} hideRules noOfSections={4} barBorderRadius={5} />
        </View>
      )}

      {/* Geographic Breakdown */}
      <SecHdr title="Geographic Breakdown" icon="earth" />
      {geoPie.length > 0 ? (
        <View style={s.geoCard}>
          <View style={{ alignItems: 'center' }}>
            <PieChart
              data={geoPie}
              donut
              radius={80}
              innerRadius={50}
              isAnimated
              animationDuration={800}
              centerLabelComponent={() => <Text style={{ color: '#fff', fontWeight: '700' }}>{data.totalUsers}</Text>}
            />
          </View>
          <View style={s.geoLegend}>
            {(data.geographicBreakdown || []).slice(0, 8).map((g: any, i: number) => (
              <View key={g.country} style={s.geoRow}>
                <View style={[s.geoDot, { backgroundColor: GEO_COLORS[i % GEO_COLORS.length] }]} />
                <Text style={s.geoCountry}>{g.country}</Text>
                <Text style={s.geoCount}>{g.count}</Text>
              </View>
            ))}
          </View>
        </View>
      ) : (
        <Text style={s.empty}>No geographic data available</Text>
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
  chartTitle: { color: '#fff', fontSize: 15, fontWeight: '600', marginBottom: 10 },
  ax: { color: '#8b8b9e', fontSize: 9 },
  rateCard: { marginHorizontal: 20, backgroundColor: '#1a1333', borderRadius: 14, padding: 20, alignItems: 'center' },
  rateVal: { fontSize: 40, fontWeight: '800', color: '#6C5CE7' },
  rateLbl: { fontSize: 14, color: '#8b8b9e', marginTop: 4 },
  rateTotal: { fontSize: 12, color: '#555', marginTop: 6 },
  geoCard: { marginHorizontal: 20, backgroundColor: '#1a1333', borderRadius: 14, padding: 16 },
  geoLegend: { marginTop: 16, gap: 6 },
  geoRow: { flexDirection: 'row', alignItems: 'center' },
  geoDot: { width: 10, height: 10, borderRadius: 5, marginRight: 8 },
  geoCountry: { flex: 1, color: '#fff', fontSize: 14 },
  geoCount: { color: '#8b8b9e', fontSize: 13, fontWeight: '600' },
  empty: { color: '#8b8b9e', textAlign: 'center', paddingVertical: 20, fontSize: 14 },
});
