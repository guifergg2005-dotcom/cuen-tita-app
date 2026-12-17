'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  Backspace,
  Buildings,
  Check,
  CheckCircle,
  Receipt,
  Sparkle,
  User,
  X,
} from '@phosphor-icons/react';
import {
  buildToneFeedback,
  CURRENCIES,
  formatMoney,
  type AccountMode,
  type CurrencyCode,
  type TransactionType,
} from '@control-gastos/core';
import { useAppStore } from '@/context/app-store';

export interface QuickTransactionModalProps {
  open: boolean;
  onClose: () => void;
  initialDateIso?: string;
}

const MODAL_CURRENCIES: CurrencyCode[] = ['PEN', 'USD', 'EUR', 'MXN'];
const KEYPAD_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'BACK'] as const;

function resolveAssetPath(iconAsset: string): string {
  if (!iconAsset) return '/assets/universe/agregar.png';
  return iconAsset.startsWith('/') ? iconAsset : `/assets/universe/${iconAsset}`;
}

export function QuickTransactionModal({
  open,
  onClose,
  initialDateIso,
}: QuickTransactionModalProps) {
  const { state, addTransaction } = useAppStore();

  const [step, setStep] = useState<1 | 2>(1);
  const [txType, setTxType] = useState<TransactionType>('spent');
  const [currency, setCurrency] = useState<CurrencyCode>(state.profile.defaultCurrency);
  const [txMode, setTxMode] = useState<AccountMode>(state.profile.activeMode);
  const [rawDigits, setRawDigits] = useState('0');
  const [categoryId, setCategoryId] = useState('alimentacion');
  const [description, setDescription] = useState('');
  const [taxDeductible, setTaxDeductible] = useState(false);

  const [celebrating, setCelebrating] = useState(false);
  const [celebrationMsg, setCelebrationMsg] = useState('');
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiLoading, setAiLoading] = useState(false);

  const handleGeminiParse = async () => {
    if (!aiPrompt.trim() || aiLoading) return;
    setAiLoading(true);
    try {
      const res = await fetch('/api/ai/parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: aiPrompt.trim(),
          mode: txMode,
          defaultCurrency: currency,
          tone: state.profile.preferredTone,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        result?: {
          type: TransactionType;
          amount: number;
          currency: CurrencyCode;
          categoryId: string;
          description: string;
        };
      };
      if (json.ok && json.result) {
        setTxType(json.result.type);
        setCurrency(json.result.currency);
        if (json.result.amount > 0) setRawDigits(String(json.result.amount));
        setCategoryId(json.result.categoryId);
        setDescription(json.result.description);
        setAiPrompt('');
        if (json.result.amount > 0) setStep(2);
      }
    } catch {
      // keep manual flow unaffected
    } finally {
      setAiLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      setStep(1);
      setTxType('spent');
      setCurrency(state.profile.defaultCurrency);
      setTxMode(state.profile.activeMode);
      setRawDigits('0');
      setCategoryId('alimentacion');
      setDescription('');
      setTaxDeductible(false);
      setCelebrating(false);
    }
  }, [open, state.profile.defaultCurrency, state.profile.activeMode]);

  const numericAmount = parseFloat(rawDigits) || 0;

  const availableCategories = useMemo(
    () =>
      state.categories.filter(
        (c) =>
          (c.type === txType || c.type === 'both') &&
          (c.modeScope === txMode || c.modeScope === 'both')
      ),
    [state.categories, txType, txMode]
  );

  const handleKey = useCallback((key: string) => {
    if (key === 'BACK') {
      setRawDigits((prev) => (prev.length <= 1 ? '0' : prev.slice(0, -1)));
      return;
    }
    if (key === '.') {
      setRawDigits((prev) => (prev.includes('.') ? prev : `${prev}.`));
      return;
    }
    setRawDigits((prev) => {
      if (prev.includes('.') && (prev.split('.')[1]?.length ?? 0) >= 2) return prev;
      if (prev.replace('.', '').length >= 9) return prev;
      return prev === '0' ? key : `${prev}${key}`;
    });
  }, []);

  useEffect(() => {
    if (!open || step !== 1 || celebrating) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key >= '0' && e.key <= '9') handleKey(e.key);
      else if (e.key === '.') handleKey('.');
      else if (e.key === 'Backspace') handleKey('BACK');
      else if (e.key === 'Enter' && numericAmount > 0) setStep(2);
      else if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, step, celebrating, handleKey, numericAmount, onClose]);

  const handleManualSave = () => {
    if (numericAmount <= 0) return;
    const desc = description.trim() || 'Movimiento registrado';
    const dateIso = initialDateIso
      ? `${initialDateIso.slice(0, 10)}T${new Date().toISOString().slice(11)}`
      : new Date().toISOString();

    addTransaction({
      type: txType,
      amount: numericAmount,
      currency,
      categoryId,
      description: desc,
      dateIso,
      mode: txMode,
      source: 'manual',
      taxDeductible: txMode === 'empresa' && txType === 'spent' ? taxDeductible : undefined,
    });

    const feedback = buildToneFeedback(
      state.profile.preferredTone,
      { type: txType, amount: numericAmount, currency, description: desc },
      state.profile.isWendyVip
    );
    setCelebrationMsg(feedback);
    setCelebrating(true);
    setTimeout(() => {
      setCelebrating(false);
      onClose();
    }, 1350);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[85] flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
        >
          <motion.div
            initial={{ scale: 0.94, y: 18, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.94, y: 14, opacity: 0 }}
            className="clay-card-accent relative w-full max-w-md overflow-hidden rounded-[2rem] p-6"
            style={{ color: 'var(--app-text)' }}
          >
            {celebrating ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex min-h-[420px] flex-col items-center justify-center rounded-3xl bg-[#22c55e] p-8 text-center text-white"
              >
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white text-[#22c55e] shadow-xl">
                  <Check size={34} weight="bold" />
                </div>
                <h3 className="mt-5 text-2xl font-extrabold">¡Registrado correctamente!</h3>
                <p className="mt-2 text-sm text-emerald-50">{celebrationMsg}</p>
              </motion.div>
            ) : (
              <>
                <div className="mb-4 flex items-center justify-between">
                  {step === 2 ? (
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="inline-flex items-center gap-1.5 text-xs font-bold"
                      style={{ color: 'var(--app-accent-bright)' }}
                    >
                      <ArrowLeft size={16} weight="bold" /> Cambiar monto
                    </button>
                  ) : (
                    <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--app-text-muted)' }}>
                      Registro al toque
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={onClose}
                    className="rounded-full p-1.5 transition hover:bg-white/10"
                    aria-label="Cerrar"
                  >
                    <X size={18} />
                  </button>
                </div>

                {step === 1 ? (
                  <div className="space-y-4">
                    {/* Gemini IA Quick-Parse Bar */}
                    <div
                      className="flex items-center gap-2 rounded-2xl border p-1.5 pl-3"
                      style={{
                        borderColor: 'var(--app-border-accent)',
                        backgroundColor: 'var(--app-bg-secondary)',
                      }}
                    >
                      <Sparkle size={16} weight="fill" style={{ color: 'var(--app-accent-bright)' }} className="shrink-0" />
                      <input
                        type="text"
                        value={aiPrompt}
                        onChange={(e) => setAiPrompt(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            void handleGeminiParse();
                          }
                        }}
                        placeholder='Gemini IA: "Almuerzo 25 soles" o "Me pagaron 800"'
                        className="w-full bg-transparent text-xs outline-none"
                        style={{ color: 'var(--app-text)' }}
                      />
                      <button
                        type="button"
                        disabled={aiLoading || !aiPrompt.trim()}
                        onClick={() => void handleGeminiParse()}
                        className="shrink-0 rounded-xl px-3 py-1.5 text-[11px] font-extrabold disabled:opacity-50"
                        style={{ backgroundColor: 'var(--app-accent)', color: 'var(--app-accent-ink)' }}
                      >
                        {aiLoading ? '...' : 'IA ✨'}
                      </button>
                    </div>

                    {/* Egreso / Ingreso + Modo */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setTxType('spent');
                            setCategoryId('alimentacion');
                          }}
                          className="rounded-full border px-4 py-1.5 text-xs font-extrabold transition"
                          style={{
                            borderColor: txType === 'spent' ? 'var(--app-negative)' : 'var(--app-border)',
                            backgroundColor: txType === 'spent' ? 'rgba(248,113,113,0.16)' : 'transparent',
                            color: txType === 'spent' ? 'var(--app-negative)' : 'var(--app-text-muted)',
                          }}
                        >
                          Egreso
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setTxType('income');
                            setCategoryId(txMode === 'empresa' ? 'ventas_negocio' : 'sueldo');
                          }}
                          className="rounded-full border px-4 py-1.5 text-xs font-extrabold transition"
                          style={{
                            borderColor: txType === 'income' ? 'var(--app-positive)' : 'var(--app-border)',
                            backgroundColor: txType === 'income' ? 'rgba(74,222,128,0.16)' : 'transparent',
                            color: txType === 'income' ? 'var(--app-positive)' : 'var(--app-text-muted)',
                          }}
                        >
                          Ingreso
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => setTxMode((m) => (m === 'personal' ? 'empresa' : 'personal'))}
                        className="inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-[11px] font-bold uppercase"
                        style={{
                          borderColor: 'var(--app-border-accent)',
                          backgroundColor: 'var(--app-accent-soft)',
                          color: 'var(--app-accent-bright)',
                        }}
                      >
                        {txMode === 'empresa' ? <Buildings size={13} /> : <User size={13} />}
                        {txMode}
                      </button>
                    </div>

                    {/* Currencies */}
                    <div className="flex justify-center gap-1.5">
                      {MODAL_CURRENCIES.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setCurrency(c)}
                          className="rounded-full px-3 py-1 text-[11px] font-bold"
                          style={{
                            backgroundColor: currency === c ? 'var(--app-accent)' : 'var(--app-bg-secondary)',
                            color: currency === c ? 'var(--app-accent-ink)' : 'var(--app-text-secondary)',
                          }}
                        >
                          {c}
                        </button>
                      ))}
                    </div>

                    {/* Big Amount */}
                    <div className="py-3 text-center">
                      <span className="mr-1.5 text-2xl font-bold" style={{ color: 'var(--app-accent-bright)' }}>
                        {CURRENCIES[currency].symbol}
                      </span>
                      <span className="text-5xl font-extrabold tracking-tight tabular-nums">
                        {rawDigits}
                      </span>
                    </div>

                    {/* Numeric Keypad */}
                    <div className="grid grid-cols-3 gap-2.5">
                      {KEYPAD_KEYS.map((k) => (
                        <motion.button
                          key={k}
                          whileTap={{ scale: 0.94 }}
                          type="button"
                          onClick={() => handleKey(k)}
                          className="flex h-14 items-center justify-center rounded-2xl text-xl font-bold transition hover:brightness-110"
                          style={{
                            backgroundColor: 'var(--app-bg-secondary)',
                            border: '1px solid var(--app-border)',
                          }}
                        >
                          {k === 'BACK' ? <Backspace size={22} /> : k}
                        </motion.button>
                      ))}
                    </div>

                    <motion.button
                      whileTap={{ scale: 0.98 }}
                      type="button"
                      disabled={numericAmount <= 0}
                      onClick={() => setStep(2)}
                      className="w-full rounded-2xl py-3.5 text-sm font-extrabold shadow-lg transition disabled:opacity-40"
                      style={{
                        background: 'linear-gradient(135deg, var(--app-accent-bright), var(--app-accent))',
                        color: 'var(--app-accent-ink)',
                      }}
                    >
                      Continuar →
                    </motion.button>
                  </div>
                ) : (
                  <div>
                    <div className="mb-4 flex items-center justify-between">
                      <h3 className="text-lg font-extrabold">¿En qué fue?</h3>
                      <div
                        className="rounded-full px-3.5 py-1 text-sm font-extrabold tabular-nums"
                        style={{
                          backgroundColor:
                            txType === 'spent' ? 'rgba(248,113,113,0.14)' : 'rgba(74,222,128,0.14)',
                          color: txType === 'spent' ? 'var(--app-negative)' : 'var(--app-positive)',
                        }}
                      >
                        {txType === 'spent' ? '-' : '+'}
                        {formatMoney(numericAmount, currency)}
                      </div>
                    </div>

                    <div className="mb-4 grid max-h-56 grid-cols-2 gap-2.5 overflow-y-auto pr-1">
                      {availableCategories.map((cat) => {
                        const selected = cat.id === categoryId;
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() => {
                              setCategoryId(cat.id);
                              if (txMode === 'empresa' && txType === 'spent') {
                                setTaxDeductible(Boolean(cat.taxDeductible));
                              }
                            }}
                            className="flex items-center gap-2.5 rounded-2xl p-2.5 text-left transition-all"
                            style={{
                              backgroundColor: selected
                                ? 'var(--app-accent-soft)'
                                : 'var(--app-bg-secondary)',
                              border: selected
                                ? '1.5px solid var(--app-accent)'
                                : '1px solid var(--app-border)',
                            }}
                          >
                            <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-black/25">
                              <img
                                src={resolveAssetPath(cat.iconAsset)}
                                alt={cat.name}
                                className="h-7 w-7 object-contain"
                                draggable={false}
                              />
                              <span className="absolute -right-1 -bottom-1 text-xs">{cat.emoji}</span>
                            </div>
                            <span className="line-clamp-2 text-xs font-bold leading-tight">
                              {cat.name}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="mb-4">
                      <label
                        htmlFor="tx-desc"
                        className="mb-1.5 block text-xs font-semibold uppercase tracking-wider"
                        style={{ color: 'var(--app-text-secondary)' }}
                      >
                        Descripción
                      </label>
                      <input
                        id="tx-desc"
                        type="text"
                        autoFocus
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleManualSave();
                        }}
                        placeholder="Ej: Almuerzo, Uber, Netflix..."
                        className="w-full rounded-2xl px-4 py-3 text-sm font-medium outline-none"
                        style={{
                          backgroundColor: 'var(--app-bg-secondary)',
                          border: '1px solid var(--app-border)',
                          color: 'var(--app-text)',
                        }}
                      />
                    </div>

                    {txMode === 'empresa' && txType === 'spent' && (
                      <label
                        className="mb-4 flex cursor-pointer items-center gap-3 rounded-2xl p-3 text-xs font-semibold"
                        style={{
                          backgroundColor: 'var(--app-bg-secondary)',
                          border: '1px solid var(--app-border)',
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={taxDeductible}
                          onChange={(e) => setTaxDeductible(e.target.checked)}
                          className="h-4 w-4 accent-amber-400"
                        />
                        <Receipt size={18} weight="duotone" style={{ color: 'var(--app-accent-bright)' }} />
                        <span>Gasto deducible de impuestos (Factura / RUC)</span>
                      </label>
                    )}

                    <motion.button
                      whileTap={{ scale: 0.98 }}
                      type="button"
                      onClick={handleManualSave}
                      className="flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-extrabold tracking-wide shadow-lg"
                      style={{
                        background: 'linear-gradient(135deg, var(--app-accent-bright), var(--app-accent))',
                        color: 'var(--app-accent-ink)',
                      }}
                    >
                      <CheckCircle size={19} weight="fill" />
                      Guardar
                    </motion.button>
                  </div>
                )}
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
