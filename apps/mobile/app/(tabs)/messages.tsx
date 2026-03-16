/**
 * Messages screen — real-time chat conversations powered by Supabase Realtime.
 */

import { View, Text } from 'react-native';

export default function MessagesScreen() {
  return (
    <View className="flex-1 bg-surface px-6 pt-16">
      <Text className="text-2xl font-bold text-white">Messages</Text>
      <Text className="mt-1 text-base text-gray-400">
        Your conversations
      </Text>

      {/* TODO: Conversation list with avatars and last message preview */}
      {/* TODO: Unread message badges */}
      {/* TODO: Real-time updates via Supabase Realtime subscription */}
    </View>
  );
}
