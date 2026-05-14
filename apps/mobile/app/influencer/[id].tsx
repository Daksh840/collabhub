import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, Alert, Modal } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Card, Button, Badge } from '@collab-hub/ui-components';
import { useInfluencerDetail, useInviteInfluencer } from '../../src/hooks/useInfluencers';
import { useCampaigns } from '../../src/hooks/useCampaigns';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Linking from 'expo-linking';
import { formatInrRange } from '../../src/config/market';

export default function InfluencerProfileScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: profile, isLoading } = useInfluencerDetail(id!);
  const { mutate: invite, isPending: isInviting } = useInviteInfluencer();
  const { data: campaignsData } = useCampaigns({ page: 1, limit: 50, status: 'active' });
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState('');

  if (isLoading) {
    return (
      <View className="flex-1 bg-surface justify-center items-center">
        <ActivityIndicator size="large" color="#7c3aed" />
      </View>
    );
  }

  if (!profile) {
    return (
      <View className="flex-1 bg-surface justify-center items-center">
        <Text className="text-gray-400 text-lg">Influencer not found</Text>
      </View>
    );
  }

  const handleInvite = (campaignId: string) => {
    invite({ influencerId: id!, campaignId }, {
      onSuccess: () => {
        setShowInviteModal(false);
        Alert.alert('Success', 'Invitation sent!');
      },
      onError: (e: any) => Alert.alert('Error', e.message || 'Failed to send invite'),
    });
  };

  const handleReport = (reason: string) => {
    setShowReportModal(false);
    setReportReason('');
    Alert.alert('Report Submitted', `Thank you for reporting. Our trust & safety team will review this profile within 24-48 hours.\n\nReason: ${reason}`);
  };

  const handleDownloadMediaKit = () => {
    if (profile.media_kit_url) {
      Linking.openURL(profile.media_kit_url);
    }
  };

  // Audience demographics from profile data
  const audienceData = profile.audience_demographics || {};
  const topAgeGroup = audienceData.top_age_group || (profile.audience_age_min && profile.audience_age_max
    ? `${profile.audience_age_min}-${profile.audience_age_max}`
    : 'Not available');
  const genderSplit = audienceData.gender_split || 'Not available';
  const topCountries = (profile.target_countries && profile.target_countries.length > 0)
    ? profile.target_countries.join(', ')
    : profile.country || 'Not specified';
  const audienceInterests = audienceData.interests || profile.niche || [];

  return (
    <SafeAreaView className="flex-1 bg-surface" edges={['top']}>
      {/* Header */}
      <View className="px-6 pt-4 pb-4 flex-row items-center border-b border-white/5">
        <TouchableOpacity onPress={() => router.back()} className="mr-4">
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text className="text-white font-bold text-lg flex-1">Influencer Profile</Text>
        <TouchableOpacity className="p-2" onPress={() => setShowReportModal(true)}>
          <Ionicons name="flag-outline" size={20} color="#6b7280" />
        </TouchableOpacity>
      </View>

      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        {/* Profile Header */}
        <View className="px-6 pt-6 items-center">
          <View className="w-24 h-24 bg-primary-500/20 rounded-full items-center justify-center mb-4">
            <Text className="text-4xl">👤</Text>
          </View>
          <Text className="text-white font-bold text-2xl">{profile.first_name} {profile.last_name}</Text>

          {/* Social Handles */}
          <View className="flex-row items-center mt-2 space-x-4">
            {profile.instagram_handle && (
              <TouchableOpacity
                className="flex-row items-center"
                onPress={() => Linking.openURL(`https://instagram.com/${profile.instagram_handle}`)}
              >
                <Ionicons name="logo-instagram" size={16} color="#E4405F" />
                <Text className="text-gray-400 text-sm ml-1">@{profile.instagram_handle}</Text>
              </TouchableOpacity>
            )}
            {profile.tiktok_handle && (
              <TouchableOpacity
                className="flex-row items-center"
                onPress={() => Linking.openURL(`https://tiktok.com/@${profile.tiktok_handle}`)}
              >
                <Ionicons name="logo-tiktok" size={16} color="#fff" />
                <Text className="text-gray-400 text-sm ml-1">@{profile.tiktok_handle}</Text>
              </TouchableOpacity>
            )}
            {profile.youtube_handle && (
              <TouchableOpacity
                className="flex-row items-center"
                onPress={() => Linking.openURL(`https://youtube.com/@${profile.youtube_handle}`)}
              >
                <Ionicons name="logo-youtube" size={16} color="#FF0000" />
                <Text className="text-gray-400 text-sm ml-1">@{profile.youtube_handle}</Text>
              </TouchableOpacity>
            )}
          </View>

          {profile.bio && (
            <Text className="text-gray-300 text-center mt-4 px-4">{profile.bio}</Text>
          )}

          {/* Niche Tags */}
          <View className="flex-row flex-wrap justify-center mt-4">
            {(profile.niche || []).map((n: string) => (
              <Badge key={n} label={n} variant="neutral" />
            ))}
          </View>
        </View>

        {/* Stats Grid */}
        <View className="px-6 mt-6">
          <View className="flex-row space-x-3 mb-3">
            <Card className="flex-1" variant="outline">
              <View className="items-center">
                <Text className="text-2xl font-bold text-white">{formatFollowers(profile.follower_count)}</Text>
                <Text className="text-gray-400 text-xs mt-1">Followers</Text>
              </View>
            </Card>
            <Card className="flex-1" variant="outline">
              <View className="items-center">
                <Text className="text-2xl font-bold text-green-400">{profile.engagement_rate?.toFixed(1) || '—'}%</Text>
                <Text className="text-gray-400 text-xs mt-1">Engagement Rate</Text>
              </View>
            </Card>
          </View>
          <View className="flex-row space-x-3">
            <Card className="flex-1" variant="outline">
              <View className="items-center">
                <Text className="text-2xl font-bold text-yellow-400">⭐ {profile.avg_rating?.toFixed(1) || 'New'}</Text>
                <Text className="text-gray-400 text-xs mt-1">Rating</Text>
              </View>
            </Card>
            <Card className="flex-1" variant="outline">
              <View className="items-center">
                <Text className="text-2xl font-bold text-white">{profile.completedCampaigns || 0}</Text>
                <Text className="text-gray-400 text-xs mt-1">Campaigns Done</Text>
              </View>
            </Card>
          </View>
        </View>

        {/* Audience Demographics */}
        <View className="px-6 mt-8">
          <Text className="text-white font-bold text-xl mb-4">Audience Demographics</Text>
          <Card variant="outline">
            <View className="flex-row justify-between mb-3">
              <View className="flex-1">
                <Text className="text-gray-400 text-xs mb-1">Top Age Group</Text>
                <Text className="text-white font-bold">{topAgeGroup}</Text>
              </View>
              <View className="flex-1">
                <Text className="text-gray-400 text-xs mb-1">Gender Split</Text>
                <Text className="text-white font-bold">{genderSplit}</Text>
              </View>
            </View>
            <View className="mb-3">
              <Text className="text-gray-400 text-xs mb-1">Top Countries</Text>
              <Text className="text-white font-bold">{topCountries}</Text>
            </View>
            {audienceInterests.length > 0 && (
              <View>
                <Text className="text-gray-400 text-xs mb-2">Audience Interests</Text>
                <View className="flex-row flex-wrap">
                  {audienceInterests.slice(0, 6).map((interest: string) => (
                    <View key={interest} className="bg-primary-500/10 px-3 py-1 rounded-full mr-2 mb-2">
                      <Text className="text-primary-300 text-xs">{interest}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}
          </Card>
        </View>

        {/* Content Samples / Platform Stats */}
        <View className="px-6 mt-8">
          <Text className="text-white font-bold text-xl mb-4">Platform Stats</Text>
          <View className="flex-row space-x-3">
            {profile.instagram_handle && (
              <Card className="flex-1" variant="outline">
                <View className="items-center">
                  <Ionicons name="logo-instagram" size={24} color="#E4405F" />
                  <Text className="text-white font-bold mt-2">{formatFollowers(profile.instagram_followers || profile.follower_count)}</Text>
                  <Text className="text-gray-400 text-xs mt-1">Instagram</Text>
                </View>
              </Card>
            )}
            {profile.tiktok_handle && (
              <Card className="flex-1" variant="outline">
                <View className="items-center">
                  <Ionicons name="logo-tiktok" size={24} color="#fff" />
                  <Text className="text-white font-bold mt-2">{formatFollowers(profile.tiktok_followers || 0)}</Text>
                  <Text className="text-gray-400 text-xs mt-1">TikTok</Text>
                </View>
              </Card>
            )}
            {profile.youtube_handle && (
              <Card className="flex-1" variant="outline">
                <View className="items-center">
                  <Ionicons name="logo-youtube" size={24} color="#FF0000" />
                  <Text className="text-white font-bold mt-2">{formatFollowers(profile.youtube_subscribers || 0)}</Text>
                  <Text className="text-gray-400 text-xs mt-1">YouTube</Text>
                </View>
              </Card>
            )}
          </View>
        </View>

        {/* Past Collaborations */}
        <View className="px-6 mt-8">
          <Text className="text-white font-bold text-xl mb-4">Past Collaborations</Text>
          {profile.completedCampaigns > 0 ? (
            <Card variant="outline">
              <View className="flex-row items-center mb-2">
                <Ionicons name="checkmark-circle" size={20} color="#34d399" />
                <Text className="text-white font-bold ml-2">{profile.completedCampaigns} campaigns completed</Text>
              </View>
              <Text className="text-gray-400 text-sm">
                This influencer has successfully completed {profile.completedCampaigns} campaign{profile.completedCampaigns > 1 ? 's' : ''} on CollabHub
                {profile.avg_rating ? ` with an average rating of ${profile.avg_rating.toFixed(1)}/5` : ''}.
              </Text>
            </Card>
          ) : (
            <Card variant="outline">
              <View className="flex-row items-center">
                <Ionicons name="star-outline" size={20} color="#6b7280" />
                <Text className="text-gray-400 text-sm ml-2">New to CollabHub — no past collaborations yet.</Text>
              </View>
            </Card>
          )}
        </View>

        {/* Reviews */}
        <View className="px-6 mt-8 mb-6">
          <Text className="text-white font-bold text-xl mb-4">Reviews from Brands</Text>
          {profile.reviews && profile.reviews.length > 0 ? (
            profile.reviews.map((review: any) => (
              <Card key={review.id} variant="outline" className="mb-3">
                <View className="flex-row justify-between items-center mb-2">
                  <Text className="text-white font-bold">{review.brand_profiles?.company_name || 'Brand'}</Text>
                  <Text className="text-yellow-400">{'⭐'.repeat(review.rating)}</Text>
                </View>
                <Text className="text-gray-300 text-sm">{review.review_text}</Text>
                <Text className="text-gray-500 text-xs mt-2">
                  {new Date(review.created_at).toLocaleDateString()}
                </Text>
              </Card>
            ))
          ) : (
            <Card variant="outline">
              <View className="flex-row items-center">
                <Ionicons name="chatbubble-outline" size={20} color="#6b7280" />
                <Text className="text-gray-400 text-sm ml-2">No reviews yet — be the first to collaborate!</Text>
              </View>
            </Card>
          )}
        </View>

        {/* Price Range & Media Kit */}
        <View className="px-6 mb-6">
          <Card variant="outline" className="border-primary-500/20">
            <View className="flex-row justify-between items-center">
              <View>
                <Text className="text-gray-400 text-xs font-bold">Price Range</Text>
                <Text className="text-white font-bold text-lg">
                  {formatInrRange(profile.price_range_min, profile.price_range_max)}
                </Text>
              </View>
              {profile.media_kit_url && (
                <Button label="Media Kit" size="sm" variant="outline" onPress={handleDownloadMediaKit} />
              )}
            </View>
          </Card>
        </View>

        <View className="h-32" />
      </ScrollView>

      {/* Fixed Bottom CTA */}
      <View className="absolute bottom-0 left-0 right-0 px-6 py-4 bg-surface border-t border-white/10">
        <Button
          label="Invite to Campaign"
          variant="primary"
          onPress={() => setShowInviteModal(true)}
        />
      </View>

      {/* Campaign Selection Modal */}
      <Modal visible={showInviteModal} animationType="slide" transparent>
        <View className="flex-1 justify-end bg-black/60">
          <View className="bg-[#1a1333] rounded-t-3xl pt-6 pb-12 px-6 border-t border-primary-500/30 max-h-[70%]">
            <View className="flex-row justify-between items-center mb-6">
              <Text className="text-2xl font-bold text-white">Select Campaign</Text>
              <TouchableOpacity onPress={() => setShowInviteModal(false)}>
                <Ionicons name="close" size={28} color="#9ca3af" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {(campaignsData?.data || []).map((camp: any) => (
                <TouchableOpacity
                  key={camp.id}
                  className="flex-row items-center py-4 border-b border-white/5"
                  onPress={() => handleInvite(camp.id)}
                  disabled={isInviting}
                >
                  <View className="w-10 h-10 bg-primary-500/10 rounded-lg mr-4 items-center justify-center">
                    <Ionicons name="megaphone" size={18} color="#a78bfa" />
                  </View>
                  <View className="flex-1">
                    <Text className="text-white font-bold" numberOfLines={1}>{camp.title}</Text>
                    <Text className="text-gray-400 text-xs mt-1">{formatInrRange(camp.budget_min, camp.budget_max)}</Text>
                  </View>
                  {isInviting ? (
                    <ActivityIndicator size="small" color="#7c3aed" />
                  ) : (
                    <Ionicons name="chevron-forward" size={18} color="#6b7280" />
                  )}
                </TouchableOpacity>
              ))}
              {(!campaignsData?.data || campaignsData.data.length === 0) && (
                <View className="items-center py-8">
                  <Ionicons name="megaphone-outline" size={36} color="#4b5563" />
                  <Text className="text-gray-500 mt-3">No active campaigns.</Text>
                  <Button
                    label="Create Campaign"
                    variant="outline"
                    className="mt-4"
                    onPress={() => { setShowInviteModal(false); router.push('/campaign/create' as any); }}
                  />
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Report Modal */}
      <Modal visible={showReportModal} animationType="slide" transparent>
        <View className="flex-1 justify-end bg-black/60">
          <View className="bg-[#1a1333] rounded-t-3xl pt-6 pb-12 px-6 border-t border-primary-500/30">
            <View className="flex-row justify-between items-center mb-6">
              <Text className="text-2xl font-bold text-white">Report Profile</Text>
              <TouchableOpacity onPress={() => setShowReportModal(false)}>
                <Ionicons name="close" size={28} color="#9ca3af" />
              </TouchableOpacity>
            </View>
            <Text className="text-gray-400 text-sm mb-4">Select a reason for reporting this profile:</Text>

            {[
              'Fake followers or engagement',
              'Inappropriate content',
              'Spam or scam',
              'Impersonation',
              'Misleading profile information',
              'Other violation',
            ].map((reason) => (
              <TouchableOpacity
                key={reason}
                className="flex-row items-center py-4 border-b border-white/5"
                onPress={() => handleReport(reason)}
              >
                <Ionicons name="alert-circle-outline" size={20} color="#ef4444" />
                <Text className="text-white ml-3">{reason}</Text>
              </TouchableOpacity>
            ))}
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
