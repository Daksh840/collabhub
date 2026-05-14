/**
 * Influencer Onboarding Step 5 — Content samples (upload 3-5 best posts).
 * Final step: completes onboarding and redirects to tabs.
 */

import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image, Alert, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { Button } from '@collab-hub/ui-components';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';
import { api } from '../../../src/services/api';
import { useAuthStore } from '../../../src/stores/authStore';

export default function InfluencerStep5() {
  const router = useRouter();
  const { updateProfile } = useAuthStore();
  const [images, setImages] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const pickImage = async () => {
    if (images.length >= 5) {
      Alert.alert('Limit reached', 'You can upload a maximum of 5 samples.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      selectionLimit: 5 - images.length,
      quality: 0.8,
    });

    if (!result.canceled && result.assets) {
      const newUris = result.assets.map((a) => a.uri);
      setImages((prev) => [...prev, ...newUris].slice(0, 5));
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const removeImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const handleComplete = async () => {
    if (images.length < 3) {
      Alert.alert('Upload more', 'Please upload at least 3 content samples.');
      return;
    }

    setIsSubmitting(true);
    try {
      // Upload images to Supabase Storage
      const { supabase } = await import('../../../src/config/supabase');
      const uploadedUrls: string[] = [];
      
      for (const uri of images) {
        const fileExt = uri.split('.').pop() || 'jpg';
        const fileName = `portfolio_${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;
        
        try {
          const response = await fetch(uri);
          const blob = await response.blob();
          
          await supabase.storage
            .from('portfolios')
            .upload(fileName, blob, { contentType: `image/${fileExt}` });
            
          const { data: publicUrlData } = supabase.storage
            .from('portfolios')
            .getPublicUrl(fileName);
            
          uploadedUrls.push(publicUrlData.publicUrl);
        } catch (e) {
          console.warn('Failed to upload image:', e);
        }
      }

      await api.patch('/users/me', { 
        onboarding_completed: true,
        preferences: { portfolio_images: uploadedUrls } 
      });
      updateProfile({ onboarding_completed: true });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace('/(tabs)' as any);
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.error || 'Failed to complete onboarding');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View className="flex-1 bg-surface">
      <ScrollView contentContainerStyle={{ padding: 24, paddingBottom: 120 }}>
        <Text className="text-2xl font-bold text-white mb-2">Show your best work</Text>
        <Text className="text-gray-400 mb-6">
          Upload 3-5 of your best posts so brands can see your style ({images.length}/5)
        </Text>

        {/* Image grid */}
        <View className="flex-row flex-wrap" style={{ gap: 12 }}>
          {images.map((uri, index) => (
            <TouchableOpacity
              key={index}
              className="relative"
              onPress={() => removeImage(index)}
              activeOpacity={0.8}
            >
              <Image
                source={{ uri }}
                className="rounded-2xl"
                style={{ width: 155, height: 155 }}
              />
              <View className="absolute top-2 right-2 bg-black/60 rounded-full w-6 h-6 items-center justify-center">
                <Text className="text-white text-xs">✕</Text>
              </View>
            </TouchableOpacity>
          ))}

          {images.length < 5 && (
            <TouchableOpacity
              className="bg-surface-light border-2 border-dashed border-gray-600 rounded-2xl items-center justify-center"
              style={{ width: 155, height: 155 }}
              onPress={pickImage}
              activeOpacity={0.7}
            >
              <Text className="text-3xl mb-1">+</Text>
              <Text className="text-gray-500 text-xs">Add photo</Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>

      <View className="absolute bottom-0 left-0 right-0 bg-surface border-t border-gray-800 px-6 py-4 flex-row space-x-3">
        <Button
          label="Back"
          variant="outline"
          onPress={() => router.back()}
          className="flex-1 mr-2"
        />
        {isSubmitting ? (
          <View className="flex-1 ml-2 items-center justify-center">
            <ActivityIndicator color="#534AB7" />
          </View>
        ) : (
          <Button
            label="Complete Setup 🎉"
            onPress={handleComplete}
            className="flex-1 ml-2"
            disabled={images.length < 3}
          />
        )}
      </View>
    </View>
  );
}
