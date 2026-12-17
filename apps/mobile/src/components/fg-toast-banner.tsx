import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useMobileStore } from '@/context/mobile-store';

export function FgToastBanner() {
  const { toast, dismissToast, theme } = useMobileStore();
  const insets = useSafeAreaInsets();

  if (!toast) return null;

  const borderColor =
    toast.variant === 'wendy'
      ? '#f472b6'
      : toast.variant === 'error'
      ? theme.colors.negative
      : toast.variant === 'success'
      ? theme.colors.positive
      : theme.colors.borderAccent;

  return (
    <View
      pointerEvents="box-none"
      style={[styles.wrapper, { top: Math.max(insets.top + 8, 16) }]}
    >
      <Pressable
        onPress={dismissToast}
        style={[
          styles.banner,
          {
            backgroundColor: theme.colors.surfaceRaised,
            borderColor,
          },
        ]}
      >
        <Text style={styles.emoji}>{toast.emoji || '✨'}</Text>
        <View style={{ flex: 1, gap: 2 }}>
          {toast.title ? (
            <Text style={[styles.title, { color: theme.colors.textPrimary }]}>
              {toast.title}
            </Text>
          ) : null}
          <Text
            style={[styles.message, { color: theme.colors.textSecondary }]}
            numberOfLines={3}
          >
            {toast.message}
          </Text>
        </View>
        <Text style={[styles.closeHint, { color: theme.colors.textMuted }]}>✕</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 14,
    right: 14,
    zIndex: 999,
    alignItems: 'center',
  },
  banner: {
    width: '100%',
    maxWidth: 480,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 1.5,
  },
  emoji: {
    fontSize: 22,
  },
  title: {
    fontSize: 13,
    fontWeight: '800',
  },
  message: {
    fontSize: 12,
    lineHeight: 17,
  },
  closeHint: {
    fontSize: 13,
    fontWeight: '700',
    paddingLeft: 4,
  },
});
