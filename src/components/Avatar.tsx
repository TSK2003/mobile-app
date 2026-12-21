import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@/theme';
import { getInitials } from '@/utils';

interface AvatarProps {
  name: string;
  uri?: string | null;
  size?: number;
  showOnline?: boolean;
}

const AVATAR_BG = ['#2563EB', '#0D9488', '#7C3AED', '#DB2777', '#EA580C', '#0284C7'];

function pickBg(name: string): string {
  let sum = 0;
  for (let i = 0; i < name.length; i++) {
    sum += name.charCodeAt(i);
  }
  return AVATAR_BG[sum % AVATAR_BG.length] ?? '#2563EB';
}

export function Avatar({ name, uri, size = 48, showOnline = false }: AvatarProps) {
  const { colors } = useTheme();
  const initials = getInitials(name);
  const fontSize = Math.max(12, Math.floor(size * 0.36));

  return (
    <View style={{ width: size, height: size }}>
      {uri ? (
        <Image
          source={{ uri }}
          style={{
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: colors.surfaceSecondary,
          }}
        />
      ) : (
        <View
          style={[
            styles.fallback,
            {
              width: size,
              height: size,
              borderRadius: size / 2,
              backgroundColor: pickBg(name),
            },
          ]}
        >
          <Text style={[styles.initials, { fontSize }]}>{initials}</Text>
        </View>
      )}
      {showOnline ? (
        <View
          style={[
            styles.onlineDot,
            {
              backgroundColor: colors.online,
              borderColor: colors.background,
              width: Math.max(11, Math.floor(size * 0.26)),
              height: Math.max(11, Math.floor(size * 0.26)),
              borderRadius: Math.max(11, Math.floor(size * 0.26)) / 2,
            },
          ]}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  onlineDot: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    borderWidth: 2,
  },
});
