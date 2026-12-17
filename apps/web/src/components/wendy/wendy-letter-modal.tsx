'use client';

import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  Crown,
  EnvelopeSimpleOpen,
  Heart,
  Palette,
  Sparkle,
} from '@phosphor-icons/react';
import { APP_THEMES, WENDY_CREATOR_LETTER, type AppThemeId } from '@control-gastos/core';
import { useAppStore } from '@/context/app-store';
import { fireWendyConfetti } from './wendy-helpers';

const THEME_CHOICE_CARDS: Array<{
  id: AppThemeId;
  title: string;
  subtitle: string;
  swatches: [string, string, string];
}> = [
  {
    id: 'wendy_rose',
    title: 'Obsidiana & Rosa (Exclusivo para Wendy)',
    subtitle: 'Negro profundo con destellos rosa intenso y brillo de cuarzo',
    swatches: [
      APP_THEMES.wendy_rose.colors.bg,
      APP_THEMES.wendy_rose.colors.accent,
      APP_THEMES.wendy_rose.colors.accentBright,
    ],
  },
  {
    id: 'original',
    title: 'Universo Dorado (Original)',
    subtitle: 'Cosmos nocturno con acentos dorados clásicos',
    swatches: [
      APP_THEMES.original.colors.bg,
      APP_THEMES.original.colors.accent,
      APP_THEMES.original.colors.accentBright,
    ],
  },
];

