/**
 * Login screen — email/password, OTP, and Google OAuth login options.
 */

import { View, Text } from 'react-native';
import { Link } from 'expo-router';

export default function LoginScreen() {
  return (
    <View className="flex-1 items-center justify-center bg-surface px-6">
      <Text className="mb-2 text-4xl font-bold text-white">CollabHub</Text>
      <Text className="mb-10 text-base text-gray-400">
        Connect. Create. Collaborate.
      </Text>

      {/* TODO: Implement login form with email/password */}
      {/* TODO: Add phone OTP login option */}
      {/* TODO: Add Google OAuth button */}

      <View className="mt-4 flex-row">
        <Text className="text-gray-400">Don't have an account? </Text>
        <Link href="/(auth)/register" className="font-semibold text-brand-500">
          Sign up
        </Link>
      </View>
    </View>
  );
}
