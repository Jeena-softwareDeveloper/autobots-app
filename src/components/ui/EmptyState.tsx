import React from 'react';
import { Text, View } from 'react-native';
import { Button } from './Button';

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction
}: EmptyStateProps): React.JSX.Element {
  return (
    <View className="items-center justify-center px-6 py-12">
      {icon ? (
        <View className="mb-4 h-14 w-14 items-center justify-center rounded-2xl bg-primary/10">
          {icon}
        </View>
      ) : null}
      <Text className="text-center font-heading text-base text-ink">{title}</Text>
      <Text className="mt-1.5 text-center font-sans text-sm text-secondary">
        {description}
      </Text>
      {actionLabel && onAction ? (
        <Button
          label={actionLabel}
          onPress={onAction}
          variant="primary"
          className="mt-5"
        />
      ) : null}
    </View>
  );
}