export function WendyLetterCeremonyModal() {
  const {
    showWendyLetterModal,
    state,
    setPreferredTheme,
    dismissWendyLetter,
  } = useAppStore();

  const [isOpened, setIsOpened] = useState(false);
  const isVisible = showWendyLetterModal && state.profile.isWendyVip;

  useEffect(() => {
    if (!isVisible) {
      setIsOpened(false);
      return;
    }
    setIsOpened(false);
    fireWendyConfetti('welcome');
  }, [isVisible]);

  const handleOpenEnvelope = () => {
    setIsOpened(true);
    fireWendyConfetti('grand');
  };

  const activeThemeId = state.profile.preferredTheme;

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          key="wendy-ceremony-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.28 }}
          className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto px-4 py-6 sm:px-6"
          style={{
            background:
              'radial-gradient(circle at 50% 24%, rgba(244, 114, 182, 0.24) 0%, rgba(12, 6, 14, 0.92) 55%, rgba(6, 4, 8, 0.97) 100%)',
            backdropFilter: 'blur(14px)',
          }}
          role="dialog"
          aria-modal="true"
          aria-label="Carta exclusiva para Wendy de F.G"
        >
          <AnimatePresence mode="wait">
            {!isOpened ? (
              /* ============================================================
                 STAGE 1: SEALED LUXURY OBSIDIAN & ROSE ENVELOPE
                 ============================================================ */
              <motion.div
                key="wendy-sealed-envelope"
                initial={{ opacity: 0, scale: 0.88, y: 24 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.94, y: -22 }}
                transition={{ type: 'spring', stiffness: 260, damping: 24 }}
                className="relative w-full max-w-lg"
              >
                {/* Ambient halo behind envelope */}
                <div
                  className="pointer-events-none absolute -inset-4 rounded-[2.25rem] opacity-70 blur-2xl"
                  style={{
                    background:
                      'linear-gradient(135deg, rgba(244,114,182,0.35), rgba(243,206,127,0.18), rgba(219,39,119,0.32))',
                  }}
                />

                <div
                  className="relative overflow-hidden rounded-[2rem] border p-7 sm:p-9 text-center shadow-2xl"
                  style={{
                    background:
                      'linear-gradient(160deg, #211024 0%, #120814 52%, #1c0c1e 100%)',
                    borderColor: 'rgba(244, 114, 182, 0.55)',
                    boxShadow:
                      '0 28px 70px rgba(0, 0, 0, 0.78), inset 0 1px 0 rgba(253, 242, 248, 0.16)',
                  }}
                >
                  {/* Decorative envelope top flap geometry */}
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 400 130"
                    preserveAspectRatio="none"
                    className="pointer-events-none absolute inset-x-0 top-0 h-32 w-full opacity-55"
                  >
                    <defs>
                      <linearGradient id="wendyFlapStroke" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#f9a8d4" stopOpacity="0.5" />
                        <stop offset="50%" stopColor="#f3ce7f" stopOpacity="0.65" />
                        <stop offset="100%" stopColor="#f472b6" stopOpacity="0.45" />
                      </linearGradient>
                      <linearGradient id="wendyFlapFill" x1="50%" y1="0%" x2="50%" y2="100%">
                        <stop offset="0%" stopColor="#2e1531" stopOpacity="0.85" />
                        <stop offset="100%" stopColor="#160918" stopOpacity="0.25" />
                      </linearGradient>
                    </defs>
                    <polygon
                      points="0,0 400,0 200,118"
                      fill="url(#wendyFlapFill)"
                      stroke="url(#wendyFlapStroke)"
                      strokeWidth="1.6"
                    />
                  </svg>

                  {/* Top VIP Crest */}
                  <div className="relative z-10 flex justify-center">
                    <span
                      className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.16em]"
                      style={{
                        backgroundColor: 'rgba(244, 114, 182, 0.14)',
                        borderColor: 'rgba(249, 168, 212, 0.45)',
                        color: '#fbcfe8',
                      }}
                    >
                      <Crown size={13} weight="fill" className="text-[#f3ce7f]" />
                      Edición Exclusiva Verificada
                    </span>
                  </div>

                  {/* Glowing Rose-Gold Wax Heart Seal */}
                  <div className="relative z-10 mt-8 mb-6 flex flex-col items-center">
                    <motion.button
                      type="button"
                      onClick={handleOpenEnvelope}
                      whileHover={{ scale: 1.06 }}
                      whileTap={{ scale: 0.96 }}
                      animate={{
                        boxShadow: [
                          '0 0 22px rgba(244, 114, 182, 0.45), 0 10px 25px rgba(0, 0, 0, 0.6)',
                          '0 0 38px rgba(249, 168, 212, 0.75), 0 12px 30px rgba(0, 0, 0, 0.65)',
                          '0 0 22px rgba(244, 114, 182, 0.45), 0 10px 25px rgba(0, 0, 0, 0.6)',
                        ],
                      }}
                      transition={{
                        boxShadow: { duration: 2.6, repeat: Infinity, ease: 'easeInOut' },
                      }}
                      className="group relative flex h-24 w-24 cursor-pointer items-center justify-center rounded-full border-2"
                      style={{
                        background:
                          'radial-gradient(circle at 35% 30%, #f9a8d4 0%, #ec4899 45%, #9d174d 100%)',
                        borderColor: '#fde68a',
                      }}
                      aria-label="Sello de lacre: Abrir mi carta"
                    >
                      <div className="flex h-[74px] w-[74px] items-center justify-center rounded-full border border-white/30 bg-black/10">
                        <Heart
                          size={36}
                          weight="fill"
                          className="text-[#fff1f2] drop-shadow transition-transform duration-300 group-hover:scale-110"
                        />
                      </div>
                    </motion.button>

                    {/* Seal Ribbon Caption */}
                    <div
                      className="mt-5 inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-semibold sm:text-sm"
                      style={{
                        backgroundColor: 'rgba(15, 7, 17, 0.82)',
                        borderColor: 'rgba(243, 206, 127, 0.45)',
                        color: '#fdf2f8',
                      }}
                    >
                      <Sparkle size={14} weight="fill" className="text-[#f3ce7f]" />
                      <span>{WENDY_CREATOR_LETTER.sealText}</span>
                      <Sparkle size={14} weight="fill" className="text-[#f472b6]" />
                    </div>
                  </div>

                  <p className="relative z-10 mx-auto max-w-sm text-sm leading-relaxed text-[#f5d0e6]">
                    {WENDY_CREATOR_LETTER.envelopeSubtitle}
                  </p>

                  {/* Open Letter Primary Button */}
                  <div className="relative z-10 mt-7">
                    <motion.button
                      type="button"
                      onClick={handleOpenEnvelope}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      className="inline-flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-2xl px-6 py-4 text-base font-bold tracking-wide shadow-xl transition-all sm:w-auto sm:min-w-[250px]"
                      style={{
                        background:
                          'linear-gradient(135deg, #f472b6 0%, #ec4899 50%, #db2777 100%)',
                        color: '#1f0513',
                        boxShadow:
                          '0 14px 34px rgba(236, 72, 153, 0.42), inset 0 1px 0 rgba(255, 255, 255, 0.45)',
                      }}
                    >
                      <EnvelopeSimpleOpen size={20} weight="fill" />
                      <span>Abrir mi carta 💌</span>
                    </motion.button>
                  </div>
                </div>
              </motion.div>
            ) : (
              /* ============================================================
                 STAGE 2: OPENED LETTER REVEAL + THEME PICKER + 4 VIP FEATURES
                 ============================================================ */
              <motion.div
                key="wendy-opened-letter"
                initial={{ opacity: 0, scale: 0.92, y: 28 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 16 }}
                transition={{ type: 'spring', stiffness: 250, damping: 25 }}
                className="relative my-auto w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-[2rem] border p-6 sm:p-8 shadow-2xl"
                style={{
                  background:
                    'linear-gradient(165deg, var(--app-surface-raised) 0%, var(--app-surface) 55%, var(--app-bg-secondary) 100%)',
                  borderColor: 'var(--app-border-accent)',
                  boxShadow:
                    '0 30px 80px rgba(0, 0, 0, 0.8), 0 0 40px var(--app-star-glow), inset 0 1px 0 rgba(255, 255, 255, 0.12)',
                }}
              >
                {/* Top Dedication Seal Header */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-4" style={{ borderColor: 'var(--app-border)' }}>
                  <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em]" style={{ color: 'var(--app-accent-bright)' }}>
                    <Heart size={15} weight="fill" style={{ color: 'var(--app-accent)' }} />
                    <span>{WENDY_CREATOR_LETTER.sealText}</span>
                  </div>
                  <span
                    className="rounded-full border px-3 py-0.5 text-[11px] font-semibold"
                    style={{
                      backgroundColor: 'var(--app-accent-soft)',
                      borderColor: 'var(--app-border-accent)',
                      color: 'var(--app-accent-bright)',
                    }}
                  >
                    Cuenta VIP Activa
                  </span>
                </div>

                {/* Letter Parchment / Obsidian-Rose Dedication Card */}
                <div
                  className="mt-5 rounded-2xl border p-5 sm:p-6"
                  style={{
                    background:
                      'linear-gradient(145deg, rgba(244, 114, 182, 0.10) 0%, rgba(15, 8, 18, 0.62) 55%, rgba(243, 206, 127, 0.07) 100%)',
                    borderColor: 'var(--app-border-accent)',
                  }}
                >
                  <h2
                    className="text-2xl font-extrabold tracking-tight sm:text-3xl"
                    style={{ color: 'var(--app-text)' }}
                  >
                    {WENDY_CREATOR_LETTER.headline}
                  </h2>

                  <p
                    className="mt-3 text-base leading-relaxed sm:text-[17px]"
                    style={{ color: 'var(--app-text-secondary)' }}
                  >
                    {WENDY_CREATOR_LETTER.body}
                  </p>

                  {/* Exact Highlight Badge */}
                  <div
                    className="mt-4 inline-block rounded-xl border px-4 py-2.5 text-xs font-bold sm:text-sm"
                    style={{
                      backgroundColor: 'var(--app-accent-soft)',
                      borderColor: 'var(--app-border-accent)',
                      color: 'var(--app-accent-bright)',
                    }}
                  >
                    {WENDY_CREATOR_LETTER.unlockHighlight}
                  </div>

                  <p
                    className="mt-4 text-right text-sm font-semibold italic"
                    style={{ color: 'var(--app-accent-bright)' }}
                  >
                    {WENDY_CREATOR_LETTER.signature}
                  </p>
                </div>

                {/* Interactive Exclusive Interface Theme Selector */}
                <div className="mt-6">
                  <div className="mb-2.5 flex items-center gap-2">
                    <Palette size={18} weight="duotone" style={{ color: 'var(--app-accent)' }} />
                    <h3 className="text-sm font-bold uppercase tracking-wider" style={{ color: 'var(--app-text)' }}>
                      Selector de Interfaz Exclusiva
                    </h3>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {THEME_CHOICE_CARDS.map((option) => {
                      const selected = activeThemeId === option.id;
                      return (
                        <button
                          key={option.id}
                          type="button"
                          onClick={() => setPreferredTheme(option.id)}
                          className="group relative flex cursor-pointer flex-col justify-between rounded-2xl border p-4 text-left transition-all"
                          style={{
                            backgroundColor: selected
                              ? 'var(--app-accent-soft)'
                              : 'rgba(0, 0, 0, 0.28)',
                            borderColor: selected
                              ? 'var(--app-accent)'
                              : 'var(--app-border)',
                            boxShadow: selected
                              ? '0 0 20px var(--app-star-glow)'
                              : 'none',
                          }}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-1.5">
                              {option.swatches.map((hex, i) => (
                                <span
                                  key={`${option.id}-swatch-${i}`}
                                  className="h-4 w-4 rounded-full border border-white/25"
                                  style={{ backgroundColor: hex }}
                                />
                              ))}
                            </div>
                            <span
                              className="flex h-5 w-5 items-center justify-center rounded-full border text-[11px]"
                              style={{
                                borderColor: selected
                                  ? 'var(--app-accent)'
                                  : 'var(--app-border)',
                                backgroundColor: selected
                                  ? 'var(--app-accent)'
                                  : 'transparent',
                                color: selected ? 'var(--app-accent-ink)' : 'transparent',
                              }}
                            >
                              <Check size={12} weight="bold" />
                            </span>
                          </div>
                          <div className="mt-3">
                            <div className="text-sm font-bold" style={{ color: 'var(--app-text)' }}>
                              {option.title}
                            </div>
                            <div className="mt-0.5 text-xs leading-snug" style={{ color: 'var(--app-text-muted)' }}>
                              {option.subtitle}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 4 Unlocked VIP Features Grid */}
                <div className="mt-6">
                  <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--app-text-muted)' }}>
                    Tus 4 Módulos VIP Desbloqueados
                  </h3>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {WENDY_CREATOR_LETTER.unlockedFeatures.map((feat, index) => (
                      <motion.div
                        key={feat.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.08 * index, duration: 0.25 }}
                        className="flex items-start gap-3 rounded-2xl border p-3.5"
                        style={{
                          backgroundColor: 'rgba(0, 0, 0, 0.24)',
                          borderColor: 'var(--app-border)',
                        }}
                      >
                        <span
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border text-lg"
                          style={{
                            backgroundColor: 'var(--app-accent-soft)',
                            borderColor: 'var(--app-border-accent)',
                          }}
                        >
                          {feat.emoji}
                        </span>
                        <div className="min-w-0">
                          <div className="text-sm font-bold" style={{ color: 'var(--app-text)' }}>
                            {feat.title}
                          </div>
                          <p className="mt-0.5 text-xs leading-relaxed" style={{ color: 'var(--app-text-secondary)' }}>
                            {feat.description}
                          </p>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>

                {/* Final Dismiss & Start CTA */}
                <div className="mt-7 flex justify-end">
                  <motion.button
                    type="button"
                    onClick={dismissWendyLetter}
                    whileHover={{ scale: 1.015 }}
                    whileTap={{ scale: 0.985 }}
                    className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl px-6 py-4 text-sm font-extrabold tracking-wide shadow-xl transition-all sm:text-base"
                    style={{
                      background:
                        'linear-gradient(135deg, var(--app-accent-bright) 0%, var(--app-accent) 55%, var(--app-accent-deep) 100%)',
                      color: 'var(--app-accent-ink)',
                      boxShadow: '0 14px 32px var(--app-star-glow)',
                    }}
                  >
                    <span>Empezar a usar mis funciones exclusivas 💖</span>
                  </motion.button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
