import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { APP_THEMES, WENDY_CREATOR_LETTER } from '@control-gastos/core';
import { useMobileStore } from '@/context/mobile-store';
import { hapticMedium, hapticSuccess } from '@/utils/haptics';

interface ConfettiParticleSpec {
  id: number;
  xRatio: number;
  delay: number;
  duration: number;
  symbol: string;
  size: number;
}

const CONFETTI_SYMBOLS = ['✨', '💖', '🌸', '💎', '🌷', '⭐'];

function ConfettiParticle({
  spec,
  screenWidth,
  screenHeight,
}: {
  spec: ConfettiParticleSpec;
  screenWidth: number;
  screenHeight: number;
}) {
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.delay(spec.delay),
        Animated.timing(progress, {
          toValue: 1,
          duration: spec.duration,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
        Animated.timing(progress, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
      ])
    );
    anim.start();
    return () => anim.stop();
  }, [progress, spec.delay, spec.duration]);

  const translateY = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [-50, screenHeight + 60],
  });

  const translateX = progress.interpolate({
    inputRange: [0, 0.25, 0.5, 0.75, 1],
    outputRange: [0, 16, -12, 14, -6],
  });

  const rotate = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const opacity = progress.interpolate({
    inputRange: [0, 0.1, 0.85, 1],
    outputRange: [0, 0.92, 0.85, 0],
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        top: 0,
        left: Math.max(12, Math.min(screenWidth - 36, spec.xRatio * screenWidth)),
        opacity,
        transform: [{ translateY }, { translateX }, { rotate }],
      }}
    >
      <Text style={{ fontSize: spec.size }}>{spec.symbol}</Text>
    </Animated.View>
  );
}

