'use client';

import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Buildings,
  CalendarBlank,
  CaretLeft,
  CaretRight,
  Plus,
  Sparkle,
  Trash,
  User,
} from '@phosphor-icons/react';
import {
  formatMoney,
  groupTransactionsByDay,
  type CurrencyCode,
} from '@control-gastos/core';
import { useAppStore } from '@/context/app-store';

export interface CalendarTuMesViewProps {
  onOpenAddForDate: (dateIso: string) => void;
}

const SPANISH_MONTHS = [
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
] as const;

const SPANISH_WEEKDAYS_FULL = [
  'Domingo',
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
] as const;

const WEEK_HEADER = ['L', 'M', 'M', 'J', 'V', 'S', 'D'] as const;

function pad2(num: number): string {
  return num < 10 ? `0${num}` : `${num}`;
}

function extractTimeHHmm(dateIso: string): string {
  const d = new Date(dateIso);
  if (Number.isNaN(d.getTime())) {
    return dateIso.slice(11, 16) || '12:00';
  }
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

export function CalendarTuMesView({ onOpenAddForDate }: CalendarTuMesViewProps) {
  const { state, setAccountMode, deleteTransaction } = useAppStore();

  const today = useMemo(() => new Date(), []);
  const [viewYear, setViewYear] = useState<number>(today.getFullYear());
  const [viewMonthIdx, setViewMonthIdx] = useState<number>(today.getMonth()); // 0..11

  const yearMonthKey = `${viewYear}-${pad2(viewMonthIdx + 1)}`;
  const todayDateKey = `${today.getFullYear()}-${pad2(today.getMonth() + 1)}-${pad2(
    today.getDate()
  )}`;

  const [selectedDayKey, setSelectedDayKey] = useState<string>(todayDateKey);

  const daysMap = useMemo(
    () => groupTransactionsByDay(state.transactions, state.profile.activeMode, yearMonthKey),
    [state.transactions, state.profile.activeMode, yearMonthKey]
  );

  const handlePrevMonth = () => {
    let nextYear = viewYear;
    let nextMonth = viewMonthIdx - 1;
    if (nextMonth < 0) {
      nextMonth = 11;
      nextYear -= 1;
    }
    setViewYear(nextYear);
    setViewMonthIdx(nextMonth);
    setSelectedDayKey(`${nextYear}-${pad2(nextMonth + 1)}-01`);
  };

  const handleNextMonth = () => {
    let nextYear = viewYear;
    let nextMonth = viewMonthIdx + 1;
    if (nextMonth > 11) {
      nextMonth = 0;
      nextYear += 1;
    }
    setViewYear(nextYear);
    setViewMonthIdx(nextMonth);
    setSelectedDayKey(`${nextYear}-${pad2(nextMonth + 1)}-01`);
  };

  // Calendar grid cells (Monday-first)
  const { leadingBlanks, totalDaysInMonth } = useMemo(() => {
    const firstDayDate = new Date(viewYear, viewMonthIdx, 1, 12, 0, 0);
    const sundayZeroIdx = firstDayDate.getDay(); // 0=Sun..6=Sat
    const mondayFirstOffset = (sundayZeroIdx + 6) % 7;
    const daysCount = new Date(viewYear, viewMonthIdx + 1, 0, 12, 0, 0).getDate();
    return { leadingBlanks: mondayFirstOffset, totalDaysInMonth: daysCount };
  }, [viewYear, viewMonthIdx]);

  // Ensure selectedDayKey belongs to current month view
  const effectiveSelectedKey = selectedDayKey.startsWith(yearMonthKey)
    ? selectedDayKey
    : todayDateKey.startsWith(yearMonthKey)
    ? todayDateKey
    : `${yearMonthKey}-01`;

  const selectedDayRecord = daysMap[effectiveSelectedKey];
  const selectedDayItems = selectedDayRecord?.items ?? [];

  const selectedDayHeading = useMemo(() => {
    const [yStr, mStr, dStr] = effectiveSelectedKey.split('-');
    const y = Number(yStr);
    const m = Number(mStr) - 1;
    const d = Number(dStr);
    const dateObj = new Date(y, m, d, 12, 0, 0);
    const weekdayName = SPANISH_WEEKDAYS_FULL[dateObj.getDay()] || 'Día';
    return `${weekdayName} ${d}`;
  }, [effectiveSelectedKey]);

  const primaryCurrency: CurrencyCode =
    selectedDayItems[0]?.currency || state.profile.defaultCurrency || 'PEN';

  const selectedDaySpentInPrimary = useMemo(() => {
    return selectedDayItems
      .filter((t) => t.type === 'spent' && t.currency === primaryCurrency)
      .reduce((acc, t) => acc + t.amount, 0);
  }, [selectedDayItems, primaryCurrency]);

  const monthTotalSpent = useMemo(() => {
    return state.transactions
      .filter(
        (t) =>
          t.mode === state.profile.activeMode &&
          t.type === 'spent' &&
          t.currency === (state.profile.defaultCurrency || 'PEN') &&
          t.dateIso.startsWith(yearMonthKey)
      )
      .reduce((acc, t) => acc + t.amount, 0);
  }, [state.transactions, state.profile.activeMode, state.profile.defaultCurrency, yearMonthKey]);

  return (
    <div className="mx-auto w-full max-w-3xl space-y-5 pb-24">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className="flex h-12 w-12 items-center justify-center rounded-2xl p-2"
            style={{
              backgroundColor: 'var(--app-accent-soft)',
              border: '1px solid var(--app-border-accent)',
            }}
          >
            <img
              src="/assets/universe/3d-payment-deadline.png"
              alt="Tu mes"
              className="h-full w-full object-contain"
              draggable={false}
            />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">Tu mes</h1>
            <p className="text-xs sm:text-sm" style={{ color: 'var(--app-text-secondary)' }}>
              Dónde se te fue la plata, día por día
            </p>
          </div>
        </div>

        {/* Mode quick toggle */}
        <div
          className="inline-flex rounded-2xl p-1"
          style={{
            backgroundColor: 'var(--app-surface)',
            border: '1px solid var(--app-border)',
          }}
        >
          <button
            type="button"
            onClick={() => setAccountMode('personal')}
            className="inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-extrabold cursor-pointer"
            style={{
              backgroundColor:
                state.profile.activeMode === 'personal' ? 'var(--app-accent)' : 'transparent',
              color:
                state.profile.activeMode === 'personal'
                  ? 'var(--app-accent-ink)'
                  : 'var(--app-text-secondary)',
            }}
          >
            <User size={13} weight="bold" />
            Personal
          </button>
          <button
            type="button"
            onClick={() => setAccountMode('empresa')}
            className="inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-extrabold cursor-pointer"
            style={{
              backgroundColor:
                state.profile.activeMode === 'empresa' ? 'var(--app-accent)' : 'transparent',
              color:
                state.profile.activeMode === 'empresa'
                  ? 'var(--app-accent-ink)'
                  : 'var(--app-text-secondary)',
            }}
          >
            <Buildings size={13} weight="bold" />
            Empresa
          </button>
        </div>
      </header>

      {/* Month Navigator + Calendar Grid Card */}
      <section className="clay-card rounded-3xl p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2 mb-5">
          <button
            type="button"
            onClick={handlePrevMonth}
            aria-label="Mes anterior"
            className="flex h-9 w-9 items-center justify-center rounded-full transition-transform hover:scale-105 cursor-pointer"
            style={{
              backgroundColor: 'var(--app-bg-secondary)',
              border: '1px solid var(--app-border)',
              color: 'var(--app-text)',
            }}
          >
            <CaretLeft size={17} weight="bold" />
          </button>

          <div className="text-center">
            <h2 className="text-base sm:text-lg font-extrabold">
              {SPANISH_MONTHS[viewMonthIdx]} {viewYear}
            </h2>
            <p className="text-xs tabular-nums" style={{ color: 'var(--app-text-muted)' }}>
              Gastado en el mes:{' '}
              <strong style={{ color: 'var(--app-accent-bright)' }}>
                {formatMoney(monthTotalSpent, state.profile.defaultCurrency || 'PEN')}
              </strong>
            </p>
          </div>

          <button
            type="button"
            onClick={handleNextMonth}
            aria-label="Mes siguiente"
            className="flex h-9 w-9 items-center justify-center rounded-full transition-transform hover:scale-105 cursor-pointer"
            style={{
              backgroundColor: 'var(--app-bg-secondary)',
              border: '1px solid var(--app-border)',
              color: 'var(--app-text)',
            }}
          >
            <CaretRight size={17} weight="bold" />
          </button>
        </div>

        {/* L M M J V S D Header */}
        <div className="grid grid-cols-7 gap-1.5 sm:gap-2 mb-2 text-center">
          {WEEK_HEADER.map((d, idx) => (
            <div
              key={`${d}-${idx}`}
              className="py-1 text-[11px] font-extrabold uppercase"
              style={{ color: 'var(--app-text-muted)' }}
            >
              {d}
            </div>
          ))}
        </div>

        {/* Days Grid */}
        <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
          {Array.from({ length: leadingBlanks }).map((_, i) => (
            <div key={`blank-${i}`} className="aspect-square rounded-2xl opacity-20" />
          ))}

          {Array.from({ length: totalDaysInMonth }).map((_, idx) => {
            const dayNumber = idx + 1;
            const dateKey = `${yearMonthKey}-${pad2(dayNumber)}`;
            const summary = daysMap[dateKey];
            const hasMovements = Boolean(summary && summary.items.length > 0);
            const isSelected = effectiveSelectedKey === dateKey;
            const isToday = todayDateKey === dateKey;

            return (
              <motion.button
                key={dateKey}
                type="button"
                whileTap={{ scale: 0.93 }}
                onClick={() => setSelectedDayKey(dateKey)}
                className="relative aspect-square flex flex-col items-center justify-center rounded-2xl p-1 transition-all cursor-pointer"
                style={{
                  backgroundColor: isSelected
                    ? 'var(--app-accent)'
                    : hasMovements
                    ? 'var(--app-accent-soft)'
                    : 'var(--app-bg-secondary)',
                  color: isSelected ? 'var(--app-accent-ink)' : 'var(--app-text)',
                  border: isSelected
                    ? '2px solid var(--app-accent-bright)'
                    : hasMovements
                    ? '1px solid var(--app-border-accent)'
                    : isToday
                    ? '1px dashed var(--app-accent)'
                    : '1px solid var(--app-border)',
                  boxShadow:
                    isSelected || hasMovements ? '0 0 16px var(--app-star-glow)' : 'none',
                }}
              >
                <span className="text-xs sm:text-sm font-extrabold tabular-nums">
                  {dayNumber}
                </span>

                {/* Indicator Dots */}
                {hasMovements && (
                  <div className="mt-1 flex items-center gap-1">
                    {summary.totalSpent > 0 && (
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{
                          backgroundColor: isSelected
                            ? 'var(--app-accent-ink)'
                            : 'var(--app-negative)',
                        }}
                      />
                    )}
                    {summary.totalIncome > 0 && (
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{
                          backgroundColor: isSelected
                            ? 'var(--app-accent-ink)'
                            : 'var(--app-positive)',
                        }}
                      />
                    )}
                  </div>
                )}
              </motion.button>
            );
          })}
        </div>
      </section>

      {/* Bottom Detail Card for Selected Day */}
      <motion.section
        key={effectiveSelectedKey}
        initial={{ opacity: 0.85, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        className="clay-card-accent rounded-3xl p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <div className="flex items-center gap-2">
              <CalendarBlank
                size={18}
                weight="duotone"
                style={{ color: 'var(--app-accent-bright)' }}
              />
              <h3 className="text-base sm:text-lg font-extrabold">
                {selectedDayHeading} ·{' '}
                <span style={{ color: 'var(--app-accent-bright)' }}>
                  {selectedDaySpentInPrimary > 0
                    ? `Gastaste ${formatMoney(selectedDaySpentInPrimary, primaryCurrency)}`
                    : selectedDayItems.length > 0
                    ? `${selectedDayItems.length} movimiento(s)`
                    : 'Sin gastos'}
                </span>
              </h3>
            </div>
            <p className="text-xs mt-0.5" style={{ color: 'var(--app-text-muted)' }}>
              {effectiveSelectedKey} · Modo{' '}
              {state.profile.activeMode === 'empresa' ? 'Empresa' : 'Personal'}
            </p>
          </div>

          <motion.button
            whileTap={{ scale: 0.94 }}
            type="button"
            onClick={() => onOpenAddForDate(`${effectiveSelectedKey}T12:00:00.000Z`)}
            className="inline-flex items-center gap-1.5 rounded-2xl px-3.5 py-2 text-xs font-extrabold shadow-md cursor-pointer"
            style={{
              background: 'linear-gradient(135deg, var(--app-accent-bright), var(--app-accent))',
              color: 'var(--app-accent-ink)',
            }}
          >
            <Plus size={15} weight="bold" />
            Agregar aquí
          </motion.button>
        </div>

        {selectedDayItems.length === 0 ? (
          <div
            className="rounded-2xl py-8 px-4 text-center"
            style={{
              backgroundColor: 'var(--app-bg-secondary)',
              border: '1px solid var(--app-border)',
            }}
          >
            <p className="text-sm font-bold">Ningún movimiento registrado este día</p>
            <p className="mt-1 text-xs" style={{ color: 'var(--app-text-muted)' }}>
              Pulsa “+ Agregar aquí” para registrar un gasto o ingreso en {selectedDayHeading}.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {selectedDayItems.map((tx) => {
              const cat = state.categories.find((c) => c.id === tx.categoryId);
              const isIncome = tx.type === 'income';
              const timeStr = extractTimeHHmm(tx.dateIso);

              return (
                <div
                  key={tx.id}
                  className="flex items-center justify-between gap-3 rounded-2xl p-3.5"
                  style={{
                    backgroundColor: 'var(--app-bg-secondary)',
                    border: '1px solid var(--app-border)',
                  }}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-lg"
                      style={{ backgroundColor: 'var(--app-surface)' }}
                    >
                      {cat?.emoji || '📌'}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="text-xs sm:text-sm font-bold truncate">{tx.description}</p>
                        {tx.source !== 'manual' && (
                          <span
                            className="inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[9px] font-extrabold shrink-0"
                            style={{
                              backgroundColor: 'var(--app-accent-soft)',
                              color: 'var(--app-accent-bright)',
                            }}
                          >
                            <Sparkle size={9} weight="fill" />
                            {tx.source === 'coty_sale' ? 'Coty Ya' : 'IA'}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px]" style={{ color: 'var(--app-text-muted)' }}>
                        {cat?.name || 'Categoría'} · {timeStr}
                        {tx.merchant ? ` · ${tx.merchant}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className="text-sm font-extrabold tabular-nums"
                      style={{
                        color: isIncome ? 'var(--app-positive)' : 'var(--app-negative)',
                      }}
                    >
                      {isIncome ? '+' : '-'}
                      {formatMoney(tx.amount, tx.currency)}
                    </span>

                    <button
                      type="button"
                      onClick={() => deleteTransaction(tx.id)}
                      aria-label="Eliminar"
                      className="rounded-lg p-1.5 opacity-65 hover:opacity-100 cursor-pointer"
                      style={{ color: 'var(--app-text-muted)' }}
                    >
                      <Trash size={15} weight="bold" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </motion.section>
    </div>
  );
}
