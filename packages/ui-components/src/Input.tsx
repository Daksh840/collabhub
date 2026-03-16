import React from 'react';
import { View, Text, TextInput, TextInputProps } from 'react-native';

export interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  helperText?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export function Input({
  label,
  error,
  helperText,
  leftIcon,
  rightIcon,
  className = '',
  ...props
}: InputProps) {
  return (
    <View className={`w-full ${className}`}>
      {label && <Text className="text-sm font-semibold text-gray-300 mb-1.5">{label}</Text>}
      
      <View 
        className={`flex-row items-center bg-surface-light rounded-xl border ${
          error ? 'border-red-500' : 'border-transparent focus:border-primary'
        } px-4 h-12`}
      >
        {leftIcon && <View className="mr-3">{leftIcon}</View>}
        
        <TextInput
          className="flex-1 text-white text-base h-full"
          placeholderTextColor="#9ca3af" // Tailwind gray-400
          {...props}
        />
        
        {rightIcon && <View className="ml-3">{rightIcon}</View>}
      </View>
      
      {error ? (
        <Text className="text-xs text-red-500 mt-1">{error}</Text>
      ) : helperText ? (
        <Text className="text-xs text-gray-500 mt-1">{helperText}</Text>
      ) : null}
    </View>
  );
}
