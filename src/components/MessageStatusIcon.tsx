import React from 'react';
import { Ionicons } from '@expo/vector-icons';
import { MessageStatus } from '@/types';
import { useTheme } from '@/theme';

export function MessageStatusIcon({ status }: { status: MessageStatus }) {
  const { colors } = useTheme();

  switch (status) {
    case 'sending':
      return <Ionicons name="time-outline" size={13} color={colors.outgoingMeta} />;
    case 'sent':
      return <Ionicons name="checkmark" size={14} color={colors.sentTick} />;
    case 'delivered':
      return <Ionicons name="checkmark-done" size={14} color={colors.sentTick} />;
    case 'read':
      return <Ionicons name="checkmark-done" size={14} color={colors.readTick} />;
    case 'failed':
      return <Ionicons name="alert-circle" size={14} color="#FCA5A5" />;
  }
}
