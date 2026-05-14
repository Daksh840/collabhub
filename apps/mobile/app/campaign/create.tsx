import React, { useState } from 'react';
import { View, Text, ScrollView, TextInput, TouchableOpacity, ActivityIndicator, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { Card, Button, Badge } from '@collab-hub/ui-components';
import { useCreateCampaign, useGenerateCampaignBrief } from '../../src/hooks/useCampaigns';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { INDIA_CAMPAIGN_PLATFORMS, INDIA_NICHES, formatInr, formatInrRange } from '../../src/config/market';

const STEPS = ['Basics', 'Content', 'Target', 'Budget', 'AI Brief', 'Review'];

const GOALS = ['Brand Awareness', 'Sales', 'UGC', 'Engagement', 'Product Launch'];
const PLATFORMS = INDIA_CAMPAIGN_PLATFORMS.map((platform) => platform.label);
const NICHES = [...INDIA_NICHES];
const SIZES = ['Nano (1K-10K)', 'Micro (10K-50K)', 'Mid (50K-500K)', 'Macro (500K+)'];

export default function CreateCampaignScreen() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const { mutateAsync: createCampaign, isPending: isCreating } = useCreateCampaign();
  const { mutateAsync: generateBrief, isPending: isGenerating } = useGenerateCampaignBrief();

  // Form state (all steps)
  const [form, setForm] = useState({
    title: '',
    description: '',
    goals: [] as string[],
    platforms: [] as string[],
    content_types: [] as string[],
    deliverables: [''],
    dos_and_donts: [''],
    niche_targets: [] as string[],
    influencer_sizes: [] as string[],
    influencer_count: '5',
    target_countries: ['India'],
    audience_age_min: '18',
    audience_age_max: '45',
    budget_min: '',
    budget_max: '',
    campaign_start: '',
    campaign_end: '',
    application_deadline: '',
    ai_brief: '',
  });

  const updateForm = (key: string, value: any) => setForm(prev => ({ ...prev, [key]: value }));

  const toggleArrayItem = (key: string, item: string) => {
    const arr = (form as any)[key] as string[];
    if (arr.includes(item)) {
      updateForm(key, arr.filter(i => i !== item));
    } else {
      updateForm(key, [...arr, item]);
    }
  };

  const addListItem = (key: string) => {
    updateForm(key, [...(form as any)[key], '']);
  };

  const updateListItem = (key: string, index: number, value: string) => {
    const arr = [...(form as any)[key]];
    arr[index] = value;
    updateForm(key, arr);
  };

  const removeListItem = (key: string, index: number) => {
    const arr = [...(form as any)[key]];
    arr.splice(index, 1);
    updateForm(key, arr);
  };

  const nextStep = () => {
    if (step < STEPS.length - 1) setStep(step + 1);
  };
  const prevStep = () => {
    if (step > 0) setStep(step - 1);
  };

  const handleGenerateBrief = async () => {
    try {
      const result = await generateBrief({
        title: form.title,
        description: form.description,
        goals: form.goals,
        platforms: form.platforms,
        content_types: form.content_types,
        niche_targets: form.niche_targets,
        budget_min: Number(form.budget_min),
        budget_max: Number(form.budget_max),
        deliverables: form.deliverables.filter(d => d.trim()),
      });
      updateForm('ai_brief', result.brief);
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to generate brief');
    }
  };

  const handlePublish = async (asDraft: boolean) => {
    try {
      await createCampaign({
        title: form.title,
        description: form.ai_brief || form.description,
        goals: form.goals,
        platforms: form.platforms,
        content_types: form.content_types,
        niche_targets: form.niche_targets,
        target_countries: form.target_countries.filter(c => c.trim()),
        budget_min: Number(form.budget_min) || 0,
        budget_max: Number(form.budget_max) || 0,
        requirements: form.deliverables.filter(d => d.trim()),
        dos_and_donts: form.dos_and_donts.filter(d => d.trim()),
        application_deadline: form.application_deadline || undefined,
        campaign_start: form.campaign_start || undefined,
        campaign_end: form.campaign_end || undefined,
        status: asDraft ? 'draft' : 'active',
      });
      Alert.alert('Success', asDraft ? 'Campaign saved as draft!' : 'Campaign published!', [
        { text: 'OK', onPress: () => router.back() }
      ]);
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to create campaign');
    }
  };

  // ─── STEP RENDERERS ────────────────────────────────────────────

  const renderStep1 = () => (
    <View>
      <Text className="text-white font-bold text-xl mb-6">Campaign Basics</Text>

      <Text className="text-gray-400 font-semibold mb-2">Title *</Text>
      <TextInput
        placeholder="e.g. Summer Collection Launch"
        placeholderTextColor="#6b7280"
        value={form.title}
        onChangeText={v => updateForm('title', v)}
        className="bg-gray-900 border border-gray-700 rounded-xl h-14 px-4 text-white mb-6"
      />

      <Text className="text-gray-400 font-semibold mb-2">Description *</Text>
      <TextInput
        placeholder="Describe your campaign..."
        placeholderTextColor="#6b7280"
        value={form.description}
        onChangeText={v => updateForm('description', v)}
        multiline
        numberOfLines={4}
        className="bg-gray-900 border border-gray-700 rounded-xl p-4 text-white h-32 mb-6"
        textAlignVertical="top"
      />

      <Text className="text-gray-400 font-semibold mb-3">Goals</Text>
      <View className="flex-row flex-wrap mb-6">
        {GOALS.map(goal => (
          <TouchableOpacity
            key={goal}
            onPress={() => toggleArrayItem('goals', goal)}
            className={`px-4 py-2 rounded-full mr-3 mb-3 border ${
              form.goals.includes(goal) ? 'bg-primary-500/20 border-primary-500' : 'bg-transparent border-gray-700'
            }`}
          >
            <Text className={form.goals.includes(goal) ? 'text-primary-300' : 'text-gray-400'}>{goal}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text className="text-gray-400 font-semibold mb-3">Platform</Text>
      <View className="flex-row flex-wrap mb-6">
        {PLATFORMS.map(plat => (
          <TouchableOpacity
            key={plat}
            onPress={() => toggleArrayItem('platforms', plat)}
            className={`px-4 py-2 rounded-full mr-3 mb-3 border ${
              form.platforms.includes(plat) ? 'bg-primary-500/20 border-primary-500' : 'bg-transparent border-gray-700'
            }`}
          >
            <Text className={form.platforms.includes(plat) ? 'text-primary-300' : 'text-gray-400'}>{plat}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  const renderStep2 = () => (
    <View>
      <Text className="text-white font-bold text-xl mb-6">Content Requirements</Text>

      <Text className="text-gray-400 font-semibold mb-3">Content Types</Text>
      <View className="flex-row flex-wrap mb-6">
        {['Reels', 'Stories', 'Posts', 'Videos', 'Shorts', 'Live'].map(type => (
          <TouchableOpacity
            key={type}
            onPress={() => toggleArrayItem('content_types', type)}
            className={`px-4 py-2 rounded-full mr-3 mb-3 border ${
              form.content_types.includes(type) ? 'bg-primary-500/20 border-primary-500' : 'bg-transparent border-gray-700'
            }`}
          >
            <Text className={form.content_types.includes(type) ? 'text-primary-300' : 'text-gray-400'}>{type}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text className="text-gray-400 font-semibold mb-3">Deliverables</Text>
      {form.deliverables.map((d, idx) => (
        <View key={idx} className="flex-row items-center mb-3">
          <TextInput
            placeholder={`e.g. 2 Instagram Reels`}
            placeholderTextColor="#6b7280"
            value={d}
            onChangeText={v => updateListItem('deliverables', idx, v)}
            className="flex-1 bg-gray-900 border border-gray-700 rounded-xl h-12 px-4 text-white"
          />
          {form.deliverables.length > 1 && (
            <TouchableOpacity className="ml-2 p-2" onPress={() => removeListItem('deliverables', idx)}>
              <Ionicons name="close-circle" size={22} color="#ef4444" />
            </TouchableOpacity>
          )}
        </View>
      ))}
      <TouchableOpacity onPress={() => addListItem('deliverables')} className="flex-row items-center mt-2 mb-6">
        <Ionicons name="add-circle-outline" size={20} color="#a78bfa" />
        <Text className="text-primary-300 ml-2 font-semibold">Add deliverable</Text>
      </TouchableOpacity>

      <Text className="text-gray-400 font-semibold mb-3">Do's and Don'ts</Text>
      {form.dos_and_donts.map((d, idx) => (
        <View key={idx} className="flex-row items-center mb-3">
          <TextInput
            placeholder={`e.g. Don't mention competitors`}
            placeholderTextColor="#6b7280"
            value={d}
            onChangeText={v => updateListItem('dos_and_donts', idx, v)}
            className="flex-1 bg-gray-900 border border-gray-700 rounded-xl h-12 px-4 text-white"
          />
          {form.dos_and_donts.length > 1 && (
            <TouchableOpacity className="ml-2 p-2" onPress={() => removeListItem('dos_and_donts', idx)}>
              <Ionicons name="close-circle" size={22} color="#ef4444" />
            </TouchableOpacity>
          )}
        </View>
      ))}
      <TouchableOpacity onPress={() => addListItem('dos_and_donts')} className="flex-row items-center mt-2">
        <Ionicons name="add-circle-outline" size={20} color="#a78bfa" />
        <Text className="text-primary-300 ml-2 font-semibold">Add rule</Text>
      </TouchableOpacity>
    </View>
  );

  const renderStep3 = () => (
    <View>
      <Text className="text-white font-bold text-xl mb-6">Target Influencer Profile</Text>

      <Text className="text-gray-400 font-semibold mb-3">Niche</Text>
      <View className="flex-row flex-wrap mb-6">
        {NICHES.map(n => (
          <TouchableOpacity
            key={n}
            onPress={() => toggleArrayItem('niche_targets', n)}
            className={`px-4 py-2 rounded-full mr-3 mb-3 border ${
              form.niche_targets.includes(n) ? 'bg-primary-500/20 border-primary-500' : 'bg-transparent border-gray-700'
            }`}
          >
            <Text className={form.niche_targets.includes(n) ? 'text-primary-300' : 'text-gray-400'}>{n}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text className="text-gray-400 font-semibold mb-3">Influencer Size</Text>
      <View className="flex-row flex-wrap mb-6">
        {SIZES.map(s => (
          <TouchableOpacity
            key={s}
            onPress={() => toggleArrayItem('influencer_sizes', s)}
            className={`px-4 py-2 rounded-full mr-3 mb-3 border ${
              form.influencer_sizes.includes(s) ? 'bg-primary-500/20 border-primary-500' : 'bg-transparent border-gray-700'
            }`}
          >
            <Text className={form.influencer_sizes.includes(s) ? 'text-primary-300' : 'text-gray-400'}>{s}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text className="text-gray-400 font-semibold mb-2">Influencers Needed</Text>
      <TextInput
        placeholder="5"
        placeholderTextColor="#6b7280"
        keyboardType="numeric"
        value={form.influencer_count}
        onChangeText={v => updateForm('influencer_count', v)}
        className="bg-gray-900 border border-gray-700 rounded-xl h-14 px-4 text-white mb-6"
      />

      <Text className="text-gray-400 font-semibold mb-3">Target Countries</Text>
      {form.target_countries.map((c, idx) => (
        <View key={idx} className="flex-row items-center mb-3">
          <TextInput
            placeholder="e.g. India"
            placeholderTextColor="#6b7280"
            value={c}
            onChangeText={v => updateListItem('target_countries', idx, v)}
            className="flex-1 bg-gray-900 border border-gray-700 rounded-xl h-12 px-4 text-white"
          />
          {form.target_countries.length > 1 && (
            <TouchableOpacity className="ml-2 p-2" onPress={() => removeListItem('target_countries', idx)}>
              <Ionicons name="close-circle" size={22} color="#ef4444" />
            </TouchableOpacity>
          )}
        </View>
      ))}
      <TouchableOpacity onPress={() => addListItem('target_countries')} className="flex-row items-center mt-2">
        <Ionicons name="add-circle-outline" size={20} color="#a78bfa" />
        <Text className="text-primary-300 ml-2 font-semibold">Add country</Text>
      </TouchableOpacity>
    </View>
  );

  const renderStep4 = () => {
    const estTotal = (Number(form.budget_max) || 0) * (Number(form.influencer_count) || 1);
    return (
      <View>
        <Text className="text-white font-bold text-xl mb-6">Budget & Timeline</Text>

        <Text className="text-gray-400 font-semibold mb-3">Budget per Creator (INR)</Text>
        <View className="flex-row items-center space-x-4 mb-4">
          <TextInput
            placeholder="Min"
            placeholderTextColor="#6b7280"
            keyboardType="numeric"
            value={form.budget_min}
            onChangeText={v => updateForm('budget_min', v)}
            className="flex-1 bg-gray-900 border border-gray-700 rounded-xl h-14 px-4 text-white"
          />
          <Text className="text-gray-500 font-bold">-</Text>
          <TextInput
            placeholder="Max"
            placeholderTextColor="#6b7280"
            keyboardType="numeric"
            value={form.budget_max}
            onChangeText={v => updateForm('budget_max', v)}
            className="flex-1 bg-gray-900 border border-gray-700 rounded-xl h-14 px-4 text-white"
          />
        </View>

        <Card variant="outline" className="mb-6 border-primary-500/20 bg-primary-500/5">
          <View className="flex-row justify-between items-center">
            <Text className="text-gray-400 font-semibold">Estimated Total Budget</Text>
            <Text className="text-white font-bold text-xl">{formatInr(estTotal)}</Text>
          </View>
          <Text className="text-gray-500 text-xs mt-1">
            Based on {formatInr(Number(form.budget_max) || 0)}/creator x {form.influencer_count || 1} creators
          </Text>
        </Card>

        <Text className="text-gray-400 font-semibold mb-2">Campaign Start Date</Text>
        <TextInput
          placeholder="YYYY-MM-DD"
          placeholderTextColor="#6b7280"
          value={form.campaign_start}
          onChangeText={v => updateForm('campaign_start', v)}
          className="bg-gray-900 border border-gray-700 rounded-xl h-14 px-4 text-white mb-4"
        />

        <Text className="text-gray-400 font-semibold mb-2">Campaign End Date</Text>
        <TextInput
          placeholder="YYYY-MM-DD"
          placeholderTextColor="#6b7280"
          value={form.campaign_end}
          onChangeText={v => updateForm('campaign_end', v)}
          className="bg-gray-900 border border-gray-700 rounded-xl h-14 px-4 text-white mb-4"
        />

        <Text className="text-gray-400 font-semibold mb-2">Application Deadline</Text>
        <TextInput
          placeholder="YYYY-MM-DD"
          placeholderTextColor="#6b7280"
          value={form.application_deadline}
          onChangeText={v => updateForm('application_deadline', v)}
          className="bg-gray-900 border border-gray-700 rounded-xl h-14 px-4 text-white"
        />
      </View>
    );
  };

  const renderStep5 = () => (
    <View>
      <Text className="text-white font-bold text-xl mb-2">AI Campaign Brief</Text>
      <Text className="text-gray-400 text-sm mb-6">
        Let AI generate a compelling campaign brief based on your inputs. You can edit it afterward.
      </Text>

      {!form.ai_brief ? (
        <View className="items-center py-12">
          <View className="w-20 h-20 bg-primary-500/20 rounded-full items-center justify-center mb-6">
            <Ionicons name="sparkles" size={36} color="#a78bfa" />
          </View>
          <Text className="text-gray-400 text-center mb-6 px-4">
            Click below to generate an AI-powered campaign brief that will attract the best influencers to your campaign.
          </Text>
          <Button
            label={isGenerating ? 'Generating...' : 'Generate AI Brief'}
            variant="primary"
            onPress={handleGenerateBrief}
            disabled={isGenerating}
          />
        </View>
      ) : (
        <View>
          <TextInput
            value={form.ai_brief}
            onChangeText={v => updateForm('ai_brief', v)}
            multiline
            numberOfLines={12}
            className="bg-gray-900 border border-gray-700 rounded-xl p-4 text-white min-h-[250px] mb-4"
            textAlignVertical="top"
          />
          <View className="flex-row space-x-3">
            <Button
              label="Regenerate"
              variant="outline"
              className="flex-1"
              onPress={handleGenerateBrief}
              disabled={isGenerating}
            />
            <Button
              label="Clear"
              variant="outline"
              className="flex-1"
              onPress={() => updateForm('ai_brief', '')}
            />
          </View>
        </View>
      )}
    </View>
  );

  const renderStep6 = () => (
    <View>
      <Text className="text-white font-bold text-xl mb-6">Review & Publish</Text>

      <Card variant="outline" className="mb-4">
        <Text className="text-gray-400 text-xs font-bold tracking-wider uppercase mb-1">Title</Text>
        <Text className="text-white font-bold text-lg">{form.title || '—'}</Text>
      </Card>

      <Card variant="outline" className="mb-4">
        <Text className="text-gray-400 text-xs font-bold tracking-wider uppercase mb-1">Description</Text>
        <Text className="text-white text-sm" numberOfLines={5}>{form.ai_brief || form.description || '—'}</Text>
      </Card>

      <View className="flex-row space-x-3 mb-4">
        <Card variant="outline" className="flex-1">
          <Text className="text-gray-400 text-xs font-bold">Platforms</Text>
          <Text className="text-white font-bold mt-1">{form.platforms.join(', ') || '—'}</Text>
        </Card>
        <Card variant="outline" className="flex-1">
          <Text className="text-gray-400 text-xs font-bold">Budget</Text>
          <Text className="text-white font-bold mt-1">
            {formatInrRange(Number(form.budget_min) || 0, Number(form.budget_max) || 0)}
          </Text>
        </Card>
      </View>

      <View className="flex-row space-x-3 mb-4">
        <Card variant="outline" className="flex-1">
          <Text className="text-gray-400 text-xs font-bold">Niches</Text>
          <Text className="text-white font-bold mt-1">{form.niche_targets.join(', ') || '—'}</Text>
        </Card>
        <Card variant="outline" className="flex-1">
          <Text className="text-gray-400 text-xs font-bold">Goals</Text>
          <Text className="text-white font-bold mt-1">{form.goals.join(', ') || '—'}</Text>
        </Card>
      </View>

      <Card variant="outline" className="mb-6">
        <Text className="text-gray-400 text-xs font-bold">Deliverables</Text>
        <Text className="text-white mt-1">{form.deliverables.filter(d => d.trim()).join(' · ') || '—'}</Text>
      </Card>

      <View className="flex-row space-x-4">
        <Button
          label={isCreating ? 'Saving...' : 'Save as Draft'}
          variant="outline"
          className="flex-1"
          onPress={() => handlePublish(true)}
          disabled={isCreating}
        />
        <Button
          label={isCreating ? 'Publishing...' : 'Publish'}
          variant="primary"
          className="flex-1"
          onPress={() => handlePublish(false)}
          disabled={isCreating}
        />
      </View>
    </View>
  );

  const stepRenderers = [renderStep1, renderStep2, renderStep3, renderStep4, renderStep5, renderStep6];

  return (
    <SafeAreaView className="flex-1 bg-surface" edges={['top']}>
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        {/* Header */}
        <View className="px-6 pt-4 pb-4 flex-row items-center border-b border-white/5">
          <TouchableOpacity onPress={() => router.back()} className="mr-4">
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          <View className="flex-1">
            <Text className="text-white font-bold text-lg">New Campaign</Text>
            <Text className="text-gray-400 text-xs">Step {step + 1} of {STEPS.length} · {STEPS[step]}</Text>
          </View>
        </View>

        {/* Progress bar */}
        <View className="px-6 pt-4 flex-row space-x-2 mb-4">
          {STEPS.map((_, idx) => (
            <View
              key={idx}
              className={`flex-1 h-1 rounded-full ${
                idx <= step ? 'bg-primary-500' : 'bg-gray-800'
              }`}
            />
          ))}
        </View>

        {/* Step content */}
        <ScrollView className="flex-1 px-6" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 120 }}>
          {stepRenderers[step]?.()}
        </ScrollView>

        {/* Navigation buttons */}
        <View className="px-6 py-4 border-t border-white/5 flex-row space-x-4">
          {step > 0 && (
            <Button label="Back" variant="outline" className="flex-1" onPress={prevStep} />
          )}
          {step < STEPS.length - 1 && (
            <Button label="Next" variant="primary" className="flex-1" onPress={nextStep} />
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
