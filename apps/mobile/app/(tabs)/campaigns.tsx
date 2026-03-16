/**
 * Campaigns screen — manage and browse campaigns.
 * Brands see their created campaigns; influencers see available + applied campaigns.
 */

import { View, Text } from 'react-native';

export default function CampaignsScreen() {
  return (
    <View className="flex-1 bg-surface px-6 pt-16">
      <Text className="text-2xl font-bold text-white">Campaigns</Text>
      <Text className="mt-1 text-base text-gray-400">
        Manage your campaigns
      </Text>

      {/* TODO: Tab switcher (Active / Completed / Drafts) */}
      {/* TODO: Campaign cards with status badges */}
      {/* TODO: Create campaign FAB (brand) */}
      {/* TODO: Filter & sort controls */}
    </View>
  );
}
