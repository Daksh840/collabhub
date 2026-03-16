import React from 'react';
import { TextInput, View, Text, type TextInputProps } from 'react-native';

export interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  helperText?: string;
}

/**
 * Text input component with label, error, and helper text support.
 */
export const Input: React.FC<InputProps> = ({
  label,
  error,
  helperText,
  className = '',
  ...props
}) => {
  return (
    <View className="w-full">
      {label && (
        <Text className="mb-1.5 text-sm font-medium text-gray-200">{label}</Text>
      )}
      <TextInput
        className={`rounded-xl border bg-gray-900 px-4 py-3 text-base text-white placeholder:text-gray-500 ${
          error ? 'border-red-500' : 'border-gray-700 focus:border-violet-500'
        } ${className}`}
        placeholderTextColor="#6b7280"
        {...props}
      />
      {error && <Text className="mt-1 text-xs text-red-500">{error}</Text>}
      {helperText && !error && (
        <Text className="mt-1 text-xs text-gray-500">{helperText}</Text>
      )}
    </View>
  );
};
