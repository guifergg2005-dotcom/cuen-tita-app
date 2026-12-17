'use client';

import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BellRinging,
  Crown,
  EnvelopeSimpleOpen,
  Heart,
  Palette,
  Sparkle,
  X,
} from '@phosphor-icons/react';
import { WENDY_FG_NOTIFICATIONS } from '@control-gastos/core';
import { useAppStore } from '@/context/app-store';

export function WendyFloatingToast() {
  const { activeToast, dismissToast } = useAppStore();
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    if (!activeToast || hovered) return;
    const timer = window.setTimeout(() => {
      dismissToast();
    }, 8000);
    return () => window.clearTimeout(timer);
  }, [activeToast, hovered, dismissToast]);

  return (
    <AnimatePresence>
      {activeToast && (
        <motion.div
          key={activeToast.id}
          initial={{ opacity: 0, y: -24, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -18, scale: 0.95 }}
          transition={{ type: 'spring', stiffness: 320, damping: 26 }}
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          role="status"
          aria-live="polite"
          className="fixed top-4 right-4 z-[95] w-[calc(100vw-2rem)] max-w-md overflow-hidden rounded-2xl border p-4 shadow-2xl"
          style={{
            background:
              'linear-gradient(145deg, var(--app-surface-raised) 0%, var(--app-surface) 100%)',
            borderColor: 'var(--app-border-accent)',
            boxShadow:
              '0 18px 44px rgba(0, 0, 0, 0.65), 0 0 28px var(--app-star-glow), inset 0 1px 0 rgba(255, 255, 255, 0.14)',
          }}
        >
          {/* Glowing top accent bar */}
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-1"
            style={{
              background:
                'linear-gradient(90deg, var(--app-accent-deep), var(--app-accent), var(--app-accent-bright))',
            }}
          />

          <div className="flex items-start gap-3.5 pt-0.5">
            <div
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border text-xl"
              style={{
                backgroundColor: 'var(--app-accent-soft)',
                borderColor: 'var(--app-border-accent)',
              }}
            >
              {activeToast.emoji || '✨'}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <Sparkle
                  size={13}
                  weight="fill"
                  style={{ color: 'var(--app-accent-bright)' }}
                />
                <h4
                  className="truncate text-sm font-bold tracking-tight"
                  style={{ color: 'var(--app-text)' }}
                >
                  {activeToast.title}
                </h4>
              </div>
              <p
                className="mt-1 text-xs leading-relaxed sm:text-[13px]"
                style={{ color: 'var(--app-text-secondary)' }}
              >
                {activeToast.message}
              </p>
            </div>

            <button
              type="button"
              onClick={dismissToast}
              aria-label="Cerrar notificación"
              className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg border transition-colors hover:opacity-90"
              style={{
                borderColor: 'var(--app-border)',
                backgroundColor: 'rgba(0, 0, 0, 0.25)',
                color: 'var(--app-text-muted)',
              }}
            >
              <X size={14} weight="bold" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function WendyFgMessagesCard() {
  const {
    state,
    triggerWendyFgNotification,
    reopenWendyLetter,
    setPreferredTheme,
  } = useAppStore();

  const [seedCursor, setSeedCursor] = useState(0);
  const [showHistory, setShowHistory] = useState(false);

  if (!state.profile.isWendyVip) {
    return null;
  }

  const messagesList =
    state.wendyNotificationsLog.length > 0
      ? state.wendyNotificationsLog
      : WENDY_FG_NOTIFICATIONS;

  const signatureReminder = WENDY_FG_NOTIFICATIONS[0];
  const latestMessage = messagesList[0] ?? signatureReminder;
  const activeTheme = state.profile.preferredTheme;

  const handleReceiveNow = () => {
    triggerWendyFgNotification(seedCursor);
    setSeedCursor((prev) => (prev + 1) % WENDY_FG_NOTIFICATIONS.length);
  };

  return (
    <section className="relative overflow-hidden rounded-3xl p-5 sm:p-6 clay-card-accent">
      {/* Subtle decorative glow */}
      <div
        className="pointer-events-none absolute -top-14 -right-14 h-44 w-44 rounded-full opacity-35 blur-3xl"
        style={{ backgroundColor: 'var(--app-accent)' }}
      />

      {/* Top Row: VIP Badge + Quick Theme Switch */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-xl border"
            style={{
              backgroundColor: 'var(--app-accent-soft)',
              borderColor: 'var(--app-border-accent)',
              color: 'var(--app-accent-bright)',
            }}
          >
            <Heart size={20} weight="fill" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span
                className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider"
                style={{
                  backgroundColor: 'var(--app-accent-soft)',
                  borderColor: 'var(--app-border-accent)',
                  color: 'var(--app-accent-bright)',
                }}
              >
                <Crown size={11} weight="fill" />
                VIP Wendy
              </span>
              <span className="text-xs font-medium" style={{ color: 'var(--app-text-muted)' }}>
                · Dedicado por F.G
              </span>
            </div>
            <h3 className="mt-0.5 text-base font-extrabold tracking-tight" style={{ color: 'var(--app-text)' }}>
              Mensajes Exclusivos de F.G
            </h3>
          </div>
        </div>

        {/* Quick Theme Switch: Negro & Rosado vs Original Dorado */}
        <div
          className="inline-flex items-center gap-1 rounded-xl border p-1"
          style={{
            backgroundColor: 'rgba(0, 0, 0, 0.28)',
            borderColor: 'var(--app-border)',
          }}
          role="group"
          aria-label="Cambiar tema de interfaz"
        >
          <Palette
            size={14}
            weight="duotone"
            className="ml-1.5 mr-0.5"
            style={{ color: 'var(--app-accent)' }}
          />
          <button
            type="button"
            onClick={() => setPreferredTheme('wendy_rose')}
            className="cursor-pointer rounded-lg px-2.5 py-1 text-xs font-bold transition-all"
            style={{
              backgroundColor:
                activeTheme === 'wendy_rose' ? '#f472b6' : 'transparent',
              color:
                activeTheme === 'wendy_rose' ? '#1f0513' : 'var(--app-text-muted)',
            }}
          >
            Negro &amp; Rosado
          </button>
          <button
            type="button"
            onClick={() => setPreferredTheme('original')}
            className="cursor-pointer rounded-lg px-2.5 py-1 text-xs font-bold transition-all"
            style={{
              backgroundColor:
                activeTheme === 'original' ? '#d0a55c' : 'transparent',
              color:
                activeTheme === 'original' ? '#1a1206' : 'var(--app-text-muted)',
            }}
          >
            Original Dorado
          </button>
        </div>
      </div>

      {/* Featured Message Bubble */}
      <div
        className="relative z-10 mt-4 rounded-2xl border p-4"
        style={{
          backgroundColor: 'rgba(0, 0, 0, 0.28)',
          borderColor: 'var(--app-border-accent)',
        }}
      >
        <div className="flex items-start gap-3">
          <span className="text-2xl leading-none">{latestMessage.emoji}</span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold" style={{ color: 'var(--app-accent-bright)' }}>
                {latestMessage.title}
              </span>
              {latestMessage.createdAt && (
                <span className="text-[11px] tabular-nums" style={{ color: 'var(--app-text-muted)' }}>
                  {new Date(latestMessage.createdAt).toLocaleTimeString('es-PE', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              )}
            </div>
            <p className="mt-1 text-sm leading-relaxed" style={{ color: 'var(--app-text)' }}>
              {latestMessage.message}
            </p>
          </div>
        </div>

        {/* Always keep F.G's signature daily expense reminder visible if latest differs */}
        {latestMessage.id !== signatureReminder.id &&
          latestMessage.message !== signatureReminder.message && (
            <div
              className="mt-3 border-t pt-2.5 text-xs leading-relaxed"
              style={{
                borderColor: 'var(--app-border)',
                color: 'var(--app-text-secondary)',
              }}
            >
              <span className="font-semibold" style={{ color: 'var(--app-accent-bright)' }}>
                Recordatorio favorito de F.G:{' '}
              </span>
              “{signatureReminder.message}”
            </div>
          )}
      </div>

      {/* Action Buttons */}
      <div className="relative z-10 mt-4 flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={handleReceiveNow}
          className="inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold tracking-wide shadow-md transition-transform active:scale-[0.98] sm:text-sm"
          style={{
            background:
              'linear-gradient(135deg, var(--app-accent-bright) 0%, var(--app-accent) 60%, var(--app-accent-deep) 100%)',
            color: 'var(--app-accent-ink)',
          }}
        >
          <BellRinging size={16} weight="fill" />
          <span>Recibir mensaje de F.G ahora 💌</span>
        </button>

        <button
          type="button"
          onClick={reopenWendyLetter}
          className="inline-flex cursor-pointer items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-bold transition-colors hover:opacity-95 sm:text-sm"
          style={{
            backgroundColor: 'var(--app-accent-soft)',
            borderColor: 'var(--app-border-accent)',
            color: 'var(--app-accent-bright)',
          }}
        >
          <EnvelopeSimpleOpen size={16} weight="duotone" />
          <span>Abrir mi carta de bienvenida</span>
        </button>

        <button
          type="button"
          onClick={() => setShowHistory((prev) => !prev)}
          className="ml-auto cursor-pointer rounded-xl border px-3 py-2 text-xs font-semibold transition-colors"
          style={{
            borderColor: 'var(--app-border)',
            backgroundColor: 'rgba(0, 0, 0, 0.22)',
            color: 'var(--app-text-secondary)',
          }}
        >
          {showHistory ? 'Ocultar buzón' : `Ver buzón (${messagesList.length})`}
        </button>
      </div>

      {/* Collapsible Notification Log */}
      <AnimatePresence>
        {showHistory && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22 }}
            className="relative z-10 overflow-hidden"
          >
            <div
              className="mt-4 max-h-56 space-y-2 overflow-y-auto rounded-2xl border p-3"
              style={{
                borderColor: 'var(--app-border)',
                backgroundColor: 'rgba(0, 0, 0, 0.2)',
              }}
            >
              {messagesList.map((item, idx) => (
                <div
                  key={`${item.id}-${idx}`}
                  className="flex items-start gap-2.5 rounded-xl border px-3 py-2.5"
                  style={{
                    borderColor: 'var(--app-border)',
                    backgroundColor: 'rgba(255, 255, 255, 0.02)',
                  }}
                >
                  <span className="text-base leading-snug">{item.emoji}</span>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold" style={{ color: 'var(--app-accent-bright)' }}>
                      {item.title}
                    </div>
                    <p className="mt-0.5 text-xs leading-relaxed" style={{ color: 'var(--app-text-secondary)' }}>
                      {item.message}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

export const WendyNotificationCenter = WendyFgMessagesCard;
