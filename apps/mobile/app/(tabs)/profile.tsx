import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { Avatar, Button, Card, Badge } from '@collab-hub/ui-components';
import { useAuthStore } from '../../src/stores/authStore';
import { useInfluencerProfile, useInfluencerDashboard } from '../../src/hooks/useInfluencer';
import { UserRole } from '@collab-hub/shared-types';
import { api } from '../../src/services/api';
import { Ionicons } from '@expo/vector-icons';

export default function ProfileScreen() {
  const router = useRouter();
  const { userProfile, signOut } = useAuthStore();
  const { data: profileData, isLoading: loadingProfile } = useInfluencerProfile();
  const { data: dashboardData, isLoading: loadingDashboard } = useInfluencerDashboard();

  const handleLogout = async () => {
    try {
      await api.post('/auth/logout');
    } catch (e) {
      console.warn('Logout API failed', e);
    } finally {
      signOut();
      router.replace('/(auth)/login');
    }
  };

  const isBrand = userProfile?.role === UserRole.BRAND;
  const displayName = userProfile?.first_name 
    ? `${userProfile.first_name} ${userProfile.last_name}`
    : 'User Profile';

  if (loadingProfile || loadingDashboard) {
    return (
      <View className="flex-1 bg-surface justify-center items-center">
        <ActivityIndicator size="large" color="#7c3aed" />
      </View>
    );
  }

  const stats = dashboardData?.stats;

  return (
    <View className="flex-1 bg-surface pt-16">
      <View className="flex-row justify-between items-center px-6 mb-6">
        <Text className="text-[28px] font-bold text-white tracking-tight">Profile</Text>
        <TouchableOpacity onPress={() => Alert.alert('Settings', 'Coming soon')}>
          <Ionicons name="settings-outline" size={24} color="#9ca3af" />
        </TouchableOpacity>
      </View>

      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View className="items-center px-6 mb-8 mt-4">
          <Avatar fallback={displayName} size="xl" className="mb-4" border />
          <Text className="text-2xl font-bold text-white mb-1">{displayName}</Text>
          <Text className="text-gray-400 text-sm mb-3">
            @{profileData?.instagram_handle || profileData?.tiktok_handle || 'creator'}
          </Text>
          <Badge label={isBrand ? 'Brand Account' : 'Creator Account'} variant="primary" size="md" />
        </View>

        {/* Stats / Numbers */}
        <View className="flex-row justify-around px-6 mb-8 border-y border-gray-800 py-4 bg-surface-light">
          <View className="items-center">
            <Text className="text-xl font-bold text-white mb-1">
              {stats?.campaignsCompleted || 0}
            </Text>
            <Text className="text-xs text-gray-500 uppercase tracking-wider">
              {isBrand ? 'Active Campaigns' : 'Completed'}
            </Text>
          </View>
          <View className="w-[1px] h-full bg-gray-800" />
          <View className="items-center">
            <Text className="text-xl font-bold text-white mb-1">
              ${stats?.totalEarnings || 0}
            </Text>
            <Text className="text-xs text-gray-500 uppercase tracking-wider">
              {isBrand ? 'Spent' : 'Earned'}
            </Text>
          </View>
          <View className="w-[1px] h-full bg-gray-800" />
          <View className="items-center">
            <Text className="text-xl font-bold text-brand-400 mb-1">{stats?.avgRating || '—'}</Text>
            <Text className="text-xs text-gray-500 uppercase tracking-wider">Rating</Text>
          </View>
        </View>

        <View className="px-6 mb-8">
          <Text className="text-lg font-bold text-white mb-4">Account Settings</Text>
          
          <Card variant="default" padding="none" className="mb-6">
            <TouchableOpacity className="flex-row items-center p-4 border-b border-gray-800">
              <Text className="text-white flex-1 font-medium">Edit Profile</Text>
              <Ionicons name="chevron-forward" size={16} color="#6b7280" />
            </TouchableOpacity>
            
            <TouchableOpacity className="flex-row items-center p-4 border-b border-gray-800">
              <Text className="text-white flex-1 font-medium">Payment Methods</Text>
              <Ionicons name="chevron-forward" size={16} color="#6b7280" />
            </TouchableOpacity>

            {!isBrand && (
              <TouchableOpacity 
                className="flex-row items-center p-4 border-b border-gray-800"
                onPress={() => router.push('/profile/media-kit' as any)}
              >
                <View className="flex-1 flex-row items-center">
                  <Text className="text-white font-medium mr-2">Generate Media Kit</Text>
                  <Badge label="AI ✨" variant="neutral" />
                </View>
                <Ionicons name="chevron-forward" size={16} color="#6b7280" />
              </TouchableOpacity>
            )}

            <TouchableOpacity className="flex-row items-center p-4">
              <Text className="text-white flex-1 font-medium">Notifications</Text>
              <Ionicons name="chevron-forward" size={16} color="#6b7280" />
            </TouchableOpacity>
          </Card>

          <Button 
            label="Log Out" 
            variant="outline" 
            onPress={handleLogout} 
            className="w-full mb-12 border-red-500"
          />
        </View>
      </ScrollView>
    </View>
  );
}
