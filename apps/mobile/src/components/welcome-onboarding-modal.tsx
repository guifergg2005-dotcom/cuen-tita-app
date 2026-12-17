import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { useMobileStore } from '@/context/mobile-store';
import { getUniverseAsset } from '@/assets-map';
import { hapticMedium, hapticSelection } from '@/utils/haptics';

export function WelcomeOnboardingModal() {
  const { isLoggedIn, state, theme, wendyLetterOpen, updateProfile } = useMobileStore();
  const [step, setStep] = useState(0);

  const visible = isLoggedIn && !state.profile.onboardingSeen && !wendyLetterOpen;
  if (!visible) return null;

  const firstName = (state.profile.name || 'Explorador').trim().split(/\s+/)[0];

  const slides = [
    {
      badge: '¡Bienvenido/a a Cuen-tita!',
      title: `Hola ${firstName}, tu control financiero empieza hoy ✨`,
      body: 'Tus saldos inician en S/ 0.00 y tu racha en 0 días seguidos. Cada movimiento real que registres actualizará tus cuentas y tu progreso al instante.',
      asset: 'logo_circle.png',
    },
    {
      badge: 'Paso 1 · 2 Toques + Gemini IA',
      title: 'Anota gastos al toque o usa Gemini IA ✨',
      body: 'Toca el botón + para ingresar montos con el teclado rápido o escribe "Almuerzo 25 soles" en la barra de Gemini IA para que llene todo automáticamente.',
      asset: 'agregar.png',
    },
    {
      badge: 'Paso 2 · Personal ↔ Empresa y Tu Mes',
      title: 'Separa tus gastos personales de tu negocio',
      body: 'Alterna entre Modo Personal y Modo Empresa sin mezclar monedas. Revisa "Tu Mes" para ver tus gastos día por día en el calendario de calor.',
      asset: 'resumen.png',
    },
    {
      badge: 'Paso 3 · Misma Cuenta + Seguridad',
      title: 'Sincronizado en iPhone, Android y Web',
      body: 'Con tu celular y clave personal accedes a la misma cuenta en tu teléfono y la Web. Activa Face ID, Huella o Patrón 3×3 desde Perfil.',
      asset: '3d-bank-locker.png',
    },
  ];

  const current = slides[step];
  const isLast = step === slides.length - 1;

  const finish = () => {
    hapticMedium();
    updateProfile({ onboardingSeen: true });
  };

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.backdrop}>
        <View
          style={[
            styles.card,
            {
              backgroundColor: theme.colors.surfaceRaised,
              borderColor: theme.colors.borderAccent,
            },
          ]}
        >
          <View style={styles.progressRow}>
            {slides.map((_, idx) => (
              <View
                key={idx}
                style={[
                  styles.progressBar,
                  {
                    backgroundColor:
                      idx <= step ? theme.colors.accent : theme.colors.border,
                  },
                ]}
              />
            ))}
          </View>

          <View
            style={[
              styles.iconBox,
              {
                backgroundColor: theme.colors.accentSoftBg,
                borderColor: theme.colors.borderAccent,
              },
            ]}
          >
            <Image
              source={getUniverseAsset(current.asset)}
              style={{ width: 64, height: 64 }}
              contentFit="contain"
            />
          </View>

          <Text style={[styles.badge, { color: theme.colors.accentBright }]}>
            {current.badge}
          </Text>
          <Text style={[styles.title, { color: theme.colors.textPrimary }]}>
            {current.title}
          </Text>
          <Text style={[styles.body, { color: theme.colors.textSecondary }]}>
            {current.body}
          </Text>

          <View style={styles.actionsRow}>
            {step > 0 ? (
              <Pressable
                onPress={() => {
                  hapticSelection();
                  setStep((s) => Math.max(0, s - 1));
                }}
                style={[styles.secondaryBtn, { borderColor: theme.colors.border }]}
              >
                <Text style={{ color: theme.colors.textSecondary, fontWeight: '700', fontSize: 12 }}>
                  ← Anterior
                </Text>
              </Pressable>
            ) : (
              <Pressable onPress={finish}>
                <Text style={{ color: theme.colors.textMuted, fontWeight: '700', fontSize: 12 }}>
                  Saltar
                </Text>
              </Pressable>
            )}

            <Pressable
              onPress={() => {
                if (isLast) {
                  finish();
                } else {
                  hapticSelection();
                  setStep((s) => s + 1);
                }
              }}
              style={[styles.primaryBtn, { backgroundColor: theme.colors.accent }]}
            >
              <Text style={{ color: theme.colors.accentInk, fontWeight: '900', fontSize: 13 }}>
                {isLast ? '¡Empezar ahora! ✨' : 'Siguiente →'}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.82)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    borderRadius: 28,
    borderWidth: 1.5,
    padding: 22,
    alignItems: 'center',
    gap: 10,
  },
  progressRow: {
    flexDirection: 'row',
    width: '100%',
    gap: 6,
    marginBottom: 8,
  },
  progressBar: {
    flex: 1,
    height: 4,
    borderRadius: 99,
  },
  iconBox: {
    width: 88,
    height: 88,
    borderRadius: 24,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  badge: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  title: {
    fontSize: 19,
    fontWeight: '900',
    textAlign: 'center',
  },
  body: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
  actionsRow: {
    flexDirection: 'row',
    width: '100%',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
  },
  secondaryBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
  },
  primaryBtn: {
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 999,
  },
});
