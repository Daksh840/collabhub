/**
 * Forgot password screen — email input to trigger password reset link.
 */

import React, { useState } from 'react';
import { View, Text, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { Button, Input } from '@collab-hub/ui-components';
import { api } from '../../src/services/api';
import * as Haptics from 'expo-haptics';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSent, setIsSent] = useState(false);

  const handleReset = async () => {
    if (!email.trim()) return;
    setIsLoading(true);
    try {
      await api.post('/auth/forgot-password', { email });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setIsSent(true);
    } catch {
      // Always show success to prevent email enumeration
      setIsSent(true);
    } finally {
      setIsLoading(false);
    }
  };

  if (isSent) {
    return (
      <View className="flex-1 bg-surface items-center justify-center px-8">
        <View className="w-20 h-20 bg-primary/20 rounded-full items-center justify-center mb-6">
          <Text className="text-4xl">📧</Text>
        </View>
        <Text className="text-2xl font-bold text-white text-center mb-3">Check your inbox</Text>
        <Text className="text-gray-400 text-center text-base mb-8 leading-6">
          If an account exists with{' '}
          <Text className="text-white font-semibold">{email}</Text>,
          you'll receive a password reset link.
        </Text>
        <Button
          label="Back to Login"
          onPress={() => router.replace('/(auth)/login')}
          className="w-full"
        />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      className="flex-1 bg-surface"
    >
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24 }}>
        <Text className="text-3xl font-bold text-white mb-2">Reset password</Text>
        <Text className="text-gray-400 mb-8">
          Enter your email and we'll send you a reset link
        </Text>

        <View className="mb-6">
          <Input
            label="Email"
            placeholder="your@email.com"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
          />
        </View>

        <Button
          label="Send Reset Link"
          onPress={handleReset}
          loading={isLoading}
          className="w-full mb-4"
        />

        <Button
          label="Back to Login"
          variant="ghost"
          onPress={() => router.back()}
          className="w-full"
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
