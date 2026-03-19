/**
 * Auth group layout — renders auth screens in a stack with gradient styling.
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
