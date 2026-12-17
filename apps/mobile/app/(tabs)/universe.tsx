import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ASSISTANT_TONES,
  UNIVERSE_WORLDS,
  WENDY_EXCLUSIVE_WORLDS,
  type AssistantTone,
  type UniverseWorldId,
} from '@control-gastos/core';
import { useMobileStore } from '@/context/mobile-store';
import { getUniverseAsset } from '@/assets-map';
import { hapticMedium, hapticSelection } from '@/utils/haptics';

export default function MobileUniverseWheelScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { state, theme, setPreferredTone } = useMobileStore();
  const [showToneSheet, setShowToneSheet] = useState(false);

  const worlds = state.profile.isWendyVip
    ? [...UNIVERSE_WORLDS, ...WENDY_EXCLUSIVE_WORLDS]
    : UNIVERSE_WORLDS;

  const wheelSize = Math.min(width - 28, 360);
  const radius = wheelSize * 0.38;
  const center = wheelSize / 2;

  const navigateWorld = (id: UniverseWorldId) => {
    hapticSelection();
    if (id === 'resumen') router.push('/(tabs)');
    else if (id === 'calendario') router.push('/(tabs)/calendar');
    else if (id === 'ajustes') router.push('/(tabs)/profile');
    else if (id === 'wendy_catalogo') router.push('/(tabs)/wendy?tab=catalogo');
    else if (id === 'wendy_ventas') router.push('/(tabs)/wendy?tab=ventas');
    else router.push(`/world/${id}`);
  };

  const activeTone = ASSISTANT_TONES[state.profile.preferredTone];

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={{ flex: 1, backgroundColor: theme.colors.bg }}
      contentContainerStyle={[
        styles.container,
        { paddingTop: insets.top + 14, paddingBottom: 40 },
      ]}
    >
      <View style={styles.topActions}>
        <Pressable
          onPress={() => router.push('/(tabs)')}
          style={[styles.backPill, { backgroundColor: theme.colors.accent }]}
        >
          <Text style={{ color: theme.colors.accentInk, fontWeight: '900', fontSize: 12 }}>
            {'< Volver al resumen'}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => router.push('/universe-modal')}
          style={[
            styles.carouselPill,
            { borderColor: theme.colors.borderAccent, backgroundColor: theme.colors.surface },
          ]}
        >
          <Text style={{ color: theme.colors.accentBright, fontWeight: '700', fontSize: 12 }}>
            ○ Carrusel
          </Text>
        </Pressable>
      </View>

      {/* Rueda Orbital 3D */}
      <View style={[styles.wheelStage, { width: wheelSize, height: wheelSize }]}>
        {/* Anillo guía */}
        <View
          style={{
            position: 'absolute',
            width: radius * 2,
            height: radius * 2,
            left: center - radius,
            top: center - radius,
            borderRadius: radius,
            borderWidth: 1,
            borderStyle: 'dashed',
            borderColor: theme.colors.borderAccent,
          }}
        />

        {worlds.map((w, idx) => {
          const angle = (idx / worlds.length) * Math.PI * 2 - Math.PI / 2;
          const x = center + radius * Math.cos(angle) - 34;
          const y = center + radius * Math.sin(angle) - 34;
          return (
            <Pressable
              key={w.id}
              onPress={() => navigateWorld(w.id)}
              style={[styles.orbitNode, { left: x, top: y }]}
            >
              <Image
                source={getUniverseAsset(w.iconAsset)}
                style={{ width: 42, height: 42 }}
                contentFit="contain"
              />
              <Text
                numberOfLines={1}
                style={{
                  color: w.exclusiveWendy ? theme.colors.accentBright : theme.colors.textPrimary,
                  fontSize: 10,
                  fontWeight: '800',
                  marginTop: 2,
                }}
              >
                {w.label}
              </Text>
            </Pressable>
          );
        })}

        {/* Carita Central del Asistente (Elige el Tono) */}
        <Pressable
          onPress={() => {
            hapticMedium();
            setShowToneSheet((v) => !v);
          }}
          style={[
            styles.centerOrb,
            {
              left: center - 40,
              top: center - 40,
              backgroundColor: activeTone.accentColor,
              boxShadow: `0 0 28px ${activeTone.accentColor}`,
            },
          ]}
        >
          <Text style={{ fontSize: 30 }}>{activeTone.emoji}</Text>
          <Text style={{ color: '#140c06', fontSize: 10, fontWeight: '900' }}>
            {activeTone.name}
          </Text>
        </Pressable>
      </View>

      <Text style={{ color: theme.colors.textMuted, fontSize: 12, textAlign: 'center' }}>
        TONO ACTIVADO · Toca el centro para cambiar ({activeTone.name})
      </Text>

      {showToneSheet ? (
        <View
          style={[
            styles.toneSheet,
            { backgroundColor: theme.colors.surfaceRaised, borderColor: theme.colors.borderAccent },
          ]}
        >
          <Text style={{ color: theme.colors.textPrimary, fontSize: 16, fontWeight: '900' }}>
            Elige el tono
          </Text>
          <Text style={{ color: theme.colors.textSecondary, fontSize: 12, marginBottom: 8 }}>
            Así te hablará Cuen-tita en la app al registrar tus gastos e ingresos.
          </Text>

          {(Object.keys(ASSISTANT_TONES) as AssistantTone[]).map((tId) => {
            const t = ASSISTANT_TONES[tId];
            const sel = state.profile.preferredTone === tId;
            return (
              <Pressable
                key={tId}
                onPress={() => {
                  hapticSelection();
                  setPreferredTone(tId);
                }}
                style={[
                  styles.toneRow,
                  {
                    backgroundColor: sel ? theme.colors.accentSoftBg : theme.colors.bgSecondary,
                    borderColor: sel ? t.accentColor : theme.colors.border,
                  },
                ]}
              >
                <Text style={{ fontSize: 22 }}>{t.emoji}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: theme.colors.textPrimary, fontWeight: '800', fontSize: 14 }}>
                    {t.name}
                  </Text>
                  <Text style={{ color: theme.colors.textSecondary, fontSize: 11 }}>
                    {t.subtitle}
                  </Text>
                </View>
                <Text style={{ color: theme.colors.accentBright, fontWeight: '900' }}>
                  {sel ? '✓' : '○'}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      <Pressable
        onPress={() => router.push('/add-transaction')}
        style={[styles.addBtn, { backgroundColor: theme.colors.accent }]}
      >
        <Text style={{ color: theme.colors.accentInk, fontWeight: '900', fontSize: 14 }}>
          + Registrar gasto
        </Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 14,
    alignItems: 'center',
    gap: 16,
  },
  topActions: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  backPill: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 999,
  },
  carouselPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  wheelStage: {
    position: 'relative',
    marginVertical: 8,
  },
  orbitNode: {
    position: 'absolute',
    width: 68,
    height: 68,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerOrb: {
    position: 'absolute',
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toneSheet: {
    width: '100%',
    borderRadius: 22,
    borderWidth: 1,
    padding: 16,
    gap: 8,
  },
  toneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1.5,
  },
  addBtn: {
    width: '100%',
    paddingVertical: 14,
    borderRadius: 999,
    alignItems: 'center',
  },
});
