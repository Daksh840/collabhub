import React from 'react';
import { View, Text, ViewProps } from 'react-native';

export interface BadgeProps extends ViewProps {
  label: string;
  variant?: 'primary' | 'success' | 'warning' | 'danger' | 'neutral';
  size?: 'sm' | 'md';
}

export function Badge({
  label,
  variant = 'neutral',
  size = 'sm',
  className = '',
  ...props
}: BadgeProps) {
  const variantClasses = {
    primary: 'bg-primary/20 border border-primary/30',
    success: 'bg-green-500/20 border border-green-500/30',
    warning: 'bg-amber-500/20 border border-amber-500/30',
    danger: 'bg-red-500/20 border border-red-500/30',
    neutral: 'bg-gray-800 border border-gray-700',
  };

  const textVariantClasses = {
    primary: 'text-primary-light',
    success: 'text-green-400',
    warning: 'text-amber-400',
    danger: 'text-red-400',
    neutral: 'text-gray-300',
  };

  const sizeClasses = {
    sm: 'px-2 py-0.5 rounded-md',
    md: 'px-3 py-1 rounded-lg',
  };

  const textSizeClasses = {
    sm: 'text-[10px] font-bold uppercase tracking-wider',
    md: 'text-xs font-bold uppercase tracking-wider',
  };

  return (
    <View 
      className={`items-center justify-center ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
      {...props}
    >
      <Text className={`${textVariantClasses[variant]} ${textSizeClasses[size]}`}>
        {label}
      </Text>
    </View>
  );
}
