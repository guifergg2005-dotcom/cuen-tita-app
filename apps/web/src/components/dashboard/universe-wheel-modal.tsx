'use client';

import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  Check,
  Planet,
  Plus,
  Sparkle,
  SquaresFour,
  X,
} from '@phosphor-icons/react';
import {
  ASSISTANT_TONES,
  UNIVERSE_WORLDS,
  WENDY_EXCLUSIVE_WORLDS,
  type AssistantTone,
  type UniverseWorldId,
  type UniverseWorldMeta,
} from '@control-gastos/core';
import { useAppStore } from '@/context/app-store';

export interface UniverseWheelModalProps {
  open: boolean;
  activeWorld: UniverseWorldId;
  onSelectWorld: (world: UniverseWorldId) => void;
  onOpenAddTransaction: () => void;
  onClose: () => void;
}

const CALENDARIO_WORLD: UniverseWorldMeta = {
  id: 'calendario',
  label: 'Tu mes',
  description: 'Dónde se te fue la plata, día por día',
  iconAsset: '3d-payment-deadline.png',
};

function MoodFaceGraphic({ tone, size = 76 }: { tone: AssistantTone; size?: number }) {
  if (tone === 'carino') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 80 80"
        fill="none"
        aria-label="Rostro modo Cariño"
      >
        <defs>
          <radialGradient id="moodCarino" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#fbcfe8" />
            <stop offset="55%" stopColor="#f472b6" />
            <stop offset="100%" stopColor="#be185d" />
          </radialGradient>
        </defs>
        <circle cx="40" cy="40" r="36" fill="url(#moodCarino)" />
        <ellipse cx="28" cy="24" rx="10" ry="5" fill="white" fillOpacity="0.28" />
        {/* Happy curved eyes */}
        <path
          d="M24 35C25.8 31.5 30.2 31.5 32 35"
          stroke="#2d0618"
          strokeWidth="3.4"
          strokeLinecap="round"
        />
        <path
          d="M48 35C49.8 31.5 54.2 31.5 56 35"
          stroke="#2d0618"
          strokeWidth="3.4"
          strokeLinecap="round"
        />
        {/* Rosy cheeks */}
        <circle cx="22" cy="43" r="4.5" fill="#fda4af" fillOpacity="0.7" />
        <circle cx="58" cy="43" r="4.5" fill="#fda4af" fillOpacity="0.7" />
        {/* Warm smile */}
        <path
          d="M29 46C32.5 53 47.5 53 51 46"
          stroke="#2d0618"
          strokeWidth="3.6"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (tone === 'sargento') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 80 80"
        fill="none"
        aria-label="Rostro modo Sargento"
      >
        <defs>
          <radialGradient id="moodSargento" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#fca5a5" />
            <stop offset="55%" stopColor="#ef4444" />
            <stop offset="100%" stopColor="#991b1b" />
          </radialGradient>
        </defs>
        <circle cx="40" cy="40" r="36" fill="url(#moodSargento)" />
        <ellipse cx="28" cy="24" rx="10" ry="5" fill="white" fillOpacity="0.22" />
        {/* Focused determined eyebrows */}
        <path
          d="M22 29L34 34"
          stroke="#2a0505"
          strokeWidth="3.6"
          strokeLinecap="round"
        />
        <path
          d="M58 29L46 34"
          stroke="#2a0505"
          strokeWidth="3.6"
          strokeLinecap="round"
        />
        {/* Sharp eyes */}
        <circle cx="29" cy="38" r="3.4" fill="#2a0505" />
        <circle cx="51" cy="38" r="3.4" fill="#2a0505" />
        {/* Firm disciplined mouth */}
        <path
          d="M30 51C35 48.5 45 48.5 50 51"
          stroke="#2a0505"
          strokeWidth="3.6"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  // Default: 'pana' (Warm Gold Chill Face)
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      fill="none"
      aria-label="Rostro modo Pana"
    >
      <defs>
        <radialGradient id="moodPana" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="55%" stopColor="#eab308" />
          <stop offset="100%" stopColor="#a16207" />
        </radialGradient>
      </defs>
      <circle cx="40" cy="40" r="36" fill="url(#moodPana)" />
      <ellipse cx="28" cy="24" rx="10" ry="5" fill="white" fillOpacity="0.28" />
      {/* Left chill eye + right wink */}
      <circle cx="28" cy="36" r="3.6" fill="#261702" />
      <path
        d="M47 36C49.5 33 53.5 33 56 36"
        stroke="#261702"
        strokeWidth="3.4"
        strokeLinecap="round"
      />
      {/* Confident grin */}
      <path
        d="M28 47C33 53 48 52 53 45"
        stroke="#261702"
        strokeWidth="3.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function UniverseWheelModal({
  open,
  activeWorld,
  onSelectWorld,
  onOpenAddTransaction,
  onClose,
}: UniverseWheelModalProps) {
  const { state, setAssistantTone } = useAppStore();
  const [layoutMode, setLayoutMode] = useState<'orbital' | 'grid'>('orbital');
  const [toneSheetOpen, setToneSheetOpen] = useState<boolean>(false);

  const worlds = useMemo<UniverseWorldMeta[]>(() => {
    const base: UniverseWorldMeta[] = [
      UNIVERSE_WORLDS[0], // resumen
      CALENDARIO_WORLD, // calendario ("Tu mes")
      ...UNIVERSE_WORLDS.slice(1),
    ];
    if (state.profile.isWendyVip) {
      return [...base, ...WENDY_EXCLUSIVE_WORLDS];
    }
    return base;
  }, [state.profile.isWendyVip]);

  const currentTone = ASSISTANT_TONES[state.profile.preferredTone];

  const handleChooseWorld = (worldId: UniverseWorldId) => {
    onSelectWorld(worldId);
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex flex-col justify-between overflow-y-auto px-4 py-5 sm:py-7 backdrop-blur-xl"
          style={{
            backgroundColor: 'rgba(6, 8, 15, 0.92)',
            color: 'var(--app-text)',
          }}
        >
          {/* Ambient radial glow */}
          <div
            className="pointer-events-none fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[480px] w-[480px] rounded-full blur-3xl opacity-45"
            style={{
              background: 'radial-gradient(circle, var(--app-accent-soft), transparent 70%)',
            }}
          />

          {/* Top Bar */}
          <div className="relative z-10 mx-auto flex w-full max-w-2xl flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                onSelectWorld('resumen');
                onClose();
              }}
              className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold transition-transform hover:scale-[1.02] cursor-pointer"
              style={{
                backgroundColor: 'var(--app-surface)',
                border: '1px solid var(--app-border)',
                color: 'var(--app-text)',
              }}
            >
              <ArrowLeft size={14} weight="bold" />
              Volver al resumen
            </button>

            <div className="flex items-center gap-2">
              <div
                className="inline-flex rounded-full p-1"
                style={{
                  backgroundColor: 'var(--app-surface)',
                  border: '1px solid var(--app-border)',
                }}
              >
                <button
                  type="button"
                  onClick={() => setLayoutMode('orbital')}
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition-all cursor-pointer"
                  style={{
                    backgroundColor:
                      layoutMode === 'orbital' ? 'var(--app-accent)' : 'transparent',
                    color:
                      layoutMode === 'orbital'
                        ? 'var(--app-accent-ink)'
                        : 'var(--app-text-secondary)',
                  }}
                >
                  <Planet size={15} weight="bold" />
                  Rueda Orbital
                </button>
                <button
                  type="button"
                  onClick={() => setLayoutMode('grid')}
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition-all cursor-pointer"
                  style={{
                    backgroundColor: layoutMode === 'grid' ? 'var(--app-accent)' : 'transparent',
                    color:
                      layoutMode === 'grid'
                        ? 'var(--app-accent-ink)'
                        : 'var(--app-text-secondary)',
                  }}
                >
                  <SquaresFour size={15} weight="bold" />
                  Carrusel / Cuadrícula
                </button>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar menú universo"
                className="flex h-9 w-9 items-center justify-center rounded-full cursor-pointer"
                style={{
                  backgroundColor: 'var(--app-surface)',
                  border: '1px solid var(--app-border)',
                  color: 'var(--app-text-secondary)',
                }}
              >
                <X size={16} weight="bold" />
              </button>
            </div>
          </div>

          {/* =============================================================== */}
          {/* VIEW 1: ORBITAL RADIAL WHEEL (TRIGONOMETRY LAYOUT)              */}
          {/* =============================================================== */}
          {layoutMode === 'orbital' ? (
            <div className="relative z-10 my-auto mx-auto flex w-full max-w-[540px] flex-col items-center py-4">
              <div className="text-center mb-2">
                <p
                  className="text-[11px] font-bold uppercase tracking-widest"
                  style={{ color: 'var(--app-accent-bright)' }}
                >
                  Universo Financiero
                </p>
                <p className="text-xs" style={{ color: 'var(--app-text-muted)' }}>
                  Toca cualquier planeta o el rostro central para elegir el tono
                </p>
              </div>

              <div className="relative aspect-square w-full max-w-[370px] sm:max-w-[490px] select-none">
                {/* Outer & Inner Orbit Guides */}
                <div
                  className="pointer-events-none absolute inset-[10%] rounded-full border border-dashed"
                  style={{ borderColor: 'var(--app-border-accent)' }}
                />
                <div
                  className="pointer-events-none absolute inset-[26%] rounded-full border opacity-45"
                  style={{ borderColor: 'var(--app-border)' }}
                />

                {/* Center Interactive Mood Face Button */}
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.06 }}
                  whileTap={{ scale: 0.94 }}
                  onClick={() => setToneSheetOpen(true)}
                  className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 flex flex-col items-center justify-center rounded-full p-2.5 cursor-pointer"
                  style={{
                    backgroundColor: 'var(--app-surface-raised)',
                    border: `2px solid ${currentTone.accentColor}`,
                    boxShadow: `0 0 32px ${currentTone.accentColor}55`,
                  }}
                >
                  <MoodFaceGraphic tone={state.profile.preferredTone} size={68} />
                  <span
                    className="mt-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold tracking-wide"
                    style={{
                      backgroundColor: 'var(--app-bg-secondary)',
                      color: currentTone.accentColor,
                      border: `1px solid ${currentTone.accentColor}66`,
                    }}
                  >
                    {currentTone.name} {currentTone.emoji}
                  </span>
                </motion.button>

                {/* Orbiting Worlds positioned via Circular Trigonometry */}
                {worlds.map((w, idx) => {
                  const total = worlds.length;
                  const angle = (idx / total) * Math.PI * 2 - Math.PI / 2;
                  const radiusPct = 39.5;
                  const leftPct = 50 + Math.cos(angle) * radiusPct;
                  const topPct = 50 + Math.sin(angle) * radiusPct;
                  const isActive = activeWorld === w.id;

                  return (
                    <motion.button
                      key={w.id}
                      type="button"
                      initial={{ opacity: 0, scale: 0.5 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{
                        delay: idx * 0.025,
                        type: 'spring',
                        stiffness: 280,
                        damping: 22,
                      }}
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.93 }}
                      onClick={() => handleChooseWorld(w.id)}
                      style={{
                        left: `${leftPct}%`,
                        top: `${topPct}%`,
                      }}
                      className="absolute -translate-x-1/2 -translate-y-1/2 z-10 flex flex-col items-center group cursor-pointer"
                    >
                      <div
                        className="relative flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-2xl p-2 transition-all"
                        style={{
                          backgroundColor: isActive
                            ? 'var(--app-accent-soft)'
                            : 'var(--app-surface-raised)',
                          border: isActive
                            ? '2px solid var(--app-accent-bright)'
                            : w.exclusiveWendy
                            ? '1.5px solid #f472b6'
                            : '1px solid var(--app-border)',
                          boxShadow: isActive
                            ? '0 0 20px var(--app-star-glow)'
                            : '0 8px 18px rgba(0,0,0,0.45)',
                        }}
                      >
                        <img
                          src={`/assets/universe/${w.iconAsset}`}
                          alt={w.label}
                          className="h-full w-full object-contain"
                          draggable={false}
                        />
                        {w.exclusiveWendy && (
                          <span
                            className="absolute -top-2 -right-2 inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[9px] font-extrabold text-white shadow"
                            style={{ backgroundColor: '#db2777' }}
                          >
                            <Sparkle size={9} weight="fill" />
                            VIP
                          </span>
                        )}
                      </div>
                      <span
                        className="mt-1 max-w-[78px] sm:max-w-[92px] truncate rounded-full px-2 py-0.5 text-[10px] sm:text-[11px] font-bold text-center"
                        style={{
                          backgroundColor: isActive ? 'var(--app-accent)' : 'rgba(8,11,18,0.82)',
                          color: isActive ? 'var(--app-accent-ink)' : 'var(--app-text)',
                        }}
                      >
                        {w.label}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            </div>
          ) : (
            /* =============================================================== */
            /* VIEW 2: CARRUSEL / CUADRÍCULA                                   */
            /* =============================================================== */
            <div className="relative z-10 mx-auto my-5 w-full max-w-2xl space-y-4">
              {/* Quick Mood Tone Trigger Strip */}
              <button
                type="button"
                onClick={() => setToneSheetOpen(true)}
                className="w-full flex items-center justify-between gap-3 rounded-2xl p-3.5 text-left clay-card cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <MoodFaceGraphic tone={state.profile.preferredTone} size={46} />
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider" style={{ color: currentTone.accentColor }}>
                      Tono del Asistente: {currentTone.name} {currentTone.emoji}
                    </p>
                    <p className="text-xs" style={{ color: 'var(--app-text-secondary)' }}>
                      {currentTone.subtitle}
                    </p>
                  </div>
                </div>
                <span
                  className="rounded-full px-3 py-1 text-xs font-bold shrink-0"
                  style={{
                    backgroundColor: 'var(--app-accent-soft)',
                    color: 'var(--app-accent-bright)',
                  }}
                >
                  Cambiar
                </span>
              </button>

              {/* Horizontal Snap Carousel Preview */}
              <div className="flex gap-3 overflow-x-auto pb-2 snap-x">
                {worlds.map((w) => {
                  const isActive = activeWorld === w.id;
                  return (
                    <button
                      key={`carousel-${w.id}`}
                      type="button"
                      onClick={() => handleChooseWorld(w.id)}
                      className="snap-start shrink-0 w-40 rounded-2xl p-3.5 text-left transition-transform hover:scale-[1.02] cursor-pointer"
                      style={{
                        backgroundColor: isActive
                          ? 'var(--app-accent-soft)'
                          : 'var(--app-surface)',
                        border: isActive
                          ? '1.5px solid var(--app-accent-bright)'
                          : '1px solid var(--app-border)',
                      }}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <img
                          src={`/assets/universe/${w.iconAsset}`}
                          alt={w.label}
                          className="h-10 w-10 object-contain"
                          draggable={false}
                        />
                        {w.exclusiveWendy && (
                          <span
                            className="inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[9px] font-extrabold text-white"
                            style={{ backgroundColor: '#db2777' }}
                          >
                            <Sparkle size={9} weight="fill" /> VIP
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-extrabold">{w.label}</p>
                      <p
                        className="mt-0.5 text-[11px] line-clamp-2"
                        style={{ color: 'var(--app-text-muted)' }}
                      >
                        {w.description}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Full Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {worlds.map((w) => {
                  const isActive = activeWorld === w.id;
                  return (
                    <motion.button
                      key={w.id}
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      onClick={() => handleChooseWorld(w.id)}
                      className="relative flex items-start gap-3 rounded-2xl p-3.5 text-left cursor-pointer"
                      style={{
                        backgroundColor: isActive
                          ? 'var(--app-accent-soft)'
                          : 'var(--app-surface-raised)',
                        border: isActive
                          ? '1.5px solid var(--app-accent-bright)'
                          : w.exclusiveWendy
                          ? '1px solid rgba(244,114,182,0.55)'
                          : '1px solid var(--app-border)',
                      }}
                    >
                      <img
                        src={`/assets/universe/${w.iconAsset}`}
                        alt={w.label}
                        className="h-11 w-11 shrink-0 object-contain"
                        draggable={false}
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="text-xs sm:text-sm font-extrabold truncate">{w.label}</p>
                          {w.exclusiveWendy && (
                            <Sparkle size={12} weight="fill" style={{ color: '#f472b6' }} />
                          )}
                        </div>
                        <p
                          className="mt-0.5 text-[11px] leading-snug line-clamp-2"
                          style={{ color: 'var(--app-text-muted)' }}
                        >
                          {w.description}
                        </p>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Bottom Full-Width Accent Button */}
          <div className="relative z-10 mx-auto w-full max-w-md pt-2">
            <motion.button
              whileTap={{ scale: 0.98 }}
              type="button"
              onClick={() => {
                onClose();
                onOpenAddTransaction();
              }}
              className="w-full flex items-center justify-center gap-2 rounded-2xl py-3.5 px-6 text-sm font-extrabold tracking-wide shadow-xl cursor-pointer"
              style={{
                background:
                  'linear-gradient(135deg, var(--app-accent-bright), var(--app-accent))',
                color: 'var(--app-accent-ink)',
              }}
            >
              <Plus size={18} weight="bold" />
              Registrar movimiento
            </motion.button>
          </div>

          {/* =============================================================== */}
          {/* BOTTOM SHEET: "ELIGE EL TONO"                                   */}
          {/* =============================================================== */}
          <AnimatePresence>
            {toneSheetOpen && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setToneSheetOpen(false)}
                className="fixed inset-0 z-30 flex items-end justify-center bg-black/65 p-0 sm:p-4 backdrop-blur-xs"
              >
                <motion.div
                  initial={{ y: '100%' }}
                  animate={{ y: 0 }}
                  exit={{ y: '100%' }}
                  transition={{ type: 'spring', stiffness: 310, damping: 28 }}
                  onClick={(e) => e.stopPropagation()}
                  className="w-full max-w-lg rounded-t-3xl sm:rounded-3xl p-6 clay-card-accent"
                >
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="text-lg font-extrabold">Elige el tono</h3>
                      <p className="text-xs" style={{ color: 'var(--app-text-secondary)' }}>
                        Así te hablará tu asistente al registrar gastos o escanear con IA
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setToneSheetOpen(false)}
                      className="flex h-8 w-8 items-center justify-center rounded-full cursor-pointer"
                      style={{
                        backgroundColor: 'var(--app-surface)',
                        border: '1px solid var(--app-border)',
                      }}
                    >
                      <X size={15} weight="bold" />
                    </button>
                  </div>

                  <div className="space-y-3">
                    {(['carino', 'pana', 'sargento'] as AssistantTone[]).map((toneId) => {
                      const item = ASSISTANT_TONES[toneId];
                      const selected = state.profile.preferredTone === toneId;
                      return (
                        <button
                          key={toneId}
                          type="button"
                          onClick={() => {
                            setAssistantTone(toneId);
                            setToneSheetOpen(false);
                          }}
                          className="w-full flex items-start gap-3.5 rounded-2xl p-3.5 text-left transition-all cursor-pointer"
                          style={{
                            backgroundColor: selected
                              ? 'var(--app-accent-soft)'
                              : 'var(--app-bg-secondary)',
                            border: selected
                              ? `1.5px solid ${item.accentColor}`
                              : '1px solid var(--app-border)',
                          }}
                        >
                          <div className="shrink-0">
                            <MoodFaceGraphic tone={toneId} size={48} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between">
                              <span className="text-sm font-extrabold">
                                {item.name} {item.emoji}
                              </span>
                              {selected && (
                                <span
                                  className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold text-black"
                                  style={{ backgroundColor: item.accentColor }}
                                >
                                  <Check size={11} weight="bold" /> Activo
                                </span>
                              )}
                            </div>
                            <p
                              className="text-xs mt-0.5"
                              style={{ color: 'var(--app-text-secondary)' }}
                            >
                              {item.subtitle}
                            </p>
                            <p
                              className="mt-2 rounded-xl px-3 py-2 text-[11px] italic"
                              style={{
                                backgroundColor: 'var(--app-surface)',
                                color: 'var(--app-text-muted)',
                              }}
                            >
                              “{item.sampleReply}”
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
