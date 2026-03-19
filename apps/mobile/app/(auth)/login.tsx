/**
 * Unified login screen — email/password OR phone OTP + Google OAuth.
 * FLOW 4: Email/phone → OTP or password → JWT → role-based redirect.
 */

import React, { useState, useRef } from 'react';
import {
  View, Text, KeyboardAvoidingView, Platform, ScrollView,
  TouchableOpacity, TextInput, ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Button, Input } from '@collab-hub/ui-components';
import { useAuthStore } from '../../src/stores/authStore';
import { supabase } from '../../src/config/supabase';
import { api } from '../../src/services/api';
import * as Haptics from 'expo-haptics';

type LoginMode = 'email' | 'phone';

export default function LoginScreen() {
  const router = useRouter();
  const { setSession, fetchUserProfile } = useAuthStore();

  const [mode, setMode] = useState<LoginMode>('email');

  // Email/password state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Phone OTP state
  const [phone, setPhone] = useState('');
  const [otpStep, setOtpStep] = useState<'phone' | 'code'>('phone');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const otpRefs = useRef<Array<TextInput | null>>([]);

  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [error, setError] = useState('');

  // ── Email/Password Login ──────────────────────────────────────────

  const handleEmailLogin = async () => {
    if (!email.trim() || !password) {
      setError('Please enter both email and password');
      return;
    }
    setError('');
    setIsLoading(true);
    try {
      const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (signInError) throw signInError;

      setSession(signInData.session);
      await fetchUserProfile();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (err: any) {
      setError(err.message || 'Login failed. Check your credentials.');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setIsLoading(false);
    }
  };

  // ── Phone OTP Login ───────────────────────────────────────────────

  const handleSendLoginOtp = async () => {
    if (phone.length < 10) {
      setError('Please enter a valid phone number');
      return;
    }
    setError('');
    setIsLoading(true);
    try {
      await api.post('/auth/login/otp', { phone });
      setOtpStep('code');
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

    if (value && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
    if (index === 5 && value) {
      const code = newOtp.join('');
      if (code.length === 6) handleVerifyLoginOtp(code);
    }
  };

  const handleOtpKeyPress = (key: string, index: number) => {
    if (key === 'Backspace' && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleVerifyLoginOtp = async (code?: string) => {
    const token = code || otp.join('');
    if (token.length < 4) {
      setError('Please enter the complete code');
      return;
    }
    setError('');
    setIsLoading(true);
    try {
      const { data } = await api.post('/auth/verify-otp', { phone, token });
      if (data.data?.session) {
        await supabase.auth.setSession({
          access_token: data.data.session.access_token,
          refresh_token: data.data.session.refresh_token,
        });
      }
      await fetchUserProfile();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Invalid OTP code');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setIsLoading(false);
    }
  };

  // ── Google Login ──────────────────────────────────────────────────

  const handleGoogleLogin = async () => {
    setIsGoogleLoading(true);
    try {
      // Requires expo-auth-session + Supabase Google provider config
      const { data, error: googleErr } = await supabase.auth.signInWithOAuth({
        provider: 'google',
      });
      if (googleErr) throw googleErr;
    } catch {
      // Fallback notice
      setError('Google Sign-In requires Supabase Dashboard OAuth configuration.');
    } finally {
      setIsGoogleLoading(false);
    }
  };

  // ── Render ────────────────────────────────────────────────────────

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      className="flex-1 bg-surface"
    >
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24 }}>
        <View className="mb-8 items-center">
          <Text className="text-4xl font-extrabold text-white mb-2 tracking-tighter">
            CollabHub
          </Text>
          <Text className="text-base text-gray-400">Welcome back</Text>
        </View>

        {/* Mode toggle: Email / Phone */}
        <View className="flex-row mb-6 bg-surface-light p-1 rounded-xl">
          <TouchableOpacity
            className={`flex-1 py-3 rounded-lg items-center ${mode === 'email' ? 'bg-primary' : 'bg-transparent'}`}
            onPress={() => { setMode('email'); setError(''); setOtpStep('phone'); }}
          >
            <Text className={`font-semibold ${mode === 'email' ? 'text-white' : 'text-gray-400'}`}>
              Email
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            className={`flex-1 py-3 rounded-lg items-center ${mode === 'phone' ? 'bg-primary' : 'bg-transparent'}`}
            onPress={() => { setMode('phone'); setError(''); }}
          >
            <Text className={`font-semibold ${mode === 'phone' ? 'text-white' : 'text-gray-400'}`}>
              Phone OTP
            </Text>
          </TouchableOpacity>
        </View>

        {/* ── Email/Password Form ── */}
        {mode === 'email' && (
          <View>
            <View className="mb-4">
              <Input
                label="Email"
                placeholder="Enter your email"
                value={email}
                onChangeText={(t: string) => { setEmail(t); setError(''); }}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>

            <View className="mb-2">
              <Input
                label="Password"
                placeholder="Enter your password"
                value={password}
                onChangeText={(t: string) => { setPassword(t); setError(''); }}
                secureTextEntry
              />
            </View>

            <TouchableOpacity
              className="self-end mb-6"
              onPress={() => router.push('/(auth)/forgot-password')}
            >
              <Text className="text-primary text-sm font-medium">Forgot password?</Text>
            </TouchableOpacity>

            {error ? (
              <View className="bg-red-500/10 border border-red-500/20 rounded-xl p-3 mb-4">
                <Text className="text-red-400 text-sm">{error}</Text>
              </View>
            ) : null}

            <Button
              label="Log In"
              onPress={handleEmailLogin}
              loading={isLoading}
              className="w-full"
            />
          </View>
        )}

        {/* ── Phone OTP Form ── */}
        {mode === 'phone' && otpStep === 'phone' && (
          <View>
            <View className="mb-6">
              <Input
                label="Phone Number"
                placeholder="+1 (555) 123-4567"
                value={phone}
                onChangeText={(t: string) => { setPhone(t); setError(''); }}
                keyboardType="phone-pad"
              />
            </View>

            {error ? (
              <View className="bg-red-500/10 border border-red-500/20 rounded-xl p-3 mb-4">
                <Text className="text-red-400 text-sm">{error}</Text>
              </View>
            ) : null}

            <Button
              label="Send OTP Code"
              onPress={handleSendLoginOtp}
              loading={isLoading}
              className="w-full"
            />
          </View>
        )}

        {mode === 'phone' && otpStep === 'code' && (
          <View>
            <Text className="text-gray-400 mb-4">
              Enter the 6-digit code sent to {phone}
            </Text>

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
              <View className="bg-red-500/10 border border-red-500/20 rounded-xl p-3 mb-4">
                <Text className="text-red-400 text-sm">{error}</Text>
              </View>
            ) : null}

            {isLoading ? (
              <ActivityIndicator size="large" color="#534AB7" />
            ) : (
              <>
                <Button
                  label="Verify & Log In"
                  onPress={() => handleVerifyLoginOtp()}
                  className="w-full mb-3"
                />
                <Button
                  label="Resend Code"
                  variant="ghost"
                  onPress={handleSendLoginOtp}
                  className="w-full"
                />
              </>
            )}
          </View>
        )}

        {/* Divider */}
        <View className="flex-row items-center my-6">
          <View className="flex-1 h-px bg-gray-700" />
          <Text className="text-gray-500 mx-4 text-sm">or</Text>
          <View className="flex-1 h-px bg-gray-700" />
        </View>

        <Button
          label="Continue with Google"
          variant="outline"
          onPress={handleGoogleLogin}
          loading={isGoogleLoading}
          className="w-full"
        />

        <View className="mt-8 flex-row justify-center">
          <Text className="text-gray-400">Don't have an account? </Text>
          <Text
            className="font-semibold text-primary"
            onPress={() => router.push('/(auth)/')}
          >
            Sign up
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
