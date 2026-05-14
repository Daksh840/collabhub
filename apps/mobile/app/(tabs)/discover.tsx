import React, { useState, useEffect } from 'react';
import { View, Text, FlatList, TouchableOpacity, ActivityIndicator, TextInput, Modal, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { Card, Button, Badge } from '@collab-hub/ui-components';
import { useCampaigns, useToggleSaveCampaign } from '../../src/hooks/useCampaigns';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  formatInrRange,
  formatPlatformLabel,
  INDIA_CAMPAIGN_PLATFORMS,
  INDIA_NICHES,
} from '../../src/config/market';

export default function DiscoverScreen() {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({ page: 1, limit: 10, search: '' });
  const [showFilters, setShowFilters] = useState(false);
  const [activePlatform, setActivePlatform] = useState('');
  const [activeNiche, setActiveNiche] = useState('');
  const [activeSort, setActiveSort] = useState('match_score');
  const [budgetMin, setBudgetMin] = useState('');
  const [budgetMax, setBudgetMax] = useState('');

  const { data, isLoading } = useCampaigns(filters);
  const { mutate: toggleSave } = useToggleSaveCampaign();

  // Debounced search
  useEffect(() => {
    const timeout = setTimeout(() => {
      setFilters(prev => ({ ...prev, search, page: 1 }));
    }, 500);
    return () => clearTimeout(timeout);
  }, [search]);

  // Infinite scroll
  const loadMore = () => {
    if (data?.meta?.hasMore && !isLoading) {
      setFilters(prev => ({ ...prev, page: prev.page + 1 }));
    }
  };

  const handleApplyFilters = () => {
    setFilters(prev => ({
      ...prev,
      page: 1,
      platform: activePlatform || undefined,
      niche: activeNiche || undefined,
      minBudget: budgetMin ? Number(budgetMin) : undefined,
      maxBudget: budgetMax ? Number(budgetMax) : undefined,
      sort: activeSort,
    }));
    setShowFilters(false);
  };

  const renderCard = ({ item }: { item: any }) => (
    <Card 
      variant="default" 
      padding="sm" 
      className="mb-4 mx-6"
      onTouchEnd={() => router.push(`/campaign/${item.id}` as any)}
    >
      <View className="flex-row">
        <View className="w-14 h-14 bg-white/10 rounded-xl mr-4 items-center justify-center">
          <Text className="text-2xl">🎯</Text>
        </View>
        <View className="flex-1">
          <Text className="text-white font-bold text-lg leading-tight mb-1">{item.title}</Text>
          <Text className="text-gray-400 text-sm mb-3">{item.brand_profiles?.company_name || 'Brand'}</Text>
          
          <View className="flex-row items-center mb-3 flex-wrap">
            {(item.platforms || (item.platform ? [item.platform] : [])).map((platform: string) => (
              <Badge key={platform} label={formatPlatformLabel(platform)} variant="neutral" />
            ))}
          </View>
        </View>

        <TouchableOpacity 
          className="p-2 -mr-2 -mt-2"
          onPress={(e) => {
            e.stopPropagation();
            toggleSave({ id: item.id!, isSaved: !!item.isSaved });
          }}
        >
          <Ionicons 
            name={item.isSaved ? "bookmark" : "bookmark-outline"} 
            size={24} 
            color={item.isSaved ? "#7c3aed" : "#9ca3af"} 
          />
        </TouchableOpacity>
      </View>
      
      <View className="flex-row justify-between items-center pt-3 border-t border-white/10">
        <View>
          <Text className="text-gray-500 text-xs text-uppercase font-bold tracking-wider mb-1">Budget</Text>
          <Text className="text-white font-bold">{formatInrRange(item.budget_min, item.budget_max)}</Text>
        </View>
        <View className="items-end">
          <Text className="text-gray-500 text-xs text-uppercase font-bold tracking-wider mb-1">Deadline or Match</Text>
          <Text className="text-green-400 font-bold">
            {activeSort === 'deadline' 
              ? new Date(item.application_deadline).toLocaleDateString() 
              : item.match_score != null
                ? `${Math.round(item.match_score)}% Match`
                : 'Recommended'}
          </Text>
        </View>
      </View>
    </Card>
  );

  return (
    <SafeAreaView className="flex-1 bg-surface" edges={['top']}>
      {/* Header & Search */}
      <View className="px-6 py-4 flex-row items-center justify-between border-b border-white/5">
        <View className="flex-row items-center flex-1 bg-gray-900 rounded-lg px-4 mr-3 h-12">
          <Ionicons name="search" size={20} color="#6b7280" />
          <TextInput
            placeholder="Search campaigns..."
            placeholderTextColor="#6b7280"
            className="flex-1 text-white ml-3 h-12"
            value={search}
            onChangeText={setSearch}
          />
        </View>
        <TouchableOpacity 
          className={`h-12 w-12 rounded-lg items-center justify-center ${
            showFilters || activePlatform ? 'bg-primary-500/20' : 'bg-gray-900'
          }`}
          onPress={() => setShowFilters(true)}
        >
          <Ionicons 
            name="options" 
            size={20} 
            color={showFilters || activePlatform ? "#7c3aed" : "#6b7280"} 
          />
        </TouchableOpacity>
      </View>

      {/* Campaign List */}
      {isLoading && filters.page === 1 ? (
        <View className="flex-1 justify-center items-center">
          <ActivityIndicator size="large" color="#7c3aed" />
        </View>
      ) : (
        <FlatList
          data={data?.data || []}
          keyExtractor={(item) => item.id!}
          renderItem={renderCard}
          contentContainerStyle={{ paddingTop: 24, paddingBottom: 40 }}
          onEndReached={loadMore}
          onEndReachedThreshold={0.5}
          ListFooterComponent={
            isLoading && filters.page > 1 ? (
              <ActivityIndicator size="small" color="#7c3aed" className="py-4" />
            ) : null
          }
          ListEmptyComponent={
            <View className="items-center justify-center p-8 mt-10">
              <Ionicons name="search-outline" size={48} color="#4b5563" />
              <Text className="text-gray-400 text-lg mt-4 font-semibold">No campaigns found</Text>
              <Text className="text-gray-500 text-sm mt-2 text-center">Try adjusting your filters or search terms.</Text>
            </View>
          }
        />
      )}

      {/* Filter Modal */}
      <Modal visible={showFilters} animationType="slide" transparent>
        <View className="flex-1 justify-end bg-black/60">
          <View className="bg-[#1a1333] rounded-t-3xl pt-6 pb-12 px-6 border-t border-primary-500/30 max-h-[85%]">
            <View className="flex-row justify-between items-center mb-6">
              <Text className="text-2xl font-bold text-white">Filters & Sort</Text>
              <TouchableOpacity onPress={() => setShowFilters(false)}>
                <Ionicons name="close" size={28} color="#9ca3af" />
              </TouchableOpacity>
            </View>
            
            <ScrollView showsVerticalScrollIndicator={false} className="mb-6">
              <Text className="text-gray-400 font-semibold mb-3">Sort By</Text>
              <View className="flex-row flex-wrap mb-6">
                {[
                  { id: 'match_score', label: 'AI Match Score' },
                  { id: 'newest', label: 'Newest' },
                  { id: 'budget_high', label: 'Budget: High to Low' },
                  { id: 'deadline', label: 'Deadline' }
                ].map(sort => (
                  <TouchableOpacity
                    key={sort.id}
                    onPress={() => setActiveSort(sort.id)}
                    className={`px-4 py-2 rounded-full mr-3 mb-3 border ${
                      activeSort === sort.id 
                      ? 'bg-primary-500/20 border-primary-500' 
                      : 'bg-transparent border-gray-700'
                    }`}
                  >
                    <Text className={activeSort === sort.id ? 'text-primary-300' : 'text-gray-400'}>
                      {sort.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text className="text-gray-400 font-semibold mb-3">Platform</Text>
              <View className="flex-row flex-wrap mb-6">
                {INDIA_CAMPAIGN_PLATFORMS.map((platform) => (
                  <TouchableOpacity
                    key={platform.value}
                    onPress={() => setActivePlatform((value) => value === platform.value ? '' : platform.value)}
                    className={`px-4 py-2 rounded-full mr-3 mb-3 border ${
                      activePlatform === platform.value 
                      ? 'bg-primary-500/20 border-primary-500' 
                      : 'bg-transparent border-gray-700'
                    }`}
                  >
                    <Text className={activePlatform === platform.value ? 'text-primary-300' : 'text-gray-400'}>
                      {platform.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text className="text-gray-400 font-semibold mb-3">Niche</Text>
              <View className="flex-row flex-wrap mb-6">
                {INDIA_NICHES.map(n => (
                  <TouchableOpacity
                    key={n}
                    onPress={() => setActiveNiche(prev => prev === n ? '' : n)}
                    className={`px-4 py-2 rounded-full mr-3 mb-3 border ${
                      activeNiche === n 
                      ? 'bg-primary-500/20 border-primary-500' 
                      : 'bg-transparent border-gray-700'
                    }`}
                  >
                    <Text className={activeNiche === n ? 'text-primary-300' : 'text-gray-400'}>
                      {n}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text className="text-gray-400 font-semibold mb-3">Budget Range (₹)</Text>
              <View className="flex-row items-center space-x-4 mb-6">
                <TextInput
                  placeholder="Min"
                  placeholderTextColor="#6b7280"
                  keyboardType="numeric"
                  value={budgetMin}
                  onChangeText={setBudgetMin}
                  className="flex-1 bg-gray-900 border border-gray-700 rounded-lg h-12 px-4 text-white"
                />
                <Text className="text-gray-500 font-bold">-</Text>
                <TextInput
                  placeholder="Max"
                  placeholderTextColor="#6b7280"
                  keyboardType="numeric"
                  value={budgetMax}
                  onChangeText={setBudgetMax}
                  className="flex-1 bg-gray-900 border border-gray-700 rounded-lg h-12 px-4 text-white"
                />
              </View>
            </ScrollView>

            <View className="flex-row space-x-4">
              <Button 
                label="Clear All" 
                variant="outline" 
                className="flex-1"
                onPress={() => {
                  setActivePlatform('');
                  setActiveNiche('');
                  setActiveSort('match_score');
                  setBudgetMin('');
                  setBudgetMax('');
                  setFilters({ page: 1, limit: 10, search: '' });
                  setSearch('');
                  setShowFilters(false);
                }} 
              />
              <Button 
                label="Apply Filters" 
                variant="primary" 
                className="flex-1"
                onPress={handleApplyFilters} 
              />
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