export function WendyLetterModal() {
  const { wendyLetterOpen, closeWendyLetter, theme, state, setPreferredTheme } =
    useMobileStore();
  const { width, height } = useWindowDimensions();
  const [opened, setOpened] = useState(false);

  const sealPulse = useRef(new Animated.Value(1)).current;
  const letterReveal = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!wendyLetterOpen) {
      setOpened(false);
      letterReveal.setValue(0);
      return;
    }

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(sealPulse, {
          toValue: 1.06,
          duration: 1100,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(sealPulse, {
          toValue: 1,
          duration: 1100,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [wendyLetterOpen, letterReveal, sealPulse]);

  const particles = useMemo<ConfettiParticleSpec[]>(
    () =>
      Array.from({ length: 18 }, (_, idx) => ({
        id: idx,
        xRatio: ((idx * 37) % 94) / 100 + 0.03,
        delay: (idx % 6) * 420,
        duration: 4600 + (idx % 5) * 650,
        symbol: CONFETTI_SYMBOLS[idx % CONFETTI_SYMBOLS.length],
        size: 16 + (idx % 3) * 4,
      })),
    []
  );

  const handleOpenEnvelope = async () => {
    await hapticSuccess();
    setOpened(true);
    Animated.spring(letterReveal, {
      toValue: 1,
      friction: 7,
      tension: 65,
      useNativeDriver: true,
    }).start();
  };

  if (!wendyLetterOpen) {
    return null;
  }

  const activeThemeId = state.profile.preferredTheme;

  return (
    <Modal
      visible={wendyLetterOpen}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={closeWendyLetter}
    >
      <View style={styles.backdrop}>
        {/* Floating Confetti Particles */}
        {particles.map((spec) => (
          <ConfettiParticle
            key={spec.id}
            spec={spec}
            screenWidth={width || 390}
            screenHeight={height || 844}
          />
        ))}

        {!opened ? (
          <View style={styles.centerWrap}>
            <Animated.View
              style={[
                styles.envelopeCard,
                {
                  backgroundColor: '#170b18',
                  borderColor: 'rgba(244, 114, 182, 0.58)',
                  transform: [{ scale: sealPulse }],
                },
              ]}
            >
              <View style={styles.waxSealBadge}>
                <Text style={styles.waxSealEmoji}>💌</Text>
              </View>

              <Text style={styles.sealTitle}>{WENDY_CREATOR_LETTER.sealText}</Text>
              <Text style={styles.sealSubtitle}>{WENDY_CREATOR_LETTER.envelopeSubtitle}</Text>

              <View style={styles.envelopeDivider} />

              <Text style={styles.vipPill}>ACCESO VIP RECONOCIDO · 925717923 ✨</Text>

              <Pressable
                onPress={handleOpenEnvelope}
                style={({ pressed }) => [
                  styles.openEnvelopeBtn,
                  { opacity: pressed ? 0.88 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] },
                ]}
              >
                <Text style={styles.openEnvelopeBtnText}>Abrir carta 💌</Text>
              </Pressable>
            </Animated.View>
          </View>
        ) : (
          <Animated.View
            style={[
              styles.letterContainer,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.borderAccent,
                opacity: letterReveal,
                transform: [
                  {
                    scale: letterReveal.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.9, 1],
                    }),
                  },
                ],
              },
            ]}
          >
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.letterScrollContent}
            >
              <View
                style={[
                  styles.letterTopBadge,
                  {
                    backgroundColor: theme.colors.accentSoftBg,
                    borderColor: theme.colors.borderAccent,
                  },
                ]}
              >
                <Text style={[styles.letterTopBadgeText, { color: theme.colors.accentBright }]}>
                  {WENDY_CREATOR_LETTER.sealText}
                </Text>
              </View>

              <Text style={[styles.letterHeadline, { color: theme.colors.textPrimary }]}>
                {WENDY_CREATOR_LETTER.headline}
              </Text>

              <View
                style={[
                  styles.dedicationBox,
                  {
                    backgroundColor: theme.colors.bgSecondary,
                    borderColor: theme.colors.borderAccent,
                  },
                ]}
              >
                <Text
                  selectable
                  style={[styles.dedicationText, { color: theme.colors.textPrimary }]}
                >
                  El creador hizo esta aplicación pensando en ti, tus necesidades y lo que un día le
                  dijiste. ✨ Has desbloqueado funciones premium y exclusivas para ti
                </Text>
                <Text style={[styles.signatureText, { color: theme.colors.accentBright }]}>
                  {WENDY_CREATOR_LETTER.signature}
                </Text>
              </View>

              {/* Unlocked VIP Features */}
              <View style={styles.featuresList}>
                {WENDY_CREATOR_LETTER.unlockedFeatures.map((feat) => (
                  <View
                    key={feat.id}
                    style={[
                      styles.featureRow,
                      {
                        backgroundColor: theme.colors.surfaceRaised,
                        borderColor: theme.colors.border,
                      },
                    ]}
                  >
                    <Text style={styles.featureEmoji}>{feat.emoji}</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.featureTitle, { color: theme.colors.textPrimary }]}>
                        {feat.title}
                      </Text>
                      <Text style={[styles.featureDesc, { color: theme.colors.textSecondary }]}>
                        {feat.description}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>

              {/* Live Theme Switcher inside the letter */}
              <View
                style={[
                  styles.themePickerCard,
                  {
                    backgroundColor: theme.colors.bgSecondary,
                    borderColor: theme.colors.border,
                  },
                ]}
              >
                <Text style={[styles.themePickerTitle, { color: theme.colors.textPrimary }]}>
                  Elige tu apariencia favorita 🎨
                </Text>
                <Text style={[styles.themePickerSub, { color: theme.colors.textMuted }]}>
                  Puedes cambiarla ahora mismo o cuando quieras desde tu Perfil:
                </Text>

                <View style={styles.themeOptionsRow}>
                  <Pressable
                    onPress={() => setPreferredTheme('wendy_rose')}
                    style={[
                      styles.themeOptionBtn,
                      {
                        backgroundColor: '#190d19',
                        borderColor:
                          activeThemeId === 'wendy_rose'
                            ? '#f472b6'
                            : 'rgba(244, 114, 182, 0.28)',
                        borderWidth: activeThemeId === 'wendy_rose' ? 2 : 1,
                      },
                    ]}
                  >
                    <View style={styles.swatchRow}>
                      <View style={[styles.swatchDot, { backgroundColor: '#080509' }]} />
                      <View style={[styles.swatchDot, { backgroundColor: '#f472b6' }]} />
                    </View>
                    <Text style={[styles.themeOptionLabel, { color: '#fdf2f8' }]}>
                      Negro & Rosado
                    </Text>
                    <Text style={{ fontSize: 11, color: '#f9a8d4', fontWeight: '600' }}>
                      {APP_THEMES.wendy_rose.badge}
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => setPreferredTheme('original')}
                    style={[
                      styles.themeOptionBtn,
                      {
                        backgroundColor: '#131826',
                        borderColor:
                          activeThemeId === 'original'
                            ? '#f3ce7f'
                            : 'rgba(208, 165, 92, 0.28)',
                        borderWidth: activeThemeId === 'original' ? 2 : 1,
                      },
                    ]}
                  >
                    <View style={styles.swatchRow}>
                      <View style={[styles.swatchDot, { backgroundColor: '#080b12' }]} />
                      <View style={[styles.swatchDot, { backgroundColor: '#d0a55c' }]} />
                    </View>
                    <Text style={[styles.themeOptionLabel, { color: '#f3f5fa' }]}>
                      Original Dorado
                    </Text>
                    <Text style={{ fontSize: 11, color: '#f3ce7f', fontWeight: '600' }}>
                      {APP_THEMES.original.badge}
                    </Text>
                  </Pressable>
                </View>
              </View>

              <Pressable
                onPress={async () => {
                  await hapticMedium();
                  closeWendyLetter();
                }}
                style={({ pressed }) => [
                  styles.continueBtn,
                  {
                    backgroundColor: theme.colors.accent,
                    opacity: pressed ? 0.9 : 1,
                  },
                ]}
              >
                <Text style={[styles.continueBtnText, { color: theme.colors.accentInk }]}>
                  Entrar a mi Universo VIP ✨
                </Text>
              </Pressable>
            </ScrollView>
          </Animated.View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(5, 3, 8, 0.88)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 18,
  },
  centerWrap: {
    width: '100%',
    maxWidth: 380,
    alignItems: 'center',
  },
  envelopeCard: {
    width: '100%',
    borderRadius: 26,
    borderWidth: 1.5,
    paddingVertical: 30,
    paddingHorizontal: 24,
    alignItems: 'center',
    gap: 12,
  },
  waxSealBadge: {
    width: 74,
    height: 74,
    borderRadius: 37,
    backgroundColor: 'rgba(244, 114, 182, 0.2)',
    borderWidth: 1.5,
    borderColor: '#f472b6',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  waxSealEmoji: {
    fontSize: 36,
  },
  sealTitle: {
    color: '#fdf2f8',
    fontSize: 21,
    fontWeight: '800',
    textAlign: 'center',
  },
  sealSubtitle: {
    color: '#f5d0e6',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  envelopeDivider: {
    width: '72%',
    height: 1,
    backgroundColor: 'rgba(244, 114, 182, 0.3)',
    marginVertical: 6,
  },
  vipPill: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.7,
    color: '#f9a8d4',
    backgroundColor: 'rgba(244, 114, 182, 0.14)',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  openEnvelopeBtn: {
    marginTop: 10,
    width: '100%',
    backgroundColor: '#f472b6',
    paddingVertical: 15,
    borderRadius: 16,
    alignItems: 'center',
  },
  openEnvelopeBtnText: {
    color: '#1f0513',
    fontSize: 16,
    fontWeight: '800',
  },
  letterContainer: {
    width: '100%',
    maxWidth: 430,
    maxHeight: '88%',
    borderRadius: 26,
    borderWidth: 1.5,
    overflow: 'hidden',
  },
  letterScrollContent: {
    padding: 20,
    gap: 14,
  },
  letterTopBadge: {
    alignSelf: 'center',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  letterTopBadgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  letterHeadline: {
    fontSize: 24,
    fontWeight: '800',
    textAlign: 'center',
  },
  dedicationBox: {
    padding: 16,
    borderRadius: 18,
    borderWidth: 1,
    gap: 10,
  },
  dedicationText: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '600',
    textAlign: 'center',
  },
  signatureText: {
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'right',
  },
  featuresList: {
    gap: 9,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 15,
    borderWidth: 1,
  },
  featureEmoji: {
    fontSize: 24,
  },
  featureTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  featureDesc: {
    fontSize: 12,
    lineHeight: 17,
    marginTop: 2,
  },
  themePickerCard: {
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    gap: 8,
  },
  themePickerTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  themePickerSub: {
    fontSize: 12,
    lineHeight: 16,
  },
  themeOptionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  themeOptionBtn: {
    flex: 1,
    padding: 12,
    borderRadius: 14,
    gap: 5,
  },
  swatchRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 2,
  },
  swatchDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
  },
  themeOptionLabel: {
    fontSize: 13,
    fontWeight: '800',
  },
  continueBtn: {
    marginTop: 4,
    paddingVertical: 15,
    borderRadius: 16,
    alignItems: 'center',
  },
  continueBtnText: {
    fontSize: 16,
    fontWeight: '800',
  },
});
