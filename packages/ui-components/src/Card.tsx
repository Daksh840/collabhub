import React from 'react';
import { View, type ViewProps } from 'react-native';

export interface CardProps extends ViewProps {
  variant?: 'default' | 'elevated' | 'outlined';
}

/**
 * Card container component with visual variants.
 */
export const Card: React.FC<CardProps> = ({
  variant = 'default',
  className = '',
  children,
  ...props
}) => {
  const variantClasses: Record<string, string> = {
    default: 'bg-gray-900 rounded-2xl p-4',
    elevated: 'bg-gray-900 rounded-2xl p-4 shadow-lg shadow-black/25',
    outlined: 'bg-transparent border border-gray-700 rounded-2xl p-4',
  };

  return (
    <View className={`${variantClasses[variant]} ${className}`} {...props}>
      {children}
    </View>
  );
};
