import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { formatMoney, type CurrencyCode } from '@control-gastos/core';
import { useMobileStore } from '@/context/mobile-store';
import { hapticMedium, hapticSelection } from '@/utils/haptics';

const WEEK_HEADERS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
const MONTH_NAMES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];
const DAY_NAMES = [
  'Domingo',
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export default function MobileCalendarScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { state, theme, deleteTransaction } = useMobileStore();

  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth()); // 0..11
  const [selectedDay, setSelectedDay] = useState(today.getDate());

  const activeMode = state.profile.activeMode;
  const defaultCurrency: CurrencyCode = state.profile.defaultCurrency || 'PEN';
  const ymPrefix = `${year}-${pad2(month + 1)}`;

  const monthTxs = useMemo(
    () =>
      state.transactions.filter(
        (t) => t.mode === activeMode && t.dateIso.startsWith(ymPrefix)
      ),
    [state.transactions, activeMode, ymPrefix]
  );

  const daySummaryMap = useMemo(() => {
    const map: Record<number, { spent: number; income: number; count: number }> = {};
    for (const tx of monthTxs) {
      const dayNum = parseInt(tx.dateIso.slice(8, 10), 10);
      if (Number.isNaN(dayNum)) continue;
      if (!map[dayNum]) map[dayNum] = { spent: 0, income: 0, count: 0 };
      if (tx.type === 'spent') map[dayNum].spent += tx.amount;
      else map[dayNum].income += tx.amount;
      map[dayNum].count += 1;
    }
    return map;
  }, [monthTxs]);

  const maxDaySpent = useMemo(() => {
    let max = 0;
    for (const key of Object.keys(daySummaryMap)) {
      const val = daySummaryMap[Number(key)]?.spent || 0;
      if (val > max) max = val;
    }
    return max || 1;
  }, [daySummaryMap]);

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  // Monday = 0 ... Sunday = 6
  const firstDayOffset = (new Date(year, month, 1).getDay() + 6) % 7;

  const calendarCells: Array<number | null> = [];
  for (let i = 0; i < firstDayOffset; i++) calendarCells.push(null);
  for (let d = 1; d <= daysInMonth; d++) calendarCells.push(d);
  while (calendarCells.length % 7 !== 0) calendarCells.push(null);

  const clampedSelectedDay = Math.min(selectedDay, daysInMonth);
  const selectedIsoDate = `${ymPrefix}-${pad2(clampedSelectedDay)}`;
  const selectedDayDate = new Date(year, month, clampedSelectedDay);
  const selectedDayTitle = `${DAY_NAMES[selectedDayDate.getDay()]} ${clampedSelectedDay}`;

  const selectedDayTxs = useMemo(
    () => monthTxs.filter((t) => t.dateIso.startsWith(selectedIsoDate)),
    [monthTxs, selectedIsoDate]
  );

  const selectedDaySpent = useMemo(
    () =>
      selectedDayTxs
        .filter((t) => t.type === 'spent')
        .reduce((acc, t) => acc + t.amount, 0),
    [selectedDayTxs]
  );

  const shiftMonth = (delta: number) => {
    hapticSelection();
    const d = new Date(year, month + delta, 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth());
    setSelectedDay(1);
  };

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={{ flex: 1, backgroundColor: theme.colors.bg }}
      contentContainerStyle={[
        styles.container,
        { paddingTop: insets.top + 16, paddingBottom: 110 },
      ]}
    >
      {/* Header matching Y Altoque "Tu mes" */}
      <View>
        <Text style={[styles.title, { color: theme.colors.textPrimary }]}>Tu mes</Text>
        <Text style={{ color: theme.colors.textMuted, fontSize: 13, marginTop: 2 }}>
          Dónde se te fue la plata, día por día
        </Text>
      </View>

      {/* Month Navigator */}
      <View style={styles.monthNav}>
        <Pressable
          onPress={() => shiftMonth(-1)}
          style={[styles.navArrow, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
        >
          <Text style={{ color: theme.colors.textPrimary, fontSize: 16, fontWeight: '800' }}>‹</Text>
        </Pressable>

        <Text style={[styles.monthLabel, { color: theme.colors.textPrimary }]}>
          {MONTH_NAMES[month]} {year}
        </Text>

        <Pressable
          onPress={() => shiftMonth(1)}
          style={[styles.navArrow, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
        >
          <Text style={{ color: theme.colors.textPrimary, fontSize: 16, fontWeight: '800' }}>›</Text>
        </Pressable>
      </View>

      {/* Heatmap Calendar Card */}
      <View
        style={[
          styles.calendarCard,
          { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
        ]}
      >
        <View style={styles.weekRow}>
          {WEEK_HEADERS.map((h, i) => (
            <Text
              key={`${h}-${i}`}
              style={[styles.weekHeaderText, { color: theme.colors.textMuted }]}
            >
              {h}
            </Text>
          ))}
        </View>

        <View style={styles.daysGrid}>
          {calendarCells.map((dayNum, idx) => {
            if (!dayNum) {
              return <View key={`empty-${idx}`} style={styles.dayCellWrapper} />;
            }
            const info = daySummaryMap[dayNum];
            const isSelected = dayNum === clampedSelectedDay;
            const hasSpent = Boolean(info && info.spent > 0);
            const hasIncome = Boolean(info && info.income > 0);
            const intensity = hasSpent ? Math.max(0.22, Math.min(0.85, info!.spent / maxDaySpent)) : 0;

            return (
              <View key={`day-${dayNum}`} style={styles.dayCellWrapper}>
                <Pressable
                  onPress={() => {
                    hapticSelection();
                    setSelectedDay(dayNum);
                  }}
                  style={[
                    styles.dayCell,
                    {
                      backgroundColor: hasSpent
                        ? `rgba(208, 165, 92, ${intensity.toFixed(2)})`
                        : theme.colors.bgSecondary,
                      borderColor: isSelected ? theme.colors.accentBright : 'transparent',
                      borderWidth: isSelected ? 2 : 1,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: hasSpent && intensity > 0.55 ? '#140e06' : theme.colors.textPrimary,
                      fontSize: 13,
                      fontWeight: isSelected || hasSpent ? '800' : '600',
                    }}
                  >
                    {dayNum}
                  </Text>
                  {hasIncome ? (
                    <View
                      style={[
                        styles.incomeDot,
                        { backgroundColor: theme.colors.positive },
                      ]}
                    />
                  ) : null}
                </Pressable>
              </View>
            );
          })}
        </View>
      </View>

      {/* Selected Day Bottom Sheet Card (Y Altoque style) */}
      <View
        style={[
          styles.dayDetailCard,
          {
            backgroundColor: theme.colors.surfaceRaised,
            borderColor: theme.colors.borderAccent,
          },
        ]}
      >
        <View style={styles.sheetHandle} />

        <View style={styles.dayDetailHeader}>
          <Text style={[styles.dayDetailTitle, { color: theme.colors.textPrimary }]}>
            {selectedDayTitle}
          </Text>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Text style={{ color: theme.colors.negative, fontSize: 13, fontWeight: '800' }}>
              Gastaste {formatMoney(selectedDaySpent, defaultCurrency)}
            </Text>
            <Pressable
              onPress={() => {
                hapticMedium();
                router.push({
                  pathname: '/add-transaction',
                  params: { date: selectedIsoDate },
                });
              }}
              style={[styles.miniAddBtn, { backgroundColor: theme.colors.accent }]}
            >
              <Text style={{ color: theme.colors.accentInk, fontSize: 18, fontWeight: '900', lineHeight: 20 }}>
                +
              </Text>
            </Pressable>
          </View>
        </View>

        {selectedDayTxs.length === 0 ? (
          <View style={{ paddingVertical: 18, alignItems: 'center', gap: 6 }}>
            <Text style={{ color: theme.colors.textMuted, fontSize: 13 }}>
              Sin movimientos registrados este día.
            </Text>
            <Text style={{ color: theme.colors.accentBright, fontSize: 12, fontWeight: '700' }}>
              Toca + para registrar un gasto o ingreso
            </Text>
          </View>
        ) : (
          <View style={{ gap: 10, marginTop: 8 }}>
            {selectedDayTxs.map((tx) => {
              const cat = state.categories.find((c) => c.id === tx.categoryId);
              const timeStr = tx.dateIso.length >= 16 ? tx.dateIso.slice(11, 16) : '';
              return (
                <Pressable
                  key={tx.id}
                  onLongPress={() => deleteTransaction(tx.id)}
                  style={[styles.txRow, { borderBottomColor: theme.colors.border }]}
                >
                  <View
                    style={[
                      styles.catCircle,
                      { backgroundColor: theme.colors.bgSecondary, borderColor: theme.colors.border },
                    ]}
                  >
                    <Text style={{ fontSize: 18 }}>{cat?.emoji || '💫'}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: theme.colors.textPrimary, fontSize: 14, fontWeight: '700' }}>
                      {tx.description}
                    </Text>
                    <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                      {cat?.name || tx.categoryId}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text
                      style={{
                        color: tx.type === 'income' ? theme.colors.positive : theme.colors.negative,
                        fontSize: 14,
                        fontWeight: '800',
                        fontVariant: ['tabular-nums'],
                      }}
                    >
                      {tx.type === 'income' ? '+' : '-'}
                      {formatMoney(tx.amount, tx.currency)}
                    </Text>
                    {timeStr ? (
                      <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>{timeStr}</Text>
                    ) : null}
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 18,
    gap: 16,
  },
  title: {
    fontSize: 26,
    fontWeight: '900',
  },
  monthNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  navArrow: {
    width: 36,
    height: 36,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthLabel: {
    fontSize: 16,
    fontWeight: '800',
  },
  calendarCard: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  weekRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  weekHeaderText: {
    width: '14.28%',
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '700',
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCellWrapper: {
    width: '14.28%',
    padding: 3,
  },
  dayCell: {
    aspectRatio: 1,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  incomeDot: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 6,
    height: 6,
    borderRadius: 99,
  },
  dayDetailCard: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 16,
    gap: 8,
  },
  sheetHandle: {
    width: 38,
    height: 4,
    borderRadius: 99,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignSelf: 'center',
    marginBottom: 6,
  },
  dayDetailHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dayDetailTitle: {
    fontSize: 17,
    fontWeight: '900',
  },
  miniAddBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  catCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
