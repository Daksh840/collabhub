/**
 * Brand Onboarding Step 1 — Company info + logo upload.
 */

import React, { useState } from 'react';
import { View, Text, KeyboardAvoidingView, Platform, ScrollView, TouchableOpacity, Image } from 'react-native';
import { useRouter } from 'expo-router';
import { Button, Input } from '@collab-hub/ui-components';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';

export default function BrandStep1() {
  const router = useRouter();
  const [companyName, setCompanyName] = useState('');
  const [website, setWebsite] = useState('');
  const [description, setDescription] = useState('');
  const [logoUri, setLogoUri] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const pickLogo = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      setLogoUri(result.assets[0].uri);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const handleNext = () => {
    const newErrors: Record<string, string> = {};
    if (!companyName.trim()) newErrors.companyName = 'Company name is required';
    if (!description.trim()) newErrors.description = 'Please describe your company';
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push('/(onboarding)/brand/step2');
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      className="flex-1 bg-surface"
    >
      <ScrollView contentContainerStyle={{ flexGrow: 1, padding: 24 }}>
        <Text className="text-2xl font-bold text-white mb-2">Company details</Text>
        <Text className="text-gray-400 mb-8">Tell creators about your brand</Text>

        {/* Logo */}
        <TouchableOpacity className="self-center mb-8" onPress={pickLogo} activeOpacity={0.8}>
          <View className="w-24 h-24 rounded-2xl bg-surface-light border-2 border-dashed border-gray-600 items-center justify-center overflow-hidden">
            {logoUri ? (
              <Image source={{ uri: logoUri }} className="w-full h-full" />
            ) : (
              <View className="items-center">
                <Text className="text-2xl mb-1">🏢</Text>
                <Text className="text-gray-500 text-xs">Add logo</Text>
              </View>
            )}
          </View>
        </TouchableOpacity>

        <View className="mb-4">
          <Input
            label="Company Name"
            placeholder="Acme Inc."
            value={companyName}
            onChangeText={(t: string) => { setCompanyName(t); setErrors((e) => ({ ...e, companyName: '' })); }}
            error={errors.companyName}
          />
        </View>

        <View className="mb-4">
          <Input
            label="Website (optional)"
            placeholder="https://yourcompany.com"
            value={website}
            onChangeText={setWebsite}
            keyboardType="url"
            autoCapitalize="none"
          />
        </View>

        <View className="mb-6">
          <Input
            label="About your company"
            placeholder="What does your brand do?"
            value={description}
            onChangeText={(t: string) => { setDescription(t); setErrors((e) => ({ ...e, description: '' })); }}
            multiline
            numberOfLines={3}
            error={errors.description}
          />
        </View>

        <View className="mt-auto pt-4">
          <Button label="Continue" onPress={handleNext} className="w-full" />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
