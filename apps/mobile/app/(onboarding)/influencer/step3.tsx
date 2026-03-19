/**
 * Influencer Onboarding Step 3 — Niche selection (grid of 30 categories with icons).
 */

import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { Button } from '@collab-hub/ui-components';
import * as Haptics from 'expo-haptics';

const NICHES = [
  { id: 'fashion', label: 'Fashion', icon: '👗' },
  { id: 'beauty', label: 'Beauty', icon: '💄' },
  { id: 'fitness', label: 'Fitness', icon: '💪' },
  { id: 'food', label: 'Food', icon: '🍕' },
  { id: 'travel', label: 'Travel', icon: '✈️' },
  { id: 'tech', label: 'Tech', icon: '💻' },
  { id: 'gaming', label: 'Gaming', icon: '🎮' },
  { id: 'music', label: 'Music', icon: '🎵' },
  { id: 'art', label: 'Art', icon: '🎨' },
  { id: 'photography', label: 'Photography', icon: '📷' },
  { id: 'lifestyle', label: 'Lifestyle', icon: '🌿' },
  { id: 'health', label: 'Health', icon: '🏥' },
  { id: 'education', label: 'Education', icon: '📚' },
  { id: 'finance', label: 'Finance', icon: '💰' },
  { id: 'parenting', label: 'Parenting', icon: '👶' },
  { id: 'pets', label: 'Pets', icon: '🐕' },
  { id: 'diy', label: 'DIY', icon: '🔨' },
  { id: 'comedy', label: 'Comedy', icon: '😂' },
  { id: 'sports', label: 'Sports', icon: '⚽' },
  { id: 'automotive', label: 'Automotive', icon: '🚗' },
  { id: 'books', label: 'Books', icon: '📖' },
  { id: 'home', label: 'Home Decor', icon: '🏠' },
  { id: 'sustainability', label: 'Sustainability', icon: '♻️' },
  { id: 'skincare', label: 'Skincare', icon: '🧴' },
  { id: 'mental_health', label: 'Mental Health', icon: '🧠' },
  { id: 'motivation', label: 'Motivation', icon: '🔥' },
  { id: 'dance', label: 'Dance', icon: '💃' },
  { id: 'crypto', label: 'Crypto', icon: '₿' },
  { id: 'weddings', label: 'Weddings', icon: '💍' },
  { id: 'outdoor', label: 'Outdoor', icon: '⛰️' },
];

export default function InfluencerStep3() {
  const router = useRouter();
  const [selected, setSelected] = useState<string[]>([]);

  const toggleNiche = (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((n) => n !== id) : [...prev, id],
    );
  };

  const handleNext = () => {
    if (selected.length < 1) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push('/(onboarding)/influencer/step4');
  };

  return (
    <View className="flex-1 bg-surface">
      <ScrollView contentContainerStyle={{ padding: 24, paddingBottom: 120 }}>
        <Text className="text-2xl font-bold text-white mb-2">Pick your niches</Text>
        <Text className="text-gray-400 mb-6">
          Select the categories that best describe your content ({selected.length} selected)
        </Text>

        <View className="flex-row flex-wrap" style={{ gap: 10 }}>
          {NICHES.map((niche) => {
            const isSelected = selected.includes(niche.id);
            return (
              <TouchableOpacity
                key={niche.id}
                className={`rounded-2xl px-4 py-3 border ${
                  isSelected
                    ? 'bg-primary/20 border-primary'
                    : 'bg-surface-light border-gray-700'
                }`}
                onPress={() => toggleNiche(niche.id)}
                activeOpacity={0.7}
              >
                <Text className="text-center text-xl mb-1">{niche.icon}</Text>
                <Text
                  className={`text-xs font-medium ${
                    isSelected ? 'text-primary' : 'text-gray-300'
                  }`}
                >
                  {niche.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>

      {/* Fixed bottom bar */}
      <View className="absolute bottom-0 left-0 right-0 bg-surface border-t border-gray-800 px-6 py-4 flex-row space-x-3">
        <Button
          label="Back"
          variant="outline"
          onPress={() => router.back()}
          className="flex-1 mr-2"
        />
        <Button
          label={`Continue (${selected.length})`}
          onPress={handleNext}
          className="flex-1 ml-2"
          disabled={selected.length < 1}
        />
      </View>
    </View>
  );
}
