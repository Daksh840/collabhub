/**
 * Register screen — account creation for influencers and brands.
 */

import { View, Text } from 'react-native';
import { Link } from 'expo-router';

export default function RegisterScreen() {
  return (
    <View className="flex-1 items-center justify-center bg-surface px-6">
      <Text className="mb-2 text-3xl font-bold text-white">Create Account</Text>
      <Text className="mb-10 text-base text-gray-400">
        Join the creator economy
      </Text>

      {/* TODO: Implement registration form */}
      {/* TODO: Role selection (Influencer / Brand) */}
      {/* TODO: Email + password fields */}
      {/* TODO: Google OAuth signup */}

      <View className="mt-4 flex-row">
        <Text className="text-gray-400">Already have an account? </Text>
        <Link href="/(auth)/login" className="font-semibold text-brand-500">
          Sign in
        </Link>
      </View>
    </View>
  );
}
