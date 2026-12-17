import React, { useEffect, useState } from 'react';
import {
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  APP_THEMES,
  ASSISTANT_TONES,
  buildWhatsAppFeedbackUrl,
  type AppThemeId,
  type AssistantTone,
} from '@control-gastos/core';
import { useMobileStore } from '@/context/mobile-store';
import { ModeSegmentedToggle } from '@/components/mode-segmented-toggle';
import { PatternLockPad } from '@/components/pattern-lock-pad';
import {
  authenticateWithBiometrics,
  clearSecurePatternHash,
  getBiometricCapabilities,
  saveSecurePatternHash,
  type BiometricCapabilities,
} from '@/utils/app-lock';
import { hapticSuccess } from '@/utils/haptics';

export default function MobileProfileScreen() {
  const insets = useSafeAreaInsets();
  const {
    state,
    theme,
    updateProfile,
    setPreferredTone,
    setPreferredTheme,
    setOpeningBalance,
    updateAppLock,
    exportLocalBackup,
    importLocalBackup,
    resetAllDataToZero,
    enableDailyPushReminders,
    logoutUser,
    showToast,
    cloudConfig,
    cloudConnected,
    cloudAccessPin,
    syncBusy,
    configureCloudSync,
    syncAccountWithCloud,
  } = useMobileStore();

  const [name, setName] = useState(state.profile.name);
  const [phone, setPhone] = useState(state.profile.phone);
  const [company, setCompany] = useState(state.profile.companyName || '');
  const [openPen, setOpenPen] = useState(String(state.profile.openingBalances.PEN ?? 0));
  const [fbProjectId, setFbProjectId] = useState(cloudConfig.projectId || '');
  const [fbApiKey, setFbApiKey] = useState(cloudConfig.apiKey || '');
  const [syncPin, setSyncPin] = useState(cloudAccessPin || '');
  const [feedbackCat, setFeedbackCat] = useState('💡 Nueva función');
  const [feedbackRating, setFeedbackRating] = useState(5);
  const [feedbackText, setFeedbackText] = useState('');

  // Seguridad local: Face ID / Huella / Patrón 3x3
  const [bioCaps, setBioCaps] = useState<BiometricCapabilities>({
    available: false,
    enrolled: false,
    label: 'Face ID / Huella',
    hasFaceId: false,
    hasFingerprint: false,
  });
  const [patternModalOpen, setPatternModalOpen] = useState(false);
  const [firstPattern, setFirstPattern] = useState<number[] | null>(null);
  const [patternError, setPatternError] = useState('');

  useEffect(() => {
    getBiometricCapabilities().then(setBioCaps).catch(() => {});
  }, []);

  const lock = state.appLock || {
    enabled: false,
    biometricsEnabled: false,
    patternEnabled: false,
    lockOnBackground: true,
  };

  const handleToggleBiometrics = async (next: boolean) => {
    if (next) {
      const res = await authenticateWithBiometrics(`Activar ${bioCaps.label} en Cuen-tita`);
      if (!res.success) {
        showToast({
          title: `${bioCaps.label} no disponible`,
          message: res.error || 'Configura Face ID o huella en los ajustes de tu celular.',
          variant: 'error',
        });
        return;
      }
      updateAppLock({ enabled: true, biometricsEnabled: true });
      showToast({
        title: `${bioCaps.label} activado 🔒`,
        message: 'La app se bloqueará automáticamente para proteger tus cuentas.',
        variant: 'success',
      });
    } else {
      updateAppLock({
        biometricsEnabled: false,
        enabled: Boolean(lock.patternEnabled && lock.patternHash),
      });
    }
  };

  const handlePatternSetupStep = async (nodes: number[]) => {
    if (nodes.length < 4) {
      setPatternError('Conecta al menos 4 puntos.');
      return;
    }
    if (!firstPattern) {
      setFirstPattern(nodes);
      setPatternError('');
      return;
    }
    if (nodes.join('-') !== firstPattern.join('-')) {
      setPatternError('Los patrones no coinciden. Dibújalo de nuevo.');
      setFirstPattern(null);
      return;
    }
    const hash = await saveSecurePatternHash(nodes);
    updateAppLock({
      enabled: true,
      patternEnabled: true,
      patternHash: hash,
    });
    await hapticSuccess();
    setPatternModalOpen(false);
    setFirstPattern(null);
    setPatternError('');
    showToast({
      title: 'Patrón guardado en bóveda segura 🔒',
      message: 'Tu patrón 3×3 protegerá Cuen-tita al abrir la app.',
      variant: 'success',
    });
  };

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={{ flex: 1, backgroundColor: theme.colors.bg }}
      contentContainerStyle={[
        styles.container,
        { paddingTop: insets.top + 14, paddingBottom: 44 },
      ]}
    >
      <Text style={{ color: theme.colors.textPrimary, fontSize: 24, fontWeight: '900' }}>
        Perfil &amp; Seguridad
      </Text>

      {/* Switch Personal <-> Empresa */}
      <View
        style={[
          styles.card,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.borderAccent },
        ]}
      >
        <Text style={{ color: theme.colors.textPrimary, fontWeight: '800' }}>
          Modo de cuenta activo
        </Text>
        <ModeSegmentedToggle />

        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="Tu nombre completo"
          placeholderTextColor={theme.colors.textMuted}
          style={[
            styles.input,
            {
              backgroundColor: theme.colors.bgSecondary,
              borderColor: theme.colors.border,
              color: theme.colors.textPrimary,
            },
          ]}
        />
        <TextInput
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          placeholder="Tu número de celular"
          placeholderTextColor={theme.colors.textMuted}
          style={[
            styles.input,
            {
              backgroundColor: theme.colors.bgSecondary,
              borderColor: theme.colors.border,
              color: theme.colors.textPrimary,
            },
          ]}
        />
        <TextInput
          value={company}
          onChangeText={setCompany}
          placeholder="Nombre de tu Empresa / Negocio"
          placeholderTextColor={theme.colors.textMuted}
          style={[
            styles.input,
            {
              backgroundColor: theme.colors.bgSecondary,
              borderColor: theme.colors.border,
              color: theme.colors.textPrimary,
            },
          ]}
        />
        <TextInput
          value={openPen}
          onChangeText={setOpenPen}
          keyboardType="decimal-pad"
          placeholder='Saldo inicial S/ ("Vienes de antes")'
          placeholderTextColor={theme.colors.textMuted}
          style={[
            styles.input,
            {
              backgroundColor: theme.colors.bgSecondary,
              borderColor: theme.colors.border,
              color: theme.colors.textPrimary,
            },
          ]}
        />

        <Pressable
          onPress={() => {
            updateProfile({
              name: name.trim(),
              phone: phone.trim(),
              companyName: company.trim(),
            });
            setOpeningBalance('PEN', parseFloat(openPen) || 0);
            showToast({ message: 'Perfil guardado en tu celular.', variant: 'success' });
          }}
          style={[styles.btn, { backgroundColor: theme.colors.accent }]}
        >
          <Text style={{ color: theme.colors.accentInk, fontWeight: '900' }}>
            Guardar Perfil
          </Text>
        </Pressable>
      </View>

      {/* Bloqueo Biométrico (Face ID / Huella) y Patrón 3x3 */}
      <View
        style={[
          styles.card,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.borderAccent },
        ]}
      >
        <Text style={{ color: theme.colors.accentBright, fontWeight: '900', fontSize: 15 }}>
          🔒 Bloqueo con Face ID, Huella y Patrón
        </Text>
        <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
          Todo se guarda exclusivamente en este dispositivo. Activa biometría o un patrón 3×3 para proteger tus movimientos.
        </Text>

        <View style={styles.switchRow}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: theme.colors.textPrimary, fontWeight: '800', fontSize: 13 }}>
              {bioCaps.hasFaceId ? 'Face ID (iPhone)' : bioCaps.label}
            </Text>
            <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
              {bioCaps.available
                ? 'Disponible y listo para desbloquear al instante'
                : 'Activa Face ID o Huella en Ajustes del teléfono'}
            </Text>
          </View>
          <Switch
            value={Boolean(lock.biometricsEnabled)}
            onValueChange={(v) => void handleToggleBiometrics(v)}
            trackColor={{ false: theme.colors.border, true: theme.colors.accent }}
          />
        </View>

        <View style={styles.switchRow}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: theme.colors.textPrimary, fontWeight: '800', fontSize: 13 }}>
              Patrón de desbloqueo (3×3)
            </Text>
            <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
              {lock.patternEnabled && lock.patternHash
                ? 'Patrón configurado y guardado en Keychain/Keystore'
                : 'Dibuja un patrón secreto de al menos 4 puntos'}
            </Text>
          </View>
          <Pressable
            onPress={() => {
              setFirstPattern(null);
              setPatternError('');
              setPatternModalOpen(true);
            }}
            style={{
              paddingHorizontal: 14,
              paddingVertical: 8,
              borderRadius: 999,
              backgroundColor: theme.colors.accentSoftBg,
              borderWidth: 1,
              borderColor: theme.colors.borderAccent,
            }}
          >
            <Text style={{ color: theme.colors.accentBright, fontWeight: '800', fontSize: 12 }}>
              {lock.patternEnabled ? 'Cambiar' : 'Crear'}
            </Text>
          </Pressable>
        </View>

        {lock.patternEnabled ? (
          <Pressable
            onPress={async () => {
              await clearSecurePatternHash();
              updateAppLock({
                patternEnabled: false,
                patternHash: undefined,
                enabled: Boolean(lock.biometricsEnabled),
              });
              showToast({ message: 'Patrón eliminado.', variant: 'info' });
            }}
          >
            <Text style={{ color: theme.colors.negative, fontSize: 12, fontWeight: '700' }}>
              Quitar patrón de desbloqueo
            </Text>
          </Pressable>
        ) : null}
      </View>

      {/* Selector de Tono */}
      <View
        style={[
          styles.card,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
        ]}
      >
        <Text style={{ color: theme.colors.textPrimary, fontWeight: '800' }}>
          Tono de la App
        </Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {(Object.keys(ASSISTANT_TONES) as AssistantTone[]).map((tKey) => {
            const t = ASSISTANT_TONES[tKey];
            const sel = state.profile.preferredTone === tKey;
            return (
              <Pressable
                key={tKey}
                onPress={() => setPreferredTone(tKey)}
                style={{
                  flex: 1,
                  paddingVertical: 10,
                  borderRadius: 14,
                  borderWidth: 1.5,
                  borderColor: sel ? t.accentColor : theme.colors.border,
                  backgroundColor: sel ? theme.colors.accentSoftBg : theme.colors.bgSecondary,
                  alignItems: 'center',
                }}
              >
                <Text style={{ fontSize: 18 }}>{t.emoji}</Text>
                <Text style={{ color: theme.colors.textPrimary, fontWeight: '800', fontSize: 12 }}>
                  {t.name}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Selector de Temas Públicos para Todos */}
      <View
        style={[
          styles.card,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
        ]}
      >
        <Text style={{ color: theme.colors.textPrimary, fontWeight: '800' }}>
          🎨 Personalizar Tema de la App
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {(['original', 'emerald_night', 'cyber_ocean', 'amethyst_noir', 'crimson_carbon'] as AppThemeId[]).map(
            (thId) => {
              const th = APP_THEMES[thId];
              const active = state.profile.preferredTheme === thId;
              return (
                <Pressable
                  key={thId}
                  onPress={() => setPreferredTheme(thId)}
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 9,
                    borderRadius: 12,
                    borderWidth: 1.5,
                    borderColor: active ? th.colors.accent : theme.colors.border,
                    backgroundColor: active ? theme.colors.accentSoftBg : theme.colors.bgSecondary,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  <View
                    style={{
                      width: 12,
                      height: 12,
                      borderRadius: 99,
                      backgroundColor: th.colors.accent,
                    }}
                  />
                  <Text style={{ color: theme.colors.textPrimary, fontWeight: '800', fontSize: 11 }}>
                    {th.name}
                  </Text>
                </Pressable>
              );
            }
          )}
        </View>
      </View>

      {/* Exclusivo para Wendy: Selector entre Tema Original y Negro & Rosado */}
      {state.profile.isWendyVip ? (
        <View
          style={[
            styles.card,
            { backgroundColor: theme.colors.surfaceRaised, borderColor: theme.colors.borderAccent },
          ]}
        >
          <Text style={{ color: theme.colors.accentBright, fontWeight: '900' }}>
            👑 Interfaces Exclusivas para Wendy
          </Text>
          {(['wendy_pro', 'wendy_rose', 'original'] as const).map((thId) => {
            const th = APP_THEMES[thId];
            const active = state.profile.preferredTheme === thId;
            return (
              <Pressable
                key={thId}
                onPress={() => setPreferredTheme(thId)}
                style={{
                  padding: 12,
                  borderRadius: 14,
                  borderWidth: 1.5,
                  borderColor: active ? theme.colors.accentBright : theme.colors.border,
                  backgroundColor: active ? theme.colors.accentSoftBg : theme.colors.bgSecondary,
                }}
              >
                <Text style={{ color: theme.colors.textPrimary, fontWeight: '800' }}>
                  {active ? '✓ ' : ''}{th.name}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      {/* Almacenamiento 100% Local y Respaldo en el Celular */}
      <View
        style={[
          styles.card,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
        ]}
      >
        <Text style={{ color: theme.colors.textPrimary, fontWeight: '800' }}>
          📱 100% Privado en tu Celular (Sin nube)
        </Text>
        <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
          Tus movimientos nunca salen de tu dispositivo. Si vas a cambiar de teléfono, exporta tu archivo de respaldo aquí.
        </Text>

        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Pressable
            onPress={() => void exportLocalBackup()}
            style={[styles.btn, { flex: 1, backgroundColor: theme.colors.accent }]}
          >
            <Text style={{ color: theme.colors.accentInk, fontWeight: '900', fontSize: 12 }}>
              💾 Exportar Respaldo
            </Text>
          </Pressable>
          <Pressable
            onPress={() => void importLocalBackup()}
            style={[
              styles.btn,
              {
                flex: 1,
                backgroundColor: theme.colors.bgSecondary,
                borderWidth: 1,
                borderColor: theme.colors.borderAccent,
              },
            ]}
          >
            <Text style={{ color: theme.colors.accentBright, fontWeight: '800', fontSize: 12 }}>
              📂 Restaurar
            </Text>
          </Pressable>
        </View>

        <Pressable
          onPress={() => void enableDailyPushReminders()}
          style={[
            styles.btn,
            { backgroundColor: theme.colors.accentSoftBg, marginTop: 2 },
          ]}
        >
          <Text style={{ color: theme.colors.accentBright, fontWeight: '800', fontSize: 12 }}>
            🔔 Activar Recordatorios Locales Diarios
          </Text>
        </Pressable>
      </View>

      {/* Sincronización de Cuenta con la App Web (iPhone · Android · Web) */}
      <View
        style={[
          styles.card,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
        ]}
      >
        <Text style={{ color: theme.colors.textPrimary, fontWeight: '800' }}>
          ☁️ Misma Cuenta en iPhone, Android y Web
        </Text>
        <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
          {cloudConnected
            ? 'Nube conectada: tus cambios se guardan primero en tu celular y se sincronizan con tu App Web.'
            : 'Opcional: ingresa tu Project ID y API Key de Firebase + una clave personal para entrar con la misma cuenta en la Web.'}
        </Text>

        <TextInput
          value={fbProjectId}
          onChangeText={setFbProjectId}
          placeholder="Firebase Project ID"
          placeholderTextColor={theme.colors.textMuted}
          autoCapitalize="none"
          style={[
            styles.input,
            {
              backgroundColor: theme.colors.bgSecondary,
              borderColor: theme.colors.border,
              color: theme.colors.textPrimary,
            },
          ]}
        />
        <TextInput
          value={fbApiKey}
          onChangeText={setFbApiKey}
          placeholder="Firebase Web API Key"
          placeholderTextColor={theme.colors.textMuted}
          secureTextEntry
          autoCapitalize="none"
          style={[
            styles.input,
            {
              backgroundColor: theme.colors.bgSecondary,
              borderColor: theme.colors.border,
              color: theme.colors.textPrimary,
            },
          ]}
        />
        <TextInput
          value={syncPin}
          onChangeText={setSyncPin}
          placeholder="Clave de cuenta (4 a 12 caracteres)"
          placeholderTextColor={theme.colors.textMuted}
          secureTextEntry
          autoCapitalize="none"
          style={[
            styles.input,
            {
              backgroundColor: theme.colors.bgSecondary,
              borderColor: theme.colors.border,
              color: theme.colors.textPrimary,
            },
          ]}
        />

        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Pressable
            disabled={syncBusy}
            onPress={() =>
              void configureCloudSync({ projectId: fbProjectId, apiKey: fbApiKey }, syncPin)
            }
            style={[styles.btn, { flex: 1, backgroundColor: theme.colors.accent }]}
          >
            <Text style={{ color: theme.colors.accentInk, fontWeight: '900', fontSize: 12 }}>
              Guardar Nube
            </Text>
          </Pressable>
          <Pressable
            disabled={syncBusy}
            onPress={() => void syncAccountWithCloud('auto', syncPin)}
            style={[
              styles.btn,
              {
                flex: 1,
                backgroundColor: theme.colors.bgSecondary,
                borderWidth: 1,
                borderColor: theme.colors.borderAccent,
              },
            ]}
          >
            <Text style={{ color: theme.colors.accentBright, fontWeight: '800', fontSize: 12 }}>
              {syncBusy ? 'Sincronizando...' : '🔄 Sincronizar'}
            </Text>
          </Pressable>
        </View>

        <Pressable
          onPress={() => resetAllDataToZero()}
          style={[
            styles.btn,
            { backgroundColor: 'rgba(245,158,11,0.16)', marginTop: 4 },
          ]}
        >
          <Text style={{ color: '#fbbf24', fontWeight: '800', fontSize: 12 }}>
            🧹 Borrar movimientos y empezar desde cero
          </Text>
        </Pressable>

        <Pressable
          onPress={() => void logoutUser()}
          style={[
            styles.btn,
            { backgroundColor: 'rgba(248,113,113,0.16)', marginTop: 4 },
          ]}
        >
          <Text style={{ color: theme.colors.negative, fontWeight: '800' }}>
            Cerrar sesión
          </Text>
        </Pressable>
      </View>

      {/* Recomendaciones y Sugerencias al WhatsApp del Creador */}
      <View
        style={[
          styles.card,
          { backgroundColor: theme.colors.surfaceRaised, borderColor: theme.colors.borderAccent },
        ]}
      >
        <Text style={{ color: theme.colors.textPrimary, fontWeight: '900' }}>
          💬 Recomendaciones y Sugerencias (WhatsApp)
        </Text>
        <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
          Envía tus ideas, mejoras o comentarios directamente al creador F.G por WhatsApp.
        </Text>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {['💡 Nueva función', '🎨 Diseño / Tema', '🐞 Reportar error', '⭐ Opinión'].map((cat) => (
            <Pressable
              key={cat}
              onPress={() => setFeedbackCat(cat)}
              style={{
                paddingHorizontal: 10,
                paddingVertical: 6,
                borderRadius: 99,
                borderWidth: 1,
                borderColor: feedbackCat === cat ? theme.colors.accentBright : theme.colors.border,
                backgroundColor:
                  feedbackCat === cat ? theme.colors.accentSoftBg : theme.colors.bgSecondary,
              }}
            >
              <Text style={{ color: theme.colors.textPrimary, fontSize: 11, fontWeight: '700' }}>
                {cat}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          {[1, 2, 3, 4, 5].map((star) => (
            <Pressable key={star} onPress={() => setFeedbackRating(star)}>
              <Text style={{ fontSize: 20 }}>{star <= feedbackRating ? '⭐' : '☆'}</Text>
            </Pressable>
          ))}
        </View>

        <TextInput
          value={feedbackText}
          onChangeText={setFeedbackText}
          placeholder="Escribe tu recomendación o sugerencia..."
          placeholderTextColor={theme.colors.textMuted}
          multiline
          style={[
            styles.input,
            {
              minHeight: 70,
              textAlignVertical: 'top',
              backgroundColor: theme.colors.bgSecondary,
              borderColor: theme.colors.border,
              color: theme.colors.textPrimary,
            },
          ]}
        />

        <Pressable
          onPress={() => {
            if (!feedbackText.trim()) {
              showToast({
                title: 'Escribe tu mensaje',
                message: 'Cuéntanos tu recomendación antes de abrir WhatsApp.',
                variant: 'info',
              });
              return;
            }
            const url = buildWhatsAppFeedbackUrl({
              userName: state.profile.name,
              category: feedbackCat,
              rating: feedbackRating,
              message: feedbackText,
              platform: Platform.OS === 'ios' ? 'iPhone' : 'Android',
            });
            void Linking.openURL(url);
            setFeedbackText('');
          }}
          style={[styles.btn, { backgroundColor: '#25D366' }]}
        >
          <Text style={{ color: '#052e16', fontWeight: '900', fontSize: 13 }}>
            💬 Enviar recomendación por WhatsApp
          </Text>
        </Pressable>
      </View>

      {/* Modal para dibujar y confirmar Patrón 3x3 */}
      <Modal
        visible={patternModalOpen}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setPatternModalOpen(false)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: theme.colors.bg,
            alignItems: 'center',
            justifyContent: 'center',
            padding: 24,
            gap: 16,
          }}
        >
          <Text style={{ color: theme.colors.textPrimary, fontSize: 20, fontWeight: '900' }}>
            {firstPattern ? 'Confirma tu patrón' : 'Dibuja tu patrón secreto'}
          </Text>
          <Text style={{ color: theme.colors.textSecondary, fontSize: 13, textAlign: 'center' }}>
            {firstPattern
              ? 'Vuelve a dibujarlo exactamente igual para guardarlo.'
              : 'Conecta al menos 4 puntos en la cuadrícula.'}
          </Text>

          <PatternLockPad
            accentColor={theme.colors.accent}
            accentBright={theme.colors.accentBright}
            surfaceColor={theme.colors.surface}
            borderColor={theme.colors.border}
            errorColor={theme.colors.negative}
            hasError={Boolean(patternError)}
            onComplete={(nodes) => void handlePatternSetupStep(nodes)}
          />

          {patternError ? (
            <Text style={{ color: theme.colors.negative, fontWeight: '700', fontSize: 13 }}>
              {patternError}
            </Text>
          ) : null}

          <Pressable
            onPress={() => {
              setPatternModalOpen(false);
              setFirstPattern(null);
              setPatternError('');
            }}
            style={{ marginTop: 12, padding: 12 }}
          >
            <Text style={{ color: theme.colors.textSecondary, fontWeight: '700' }}>Cancelar</Text>
          </Pressable>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    gap: 14,
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 15,
    gap: 10,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 4,
  },
  input: {
    borderRadius: 13,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
  },
  btn: {
    paddingVertical: 13,
    borderRadius: 999,
    alignItems: 'center',
  },
});
