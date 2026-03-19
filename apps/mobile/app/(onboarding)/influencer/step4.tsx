/**
 * Influencer Onboarding Step 4 — Pricing (sliders for post/reel/story rates).
 */

import React, { useState } from 'react';
import { View, Text, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { Button } from '@collab-hub/ui-components';
import Slider from '@react-native-community/slider';
import * as Haptics from 'expo-haptics';

function PriceSlider({
  label,
  icon,
  value,
  onChange,
  max = 2000,
}: {
  label: string;
  icon: string;
  value: number;
  onChange: (v: number) => void;
  max?: number;
}) {
  return (
    <View className="bg-surface-light rounded-2xl p-5 mb-4">
      <View className="flex-row items-center justify-between mb-3">
        <View className="flex-row items-center">
          <Text className="text-xl mr-2">{icon}</Text>
          <Text className="text-white font-bold text-base">{label}</Text>
        </View>
        <View className="bg-primary/20 px-3 py-1 rounded-full">
          <Text className="text-primary font-bold">${value}</Text>
        </View>
      </View>
      <Slider
        minimumValue={0}
        maximumValue={max}
        step={25}
        value={value}
        onValueChange={onChange}
        minimumTrackTintColor="#534AB7"
        maximumTrackTintColor="#374151"
        thumbTintColor="#534AB7"
      />
      <View className="flex-row justify-between mt-1">
        <Text className="text-gray-500 text-xs">$0</Text>
        <Text className="text-gray-500 text-xs">${max}</Text>
      </View>
    </View>
  );
}

export default function InfluencerStep4() {
  const router = useRouter();
  const [postRate, setPostRate] = useState(100);
  const [reelRate, setReelRate] = useState(200);
  const [storyRate, setStoryRate] = useState(50);

  const handleNext = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push('/(onboarding)/influencer/step5');
  };

  return (
    <View className="flex-1 bg-surface">
      <ScrollView contentContainerStyle={{ padding: 24, paddingBottom: 120 }}>
        <Text className="text-2xl font-bold text-white mb-2">Set your rates</Text>
        <Text className="text-gray-400 mb-8">
          How much do you charge per deliverable? You can adjust these later.
        </Text>

        <PriceSlider
          label="Feed Post"
          icon="📸"
          value={postRate}
          onChange={setPostRate}
        />
        <PriceSlider
          label="Reel / Video"
          icon="🎬"
          value={reelRate}
          onChange={setReelRate}
          max={5000}
        />
        <PriceSlider
          label="Story"
          icon="📱"
          value={storyRate}
          onChange={setStoryRate}
          max={1000}
        />

        <View className="bg-surface-light rounded-2xl p-4 mt-2">
          <Text className="text-gray-400 text-sm text-center">
            💡 Your estimated total per campaign package:{' '}
            <Text className="text-white font-bold">
              ${postRate + reelRate + storyRate}
            </Text>
          </Text>
        </View>
      </ScrollView>

      <View className="absolute bottom-0 left-0 right-0 bg-surface border-t border-gray-800 px-6 py-4 flex-row space-x-3">
        <Button
          label="Back"
          variant="outline"
          onPress={() => router.back()}
          className="flex-1 mr-2"
        />
        <Button label="Continue" onPress={handleNext} className="flex-1 ml-2" />
      </View>
    </View>
  );
}
