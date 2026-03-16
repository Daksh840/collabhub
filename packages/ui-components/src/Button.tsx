import React from 'react';
import { TouchableOpacity, Text, ActivityIndicator, type TouchableOpacityProps } from 'react-native';

export interface ButtonProps extends TouchableOpacityProps {
  title: string;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  isDisabled?: boolean;
}

/**
 * Primary button component with variant and size support.
 * Styled via NativeWind classes.
 */
export const Button: React.FC<ButtonProps> = ({
  title,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  isDisabled = false,
  className = '',
  ...props
}) => {
  const baseClasses = 'items-center justify-center rounded-xl';

  const variantClasses: Record<string, string> = {
    primary: 'bg-violet-600 active:bg-violet-700',
    secondary: 'bg-gray-800 active:bg-gray-900',
    outline: 'border-2 border-violet-600 bg-transparent',
    ghost: 'bg-transparent',
  };

  const sizeClasses: Record<string, string> = {
    sm: 'px-4 py-2',
    md: 'px-6 py-3',
    lg: 'px-8 py-4',
  };

  const textVariantClasses: Record<string, string> = {
    primary: 'text-white font-semibold',
    secondary: 'text-white font-semibold',
    outline: 'text-violet-600 font-semibold',
    ghost: 'text-violet-600 font-medium',
  };

  const textSizeClasses: Record<string, string> = {
    sm: 'text-sm',
    md: 'text-base',
    lg: 'text-lg',
  };

  return (
    <TouchableOpacity
      className={`${baseClasses} ${variantClasses[variant]} ${sizeClasses[size]} ${isDisabled ? 'opacity-50' : ''} ${className}`}
      disabled={isDisabled || isLoading}
      {...props}
    >
      {isLoading ? (
        <ActivityIndicator color={variant === 'outline' || variant === 'ghost' ? '#7c3aed' : '#fff'} />
      ) : (
        <Text className={`${textVariantClasses[variant]} ${textSizeClasses[size]}`}>{title}</Text>
      )}
    </TouchableOpacity>
  );
};
