/**
 * Auth group layout — renders auth screens (login, register) in a stack.
 * Users who are not authenticated are directed here.
 */

import { Stack } from 'expo-router';

export default function AuthLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: '#0f0a1e' },
        animation: 'slide_from_right',
      }}
    />
  );
}
