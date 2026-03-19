/**
 * Tab layout — main app navigation with bottom tabs.
 * Conditionally renders tabs based on user role (influencer vs brand).
 */

import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../../src/stores/authStore';

type TabIconProps = {
  color: string;
  size: number;
};

export default function TabLayout() {
  const role = useAuthStore((s) => s.role);
  const isBrand = role === 'brand';

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#7c3aed',
        tabBarInactiveTintColor: '#6b7280',
        tabBarStyle: {
          backgroundColor: '#0f0a1e',
          borderTopColor: '#1a1333',
          borderTopWidth: 1,
          paddingBottom: 8,
          paddingTop: 8,
          height: 65,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color, size }: TabIconProps) => (
            <Ionicons name="home" size={size} color={color} />
          ),
        }}
      />

      {/* Brand: Campaigns tab | Influencer: Discover tab */}
      <Tabs.Screen
        name="campaigns"
        options={{
          title: 'Campaigns',
          tabBarIcon: ({ color, size }: TabIconProps) => (
            <Ionicons name="megaphone" size={size} color={color} />
          ),
          href: isBrand ? '/(tabs)/campaigns' : null,
        }}
      />
      <Tabs.Screen
        name="discover"
        options={{
          title: 'Discover',
          tabBarIcon: ({ color, size }: TabIconProps) => (
            <Ionicons name="search" size={size} color={color} />
          ),
          href: !isBrand ? '/(tabs)/discover' : null,
        }}
      />

      {/* Brand: Discover Influencers | Influencer: Applications */}
      <Tabs.Screen
        name="discover-influencers"
        options={{
          title: 'Discover',
          tabBarIcon: ({ color, size }: TabIconProps) => (
            <Ionicons name="people" size={size} color={color} />
          ),
          href: isBrand ? '/(tabs)/discover-influencers' : null,
        }}
      />
      <Tabs.Screen
        name="applications"
        options={{
          title: 'Applications',
          tabBarIcon: ({ color, size }: TabIconProps) => (
            <Ionicons name="document-text" size={size} color={color} />
          ),
          href: !isBrand ? '/(tabs)/applications' : null,
        }}
      />

      <Tabs.Screen
        name="../(app)/messages/index"
        options={{
          title: 'Messages',
          tabBarIcon: ({ color, size }: TabIconProps) => (
            <Ionicons name="chatbubbles" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="../(app)/notifications/index"
        options={{
          title: 'Alerts',
          tabBarIcon: ({ color, size }: TabIconProps) => (
            <Ionicons name="notifications" size={size} color={color} />
          ),
        }}
      />

      {/* Brand: Account | Influencer: Profile */}
      <Tabs.Screen
        name="account"
        options={{
          title: 'Account',
          tabBarIcon: ({ color, size }: TabIconProps) => (
            <Ionicons name="settings" size={size} color={color} />
          ),
          href: isBrand ? '/(tabs)/account' : null,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color, size }: TabIconProps) => (
            <Ionicons name="person" size={size} color={color} />
          ),
          href: !isBrand ? '/(tabs)/profile' : null,
        }}
      />

      {/* Hidden: brand-home is rendered inside index.tsx, not its own tab */}
      <Tabs.Screen
        name="brand-home"
        options={{
          href: null,
        }}
      />
    </Tabs>
  );
}
