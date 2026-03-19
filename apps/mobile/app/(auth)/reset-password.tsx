/**
 * Reset password screen — accessed via deep link from reset email.
 * Takes new password + confirmation with validation.
 */

import React, { useState } from 'react';
import { View, Text, KeyboardAvoidingView, Platform, ScrollView, Alert } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Button, Input } from '@collab-hub/ui-components';
import { api } from '../../src/services/api';
import * as Haptics from 'expo-haptics';

export default function ResetPasswordScreen() {
  const router = useRouter();
  const { token } = useLocalSearchParams<{ token?: string }>();

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSuccess, setIsSuccess] = useState(false);

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!newPassword) newErrors.newPassword = 'Password is required';
    else if (newPassword.length < 8) newErrors.newPassword = 'Must be at least 8 characters';
    else if (!/[A-Z]/.test(newPassword)) newErrors.newPassword = 'Must contain an uppercase letter';
    else if (!/[0-9]/.test(newPassword)) newErrors.newPassword = 'Must contain a number';

    if (newPassword !== confirmPassword) newErrors.confirmPassword = 'Passwords do not match';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleReset = async () => {
    if (!validate()) return;

    setIsLoading(true);
    try {
      await api.post('/auth/reset-password', {
        accessToken: token || '',
        newPassword,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setIsSuccess(true);
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.error || 'Failed to reset password');
    } finally {
      setIsLoading(false);
    }
  };

  if (isSuccess) {
    return (
      <View className="flex-1 bg-surface items-center justify-center px-8">
        <View className="w-20 h-20 bg-green-500/20 rounded-full items-center justify-center mb-6">
          <Text className="text-4xl">✅</Text>
        </View>
        <Text className="text-2xl font-bold text-white text-center mb-3">
          Password updated!
        </Text>
        <Text className="text-gray-400 text-center text-base mb-8">
          Your password has been reset successfully. You can now log in with your new password.
        </Text>
        <Button
          label="Go to Login"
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
        <Text className="text-3xl font-bold text-white mb-2">Create new password</Text>
        <Text className="text-gray-400 mb-8">
          Your new password must be at least 8 characters with 1 uppercase letter and 1 number.
        </Text>

        <View className="mb-4">
          <Input
            label="New Password"
            placeholder="Enter new password"
            value={newPassword}
            onChangeText={(t: string) => { setNewPassword(t); setErrors((e) => ({ ...e, newPassword: '' })); }}
            secureTextEntry
            error={errors.newPassword}
          />
        </View>

        <View className="mb-6">
          <Input
            label="Confirm Password"
            placeholder="Re-enter new password"
            value={confirmPassword}
            onChangeText={(t: string) => { setConfirmPassword(t); setErrors((e) => ({ ...e, confirmPassword: '' })); }}
            secureTextEntry
            error={errors.confirmPassword}
          />
        </View>

        <Button
          label="Reset Password"
          onPress={handleReset}
          loading={isLoading}
          className="w-full mb-4"
        />

        <Button
          label="Back to Login"
          variant="ghost"
          onPress={() => router.replace('/(auth)/login')}
          className="w-full"
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
