import React, { useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { Card, Badge } from '@collab-hub/ui-components';
import { useApplications } from '../../src/hooks/useApplications';
import { SafeAreaView } from 'react-native-safe-area-context';

type AppStatus = 'pending' | 'shortlisted' | 'active' | 'completed' | 'rejected' | 'all';

export default function ApplicationsScreen() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<AppStatus>('all');
  
  // Our hook expects filters. We pass status if it's not 'all'
  const filters = activeTab === 'all' ? {} : { status: activeTab };
  const { data, isLoading, refetch } = useApplications(filters);

  const TABS: AppStatus[] = ['all', 'pending', 'shortlisted', 'active', 'completed', 'rejected'];

  const getStatusColor = (status: string) => {
    switch(status) {
      case 'active': case 'completed': return 'success';
      case 'shortlisted': return 'info';
      case 'rejected': return 'error';
      default: return 'warning';
    }
  };

  const renderCard = ({ item }: { item: any }) => (
    <Card 
      variant="default" 
      padding="sm" 
      className="mb-4 mx-6"
      onTouchEnd={() => router.push(`/campaign/${item.campaign_id}` as any)}
    >
      <View className="flex-row items-center p-2 mb-2">
        <View className="w-12 h-12 bg-gray-800 rounded-lg mr-4 items-center justify-center">
          <Text className="text-xl">✉️</Text>
        </View>
        <View className="flex-1">
          <Text className="text-white font-bold text-lg" numberOfLines={1}>
            {item.campaigns?.title || 'Untitled Campaign'}
          </Text>
          <Text className="text-gray-400 text-sm">{item.campaigns?.brand_profiles?.company_name}</Text>
        </View>
        <Badge label={item.status} variant={getStatusColor(item.status) as any} />
      </View>

      <View className="bg-white/5 rounded-lg p-3 mx-2 mb-2 flex-row justify-between">
        <View>
          <Text className="text-gray-500 text-xs">Proposed Rate</Text>
          <Text className="text-white font-semibold">${item.proposed_rate}</Text>
        </View>
        <View className="items-end">
          <Text className="text-gray-500 text-xs">Applied On</Text>
          <Text className="text-white font-semibold">
            {new Date(item.created_at).toLocaleDateString()}
          </Text>
        </View>
      </View>
    </Card>
  );

  return (
    <SafeAreaView className="flex-1 bg-surface pt-4" edges={['top']}>
      <Text className="text-2xl font-bold text-white px-6 mb-6">My Applications</Text>

      {/* Custom Tab Switcher */}
      <View className="mb-4">
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={TABS}
          keyExtractor={t => t}
          contentContainerStyle={{ paddingHorizontal: 24 }}
          renderItem={({ item }) => (
            <TouchableOpacity
              onPress={() => setActiveTab(item)}
              className={`mr-3 px-4 py-2 rounded-full border ${
                activeTab === item 
                ? 'bg-primary border-primary' 
                : 'bg-transparent border-gray-700'
              }`}
            >
              <Text className={`capitalize font-semibold ${
                activeTab === item ? 'text-white' : 'text-gray-400'
              }`}>
                {item}
              </Text>
            </TouchableOpacity>
          )}
        />
      </View>

      {/* Applications List */}
      {isLoading ? (
        <View className="flex-1 justify-center items-center">
          <ActivityIndicator size="large" color="#7c3aed" />
        </View>
      ) : (
        <FlatList
          data={data?.data || []}
          keyExtractor={(item) => item.id}
          renderItem={renderCard}
          contentContainerStyle={{ paddingBottom: 40 }}
          refreshing={isLoading}
          onRefresh={refetch}
          ListEmptyComponent={
            <View className="items-center justify-center p-8 mt-10">
              <Text className="text-4xl mb-4">📭</Text>
              <Text className="text-gray-400 text-lg font-semibold">No applications found</Text>
              <Text className="text-gray-500 text-sm mt-2 text-center">
                {activeTab === 'all' 
                  ? "You haven't applied to any campaigns yet." 
                  : `You have no ${activeTab} applications.`}
              </Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}
