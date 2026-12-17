import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Image } from 'expo-image';
import {
  ASSISTANT_TONES,
  UNIVERSE_WORLDS,
  WENDY_EXCLUSIVE_WORLDS,
  type AssistantTone,
  type UniverseWorldId,
} from '@control-gastos/core';
import { useMobileStore } from '@/context/mobile-store';
import { getUniverseAsset } from '@/assets-map';

export default function UniverseModalScreen() {
  const router = useRouter();
  const { theme, state, setPreferredTone } = useMobileStore();

  const worlds = state.profile.isWendyVip
    ? [...WENDY_EXCLUSIVE_WORLDS, ...UNIVERSE_WORLDS]
    : UNIVERSE_WORLDS;

  const handleNavigateWorld = (id: UniverseWorldId) => {
    router.dismiss();
    if (id === 'resumen') {
      router.push('/(tabs)');
    } else if (id === 'calendario') {
      router.push('/(tabs)/calendar');
    } else if (id === 'ajustes') {
      router.push('/(tabs)/profile');
    } else if (id === 'wendy_catalogo') {
      router.push('/(tabs)/wendy?tab=catalogo');
    } else if (id === 'wendy_ventas') {
      router.push('/(tabs)/wendy?tab=ventas');
    } else {
      router.push(`/world/${id}`);
    }
  };

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={{ flex: 1, backgroundColor: theme.colors.bg }}
      contentContainerStyle={styles.content}
    >
      <Text style={[styles.sectionTitle, { color: theme.colors.textPrimary }]}>
        Tono de tu Asistente
      </Text>
      <View style={styles.tonesRow}>
        {(Object.keys(ASSISTANT_TONES) as AssistantTone[]).map((toneKey) => {
          const tone = ASSISTANT_TONES[toneKey];
          const active = state.profile.preferredTone === toneKey;
          return (
            <Pressable
              key={toneKey}
              onPress={() => setPreferredTone(toneKey)}
              style={[
                styles.toneCard,
                {
                  backgroundColor: active
                    ? theme.colors.accentSoftBg
                    : theme.colors.surface,
                  borderColor: active ? tone.accentColor : theme.colors.border,
                },
              ]}
            >
              <Text style={{ fontSize: 22 }}>{tone.emoji}</Text>
              <Text style={[styles.toneName, { color: theme.colors.textPrimary }]}>
                {tone.name}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={[styles.sectionTitle, { color: theme.colors.textPrimary }]}>
        Mundos Financieros
      </Text>
      <View style={styles.grid}>
        {worlds.map((w) => (
          <Pressable
            key={w.id}
            onPress={() => handleNavigateWorld(w.id)}
            style={[
              styles.worldCard,
              {
                backgroundColor: theme.colors.surface,
                borderColor: w.exclusiveWendy
                  ? theme.colors.borderAccent
                  : theme.colors.border,
              },
            ]}
          >
            <Image
              source={getUniverseAsset(w.iconAsset)}
              style={styles.worldIcon}
              contentFit="contain"
            />
            <View style={{ flex: 1 }}>
              <Text style={[styles.worldLabel, { color: theme.colors.textPrimary }]}>
                {w.label} {w.exclusiveWendy ? '💖' : ''}
              </Text>
              <Text
                numberOfLines={2}
                style={[styles.worldDesc, { color: theme.colors.textMuted }]}
              >
                {w.description}
              </Text>
            </View>
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 18,
    gap: 14,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  tonesRow: {
    flexDirection: 'row',
    gap: 10,
  },
  toneCard: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1.5,
    gap: 4,
  },
  toneName: {
    fontSize: 13,
    fontWeight: '700',
  },
  grid: {
    gap: 10,
  },
  worldCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 13,
    borderRadius: 16,
    borderWidth: 1,
  },
  worldIcon: {
    width: 42,
    height: 42,
  },
  worldLabel: {
    fontSize: 15,
    fontWeight: '800',
  },
  worldDesc: {
    fontSize: 12,
    marginTop: 2,
  },
});
