import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { Card, Avatar, Button, Badge } from '@collab-hub/ui-components';
import { useAuthStore } from '../../src/stores/authStore';
import { useInfluencerDashboard } from '../../src/hooks/useInfluencer';
import { LinearGradient } from 'expo-linear-gradient';
import BrandHomeScreen from './brand-home';
import { formatInr, formatInrRange } from '../../src/config/market';

function InfluencerHomeScreen() {
  const router = useRouter();
  const { userProfile } = useAuthStore();

  const { data: dashboard, isLoading } = useInfluencerDashboard();
  
  const firstName = userProfile?.first_name || 'Creator';

  if (isLoading) {
    return (
      <View className="flex-1 bg-surface justify-center items-center">
        <ActivityIndicator size="large" color="#7c3aed" />
      </View>
    );
  }

  const { stats, applications, recommendedCampaigns } = dashboard || {};

  return (
    <View className="flex-1 bg-surface pt-16">
      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        <View className="px-6 mb-8 flex-row justify-between items-center">
          <View>
            <Text className="text-gray-400 text-sm mb-1">Welcome back,</Text>
            <Text className="text-[28px] font-bold text-white tracking-tight">{firstName}</Text>
          </View>
          <TouchableOpacity onPress={() => router.push('/(tabs)/profile' as any)}>
            <Avatar fallback={firstName} size="md" border />
          </TouchableOpacity>
        </View>

        {/* Stats Strip */}
        <View className="px-6 mb-8">
          <View className="flex-row space-x-3">
            <Card className="flex-1" variant="outline">
              <Text className="text-gray-400 text-xs mb-1">Earnings</Text>
              <Text className="text-xl font-bold text-white">{formatInr(stats?.totalEarnings)}</Text>
            </Card>
            <Card className="flex-1" variant="outline">
              <Text className="text-gray-400 text-xs mb-1">Completed</Text>
              <Text className="text-xl font-bold text-white">{stats?.campaignsCompleted || 0}</Text>
            </Card>
            <Card className="flex-1" variant="outline">
              <Text className="text-gray-400 text-xs mb-1">Views</Text>
              <Text className="text-xl font-bold text-white">{stats?.profileViews || 0}</Text>
            </Card>
            <Card className="flex-1" variant="outline">
              <Text className="text-gray-400 text-xs mb-1">Rating</Text>
              <Text className="text-xl font-bold text-white">{stats?.avgRating || 'New'}</Text>
            </Card>
          </View>
        </View>

        {/* AI Campaigns for you */}
        <View className="mb-8">
          <View className="px-6 flex-row justify-between items-end mb-4">
            <Text className="text-xl font-bold text-white">Campaigns for you</Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)/discover' as any)}>
              <Text className="text-primary text-sm font-semibold">See all</Text>
            </TouchableOpacity>
          </View>
          
          <ScrollView horizontal showsHorizontalScrollIndicator={false} className="pl-6" contentContainerStyle={{ paddingRight: 48 }}>
            {!recommendedCampaigns || recommendedCampaigns.length === 0 ? (
              <Text className="text-gray-500 italic py-4">No recommendations right now.</Text>
            ) : (
              recommendedCampaigns.map((camp: any) => (
                <Card 
                  key={camp.id} 
                  variant="default" 
                  className="mr-4 w-64 overflow-hidden" 
                  padding="none"
                >
                  <LinearGradient colors={['#7c3aed40', 'transparent']} className="absolute inset-0 h-24" />
                  <View className="p-4 pt-5">
                    <View className="w-10 h-10 bg-white/10 rounded-full mb-3 items-center justify-center">
                      <Text className="text-lg">🎯</Text> {/* Logo shim */}
                    </View>
                    <Text className="text-white font-bold text-lg mb-1 leading-tight" numberOfLines={2}>
                      {camp.title}
                    </Text>
                    <Text className="text-gray-400 text-xs mb-4">{camp.brand_profiles?.company_name}</Text>
                    
                    <View className="flex-row items-center justify-between mt-auto">
                      <View>
                        <Text className="text-xs text-gray-500">Budget</Text>
                        <Text className="text-sm font-semibold text-white">
                          {formatInrRange(camp.budget_min, camp.budget_max)}
                        </Text>
                      </View>
                      <Button 
                        label="Apply" 
                        size="sm" 
                        onPress={() => router.push(`/campaign/${camp.id}` as any)} 
                      />
                    </View>
                  </View>
                </Card>
              ))
            )}
          </ScrollView>
        </View>

        {/* Pending Action Items */}
        <View className="px-6 mb-8">
          <Text className="text-xl font-bold text-white mb-4">Pending Actions</Text>
          <Card variant="outline" padding="sm" className="mb-3 border-orange-500/30 bg-orange-500/10" onTouchEnd={() => router.push('/(tabs)/inbox' as any)}>
            <View className="flex-row items-center p-2">
              <View className="w-12 h-12 bg-orange-500/20 rounded-lg mr-4 items-center justify-center">
                <Text className="text-lg">✍️</Text>
              </View>
              <View className="flex-1">
                <Text className="text-white font-bold text-base">Unsigned Contract</Text>
                <Text className="text-gray-400 text-xs mt-1">Tech Gear Co. Campaign</Text>
              </View>
              <Badge label="Action Required" variant="warning" />
            </View>
          </Card>
          <Card variant="outline" padding="sm" className="border-primary-500/30 bg-primary-500/10" onTouchEnd={() => router.push('/(tabs)/inbox' as any)}>
            <View className="flex-row items-center p-2">
              <View className="w-12 h-12 bg-primary-500/20 rounded-lg mr-4 items-center justify-center">
                <Text className="text-lg">💬</Text>
              </View>
              <View className="flex-1">
                <Text className="text-white font-bold text-base">2 Unread Messages</Text>
                <Text className="text-gray-400 text-xs mt-1">From Nike Running</Text>
              </View>
              <Badge label="New" variant="primary" />
            </View>
          </Card>
        </View>

        {/* Active Applications */}
        <View className="px-6 mb-12">
          <View className="flex-row justify-between items-end mb-4">
            <Text className="text-xl font-bold text-white">Active Applications</Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)/applications' as any)}>
              <Text className="text-primary text-sm font-semibold">Manage</Text>
            </TouchableOpacity>
          </View>
          
          {!applications || applications.length === 0 ? (
            <Text className="text-gray-500 py-4 italic">No active applications currently.</Text>
          ) : (
            applications.map((app: any) => (
              <Card 
                key={app.id} 
                variant="default" 
                padding="sm" 
                className="mb-3" 
                onTouchEnd={() => router.push(`/campaign/${app.campaign_id}` as any)}
              >
                <View className="flex-row items-center p-2">
                  <View className="w-12 h-12 bg-gray-800 rounded-lg mr-4 items-center justify-center">
                    <Text className="text-lg">✉️</Text>
                  </View>
                  <View className="flex-1">
                    <Text className="text-white font-bold text-base" numberOfLines={1}>
                      {app.campaigns?.title || 'Untitled Campaign'}
                    </Text>
                    <Text className="text-gray-400 text-xs mt-1">
                      Proposed: {formatInr(app.proposed_rate)}
                    </Text>
                  </View>
                  <Badge 
                    label={app.status} 
                    variant={app.status === 'active' || app.status === 'shortlisted' ? 'success' : 'warning'} 
                  />
                </View>
              </Card>
            ))
          )}
        </View>

      </ScrollView>
    </View>
  );
}

export default function HomeScreen() {
  const { role } = useAuthStore();
  if (role === 'brand') {
    return <BrandHomeScreen />;
  }
  return <InfluencerHomeScreen />;
}
