/**
 * Brand Onboarding Step 3 — Subscription plan selection.
 * Final step: completes onboarding and redirects to tabs.
 */

import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { Button } from '@collab-hub/ui-components';
import * as Haptics from 'expo-haptics';
import { api } from '../../../src/services/api';
import { useAuthStore } from '../../../src/stores/authStore';

const PLANS = [
  {
    id: 'free',
    name: 'Freemium',
    price: '$0',
    period: '/mo',
    features: ['Up to 1 campaign', '5 influencer searches/day', 'Basic analytics', 'Email support'],
    color: '#6B7280',
    popular: false,
  },
  {
    id: 'starter',
    name: 'Starter',
    price: '$49',
    period: '/mo',
    features: ['Up to 5 campaigns', 'Unlimited searches', 'AI matching', 'Priority support'],
    color: '#534AB7',
    popular: true,
  },
  {
    id: 'growth',
    name: 'Growth',
    price: '$149',
    period: '/mo',
    features: ['Up to 20 campaigns', 'Advanced AI scoring', 'Team seats (3)', 'Dedicated manager'],
    color: '#1D9E75',
    popular: false,
  },
  {
    id: 'agency',
    name: 'Agency',
    price: '$399',
    period: '/mo',
    features: ['Unlimited campaigns', 'White-label reports', 'Team seats (10)', 'API access'],
    color: '#E67E22',
    popular: false,
  },
];

export default function BrandStep3() {
  const router = useRouter();
  const { updateProfile } = useAuthStore();
  const [selected, setSelected] = useState('starter');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleComplete = async () => {
    setIsSubmitting(true);
    try {
      await api.patch('/users/me', {
        onboarding_completed: true,
        subscription_plan: selected,
      });
      updateProfile({ onboarding_completed: true });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace('/(tabs)');
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.error || 'Failed to complete setup');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View className="flex-1 bg-surface">
      <ScrollView contentContainerStyle={{ padding: 24, paddingBottom: 120 }}>
        <Text className="text-2xl font-bold text-white mb-2">Choose your plan</Text>
        <Text className="text-gray-400 mb-6">You can upgrade or downgrade anytime</Text>

        {PLANS.map((plan) => {
          const isSelected = selected === plan.id;
          return (
            <TouchableOpacity
              key={plan.id}
              className={`rounded-2xl p-5 mb-4 border-2 ${
                isSelected ? 'border-[' + plan.color + ']' : 'border-gray-700'
              } bg-surface-light`}
              onPress={() => {
                setSelected(plan.id);
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              }}
              activeOpacity={0.8}
            >
              <View className="flex-row items-center justify-between mb-3">
                <View className="flex-row items-center">
                  <View
                    className="w-4 h-4 rounded-full mr-3 border-2"
                    style={{
                      backgroundColor: isSelected ? plan.color : 'transparent',
                      borderColor: plan.color,
                    }}
                  />
                  <Text className="text-white font-bold text-lg">{plan.name}</Text>
                </View>
                {plan.popular && (
                  <View className="bg-primary/20 px-2 py-0.5 rounded-full">
                    <Text className="text-primary text-xs font-bold">POPULAR</Text>
                  </View>
                )}
              </View>

              <View className="flex-row items-baseline mb-3">
                <Text className="text-white text-3xl font-extrabold">{plan.price}</Text>
                <Text className="text-gray-500 text-sm ml-1">{plan.period}</Text>
              </View>

              {plan.features.map((feature, i) => (
                <View key={i} className="flex-row items-center mb-1.5">
                  <Text className="text-sm mr-2" style={{ color: plan.color }}>✓</Text>
                  <Text className="text-gray-300 text-sm">{feature}</Text>
                </View>
              ))}
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <View className="absolute bottom-0 left-0 right-0 bg-surface border-t border-gray-800 px-6 py-4 flex-row space-x-3">
        <Button label="Back" variant="outline" onPress={() => router.back()} className="flex-1 mr-2" />
        {isSubmitting ? (
          <View className="flex-1 ml-2 items-center justify-center">
            <ActivityIndicator color="#1D9E75" />
          </View>
        ) : (
          <Button label="Complete Setup 🚀" onPress={handleComplete} className="flex-1 ml-2" />
        )}
      </View>
    </View>
  );
}
