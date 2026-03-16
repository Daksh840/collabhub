import React from 'react';
import { View, Text } from 'react-native';

export interface BadgeProps {
  label: string;
  variant?: 'default' | 'success' | 'warning' | 'error' | 'info';
  className?: string;
}

/**
 * Badge / chip component for status indicators and category tags.
 */
export const Badge: React.FC<BadgeProps> = ({
  label,
  variant = 'default',
  className = '',
}) => {
  const variantClasses: Record<string, string> = {
    default: 'bg-gray-700',
    success: 'bg-emerald-600',
    warning: 'bg-amber-600',
    error: 'bg-red-600',
    info: 'bg-blue-600',
  };

  return (
    <View className={`rounded-full px-3 py-1 ${variantClasses[variant]} ${className}`}>
      <Text className="text-xs font-medium text-white">{label}</Text>
    </View>
  );
};
