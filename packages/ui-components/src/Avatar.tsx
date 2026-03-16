import React from 'react';
import { View, Text, Image, ImageSourcePropType } from 'react-native';

export interface AvatarProps {
  src?: ImageSourcePropType | string;
  fallback: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  border?: boolean;
}

export function Avatar({
  src,
  fallback,
  size = 'md',
  className = '',
  border = false,
}: AvatarProps) {
  const sizeClasses = {
    sm: 'w-8 h-8 rounded-full',
    md: 'w-12 h-12 rounded-full',
    lg: 'w-16 h-16 rounded-full',
    xl: 'w-24 h-24 rounded-full',
  };

  const textClasses = {
    sm: 'text-xs font-bold',
    md: 'text-base font-bold',
    lg: 'text-xl font-bold',
    xl: 'text-3xl font-bold',
  };

  const borderClass = border ? 'border-2 border-surface' : '';

  // Get first max 2 letters from fallback
  const initials = fallback
    .split(' ')
    .map(n => n[0])
    .join('')
    .substring(0, 2)
    .toUpperCase();

  const source = typeof src === 'string' ? { uri: src } : src;

  return (
    <View 
      className={`items-center justify-center bg-gray-800 overflow-hidden ${sizeClasses[size]} ${borderClass} ${className}`}
    >
      {src ? (
        <Image 
          source={source as any}
          className="w-full h-full"
          resizeMode="cover"
        />
      ) : (
        <Text className={`${textClasses[size]} text-gray-300`}>{initials}</Text>
      )}
    </View>
  );
}
