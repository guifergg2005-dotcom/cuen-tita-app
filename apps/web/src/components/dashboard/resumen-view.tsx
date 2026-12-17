'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowsLeftRight,
  Buildings,
  CalendarBlank,
  EnvelopeSimple,
  Fire,
  Palette,
  Planet,
  Plus,
  Sparkle,
  Trash,
  TrendDown,
  TrendUp,
  User,
} from '@phosphor-icons/react';
import {
  buildStreakIncentiveCopy,
  computeBalancesByCurrency,
  computeCategoryBreakdown,
  computeWeekActivityFlags,
  CURRENCIES,
  formatMoney,
  getGreetingByHour,
  type CurrencyCode,
  type UniverseWorldId,
} from '@control-gastos/core';
import { useAppStore } from '@/context/app-store';

export interface ResumenViewProps {
  onNavigateWorld: (w: UniverseWorldId) => void;
  onOpenAddTransaction: () => void;
  onOpenUniverse: () => void;
}

const WEEK_INITIALS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'] as const;

function formatSpanishToday(now: Date): string {
  const formatted = new Intl.DateTimeFormat('es-PE', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(now);
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

function getInitials(name: string): string {
  const parts = (name || 'AT').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'AT';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function ResumenView({
  onNavigateWorld,
  onOpenAddTransaction,
  onOpenUniverse,
}: ResumenViewProps) {
  const {
    state,
    theme,
    setAccountMode,
    setPreferredTheme,
    reopenWendyLetter,
    deleteTransaction,
  } = useAppStore();

  const [activeCurrency, setActiveCurrency] = useState<CurrencyCode>(
    state.profile.defaultCurrency || 'PEN'
  );

  useEffect(() => {
    if (state.profile.defaultCurrency) {
      setActiveCurrency(state.profile.defaultCurrency);
    }
  }, [state.profile.defaultCurrency]);

  const now = useMemo(() => new Date(), []);
  const greeting = getGreetingByHour(state.profile.name, now.getHours());
  const formattedDate = formatSpanishToday(now);

  // Monday-indexed current day (0=Mon .. 6=Sun) and real activity flags
  const todayMondayIdx = (now.getDay() + 6) % 7;
  const weekActivity = useMemo(
    () => computeWeekActivityFlags(state.transactions, now),
    [state.transactions, now]
  );
  const streakCopy = useMemo(
    () =>
      buildStreakIncentiveCopy({
        name: state.profile.name,
        streakDays: state.profile.streakDays,
        hasLoggedToday: Boolean(weekActivity[todayMondayIdx]),
        tone: state.profile.preferredTone,
        isWendyVip: state.profile.isWendyVip,
      }),
    [
      state.profile.name,
      state.profile.streakDays,
      state.profile.preferredTone,
      state.profile.isWendyVip,
      weekActivity,
      todayMondayIdx,
    ]
  );

  // Multi-currency balances without mixing currencies
  const currencySummaries = useMemo(
    () =>
      computeBalancesByCurrency(
        state.transactions,
        state.profile.activeMode,
        state.profile.openingBalances
      ),
    [state.transactions, state.profile.activeMode, state.profile.openingBalances]
  );

  const frontSummary = useMemo(() => {
    return (
      currencySummaries.find((s) => s.currency === activeCurrency) ||
      currencySummaries[0] || {
        currency: activeCurrency,
        openingBalance: 0,
        totalIncome: 0,
        totalSpent: 0,
        available: 0,
        transactionCount: 0,
      }
    );
  }, [currencySummaries, activeCurrency]);

  const backSummaries = useMemo(
    () => currencySummaries.filter((s) => s.currency !== frontSummary.currency),
    [currencySummaries, frontSummary.currency]
  );

  const peekingBackCard = backSummaries[0];

  // Category breakdown for the active mode & active currency
  const categorySlices = useMemo(
    () =>
      computeCategoryBreakdown(
        state.transactions,
        state.categories,
        state.profile.activeMode,
        frontSummary.currency
      ),
    [state.transactions, state.categories, state.profile.activeMode, frontSummary.currency]
  );

  const totalCategorySpent = useMemo(
    () => categorySlices.reduce((acc, s) => acc + s.amount, 0),
    [categorySlices]
  );

  // Recent movements in active mode
  const recentTransactions = useMemo(
    () =>
      state.transactions
        .filter((t) => t.mode === state.profile.activeMode)
        .sort((a, b) => b.dateIso.localeCompare(a.dateIso))
        .slice(0, 8),
    [state.transactions, state.profile.activeMode]
  );

  // Donut SVG geometry
  const donutRadius = 64;
  const donutCircumference = 2 * Math.PI * donutRadius;
  let cumulativeFraction = 0;

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 pb-24">
      {/* =================================================================== */}
      {/* 1. HEADER + PERSONAL <-> EMPRESA SWITCH + WENDY VIP QUICK PILLS     */}
      {/* =================================================================== */}
      <header className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <button
              type="button"
              onClick={() => onNavigateWorld('ajustes')}
              title="Ir a Perfil y Ajustes"
              className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-sm font-extrabold tracking-wide shadow-md transition-transform hover:scale-105 cursor-pointer"
              style={{
                background:
                  'linear-gradient(135deg, var(--app-accent-bright), var(--app-accent))',
                color: 'var(--app-accent-ink)',
              }}
            >
              {getInitials(state.profile.name)}
              {state.profile.isWendyVip && (
                <span
                  className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full text-[10px] text-white shadow"
                  style={{ backgroundColor: '#db2777' }}
                >
                  ✨
                </span>
              )}
            </button>

            <div>
              <p
                className="text-xs font-medium"
                style={{ color: 'var(--app-text-muted)' }}
              >
                {formattedDate}
              </p>
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                {greeting}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <motion.button
              whileTap={{ scale: 0.95 }}
              type="button"
              onClick={onOpenUniverse}
              className="inline-flex items-center gap-2 rounded-2xl px-3.5 py-2.5 text-xs font-extrabold cursor-pointer"
              style={{
                backgroundColor: 'var(--app-surface-raised)',
                border: '1px solid var(--app-border-accent)',
                color: 'var(--app-accent-bright)',
              }}
            >
              <Planet size={17} weight="duotone" />
              <span>Universo</span>
            </motion.button>

            <motion.button
              whileTap={{ scale: 0.95 }}
              type="button"
              onClick={onOpenAddTransaction}
              className="inline-flex items-center gap-1.5 rounded-2xl px-3.5 py-2.5 text-xs font-extrabold shadow-md cursor-pointer"
              style={{
                background:
                  'linear-gradient(135deg, var(--app-accent-bright), var(--app-accent))',
                color: 'var(--app-accent-ink)',
              }}
            >
              <Plus size={16} weight="bold" />
              <span>Registrar</span>
            </motion.button>
          </div>
        </div>

        {/* Prominent Personal <-> Empresa Switch + Wendy VIP Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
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
              className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold transition-all cursor-pointer"
              style={{
                backgroundColor:
                  state.profile.activeMode === 'personal'
                    ? 'var(--app-accent)'
                    : 'transparent',
                color:
                  state.profile.activeMode === 'personal'
                    ? 'var(--app-accent-ink)'
                    : 'var(--app-text-secondary)',
              }}
            >
              <User size={15} weight="bold" />
              Personal
            </button>
            <button
              type="button"
              onClick={() => setAccountMode('empresa')}
              className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold transition-all cursor-pointer"
              style={{
                backgroundColor:
                  state.profile.activeMode === 'empresa'
                    ? 'var(--app-accent)'
                    : 'transparent',
                color:
                  state.profile.activeMode === 'empresa'
                    ? 'var(--app-accent-ink)'
                    : 'var(--app-text-secondary)',
              }}
            >
              <Buildings size={15} weight="bold" />
              Empresa
              {state.profile.companyName ? ` · ${state.profile.companyName}` : ''}
            </button>
          </div>

          {state.profile.isWendyVip && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setPreferredTheme(theme.id === 'wendy_rose' ? 'original' : 'wendy_rose')
                }
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition-transform hover:scale-[1.02] cursor-pointer"
                style={{
                  backgroundColor: 'var(--app-accent-soft)',
                  border: '1px solid var(--app-border-accent)',
                  color: 'var(--app-accent-bright)',
                }}
              >
                <Palette size={14} weight="duotone" />
                {theme.id === 'wendy_rose' ? 'Tema Dorado' : 'Tema Negro & Rosado'}
              </button>

              <button
                type="button"
                onClick={reopenWendyLetter}
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition-transform hover:scale-[1.02] cursor-pointer"
                style={{
                  backgroundColor: 'rgba(244, 114, 182, 0.16)',
                  border: '1px solid rgba(244, 114, 182, 0.5)',
                  color: '#f9a8d4',
                }}
              >
                <EnvelopeSimple size={14} weight="fill" />
                💌 Carta de F.G
              </button>
            </div>
          )}
        </div>
      </header>

      {/* =================================================================== */}
      {/* 2. GAMIFICATION ROW: TU RANKING + RACHA                             */}
      {/* =================================================================== */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {/* TU RANKING CARD */}
        <motion.button
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.99 }}
          type="button"
          onClick={() => onNavigateWorld('ranking')}
          className="clay-card relative flex items-center justify-between overflow-hidden rounded-3xl p-4 sm:p-5 text-left cursor-pointer"
        >
          <div>
            <span
              className="text-[10px] font-extrabold uppercase tracking-widest"
              style={{ color: 'var(--app-accent-bright)' }}
            >
              TU RANKING
            </span>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-extrabold tabular-nums">
                {state.profile.rankingPoints} pts
              </span>
            </div>
            <p className="mt-1 text-xs font-medium" style={{ color: 'var(--app-text-secondary)' }}>
              {state.profile.rankingPosition > 0 ? (
                <>
                  Puesto <strong>#{state.profile.rankingPosition}</strong> este mes
                </>
              ) : (
                'Registra tu primer movimiento'
              )}
            </p>
          </div>

          <div className="relative flex items-center">
            <img
              src="/assets/universe/proyeccion.png"
              alt="Progreso"
              className="h-10 w-10 object-contain opacity-80 -mr-2"
              draggable={false}
            />
            <img
              src="/assets/universe/trofeo-3d.png"
              alt="Trofeo Ranking"
              className="h-14 w-14 object-contain drop-shadow-lg"
              draggable={false}
            />
          </div>
        </motion.button>

        {/* RACHA CARD */}
        <motion.button
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.99 }}
          type="button"
          onClick={() => onNavigateWorld('ranking')}
          className="clay-card flex flex-col justify-between rounded-3xl p-4 sm:p-5 text-left cursor-pointer"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5">
                <Fire size={16} weight="fill" style={{ color: 'var(--app-accent-bright)' }} />
                <span className="text-sm font-extrabold">
                  {streakCopy.headline}
                </span>
              </div>
              <p className="mt-0.5 text-xs leading-snug" style={{ color: 'var(--app-text-secondary)' }}>
                {streakCopy.subtext}
              </p>
            </div>
            <span
              className="shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold"
              style={{
                backgroundColor: 'var(--app-accent-soft)',
                color: 'var(--app-accent-bright)',
              }}
            >
              {streakCopy.badge}
            </span>
          </div>

          {/* L M M J V S D Real Activity Dots */}
          <div className="mt-3.5 flex items-center justify-between gap-1.5">
            {WEEK_INITIALS.map((letter, idx) => {
              const isLit = Boolean(weekActivity[idx]);
              const isToday = idx === todayMondayIdx;
              return (
                <div key={`${letter}-${idx}`} className="flex flex-col items-center gap-1">
                  <div
                    className="flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-extrabold transition-all"
                    style={{
                      backgroundColor: isLit
                        ? 'var(--app-accent)'
                        : 'var(--app-bg-secondary)',
                      color: isLit ? 'var(--app-accent-ink)' : 'var(--app-text-muted)',
                      border: isToday
                        ? '2px solid var(--app-accent-bright)'
                        : '1px solid var(--app-border)',
                      boxShadow: isLit ? '0 0 12px var(--app-star-glow)' : 'none',
                    }}
                  >
                    {letter}
                  </div>
                </div>
              );
            })}
          </div>
        </motion.button>
      </section>

      {/* =================================================================== */}
      {/* 3. STACKED MULTI-CURRENCY BALANCE CARDS                             */}
      {/* =================================================================== */}
      <section className="relative pt-8">
        {/* Back Peeking Currency Card (e.g. USD) */}
        {peekingBackCard && (
          <motion.button
            type="button"
            whileHover={{ y: -4 }}
            onClick={() => setActiveCurrency(peekingBackCard.currency)}
            className="absolute top-0 left-3 right-3 sm:left-5 sm:right-5 z-0 flex items-center justify-between rounded-t-3xl px-5 pt-2.5 pb-7 text-xs font-bold transition-all cursor-pointer"
            style={{
              backgroundColor: 'var(--app-bg-secondary)',
              border: '1px solid var(--app-border)',
              color: 'var(--app-text-secondary)',
            }}
            title={`Cambiar vista principal a ${peekingBackCard.currency}`}
          >
            <span className="inline-flex items-center gap-1.5">
              <span>{CURRENCIES[peekingBackCard.currency]?.flag}</span>
              <span>{peekingBackCard.currency}</span>
              <span style={{ color: 'var(--app-text-muted)' }}>· Toca para alternar</span>
            </span>
            <span className="inline-flex items-center gap-1.5 font-extrabold tabular-nums">
              {formatMoney(peekingBackCard.available, peekingBackCard.currency)}
              <ArrowsLeftRight size={13} weight="bold" />
            </span>
          </motion.button>
        )}

        {/* Front Hero Balance Card */}
        <motion.div
          key={`${frontSummary.currency}-${state.profile.activeMode}`}
          initial={{ opacity: 0.85, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="clay-card-accent relative z-10 rounded-3xl p-6 sm:p-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="inline-flex items-center gap-2">
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold"
                style={{
                  backgroundColor: 'var(--app-accent-soft)',
                  border: '1px solid var(--app-border-accent)',
                  color: 'var(--app-accent-bright)',
                }}
              >
                <span>{CURRENCIES[frontSummary.currency]?.flag}</span>
                <span>{frontSummary.currency}</span>
              </span>

              <span
                className="rounded-full px-2.5 py-1 text-[11px] font-semibold"
                style={{
                  backgroundColor: 'var(--app-bg-secondary)',
                  color: 'var(--app-text-secondary)',
                }}
              >
                {state.profile.activeMode === 'empresa' ? '🏢 Cuenta Empresa' : '👤 Cuenta Personal'}
              </span>
            </div>

            {/* Extra currency pills if user has >2 currencies */}
            {currencySummaries.length > 1 && (
              <div className="flex items-center gap-1">
                {currencySummaries.map((c) => (
                  <button
                    key={c.currency}
                    type="button"
                    onClick={() => setActiveCurrency(c.currency)}
                    className="rounded-lg px-2 py-1 text-[11px] font-bold cursor-pointer"
                    style={{
                      backgroundColor:
                        c.currency === frontSummary.currency
                          ? 'var(--app-accent)'
                          : 'var(--app-bg-secondary)',
                      color:
                        c.currency === frontSummary.currency
                          ? 'var(--app-accent-ink)'
                          : 'var(--app-text-muted)',
                    }}
                  >
                    {c.currency}
                  </button>
                ))}
              </div>
            )}
          </div>

          <p
            className="text-xs font-semibold uppercase tracking-wider"
            style={{ color: 'var(--app-text-secondary)' }}
          >
            Saldo disponible
          </p>

          <div className="mt-1 flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight tabular-nums">
              {formatMoney(frontSummary.available, frontSummary.currency)}
            </h2>

            {state.profile.activeMode === 'personal' && (
              <span
                className="rounded-full px-3 py-1 text-xs font-semibold tabular-nums"
                style={{
                  backgroundColor: 'var(--app-bg-secondary)',
                  border: '1px solid var(--app-border)',
                  color: 'var(--app-text-secondary)',
                }}
              >
                Vienes de antes:{' '}
                <strong style={{ color: 'var(--app-accent-bright)' }}>
                  {frontSummary.openingBalance >= 0 ? '+' : ''}
                  {formatMoney(frontSummary.openingBalance, frontSummary.currency)}
                </strong>
              </span>
            )}
          </div>

          {/* Ingresos vs Gastos Split */}
          <div
            className="mt-6 grid grid-cols-2 gap-3 rounded-2xl p-3.5"
            style={{
              backgroundColor: 'var(--app-bg-secondary)',
              border: '1px solid var(--app-border)',
            }}
          >
            <div className="flex items-center gap-2.5">
              <div
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                style={{ backgroundColor: 'rgba(74, 222, 128, 0.14)' }}
              >
                <TrendUp size={18} weight="bold" style={{ color: 'var(--app-positive)' }} />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-medium" style={{ color: 'var(--app-text-muted)' }}>
                  Ingresos
                </p>
                <p
                  className="text-sm sm:text-base font-extrabold tabular-nums truncate"
                  style={{ color: 'var(--app-positive)' }}
                >
                  +{formatMoney(frontSummary.totalIncome, frontSummary.currency)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <div
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                style={{ backgroundColor: 'rgba(248, 113, 113, 0.14)' }}
              >
                <TrendDown size={18} weight="bold" style={{ color: 'var(--app-negative)' }} />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-medium" style={{ color: 'var(--app-text-muted)' }}>
                  Gastos
                </p>
                <p
                  className="text-sm sm:text-base font-extrabold tabular-nums truncate"
                  style={{ color: 'var(--app-negative)' }}
                >
                  -{formatMoney(frontSummary.totalSpent, frontSummary.currency)}
                </p>
              </div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* =================================================================== */}
      {/* 4. POR CATEGORÍA (3D DONUT CHART) + RECENT MOVEMENTS                */}
      {/* =================================================================== */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* 3D-Styled Multi-Ring Donut Chart */}
        <div className="lg:col-span-5 clay-card rounded-3xl p-5 sm:p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-extrabold">Por categoría</h3>
              <p className="text-xs" style={{ color: 'var(--app-text-muted)' }}>
                Distribución en {frontSummary.currency}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateWorld('analitica')}
              className="text-xs font-bold cursor-pointer"
              style={{ color: 'var(--app-accent-bright)' }}
            >
              Ver analítica →
            </button>
          </div>

          {categorySlices.length === 0 ? (
            <div className="my-auto py-8 text-center">
              <img
                src="/assets/universe/analisis.png"
                alt="Sin gastos"
                className="mx-auto h-16 w-16 object-contain opacity-75 mb-3"
                draggable={false}
              />
              <p className="text-sm font-bold">Aún no hay gastos en {frontSummary.currency}</p>
              <p className="mt-1 text-xs" style={{ color: 'var(--app-text-muted)' }}>
                Registra tu primer movimiento para ver el gráfico 3D.
              </p>
            </div>
          ) : (
            <>
              <div className="relative mx-auto my-2 flex h-48 w-48 items-center justify-center">
                <svg
                  viewBox="0 0 180 180"
                  className="h-full w-full -rotate-90 overflow-visible"
                  style={{
                    filter: 'drop-shadow(0 12px 16px rgba(0, 0, 0, 0.55))',
                  }}
                >
                  {/* 3D Base Depth Shadow Ring */}
                  <circle
                    cx="86"
                    cy="90"
                    r={donutRadius}
                    fill="none"
                    stroke="rgba(0,0,0,0.48)"
                    strokeWidth="24"
                  />
                  {/* Background Track Ring */}
                  <circle
                    cx="90"
                    cy="90"
                    r={donutRadius}
                    fill="none"
                    stroke="var(--app-bg-secondary)"
                    strokeWidth="22"
                  />
                  {/* Category Slices */}
                  {categorySlices.map((slice) => {
                    const fraction = totalCategorySpent > 0 ? slice.amount / totalCategorySpent : 0;
                    const dashLength = Math.max(2, fraction * donutCircumference);
                    const dashOffset = -cumulativeFraction * donutCircumference;
                    cumulativeFraction += fraction;

                    return (
                      <circle
                        key={slice.categoryId}
                        cx="90"
                        cy="90"
                        r={donutRadius}
                        fill="none"
                        stroke={slice.color}
                        strokeWidth="22"
                        strokeDasharray={`${dashLength} ${donutCircumference}`}
                        strokeDashoffset={dashOffset}
                        strokeLinecap="butt"
                      />
                    );
                  })}
                  {/* Inner Gloss Highlight Ring */}
                  <circle
                    cx="90"
                    cy="90"
                    r={donutRadius - 12}
                    fill="none"
                    stroke="rgba(255,255,255,0.07)"
                    strokeWidth="1.5"
                  />
                </svg>

                {/* Center Total Label */}
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4">
                  <span
                    className="text-[10px] font-bold uppercase tracking-wider"
                    style={{ color: 'var(--app-text-muted)' }}
                  >
                    Total gastos
                  </span>
                  <span className="text-sm sm:text-base font-extrabold tabular-nums">
                    {formatMoney(totalCategorySpent, frontSummary.currency)}
                  </span>
                </div>
              </div>

              {/* Slice Breakdown List */}
              <div className="mt-4 space-y-2.5">
                {categorySlices.map((slice) => (
                  <div
                    key={slice.categoryId}
                    className="flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="h-3 w-3 shrink-0 rounded-full"
                        style={{ backgroundColor: slice.color }}
                      />
                      <span className="truncate font-semibold">
                        {slice.emoji} {slice.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 tabular-nums">
                      <span className="font-bold">
                        {formatMoney(slice.amount, frontSummary.currency)}
                      </span>
                      <span
                        className="rounded-md px-1.5 py-0.5 text-[10px] font-extrabold"
                        style={{
                          backgroundColor: 'var(--app-bg-secondary)',
                          color: 'var(--app-text-secondary)',
                        }}
                      >
                        {slice.percentage}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Recent Movements + Quick Jump to Calendario ("Tu mes") */}
        <div className="lg:col-span-7 clay-card rounded-3xl p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h3 className="text-base font-extrabold">Últimos movimientos</h3>
                <p className="text-xs" style={{ color: 'var(--app-text-muted)' }}>
                  Modo {state.profile.activeMode === 'empresa' ? 'Empresa' : 'Personal'}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onNavigateWorld('calendario')}
                className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-extrabold cursor-pointer"
                style={{
                  backgroundColor: 'var(--app-accent-soft)',
                  border: '1px solid var(--app-border-accent)',
                  color: 'var(--app-accent-bright)',
                }}
              >
                <CalendarBlank size={14} weight="bold" />
                Tu mes (Calendario) →
              </button>
            </div>

            {recentTransactions.length === 0 ? (
              <div className="py-10 text-center">
                <p className="text-sm font-bold">Sin movimientos registrados</p>
                <p className="mt-1 text-xs" style={{ color: 'var(--app-text-muted)' }}>
                  Usa el botón + Registrar o el escáner con IA para empezar.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {recentTransactions.map((tx) => {
                  const cat = state.categories.find((c) => c.id === tx.categoryId);
                  const dateLabel = tx.dateIso.slice(5, 10);
                  const isIncome = tx.type === 'income';
                  return (
                    <div
                      key={tx.id}
                      className="flex items-center justify-between gap-3 rounded-2xl p-3 transition-colors"
                      style={{
                        backgroundColor: 'var(--app-bg-secondary)',
                        border: '1px solid var(--app-border)',
                      }}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                          style={{ backgroundColor: 'var(--app-surface)' }}
                        >
                          {cat?.iconAsset ? (
                            <img
                              src={`/assets/universe/${cat.iconAsset}`}
                              alt={cat.name}
                              className="h-7 w-7 object-contain"
                              draggable={false}
                            />
                          ) : (
                            <span className="text-base">{cat?.emoji || '📌'}</span>
                          )}
                          <span className="absolute -bottom-1 -right-1 text-xs">
                            {cat?.emoji || '📌'}
                          </span>
                        </div>

                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="text-xs sm:text-sm font-bold truncate">
                              {tx.description}
                            </p>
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
                          <p
                            className="text-[11px] truncate"
                            style={{ color: 'var(--app-text-muted)' }}
                          >
                            {cat?.name || 'General'} · {dateLabel}
                            {tx.taxDeductible ? ' · Factura deducible' : ''}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className="text-xs sm:text-sm font-extrabold tabular-nums"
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
                          aria-label="Eliminar movimiento"
                          title="Eliminar movimiento"
                          className="rounded-lg p-1.5 opacity-70 hover:opacity-100 transition-opacity cursor-pointer"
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
          </div>
        </div>
      </section>
    </div>
  );
}
