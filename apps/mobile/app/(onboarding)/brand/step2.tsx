/**
 * Brand Onboarding Step 2 — Industry + target niche selection.
 */

import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { Button } from '@collab-hub/ui-components';
import * as Haptics from 'expo-haptics';

const INDUSTRIES = [
  { id: 'ecommerce', label: 'E-Commerce', icon: '🛒' },
  { id: 'saas', label: 'SaaS / Tech', icon: '💻' },
  { id: 'fmcg', label: 'FMCG', icon: '🧴' },
  { id: 'fashion', label: 'Fashion & Apparel', icon: '👗' },
  { id: 'food', label: 'Food & Beverage', icon: '🍔' },
  { id: 'health', label: 'Health & Wellness', icon: '🏥' },
  { id: 'finance', label: 'Finance', icon: '💳' },
  { id: 'education', label: 'Education', icon: '📚' },
  { id: 'entertainment', label: 'Entertainment', icon: '🎬' },
  { id: 'automotive', label: 'Automotive', icon: '🚗' },
  { id: 'real_estate', label: 'Real Estate', icon: '🏠' },
  { id: 'travel', label: 'Travel & Hospitality', icon: '✈️' },
];

const TARGET_NICHES = [
  { id: 'gen_z', label: 'Gen Z', icon: '🧑‍🎤' },
  { id: 'millennials', label: 'Millennials', icon: '👩‍💻' },
  { id: 'parents', label: 'Parents', icon: '👨‍👩‍👧' },
  { id: 'fitness', label: 'Fitness Enthusiasts', icon: '💪' },
  { id: 'gamers', label: 'Gamers', icon: '🎮' },
  { id: 'foodies', label: 'Foodies', icon: '🍕' },
  { id: 'fashionistas', label: 'Fashionistas', icon: '👠' },
  { id: 'tech_savvy', label: 'Tech-Savvy', icon: '📱' },
  { id: 'eco', label: 'Eco-Conscious', icon: '🌿' },
  { id: 'beauty', label: 'Beauty Lovers', icon: '💄' },
  { id: 'pet_owners', label: 'Pet Owners', icon: '🐾' },
  { id: 'luxury', label: 'Luxury Shoppers', icon: '💎' },
];

export default function BrandStep2() {
  const router = useRouter();
  const [selectedIndustry, setSelectedIndustry] = useState<string | null>(null);
  const [selectedNiches, setSelectedNiches] = useState<string[]>([]);

  const toggleNiche = (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedNiches((prev) =>
      prev.includes(id) ? prev.filter((n) => n !== id) : [...prev, id],
    );
  };

  const handleNext = () => {
    if (!selectedIndustry || selectedNiches.length < 1) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push('/(onboarding)/brand/step3');
  };

  return (
    <View className="flex-1 bg-surface">
      <ScrollView contentContainerStyle={{ padding: 24, paddingBottom: 120 }}>
        <Text className="text-2xl font-bold text-white mb-2">Your industry</Text>
        <Text className="text-gray-400 mb-4">Select your primary industry</Text>

        <View className="flex-row flex-wrap mb-8" style={{ gap: 10 }}>
          {INDUSTRIES.map((ind) => {
            const isSelected = selectedIndustry === ind.id;
            return (
              <TouchableOpacity
                key={ind.id}
                className={`rounded-2xl px-4 py-3 border ${
                  isSelected ? 'bg-[#1D9E75]/20 border-[#1D9E75]' : 'bg-surface-light border-gray-700'
                }`}
                onPress={() => {
                  setSelectedIndustry(ind.id);
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                }}
                activeOpacity={0.7}
              >
                <Text className="text-center text-xl mb-1">{ind.icon}</Text>
                <Text className={`text-xs font-medium ${isSelected ? 'text-[#1D9E75]' : 'text-gray-300'}`}>
                  {ind.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text className="text-xl font-bold text-white mb-2">Target audience</Text>
        <Text className="text-gray-400 mb-4">Who are you trying to reach?</Text>

        <View className="flex-row flex-wrap" style={{ gap: 10 }}>
          {TARGET_NICHES.map((niche) => {
            const isSelected = selectedNiches.includes(niche.id);
            return (
              <TouchableOpacity
                key={niche.id}
                className={`rounded-2xl px-4 py-3 border ${
                  isSelected ? 'bg-[#1D9E75]/20 border-[#1D9E75]' : 'bg-surface-light border-gray-700'
                }`}
                onPress={() => toggleNiche(niche.id)}
                activeOpacity={0.7}
              >
                <Text className="text-center text-xl mb-1">{niche.icon}</Text>
                <Text className={`text-xs font-medium ${isSelected ? 'text-[#1D9E75]' : 'text-gray-300'}`}>
                  {niche.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>

      <View className="absolute bottom-0 left-0 right-0 bg-surface border-t border-gray-800 px-6 py-4 flex-row space-x-3">
        <Button label="Back" variant="outline" onPress={() => router.back()} className="flex-1 mr-2" />
        <Button
          label="Continue"
          onPress={handleNext}
          className="flex-1 ml-2"
          disabled={!selectedIndustry || selectedNiches.length < 1}
        />
      </View>
    </View>
  );
}
