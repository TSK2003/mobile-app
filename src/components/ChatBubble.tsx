import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Message } from '@/types';
import { useTheme } from '@/theme';
import { formatMessageTime } from '@/utils';
import { MessageStatusIcon } from './MessageStatusIcon';

interface ChatBubbleProps {
  message: Message;
  isOwn: boolean;
  onRetry?: (message: Message) => void;
}

export const ChatBubble = memo(function ChatBubble({ message, isOwn, onRetry }: ChatBubbleProps) {
  const { colors, radius, spacing, typography } = useTheme();

  const bubbleBg = isOwn ? colors.outgoingBubble : colors.incomingBubble;
  const textColor = isOwn ? colors.outgoingText : colors.incomingText;
  const metaColor = isOwn ? colors.outgoingMeta : colors.incomingMeta;

  return (
    <View
      style={[
        styles.row,
        {
          justifyContent: isOwn ? 'flex-end' : 'flex-start',
          paddingHorizontal: spacing.md,
          marginVertical: spacing.xxs + 1,
        },
      ]}
    >
      <View style={styles.bubbleWrap}>
        <View
          style={[
            styles.bubble,
            {
              backgroundColor: bubbleBg,
              borderRadius: radius.bubble,
              borderBottomRightRadius: isOwn ? radius.xs : radius.bubble,
              borderBottomLeftRadius: isOwn ? radius.bubble : radius.xs,
              paddingHorizontal: spacing.md + 2,
              paddingTop: spacing.sm,
              paddingBottom: spacing.xs + 2,
            },
          ]}
        >
          <Text style={[typography.body, { color: textColor }]}>{message.text}</Text>
          <View style={[styles.metaRow, { marginTop: spacing.xxs, gap: spacing.xs }]}>
            <Text style={[typography.micro, { color: metaColor }]}>
              {message.status === 'sending' ? 'Sending...' : formatMessageTime(message.createdAt)}
            </Text>
            {isOwn ? <MessageStatusIcon status={message.status} /> : null}
          </View>
        </View>
        {isOwn && message.status === 'failed' && onRetry ? (
          <Pressable
            onPress={() => onRetry(message)}
            style={styles.retryBtn}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Retry sending message"
          >
            <Text style={[typography.captionStrong, { color: colors.danger }]}>
              Failed to send. Tap to retry
            </Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    width: '100%',
  },
  bubbleWrap: {
    maxWidth: '80%',
    alignItems: 'flex-end',
  },
  bubble: {
    minWidth: 72,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  retryBtn: {
    marginTop: 4,
    paddingHorizontal: 4,
  },
});
