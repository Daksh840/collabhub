import React from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator, Linking, Share } from 'react-native';
import { useRouter } from 'expo-router';
import { Button, Avatar } from '@collab-hub/ui-components';
import { useAuthStore } from '../../src/stores/authStore';
import { useInfluencerProfile, useGenerateMediaKit } from '../../src/hooks/useInfluencer';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

export default function MediaKitScreen() {
  const router = useRouter();
  const { userProfile } = useAuthStore();
  const { data: profileData, isLoading: loadingProfile } = useInfluencerProfile();
  const { mutate: generateMediaKit, isPending: isGenerating } = useGenerateMediaKit();

  const handleGenerate = () => {
    generateMediaKit(undefined, {
      onSuccess: (data) => {
        // Will refetch profile so the new media_kit_url is active
        console.log('Media Kit generated:', data.url);
      },
      onError: (err) => {
        console.warn('Failed to generate media kit', err);
      }
    });
  };

  const currentMediaKitUrl = profileData?.media_kit_url;

  const handleViewKit = () => {
    if (currentMediaKitUrl) {
      Linking.openURL(currentMediaKitUrl);
    }
  };

  const handleShareKit = async () => {
    if (currentMediaKitUrl) {
      try {
        await Share.share({
          message: `Check out my media kit created with CollabHub: ${currentMediaKitUrl}`,
          url: currentMediaKitUrl,
        });
      } catch (error) {
        console.error('Error sharing', error);
      }
    }
  };

  if (loadingProfile) {
    return (
      <View className="flex-1 bg-surface justify-center items-center">
        <ActivityIndicator size="large" color="#7c3aed" />
      </View>
    );
  }

  const displayName = userProfile?.first_name 
    ? `${userProfile.first_name} ${userProfile.last_name}`
    : 'User Profile';

  return (
    <SafeAreaView className="flex-1 bg-surface" edges={['top']}>
      <View className="px-6 py-4 flex-row items-center justify-between border-b border-white/5">
        <TouchableOpacity onPress={() => router.back()} className="w-10 h-10 justify-center">
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text className="text-white font-bold text-lg flex-1 text-center mr-10">AI Media Kit</Text>
      </View>

      <View className="flex-1 px-6 justify-center">
        <View className="items-center mb-10">
          <View className="w-24 h-24 rounded-full bg-gradient-to-br from-primary-400 to-primary-600 mb-6 items-center justify-center border-4 border-[#1a1333]">
            <Text className="text-4xl shadow-lg">✨</Text>
          </View>
          <Text className="text-3xl font-bold text-white text-center mb-3">AI Powered{'\n'}Media Kit</Text>
          <Text className="text-gray-400 text-center leading-relaxed px-4">
            Stand out to brands. We use your profile, stats, and AI to generate a professional PDF media kit in seconds.
          </Text>
        </View>

        {!currentMediaKitUrl ? (
          <View className="bg-[#1a1333] border border-primary-500/20 rounded-2xl p-6 items-center shadow-lg">
            <Avatar fallback={displayName} size="lg" className="mb-4 shadow-xl" border />
            <Text className="text-white font-bold text-lg mb-1">{displayName}</Text>
            <Text className="text-gray-400 text-sm mb-6 pb-6 border-b border-gray-800 w-full text-center">
              Profile looks good. Ready to generate?
            </Text>
            
            <Button 
              label={isGenerating ? "Generating..." : "Generate Media Kit"} 
              variant="primary" 
              className="w-full"
              onPress={handleGenerate}
              disabled={isGenerating}
            />
          </View>
        ) : (
          <View className="animate-fade-in">
            <LinearGradient 
              colors={['#1a1333', '#1e1b4b']} 
              className="border border-green-500/30 rounded-2xl p-6 items-center shadow-2xl relative overflow-hidden"
            >
              <View className="absolute top-0 right-0 w-32 h-32 bg-green-500/10 rounded-full -translate-y-16 translate-x-16" />
              
              <View className="w-16 h-16 bg-green-500/20 rounded-full mb-4 items-center justify-center border border-green-500/30">
                <Ionicons name="checkmark-sharp" size={32} color="#10b981" />
              </View>
              <Text className="text-green-400 font-bold text-xl mb-2">Media Kit Ready!</Text>
              <Text className="text-gray-400 text-center text-sm mb-8 px-4">
                Your professional PDF has been generated and saved to your profile.
              </Text>
              
              <View className="flex-row space-x-4 w-full px-2">
                <Button 
                  label="View PDF" 
                  variant="outline" 
                  className="flex-1 bg-surface"
                  onPress={handleViewKit}
                />
                <Button 
                  label="Share Link" 
                  variant="primary" 
                  className="flex-1 shadow-lg shadow-primary-500/50"
                  onPress={handleShareKit}
                />
              </View>

              <TouchableOpacity 
                className="mt-6 flex-row items-center border-b border-gray-600 pb-1"
                onPress={handleGenerate}
                disabled={isGenerating}
              >
                <Ionicons name="refresh" size={16} color="#9ca3af" className="mr-2" />
                <Text className="text-gray-400 text-sm font-semibold ml-2">
                  {isGenerating ? "Regenerating..." : "Regenerate Media Kit"}
                </Text>
              </TouchableOpacity>
            </LinearGradient>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}
