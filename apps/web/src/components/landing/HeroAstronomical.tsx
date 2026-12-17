'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  Bank,
  Camera,
  CheckCircle,
  DeviceMobile,
  Fire,
  Receipt,
  Sparkle,
} from '@phosphor-icons/react';

interface AnimatedCounterProps {
  target: number;
  suffix?: string;
  decimals?: number;
  durationMs?: number;
}

function AnimatedCounter({
  target,
  suffix = '',
  decimals = 0,
  durationMs = 1300,
}: AnimatedCounterProps) {
  const reduceMotion = useReducedMotion();
  const [value, setValue] = useState<number>(reduceMotion ? target : 0);

  useEffect(() => {
    if (reduceMotion) {
      setValue(target);
      return;
    }

    let rafId = 0;
    const start = performance.now();

    const step = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(target * eased);
      if (progress < 1) {
        rafId = window.requestAnimationFrame(step);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [target, durationMs, reduceMotion]);

  const formatted = value.toLocaleString('es-PE', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

  return (
    <span className="font-mono tabular-nums">
      {formatted}
      {suffix}
    </span>
  );
}

const COMPATIBLE_SOURCES = [
  'Boletas',
  'Facturas SUNAT',
  'Yape',
  'Plin',
  'BCP',
  'Interbank',
  'BBVA',
  'Scotiabank',
] as const;

export function HeroAstronomical() {
  const reduceMotion = useReducedMotion();

  return (
    <section
      aria-label="Presentación principal de Cuen-tita"
      className="relative flex min-h-[calc(100dvh-72px)] flex-col justify-between overflow-hidden bg-[#080b12] pt-10 pb-10 sm:pt-14 lg:pt-16 lg:pb-12"
    >
      {/* Astronomical Starfield + Warm Gold Nebula */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        {/* Warm golden core glow */}
        <div
          className="absolute -top-36 right-[-8%] h-[540px] w-[540px] rounded-full opacity-90 blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(243,206,127,0.17) 0%, rgba(208,165,92,0.07) 42%, rgba(8,11,18,0) 72%)',
          }}
        />
        <div
          className="absolute bottom-[-18%] left-[-10%] h-[460px] w-[460px] rounded-full opacity-75 blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(208,165,92,0.12) 0%, rgba(19,24,38,0.05) 50%, rgba(8,11,18,0) 75%)',
          }}
        />
        {/* Crisp multi-layer CSS starfield */}
        <div
          className="absolute inset-0 opacity-55"
          style={{
            backgroundImage: [
              'radial-gradient(1.5px 1.5px at 14% 22%, rgba(243,206,127,0.9), transparent)',
              'radial-gradient(1px 1px at 28% 68%, rgba(243,245,250,0.65), transparent)',
              'radial-gradient(1.5px 1.5px at 46% 18%, rgba(243,206,127,0.75), transparent)',
              'radial-gradient(1px 1px at 63% 34%, rgba(243,245,250,0.55), transparent)',
              'radial-gradient(2px 2px at 78% 16%, rgba(243,206,127,0.85), transparent)',
              'radial-gradient(1px 1px at 86% 62%, rgba(243,245,250,0.65), transparent)',
              'radial-gradient(1.5px 1.5px at 35% 84%, rgba(208,165,92,0.75), transparent)',
              'radial-gradient(1px 1px at 91% 28%, rgba(243,245,250,0.5), transparent)',
            ].join(', '),
          }}
        />
        {/* Orbital arc line */}
        <div className="absolute left-1/2 top-[12%] h-[780px] w-[780px] -translate-x-1/2 rounded-full border border-[#d0a55c]/10" />
      </div>

      {/* Main Split Grid */}
      <div className="relative z-10 mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-8">
        {/* Left Copy Column (7 cols) */}
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 120, damping: 20 }}
          className="flex flex-col items-start lg:col-span-7"
        >
          {/* Ambient Brand Pill */}
          <div className="mb-6 inline-flex items-center gap-2.5 rounded-full border border-[#d0a55c]/35 bg-[#131826]/90 px-3.5 py-1.5 text-xs font-medium text-[#f3ce7f] shadow-[0_0_20px_rgba(208,165,92,0.14)]">
            <img
              src="/assets/universe/luna.png"
              alt=""
              width={18}
              height={18}
              className="h-4 w-4 object-contain"
            />
            <span>IA Multimodal Gemini · Personal & Empresa · Firebase Sync</span>
          </div>

          {/* Display Headline */}
          <h1 className="max-w-2xl text-4xl font-bold tracking-tight text-[#f3f5fa] sm:text-6xl lg:text-[4.15rem] leading-[1.06]">
            Tu dinero,{' '}
            <span className="block bg-gradient-to-r from-[#f3ce7f] via-[#d0a55c] to-[#f3ce7f] bg-clip-text pb-1 text-transparent">
              bajo control.
            </span>
          </h1>

          {/* Crisp Subcopy (<= 22 words) */}
          <p className="mt-5 max-w-[54ch] text-base leading-relaxed text-[#b3bccd] sm:text-lg">
            Registra gastos e ingresos en 2 toques o escanea boletas y vouchers de Yape con IA Gemini en iPhone, Android y Web.
          </p>

          {/* Primary & Secondary CTAs */}
          <div className="mt-8 flex w-full flex-col gap-3.5 sm:w-auto sm:flex-row sm:items-center">
            <Link
              href="/app"
              className="inline-flex items-center justify-center gap-2.5 whitespace-nowrap rounded-full bg-gradient-to-b from-[#f3ce7f] via-[#d0a55c] to-[#b88940] px-7 py-3.5 text-base font-semibold text-[#1a1206] shadow-[0_10px_30px_rgba(208,165,92,0.34),inset_0_1px_0_rgba(255,255,255,0.5)] transition-all duration-150 hover:brightness-105 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f3ce7f]"
            >
              <span>Entrar a la App Web</span>
              <ArrowRight size={18} weight="bold" />
            </Link>

            <a
              href="#dispositivos"
              className="inline-flex items-center justify-center gap-2.5 whitespace-nowrap rounded-full border border-[#d0a55c]/40 bg-[#131826]/90 px-6 py-3.5 text-base font-medium text-[#f3f5fa] shadow-[0_8px_24px_rgba(0,0,0,0.4)] transition-all duration-150 hover:border-[#f3ce7f]/70 hover:bg-[#1b2234] active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#d0a55c]"
            >
              <DeviceMobile size={19} weight="duotone" className="text-[#f3ce7f]" />
              <span>App iOS & Android (Expo)</span>
            </a>
          </div>
        </motion.div>

        {/* Right Showcase Column (5 cols): Floating Astronomical Preview Card */}
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 24, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: 'spring', stiffness: 110, damping: 20, delay: 0.08 }}
          className="relative lg:col-span-5"
        >
          <motion.div
            animate={reduceMotion ? undefined : { y: [0, -7, 0] }}
            transition={
              reduceMotion
                ? undefined
                : { duration: 6, repeat: Infinity, ease: 'easeInOut' }
            }
            className="clay-card-accent relative overflow-hidden rounded-3xl p-5 sm:p-6"
          >
            {/* Subtle top highlight */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-16 -top-16 h-44 w-44 rounded-full bg-[#f3ce7f]/15 blur-2xl"
            />

            {/* Preview Header: Lunar greeting + 15-day streak badge */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1e2942] pb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#d0a55c]/35 bg-[#0d1320] p-1.5">
                  <img
                    src="/assets/universe/luna.png"
                    alt="Icono astronómico lunar"
                    width={36}
                    height={36}
                    className="h-full w-full object-contain"
                  />
                </div>
                <div>
                  <p className="text-xs font-medium text-[#8893a6]">Órbita activa · Personal</p>
                  <p className="text-sm font-semibold text-[#f3f5fa]">Buenas noches, Explorador</p>
                </div>
              </div>

              {/* 15-Day Streak Badge */}
              <div className="inline-flex items-center gap-2 rounded-full border border-[#d0a55c]/45 bg-[#0d1320]/95 px-3 py-1.5 shadow-[0_0_16px_rgba(243,206,127,0.16)]">
                <img
                  src="/assets/universe/trofeo-3d.png"
                  alt="Trofeo 3D de racha"
                  width={22}
                  height={22}
                  className="h-5 w-5 object-contain"
                />
                <span className="font-mono text-xs font-semibold tabular-nums text-[#f3ce7f]">
                  15 días en racha
                </span>
                <Fire size={14} weight="fill" className="text-[#f3ce7f]" />
              </div>
            </div>

            {/* Multi-Currency Balance Card */}
            <div className="mt-4 rounded-2xl border border-[#d0a55c]/35 bg-[#0d1320]/95 p-4 sm:p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-md bg-[#d0a55c]/20 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#f3ce7f]">
                      PEN
                    </span>
                    <span className="text-xs font-medium text-[#b3bccd]">
                      Disponible del mes
                    </span>
                  </div>
                  <p className="mt-2 font-mono text-3xl font-bold tracking-tight tabular-nums text-[#f3f5fa] sm:text-4xl">
                    S/ 2,981.00
                  </p>
                </div>
                <img
                  src="/assets/universe/resumen.png"
                  alt="Mundo Resumen 3D"
                  width={54}
                  height={54}
                  className="h-13 w-13 shrink-0 object-contain drop-shadow-[0_8px_16px_rgba(0,0,0,0.45)]"
                />
              </div>

              {/* Income / Expense Split + Isolated USD Wallet */}
              <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-[#1e2942] pt-3.5">
                <div className="rounded-xl bg-[#131826] px-3 py-2">
                  <span className="text-[11px] text-[#8893a6]">Ingresos PEN</span>
                  <p className="font-mono text-sm font-semibold tabular-nums text-[#4ade80]">
                    +S/ 4,200.00
                  </p>
                </div>
                <div className="rounded-xl bg-[#131826] px-3 py-2">
                  <span className="text-[11px] text-[#8893a6]">Gastos PEN</span>
                  <p className="font-mono text-sm font-semibold tabular-nums text-[#f87171]">
                    -S/ 1,219.00
                  </p>
                </div>
              </div>

              {/* Independent Currency Isolation Strip */}
              <div className="mt-2.5 flex items-center justify-between rounded-xl border border-[#1e2942] bg-[#131826]/70 px-3 py-2 text-xs">
                <span className="text-[#8893a6]">Bóveda paralela sin mezclar:</span>
                <span className="font-mono font-semibold tabular-nums text-[#f3ce7f]">
                  USD $ 120.00
                </span>
              </div>
            </div>

            {/* Live AI Scanned Activity Feed inside Showcase */}
            <div className="mt-4 space-y-2.5">
              <div className="flex items-center justify-between rounded-2xl border border-[#1e2942] bg-[#131826]/90 px-3.5 py-2.5">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#d0a55c]/15 text-[#f3ce7f]">
                    <Camera size={18} weight="duotone" />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <p className="text-xs font-semibold text-[#f3f5fa]">Villa Chicken · Yape</p>
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-[#d0a55c]/15 px-1.5 py-0.5 text-[10px] font-medium text-[#f3ce7f]">
                        <Sparkle size={10} weight="fill" /> IA
                      </span>
                    </div>
                    <p className="text-[11px] text-[#8893a6]">Captura leída en 1.2 s · Alimentación</p>
                  </div>
                </div>
                <span className="font-mono text-xs font-semibold tabular-nums text-[#f87171]">
                  -S/ 24.50
                </span>
              </div>

              <div className="flex items-center justify-between rounded-2xl border border-[#1e2942] bg-[#131826]/90 px-3.5 py-2.5">
                <div className="flex items-center gap-3">
                  <img
                    src="/assets/universe/ahorro.png"
                    alt="Alcancía de ahorro 3D"
                    width={36}
                    height={36}
                    className="h-9 w-9 object-contain"
                  />
                  <div>
                    <p className="text-xs font-semibold text-[#f3f5fa]">Fondo de Libertad & Viaje</p>
                    <p className="text-[11px] text-[#8893a6]">68% completado · Meta S/ 3,500</p>
                  </div>
                </div>
                <span className="font-mono text-xs font-semibold tabular-nums text-[#4ade80]">
                  S/ 2,380.00
                </span>
              </div>
            </div>
          </motion.div>
        </motion.div>
      </div>

      {/* Bottom Compatibility Strip & Animated Tabular Counters */}
      <div className="relative z-10 mx-auto mt-10 w-full max-w-7xl px-4 sm:px-6 lg:mt-12 lg:px-8">
        <div className="rounded-3xl border border-[#1e2942] bg-[#0d1320]/85 p-4 backdrop-blur-md sm:p-5">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            {/* Compatibility Strip */}
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-medium text-[#b3bccd]">
                <Receipt size={16} weight="duotone" className="text-[#f3ce7f]" />
                <span>
                  Funciona con boletas, facturas, Yape, Plin, BCP, Interbank, BBVA y Scotiabank
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {COMPATIBLE_SOURCES.map((source) => (
                  <span
                    key={source}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#1e2942] bg-[#131826] px-2.5 py-1 text-xs font-medium text-[#f3f5fa]"
                  >
                    <CheckCircle size={13} weight="fill" className="text-[#d0a55c]" />
                    {source}
                  </span>
                ))}
              </div>
            </div>

            {/* Animated Tabular Telemetry */}
            <div className="grid shrink-0 grid-cols-3 gap-4 border-t border-[#1e2942] pt-4 sm:gap-7 lg:border-l lg:border-t-0 lg:pl-7 lg:pt-0">
              <div>
                <p className="text-lg font-bold text-[#f3f5fa] sm:text-xl">
                  <AnimatedCounter target={148920} suffix="+" />
                </p>
                <p className="text-[11px] text-[#8893a6]">Movimientos registrados</p>
              </div>
              <div>
                <p className="text-lg font-bold text-[#f3ce7f] sm:text-xl">
                  <AnimatedCounter target={12480} suffix="+" />
                </p>
                <p className="text-[11px] text-[#8893a6]">Cuentas sincronizadas</p>
              </div>
              <div>
                <div className="flex items-center gap-1 text-lg font-bold text-[#4ade80] sm:text-xl">
                  <Bank size={17} weight="duotone" className="hidden sm:inline text-[#d0a55c]" />
                  <AnimatedCounter target={6} />
                </div>
                <p className="text-[11px] text-[#8893a6]">Monedas sin mezcla</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
