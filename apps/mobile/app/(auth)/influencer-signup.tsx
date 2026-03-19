/**
 * Influencer sign-up — Phone input + OTP verification.
 * FLOW 1: Phone/email OTP → role selection → onboarding wizard.
 */

import React, { useState, useRef } from 'react';
import {
  View, Text, KeyboardAvoidingView, Platform, ScrollView,
  Alert, TextInput, ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Button, Input } from '@collab-hub/ui-components';
import { api } from '../../src/services/api';
import { supabase } from '../../src/config/supabase';
import { useAuthStore } from '../../src/stores/authStore';
import * as Haptics from 'expo-haptics';

export default function InfluencerSignupScreen() {
  const router = useRouter();
  const { fetchUserProfile } = useAuthStore();

  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const otpRefs = useRef<Array<TextInput | null>>([]);

  const handleSendOtp = async () => {
    if (phone.length < 10) {
      setError('Please enter a valid phone number');
      return;
    }
    setError('');
    setIsLoading(true);
    try {
      await api.post('/auth/signup-influencer', { phone, email: email || undefined });
      setStep('otp');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to send OTP');
    } finally {
      setIsLoading(false);
    }
  };

  const handleOtpChange = (value: string, index: number) => {
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    // Auto-advance to next input
    if (value && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }

    // Auto-submit when all 6 digits entered
    if (index === 5 && value) {
      const code = newOtp.join('');
      if (code.length === 6) {
        handleVerifyOtp(code);
      }
    }
  };

  const handleOtpKeyPress = (key: string, index: number) => {
    if (key === 'Backspace' && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleVerifyOtp = async (code?: string) => {
    const token = code || otp.join('');
    if (token.length < 4) {
      setError('Please enter the complete code');
      return;
    }
    setError('');
    setIsLoading(true);
    try {
      const { data } = await api.post('/auth/verify-otp', { phone, token });
      // Set session in Supabase client
      if (data.data?.session) {
        await supabase.auth.setSession({
          access_token: data.data.session.access_token,
          refresh_token: data.data.session.refresh_token,
        });
      }
      await fetchUserProfile();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace('/(onboarding)/influencer/step1');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Invalid OTP code');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      className="flex-1 bg-surface"
    >
      <ScrollView contentContainerStyle={{ flexGrow: 1, padding: 24 }}>
        {/* Header gradient bar */}
        <LinearGradient
          colors={['#534AB7', '#7C5CE7']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={{ height: 4, borderRadius: 2, marginBottom: 32, marginTop: 48 }}
        />

        <Text className="text-3xl font-bold text-white mb-2">
          {step === 'phone' ? 'Create your creator account' : 'Verify your phone'}
        </Text>
        <Text className="text-gray-400 mb-8">
          {step === 'phone'
            ? "We'll send a verification code to your phone"
            : `Enter the 6-digit code sent to ${phone}`}
        </Text>

        {step === 'phone' ? (
          <View>
            <View className="mb-4">
              <Input
                label="Phone Number"
                placeholder="+1 (555) 123-4567"
                value={phone}
                onChangeText={(t: string) => { setPhone(t); setError(''); }}
                keyboardType="phone-pad"
              />
            </View>

            <View className="mb-6">
              <Input
                label="Email (optional)"
                placeholder="your@email.com"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>

            {error ? (
              <Text className="text-red-400 text-sm mb-4">{error}</Text>
            ) : null}

            <Button
              label="Send Verification Code"
              onPress={handleSendOtp}
              loading={isLoading}
              className="w-full"
            />
          </View>
        ) : (
          <View>
            {/* OTP Input grid */}
            <View className="flex-row justify-between mb-6 px-2">
              {otp.map((digit, i) => (
                <TextInput
                  key={i}
                  ref={(ref) => { otpRefs.current[i] = ref; }}
                  className="w-12 h-14 bg-surface-light border border-gray-700 rounded-xl text-white text-center text-xl font-bold"
                  value={digit}
                  onChangeText={(v) => handleOtpChange(v, i)}
                  onKeyPress={({ nativeEvent }) => handleOtpKeyPress(nativeEvent.key, i)}
                  keyboardType="number-pad"
                  maxLength={1}
                  selectTextOnFocus
                />
              ))}
            </View>

            {error ? (
              <Text className="text-red-400 text-sm mb-4">{error}</Text>
            ) : null}

            {isLoading ? (
              <ActivityIndicator size="large" color="#534AB7" />
            ) : (
              <>
                <Button
                  label="Verify & Continue"
                  onPress={() => handleVerifyOtp()}
                  className="w-full mb-4"
                />
                <Button
                  label="Resend Code"
                  variant="ghost"
                  onPress={handleSendOtp}
                  className="w-full"
                />
              </>
            )}
          </View>
        )}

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
