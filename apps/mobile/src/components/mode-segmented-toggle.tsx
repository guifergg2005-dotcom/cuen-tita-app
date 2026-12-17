import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useMobileStore } from '@/context/mobile-store';

export function ModeSegmentedToggle({ compact = false }: { compact?: boolean }) {
  const { state, setActiveMode, theme } = useMobileStore();
  const activeMode = state.profile.activeMode;

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.colors.bgSecondary,
          borderColor: theme.colors.border,
          padding: compact ? 3 : 4,
        },
      ]}
    >
      <Pressable
        onPress={() => setActiveMode('personal')}
        style={[
          styles.segment,
          compact && styles.segmentCompact,
          activeMode === 'personal' && {
            backgroundColor: theme.colors.accent,
          },
        ]}
      >
        <Text
          style={[
            styles.segmentText,
            compact && styles.segmentTextCompact,
            {
              color:
                activeMode === 'personal'
                  ? theme.colors.accentInk
                  : theme.colors.textSecondary,
              fontWeight: activeMode === 'personal' ? '800' : '600',
            },
          ]}
        >
          👤 Personal
        </Text>
      </Pressable>

      <Pressable
        onPress={() => setActiveMode('empresa')}
        style={[
          styles.segment,
          compact && styles.segmentCompact,
          activeMode === 'empresa' && {
            backgroundColor: theme.colors.accent,
          },
        ]}
      >
        <Text
          style={[
            styles.segmentText,
            compact && styles.segmentTextCompact,
            {
              color:
                activeMode === 'empresa'
                  ? theme.colors.accentInk
                  : theme.colors.textSecondary,
              fontWeight: activeMode === 'empresa' ? '800' : '600',
            },
          ]}
        >
          🏢 Empresa
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    borderRadius: 14,
    borderWidth: 1,
    gap: 4,
  },
  segment: {
    flex: 1,
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentCompact: {
    flex: 0,
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  segmentText: {
    fontSize: 13,
  },
  segmentTextCompact: {
    fontSize: 12,
  },
});
