import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AppState,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { APP_BRAND } from '@control-gastos/core';
import { useMobileStore } from '@/context/mobile-store';
import { getUniverseAsset } from '@/assets-map';
import {
  authenticateWithBiometrics,
  getBiometricCapabilities,
  verifySecurePattern,
  type BiometricCapabilities,
} from '@/utils/app-lock';
import { PatternLockPad } from './pattern-lock-pad';
import { hapticMedium, hapticSuccess } from '@/utils/haptics';

export function AppLockGate() {
  const { state, theme, isLoggedIn, isHydrated } = useMobileStore();
  const lock = state.appLock;
  const lockEnabled = Boolean(
    isHydrated &&
      isLoggedIn &&
      lock?.enabled &&
      (lock.biometricsEnabled || (lock.patternEnabled && lock.patternHash))
  );

  const [locked, setLocked] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [caps, setCaps] = useState<BiometricCapabilities>({
    available: false,
    enrolled: false,
    label: 'Face ID / Huella',
    hasFaceId: false,
    hasFingerprint: false,
  });

  const initialLockCheckedRef = useRef(false);
  const appStateRef = useRef(AppState.currentState);

  useEffect(() => {
    getBiometricCapabilities().then(setCaps).catch(() => {});
  }, []);

  const triggerBiometricUnlock = useCallback(async () => {
    setErrorMsg('');
    const res = await authenticateWithBiometrics(`Desbloquear ${APP_BRAND.name}`);
    if (res.success) {
      await hapticSuccess();
      setLocked(false);
    } else if (res.error && res.error !== 'Cancelado') {
      setErrorMsg(res.error);
    }
  }, []);

  // Lock on cold launch when lock is enabled
  useEffect(() => {
    if (!isHydrated) return;
    if (!initialLockCheckedRef.current) {
      initialLockCheckedRef.current = true;
      if (lockEnabled) {
        setLocked(true);
      }
    }
  }, [isHydrated, lockEnabled]);

  // Auto-prompt Face ID / Fingerprint when lock modal opens
  useEffect(() => {
    if (locked && lock?.biometricsEnabled && caps.available) {
      const t = setTimeout(() => {
        void triggerBiometricUnlock();
      }, 280);
      return () => clearTimeout(t);
    }
  }, [locked, lock?.biometricsEnabled, caps.available, triggerBiometricUnlock]);

  // Re-lock when returning from background
  useEffect(() => {
    if (!lockEnabled || lock?.lockOnBackground === false) return;
    const sub = AppState.addEventListener('change', (nextState) => {
      if (
        (appStateRef.current === 'background' || appStateRef.current === 'inactive') &&
        nextState === 'active'
      ) {
        setLocked(true);
      }
      appStateRef.current = nextState;
    });
    return () => sub.remove();
  }, [lockEnabled, lock?.lockOnBackground]);

  const handlePatternComplete = async (nodes: number[]) => {
    if (nodes.length < 4) {
      setErrorMsg('Conecta al menos 4 puntos.');
      return;
    }
    const ok = await verifySecurePattern(nodes, lock?.patternHash);
    if (ok) {
      await hapticSuccess();
      setErrorMsg('');
      setLocked(false);
    } else {
      hapticMedium();
      setErrorMsg('Patrón incorrecto. Inténtalo de nuevo.');
    }
  };

  if (!locked || !lockEnabled) return null;

  return (
    <Modal visible animationType="fade" presentationStyle="fullScreen">
      <View style={[styles.container, { backgroundColor: theme.colors.bg }]}>
        <Image
          source={getUniverseAsset('logo_circle.png')}
          style={styles.logo}
          contentFit="contain"
        />

        <Text style={[styles.title, { color: theme.colors.textPrimary }]}>
          {APP_BRAND.name} bloqueada
        </Text>
        <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
          Tus datos viven seguros en este celular
        </Text>

        {lock?.patternEnabled && lock?.patternHash ? (
          <View style={{ marginTop: 18 }}>
            <PatternLockPad
              accentColor={theme.colors.accent}
              accentBright={theme.colors.accentBright}
              surfaceColor={theme.colors.surface}
              borderColor={theme.colors.border}
              errorColor={theme.colors.negative}
              hasError={Boolean(errorMsg)}
              onComplete={(nodes) => void handlePatternComplete(nodes)}
            />
          </View>
        ) : null}

        {errorMsg ? (
          <Text style={[styles.error, { color: theme.colors.negative }]}>{errorMsg}</Text>
        ) : null}

        {lock?.biometricsEnabled ? (
          <Pressable
            onPress={() => void triggerBiometricUnlock()}
            style={[
              styles.bioBtn,
              {
                backgroundColor: theme.colors.accent,
              },
            ]}
          >
            <Text style={[styles.bioBtnText, { color: theme.colors.accentInk }]}>
              {caps.hasFaceId ? '🔓 Desbloquear con Face ID' : `🔓 Desbloquear con ${caps.label}`}
            </Text>
          </Pressable>
        ) : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    gap: 12,
  },
  logo: {
    width: 74,
    height: 74,
    borderRadius: 37,
    marginBottom: 4,
  },
  title: {
    fontSize: 22,
    fontWeight: '900',
  },
  subtitle: {
    fontSize: 13,
    textAlign: 'center',
  },
  error: {
    fontSize: 13,
    fontWeight: '700',
    marginTop: 4,
  },
  bioBtn: {
    marginTop: 16,
    paddingHorizontal: 26,
    paddingVertical: 14,
    borderRadius: 999,
  },
  bioBtnText: {
    fontSize: 14,
    fontWeight: '900',
  },
});
