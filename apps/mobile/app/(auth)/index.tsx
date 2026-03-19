/**
 * Welcome / Landing screen — first screen users see.
 * Two CTAs: "I'm an Influencer" / "I'm a Brand" + login link.
 */

import React from 'react';
import { View, Text, TouchableOpacity, Dimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Button } from '@collab-hub/ui-components';

const { width } = Dimensions.get('window');

export default function WelcomeScreen() {
  const router = useRouter();

  return (
    <View className="flex-1 bg-surface">
      {/* Gradient hero */}
      <LinearGradient
        colors={['#534AB7', '#1D9E75']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ width, height: 360, borderBottomLeftRadius: 48, borderBottomRightRadius: 48 }}
      >
        <View className="flex-1 items-center justify-center px-8">
          <Text className="text-5xl font-extrabold text-white tracking-tighter mb-2">
            CollabHub
          </Text>
          <Text className="text-lg text-white/80 text-center leading-6">
            AI-powered marketplace connecting{'\n'}brands with micro-influencers
          </Text>
        </View>
      </LinearGradient>

      {/* Content */}
      <View className="flex-1 px-6 pt-12">
        <Text className="text-2xl font-bold text-white text-center mb-2">
          How do you want to join?
        </Text>
        <Text className="text-gray-400 text-center mb-10">
          Choose your path to get started
        </Text>

        {/* CTA Buttons */}
        <TouchableOpacity
          className="bg-[#534AB7] rounded-2xl p-5 mb-4 flex-row items-center"
          activeOpacity={0.85}
          onPress={() => router.push('/(auth)/influencer-signup')}
        >
          <View className="w-14 h-14 bg-white/20 rounded-xl items-center justify-center mr-4">
            <Text className="text-3xl">🎬</Text>
          </View>
          <View className="flex-1">
            <Text className="text-white font-bold text-lg">I'm an Influencer</Text>
            <Text className="text-white/70 text-sm">Grow your brand and earn with collabs</Text>
          </View>
          <Text className="text-white/50 text-xl">›</Text>
        </TouchableOpacity>

        <TouchableOpacity
          className="bg-[#1D9E75] rounded-2xl p-5 mb-8 flex-row items-center"
          activeOpacity={0.85}
          onPress={() => router.push('/(auth)/brand-signup')}
        >
          <View className="w-14 h-14 bg-white/20 rounded-xl items-center justify-center mr-4">
            <Text className="text-3xl">🏢</Text>
          </View>
          <View className="flex-1">
            <Text className="text-white font-bold text-lg">I'm a Brand</Text>
            <Text className="text-white/70 text-sm">Find perfect creators for campaigns</Text>
          </View>
          <Text className="text-white/50 text-xl">›</Text>
        </TouchableOpacity>

        {/* Login link */}
        <View className="mt-auto pb-10 items-center">
          <Text className="text-gray-400 mb-3">Already have an account?</Text>
          <Button
            label="Log In"
            variant="outline"
            onPress={() => router.push('/(auth)/login')}
            className="w-full"
          />
        </View>
      </View>
    </View>
  );
}
