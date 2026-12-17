'use client';

import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Buildings,
  CheckCircle,
  CloudCheck,
  Sparkle,
  X,
} from '@phosphor-icons/react';
import { useAppStore } from '@/context/app-store';

export function WelcomeOnboardingModal() {
  const { isLoggedIn, state, showWendyLetterModal, updateProfile } = useAppStore();
  const [step, setStep] = useState(0);

  // Don't overlap Wendy's special envelope letter; show after she closes it (or immediately for new non-Wendy users)
  const shouldShow =
    isLoggedIn && !state.profile.onboardingSeen && !showWendyLetterModal;

  if (!shouldShow) return null;

  const firstName = (state.profile.name || 'Explorador').trim().split(/\s+/)[0];

  const slides = [
    {
      badge: '¡Bienvenido/a a Cuen-tita!',
      title: `Hola ${firstName}, tu universo financiero empieza hoy ✨`,
      body: 'Tus saldos empiezan limpiamente en S/ 0.00 y tu racha en 0 días seguidos. Cada gasto o ingreso real que registres actualizará tus cuentas, gráficos y racha al instante.',
      asset: '/assets/universe/logo_circle.png',
      icon: <Sparkle size={18} weight="fill" />,
    },
    {
      badge: 'Paso 1 · Registro al toque + Gemini IA',
      title: 'Anota un gasto en 2 toques o pídeselo a Gemini IA',
      body: 'Toca el botón + para usar el teclado rápido de 2 pasos o escribe en la barra "IA ✨" frases como "Almuerzo 25 soles" o "Me pagaron 800". Gemini detecta monto, moneda y categoría automáticamente.',
      asset: '/assets/universe/agregar.png',
      icon: <Sparkle size={18} weight="duotone" />,
    },
    {
      badge: 'Paso 2 · Personal ↔ Empresa y Tu Mes',
      title: 'Separa tus finanzas personales de tu negocio',
      body: 'Cambia en un toque entre Modo Personal y Modo Empresa sin mezclar monedas (Soles, Dólares, Euros). En "Tu mes" verás tu calendario de calor día por día.',
      asset: '/assets/universe/resumen.png',
      icon: <Buildings size={18} weight="duotone" />,
    },
    {
      badge: 'Paso 3 · Misma cuenta en iPhone, Android y Web',
      title: 'Tus datos sincronizados con Firebase y protegidos',
      body: 'Usa el mismo número de celular y tu clave personal para abrir tu cuenta en iPhone (Safari PWA), Android (.apk o Chrome) y Web. Además puedes activar Face ID, huella o patrón 3×3 en Ajustes.',
      asset: '/assets/universe/3d-bank-locker.png',
      icon: <CloudCheck size={18} weight="duotone" />,
    },
  ];

  const current = slides[step];
  const isLast = step === slides.length - 1;

  const finish = () => {
    updateProfile({ onboardingSeen: true });
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4 backdrop-blur-md">
        <motion.div
          key="onboarding-card"
          initial={{ opacity: 0, scale: 0.94, y: 18 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 18 }}
          transition={{ duration: 0.28 }}
          className="clay-card-accent relative w-full max-w-md rounded-3xl p-6 sm:p-7"
        >
          <button
            type="button"
            onClick={finish}
            className="absolute right-4 top-4 rounded-full p-1.5 hover:bg-white/10"
            aria-label="Omitir tutorial"
          >
            <X size={18} />
          </button>

          {/* Progress Dots */}
          <div className="mb-5 flex items-center gap-1.5">
            {slides.map((_, idx) => (
              <div
                key={idx}
                className="h-1.5 flex-1 rounded-full transition-all"
                style={{
                  backgroundColor:
                    idx <= step ? 'var(--app-accent)' : 'var(--app-border)',
                }}
              />
            ))}
          </div>

          <motion.div
            key={step}
            initial={{ opacity: 0, x: 14 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.22 }}
            className="flex flex-col items-center text-center"
          >
            <div
              className="mb-4 flex h-24 w-24 items-center justify-center rounded-3xl border p-3"
              style={{
                backgroundColor: 'var(--app-accent-soft)',
                borderColor: 'var(--app-border-accent)',
              }}
            >
              <img
                src={current.asset}
                alt={current.title}
                className="h-full w-full object-contain drop-shadow-xl"
                draggable={false}
              />
            </div>

            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold"
              style={{
                backgroundColor: 'var(--app-accent-soft)',
                color: 'var(--app-accent-bright)',
              }}
            >
              {current.icon}
              {current.badge}
            </span>

            <h2 className="mt-3 text-xl font-extrabold tracking-tight">
              {current.title}
            </h2>
            <p
              className="mt-2 text-xs leading-relaxed sm:text-sm"
              style={{ color: 'var(--app-text-secondary)' }}
            >
              {current.body}
            </p>
          </motion.div>

          <div className="mt-6 flex items-center justify-between gap-3">
            {step > 0 ? (
              <button
                type="button"
                onClick={() => setStep((s) => Math.max(0, s - 1))}
                className="inline-flex items-center gap-1.5 rounded-full border px-4 py-2.5 text-xs font-bold cursor-pointer"
                style={{
                  borderColor: 'var(--app-border)',
                  color: 'var(--app-text-secondary)',
                }}
              >
                <ArrowLeft size={14} weight="bold" /> Anterior
              </button>
            ) : (
              <button
                type="button"
                onClick={finish}
                className="text-xs font-semibold cursor-pointer"
                style={{ color: 'var(--app-text-muted)' }}
              >
                Saltar tutorial
              </button>
            )}

            <button
              type="button"
              onClick={() => (isLast ? finish() : setStep((s) => s + 1))}
              className="inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-extrabold shadow-lg cursor-pointer"
              style={{
                backgroundColor: 'var(--app-accent)',
                color: 'var(--app-accent-ink)',
              }}
            >
              {isLast ? (
                <>
                  <CheckCircle size={15} weight="fill" /> ¡Empezar ahora!
                </>
              ) : (
                <>
                  Siguiente <ArrowRight size={14} weight="bold" />
                </>
              )}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
