import React from 'react';
import { Image, View, Text, type ImageSourcePropType } from 'react-native';

export interface AvatarProps {
  source?: ImageSourcePropType | null;
  fallbackInitials?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

/**
 * Avatar component with image source and fallback initials.
 */
export const Avatar: React.FC<AvatarProps> = ({
  source,
  fallbackInitials = '?',
  size = 'md',
  className = '',
}) => {
  const sizeClasses: Record<string, string> = {
    sm: 'h-8 w-8',
    md: 'h-12 w-12',
    lg: 'h-16 w-16',
    xl: 'h-24 w-24',
  };

  const textSizeClasses: Record<string, string> = {
    sm: 'text-xs',
    md: 'text-sm',
    lg: 'text-lg',
    xl: 'text-2xl',
  };

  if (source) {
    return (
      <Image
        source={source}
        className={`${sizeClasses[size]} rounded-full ${className}`}
        resizeMode="cover"
      />
    );
  }

  return (
    <View
      className={`${sizeClasses[size]} items-center justify-center rounded-full bg-violet-600 ${className}`}
    >
      <Text className={`${textSizeClasses[size]} font-bold text-white`}>
        {fallbackInitials.slice(0, 2).toUpperCase()}
      </Text>
    </View>
  );
};
