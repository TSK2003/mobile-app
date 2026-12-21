import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '@/theme';

export function ChatListSkeleton() {
  const { colors, radius, spacing } = useTheme();
  return (
    <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.md }}>
      {[0, 1, 2, 3, 4].map((idx) => (
        <View
          key={idx}
          style={[
            styles.row,
            {
              paddingVertical: spacing.md,
              borderBottomWidth: StyleSheet.hairlineWidth,
              borderBottomColor: colors.borderSubtle,
              gap: spacing.md,
            },
          ]}
        >
          <View
            style={{
              width: 50,
              height: 50,
              borderRadius: radius.full,
              backgroundColor: colors.skeletonBase,
            }}
          />
          <View style={{ flex: 1, gap: spacing.sm }}>
            <View
              style={{
                width: '48%',
                height: 14,
                borderRadius: radius.xs,
                backgroundColor: colors.skeletonBase,
              }}
            />
            <View
              style={{
                width: '78%',
                height: 12,
                borderRadius: radius.xs,
                backgroundColor: colors.skeletonHighlight,
              }}
            />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
