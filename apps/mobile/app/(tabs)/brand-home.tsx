import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { Card, Button, Badge } from '@collab-hub/ui-components';
import { useBrandDashboard, useBrandProfile } from '../../src/hooks/useBrand';
import { useAuthStore } from '../../src/stores/authStore';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { formatInr } from '../../src/config/market';

export default function BrandHomeScreen() {
  const router = useRouter();
  const { userProfile, role } = useAuthStore();
  const { data: dashboard, isLoading } = useBrandDashboard();
  const { data: brandProfile } = useBrandProfile();

  // This screen should only render for brand users.
  // Tabs routing hides it for non-brand users, but guard just in case.
  if (role !== 'brand') {
    return null;
  }

  const companyName = brandProfile?.company_name || userProfile?.full_name || 'Brand';

  if (isLoading) {
    return (
      <View className="flex-1 bg-surface justify-center items-center">
        <ActivityIndicator size="large" color="#7c3aed" />
      </View>
    );
  }

  const { stats, recentCampaigns, recentApplications } = dashboard || {};

  return (
    <SafeAreaView className="flex-1 bg-surface" edges={['top']}>
      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View className="px-6 pt-4 pb-6 flex-row justify-between items-center">
          <View className="flex-row items-center">
            <View className="w-12 h-12 bg-primary-500/20 rounded-xl mr-4 items-center justify-center">
              <Text className="text-xl">🏢</Text>
            </View>
            <View>
              <Text className="text-gray-400 text-sm">Welcome back,</Text>
              <Text className="text-2xl font-bold text-white">{companyName}</Text>
            </View>
          </View>
        </View>

        {/* KPI Cards */}
        <View className="px-6 mb-8">
          <View className="flex-row space-x-3">
            <Card className="flex-1" variant="outline">
              <View className="items-center">
                <Ionicons name="megaphone" size={20} color="#a78bfa" />
                <Text className="text-2xl font-bold text-white mt-2">{stats?.activeCampaigns || 0}</Text>
                <Text className="text-gray-400 text-xs mt-1">Active Campaigns</Text>
              </View>
            </Card>
            <Card className="flex-1" variant="outline">
              <View className="items-center">
                <Ionicons name="document-text" size={20} color="#34d399" />
                <Text className="text-2xl font-bold text-white mt-2">{stats?.totalApplications || 0}</Text>
                <Text className="text-gray-400 text-xs mt-1">Total Apps</Text>
              </View>
            </Card>
          </View>
          <View className="flex-row space-x-3 mt-3">
            <Card className="flex-1" variant="outline">
              <View className="items-center">
                <Ionicons name="time" size={20} color="#fbbf24" />
                <Text className="text-2xl font-bold text-white mt-2">{stats?.pendingReviews || 0}</Text>
                <Text className="text-gray-400 text-xs mt-1">Pending Reviews</Text>
              </View>
            </Card>
            <Card className="flex-1" variant="outline">
              <View className="items-center">
                <Ionicons name="wallet" size={20} color="#60a5fa" />
                <Text className="text-2xl font-bold text-white mt-2">{formatInr(stats?.totalSpent)}</Text>
                <Text className="text-gray-400 text-xs mt-1">Total Spent</Text>
              </View>
            </Card>
          </View>
        </View>

        {/* Subscription Banner */}
        <View className="px-6 mb-8">
          <LinearGradient colors={['#7c3aed30', '#1a133300']} className="rounded-2xl border border-primary-500/20 p-5">
            <View className="flex-row justify-between items-center">
              <View className="flex-1 mr-4">
                <Text className="text-white font-bold text-base">Free Plan</Text>
                <Text className="text-gray-400 text-sm mt-1">Upgrade to unlock unlimited campaigns and analytics.</Text>
              </View>
              <Button label="Upgrade" size="sm" onPress={() => router.push('/(tabs)/account' as any)} />
            </View>
          </LinearGradient>
        </View>

        {/* Active Campaigns */}
        <View className="px-6 mb-8">
          <View className="flex-row justify-between items-end mb-4">
            <Text className="text-xl font-bold text-white">Active Campaigns</Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)/campaigns' as any)}>
              <Text className="text-primary text-sm font-semibold">View all</Text>
            </TouchableOpacity>
          </View>

          {!recentCampaigns || recentCampaigns.length === 0 ? (
            <Text className="text-gray-500 italic py-4">No active campaigns. Create one to get started!</Text>
          ) : (
            recentCampaigns.map((camp: any) => (
              <Card
                key={camp.id}
                variant="default"
                padding="sm"
                className="mb-3"
                onTouchEnd={() => router.push(`/campaign/${camp.id}` as any)}
              >
                <View className="flex-row items-center p-2">
                  <View className="w-12 h-12 bg-primary-500/10 rounded-lg mr-4 items-center justify-center">
                    <Ionicons name="megaphone" size={20} color="#a78bfa" />
                  </View>
                  <View className="flex-1">
                    <Text className="text-white font-bold text-base" numberOfLines={1}>{camp.title}</Text>
                    <Text className="text-gray-400 text-xs mt-1">{camp._count?.campaign_applications || 0} applicants</Text>
                  </View>
                  <Badge label={camp.status || 'active'} variant="success" />
                </View>
              </Card>
            ))
          )}
        </View>

        {/* Recent Applications */}
        <View className="px-6 mb-12">
          <View className="flex-row justify-between items-end mb-4">
            <Text className="text-xl font-bold text-white">Awaiting Review</Text>
          </View>

          {!recentApplications || recentApplications.length === 0 ? (
            <Text className="text-gray-500 italic py-4">No pending applications to review.</Text>
          ) : (
            recentApplications.map((app: any) => (
              <Card
                key={app.id}
                variant="default"
                padding="sm"
                className="mb-3"
              >
                <View className="flex-row items-center p-2">
                  <View className="w-12 h-12 bg-green-500/10 rounded-lg mr-4 items-center justify-center">
                    <Text className="text-lg">👤</Text>
                  </View>
                  <View className="flex-1">
                    <Text className="text-white font-bold text-base" numberOfLines={1}>
                      {app.influencer_profiles?.first_name} {app.influencer_profiles?.last_name}
                    </Text>
                    <Text className="text-gray-400 text-xs mt-1">
                      for {app.campaigns?.title} · ${app.proposed_rate}
                    </Text>
                  </View>
                  <Badge label="Review" variant="warning" />
                </View>
              </Card>
            ))
          )}
        </View>
      </ScrollView>

      {/* FAB - New Campaign */}
      <TouchableOpacity
        className="absolute bottom-24 right-6 w-16 h-16 bg-primary-500 rounded-full items-center justify-center shadow-lg"
        style={{ elevation: 8 }}
        onPress={() => router.push('/campaign/create' as any)}
      >
        <Ionicons name="add" size={32} color="#fff" />
      </TouchableOpacity>
    </SafeAreaView>
  );
}
