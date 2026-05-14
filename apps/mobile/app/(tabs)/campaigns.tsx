import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useCampaigns, useUpdateCampaignStatus, useDeleteCampaign } from '../../src/hooks/useCampaigns';
import { Card, Button, Badge } from '@collab-hub/ui-components';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState } from 'react';
import { formatInrRange } from '../../src/config/market';

const STATUSES = ['all', 'draft', 'active', 'in_progress', 'completed'];

export default function BrandCampaignsScreen() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('all');
  const filters = activeTab === 'all' ? {} : { status: activeTab };
  const { data, isLoading, refetch } = useCampaigns({ ...filters, page: 1, limit: 50 });
  const { mutate: updateStatus } = useUpdateCampaignStatus();
  const { mutate: deleteCampaign } = useDeleteCampaign();

  const campaigns = data?.data || [];

  const handleStatusChange = (id: string, status: string) => {
    updateStatus({ id, status }, {
      onSuccess: () => refetch(),
    });
  };

  const handleDelete = (id: string, title: string) => {
    Alert.alert('Delete Campaign', `Are you sure you want to delete "${title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: () => deleteCampaign(id, { onSuccess: () => refetch() }),
      },
    ]);
  };

  return (
    <SafeAreaView className="flex-1 bg-surface" edges={['top']}>
      {/* Header */}
      <View className="px-6 pt-4 pb-2 flex-row justify-between items-center">
        <Text className="text-2xl font-bold text-white">Campaigns</Text>
        <Button
          label="+ New"
          size="sm"
          onPress={() => router.push('/campaign/create' as any)}
        />
      </View>

      {/* Status Tab Switcher */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="px-6 mb-4" contentContainerStyle={{ paddingRight: 24 }}>
        {STATUSES.map(status => (
          <TouchableOpacity
            key={status}
            onPress={() => setActiveTab(status)}
            className={`px-5 py-2 rounded-full mr-3 border ${
              activeTab === status
                ? 'bg-primary-500/20 border-primary-500'
                : 'bg-transparent border-gray-700'
            }`}
          >
            <Text className={`text-sm font-semibold capitalize ${
              activeTab === status ? 'text-primary-300' : 'text-gray-400'
            }`}>
              {status === 'in_progress' ? 'In Progress' : status}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Campaigns List */}
      {isLoading ? (
        <View className="flex-1 justify-center items-center">
          <ActivityIndicator size="large" color="#7c3aed" />
        </View>
      ) : (
        <ScrollView className="flex-1 px-6" showsVerticalScrollIndicator={false}>
          {campaigns.length === 0 ? (
            <View className="items-center justify-center p-8 mt-10">
              <Ionicons name="megaphone-outline" size={48} color="#4b5563" />
              <Text className="text-gray-400 text-lg mt-4 font-semibold">No campaigns yet</Text>
              <Text className="text-gray-500 text-sm mt-2 text-center">Create your first campaign to start attracting influencers.</Text>
              <Button
                label="Create Campaign"
                variant="primary"
                className="mt-6"
                onPress={() => router.push('/campaign/create' as any)}
              />
            </View>
          ) : (
            campaigns.map((camp: any) => (
              <Card
                key={camp.id}
                variant="default"
                padding="sm"
                className="mb-4"
                onTouchEnd={() => router.push(`/campaign/${camp.id}` as any)}
              >
                <View className="flex-row justify-between items-start mb-3">
                  <View className="flex-1 mr-4">
                    <Text className="text-white font-bold text-lg mb-1" numberOfLines={2}>{camp.title}</Text>
                    <View className="flex-row items-center mt-1">
                      <Badge label={camp.status || 'draft'} variant={
                        camp.status === 'active' ? 'success' :
                        camp.status === 'completed' ? 'primary' :
                        camp.status === 'draft' ? 'neutral' : 'warning'
                      } />
                      {camp.platforms?.map((p: string) => (
                        <Badge key={p} label={p} variant="neutral" />
                      ))}
                    </View>
                  </View>
                </View>

                <View className="flex-row justify-between items-center pt-3 border-t border-white/10">
                  <View className="flex-row items-center space-x-4">
                    <View>
                      <Text className="text-gray-500 text-xs font-bold tracking-wider">Budget</Text>
                      <Text className="text-white font-bold">{formatInrRange(camp.budget_min, camp.budget_max)}</Text>
                    </View>
                    <View>
                      <Text className="text-gray-500 text-xs font-bold tracking-wider">Apps</Text>
                      <Text className="text-white font-bold">{camp._count?.campaign_applications || 0}</Text>
                    </View>
                    {camp.application_deadline && (
                      <View>
                        <Text className="text-gray-500 text-xs font-bold tracking-wider">Deadline</Text>
                        <Text className="text-white font-bold text-xs">{new Date(camp.application_deadline).toLocaleDateString()}</Text>
                      </View>
                    )}
                  </View>
                  <View className="flex-row space-x-2">
                    {camp.status === 'draft' && (
                      <TouchableOpacity
                        className="bg-green-500/20 px-3 py-1.5 rounded-lg"
                        onPress={(e) => { e.stopPropagation(); handleStatusChange(camp.id, 'active'); }}
                      >
                        <Text className="text-green-400 text-xs font-bold">Publish</Text>
                      </TouchableOpacity>
                    )}
                    {camp.status === 'active' && (
                      <TouchableOpacity
                        className="bg-orange-500/20 px-3 py-1.5 rounded-lg"
                        onPress={(e) => { e.stopPropagation(); handleStatusChange(camp.id, 'paused'); }}
                      >
                        <Text className="text-orange-400 text-xs font-bold">Pause</Text>
                      </TouchableOpacity>
                    )}
                    <TouchableOpacity
                      className="bg-primary-500/20 px-3 py-1.5 rounded-lg"
                      onPress={(e) => { e.stopPropagation(); router.push(`/campaign/${camp.id}` as any); }}
                    >
                      <Text className="text-primary-300 text-xs font-bold">Edit</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      className="bg-red-500/20 px-3 py-1.5 rounded-lg"
                      onPress={(e) => { e.stopPropagation(); handleDelete(camp.id, camp.title); }}
                    >
                      <Text className="text-red-400 text-xs font-bold">Delete</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </Card>
            ))
          )}
          <View className="h-20" />
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
