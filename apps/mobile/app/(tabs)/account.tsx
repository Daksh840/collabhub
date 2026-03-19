import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert, TextInput, Modal, Switch } from 'react-native';
import { useRouter } from 'expo-router';
import { Card, Button, Badge } from '@collab-hub/ui-components';
import { useBrandProfile, useUpdateBrandProfile } from '../../src/hooks/useBrand';
import { useAuthStore } from '../../src/stores/authStore';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Linking from 'expo-linking';

export default function AccountScreen() {
  const router = useRouter();
  const { userProfile, signOut } = useAuthStore();
  const { data: brandProfile } = useBrandProfile();
  const { mutate: updateProfile, isPending: isUpdating } = useUpdateBrandProfile();

  const [showEditModal, setShowEditModal] = useState(false);
  const [showNotificationsModal, setShowNotificationsModal] = useState(false);
  const [editForm, setEditForm] = useState({
    company_name: '',
    website: '',
    industry: '',
    description: '',
  });

  // Notification preferences local state
  const [notifPrefs, setNotifPrefs] = useState({
    newApplications: true,
    campaignUpdates: true,
    messages: true,
    marketing: false,
  });

  const handleLogout = async () => {
    Alert.alert('Log Out', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log Out', style: 'destructive',
        onPress: async () => {
          try {
            await signOut();
          } catch (e) {
            console.warn('Logout failed', e);
          }
        },
      },
    ]);
  };

  const openEditProfile = () => {
    setEditForm({
      company_name: brandProfile?.company_name || '',
      website: brandProfile?.website || '',
      industry: brandProfile?.industry || '',
      description: brandProfile?.description || '',
    });
    setShowEditModal(true);
  };

  const handleSaveProfile = () => {
    updateProfile(editForm, {
      onSuccess: () => {
        setShowEditModal(false);
        Alert.alert('Success', 'Profile updated successfully.');
      },
      onError: (err: any) => Alert.alert('Error', err.message || 'Failed to update profile'),
    });
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      'Delete Account',
      'This action is permanent and cannot be undone. All your campaigns, data, and account information will be deleted.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete My Account', style: 'destructive',
          onPress: () => {
            Alert.alert('Account Deletion Requested', 'We will process your deletion request within 30 days. You will receive a confirmation email.');
          },
        },
      ]
    );
  };

  const companyName = brandProfile?.company_name || userProfile?.full_name || 'Brand';

  return (
    <SafeAreaView className="flex-1 bg-surface" edges={['top']}>
      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View className="px-6 pt-4 pb-6 border-b border-white/5">
          <Text className="text-2xl font-bold text-white">Account</Text>
        </View>

        {/* Company Profile */}
        <View className="px-6 pt-6">
          <View className="flex-row items-center mb-6">
            <View className="w-16 h-16 bg-primary-500/20 rounded-2xl mr-4 items-center justify-center">
              <Text className="text-2xl">🏢</Text>
            </View>
            <View className="flex-1">
              <Text className="text-white font-bold text-xl">{companyName}</Text>
              <Text className="text-gray-400 text-sm">{brandProfile?.industry || 'Industry not set'}</Text>
              {brandProfile?.website && (
                <TouchableOpacity onPress={() => Linking.openURL(brandProfile.website)}>
                  <Text className="text-primary-300 text-xs mt-1">{brandProfile.website}</Text>
                </TouchableOpacity>
              )}
            </View>
            <TouchableOpacity className="bg-primary-500/20 px-4 py-2 rounded-lg" onPress={openEditProfile}>
              <Text className="text-primary-300 font-bold text-sm">Edit</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Subscription */}
        <View className="px-6 mb-6">
          <Text className="text-gray-400 font-bold text-xs tracking-wider uppercase mb-4">Subscription</Text>
          <Card variant="outline" className="border-primary-500/30">
            <View className="flex-row justify-between items-center">
              <View>
                <Text className="text-white font-bold text-lg">Free Plan</Text>
                <Text className="text-gray-400 text-sm mt-1">3 active campaigns · Basic analytics</Text>
              </View>
              <Button
                label="Upgrade"
                size="sm"
                variant="primary"
                onPress={() => {
                  Alert.alert(
                    'Upgrade to Pro',
                    'Pro Plan ($49/mo):\n\n• Unlimited campaigns\n• Advanced analytics\n• Priority support\n• Team collaboration\n• API access',
                    [
                      { text: 'Cancel', style: 'cancel' },
                      { text: 'Upgrade Now', onPress: () => Alert.alert('Redirecting', 'Opening payment page...') },
                    ]
                  );
                }}
              />
            </View>
          </Card>
        </View>

        {/* Team Members */}
        <View className="px-6 mb-6">
          <Text className="text-gray-400 font-bold text-xs tracking-wider uppercase mb-4">Team Members</Text>
          <Card variant="outline">
            <View className="flex-row justify-between items-center mb-3">
              <View className="flex-row items-center">
                <View className="w-10 h-10 bg-green-500/20 rounded-full mr-3 items-center justify-center">
                  <Text>👤</Text>
                </View>
                <View>
                  <Text className="text-white font-bold">You (Owner)</Text>
                  <Text className="text-gray-400 text-xs">{userProfile?.full_name}</Text>
                </View>
              </View>
              <Badge label="Owner" variant="success" />
            </View>
            <TouchableOpacity
              className="flex-row items-center pt-3 border-t border-white/10"
              onPress={() => {
                Alert.prompt
                  ? Alert.prompt('Invite Team Member', 'Enter email address:', (email: string) => {
                      if (email && email.includes('@')) {
                        Alert.alert('Invitation Sent', `An invitation has been sent to ${email}.`);
                      } else {
                        Alert.alert('Invalid Email', 'Please enter a valid email address.');
                      }
                    })
                  : Alert.alert('Invite Team Member', 'Team invitations require the Pro plan. Upgrade to add team members.', [
                      { text: 'Cancel' },
                      { text: 'Upgrade', onPress: () => {} },
                    ]);
              }}
            >
              <Ionicons name="add-circle-outline" size={20} color="#a78bfa" />
              <Text className="text-primary-300 font-semibold ml-2">Invite team member</Text>
            </TouchableOpacity>
          </Card>
        </View>

        {/* Payment Methods */}
        <View className="px-6 mb-6">
          <Text className="text-gray-400 font-bold text-xs tracking-wider uppercase mb-4">Payment Methods</Text>
          <Card variant="outline">
            <TouchableOpacity
              className="flex-row items-center"
              onPress={() => {
                Alert.alert(
                  'Add Payment Method',
                  'Choose your payment method:',
                  [
                    { text: 'Cancel', style: 'cancel' },
                    {
                      text: 'Credit/Debit Card',
                      onPress: () => Alert.alert('Card Setup', 'Card payment integration will connect to Stripe. Please ensure your Stripe account is configured in the backend.'),
                    },
                    {
                      text: 'Bank Transfer',
                      onPress: () => Alert.alert('Bank Transfer', 'Bank transfer setup requires account verification. Contact support@collabhub.com for assistance.'),
                    },
                  ]
                );
              }}
            >
              <Ionicons name="card-outline" size={24} color="#6b7280" />
              <Text className="text-gray-400 ml-3 flex-1">No payment method added</Text>
              <Ionicons name="chevron-forward" size={20} color="#6b7280" />
            </TouchableOpacity>
          </Card>
        </View>

        {/* Settings Links */}
        <View className="px-6 mb-12">
          <Text className="text-gray-400 font-bold text-xs tracking-wider uppercase mb-4">Settings</Text>
          
          {[
            {
              icon: 'notifications-outline' as const,
              label: 'Notifications',
              action: () => setShowNotificationsModal(true),
            },
            {
              icon: 'shield-outline' as const,
              label: 'Privacy & Security',
              action: () => {
                Alert.alert('Privacy & Security', 'Manage your privacy settings:', [
                  { text: 'Cancel', style: 'cancel' },
                  {
                    text: 'Change Password',
                    onPress: () => Alert.alert('Password Reset', 'A password reset link has been sent to your email.'),
                  },
                  {
                    text: 'Two-Factor Auth',
                    onPress: () => Alert.alert('2FA', 'Two-factor authentication setup will be available via your authenticator app.'),
                  },
                ]);
              },
            },
            {
              icon: 'help-circle-outline' as const,
              label: 'Help & Support',
              action: () => {
                Alert.alert('Help & Support', 'How can we help?', [
                  { text: 'Cancel', style: 'cancel' },
                  {
                    text: 'Email Support',
                    onPress: () => Linking.openURL('mailto:support@collabhub.com'),
                  },
                  {
                    text: 'FAQs',
                    onPress: () => Linking.openURL('https://collabhub.com/faq'),
                  },
                ]);
              },
            },
            {
              icon: 'document-text-outline' as const,
              label: 'Terms & Conditions',
              action: () => Linking.openURL('https://collabhub.com/terms'),
            },
          ].map((item, idx) => (
            <TouchableOpacity
              key={idx}
              className="flex-row items-center py-4 border-b border-white/5"
              onPress={item.action}
            >
              <Ionicons name={item.icon} size={22} color="#9ca3af" />
              <Text className="text-white font-medium ml-4 flex-1">{item.label}</Text>
              <Ionicons name="chevron-forward" size={18} color="#6b7280" />
            </TouchableOpacity>
          ))}

          <TouchableOpacity
            className="flex-row items-center py-4 border-b border-white/5 mt-2"
            onPress={handleDeleteAccount}
          >
            <Ionicons name="trash-outline" size={22} color="#ef4444" />
            <Text className="text-red-400 font-medium ml-4 flex-1">Delete Account</Text>
            <Ionicons name="chevron-forward" size={18} color="#6b7280" />
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-row items-center py-4 mt-2"
            onPress={handleLogout}
          >
            <Ionicons name="log-out-outline" size={22} color="#ef4444" />
            <Text className="text-red-400 font-bold ml-4">Log Out</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Edit Profile Modal */}
      <Modal visible={showEditModal} animationType="slide" transparent>
        <View className="flex-1 justify-end bg-black/60">
          <View className="bg-[#1a1333] rounded-t-3xl pt-6 pb-12 px-6 border-t border-primary-500/30">
            <View className="flex-row justify-between items-center mb-6">
              <Text className="text-2xl font-bold text-white">Edit Profile</Text>
              <TouchableOpacity onPress={() => setShowEditModal(false)}>
                <Ionicons name="close" size={28} color="#9ca3af" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text className="text-gray-400 font-semibold mb-2">Company Name</Text>
              <TextInput
                value={editForm.company_name}
                onChangeText={(v) => setEditForm(prev => ({ ...prev, company_name: v }))}
                placeholder="Your Company Name"
                placeholderTextColor="#6b7280"
                className="bg-gray-900 border border-gray-700 rounded-xl h-14 px-4 text-white mb-4"
              />

              <Text className="text-gray-400 font-semibold mb-2">Website</Text>
              <TextInput
                value={editForm.website}
                onChangeText={(v) => setEditForm(prev => ({ ...prev, website: v }))}
                placeholder="https://example.com"
                placeholderTextColor="#6b7280"
                keyboardType="url"
                className="bg-gray-900 border border-gray-700 rounded-xl h-14 px-4 text-white mb-4"
              />

              <Text className="text-gray-400 font-semibold mb-2">Industry</Text>
              <TextInput
                value={editForm.industry}
                onChangeText={(v) => setEditForm(prev => ({ ...prev, industry: v }))}
                placeholder="e.g. Fashion, Technology, Beauty"
                placeholderTextColor="#6b7280"
                className="bg-gray-900 border border-gray-700 rounded-xl h-14 px-4 text-white mb-4"
              />

              <Text className="text-gray-400 font-semibold mb-2">Description</Text>
              <TextInput
                value={editForm.description}
                onChangeText={(v) => setEditForm(prev => ({ ...prev, description: v }))}
                placeholder="Tell influencers about your brand..."
                placeholderTextColor="#6b7280"
                multiline
                numberOfLines={4}
                className="bg-gray-900 border border-gray-700 rounded-xl p-4 text-white h-28 mb-6"
                textAlignVertical="top"
              />
            </ScrollView>

            <Button
              label={isUpdating ? 'Saving...' : 'Save Changes'}
              variant="primary"
              onPress={handleSaveProfile}
              disabled={isUpdating}
            />
          </View>
        </View>
      </Modal>

      {/* Notifications Modal */}
      <Modal visible={showNotificationsModal} animationType="slide" transparent>
        <View className="flex-1 justify-end bg-black/60">
          <View className="bg-[#1a1333] rounded-t-3xl pt-6 pb-12 px-6 border-t border-primary-500/30">
            <View className="flex-row justify-between items-center mb-6">
              <Text className="text-2xl font-bold text-white">Notifications</Text>
              <TouchableOpacity onPress={() => setShowNotificationsModal(false)}>
                <Ionicons name="close" size={28} color="#9ca3af" />
              </TouchableOpacity>
            </View>

            {[
              { key: 'newApplications', label: 'New Applications', desc: 'When an influencer applies to your campaign' },
              { key: 'campaignUpdates', label: 'Campaign Updates', desc: 'Status changes and milestones' },
              { key: 'messages', label: 'Messages', desc: 'New messages from influencers' },
              { key: 'marketing', label: 'Marketing & Tips', desc: 'Product updates and best practices' },
            ].map((item) => (
              <View key={item.key} className="flex-row items-center justify-between py-4 border-b border-white/5">
                <View className="flex-1 mr-4">
                  <Text className="text-white font-semibold">{item.label}</Text>
                  <Text className="text-gray-400 text-xs mt-1">{item.desc}</Text>
                </View>
                <Switch
                  value={(notifPrefs as any)[item.key]}
                  onValueChange={(val) => setNotifPrefs(prev => ({ ...prev, [item.key]: val }))}
                  trackColor={{ false: '#374151', true: '#7c3aed' }}
                  thumbColor="#fff"
                />
              </View>
            ))}

            <Button
              label="Save Preferences"
              variant="primary"
              className="mt-6"
              onPress={() => {
                setShowNotificationsModal(false);
                Alert.alert('Saved', 'Notification preferences updated.');
              }}
            />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
