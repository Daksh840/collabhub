/**
 * Influencer Onboarding Step 1 — Basic info: name, photo, bio.
 */

import React, { useState } from 'react';
import { View, Text, KeyboardAvoidingView, Platform, ScrollView, TouchableOpacity, Image } from 'react-native';
import { useRouter } from 'expo-router';
import { Button, Input } from '@collab-hub/ui-components';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';

export default function InfluencerStep1() {
  const router = useRouter();
  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [avatarUri, setAvatarUri] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setAvatarUri(result.assets[0].uri);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const handleNext = () => {
    const newErrors: Record<string, string> = {};
    if (!displayName.trim()) newErrors.displayName = 'Display name is required';
    if (!bio.trim()) newErrors.bio = 'A short bio is required';
    if (bio.length > 300) newErrors.bio = 'Bio must be under 300 characters';

    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push('/(onboarding)/influencer/step2');
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      className="flex-1 bg-surface"
    >
      <ScrollView contentContainerStyle={{ flexGrow: 1, padding: 24 }}>
        <Text className="text-2xl font-bold text-white mb-2">Tell us about yourself</Text>
        <Text className="text-gray-400 mb-8">This is how brands will see you</Text>

        {/* Avatar picker */}
        <TouchableOpacity
          className="self-center mb-8"
          onPress={pickImage}
          activeOpacity={0.8}
        >
          <View className="w-28 h-28 rounded-full bg-surface-light border-2 border-dashed border-gray-600 items-center justify-center overflow-hidden">
            {avatarUri ? (
              <Image source={{ uri: avatarUri }} className="w-full h-full" />
            ) : (
              <View className="items-center">
                <Text className="text-3xl mb-1">📷</Text>
                <Text className="text-gray-500 text-xs">Add photo</Text>
              </View>
            )}
          </View>
        </TouchableOpacity>

        <View className="mb-4">
          <Input
            label="Display Name"
            placeholder="How should brands call you?"
            value={displayName}
            onChangeText={(t: string) => { setDisplayName(t); setErrors((e) => ({ ...e, displayName: '' })); }}
            error={errors.displayName}
          />
        </View>

        <View className="mb-6">
          <Input
            label="Bio"
            placeholder="Tell brands what makes you unique (max 300 chars)"
            value={bio}
            onChangeText={(t: string) => { setBio(t); setErrors((e) => ({ ...e, bio: '' })); }}
            multiline
            numberOfLines={4}
            error={errors.bio}
          />
          <Text className="text-gray-500 text-xs mt-1 text-right">{bio.length}/300</Text>
        </View>

        <View className="mt-auto pt-4">
          <Button label="Continue" onPress={handleNext} className="w-full" />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
