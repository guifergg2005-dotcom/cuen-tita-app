import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import {
  analyzeWeeklyFinancesWithGemini,
  ASSISTANT_TONES,
  computeBalancesByCurrency,
  computeCategoryBreakdown,
  computeWeeklySummaryStats,
  formatMoney,
  UNIVERSE_WORLDS,
  type WeeklyAiReport,
} from '@control-gastos/core';
import { useMobileStore } from '@/context/mobile-store';

export default function MobileWorldDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const {
    state,
    theme,
    addSavingsGoal,
    addSavingsInstallment,
    addFixedExpense,
    toggleFixedExpensePaid,
    addReceivable,
    registerReceivablePayment,
    connectDuoPartner,
    addDuoSharedExpense,
  } = useMobileStore();

  const worldMeta = UNIVERSE_WORLDS.find((w) => w.id === id);
  const mode = state.profile.activeMode;
  const currency = state.profile.defaultCurrency;
  const currentYm = new Date().toISOString().slice(0, 7);

  const [titleInput, setTitleInput] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [extraInput, setExtraInput] = useState('');
  const [weeklyReport, setWeeklyReport] = useState<WeeklyAiReport | null>(null);
  const [weeklyBusy, setWeeklyBusy] = useState(false);

  const weeklyStats = useMemo(
    () =>
      computeWeeklySummaryStats({
        transactions: state.transactions,
        categories: state.categories,
        mode,
        currency,
      }),
    [state.transactions, state.categories, mode, currency]
  );

  const runWeeklyAi = async () => {
    setWeeklyBusy(true);
    try {
      const report = await analyzeWeeklyFinancesWithGemini({
        apiKey: process.env.EXPO_PUBLIC_GEMINI_API_KEY || '',
        transactions: state.transactions,
        categories: state.categories,
        mode,
        currency,
        tone: state.profile.preferredTone,
        userName: state.profile.name,
        isWendyVip: state.profile.isWendyVip,
      });
      setWeeklyReport(report);
    } finally {
      setWeeklyBusy(false);
    }
  };

  const balances = useMemo(
    () =>
      computeBalancesByCurrency(
        state.transactions,
        mode,
        state.profile.openingBalances,
        currentYm
      ),
    [state.transactions, mode, state.profile.openingBalances, currentYm]
  );
  const primary = balances.find((b) => b.currency === currency) || balances[0];
  const breakdown = useMemo(
    () =>
      computeCategoryBreakdown(
        state.transactions,
        state.categories,
        mode,
        currency,
        currentYm
      ),
    [state.transactions, state.categories, mode, currency, currentYm]
  );

  return (
    <>
      <Stack.Screen options={{ title: worldMeta?.label || 'Mundo Financiero' }} />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        style={{ flex: 1, backgroundColor: theme.colors.bg }}
        contentContainerStyle={styles.container}
      >
        <Text style={{ color: theme.colors.textSecondary, fontSize: 13 }}>
          {worldMeta?.description} · Modo {mode.toUpperCase()}
        </Text>

        {id === 'ahorro' ? (
          <View style={{ gap: 12 }}>
            <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.borderAccent }]}>
              <TextInput
                value={titleInput}
                onChangeText={setTitleInput}
                placeholder="Nombre de tu meta"
                placeholderTextColor={theme.colors.textMuted}
                style={[styles.input, { color: theme.colors.textPrimary, borderColor: theme.colors.border }]}
              />
              <TextInput
                value={amountInput}
                onChangeText={setAmountInput}
                keyboardType="decimal-pad"
                placeholder="Monto objetivo"
                placeholderTextColor={theme.colors.textMuted}
                style={[styles.input, { color: theme.colors.textPrimary, borderColor: theme.colors.border }]}
              />
              <Pressable
                onPress={() => {
                  const target = parseFloat(amountInput);
                  if (titleInput.trim() && target > 0) {
                    addSavingsGoal({ name: titleInput.trim(), targetAmount: target, currency });
                    setTitleInput('');
                    setAmountInput('');
                  }
                }}
                style={[styles.btn, { backgroundColor: theme.colors.accent }]}
              >
                <Text style={{ color: theme.colors.accentInk, fontWeight: '900' }}>+ Crear Meta</Text>
              </Pressable>
            </View>

            {state.savingsGoals
              .filter((g) => g.mode === mode)
              .map((g) => (
                <View key={g.id} style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
                  <Text style={{ color: theme.colors.textPrimary, fontWeight: '800', fontSize: 15 }}>{g.name}</Text>
                  <Text style={{ color: theme.colors.accentBright, fontVariant: ['tabular-nums'] }}>
                    {formatMoney(g.currentAmount, g.currency)} / {formatMoney(g.targetAmount, g.currency)}
                  </Text>
                  <Pressable
                    onPress={() => addSavingsInstallment(g.id, 50, 'Abono móvil')}
                    style={[styles.btn, { backgroundColor: theme.colors.accentSoftBg }]}
                  >
                    <Text style={{ color: theme.colors.accentBright, fontWeight: '800' }}>+ Abonar {formatMoney(50, g.currency)}</Text>
                  </Pressable>
                </View>
              ))}
          </View>
        ) : null}

        {id === 'fijos' ? (
          <View style={{ gap: 12 }}>
            <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.borderAccent }]}>
              <TextInput
                value={titleInput}
                onChangeText={setTitleInput}
                placeholder="Concepto fijo (ej: Luz, Alquiler)"
                placeholderTextColor={theme.colors.textMuted}
                style={[styles.input, { color: theme.colors.textPrimary, borderColor: theme.colors.border }]}
              />
              <TextInput
                value={amountInput}
                onChangeText={setAmountInput}
                keyboardType="decimal-pad"
                placeholder="Monto mensual"
                placeholderTextColor={theme.colors.textMuted}
                style={[styles.input, { color: theme.colors.textPrimary, borderColor: theme.colors.border }]}
              />
              <Pressable
                onPress={() => {
                  const amt = parseFloat(amountInput);
                  if (titleInput.trim() && amt > 0) {
                    addFixedExpense({
                      name: titleInput.trim(),
                      amount: amt,
                      currency,
                      categoryId: 'servicios',
                      dueDayOfMonth: 15,
                    });
                    setTitleInput('');
                    setAmountInput('');
                  }
                }}
                style={[styles.btn, { backgroundColor: theme.colors.accent }]}
              >
                <Text style={{ color: theme.colors.accentInk, fontWeight: '900' }}>+ Agregar Pago Fijo</Text>
              </Pressable>
            </View>

            {state.fixedExpenses
              .filter((f) => f.mode === mode)
              .map((f) => {
                const paid = f.paidMonths.includes(currentYm);
                return (
                  <Pressable
                    key={f.id}
                    onPress={() => toggleFixedExpensePaid(f.id, currentYm)}
                    style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
                  >
                    <Text style={{ color: theme.colors.textPrimary, fontWeight: '800' }}>
                      {paid ? '✅ ' : '⏳ '}{f.name} (Día {f.dueDayOfMonth})
                    </Text>
                    <Text style={{ color: theme.colors.accentBright, fontWeight: '800' }}>
                      {formatMoney(f.amount, f.currency)} · {paid ? 'Pagado' : 'Toca para marcar pagado'}
                    </Text>
                  </Pressable>
                );
              })}
          </View>
        ) : null}

        {id === 'cobros' ? (
          <View style={{ gap: 12 }}>
            <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.borderAccent }]}>
              <TextInput
                value={titleInput}
                onChangeText={setTitleInput}
                placeholder="Quién te debe"
                placeholderTextColor={theme.colors.textMuted}
                style={[styles.input, { color: theme.colors.textPrimary, borderColor: theme.colors.border }]}
              />
              <TextInput
                value={extraInput}
                onChangeText={setExtraInput}
                placeholder="Concepto"
                placeholderTextColor={theme.colors.textMuted}
                style={[styles.input, { color: theme.colors.textPrimary, borderColor: theme.colors.border }]}
              />
              <TextInput
                value={amountInput}
                onChangeText={setAmountInput}
                keyboardType="decimal-pad"
                placeholder="Monto"
                placeholderTextColor={theme.colors.textMuted}
                style={[styles.input, { color: theme.colors.textPrimary, borderColor: theme.colors.border }]}
              />
              <Pressable
                onPress={() => {
                  const amt = parseFloat(amountInput);
                  if (titleInput.trim() && amt > 0) {
                    addReceivable({
                      debtorName: titleInput.trim(),
                      concept: extraInput.trim() || 'Por cobrar',
                      amount: amt,
                      currency,
                    });
                    setTitleInput('');
                    setExtraInput('');
                    setAmountInput('');
                  }
                }}
                style={[styles.btn, { backgroundColor: theme.colors.accent }]}
              >
                <Text style={{ color: theme.colors.accentInk, fontWeight: '900' }}>+ Registrar Cuenta por Cobrar</Text>
              </Pressable>
            </View>

            {state.receivables
              .filter((r) => r.mode === mode)
              .map((r) => {
                const pending = Math.max(0, r.amount - r.paidAmount);
                return (
                  <Pressable
                    key={r.id}
                    onPress={() => pending > 0 && registerReceivablePayment(r.id, pending)}
                    style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
                  >
                    <Text style={{ color: theme.colors.textPrimary, fontWeight: '800' }}>{r.debtorName} · {r.concept}</Text>
                    <Text style={{ color: theme.colors.accentBright, fontWeight: '800' }}>
                      Pendiente: {formatMoney(pending, r.currency)} {pending > 0 ? '(toca para liquidar)' : '✓ Pagado'}
                    </Text>
                  </Pressable>
                );
              })}
          </View>
        ) : null}

        {id === 'duo' ? (
          <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.borderAccent }]}>
            <Text style={{ color: theme.colors.textPrimary, fontWeight: '800' }}>
              Código Dúo: {state.duo.inviteCode}
            </Text>
            <TextInput
              value={titleInput}
              onChangeText={setTitleInput}
              placeholder="Nombre de tu pareja o socio"
              placeholderTextColor={theme.colors.textMuted}
              style={[styles.input, { color: theme.colors.textPrimary, borderColor: theme.colors.border }]}
            />
            <Pressable
              onPress={() => titleInput.trim() && connectDuoPartner({ partnerName: titleInput.trim() })}
              style={[styles.btn, { backgroundColor: theme.colors.accent }]}
            >
              <Text style={{ color: theme.colors.accentInk, fontWeight: '900' }}>Vincular Dúo</Text>
            </Pressable>

            {state.duo.partnerName ? (
              <Pressable
                onPress={() => addDuoSharedExpense('Compra compartida Dúo', 60, 'me')}
                style={[styles.btn, { backgroundColor: theme.colors.accentSoftBg }]}
              >
                <Text style={{ color: theme.colors.accentBright, fontWeight: '800' }}>
                  + Ejemplo gasto 50/50 con {state.duo.partnerName}
                </Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}

        {id !== 'ahorro' && id !== 'fijos' && id !== 'cobros' && id !== 'duo' ? (
          <View style={{ gap: 12 }}>
            <View style={[styles.card, { backgroundColor: theme.colors.surfaceRaised, borderColor: theme.colors.borderAccent }]}>
              <Text style={{ color: theme.colors.textMuted, fontSize: 11, fontWeight: '800' }}>
                SALDO DISPONIBLE ({currency})
              </Text>
              <Text selectable style={{ color: theme.colors.textPrimary, fontSize: 28, fontWeight: '900', fontVariant: ['tabular-nums'] }}>
                {formatMoney(primary?.available ?? 0, currency)}
              </Text>
              <Text style={{ color: theme.colors.positive, fontWeight: '700' }}>
                Ingresos: {formatMoney(primary?.totalIncome ?? 0, currency)}
              </Text>
              <Text style={{ color: theme.colors.negative, fontWeight: '700' }}>
                Gastos: {formatMoney(primary?.totalSpent ?? 0, currency)}
              </Text>
            </View>

            {/* Coach Semanal Gemini IA + Gráfico 7 días */}
            <View
              style={[
                styles.card,
                { backgroundColor: theme.colors.surface, borderColor: theme.colors.borderAccent },
              ]}
            >
              <Text style={{ color: theme.colors.accentBright, fontSize: 11, fontWeight: '900' }}>
                ✨ COACH SEMANAL GEMINI IA · TONO {ASSISTANT_TONES[state.profile.preferredTone].name.toUpperCase()}
              </Text>
              <Text style={{ color: theme.colors.textPrimary, fontSize: 14, fontWeight: '800' }}>
                Últimos 7 días: {formatMoney(weeklyStats.totalSpent, currency)} gastados
              </Text>

              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'flex-end',
                  height: 96,
                  paddingTop: 10,
                }}
              >
                {(() => {
                  const maxV = Math.max(1, ...weeklyStats.days.map((d) => Math.max(d.spent, d.income)));
                  return weeklyStats.days.map((d) => {
                    const incH = Math.max(4, Math.round((d.income / maxV) * 68));
                    const spentH = Math.max(4, Math.round((d.spent / maxV) * 68));
                    return (
                      <View key={d.dateKey} style={{ alignItems: 'center', gap: 4, flex: 1 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 3, height: 70 }}>
                          <View
                            style={{
                              width: 7,
                              height: incH,
                              borderRadius: 99,
                              backgroundColor: d.income > 0 ? theme.colors.positive : 'rgba(255,255,255,0.1)',
                            }}
                          />
                          <View
                            style={{
                              width: 7,
                              height: spentH,
                              borderRadius: 99,
                              backgroundColor: d.spent > 0 ? theme.colors.negative : 'rgba(255,255,255,0.1)',
                            }}
                          />
                        </View>
                        <Text style={{ color: theme.colors.textMuted, fontSize: 10, fontWeight: '700' }}>
                          {d.label}
                        </Text>
                      </View>
                    );
                  });
                })()}
              </View>

              <Pressable
                disabled={weeklyBusy}
                onPress={() => void runWeeklyAi()}
                style={[styles.btn, { backgroundColor: theme.colors.accent }]}
              >
                <Text style={{ color: theme.colors.accentInk, fontWeight: '900', fontSize: 12 }}>
                  {weeklyBusy ? 'Analizando tu semana...' : '✨ Analizar mi semana con Gemini IA'}
                </Text>
              </Pressable>

              {weeklyReport ? (
                <View
                  style={{
                    borderRadius: 14,
                    borderWidth: 1,
                    borderColor: theme.colors.borderAccent,
                    backgroundColor: theme.colors.bgSecondary,
                    padding: 12,
                    gap: 6,
                  }}
                >
                  <Text style={{ color: theme.colors.accentBright, fontWeight: '900', fontSize: 13 }}>
                    {weeklyReport.headline} ({weeklyReport.score}/100)
                  </Text>
                  <Text style={{ color: theme.colors.textPrimary, fontSize: 12, fontWeight: '700' }}>
                    {weeklyReport.callout}
                  </Text>
                  {weeklyReport.advice.map((tip, idx) => (
                    <Text key={idx} style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
                      • {tip}
                    </Text>
                  ))}
                </View>
              ) : null}
            </View>

            {breakdown.map((b) => (
              <View key={b.categoryId} style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
                <Text style={{ color: theme.colors.textPrimary, fontWeight: '800' }}>
                  {b.emoji} {b.name} ({b.percentage}%)
                </Text>
                <Text style={{ color: theme.colors.accentBright, fontWeight: '800', fontVariant: ['tabular-nums'] }}>
                  Gastado: {formatMoney(b.amount, currency)}
                </Text>
              </View>
            ))}
          </View>
        ) : null}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    gap: 14,
  },
  card: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    gap: 9,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
  },
  btn: {
    paddingVertical: 12,
    borderRadius: 999,
    alignItems: 'center',
  },
});
