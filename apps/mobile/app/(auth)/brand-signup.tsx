/**
 * Brand sign-up — Email + password form with Zod validation.
 * FLOW 2: Email + password → email verification → onboarding.
 */

import React, { useState } from 'react';
import {
  View, Text, KeyboardAvoidingView, Platform, ScrollView, Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Button, Input } from '@collab-hub/ui-components';
import { api } from '../../src/services/api';
import * as Haptics from 'expo-haptics';

export default function BrandSignupScreen() {
  const router = useRouter();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSuccess, setIsSuccess] = useState(false);

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!fullName.trim()) newErrors.fullName = 'Full name is required';
    if (!email.trim()) newErrors.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) newErrors.email = 'Invalid email format';

    if (!password) newErrors.password = 'Password is required';
    else if (password.length < 8) newErrors.password = 'Must be at least 8 characters';
    else if (!/[A-Z]/.test(password)) newErrors.password = 'Must contain an uppercase letter';
    else if (!/[0-9]/.test(password)) newErrors.password = 'Must contain a number';

    if (password !== confirmPassword) newErrors.confirmPassword = 'Passwords do not match';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSignup = async () => {
    if (!validate()) return;

    setIsLoading(true);
    try {
      await api.post('/auth/signup-brand', { email, password, fullName });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setIsSuccess(true);
    } catch (err: any) {
      const message = err.response?.data?.error || 'Registration failed';
      Alert.alert('Error', message);
    } finally {
      setIsLoading(false);
    }
  };

  if (isSuccess) {
    return (
      <View className="flex-1 bg-surface items-center justify-center px-8">
        <View className="w-20 h-20 bg-[#1D9E75]/20 rounded-full items-center justify-center mb-6">
          <Text className="text-4xl">✉️</Text>
        </View>
        <Text className="text-2xl font-bold text-white text-center mb-3">
          Check your email
        </Text>
        <Text className="text-gray-400 text-center text-base mb-8 leading-6">
          We've sent a verification link to{'\n'}
          <Text className="text-white font-semibold">{email}</Text>.
          {'\n'}Please verify to continue.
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
      <ScrollView contentContainerStyle={{ flexGrow: 1, padding: 24 }}>
        <LinearGradient
          colors={['#1D9E75', '#16A085']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={{ height: 4, borderRadius: 2, marginBottom: 32, marginTop: 48 }}
        />

        <Text className="text-3xl font-bold text-white mb-2">
          Create your brand account
        </Text>
        <Text className="text-gray-400 mb-8">
          Start finding perfect creators for your campaigns
        </Text>

        <View className="mb-4">
          <Input
            label="Full Name"
            placeholder="John Smith"
            value={fullName}
            onChangeText={(t: string) => { setFullName(t); setErrors(e => ({ ...e, fullName: '' })); }}
            error={errors.fullName}
          />
        </View>

        <View className="mb-4">
          <Input
            label="Business Email"
            placeholder="john@company.com"
            value={email}
            onChangeText={(t: string) => { setEmail(t); setErrors(e => ({ ...e, email: '' })); }}
            keyboardType="email-address"
            autoCapitalize="none"
            error={errors.email}
          />
        </View>

        <View className="mb-4">
          <Input
            label="Password"
            placeholder="Min 8 chars, 1 uppercase, 1 number"
            value={password}
            onChangeText={(t: string) => { setPassword(t); setErrors(e => ({ ...e, password: '' })); }}
            secureTextEntry
            error={errors.password}
          />
        </View>

        <View className="mb-6">
          <Input
            label="Confirm Password"
            placeholder="Re-enter password"
            value={confirmPassword}
            onChangeText={(t: string) => { setConfirmPassword(t); setErrors(e => ({ ...e, confirmPassword: '' })); }}
            secureTextEntry
            error={errors.confirmPassword}
          />
        </View>

        <Button
          label="Create Account"
          onPress={handleSignup}
          loading={isLoading}
          className="w-full mb-4"
        />

        <View className="mt-auto pt-8 flex-row justify-center pb-6">
          <Text className="text-gray-400">Already have an account? </Text>
          <Text
            className="font-semibold text-primary"
            onPress={() => router.push('/(auth)/login')}
          >
            Log In
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
