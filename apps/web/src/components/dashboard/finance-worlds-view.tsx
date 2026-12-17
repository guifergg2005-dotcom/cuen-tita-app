'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Buildings,
  ChatCircleDots,
  CheckCircle,
  CloudCheck,
  Crown,
  DeviceMobile,
  DownloadSimple,
  Fire,
  LockKey,
  Palette,
  Plus,
  SignOut,
  Sparkle,
  Trophy,
  UploadSimple,
  User,
  Users,
} from '@phosphor-icons/react';
import {
  APP_THEMES,
  ASSISTANT_TONES,
  buildWhatsAppFeedbackUrl,
  computeBalancesByCurrency,
  computeCategoryBreakdown,
  computeWeeklySummaryStats,
  CURRENCIES,
  formatMoney,
  hashLockPattern,
  type AppThemeId,
  type AssistantTone,
  type CurrencyCode,
  type UniverseWorldId,
  type WeeklyAiReport,
} from '@control-gastos/core';
import { useAppStore } from '@/context/app-store';
import { WebPatternPad } from './app-lock-gate';

export type SecondaryFinanceWorldId = Exclude<
  UniverseWorldId,
  'resumen' | 'calendario' | 'wendy_catalogo' | 'wendy_ventas'
>;

export interface FinanceWorldsViewProps {
  world: SecondaryFinanceWorldId;
  onBackToResumen: () => void;
}

