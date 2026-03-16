/**
 * Profile screen — user profile management with role-specific sections.
 */

import { View, Text } from 'react-native';

export default function ProfileScreen() {
  return (
    <View className="flex-1 bg-surface px-6 pt-16">
      <Text className="text-2xl font-bold text-white">Profile</Text>
      <Text className="mt-1 text-base text-gray-400">
        Manage your account
      </Text>

      {/* TODO: Avatar + display name header */}
      {/* TODO: Profile completion progress bar */}
      {/* TODO: Social accounts section (influencer) */}
      {/* TODO: Company info section (brand) */}
      {/* TODO: Settings / logout */}
    </View>
  );
}
