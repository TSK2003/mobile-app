import { z } from 'zod';
import { MAX_DISPLAY_NAME_LENGTH, MAX_MESSAGE_LENGTH, MIN_DISPLAY_NAME_LENGTH, OTP_LENGTH } from '@/constants';

export const phoneDigitsSchema = z
  .string()
  .trim()
  .regex(/^\d{6,15}$/, 'Enter a valid phone number using digits only.');

export const otpSchema = z
  .string()
  .trim()
  .regex(new RegExp(`^\\d{${OTP_LENGTH}}$`), `Enter the ${OTP_LENGTH}-digit verification code.`);

export const profileSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(MIN_DISPLAY_NAME_LENGTH, `Display name must be at least ${MIN_DISPLAY_NAME_LENGTH} characters.`)
    .max(MAX_DISPLAY_NAME_LENGTH, `Display name must be at most ${MAX_DISPLAY_NAME_LENGTH} characters.`),
  about: z.string().trim().max(140, 'About text must be at most 140 characters.').optional(),
});

export const messageTextSchema = z
  .string()
  .trim()
  .min(1, 'Message cannot be empty.')
  .max(MAX_MESSAGE_LENGTH, `Message cannot exceed ${MAX_MESSAGE_LENGTH} characters.`);

export const e164PhoneSchema = z
  .string()
  .trim()
  .regex(/^\+[1-9]\d{6,14}$/, 'Phone number must be in international format (e.g. +919876543210).');

export function normalizePhoneDigits(raw: string): string {
  return raw.replace(/\D/g, '');
}

export function buildE164(dialCode: string, localNumber: string): string {
  const digits = normalizePhoneDigits(localNumber);
  const cleanDial = dialCode.startsWith('+') ? dialCode : `+${dialCode}`;
  return `${cleanDial}${digits}`;
}

export function formatPhoneDisplay(phone: string): string {
  if (phone.startsWith('+91') && phone.length === 13) {
    return `+91 ${phone.slice(3, 8)} ${phone.slice(8)}`;
  }
  return phone;
}

/**
 * Generates a deterministic chat ID for a pair of users so duplicates are impossible.
 */
export function buildPrivateChatId(uidA: string, uidB: string): string {
  const sorted = [uidA.trim(), uidB.trim()].sort();
  return `${sorted[0]}__${sorted[1]}`;
}

/**
 * Generates a collision-resistant client message ID for idempotent retries.
 */
export function generateClientMessageId(): string {
  const ts = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 10);
  const rand2 = Math.random().toString(36).slice(2, 6);
  return `m_${ts}_${rand}${rand2}`;
}

export function formatMessageTime(timestampMs: number | null | undefined): string {
  if (!timestampMs) return '';
  const date = new Date(timestampMs);
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function formatChatListTime(timestampMs: number | null | undefined): string {
  if (!timestampMs) return '';
  const now = new Date();
  const date = new Date(timestampMs);

  const sameDay =
    now.getFullYear() === date.getFullYear() &&
    now.getMonth() === date.getMonth() &&
    now.getDate() === date.getDate();
  if (sameDay) {
    return formatMessageTime(timestampMs);
  }

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday =
    yesterday.getFullYear() === date.getFullYear() &&
    yesterday.getMonth() === date.getMonth() &&
    yesterday.getDate() === date.getDate();
  if (isYesterday) return 'Yesterday';

  const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays < 7) {
    return date.toLocaleDateString([], { weekday: 'short' });
  }
  return date.toLocaleDateString([], { day: '2-digit', month: '2-digit', year: '2-digit' });
}

export function formatLastSeen(timestampMs: number | null | undefined): string {
  if (!timestampMs) return 'Offline';
  const diffSec = Math.floor((Date.now() - timestampMs) / 1000);
  if (diffSec < 120) return 'Online';
  if (diffSec < 3600) return `Last seen ${Math.floor(diffSec / 60)}m ago`;
  const date = new Date(timestampMs);
  const now = new Date();
  const sameDay =
    now.getFullYear() === date.getFullYear() &&
    now.getMonth() === date.getMonth() &&
    now.getDate() === date.getDate();
  if (sameDay) {
    return `Last seen today at ${formatMessageTime(timestampMs)}`;
  }
  return `Last seen ${date.toLocaleDateString([], { day: 'numeric', month: 'short' })}`;
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return (parts[0] ?? '?').slice(0, 2).toUpperCase();
  return `${(parts[0]?.[0] ?? '').toUpperCase()}${(parts[parts.length - 1]?.[0] ?? '').toUpperCase()}`;
}