export function FinanceWorldsView({ world, onBackToResumen }: FinanceWorldsViewProps) {
  const {
    state,
    upsertSavingsGoal,
    addSavingsInstallment,
    upsertFixedExpense,
    toggleFixedExpensePaid,
    upsertReceivable,
    registerReceivablePayment,
    updateDuo,
    updateProfile,
    setAccountMode,
    setAssistantTone,
    setPreferredTheme,
    updateAppLock,
    exportLocalBackup,
    importLocalBackup,
    resetAllDataToZero,
    logoutUser,
    reopenWendyLetter,
    triggerWendyFgNotification,
    pushToast,
    cloudConfig,
    cloudConnected,
    cloudAccessPin,
    lastCloudSyncAt,
    syncBusy,
    configureCloudSync,
    syncAccountWithCloud,
  } = useAppStore();

  const [fbProjectId, setFbProjectId] = useState(cloudConfig.projectId || '');
  const [fbApiKey, setFbApiKey] = useState(cloudConfig.apiKey || '');
  const [syncPinInput, setSyncPinInput] = useState(cloudAccessPin || '');
  const [weeklyReport, setWeeklyReport] = useState<WeeklyAiReport | null>(null);
  const [weeklyLoading, setWeeklyLoading] = useState(false);
  const [feedbackCat, setFeedbackCat] = useState('💡 Nueva función');
  const [feedbackRating, setFeedbackRating] = useState(5);
  const [feedbackText, setFeedbackText] = useState('');

  const weeklyStats = useMemo(
    () =>
      computeWeeklySummaryStats({
        transactions: state.transactions,
        categories: state.categories,
        mode: state.profile.activeMode,
        currency: state.profile.defaultCurrency,
      }),
    [state.transactions, state.categories, state.profile.activeMode, state.profile.defaultCurrency]
  );

  const handleAnalyzeWeek = async () => {
    setWeeklyLoading(true);
    try {
      const res = await fetch('/api/ai/weekly', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transactions: state.transactions,
          categories: state.categories,
          mode: state.profile.activeMode,
          currency: state.profile.defaultCurrency,
          tone: state.profile.preferredTone,
          userName: state.profile.name,
          isWendyVip: state.profile.isWendyVip,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; report?: WeeklyAiReport };
      if (json.ok && json.report) {
        setWeeklyReport(json.report);
      }
    } catch {
      pushToast({
        title: 'No se pudo conectar con Gemini',
        message: 'Revisa tu conexión e inténtalo de nuevo.',
        emoji: '⚠️',
      });
    } finally {
      setWeeklyLoading(false);
    }
  };

  const [showPatternSetup, setShowPatternSetup] = useState(false);
  const [firstPattern, setFirstPattern] = useState<number[] | null>(null);
  const [patternError, setPatternError] = useState('');

  const activeMode = state.profile.activeMode;
  const currency = state.profile.defaultCurrency;
  const currentYm = new Date().toISOString().slice(0, 7);

  // Forms local state
  const [goalName, setGoalName] = useState('');
  const [goalTarget, setGoalTarget] = useState('');
  const [installmentMap, setInstallmentMap] = useState<Record<string, string>>({});

  const [fixName, setFixName] = useState('');
  const [fixAmount, setFixAmount] = useState('');
  const [fixDay, setFixDay] = useState('15');

  const [recDebtor, setRecDebtor] = useState('');
  const [recConcept, setRecConcept] = useState('');
  const [recAmount, setRecAmount] = useState('');

  const [duoPartner, setDuoPartner] = useState(state.duo.partnerName || '');
  const [duoDesc, setDuoDesc] = useState('');
  const [duoAmt, setDuoAmt] = useState('');
  const [duoPaidBy, setDuoPaidBy] = useState<'me' | 'partner'>('me');

  // Settings form state
  const [profName, setProfName] = useState(state.profile.name);
  const [profPhone, setProfPhone] = useState(state.profile.phone);
  const [profEmail, setProfEmail] = useState(state.profile.email);
  const [profCompany, setProfCompany] = useState(state.profile.companyName || '');
  const [profRuc, setProfRuc] = useState(state.profile.companyRuc || '');
  const [openPen, setOpenPen] = useState(String(state.profile.openingBalances.PEN ?? 0));
  const [openUsd, setOpenUsd] = useState(String(state.profile.openingBalances.USD ?? 0));

  const balances = useMemo(
    () => computeBalancesByCurrency(state.transactions, activeMode, state.profile.openingBalances, currentYm),
    [state.transactions, activeMode, state.profile.openingBalances, currentYm]
  );

  const primaryBalance = balances.find((b) => b.currency === currency) || balances[0];
  const categoryBreakdown = useMemo(
    () => computeCategoryBreakdown(state.transactions, state.categories, activeMode, currency, currentYm),
    [state.transactions, state.categories, activeMode, currency, currentYm]
  );

  const handleExportCsv = () => {
    const rows = [
      ['Fecha', 'Modo', 'Tipo', 'Moneda', 'Monto', 'Categoria', 'Descripcion', 'Deducible'].join(','),
      ...state.transactions
        .filter((t) => t.mode === activeMode)
        .map((t) =>
          [
            t.dateIso.slice(0, 10),
            t.mode,
            t.type === 'income' ? 'Ingreso' : 'Egreso',
            t.currency,
            t.amount.toFixed(2),
            `"${t.categoryId}"`,
            `"${(t.description || '').replace(/"/g, '""')}"`,
            t.taxDeductible ? 'SI' : 'NO',
          ].join(',')
        ),
    ].join('\n');
    const blob = new Blob(['\uFEFF' + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `reporte-${activeMode}-${currentYm}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBackToResumen}
          className="inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold transition hover:brightness-110"
          style={{
            borderColor: 'var(--app-border-accent)',
            backgroundColor: 'var(--app-surface)',
            color: 'var(--app-accent-bright)',
          }}
        >
          <ArrowLeft size={15} weight="bold" /> Volver al Resumen
        </button>

        <span
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold uppercase"
          style={{ backgroundColor: 'var(--app-accent-soft)', color: 'var(--app-accent-bright)' }}
        >
          {activeMode === 'empresa' ? <Buildings size={14} /> : <User size={14} />}
          Modo {activeMode}
        </span>
      </div>

      {/* 1. AHORRO */}
      {world === 'ahorro' && (
        <div className="space-y-6">
          <div className="clay-card-accent rounded-3xl p-6">
            <div className="flex items-center gap-4">
              <img src="/assets/universe/ahorro.png" alt="Ahorro" className="h-16 w-16 object-contain" />
              <div>
                <h2 className="text-2xl font-bold">Metas de Ahorro</h2>
                <p className="text-sm" style={{ color: 'var(--app-text-secondary)' }}>
                  Construye tus objetivos paso a paso en modo {activeMode}.
                </p>
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const target = parseFloat(goalTarget);
                if (!goalName.trim() || !Number.isFinite(target) || target <= 0) return;
                upsertSavingsGoal({
                  id: `goal-${Date.now()}`,
                  name: goalName.trim(),
                  targetAmount: target,
                  currentAmount: 0,
                  currency,
                  iconAsset: 'ahorro.png',
                  color: '#4ade80',
                  mode: activeMode,
                  installments: [],
                });
                setGoalName('');
                setGoalTarget('');
              }}
              className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3"
            >
              <input
                type="text"
                placeholder="Nombre de la meta (ej: Viaje, Equipo)"
                value={goalName}
                onChange={(e) => setGoalName(e.target.value)}
                className="rounded-xl border px-3.5 py-2.5 text-sm outline-none"
                style={{ backgroundColor: 'var(--app-bg-secondary)', borderColor: 'var(--app-border)' }}
              />
              <input
                type="number"
                placeholder={`Meta en ${currency}`}
                value={goalTarget}
                onChange={(e) => setGoalTarget(e.target.value)}
                className="rounded-xl border px-3.5 py-2.5 text-sm tabular-nums outline-none"
                style={{ backgroundColor: 'var(--app-bg-secondary)', borderColor: 'var(--app-border)' }}
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold"
                style={{ backgroundColor: 'var(--app-accent)', color: 'var(--app-accent-ink)' }}
              >
                <Plus size={15} weight="bold" /> Crear Meta
              </button>
            </form>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {state.savingsGoals
              .filter((g) => g.mode === activeMode)
              .map((g) => {
                const pct = Math.min(100, Math.round((g.currentAmount / Math.max(1, g.targetAmount)) * 100));
                return (
                  <div key={g.id} className="clay-card rounded-3xl p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="font-bold text-lg">{g.name}</h3>
                      <span className="text-sm font-extrabold tabular-nums" style={{ color: 'var(--app-accent-bright)' }}>
                        {pct}%
                      </span>
                    </div>
                    <div className="h-3 w-full overflow-hidden rounded-full bg-black/40">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${pct}%`, backgroundColor: 'var(--app-positive)' }}
                      />
                    </div>
                    <div className="flex justify-between text-xs tabular-nums" style={{ color: 'var(--app-text-secondary)' }}>
                      <span>Ahorrado: {formatMoney(g.currentAmount, g.currency)}</span>
                      <span>Meta: {formatMoney(g.targetAmount, g.currency)}</span>
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        placeholder="Monto a abonar"
                        value={installmentMap[g.id] || ''}
                        onChange={(e) => setInstallmentMap((p) => ({ ...p, [g.id]: e.target.value }))}
                        className="flex-1 rounded-xl border px-3 py-1.5 text-xs tabular-nums"
                        style={{ backgroundColor: 'var(--app-bg-secondary)', borderColor: 'var(--app-border)' }}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const v = parseFloat(installmentMap[g.id] || '0');
                          if (v > 0) {
                            addSavingsInstallment(g.id, v, 'Aporte rápido');
                            setInstallmentMap((p) => ({ ...p, [g.id]: '' }));
                          }
                        }}
                        className="rounded-xl px-4 py-1.5 text-xs font-bold"
                        style={{ backgroundColor: 'var(--app-accent)', color: 'var(--app-accent-ink)' }}
                      >
                        + Abonar
                      </button>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* 2. FIJOS DEL MES */}
      {world === 'fijos' && (
        <div className="space-y-6">
          <div className="clay-card-accent rounded-3xl p-6">
            <div className="flex items-center gap-4">
              <img src="/assets/universe/fijos.png" alt="Fijos" className="h-16 w-16 object-contain" />
              <div>
                <h2 className="text-2xl font-bold">Pagos Fijos del Mes</h2>
                <p className="text-sm" style={{ color: 'var(--app-text-secondary)' }}>
                  Alquiler, servicios, suscripciones y obligaciones de modo {activeMode}.
                </p>
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const amt = parseFloat(fixAmount);
                if (!fixName.trim() || !Number.isFinite(amt) || amt <= 0) return;
                upsertFixedExpense({
                  id: `fix-${Date.now()}`,
                  name: fixName.trim(),
                  amount: amt,
                  currency,
                  categoryId: 'servicios',
                  dueDayOfMonth: Math.min(31, Math.max(1, parseInt(fixDay, 10) || 15)),
                  paidMonths: [],
                  mode: activeMode,
                  autoRemind: true,
                });
                setFixName('');
                setFixAmount('');
              }}
              className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-4"
            >
              <input
                type="text"
                placeholder="Concepto (ej: Luz, Alquiler)"
                value={fixName}
                onChange={(e) => setFixName(e.target.value)}
                className="rounded-xl border px-3 py-2 text-sm sm:col-span-2"
                style={{ backgroundColor: 'var(--app-bg-secondary)', borderColor: 'var(--app-border)' }}
              />
              <input
                type="number"
                placeholder="Monto"
                value={fixAmount}
                onChange={(e) => setFixAmount(e.target.value)}
                className="rounded-xl border px-3 py-2 text-sm tabular-nums"
                style={{ backgroundColor: 'var(--app-bg-secondary)', borderColor: 'var(--app-border)' }}
              />
              <button
                type="submit"
                className="rounded-xl px-4 py-2 text-xs font-extrabold"
                style={{ backgroundColor: 'var(--app-accent)', color: 'var(--app-accent-ink)' }}
              >
                + Agregar Fijo
              </button>
            </form>
          </div>

          <div className="space-y-3">
            {state.fixedExpenses
              .filter((f) => f.mode === activeMode)
              .map((f) => {
                const isPaid = f.paidMonths.includes(currentYm);
                return (
                  <div
                    key={f.id}
                    className="clay-card flex flex-wrap items-center justify-between gap-4 rounded-2xl p-4"
                  >
                    <div>
                      <div className="font-bold">{f.name}</div>
                      <div className="text-xs" style={{ color: 'var(--app-text-muted)' }}>
                        Vence el día {f.dueDayOfMonth} de cada mes
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-extrabold tabular-nums">{formatMoney(f.amount, f.currency)}</span>
                      <button
                        type="button"
                        onClick={() => toggleFixedExpensePaid(f.id, currentYm)}
                        className="inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold"
                        style={{
                          backgroundColor: isPaid ? 'rgba(74,222,128,0.18)' : 'var(--app-surface-raised)',
                          color: isPaid ? 'var(--app-positive)' : 'var(--app-text-secondary)',
                          border: '1px solid var(--app-border)',
                        }}
                      >
                        <CheckCircle size={15} weight={isPaid ? 'fill' : 'regular'} />
                        {isPaid ? 'Pagado este mes' : 'Marcar pagado'}
                      </button>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* 3. COBROS */}
      {world === 'cobros' && (
        <div className="space-y-6">
          <div className="clay-card-accent rounded-3xl p-6">
            <div className="flex items-center gap-4">
              <img src="/assets/universe/cobrar.png" alt="Cobros" className="h-16 w-16 object-contain" />
              <div>
                <h2 className="text-2xl font-bold">Cuentas por Cobrar</h2>
                <p className="text-sm" style={{ color: 'var(--app-text-secondary)' }}>
                  Registra quién te debe y lleva el control de abonos pendientes.
                </p>
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const amt = parseFloat(recAmount);
                if (!recDebtor.trim() || !Number.isFinite(amt) || amt <= 0) return;
                upsertReceivable({
                  id: `rec-${Date.now()}`,
                  debtorName: recDebtor.trim(),
                  concept: recConcept.trim() || 'Por cobrar',
                  amount: amt,
                  paidAmount: 0,
                  currency,
                  status: 'pending',
                  mode: activeMode,
                  createdAt: new Date().toISOString(),
                });
                setRecDebtor('');
                setRecConcept('');
                setRecAmount('');
              }}
              className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-4"
            >
              <input
                type="text"
                placeholder="Quién te debe"
                value={recDebtor}
                onChange={(e) => setRecDebtor(e.target.value)}
                className="rounded-xl border px-3 py-2 text-sm"
                style={{ backgroundColor: 'var(--app-bg-secondary)', borderColor: 'var(--app-border)' }}
              />
              <input
                type="text"
                placeholder="Motivo / Concepto"
                value={recConcept}
                onChange={(e) => setRecConcept(e.target.value)}
                className="rounded-xl border px-3 py-2 text-sm"
                style={{ backgroundColor: 'var(--app-bg-secondary)', borderColor: 'var(--app-border)' }}
              />
              <input
                type="number"
                placeholder="Monto"
                value={recAmount}
                onChange={(e) => setRecAmount(e.target.value)}
                className="rounded-xl border px-3 py-2 text-sm tabular-nums"
                style={{ backgroundColor: 'var(--app-bg-secondary)', borderColor: 'var(--app-border)' }}
              />
              <button
                type="submit"
                className="rounded-xl px-4 py-2 text-xs font-extrabold"
                style={{ backgroundColor: 'var(--app-accent)', color: 'var(--app-accent-ink)' }}
              >
                + Registrar Cobro
              </button>
            </form>
          </div>

          <div className="space-y-3">
            {state.receivables
              .filter((r) => r.mode === activeMode)
              .map((r) => {
                const pending = Math.max(0, r.amount - r.paidAmount);
                return (
                  <div key={r.id} className="clay-card flex flex-wrap items-center justify-between gap-4 rounded-2xl p-4">
                    <div>
                      <div className="font-bold">{r.debtorName}</div>
                      <div className="text-xs" style={{ color: 'var(--app-text-secondary)' }}>
                        {r.concept} · Pagado: {formatMoney(r.paidAmount, r.currency)} de {formatMoney(r.amount, r.currency)}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-extrabold tabular-nums" style={{ color: 'var(--app-accent-bright)' }}>
                        Falta: {formatMoney(pending, r.currency)}
                      </span>
                      {pending > 0 && (
                        <button
                          type="button"
                          onClick={() => registerReceivablePayment(r.id, pending)}
                          className="rounded-full px-4 py-1.5 text-xs font-bold"
                          style={{ backgroundColor: 'var(--app-accent)', color: 'var(--app-accent-ink)' }}
                        >
                          Liquidar cobro
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* 4. CÓMO VAS & PROYECCIÓN & ANALÍTICA */}
      {(world === 'como_vas' || world === 'proyeccion' || world === 'analitica') && (
        <div className="space-y-6">
          <div className="clay-card-accent rounded-3xl p-6 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <img
                src={`/assets/universe/${world === 'como_vas' ? 'como-vas.png' : world === 'proyeccion' ? 'proyeccion.png' : 'analisis.png'}`}
                alt={world}
                className="h-16 w-16 object-contain"
              />
              <div>
                <h2 className="text-2xl font-bold">
                  {world === 'como_vas'
                    ? '¿Cómo vas con tus presupuestos?'
                    : world === 'proyeccion'
                    ? 'Proyección de Cierre de Mes'
                    : 'Analítica & Reporte Tributario'}
                </h2>
                <p className="text-sm" style={{ color: 'var(--app-text-secondary)' }}>
                  Disponible actual en {currency}:{' '}
                  <strong className="tabular-nums" style={{ color: 'var(--app-accent-bright)' }}>
                    {formatMoney(primaryBalance?.available ?? 0, currency)}
                  </strong>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold"
              style={{ backgroundColor: 'var(--app-accent)', color: 'var(--app-accent-ink)' }}
            >
              <DownloadSimple size={16} weight="bold" /> Exportar CSV ({activeMode})
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="clay-card rounded-2xl p-5">
              <span className="text-xs uppercase" style={{ color: 'var(--app-text-muted)' }}>Ingresos del mes</span>
              <div className="mt-1 text-2xl font-extrabold tabular-nums" style={{ color: 'var(--app-positive)' }}>
                {formatMoney(primaryBalance?.totalIncome ?? 0, currency)}
              </div>
            </div>
            <div className="clay-card rounded-2xl p-5">
              <span className="text-xs uppercase" style={{ color: 'var(--app-text-muted)' }}>Gastos del mes</span>
              <div className="mt-1 text-2xl font-extrabold tabular-nums" style={{ color: 'var(--app-negative)' }}>
                {formatMoney(primaryBalance?.totalSpent ?? 0, currency)}
              </div>
            </div>
            <div className="clay-card rounded-2xl p-5">
              <span className="text-xs uppercase" style={{ color: 'var(--app-text-muted)' }}>
                {activeMode === 'empresa' ? 'Gastos Deducibles' : 'Fijos pendientes'}
              </span>
              <div className="mt-1 text-2xl font-extrabold tabular-nums" style={{ color: 'var(--app-accent-bright)' }}>
                {activeMode === 'empresa'
                  ? formatMoney(
                      state.transactions
                        .filter((t) => t.mode === 'empresa' && t.taxDeductible && t.currency === currency)
                        .reduce((s, t) => s + t.amount, 0),
                      currency
                    )
                  : formatMoney(
                      state.fixedExpenses
                        .filter((f) => f.mode === activeMode && !f.paidMonths.includes(currentYm))
                        .reduce((s, f) => s + f.amount, 0),
                      currency
                    )}
              </div>
            </div>
          </div>

          {/* Reporte Semanal Gemini IA + Gráfico de 7 días */}
          <div className="clay-card-accent rounded-3xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider" style={{ color: 'var(--app-accent-bright)' }}>
                  <Sparkle size={15} weight="fill" /> Coach Semanal Gemini IA · Tono {ASSISTANT_TONES[state.profile.preferredTone].name}
                </div>
                <h3 className="mt-1 text-lg font-extrabold">
                  Tus últimos 7 días ({formatMoney(weeklyStats.totalSpent, currency)} gastados · {formatMoney(weeklyStats.totalIncome, currency)} ingresados)
                </h3>
              </div>

              <button
                type="button"
                disabled={weeklyLoading}
                onClick={() => void handleAnalyzeWeek()}
                className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-extrabold shadow-lg disabled:opacity-60 cursor-pointer"
                style={{ backgroundColor: 'var(--app-accent)', color: 'var(--app-accent-ink)' }}
              >
                <Sparkle size={15} weight="fill" />
                {weeklyLoading ? 'Analizando tu semana...' : 'Analizar mi semana con IA ✨'}
              </button>
            </div>

            {/* Gráfico de barras de 7 días */}
            <div className="grid grid-cols-7 gap-2 pt-2">
              {(() => {
                const maxVal = Math.max(
                  1,
                  ...weeklyStats.days.map((d) => Math.max(d.spent, d.income))
                );
                return weeklyStats.days.map((d) => {
                  const spentH = Math.round((d.spent / maxVal) * 96);
                  const incH = Math.round((d.income / maxVal) * 96);
                  return (
                    <div key={d.dateKey} className="flex flex-col items-center gap-1.5">
                      <div className="flex h-28 items-end gap-1">
                        <div
                          title={`Ingresos: ${formatMoney(d.income, currency)}`}
                          className="w-2.5 rounded-t-full transition-all"
                          style={{
                            height: `${Math.max(4, incH)}px`,
                            backgroundColor: d.income > 0 ? 'var(--app-positive)' : 'rgba(255,255,255,0.08)',
                          }}
                        />
                        <div
                          title={`Gastos: ${formatMoney(d.spent, currency)}`}
                          className="w-2.5 rounded-t-full transition-all"
                          style={{
                            height: `${Math.max(4, spentH)}px`,
                            backgroundColor: d.spent > 0 ? 'var(--app-negative)' : 'rgba(255,255,255,0.08)',
                          }}
                        />
                      </div>
                      <span className="text-[11px] font-bold" style={{ color: 'var(--app-text-secondary)' }}>
                        {d.label}
                      </span>
                    </div>
                  );
                });
              })()}
            </div>

            <div className="flex items-center gap-4 text-[11px]" style={{ color: 'var(--app-text-muted)' }}>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: 'var(--app-positive)' }} /> Ingresos
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: 'var(--app-negative)' }} /> Gastos
              </span>
              <span>Categoría mayor: <strong>{weeklyStats.topCategoryName}</strong></span>
            </div>

            {weeklyReport && (
              <div
                className="rounded-2xl border p-4 space-y-3"
                style={{
                  borderColor: 'var(--app-border-accent)',
                  backgroundColor: 'var(--app-bg-secondary)',
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-sm font-extrabold">{weeklyReport.headline}</h4>
                  <span
                    className="rounded-full px-3 py-0.5 text-xs font-extrabold"
                    style={{ backgroundColor: 'var(--app-accent-soft)', color: 'var(--app-accent-bright)' }}
                  >
                    Salud semanal: {weeklyReport.score}/100
                  </span>
                </div>
                <p className="text-xs leading-relaxed font-semibold" style={{ color: 'var(--app-text)' }}>
                  {weeklyReport.callout}
                </p>
                <ul className="space-y-1.5 text-xs" style={{ color: 'var(--app-text-secondary)' }}>
                  {weeklyReport.advice.map((tip, i) => (
                    <li key={i} className="flex gap-2">
                      <span style={{ color: 'var(--app-accent-bright)' }}>•</span>
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="clay-card rounded-3xl p-6 space-y-4">
            <h3 className="font-bold">Control por Categoría ({currency})</h3>
            {categoryBreakdown.length === 0 ? (
              <p className="text-sm" style={{ color: 'var(--app-text-muted)' }}>
                Aún no hay egresos registrados este mes en modo {activeMode}.
              </p>
            ) : (
              categoryBreakdown.map((slice) => {
                const budget = slice.budget || 1000;
                const usedPct = Math.min(100, Math.round((slice.amount / budget) * 100));
                return (
                  <div key={slice.categoryId} className="space-y-1.5">
                    <div className="flex justify-between text-xs font-semibold">
                      <span>
                        {slice.emoji} {slice.name} ({slice.percentage}%)
                      </span>
                      <span className="tabular-nums">
                        {formatMoney(slice.amount, currency)} / {formatMoney(budget, currency)}
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-black/40">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${usedPct}%`,
                          backgroundColor: usedPct >= 90 ? 'var(--app-negative)' : slice.color,
                        }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* 5. RANKING */}
      {world === 'ranking' && (
        <div className="clay-card-accent rounded-3xl p-6 space-y-5">
          <div className="flex items-center gap-4">
            <img src="/assets/universe/trofeo-3d.png" alt="Ranking" className="h-16 w-16 object-contain" />
            <div>
              <h2 className="text-2xl font-bold">Tu Ranking &amp; Racha Espacial</h2>
              <p className="text-sm" style={{ color: 'var(--app-text-secondary)' }}>
                Cada movimiento registrado suma puntos de disciplina financiera.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="clay-card rounded-2xl p-5 flex items-center gap-4">
              <Trophy size={36} weight="fill" style={{ color: 'var(--app-accent-bright)' }} />
              <div>
                <div className="text-2xl font-extrabold tabular-nums">{state.profile.rankingPoints} pts</div>
                <div className="text-xs" style={{ color: 'var(--app-text-secondary)' }}>
                  Puesto #{state.profile.rankingPosition} este mes
                </div>
              </div>
            </div>
            <div className="clay-card rounded-2xl p-5 flex items-center gap-4">
              <Fire size={36} weight="fill" className="text-orange-400" />
              <div>
                <div className="text-2xl font-extrabold tabular-nums">{state.profile.streakDays} días seguidos</div>
                <div className="text-xs" style={{ color: 'var(--app-text-secondary)' }}>
                  ¡Racha activa impecable!
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 6. DÚO */}
      {world === 'duo' && (
        <div className="space-y-6">
          <div className="clay-card-accent rounded-3xl p-6">
            <div className="flex items-center gap-4">
              <img src="/assets/universe/duo.png" alt="Dúo" className="h-16 w-16 object-contain" />
              <div>
                <h2 className="text-2xl font-bold">Modo Dúo (Pareja o Socio)</h2>
                <p className="text-sm" style={{ color: 'var(--app-text-secondary)' }}>
                  Código de invitación: <strong className="font-mono">{state.duo.inviteCode}</strong>
                </p>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-3">
              <input
                type="text"
                placeholder="Nombre de tu pareja o socio"
                value={duoPartner}
                onChange={(e) => setDuoPartner(e.target.value)}
                className="flex-1 rounded-xl border px-3.5 py-2 text-sm"
                style={{ backgroundColor: 'var(--app-bg-secondary)', borderColor: 'var(--app-border)' }}
              />
              <button
                type="button"
                onClick={() => updateDuo({ connected: Boolean(duoPartner.trim()), partnerName: duoPartner.trim() })}
                className="inline-flex items-center gap-2 rounded-xl px-5 py-2 text-xs font-extrabold"
                style={{ backgroundColor: 'var(--app-accent)', color: 'var(--app-accent-ink)' }}
              >
                <Users size={16} weight="bold" /> Vincular Dúo
              </button>
            </div>
          </div>

          <div className="clay-card rounded-3xl p-6 space-y-4">
            <h3 className="font-bold">Registrar gasto compartido 50/50</h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              <input
                type="text"
                placeholder="Concepto compartido"
                value={duoDesc}
                onChange={(e) => setDuoDesc(e.target.value)}
                className="rounded-xl border px-3 py-2 text-sm sm:col-span-2"
                style={{ backgroundColor: 'var(--app-bg-secondary)', borderColor: 'var(--app-border)' }}
              />
              <input
                type="number"
                placeholder="Monto"
                value={duoAmt}
                onChange={(e) => setDuoAmt(e.target.value)}
                className="rounded-xl border px-3 py-2 text-sm tabular-nums"
                style={{ backgroundColor: 'var(--app-bg-secondary)', borderColor: 'var(--app-border)' }}
              />
              <button
                type="button"
                onClick={() => {
                  const a = parseFloat(duoAmt);
                  if (!duoDesc.trim() || !Number.isFinite(a) || a <= 0) return;
                  updateDuo({
                    sharedExpenses: [
                      {
                        id: `duo-${Date.now()}`,
                        description: duoDesc.trim(),
                        amount: a,
                        paidBy: duoPaidBy,
                        dateIso: new Date().toISOString(),
                      },
                      ...state.duo.sharedExpenses,
                    ],
                  });
                  setDuoDesc('');
                  setDuoAmt('');
                }}
                className="rounded-xl px-4 py-2 text-xs font-extrabold"
                style={{ backgroundColor: 'var(--app-accent)', color: 'var(--app-accent-ink)' }}
              >
                + Añadir
              </button>
            </div>
            <div className="flex gap-2 text-xs">
              <button
                type="button"
                onClick={() => setDuoPaidBy('me')}
                className="rounded-full border px-3 py-1 font-semibold"
                style={{
                  borderColor: duoPaidBy === 'me' ? 'var(--app-border-accent)' : 'var(--app-border)',
                  color: duoPaidBy === 'me' ? 'var(--app-accent-bright)' : 'var(--app-text-muted)',
                }}
              >
                Lo pagué yo
              </button>
              <button
                type="button"
                onClick={() => setDuoPaidBy('partner')}
                className="rounded-full border px-3 py-1 font-semibold"
                style={{
                  borderColor: duoPaidBy === 'partner' ? 'var(--app-border-accent)' : 'var(--app-border)',
                  color: duoPaidBy === 'partner' ? 'var(--app-accent-bright)' : 'var(--app-text-muted)',
                }}
              >
                Lo pagó {state.duo.partnerName || 'mi Dúo'}
              </button>
            </div>

            {state.duo.sharedExpenses.map((se) => (
              <div key={se.id} className="flex justify-between border-t pt-2.5 text-sm" style={{ borderColor: 'var(--app-border)' }}>
                <span>
                  {se.description} ({se.paidBy === 'me' ? 'Pagaste tú' : `Pagó ${state.duo.partnerName || 'Dúo'}`})
                </span>
                <strong className="tabular-nums">{formatMoney(se.amount, state.duo.currency)}</strong>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 7. AJUSTES (PERFIL + PERSONAL/EMPRESA + TEMA WENDY + FIREBASE/GEMINI) */}
      {world === 'ajustes' && (
        <div className="space-y-6">
          {/* Switch Personal <-> Empresa */}
          <div className="clay-card-accent rounded-3xl p-6 space-y-4">
            <h2 className="text-2xl font-bold">Perfil de Usuario &amp; Modo Contable</h2>
            <p className="text-sm" style={{ color: 'var(--app-text-secondary)' }}>
              Cambia en cualquier momento entre tus cuentas personales y las de tu empresa dentro del mismo usuario.
            </p>
            <div className="grid grid-cols-2 gap-3">
              {(['personal', 'empresa'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setAccountMode(m)}
                  className="flex items-center justify-center gap-2 rounded-2xl border py-3.5 text-sm font-extrabold uppercase transition"
                  style={{
                    backgroundColor: activeMode === m ? 'var(--app-accent)' : 'var(--app-bg-secondary)',
                    color: activeMode === m ? 'var(--app-accent-ink)' : 'var(--app-text-secondary)',
                    borderColor: activeMode === m ? 'var(--app-accent-bright)' : 'var(--app-border)',
                  }}
                >
                  {m === 'personal' ? <User size={18} weight="bold" /> : <Buildings size={18} weight="bold" />}
                  Modo {m}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-2">
              <div>
                <label className="text-xs font-semibold" style={{ color: 'var(--app-text-muted)' }}>Nombre completo</label>
                <input
                  type="text"
                  value={profName}
                  onChange={(e) => setProfName(e.target.value)}
                  className="mt-1 w-full rounded-xl border px-3 py-2 text-sm"
                  style={{ backgroundColor: 'var(--app-bg-secondary)', borderColor: 'var(--app-border)' }}
                />
              </div>
              <div>
                <label className="text-xs font-semibold" style={{ color: 'var(--app-text-muted)' }}>Celular</label>
                <input
                  type="text"
                  value={profPhone}
                  onChange={(e) => setProfPhone(e.target.value)}
                  className="mt-1 w-full rounded-xl border px-3 py-2 text-sm tabular-nums"
                  style={{ backgroundColor: 'var(--app-bg-secondary)', borderColor: 'var(--app-border)' }}
                />
              </div>
              <div>
                <label className="text-xs font-semibold" style={{ color: 'var(--app-text-muted)' }}>Nombre de Empresa / Negocio</label>
                <input
                  type="text"
                  value={profCompany}
                  onChange={(e) => setProfCompany(e.target.value)}
                  className="mt-1 w-full rounded-xl border px-3 py-2 text-sm"
                  style={{ backgroundColor: 'var(--app-bg-secondary)', borderColor: 'var(--app-border)' }}
                />
              </div>
              <div>
                <label className="text-xs font-semibold" style={{ color: 'var(--app-text-muted)' }}>RUC / Identificación</label>
                <input
                  type="text"
                  value={profRuc}
                  onChange={(e) => setProfRuc(e.target.value)}
                  className="mt-1 w-full rounded-xl border px-3 py-2 text-sm tabular-nums"
                  style={{ backgroundColor: 'var(--app-bg-secondary)', borderColor: 'var(--app-border)' }}
                />
              </div>
              <div>
                <label className="text-xs font-semibold" style={{ color: 'var(--app-text-muted)' }}>Saldo inicial PEN (&quot;Vienes de antes&quot;)</label>
                <input
                  type="number"
                  value={openPen}
                  onChange={(e) => setOpenPen(e.target.value)}
                  className="mt-1 w-full rounded-xl border px-3 py-2 text-sm tabular-nums"
                  style={{ backgroundColor: 'var(--app-bg-secondary)', borderColor: 'var(--app-border)' }}
                />
              </div>
              <div>
                <label className="text-xs font-semibold" style={{ color: 'var(--app-text-muted)' }}>Saldo inicial USD (&quot;Vienes de antes&quot;)</label>
                <input
                  type="number"
                  value={openUsd}
                  onChange={(e) => setOpenUsd(e.target.value)}
                  className="mt-1 w-full rounded-xl border px-3 py-2 text-sm tabular-nums"
                  style={{ backgroundColor: 'var(--app-bg-secondary)', borderColor: 'var(--app-border)' }}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold" style={{ color: 'var(--app-text-muted)' }}>Moneda principal:</span>
                {(Object.keys(CURRENCIES) as CurrencyCode[]).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => updateProfile({ defaultCurrency: c })}
                    className="rounded-full px-3 py-1 text-xs font-bold"
                    style={{
                      backgroundColor: state.profile.defaultCurrency === c ? 'var(--app-accent)' : 'var(--app-surface)',
                      color: state.profile.defaultCurrency === c ? 'var(--app-accent-ink)' : 'var(--app-text-secondary)',
                    }}
                  >
                    {c}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  updateProfile({
                    name: profName.trim(),
                    phone: profPhone.trim(),
                    email: profEmail.trim(),
                    companyName: profCompany.trim(),
                    companyRuc: profRuc.trim(),
                    openingBalances: {
                      ...state.profile.openingBalances,
                      PEN: parseFloat(openPen) || 0,
                      USD: parseFloat(openUsd) || 0,
                    },
                  });
                  pushToast({
                    title: 'Perfil actualizado',
                    message: 'Tus datos y saldos iniciales se guardaron correctamente.',
                    emoji: '✅',
                  });
                }}
                className="rounded-full px-6 py-2.5 text-xs font-extrabold"
                style={{ backgroundColor: 'var(--app-accent)', color: 'var(--app-accent-ink)' }}
              >
                Guardar Cambios del Perfil
              </button>
            </div>
          </div>

          {/* Selector de Tono + Tema Exclusivo de Wendy */}
          <div className="clay-card rounded-3xl p-6 space-y-5">
            <h3 className="text-lg font-bold">Personalidad del Asistente IA</h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {(Object.keys(ASSISTANT_TONES) as AssistantTone[]).map((tKey) => {
                const t = ASSISTANT_TONES[tKey];
                const selected = state.profile.preferredTone === tKey;
                return (
                  <button
                    key={tKey}
                    type="button"
                    onClick={() => setAssistantTone(tKey)}
                    className="rounded-2xl border p-4 text-left transition"
                    style={{
                      borderColor: selected ? 'var(--app-border-accent)' : 'var(--app-border)',
                      backgroundColor: selected ? 'var(--app-accent-soft)' : 'var(--app-bg-secondary)',
                    }}
                  >
                    <div className="text-base font-bold">
                      {t.emoji} {t.name}
                    </div>
                    <p className="mt-1 text-xs" style={{ color: 'var(--app-text-secondary)' }}>
                      {t.subtitle}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Exclusivo para Wendy: Selector entre Original y Negro/Rosado */}
            {state.profile.isWendyVip && (
              <div className="border-t pt-5 space-y-3" style={{ borderColor: 'var(--app-border)' }}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-bold">
                    <Palette size={20} style={{ color: 'var(--app-accent)' }} />
                    <span>Interfaz Exclusiva de Wendy</span>
                    <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px]"
                      style={{ backgroundColor: 'var(--app-accent-soft)', color: 'var(--app-accent-bright)' }}>
                      <Crown size={12} weight="fill" /> VIP
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => reopenWendyLetter()}
                      className="rounded-full border px-3 py-1 text-xs font-bold"
                      style={{ borderColor: 'var(--app-border-accent)', color: 'var(--app-accent-bright)' }}
                    >
                      💌 Ver Carta de F.G
                    </button>
                    <button
                      type="button"
                      onClick={() => triggerWendyFgNotification()}
                      className="rounded-full border px-3 py-1 text-xs font-bold"
                      style={{ borderColor: 'var(--app-border-accent)', color: 'var(--app-accent-bright)' }}
                    >
                      ✨ Recibir saludo F.G
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {(['wendy_pro', 'wendy_rose', 'original'] as const).map((thId) => {
                    const th = APP_THEMES[thId];
                    const active = state.profile.preferredTheme === thId;
                    return (
                      <button
                        key={thId}
                        type="button"
                        onClick={() => setPreferredTheme(thId)}
                        className="flex items-center justify-between rounded-2xl border p-4 text-left"
                        style={{
                          borderColor: active ? 'var(--app-border-accent)' : 'var(--app-border)',
                          backgroundColor: active ? 'var(--app-accent-soft)' : 'var(--app-bg-secondary)',
                        }}
                      >
                        <div>
                          <div className="font-bold text-sm">{th.name}</div>
                          <div className="text-xs" style={{ color: 'var(--app-text-muted)' }}>{th.badge}</div>
                        </div>
                        <div className="flex gap-1.5">
                          <span className="h-5 w-5 rounded-full border border-white/20" style={{ backgroundColor: th.colors.bg }} />
                          <span className="h-5 w-5 rounded-full border border-white/20" style={{ backgroundColor: th.colors.accent }} />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Seguridad Local (Patrón 3x3) y Respaldo en el Dispositivo */}
          <div className="clay-card rounded-3xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <LockKey size={22} weight="fill" style={{ color: 'var(--app-accent)' }} />
                <h3 className="text-lg font-bold">Seguridad &amp; Almacenamiento 100% Local</h3>
              </div>
              <span
                className="rounded-full px-3 py-1 text-xs font-bold"
                style={{
                  backgroundColor: 'rgba(74,222,128,0.18)',
                  color: 'var(--app-positive)',
                }}
              >
                Solo en tu dispositivo
              </span>
            </div>

            <p className="text-xs leading-relaxed" style={{ color: 'var(--app-text-secondary)' }}>
              Tus gastos nunca se suben a servidores externos. En iPhone y Android puedes activar <strong>Face ID, Huella y Patrón 3×3</strong>; en la web puedes proteger tu sesión con un <strong>Patrón 3×3</strong>.
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setFirstPattern(null);
                  setPatternError('');
                  setShowPatternSetup((v) => !v);
                }}
                className="rounded-full px-5 py-2 text-xs font-extrabold"
                style={{ backgroundColor: 'var(--app-accent)', color: 'var(--app-accent-ink)' }}
              >
                {state.appLock?.patternEnabled ? 'Cambiar Patrón 3×3' : 'Configurar Patrón 3×3'}
              </button>

              {state.appLock?.patternEnabled && (
                <button
                  type="button"
                  onClick={() => {
                    updateAppLock({ enabled: false, patternEnabled: false, patternHash: undefined });
                    pushToast({ title: 'Bloqueo desactivado', message: 'Patrón eliminado de este navegador.', emoji: '🔓' });
                  }}
                  className="rounded-full border px-4 py-2 text-xs font-bold"
                  style={{ borderColor: 'var(--app-border)', color: 'var(--app-text-secondary)' }}
                >
                  Quitar Patrón
                </button>
              )}

              <button
                type="button"
                onClick={exportLocalBackup}
                className="inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-bold"
                style={{ borderColor: 'var(--app-border-accent)', color: 'var(--app-accent-bright)' }}
              >
                <DownloadSimple size={15} /> Exportar Respaldo JSON
              </button>

              <label
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-bold"
                style={{ borderColor: 'var(--app-border)', color: 'var(--app-text-secondary)' }}
              >
                <UploadSimple size={15} /> Restaurar Respaldo
                <input
                  type="file"
                  accept="application/json"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = () => {
                      try {
                        importLocalBackup(String(reader.result || ''));
                      } catch (err) {
                        pushToast({
                          title: 'Respaldo inválido',
                          message: err instanceof Error ? err.message : 'Archivo no reconocido.',
                          emoji: '⚠️',
                        });
                      }
                    };
                    reader.readAsText(file);
                  }}
                />
              </label>
            </div>

            {showPatternSetup && (
              <div
                className="mt-4 flex flex-col items-center gap-3 rounded-2xl border p-5"
                style={{ borderColor: 'var(--app-border-accent)', backgroundColor: 'var(--app-bg-secondary)' }}
              >
                <p className="text-xs font-bold" style={{ color: 'var(--app-accent-bright)' }}>
                  {firstPattern ? 'Confirma tu patrón dibujándolo otra vez' : 'Dibuja tu patrón secreto (mínimo 4 puntos)'}
                </p>
                <WebPatternPad
                  hasError={Boolean(patternError)}
                  onComplete={(nodes) => {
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
                      setPatternError('No coinciden. Inténtalo de nuevo.');
                      setFirstPattern(null);
                      return;
                    }
                    updateAppLock({
                      enabled: true,
                      patternEnabled: true,
                      patternHash: hashLockPattern(nodes),
                    });
                    setShowPatternSetup(false);
                    setFirstPattern(null);
                    setPatternError('');
                    pushToast({
                      title: 'Patrón 3×3 guardado 🔒',
                      message: 'Tu sesión pedirá el patrón al volver a abrir Cuen-tita.',
                      emoji: '🔒',
                    });
                  }}
                />
                {patternError && (
                  <p className="text-xs font-bold" style={{ color: 'var(--app-negative)' }}>
                    {patternError}
                  </p>
                )}
              </div>
            )}

            <div className="flex flex-wrap justify-between gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  if (window.confirm('¿Borrar todos tus gastos, saldos y racha para empezar desde 0?')) {
                    resetAllDataToZero();
                  }
                }}
                className="inline-flex items-center gap-2 rounded-full border border-amber-500/40 bg-amber-500/10 px-4 py-2 text-xs font-bold text-amber-300 hover:bg-amber-500/20"
              >
                Reiniciar datos desde cero
              </button>

              <button
                type="button"
                onClick={() => void logoutUser()}
                className="inline-flex items-center gap-2 rounded-full border border-rose-500/40 bg-rose-500/10 px-5 py-2 text-xs font-bold text-rose-300 hover:bg-rose-500/20"
              >
                <SignOut size={15} /> Cerrar sesión / Cambiar usuario
              </button>
            </div>
          </div>

          {/* Cuenta Multi-dispositivo (iPhone · Android · Web) & Instalación */}
          <div className="clay-card rounded-3xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CloudCheck size={22} weight="fill" style={{ color: 'var(--app-accent)' }} />
                <h3 className="text-lg font-bold">Misma Cuenta en iPhone, Android y Web</h3>
              </div>
              <span
                className="rounded-full px-3 py-1 text-xs font-bold"
                style={{
                  backgroundColor: cloudConnected
                    ? 'rgba(74,222,128,0.18)'
                    : 'var(--app-accent-soft)',
                  color: cloudConnected ? 'var(--app-positive)' : 'var(--app-accent-bright)',
                }}
              >
                {cloudConnected ? 'Nube conectada' : 'Modo solo local'}
              </span>
            </div>

            <p className="text-xs leading-relaxed" style={{ color: 'var(--app-text-secondary)' }}>
              Conecta tu proyecto gratuito de <strong>Firebase Firestore</strong> para que la misma
              cuenta (celular + clave personal) se sincronice automáticamente entre tu{' '}
              <strong>iPhone, Android y la App Web</strong> sin perder el guardado local offline.
            </p>

            <div className="grid gap-3 sm:grid-cols-3">
              <input
                type="text"
                value={fbProjectId}
                onChange={(e) => setFbProjectId(e.target.value)}
                placeholder="Firebase Project ID"
                className="rounded-xl border px-3 py-2 text-xs outline-none"
                style={{
                  borderColor: 'var(--app-border)',
                  backgroundColor: 'var(--app-bg-secondary)',
                  color: 'var(--app-text)',
                }}
              />
              <input
                type="password"
                value={fbApiKey}
                onChange={(e) => setFbApiKey(e.target.value)}
                placeholder="Firebase Web API Key"
                className="rounded-xl border px-3 py-2 text-xs outline-none"
                style={{
                  borderColor: 'var(--app-border)',
                  backgroundColor: 'var(--app-bg-secondary)',
                  color: 'var(--app-text)',
                }}
              />
              <input
                type="password"
                value={syncPinInput}
                onChange={(e) => setSyncPinInput(e.target.value)}
                placeholder="Clave de cuenta (4-12 chars)"
                className="rounded-xl border px-3 py-2 text-xs outline-none"
                style={{
                  borderColor: 'var(--app-border)',
                  backgroundColor: 'var(--app-bg-secondary)',
                  color: 'var(--app-text)',
                }}
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={syncBusy}
                onClick={() =>
                  void configureCloudSync(
                    { projectId: fbProjectId, apiKey: fbApiKey },
                    syncPinInput
                  )
                }
                className="rounded-full px-5 py-2 text-xs font-extrabold disabled:opacity-60"
                style={{ backgroundColor: 'var(--app-accent)', color: 'var(--app-accent-ink)' }}
              >
                Guardar y probar Firebase
              </button>

              <button
                type="button"
                disabled={syncBusy}
                onClick={() => void syncAccountWithCloud('auto', syncPinInput)}
                className="rounded-full border px-4 py-2 text-xs font-bold disabled:opacity-60"
                style={{ borderColor: 'var(--app-border-accent)', color: 'var(--app-accent-bright)' }}
              >
                {syncBusy ? 'Sincronizando...' : 'Sincronizar ahora'}
              </button>

              {lastCloudSyncAt && (
                <span className="text-[11px]" style={{ color: 'var(--app-text-muted)' }}>
                  Última sincronización: {new Date(lastCloudSyncAt).toLocaleTimeString()}
                </span>
              )}
            </div>

            {/* Selector de Temas Públicos para Todos los Usuarios */}
            <div className="space-y-2.5 pt-2">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--app-text-muted)' }}>
                <Palette size={15} /> Personalizar Tema de la App
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
                {(['original', 'emerald_night', 'cyber_ocean', 'amethyst_noir', 'crimson_carbon'] as AppThemeId[]).map(
                  (thId) => {
                    const th = APP_THEMES[thId];
                    const active = state.profile.preferredTheme === thId;
                    return (
                      <button
                        key={thId}
                        type="button"
                        onClick={() => setPreferredTheme(thId)}
                        className="flex flex-col gap-2 rounded-2xl border p-3 text-left transition cursor-pointer"
                        style={{
                          borderColor: active ? 'var(--app-border-accent)' : 'var(--app-border)',
                          backgroundColor: active ? 'var(--app-accent-soft)' : 'var(--app-bg-secondary)',
                        }}
                      >
                        <div className="flex items-center gap-1.5">
                          <span className="h-4 w-4 rounded-full border border-white/20" style={{ backgroundColor: th.colors.bg }} />
                          <span className="h-4 w-4 rounded-full border border-white/20" style={{ backgroundColor: th.colors.accent }} />
                        </div>
                        <div className="text-xs font-extrabold">{th.name}</div>
                        <div className="text-[10px]" style={{ color: 'var(--app-text-muted)' }}>{th.badge}</div>
                      </button>
                    );
                  }
                )}
              </div>
            </div>

            <div
              className="rounded-2xl border p-4 text-xs space-y-1.5"
              style={{
                borderColor: 'var(--app-border)',
                backgroundColor: 'var(--app-bg-secondary)',
                color: 'var(--app-text-secondary)',
              }}
            >
              <div className="flex items-center gap-2 font-bold" style={{ color: 'var(--app-text)' }}>
                <DeviceMobile size={16} weight="duotone" style={{ color: 'var(--app-accent)' }} />
                Instalar Cuen-tita en iPhone y Android (PWA Segura)
              </div>
              <p>
                • <strong>iPhone (Safari):</strong> Toca <em>Compartir</em> (cuadrado con flecha) →{' '}
                <strong>Agregar a pantalla de inicio</strong>. Se instala como app oficial con ícono
                y pantalla completa.
              </p>
              <p>
                • <strong>Android (Chrome):</strong> Toca el menú ⋮ → <strong>Instalar app</strong>{' '}
                (o usa el instalador nativo <code>.apk</code> de <code>apps/mobile</code>).
              </p>
            </div>
          </div>

          {/* Recomendaciones y Sugerencias directo al WhatsApp del Creador */}
          <div className="clay-card-accent rounded-3xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <ChatCircleDots size={22} weight="fill" style={{ color: 'var(--app-positive)' }} />
              <h3 className="text-lg font-bold">Recomendaciones y Sugerencias (WhatsApp)</h3>
            </div>
            <p className="text-xs leading-relaxed" style={{ color: 'var(--app-text-secondary)' }}>
              ¿Tienes una idea para mejorar Cuen-tita o encontraste algo por pulir? Envíale tu
              recomendación directo al creador <strong>F.G</strong> por WhatsApp.
            </p>

            <div className="flex flex-wrap gap-2">
              {['💡 Nueva función', '🎨 Diseño / Tema', '🐞 Reportar error', '⭐ Opinión general'].map(
                (cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setFeedbackCat(cat)}
                    className="rounded-full border px-3 py-1.5 text-xs font-bold cursor-pointer"
                    style={{
                      borderColor: feedbackCat === cat ? 'var(--app-border-accent)' : 'var(--app-border)',
                      backgroundColor: feedbackCat === cat ? 'var(--app-accent-soft)' : 'var(--app-bg-secondary)',
                      color: feedbackCat === cat ? 'var(--app-accent-bright)' : 'var(--app-text-secondary)',
                    }}
                  >
                    {cat}
                  </button>
                )
              )}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-bold" style={{ color: 'var(--app-text-secondary)' }}>
                Calificación:
              </span>
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setFeedbackRating(star)}
                  className="text-lg cursor-pointer transition-transform hover:scale-110"
                >
                  {star <= feedbackRating ? '⭐' : '☆'}
                </button>
              ))}
            </div>

            <textarea
              rows={3}
              value={feedbackText}
              onChange={(e) => setFeedbackText(e.target.value)}
              placeholder="Cuéntanos qué función te gustaría ver o cómo podemos mejorar Cuen-tita..."
              className="w-full rounded-2xl border p-3 text-xs outline-none"
              style={{
                borderColor: 'var(--app-border)',
                backgroundColor: 'var(--app-bg-secondary)',
                color: 'var(--app-text)',
              }}
            />

            <button
              type="button"
              onClick={() => {
                if (!feedbackText.trim()) {
                  pushToast({
                    title: 'Escribe tu recomendación',
                    message: 'Cuéntanos brevemente tu idea antes de abrir WhatsApp.',
                    emoji: '✍️',
                  });
                  return;
                }
                const url = buildWhatsAppFeedbackUrl({
                  userName: state.profile.name,
                  category: feedbackCat,
                  rating: feedbackRating,
                  message: feedbackText,
                  platform: 'Web / PWA',
                });
                window.open(url, '_blank', 'noopener,noreferrer');
                setFeedbackText('');
              }}
              className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-extrabold cursor-pointer"
              style={{ backgroundColor: '#25D366', color: '#052e16' }}
            >
              <ChatCircleDots size={16} weight="fill" />
              Enviar recomendación por WhatsApp
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
