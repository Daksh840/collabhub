import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, Alert, Modal } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Card, Button, Badge } from '@collab-hub/ui-components';
import { useCampaignApplications } from '../../../src/hooks/useCampaigns';
import { useApplicationAction } from '../../../src/hooks/useInfluencers';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function CampaignApplicationsScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [sort, setSort] = useState('newest');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [compareMode, setCompareMode] = useState(false);
  const [showCompareModal, setShowCompareModal] = useState(false);

  const { data, isLoading, refetch } = useCampaignApplications(id!, { sort, page: 1, limit: 50 });
  const { mutate: takeAction } = useApplicationAction();

  const applications = data?.data || [];
  const shortlisted = applications.filter((a: any) => a.status === 'shortlisted');
  const others = applications.filter((a: any) => a.status !== 'shortlisted');

  const handleAction = (appId: string, action: 'shortlist' | 'accept' | 'reject') => {
    takeAction({ applicationId: appId, action }, {
      onSuccess: () => refetch(),
      onError: (e: any) => Alert.alert('Error', e.message),
    });
  };

  const toggleSelect = (appId: string) => {
    if (selectedIds.includes(appId)) {
      setSelectedIds(prev => prev.filter(id => id !== appId));
    } else if (selectedIds.length < 3) {
      setSelectedIds(prev => [...prev, appId]);
    }
  };

  const handleBulkReject = () => {
    Alert.alert('Bulk Reject', `Reject ${selectedIds.length} applicants?`, [
      { text: 'Cancel' },
      {
        text: 'Reject', style: 'destructive',
        onPress: () => {
          selectedIds.forEach(appId => handleAction(appId, 'reject'));
          setSelectedIds([]);
        }
      }
    ]);
  };

  const renderApplicantCard = (app: any) => {
    const inf = app.influencer_profiles || {};
    const isSelected = selectedIds.includes(app.id);

    return (
      <Card key={app.id} variant="default" padding="sm" className={`mb-3 ${isSelected ? 'border border-primary-500' : ''}`}>
        <TouchableOpacity className="flex-row items-center" onPress={() => compareMode ? toggleSelect(app.id) : router.push(`/influencer/${inf.id}` as any)}>
          {compareMode && (
            <View className={`w-6 h-6 rounded-full border-2 mr-3 items-center justify-center ${isSelected ? 'bg-primary-500 border-primary-500' : 'border-gray-600'}`}>
              {isSelected && <Ionicons name="checkmark" size={14} color="#fff" />}
            </View>
          )}
          <View className="w-12 h-12 bg-primary-500/20 rounded-full mr-4 items-center justify-center">
            <Text className="text-lg">👤</Text>
          </View>
          <View className="flex-1">
            <Text className="text-white font-bold">{inf.first_name} {inf.last_name}</Text>
            <Text className="text-gray-400 text-xs">
              {inf.instagram_handle ? `@${inf.instagram_handle}` : ''} · {formatFollowers(inf.follower_count)} followers
            </Text>
          </View>
          <View className="items-end">
            <Text className="text-green-400 font-bold text-sm">${app.proposed_rate}</Text>
            <Text className="text-gray-500 text-xs">{inf.engagement_rate?.toFixed(1) || '—'}% ER</Text>
          </View>
        </TouchableOpacity>

        {!compareMode && (
          <View className="flex-row justify-end mt-3 pt-3 border-t border-white/10 space-x-2">
            {app.status === 'pending' && (
              <>
                <TouchableOpacity className="bg-primary-500/20 px-4 py-2 rounded-lg" onPress={() => handleAction(app.id, 'shortlist')}>
                  <Text className="text-primary-300 text-xs font-bold">Shortlist</Text>
                </TouchableOpacity>
                <TouchableOpacity className="bg-red-500/20 px-4 py-2 rounded-lg" onPress={() => handleAction(app.id, 'reject')}>
                  <Text className="text-red-400 text-xs font-bold">Reject</Text>
                </TouchableOpacity>
              </>
            )}
            {app.status === 'shortlisted' && (
              <TouchableOpacity className="bg-green-500/20 px-4 py-2 rounded-lg" onPress={() => handleAction(app.id, 'accept')}>
                <Text className="text-green-400 text-xs font-bold">Accept</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity className="bg-gray-800 px-4 py-2 rounded-lg" onPress={() => router.push(`/influencer/${inf.id}` as any)}>
              <Text className="text-gray-300 text-xs font-bold">Profile</Text>
            </TouchableOpacity>
          </View>
        )}
      </Card>
    );
  };

  if (isLoading) {
    return (
      <View className="flex-1 bg-surface justify-center items-center">
        <ActivityIndicator size="large" color="#7c3aed" />
      </View>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-surface" edges={['top']}>
      {/* Header */}
      <View className="px-6 pt-4 pb-4 flex-row items-center border-b border-white/5">
        <TouchableOpacity onPress={() => router.back()} className="mr-4">
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text className="text-white font-bold text-lg flex-1">Applications ({applications.length})</Text>
        <TouchableOpacity
          className={`px-3 py-1.5 rounded-lg ${compareMode ? 'bg-primary-500/20' : 'bg-gray-800'}`}
          onPress={() => { setCompareMode(!compareMode); setSelectedIds([]); }}
        >
          <Text className={compareMode ? 'text-primary-300 text-xs font-bold' : 'text-gray-400 text-xs font-bold'}>Compare</Text>
        </TouchableOpacity>
      </View>

      {/* Sort Bar */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="px-6 py-3 border-b border-white/5">
        {[
          { id: 'newest', label: 'Newest' },
          { id: 'rate_low', label: 'Rate: Low' },
          { id: 'rate_high', label: 'Rate: High' },
        ].map(s => (
          <TouchableOpacity
            key={s.id}
            onPress={() => setSort(s.id)}
            className={`px-4 py-2 rounded-full mr-3 border ${sort === s.id ? 'bg-primary-500/20 border-primary-500' : 'border-gray-700'}`}
          >
            <Text className={sort === s.id ? 'text-primary-300 text-xs' : 'text-gray-400 text-xs'}>{s.label}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Bulk Actions */}
      {compareMode && selectedIds.length > 0 && (
        <View className="px-6 py-3 bg-gray-900/50 flex-row justify-between items-center">
          <Text className="text-gray-400">{selectedIds.length} selected</Text>
          <View className="flex-row space-x-3">
            <Button label="Bulk Reject" variant="outline" size="sm" onPress={handleBulkReject} />
            {selectedIds.length >= 2 && selectedIds.length <= 3 && (
              <Button label="Compare" variant="primary" size="sm" onPress={() => setShowCompareModal(true)} />
            )}
          </View>
        </View>
      )}

      <ScrollView className="flex-1 px-6 pt-4" showsVerticalScrollIndicator={false}>
        {/* Shortlisted Section */}
        {shortlisted.length > 0 && (
          <View className="mb-6">
            <Text className="text-green-400 font-bold text-sm tracking-wider uppercase mb-3">
              ⭐ Shortlisted ({shortlisted.length})
            </Text>
            {shortlisted.map(renderApplicantCard)}
          </View>
        )}

        {/* Other Applications */}
        {others.length > 0 && (
          <View className="mb-12">
            <Text className="text-gray-400 font-bold text-sm tracking-wider uppercase mb-3">
              All Applicants ({others.length})
            </Text>
            {others.map(renderApplicantCard)}
          </View>
        )}

        {applications.length === 0 && (
          <View className="items-center justify-center p-8 mt-10">
            <Ionicons name="people-outline" size={48} color="#4b5563" />
            <Text className="text-gray-400 text-lg mt-4 font-semibold">No applications yet</Text>
            <Text className="text-gray-500 text-sm mt-2 text-center">Share your campaign to attract influencers!</Text>
          </View>
        )}
      </ScrollView>

      {/* Comparison Modal */}
      <Modal visible={showCompareModal} animationType="slide" transparent>
        <View className="flex-1 justify-end bg-black/80">
          <SafeAreaView className="flex-1 bg-[#1a1333] mt-12 rounded-t-3xl overflow-hidden border-t border-primary-500/30">
            <View className="px-6 py-4 border-b border-white/5 flex-row justify-between items-center bg-[#1a1333] z-10">
              <Text className="text-xl font-bold text-white">Compare Candidates</Text>
              <TouchableOpacity onPress={() => setShowCompareModal(false)}>
                <Ionicons name="close" size={28} color="#9ca3af" />
              </TouchableOpacity>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-1 p-4">
              {applications
                .filter((app: any) => selectedIds.includes(app.id))
                .map((app: any) => {
                  const prof = app.influencer_profiles;
                  return (
                    <Card key={app.id} variant="outline" className="w-[280px] mr-4 p-4 border-primary-500/20">
                      <View className="items-center mb-4">
                        <View className="w-16 h-16 bg-primary-500/20 rounded-full items-center justify-center mb-2">
                          <Text className="text-2xl">👤</Text>
                        </View>
                        <Text className="text-white font-bold text-lg text-center">{prof.first_name} {prof.last_name}</Text>
                        <Text className="text-gray-400 text-xs">@{prof.instagram_handle || prof.tiktok_handle || 'creator'}</Text>
                      </View>

                      <View className="space-y-4">
                        <View>
                          <Text className="text-gray-500 text-xs mb-1 uppercase tracking-wider font-bold">Followers</Text>
                          <Text className="text-white font-bold text-lg">{formatFollowers(prof.follower_count)}</Text>
                        </View>
                        
                        <View>
                          <Text className="text-gray-500 text-xs mb-1 uppercase tracking-wider font-bold">Engagement Rate</Text>
                          <Text className="text-green-400 font-bold text-lg">{prof.engagement_rate?.toFixed(1) || '—'}%</Text>
                        </View>

                        <View>
                          <Text className="text-gray-500 text-xs mb-1 uppercase tracking-wider font-bold">Proposed Rate</Text>
                          <Text className="text-primary-300 font-bold text-lg">${app.proposed_rate}</Text>
                        </View>

                        <View>
                          <Text className="text-gray-500 text-xs mb-1 uppercase tracking-wider font-bold">Rating</Text>
                          <Text className="text-yellow-400 font-bold text-lg">⭐ {prof.avg_rating?.toFixed(1) || 'New'}</Text>
                        </View>
                      </View>

                      <View className="mt-6 space-y-2">
                        <Button 
                          label="Shortlist" 
                          variant="primary" 
                          size="sm" 
                          onPress={() => {
                            handleAction(app.id, 'shortlist');
                            Alert.alert('Shortlisted', `${prof.first_name} has been shortlisted.`);
                          }} 
                        />
                        <Button 
                          label="View Full Profile" 
                          variant="outline" 
                          size="sm" 
                          onPress={() => {
                            setShowCompareModal(false);
                            router.push(`/influencer/${prof.id}` as any);
                          }} 
                        />
                      </View>
                    </Card>
                  );
                })}
            </ScrollView>
          </SafeAreaView>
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
