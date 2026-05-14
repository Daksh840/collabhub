import React, { useState, useEffect } from 'react';
import { View, Text, FlatList, TouchableOpacity, ActivityIndicator, TextInput, Modal, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { Card, Button } from '@collab-hub/ui-components';
import { useDiscoverInfluencers } from '../../src/hooks/useInfluencers';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  INDIA_CREATOR_PLATFORMS,
  INDIA_NICHES,
} from '../../src/config/market';

export default function DiscoverInfluencersScreen() {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<any>({ page: 1, limit: 20, search: '' });
  const [showFilters, setShowFilters] = useState(false);
  const [activeNiche, setActiveNiche] = useState('');
  const [activePlatform, setActivePlatform] = useState('');
  const [activeSort, setActiveSort] = useState('recommended');
  const [minFollowers, setMinFollowers] = useState('');
  const [maxFollowers, setMaxFollowers] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');

  const { data, isLoading } = useDiscoverInfluencers(filters);

  useEffect(() => {
    const timeout = setTimeout(() => {
      setFilters((prev: any) => ({ ...prev, search, page: 1 }));
    }, 500);
    return () => clearTimeout(timeout);
  }, [search]);

  const loadMore = () => {
    if (data?.meta?.hasMore && !isLoading) {
      setFilters((prev: any) => ({ ...prev, page: prev.page + 1 }));
    }
  };

  const handleApplyFilters = () => {
    setFilters((prev: any) => ({
      ...prev,
      page: 1,
      niche: activeNiche || undefined,
      platform: activePlatform || undefined,
      sort: activeSort,
      minFollowers: minFollowers ? Number(minFollowers) : undefined,
      maxFollowers: maxFollowers ? Number(maxFollowers) : undefined,
      minPrice: minPrice ? Number(minPrice) : undefined,
      maxPrice: maxPrice ? Number(maxPrice) : undefined,
    }));
    setShowFilters(false);
  };

  const renderCard = ({ item }: { item: any }) => (
    <Card
      variant="default"
      padding="sm"
      className="mb-4 mx-6"
      onTouchEnd={() => router.push(`/influencer/${item.id}` as any)}
    >
      <View className="flex-row items-center">
        <View className="w-14 h-14 bg-primary-500/20 rounded-full mr-4 items-center justify-center">
          <Text className="text-2xl">👤</Text>
        </View>
        <View className="flex-1">
          <Text className="text-white font-bold text-lg">{item.first_name} {item.last_name}</Text>
          <Text className="text-gray-400 text-sm">
            {item.instagram_handle
              ? `@${item.instagram_handle}`
              : item.youtube_handle
                ? item.youtube_handle
                : item.tiktok_handle
                  ? `@${item.tiktok_handle}`
                  : ''}
          </Text>
        </View>
        <TouchableOpacity className="bg-primary-500/20 px-3 py-2 rounded-lg">
          <Ionicons name="add" size={18} color="#a78bfa" />
        </TouchableOpacity>
      </View>

      <View className="flex-row justify-between items-center pt-3 mt-3 border-t border-white/10">
        <View>
          <Text className="text-gray-500 text-xs font-bold tracking-wider">Followers</Text>
          <Text className="text-white font-bold">{formatFollowers(item.follower_count)}</Text>
        </View>
        <View>
          <Text className="text-gray-500 text-xs font-bold tracking-wider">ER%</Text>
          <Text className="text-green-400 font-bold">{item.engagement_rate?.toFixed(1) || '—'}%</Text>
        </View>
        <View>
          <Text className="text-gray-500 text-xs font-bold tracking-wider">Niche</Text>
          <Text className="text-white font-bold">{item.niche?.[0] || '—'}</Text>
        </View>
        <View>
          <Text className="text-gray-500 text-xs font-bold tracking-wider">Rating</Text>
          <Text className="text-yellow-400 font-bold">⭐ {item.avg_rating?.toFixed(1) || 'New'}</Text>
        </View>
      </View>
    </Card>
  );

  return (
    <SafeAreaView className="flex-1 bg-surface" edges={['top']}>
      <View className="px-6 py-4 flex-row items-center justify-between border-b border-white/5">
        <View className="flex-row items-center flex-1 bg-gray-900 rounded-lg px-4 mr-3 h-12">
          <Ionicons name="search" size={20} color="#6b7280" />
          <TextInput
            placeholder="Search influencers..."
            placeholderTextColor="#6b7280"
            className="flex-1 text-white ml-3 h-12"
            value={search}
            onChangeText={setSearch}
          />
        </View>
        <TouchableOpacity
          className={`h-12 w-12 rounded-lg items-center justify-center ${
            showFilters || activeNiche || activePlatform ? 'bg-primary-500/20' : 'bg-gray-900'
          }`}
          onPress={() => setShowFilters(true)}
        >
          <Ionicons name="options" size={20} color={showFilters || activeNiche ? '#7c3aed' : '#6b7280'} />
        </TouchableOpacity>
      </View>

      {isLoading && filters.page === 1 ? (
        <View className="flex-1 justify-center items-center">
          <ActivityIndicator size="large" color="#7c3aed" />
        </View>
      ) : (
        <FlatList
          data={data?.data || []}
          keyExtractor={(item) => item.id}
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
              <Ionicons name="people-outline" size={48} color="#4b5563" />
              <Text className="text-gray-400 text-lg mt-4 font-semibold">No influencers found</Text>
              <Text className="text-gray-500 text-sm mt-2 text-center">Try adjusting your search or filters.</Text>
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
                  { id: 'recommended', label: 'AI Recommended' },
                  { id: 'engagement', label: 'Engagement Rate' },
                  { id: 'followers', label: 'Followers' },
                  { id: 'rating', label: 'Rating' },
                  { id: 'price_low', label: 'Price: Low to High' }
                ].map(sort => (
                  <TouchableOpacity
                    key={sort.id}
                    onPress={() => setActiveSort(sort.id)}
                    className={`px-4 py-2 rounded-full mr-3 mb-3 border ${
                      activeSort === sort.id ? 'bg-primary-500/20 border-primary-500' : 'bg-transparent border-gray-700'
                    }`}
                  >
                    <Text className={activeSort === sort.id ? 'text-primary-300' : 'text-gray-400'}>{sort.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text className="text-gray-400 font-semibold mb-3">Platform</Text>
              <View className="flex-row flex-wrap mb-6">
                {INDIA_CREATOR_PLATFORMS.map((platform) => (
                  <TouchableOpacity
                    key={platform.value}
                    onPress={() => setActivePlatform((value) => value === platform.value ? '' : platform.value)}
                    className={`px-4 py-2 rounded-full mr-3 mb-3 border ${
                      activePlatform === platform.value ? 'bg-primary-500/20 border-primary-500' : 'bg-transparent border-gray-700'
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
                      activeNiche === n ? 'bg-primary-500/20 border-primary-500' : 'bg-transparent border-gray-700'
                    }`}
                  >
                    <Text className={activeNiche === n ? 'text-primary-300' : 'text-gray-400'}>{n}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text className="text-gray-400 font-semibold mb-3">Follower Range</Text>
              <View className="flex-row items-center space-x-4 mb-6">
                <TextInput
                  placeholder="Min"
                  placeholderTextColor="#6b7280"
                  keyboardType="numeric"
                  value={minFollowers}
                  onChangeText={setMinFollowers}
                  className="flex-1 bg-gray-900 border border-gray-700 rounded-lg h-12 px-4 text-white"
                />
                <Text className="text-gray-500 font-bold">-</Text>
                <TextInput
                  placeholder="Max"
                  placeholderTextColor="#6b7280"
                  keyboardType="numeric"
                  value={maxFollowers}
                  onChangeText={setMaxFollowers}
                  className="flex-1 bg-gray-900 border border-gray-700 rounded-lg h-12 px-4 text-white"
                />
              </View>

              <Text className="text-gray-400 font-semibold mb-3">Price Range (₹)</Text>
              <View className="flex-row items-center space-x-4 mb-6">
                <TextInput
                  placeholder="Min"
                  placeholderTextColor="#6b7280"
                  keyboardType="numeric"
                  value={minPrice}
                  onChangeText={setMinPrice}
                  className="flex-1 bg-gray-900 border border-gray-700 rounded-lg h-12 px-4 text-white"
                />
                <Text className="text-gray-500 font-bold">-</Text>
                <TextInput
                  placeholder="Max"
                  placeholderTextColor="#6b7280"
                  keyboardType="numeric"
                  value={maxPrice}
                  onChangeText={setMaxPrice}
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
                  setActiveSort('recommended');
                  setMinFollowers('');
                  setMaxFollowers('');
                  setMinPrice('');
                  setMaxPrice('');
                  setFilters({ page: 1, limit: 20, search: '' });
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

function formatFollowers(count: number): string {
  if (!count) return '0';
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1)}M`;
  if (count >= 1_000) return `${(count / 1_000).toFixed(1)}K`;
  return count.toString();
}
