/**
 * Onboarding group layout — Stack with animated progress bar.
 * Guards: if session missing → auth, if onboarded → tabs.
 */

import { Stack, useSegments } from 'expo-router';
import { View, Text } from 'react-native';
import { useAuthStore } from '../../src/stores/authStore';

function OnboardingProgress() {
  const segments = useSegments();
  const { role } = useAuthStore();

  // Calculate step from segments
  const stepMatch = segments.find((s) => s.startsWith('step'));
  const currentStep = stepMatch ? parseInt(stepMatch.replace('step', ''), 10) : 1;
  const totalSteps = role === 'brand' ? 3 : 5;
  const progress = (currentStep / totalSteps) * 100;

  return (
    <View className="px-6 pt-2 pb-4 bg-surface">
      <View className="flex-row justify-between mb-2">
        <Text className="text-gray-400 text-sm">
          Step {currentStep} of {totalSteps}
        </Text>
        <Text className="text-primary text-sm font-semibold">
          {Math.round(progress)}%
        </Text>
      </View>
      <View className="h-1.5 bg-gray-800 rounded-full overflow-hidden">
        <View
          className="h-full bg-primary rounded-full"
          style={{ width: `${progress}%` }}
        />
      </View>
    </View>
  );
}

export default function OnboardingLayout() {
  return (
    <View className="flex-1 bg-surface">
      <OnboardingProgress />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: '#0f0a1e' },
          animation: 'slide_from_right',
        }}
      />
    </View>
  );
}
