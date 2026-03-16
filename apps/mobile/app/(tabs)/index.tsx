/**
 * Home screen — personalized feed with recommended campaigns and influencers.
 */

import { View, Text, ScrollView } from 'react-native';

export default function HomeScreen() {
  return (
    <ScrollView className="flex-1 bg-surface">
      <View className="px-6 pb-8 pt-16">
        <Text className="text-2xl font-bold text-white">Welcome back 👋</Text>
        <Text className="mt-1 text-base text-gray-400">
          Here are your latest updates
        </Text>

        {/* TODO: Featured campaigns carousel */}
        {/* TODO: AI-recommended matches */}
        {/* TODO: Recent activity feed */}
        {/* TODO: Quick stats cards */}

        <View className="mt-8 rounded-2xl bg-surface-secondary p-6">
          <Text className="text-lg font-semibold text-white">
            🚀 Getting Started
          </Text>
          <Text className="mt-2 text-sm text-gray-400">
            Complete your profile to start discovering campaigns and connecting with brands.
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}
