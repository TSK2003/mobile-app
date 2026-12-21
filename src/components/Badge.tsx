import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@/theme';

export function Badge({ count }: { count: number }) {
  const { colors, radius } = useTheme();
  if (count <= 0) return null;
  const label = count > 99 ? '99+' : String(count);

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: colors.badge,
          borderRadius: radius.full,
        },
      ]}
    >
      <Text style={[styles.text, { color: colors.badgeText }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    minWidth: 22,
    height: 22,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    fontSize: 11,
    fontWeight: '700',
  },
});
