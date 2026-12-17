import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import { hashLockPattern, verifyLockPattern } from '@control-gastos/core';

const SECURE_PATTERN_KEY = 'cuentita_lock_pattern_hash_v1';

export interface BiometricCapabilities {
  available: boolean;
  enrolled: boolean;
  label: string;
  hasFaceId: boolean;
  hasFingerprint: boolean;
}

export async function getBiometricCapabilities(): Promise<BiometricCapabilities> {
  try {
    const [hasHardware, isEnrolled, types] = await Promise.all([
      LocalAuthentication.hasHardwareAsync(),
      LocalAuthentication.isEnrolledAsync(),
      LocalAuthentication.supportedAuthenticationTypesAsync(),
    ]);

    const hasFaceId = types.includes(
      LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION
    );
    const hasFingerprint = types.includes(
      LocalAuthentication.AuthenticationType.FINGERPRINT
    );

    const label = hasFaceId
      ? 'Face ID'
      : hasFingerprint
      ? 'Huella digital'
      : 'Biometría del dispositivo';

    return {
      available: hasHardware && isEnrolled,
      enrolled: isEnrolled,
      label,
      hasFaceId,
      hasFingerprint,
    };
  } catch {
    return {
      available: false,
      enrolled: false,
      label: 'Biometría',
      hasFaceId: false,
      hasFingerprint: false,
    };
  }
}

export async function authenticateWithBiometrics(
  promptMessage = 'Desbloquea Cuen-tita'
): Promise<{ success: boolean; error?: string }> {
  try {
    const caps = await getBiometricCapabilities();
    if (!caps.available) {
      return {
        success: false,
        error: 'Face ID o huella no están configurados en este dispositivo.',
      };
    }

    const result = await LocalAuthentication.authenticateAsync({
      promptMessage,
      cancelLabel: 'Usar patrón',
      fallbackLabel: 'Usar código del celular',
      disableDeviceFallback: false,
    });

    if (result.success) {
      return { success: true };
    }
    return {
      success: false,
      error: result.error === 'user_cancel' ? 'Cancelado' : 'No se pudo verificar tu identidad.',
    };
  } catch {
    return { success: false, error: 'Error al invocar biometría.' };
  }
}

export async function saveSecurePatternHash(nodes: number[]): Promise<string> {
  const hash = hashLockPattern(nodes);
  try {
    await SecureStore.setItemAsync(SECURE_PATTERN_KEY, hash);
  } catch {
    // Fallback: hash also persisted in AppLockSettings inside AsyncStorage
  }
  return hash;
}

export async function clearSecurePatternHash(): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(SECURE_PATTERN_KEY);
  } catch {
    // ignore
  }
}

export async function verifySecurePattern(
  nodes: number[],
  fallbackHash?: string
): Promise<boolean> {
  try {
    const stored = await SecureStore.getItemAsync(SECURE_PATTERN_KEY);
    if (stored) {
      return verifyLockPattern(nodes, stored);
    }
  } catch {
    // fallback below
  }
  return verifyLockPattern(nodes, fallbackHash);
}
