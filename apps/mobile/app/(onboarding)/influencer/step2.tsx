/**
 * Influencer Onboarding Step 2 — Social accounts (Instagram + YouTube).
 */

import React, { useState } from 'react';
import { View, Text, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { Button, Input } from '@collab-hub/ui-components';
import * as Haptics from 'expo-haptics';

export default function InfluencerStep2() {
  const router = useRouter();
  const [instagram, setInstagram] = useState('');
  const [youtube, setYoutube] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleNext = () => {
    const newErrors: Record<string, string> = {};
    if (!instagram.trim() && !youtube.trim()) {
      newErrors.general = 'Please add at least one social account';
    }
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push('/(onboarding)/influencer/step3');
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      className="flex-1 bg-surface"
    >
      <ScrollView contentContainerStyle={{ flexGrow: 1, padding: 24 }}>
        <Text className="text-2xl font-bold text-white mb-2">Connect your socials</Text>
        <Text className="text-gray-400 mb-8">Add at least one social account to continue</Text>

        {/* Instagram */}
        <View className="bg-surface-light rounded-2xl p-4 mb-4">
          <View className="flex-row items-center mb-3">
            <Text className="text-2xl mr-3">📸</Text>
            <Text className="text-white font-bold text-base">Instagram</Text>
          </View>
          <Input
            placeholder="@yourusername"
            value={instagram}
            onChangeText={(t: string) => { setInstagram(t); setErrors({}); }}
            autoCapitalize="none"
            autoCorrect={false}
          />
        </View>

        {/* YouTube */}
        <View className="bg-surface-light rounded-2xl p-4 mb-6">
          <View className="flex-row items-center mb-3">
            <Text className="text-2xl mr-3">▶️</Text>
            <Text className="text-white font-bold text-base">YouTube</Text>
          </View>
          <Input
            placeholder="@yourchannel"
            value={youtube}
            onChangeText={(t: string) => { setYoutube(t); setErrors({}); }}
            autoCapitalize="none"
            autoCorrect={false}
          />
        </View>

        {errors.general ? (
          <Text className="text-red-400 text-sm mb-4">{errors.general}</Text>
        ) : null}

        <View className="mt-auto pt-4 flex-row space-x-3">
          <Button
            label="Back"
            variant="outline"
            onPress={() => router.back()}
            className="flex-1 mr-2"
          />
          <Button label="Continue" onPress={handleNext} className="flex-1 ml-2" />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
