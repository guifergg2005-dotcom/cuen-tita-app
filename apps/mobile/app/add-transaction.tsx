import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  buildToneFeedback,
  CURRENCIES,
  formatMoney,
  parseTransactionWithGemini,
  type CurrencyCode,
  type TransactionType,
} from '@control-gastos/core';
import { useMobileStore } from '@/context/mobile-store';
import { getUniverseAsset } from '@/assets-map';
import { hapticMedium, hapticSelection, hapticSuccess } from '@/utils/haptics';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', '⌫'];

export default function AddTransactionModal() {
  const router = useRouter();
  const params = useLocalSearchParams<{ date?: string }>();
  const insets = useSafeAreaInsets();
  const { state, theme, addTransaction } = useMobileStore();

  const [step, setStep] = useState<1 | 2>(1);
  const [txType, setTxType] = useState<TransactionType>('spent');
  const [currency, setCurrency] = useState<CurrencyCode>(state.profile.defaultCurrency);
  const [rawDigits, setRawDigits] = useState('0');
  const [categoryId, setCategoryId] = useState('alimentacion');
  const [description, setDescription] = useState('');

  const [celebrating, setCelebrating] = useState(false);
  const [celebrationSub, setCelebrationSub] = useState('');
  const [aiText, setAiText] = useState('');
  const [aiBusy, setAiBusy] = useState(false);

  const handleGeminiParse = async () => {
    if (!aiText.trim() || aiBusy) return;
    setAiBusy(true);
    try {
      const parsed = await parseTransactionWithGemini({
        apiKey: process.env.EXPO_PUBLIC_GEMINI_API_KEY || '',
        text: aiText.trim(),
        mode: state.profile.activeMode,
        defaultCurrency: currency,
        tone: state.profile.preferredTone,
        categories: state.categories,
      });
      setTxType(parsed.type);
      setCurrency(parsed.currency);
      if (parsed.amount > 0) setRawDigits(String(parsed.amount));
      setCategoryId(parsed.categoryId);
      setDescription(parsed.description);
      setAiText('');
      hapticMedium();
      if (parsed.amount > 0) setStep(2);
    } finally {
      setAiBusy(false);
    }
  };

  const amountNum = parseFloat(rawDigits) || 0;

  const handleKeyPress = (k: string) => {
    hapticSelection();
    if (k === '⌫') {
      setRawDigits((prev) => (prev.length <= 1 ? '0' : prev.slice(0, -1)));
      return;
    }
    if (k === '.' && rawDigits.includes('.')) return;
    if (rawDigits.includes('.') && rawDigits.split('.')[1]?.length >= 2) return;
    setRawDigits((prev) => (prev === '0' && k !== '.' ? k : prev + k));
  };

  const handleSaveManual = () => {
    if (amountNum <= 0) return;
    const desc = description.trim() || 'Movimiento registrado';
    const dateIso = params.date
      ? `${params.date}T12:00:00.000Z`
      : new Date().toISOString();

    addTransaction(
      {
        type: txType,
        amount: amountNum,
        currency,
        categoryId,
        description: desc,
        mode: state.profile.activeMode,
        source: 'manual',
        dateIso,
      },
      { silentToast: true }
    );

    const feedback = buildToneFeedback(
      state.profile.preferredTone,
      { type: txType, amount: amountNum, currency, description: desc },
      state.profile.isWendyVip
    );
    hapticSuccess();
    setCelebrationSub(feedback);
    setCelebrating(true);
    setTimeout(() => {
      router.back();
    }, 1250);
  };

  if (celebrating) {
    return (
      <View style={styles.greenOverlay}>
        <View style={styles.checkBubble}>
          <Text style={{ color: '#22c55e', fontSize: 34, fontWeight: '900' }}>✓</Text>
        </View>
        <Text style={styles.greenTitle}>¡Registrado correctamente!</Text>
        <Text style={styles.greenSub}>{celebrationSub}</Text>
      </View>
    );
  }

  const visibleCategories = state.categories.filter(
    (c) =>
      (c.type === txType || c.type === 'both') &&
      (c.modeScope === state.profile.activeMode || c.modeScope === 'both')
  );

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={{ flex: 1, backgroundColor: theme.colors.bg }}
      contentContainerStyle={[
        styles.container,
        { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 },
      ]}
    >
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Pressable onPress={() => (step === 2 ? setStep(1) : router.back())}>
          <Text style={{ color: theme.colors.textSecondary, fontSize: 15, fontWeight: '800' }}>
            {step === 2 ? '← Monto' : '✕'}
          </Text>
        </Pressable>
        <Text style={{ color: theme.colors.textPrimary, fontSize: 14, fontWeight: '800' }}>
          {step === 1 ? '¿Cuánto?' : '¿En qué?'}
        </Text>
        <Text style={{ color: theme.colors.textMuted, fontSize: 11, fontWeight: '700', textTransform: 'uppercase' }}>
          {state.profile.activeMode}
        </Text>
      </View>

      {/* 2-segment gold progress bar matching Y Altoque */}
      <View style={{ flexDirection: 'row', gap: 6, marginTop: 8 }}>
        <View
          style={{
            flex: 1,
            height: 3,
            borderRadius: 99,
            backgroundColor: theme.colors.accent,
          }}
        />
        <View
          style={{
            flex: 1,
            height: 3,
            borderRadius: 99,
            backgroundColor: step === 2 ? theme.colors.accent : theme.colors.border,
          }}
        />
      </View>

      {step === 1 ? (
        <View style={{ gap: 16, alignItems: 'center', marginTop: 10 }}>
          {/* Barra rápida Gemini IA */}
          <View
            style={{
              width: '100%',
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
              borderRadius: 16,
              borderWidth: 1,
              borderColor: theme.colors.borderAccent,
              backgroundColor: theme.colors.surface,
              paddingHorizontal: 12,
              paddingVertical: 6,
            }}
          >
            <TextInput
              value={aiText}
              onChangeText={setAiText}
              placeholder='Gemini IA: "Almuerzo 25 soles" o "Cobré 500"'
              placeholderTextColor={theme.colors.textMuted}
              returnKeyType="send"
              onSubmitEditing={() => void handleGeminiParse()}
              style={{ flex: 1, color: theme.colors.textPrimary, fontSize: 12, paddingVertical: 6 }}
            />
            <Pressable
              disabled={aiBusy || !aiText.trim()}
              onPress={() => void handleGeminiParse()}
              style={{
                paddingHorizontal: 12,
                paddingVertical: 7,
                borderRadius: 10,
                backgroundColor: theme.colors.accent,
                opacity: aiBusy || !aiText.trim() ? 0.5 : 1,
              }}
            >
              <Text style={{ color: theme.colors.accentInk, fontWeight: '900', fontSize: 11 }}>
                {aiBusy ? '...' : 'IA ✨'}
              </Text>
            </Pressable>
          </View>

          <View style={styles.typeToggleRow}>
            <Pressable
              onPress={() => {
                setTxType('spent');
                setCategoryId('alimentacion');
              }}
              style={[
                styles.typePill,
                {
                  borderColor: txType === 'spent' ? theme.colors.negative : theme.colors.border,
                  backgroundColor: txType === 'spent' ? 'rgba(248,113,113,0.16)' : 'transparent',
                },
              ]}
            >
              <Text style={{ color: txType === 'spent' ? theme.colors.negative : theme.colors.textMuted, fontWeight: '800' }}>
                Egreso
              </Text>
            </Pressable>
            <Pressable
              onPress={() => {
                setTxType('income');
                setCategoryId(state.profile.activeMode === 'empresa' ? 'ventas_negocio' : 'sueldo');
              }}
              style={[
                styles.typePill,
                {
                  borderColor: txType === 'income' ? theme.colors.positive : theme.colors.border,
                  backgroundColor: txType === 'income' ? 'rgba(74,222,128,0.16)' : 'transparent',
                },
              ]}
            >
              <Text style={{ color: txType === 'income' ? theme.colors.positive : theme.colors.textMuted, fontWeight: '800' }}>
                Ingreso
              </Text>
            </Pressable>
          </View>

          <View style={{ flexDirection: 'row', gap: 8 }}>
            {(['PEN', 'USD', 'EUR'] as CurrencyCode[]).map((c) => (
              <Pressable
                key={c}
                onPress={() => setCurrency(c)}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 5,
                  borderRadius: 99,
                  backgroundColor: currency === c ? theme.colors.accentSoftBg : theme.colors.surface,
                  borderWidth: 1,
                  borderColor: currency === c ? theme.colors.borderAccent : theme.colors.border,
                }}
              >
                <Text style={{ color: theme.colors.textPrimary, fontSize: 11, fontWeight: '800' }}>
                  {c}
                </Text>
              </Pressable>
            ))}
          </View>

          <Text style={[styles.bigDigits, { color: theme.colors.textPrimary }]}>
            {CURRENCIES[currency].symbol} {rawDigits}
          </Text>

          <View style={styles.keypadGrid}>
            {KEYS.map((k) => (
              <Pressable
                key={k}
                onPress={() => handleKeyPress(k)}
                style={[styles.keyBtn, { backgroundColor: theme.colors.surfaceRaised }]}
              >
                <Text style={{ color: theme.colors.textPrimary, fontSize: 22, fontWeight: '700' }}>
                  {k}
                </Text>
              </Pressable>
            ))}
          </View>

          <Pressable
            onPress={() => {
              if (amountNum > 0) {
                hapticMedium();
                setStep(2);
              }
            }}
            style={[
              styles.saveBtn,
              {
                backgroundColor: amountNum > 0 ? theme.colors.accent : theme.colors.surface,
              },
            ]}
          >
            <Text
              style={{
                color: amountNum > 0 ? theme.colors.accentInk : theme.colors.textMuted,
                fontWeight: '900',
                fontSize: 15,
              }}
            >
              Continuar →
            </Text>
          </Pressable>
        </View>
      ) : (
        <View style={{ gap: 16, marginTop: 10 }}>
          <Text
            style={{
              fontSize: 28,
              fontWeight: '900',
              color: txType === 'income' ? theme.colors.positive : theme.colors.negative,
              fontVariant: ['tabular-nums'],
            }}
          >
            {formatMoney(amountNum, currency)}
          </Text>

          <Text style={{ color: theme.colors.textMuted, fontSize: 11, fontWeight: '800' }}>
            ¿EN QUÉ?
          </Text>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
            {visibleCategories.map((cat) => {
              const sel = categoryId === cat.id;
              return (
                <Pressable
                  key={cat.id}
                  onPress={() => setCategoryId(cat.id)}
                  style={[
                    styles.catBox,
                    {
                      backgroundColor: sel ? theme.colors.accentSoftBg : theme.colors.surface,
                      borderColor: sel ? theme.colors.accentBright : theme.colors.border,
                    },
                  ]}
                >
                  <Image
                    source={getUniverseAsset(cat.iconAsset)}
                    style={{ width: 34, height: 34 }}
                    contentFit="contain"
                  />
                  <Text style={{ color: theme.colors.textPrimary, fontSize: 11, fontWeight: '700' }}>
                    {cat.name}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <View style={{ gap: 6 }}>
            <Text style={{ color: theme.colors.textMuted, fontSize: 11, fontWeight: '800' }}>
              DESCRIPCIÓN
            </Text>
            <TextInput
              value={description}
              onChangeText={setDescription}
              placeholder="Ej: Almuerzo, Uber, Netflix..."
              placeholderTextColor={theme.colors.textMuted}
              style={[
                styles.descInput,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.border,
                  color: theme.colors.textPrimary,
                },
              ]}
            />
          </View>

          <Pressable
            onPress={handleSaveManual}
            style={[styles.saveBtn, { backgroundColor: theme.colors.accent }]}
          >
            <Text style={{ color: theme.colors.accentInk, fontWeight: '900', fontSize: 15 }}>
              Guardar
            </Text>
          </Pressable>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 18,
    gap: 14,
  },
  typeToggleRow: {
    flexDirection: 'row',
    gap: 12,
  },
  typePill: {
    paddingHorizontal: 24,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1.5,
  },
  bigDigits: {
    fontSize: 44,
    fontWeight: '900',
    marginVertical: 8,
    fontVariant: ['tabular-nums'],
  },
  keypadGrid: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },
  keyBtn: {
    width: '30.5%',
    paddingVertical: 15,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtn: {
    width: '100%',
    paddingVertical: 15,
    borderRadius: 999,
    alignItems: 'center',
    marginTop: 6,
  },
  catBox: {
    width: 96,
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 16,
    borderWidth: 1.5,
    alignItems: 'center',
    gap: 6,
  },
  descInput: {
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
  },
  greenOverlay: {
    flex: 1,
    backgroundColor: '#22c55e',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
    gap: 14,
  },
  checkBubble: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  greenTitle: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: '900',
    textAlign: 'center',
  },
  greenSub: {
    color: '#f0fdf4',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
});
