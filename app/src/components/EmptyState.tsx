import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface EmptyStateProps {
  icon?: React.ComponentProps<typeof Ionicons>['name'];
  message: string;
  ctaLabel?: string;
  onPress?: () => void;
  style?: ViewStyle | ViewStyle[];
}

const EmptyState: React.FC<EmptyStateProps> = ({
  icon = 'file-tray-outline',
  message,
  ctaLabel,
  onPress,
  style,
}) => {
  return (
    <View style={[styles.container, style]}>
      <Ionicons name={icon} size={40} color="#B8B8B8" />
      <Text style={styles.message}>{message}</Text>
      {ctaLabel && onPress && (
        <TouchableOpacity style={styles.button} onPress={onPress}>
          <Text style={styles.buttonText}>{ctaLabel}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 48,
  },
  message: {
    marginTop: 12,
    color: '#777',
    fontSize: 15,
  },
  button: {
    marginTop: 18,
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 18,
    backgroundColor: '#FF8C00',
  },
  buttonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
});

export default EmptyState;
