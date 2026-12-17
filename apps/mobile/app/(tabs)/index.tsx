import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  APP_BRAND,
  buildStreakIncentiveCopy,
  computeBalancesByCurrency,
  computeCategoryBreakdown,
  computeWeekActivityFlags,
  formatMoney,
  getGreetingByHour,
  type CurrencyCode,
} from '@control-gastos/core';
import { useMobileStore } from '@/context/mobile-store';
import { getUniverseAsset } from '@/assets-map';
import { ModeSegmentedToggle } from '@/components/mode-segmented-toggle';
import { hapticMedium, hapticSelection } from '@/utils/haptics';

const WEEK_DAYS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

export default function MobileHomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    state,
    theme,
    isLoggedIn,
    registerUser,
    importLocalBackup,
    deleteTransaction,
    openWendyLetter,
    triggerWendyFgNotification,
    setPreferredTheme,
  } = useMobileStore();

  const [nameInput, setNameInput] = useState('');
  const [phoneInput, setPhoneInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [accessPinInput, setAccessPinInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [activeCurrency, setActiveCurrency] = useState<CurrencyCode>('PEN');

  const currentYm = new Date().toISOString().slice(0, 7);
  const activeMode = state.profile.activeMode;

  const balances = useMemo(
    () =>
      computeBalancesByCurrency(
        state.transactions,
        activeMode,
        state.profile.openingBalances,
        currentYm
      ),
    [state.transactions, activeMode, state.profile.openingBalances, currentYm]
  );

  const weekActivity = useMemo(
    () => computeWeekActivityFlags(state.transactions),
    [state.transactions]
  );
  const todayMonIdx = (new Date().getDay() + 6) % 7;
  const streakCopy = useMemo(
    () =>
      buildStreakIncentiveCopy({
        name: state.profile.name,
        streakDays: state.profile.streakDays,
        hasLoggedToday: Boolean(weekActivity[todayMonIdx]),
        tone: state.profile.preferredTone,
        isWendyVip: state.profile.isWendyVip,
      }),
    [
      state.profile.name,
      state.profile.streakDays,
      state.profile.preferredTone,
      state.profile.isWendyVip,
      weekActivity,
      todayMonIdx,
    ]
  );

  const primaryBalance =
    balances.find((b) => b.currency === activeCurrency) || balances[0];
  const secondaryBalance = balances.find((b) => b.currency !== primaryBalance?.currency);

  const breakdown = useMemo(
    () =>
      computeCategoryBreakdown(
        state.transactions,
        state.categories,
        activeMode,
        primaryBalance?.currency || 'PEN',
        currentYm
      ),
    [state.transactions, state.categories, activeMode, primaryBalance?.currency, currentYm]
  );

  if (!isLoggedIn) {
    return (
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        style={{ flex: 1, backgroundColor: theme.colors.bg }}
        contentContainerStyle={[
          styles.authContainer,
          { paddingTop: insets.top + 32, paddingBottom: insets.bottom + 32 },
        ]}
      >
        <View
          style={[
            styles.authCard,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.borderAccent,
            },
          ]}
        >
          <Image
            source={getUniverseAsset('logo_circle.png')}
            style={styles.authLogo}
            contentFit="contain"
          />
          <Text style={[styles.authTitle, { color: theme.colors.textPrimary }]}>
            {APP_BRAND.name} · {APP_BRAND.tagline}
          </Text>
          <Text style={[styles.authSubtitle, { color: theme.colors.textSecondary }]}>
            Registra tus datos para comenzar. Todo se guarda de forma privada y segura directamente en tu celular.
          </Text>

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: theme.colors.textMuted }]}>
              Nombre y Apellido
            </Text>
            <TextInput
              value={nameInput}
              onChangeText={setNameInput}
              placeholder="Ej: Tu nombre y apellido"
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
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: theme.colors.textMuted }]}>
              Número de celular
            </Text>
            <TextInput
              value={phoneInput}
              onChangeText={setPhoneInput}
              keyboardType="phone-pad"
              placeholder="9 dígitos"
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
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: theme.colors.textMuted }]}>
              Correo electrónico (Google / personal)
            </Text>
            <TextInput
              value={emailInput}
              onChangeText={setEmailInput}
              keyboardType="email-address"
              autoCapitalize="none"
              placeholder="tu.correo@gmail.com"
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
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: theme.colors.textMuted }]}>
              Clave de cuenta (opcional · misma cuenta en iPhone, Android y Web)
            </Text>
            <TextInput
              value={accessPinInput}
              onChangeText={setAccessPinInput}
              secureTextEntry
              autoCapitalize="none"
              placeholder="Ej: 4 a 12 caracteres"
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
          </View>

          {authError ? (
            <Text style={{ color: theme.colors.negative, fontSize: 12, fontWeight: '700' }}>
              {authError}
            </Text>
          ) : null}

          <Pressable
            onPress={async () => {
              if (nameInput.trim().length < 2) {
                setAuthError('Ingresa tu nombre para continuar.');
                return;
              }
              if (phoneInput.replace(/\D+/g, '').length < 9) {
                setAuthError('Ingresa un número de celular válido.');
                return;
              }
              setAuthError('');
              hapticMedium();
              await registerUser({
                name: nameInput.trim(),
                phone: phoneInput.trim(),
                email: emailInput.trim(),
                accessPin: accessPinInput.trim() || undefined,
              });
            }}
            style={[styles.primaryBtn, { backgroundColor: theme.colors.accent }]}
          >
            <Text style={[styles.primaryBtnText, { color: theme.colors.accentInk }]}>
              Entrar a mi Universo Financiero
            </Text>
          </Pressable>

          <Pressable
            onPress={() => void importLocalBackup()}
            style={{
              marginTop: 10,
              paddingVertical: 12,
              borderRadius: 14,
              borderWidth: 1,
              borderColor: theme.colors.border,
              alignItems: 'center',
            }}
          >
            <Text style={{ color: theme.colors.textSecondary, fontWeight: '700', fontSize: 12 }}>
              📂 ¿Ya tienes cuenta en la Web? Importar respaldo (.json)
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    );
  }

  const recentTxs = state.transactions
    .filter((t) => t.mode === activeMode)
    .slice(0, 8);

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.bg }}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: insets.top + 14, paddingBottom: 110 },
        ]}
      >
        {/* Top Greeting & Avatar */}
        <View style={styles.headerRow}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.greeting, { color: theme.colors.textPrimary }]}>
              {getGreetingByHour(state.profile.name)} 👋
            </Text>
            <Text style={{ color: theme.colors.textMuted, fontSize: 12, marginTop: 2 }}>
              {new Date().toLocaleDateString('es-PE', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
              })}{' '}
              {state.profile.isWendyVip ? '· Edición VIP F.G ✨' : ''}
            </Text>
          </View>

          <Pressable
            onPress={() => router.push('/universe-modal')}
            style={[
              styles.avatarCircle,
              {
                backgroundColor: theme.colors.accentSoftBg,
                borderColor: theme.colors.borderAccent,
              },
            ]}
          >
            <Text style={{ color: theme.colors.accentBright, fontWeight: '800' }}>
              {(state.profile.name || 'A')[0]?.toUpperCase()}
            </Text>
          </Pressable>
        </View>

        {/* Personal <-> Empresa Switch */}
        <ModeSegmentedToggle />

        {/* Exclusive Wendy Quick Strip */}
        {state.profile.isWendyVip ? (
          <View
            style={[
              styles.wendyQuickBar,
              {
                backgroundColor: theme.colors.surfaceRaised,
                borderColor: theme.colors.borderAccent,
              },
            ]}
          >
            <Pressable onPress={openWendyLetter} style={styles.wendyChip}>
              <Text style={{ color: theme.colors.accentBright, fontSize: 12, fontWeight: '800' }}>
                💌 Carta F.G
              </Text>
            </Pressable>
            <Pressable
              onPress={() => void triggerWendyFgNotification()}
              style={styles.wendyChip}
            >
              <Text style={{ color: theme.colors.accentBright, fontSize: 12, fontWeight: '800' }}>
                ✨ Saludo F.G
              </Text>
            </Pressable>
            <Pressable
              onPress={() => {
                const next =
                  state.profile.preferredTheme === 'wendy_rose'
                    ? 'wendy_pro'
                    : state.profile.preferredTheme === 'wendy_pro'
                    ? 'original'
                    : 'wendy_rose';
                setPreferredTheme(next);
              }}
              style={styles.wendyChip}
            >
              <Text style={{ color: theme.colors.accentBright, fontSize: 12, fontWeight: '800' }}>
                {state.profile.preferredTheme === 'wendy_pro'
                  ? '👑 Wendy Pro'
                  : state.profile.preferredTheme === 'wendy_rose'
                  ? '🌸 Negro & Rosa'
                  : '✨ Clásico'}
              </Text>
            </Pressable>
          </View>
        ) : null}

        {/* Ranking + Streak Gamification */}
        <View style={styles.gamificationRow}>
          <View
            style={[
              styles.card,
              {
                flex: 1,
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.borderAccent,
              },
            ]}
          >
            <Text style={[styles.microLabel, { color: theme.colors.textMuted }]}>
              TU RANKING
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 6 }}>
              <View>
                <Text selectable style={[styles.kpiBig, { color: theme.colors.textPrimary }]}>
                  {state.profile.rankingPoints} pts
                </Text>
                <Text style={{ color: theme.colors.accentBright, fontSize: 11, fontWeight: '700' }}>
                  {state.profile.rankingPosition > 0
                    ? `Puesto #${state.profile.rankingPosition} este mes`
                    : 'Empieza hoy'}
                </Text>
              </View>
              <Image
                source={getUniverseAsset('proyeccion.png')}
                style={{ width: 44, height: 44 }}
                contentFit="contain"
              />
            </View>
          </View>

          <View
            style={[
              styles.card,
              {
                flex: 1,
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
              },
            ]}
          >
            <Text style={[styles.microLabel, { color: theme.colors.textMuted }]}>
              {streakCopy.badge.toUpperCase()}
            </Text>
            <Text style={[styles.streakTitle, { color: theme.colors.textPrimary }]}>
              {streakCopy.emoji} {streakCopy.headline}
            </Text>
            <Text
              numberOfLines={2}
              style={{ color: theme.colors.textMuted, fontSize: 10.5, marginTop: 2 }}
            >
              {streakCopy.subtext}
            </Text>
            <View style={styles.weekDotsRow}>
              {WEEK_DAYS.map((d, idx) => (
                <View key={`${d}-${idx}`} style={{ alignItems: 'center', gap: 3 }}>
                  <Text style={{ color: theme.colors.textMuted, fontSize: 9 }}>{d}</Text>
                  <View
                    style={{
                      width: 7,
                      height: 7,
                      borderRadius: 99,
                      backgroundColor: weekActivity[idx] ? theme.colors.accent : theme.colors.border,
                    }}
                  />
                </View>
              ))}
            </View>
          </View>
        </View>

        {/* Stacked Multi-Currency Balance Cards */}
        <View>
          {secondaryBalance ? (
            <Pressable
              onPress={() => {
                hapticSelection();
                setActiveCurrency(secondaryBalance.currency);
              }}
              style={[
                styles.peekCurrencyCard,
                {
                  backgroundColor: theme.colors.bgSecondary,
                  borderColor: theme.colors.border,
                },
              ]}
            >
              <Text style={{ color: theme.colors.textSecondary, fontSize: 12, fontWeight: '800' }}>
                {secondaryBalance.currency} · Toca para cambiar ({formatMoney(secondaryBalance.available, secondaryBalance.currency)})
              </Text>
            </Pressable>
          ) : null}

          <View
            style={[
              styles.heroBalanceCard,
              {
                backgroundColor: theme.colors.surfaceRaised,
                borderColor: theme.colors.borderAccent,
              },
            ]}
          >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ color: theme.colors.accentBright, fontSize: 12, fontWeight: '800' }}>
                {primaryBalance?.currency || 'PEN'} · Saldo disponible
              </Text>
              <Text style={{ color: theme.colors.textMuted, fontSize: 11, textTransform: 'uppercase' }}>
                Modo {activeMode}
              </Text>
            </View>

            <Text
              selectable
              style={[styles.heroAmount, { color: theme.colors.textPrimary }]}
            >
              {formatMoney(primaryBalance?.available ?? 0, primaryBalance?.currency || 'PEN')}
            </Text>

            {activeMode === 'personal' && (primaryBalance?.openingBalance ?? 0) > 0 ? (
              <Text style={{ color: theme.colors.textMuted, fontSize: 11, marginTop: 2 }}>
                Vienes de antes: +{formatMoney(primaryBalance!.openingBalance, primaryBalance!.currency)}
              </Text>
            ) : null}

            <View style={styles.incExpRow}>
              <Text style={{ color: theme.colors.positive, fontSize: 13, fontWeight: '800', fontVariant: ['tabular-nums'] }}>
                ↙ Ingresos {formatMoney(primaryBalance?.totalIncome ?? 0, primaryBalance?.currency || 'PEN')}
              </Text>
              <Text style={{ color: theme.colors.negative, fontSize: 13, fontWeight: '800', fontVariant: ['tabular-nums'] }}>
                ↗ Gastos {formatMoney(primaryBalance?.totalSpent ?? 0, primaryBalance?.currency || 'PEN')}
              </Text>
            </View>
          </View>
        </View>

        {/* Category Breakdown */}
        <View
          style={[
            styles.card,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
            },
          ]}
        >
          <Text style={[styles.microLabel, { color: theme.colors.textMuted }]}>
            POR CATEGORÍA ({primaryBalance?.currency || 'PEN'})
          </Text>
          {breakdown.length === 0 ? (
            <Text style={{ color: theme.colors.textMuted, fontSize: 13, marginTop: 10 }}>
              Sin gastos registrados este mes en modo {activeMode}.
            </Text>
          ) : (
            <View style={{ gap: 10, marginTop: 10 }}>
              {breakdown.map((item) => (
                <View key={item.categoryId} style={{ gap: 4 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text style={{ color: theme.colors.textPrimary, fontSize: 13, fontWeight: '700' }}>
                      {item.emoji} {item.name}
                    </Text>
                    <Text
                      selectable
                      style={{
                        color: theme.colors.textSecondary,
                        fontSize: 13,
                        fontWeight: '700',
                        fontVariant: ['tabular-nums'],
                      }}
                    >
                      {formatMoney(item.amount, primaryBalance?.currency || 'PEN')} ({item.percentage}%)
                    </Text>
                  </View>
                  <View style={{ height: 7, backgroundColor: '#00000055', borderRadius: 99, overflow: 'hidden' }}>
                    <View
                      style={{
                        width: `${Math.min(100, item.percentage)}%`,
                        height: '100%',
                        backgroundColor: item.color,
                        borderRadius: 99,
                      }}
                    />
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Recent Movements */}
        <View
          style={[
            styles.card,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
            },
          ]}
        >
          <Text style={[styles.microLabel, { color: theme.colors.textMuted, marginBottom: 8 }]}>
            MOVIMIENTOS RECIENTES
          </Text>
          {recentTxs.map((tx) => {
            const cat = state.categories.find((c) => c.id === tx.categoryId);
            return (
              <View
                key={tx.id}
                style={[styles.txRow, { borderBottomColor: theme.colors.border }]}
              >
                <Text style={{ fontSize: 20 }}>{cat?.emoji || '💫'}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: theme.colors.textPrimary, fontSize: 13, fontWeight: '700' }}>
                    {tx.description}
                  </Text>
                  <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                    {cat?.name || tx.categoryId} · {tx.dateIso.slice(0, 10)}
                  </Text>
                </View>
                <Pressable onLongPress={() => deleteTransaction(tx.id)}>
                  <Text
                    selectable
                    style={{
                      color: tx.type === 'income' ? theme.colors.positive : theme.colors.negative,
                      fontWeight: '800',
                      fontSize: 13,
                      fontVariant: ['tabular-nums'],
                    }}
                  >
                    {tx.type === 'income' ? '+' : '-'}
                    {formatMoney(tx.amount, tx.currency)}
                  </Text>
                </Pressable>
              </View>
            );
          })}
        </View>
      </ScrollView>

      {/* Floating + Registrar Button */}
      <Pressable
        onPress={() => {
          hapticMedium();
          router.push('/add-transaction');
        }}
        style={[
          styles.fab,
          {
            backgroundColor: theme.colors.accent,
            bottom: 18,
          },
        ]}
      >
        <Text style={{ color: theme.colors.accentInk, fontSize: 14, fontWeight: '900' }}>
          + Registrar movimiento
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  authContainer: {
    paddingHorizontal: 20,
    justifyContent: 'center',
  },
  authCard: {
    borderRadius: 26,
    borderWidth: 1,
    padding: 24,
    gap: 14,
    alignItems: 'center',
  },
  authLogo: {
    width: 72,
    height: 72,
    borderRadius: 36,
  },
  authTitle: {
    fontSize: 21,
    fontWeight: '900',
    textAlign: 'center',
  },
  authSubtitle: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  fieldGroup: {
    width: '100%',
    gap: 5,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
  },
  input: {
    width: '100%',
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
  },
  primaryBtn: {
    width: '100%',
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 6,
  },
  primaryBtnText: {
    fontSize: 14,
    fontWeight: '900',
  },
  scrollContent: {
    paddingHorizontal: 16,
    gap: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  greeting: {
    fontSize: 22,
    fontWeight: '900',
  },
  avatarCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wendyQuickBar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 8,
    paddingHorizontal: 8,
  },
  wendyChip: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  gamificationRow: {
    flexDirection: 'row',
    gap: 10,
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 15,
  },
  microLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  kpiBig: {
    fontSize: 20,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  streakTitle: {
    fontSize: 14,
    fontWeight: '800',
    marginTop: 6,
  },
  weekDotsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  peekCurrencyCard: {
    marginHorizontal: 10,
    marginBottom: -10,
    paddingTop: 9,
    paddingBottom: 16,
    paddingHorizontal: 16,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    borderWidth: 1,
  },
  heroBalanceCard: {
    borderRadius: 22,
    borderWidth: 1.5,
    padding: 18,
  },
  heroAmount: {
    fontSize: 32,
    fontWeight: '900',
    marginTop: 6,
    fontVariant: ['tabular-nums'],
  },
  incExpRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 14,
    flexWrap: 'wrap',
    gap: 8,
  },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  fab: {
    position: 'absolute',
    alignSelf: 'center',
    paddingHorizontal: 26,
    paddingVertical: 13,
    borderRadius: 999,
    boxShadow: '0 8px 24px rgba(0,0,0,0.45)',
  },
});
