import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, KeyboardAvoidingView, Platform, TextInput } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Card, Button, Badge, Avatar } from '@collab-hub/ui-components';
import { useCampaign } from '../../src/hooks/useCampaigns';
import { useApplyToCampaign } from '../../src/hooks/useApplications';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Modal from 'react-native-modal';
import { formatInrRange } from '../../src/config/market';

export default function CampaignDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  
  const { data: campaign, isLoading } = useCampaign(id);
  const { mutate: apply, isPending: isApplying } = useApplyToCampaign();

  const [isApplySheetVisible, setApplySheetVisible] = useState(false);
  const [pitch, setPitch] = useState('');
  const [rate, setRate] = useState('');

  if (isLoading) {
    return (
      <View className="flex-1 bg-surface justify-center items-center">
        <ActivityIndicator size="large" color="#7c3aed" />
      </View>
    );
  }

  if (!campaign) {
    return (
      <View className="flex-1 bg-surface justify-center items-center">
        <Text className="text-white text-lg font-bold">Campaign not found</Text>
        <Button label="Go Back" variant="outline" onPress={() => router.back()} className="mt-4" />
      </View>
    );
  }

  const handleApply = () => {
    apply(
      { campaignId: campaign.id, pitchMessage: pitch, proposedRate: parseFloat(rate) || 0 },
      {
        onSuccess: () => {
          setApplySheetVisible(false);
          router.replace('/(tabs)/applications');
        },
        onError: (err) => {
          console.warn('Failed to apply', err);
        }
      }
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-surface" edges={['top']}>
      {/* Header */}
      <View className="px-6 py-4 flex-row items-center justify-between border-b border-white/5">
        <TouchableOpacity onPress={() => router.back()} className="w-10 h-10 justify-center">
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text className="text-white font-bold text-lg flex-1 text-center mr-10" numberOfLines={1}>
          {campaign.brand_profiles?.company_name || 'Campaign'}
        </Text>
      </View>

      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        {/* Cover / Title Area */}
        <View className="px-6 py-6 pb-2">
          <View className="w-16 h-16 bg-gray-800 rounded-2xl mb-4 items-center justify-center border border-white/10">
            <Text className="text-3xl">📣</Text>
          </View>
          <Text className="text-3xl font-bold text-white tracking-tight leading-tight mb-2">
            {campaign.title}
          </Text>
          
          <View className="flex-row items-center mb-6 flex-wrap">
            {campaign.platforms?.map((p: string) => (
              <Badge key={p} label={p} variant="neutral" className="mr-2 mb-2" />
            ))}
            {campaign.requirements?.map((r: string) => (
              <Badge key={r} label={r} variant="primary" className="mr-2 mb-2" />
            ))}
          </View>
        </View>

        {/* Info Grid */}
        <View className="flex-row px-6 mb-8 mt-2 space-x-4">
          <Card className="flex-1" variant="outline" padding="sm">
            <Text className="text-gray-400 text-xs text-center mb-1 text-uppercase tracking-wider font-bold">Budget</Text>
            <Text className="text-white font-bold text-center">{formatInrRange(campaign.budget_min, campaign.budget_max)}</Text>
          </Card>
          <Card className="flex-1" variant="outline" padding="sm">
            <Text className="text-gray-400 text-xs text-center mb-1 text-uppercase tracking-wider font-bold">Deadline</Text>
            <Text className="text-white font-bold text-center">
              {new Date(campaign.application_deadline).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
            </Text>
          </Card>
          <Card className="flex-1 bg-primary-500/10 border-primary-500/30" variant="outline" padding="sm">
            <Text className="text-primary-300 text-xs text-center mb-1 text-uppercase tracking-wider font-bold">AI Match</Text>
            <Text className="text-primary-400 font-bold text-center">94% ✨</Text>
          </Card>
        </View>

        <View className="px-6 mb-8">
          <Text className="text-xl font-bold text-white mb-3">About the Campaign</Text>
          <Text className="text-gray-300 leading-relaxed text-base">{campaign.description}</Text>
        </View>

        <View className="px-6 mb-12">
          <Text className="text-xl font-bold text-white mb-3">Required Deliverables</Text>
          <Card variant="outline" padding="sm" className="bg-gray-900/50">
             {campaign.content_types?.map((type: string, idx: number) => (
               <View key={idx} className="flex-row items-center py-2 border-b border-white/5 last:border-0">
                 <Ionicons name="checkmark-circle" size={20} color="#10b981" />
                 <Text className="text-white ml-3 font-medium">{type}</Text>
               </View>
             )) || (
               <Text className="text-gray-400 py-2">No specific deliverables listed.</Text>
             )}
          </Card>
        </View>

      </ScrollView>

      {/* Floating Apply Action */}
      <View className="px-6 py-4 bg-surface border-t border-white/5 pb-8">
        <Button 
          label="Apply to Campaign" 
          variant="primary" 
          onPress={() => setApplySheetVisible(true)}
        />
      </View>

      {/* Apply Bottom Sheet */}
      <Modal 
        isVisible={isApplySheetVisible} 
        onBackdropPress={() => setApplySheetVisible(false)}
        onSwipeComplete={() => setApplySheetVisible(false)}
        swipeDirection="down"
        style={{ justifyContent: 'flex-end', margin: 0 }}
      >
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          className="bg-[#1a1333] rounded-t-3xl border-t border-primary-500/30 shadow-2xl"
        >
          <View className="p-6 pt-4 pb-12">
            <View className="w-12 h-1 bg-gray-600 rounded-full self-center mb-6" />
            
            <Text className="text-2xl font-bold text-white mb-2">Submit Application</Text>
            <Text className="text-gray-400 mb-6 font-medium">Pitch why you're a great fit for {campaign.brand_profiles?.company_name}.</Text>

            <View className="mb-4">
              <Text className="text-gray-300 font-bold mb-2">Proposed Rate (INR)</Text>
              <TextInput
                value={rate}
                onChangeText={setRate}
                placeholder="e.g. 25000"
                placeholderTextColor="#6b7280"
                keyboardType="numeric"
                className="bg-gray-900 text-white px-4 py-3 rounded-xl border border-white/10 text-lg font-bold"
              />
            </View>

            <View className="mb-8">
              <Text className="text-gray-300 font-bold mb-2">Pitch Message</Text>
              <TextInput
                value={pitch}
                onChangeText={setPitch}
                placeholder="Introduce yourself and share why your audience is a strong fit for this Indian campaign..."
                placeholderTextColor="#6b7280"
                multiline
                numberOfLines={4}
                textAlignVertical="top"
                className="bg-gray-900 text-white px-4 py-3 rounded-xl border border-white/10 text-base"
                style={{ height: 120 }}
              />
            </View>

            <Text className="text-gray-500 text-xs mb-6">
              Suggested range: {formatInrRange(campaign.budget_min, campaign.budget_max)}
            </Text>

            <Button 
              label={isApplying ? "Submitting..." : "Send Pitch"} 
              variant="primary" 
              onPress={handleApply}
              disabled={isApplying || !pitch || !rate}
            />
          </View>
        </KeyboardAvoidingView>
      </Modal>

    </SafeAreaView>
  );
}
