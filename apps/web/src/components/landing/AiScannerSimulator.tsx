'use client';

import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowsClockwise,
  Buildings,
  Camera,
  CheckCircle,
  Heart,
  Megaphone,
  Receipt,
  Smiley,
  Sparkle,
  User,
} from '@phosphor-icons/react';
import {
  ASSISTANT_TONES,
  formatMoney,
  type AccountMode,
  type AssistantTone,
  type CurrencyCode,
} from '@control-gastos/core';

interface ReceiptSample {
  id: string;
  shortLabel: string;
  voucherType: string;
  voucherCode: string;
  timestamp: string;
  rawInputPreview: string;
  lineItems: readonly { item: string; price: string }[];
  amount: number;
  currency: CurrencyCode;
  categoryName: string;
  categoryAsset: string;
  merchant: string;
  mode: AccountMode;
  taxBadge?: string;
  replies: Record<AssistantTone, string>;
}

const RECEIPT_SAMPLES: readonly ReceiptSample[] = [
  {
    id: 'boleta-minimarket',
    shortLabel: 'Boleta S/ 94.00',
    voucherType: 'Boleta de Venta Electrónica',
    voucherCode: 'B004-008912 · RUC 20601948211',
    timestamp: 'Hoy · 19:42',
    rawInputPreview: 'Foto desde cámara en App: Boleta Minimarket La Esquina',
    lineItems: [
      { item: 'Café tostado orgánico + lácteos', price: 'S/ 42.50' },
      { item: 'Despensa semanal y frutas', price: 'S/ 36.50' },
      { item: 'Limpieza hogar', price: 'S/ 15.00' },
    ],
    amount: 94.0,
    currency: 'PEN',
    categoryName: 'Compras',
    categoryAsset: '3d-money-card.png',
    merchant: 'Minimarket La Esquina',
    mode: 'personal',
    replies: {
      carino:
        'Holi, ya registré los S/ 94.00 de Minimarket La Esquina en Compras. Qué rico tener la despensa llena y tu presupuesto en orden.',
      pana:
        'Listo causa, S/ 94.00 de Minimarket La Esquina anotados al toque en Compras. Todavía te queda buen margen esta semana.',
      sargento:
        'Anotados S/ 94.00 en Minimarket La Esquina (Compras). Revisa que todo sea despensa real y cero antojos innecesarios.',
    },
  },
  {
    id: 'recibo-luz',
    shortLabel: 'Recibo de Luz S/ 86.40',
    voucherType: 'Recibo de Servicio Público',
    voucherCode: 'Suministro N° 4819204 · Periodo Dic',
    timestamp: '05 Dic · 18:10',
    rawInputPreview: 'Captura de recibo PDF: Luz del Sur S/ 86.40',
    lineItems: [
      { item: 'Consumo energía activa (142 kWh)', price: 'S/ 71.20' },
      { item: 'Alumbrado y cargos fijos + IGV', price: 'S/ 15.20' },
    ],
    amount: 86.4,
    currency: 'PEN',
    categoryName: 'Servicios',
    categoryAsset: 'fijos.png',
    merchant: 'Luz del Sur',
    mode: 'personal',
    replies: {
      carino:
        'Perfecto, guardé tu recibo de Luz del Sur por S/ 86.40 en Servicios y marqué tu fijo mensual como pagado a tiempo.',
      pana:
        'Buena voz, recibo de Luz del Sur (S/ 86.40) pagado y archivado en Servicios. Un pendiente fijo menos en tu mes.',
      sargento:
        'Servicio básico liquidado: S/ 86.40 en Luz del Sur. Puntual como debe ser. Apaga lo que no uses para bajar ese consumo.',
    },
  },
  {
    id: 'captura-yape',
    shortLabel: 'Captura Yape S/ 24.50',
    voucherType: 'Comprobante Yape Aprobado',
    voucherCode: 'Operación #0948127 · Destino verificado',
    timestamp: 'Hoy · 13:20',
    rawInputPreview: 'Captura subida de galería: ¡Yapeaste! S/ 24.50 a Villa Chicken',
    lineItems: [
      { item: 'Transferencia inmediata vía QR', price: 'S/ 24.50' },
      { item: 'Comisión bancaria', price: 'S/ 0.00' },
    ],
    amount: 24.5,
    currency: 'PEN',
    categoryName: 'Alimentación',
    categoryAsset: '3d-money-cash.png',
    merchant: 'Villa Chicken',
    mode: 'personal',
    replies: {
      carino:
        'Listo, anoté tu Yape de S/ 24.50 en Villa Chicken dentro de Alimentación. Provecho con tu almuerzo, vas súper bien hoy.',
      pana:
        'Al toque: Yape de S/ 24.50 en Villa Chicken directo a Alimentación. Quedó cuadrado sin que tengas que tipear nada.',
      sargento:
        'S/ 24.50 menos por Yape en Villa Chicken. Registrado en Alimentación. Controla los almuerzos fuera entre semana.',
    },
  },
  {
    id: 'factura-empresa',
    shortLabel: 'Factura Empresa S/ 420.00',
    voucherType: 'Factura Electrónica SUNAT',
    voucherCode: 'F001-003419 · RUC 20548912301',
    timestamp: 'Hoy · 10:15',
    rawInputPreview: 'Foto de factura con RUC detectado automáticamente para Modo Empresa',
    lineItems: [
      { item: 'Lote de insumos y empaques (Base)', price: 'S/ 355.93' },
      { item: 'IGV 18% Crédito Fiscal', price: 'S/ 64.07' },
    ],
    amount: 420.0,
    currency: 'PEN',
    categoryName: 'Mercadería / Insumos',
    categoryAsset: '3d-accounting.png',
    merchant: 'Distribuidora Andina SAC',
    mode: 'empresa',
    taxBadge: 'IGV 18% Deducible',
    replies: {
      carino:
        'Detecté RUC comercial, así que guardé estos S/ 420.00 en tu Modo Empresa (Mercadería / Insumos) sin tocar tu saldo personal.',
      pana:
        'Factura F001 leída al toque: S/ 420.00 de Distribuidora Andina directo a Modo Empresa con IGV deducible separado de tu plata personal.',
      sargento:
        'Factura comercial por S/ 420.00 asignada a Modo Empresa (Mercadería / Insumos). Caja personal intacta y crédito fiscal registrado.',
    },
  },
];

const TONE_ORDER: readonly AssistantTone[] = ['carino', 'pana', 'sargento'];

function ToneGlyph({ tone }: { tone: AssistantTone }) {
  if (tone === 'carino') return <Heart size={17} weight="fill" />;
  if (tone === 'sargento') return <Megaphone size={17} weight="fill" />;
  return <Smiley size={17} weight="fill" />;
}

export function AiScannerSimulator() {
  const [selectedTone, setSelectedTone] = useState<AssistantTone>('pana');
  const [sampleIndex, setSampleIndex] = useState<number>(0);
  const reduceMotion = useReducedMotion();

  const currentSample = RECEIPT_SAMPLES[sampleIndex] ?? RECEIPT_SAMPLES[0];
  const currentToneMeta = ASSISTANT_TONES[selectedTone];

  const handleCycleSample = () => {
    setSampleIndex((prev) => (prev + 1) % RECEIPT_SAMPLES.length);
  };

  return (
    <section
      id="ia"
      aria-labelledby="ia-heading"
      className="relative scroll-mt-20 border-t border-[#1e2942]/80 bg-[#0d1320] py-20 sm:py-24"
    >
      {/* Subtle ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-16 h-80 w-[640px] -translate-x-1/2 rounded-full bg-[#d0a55c]/10 blur-3xl"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="max-w-2xl">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#d0a55c]/35 bg-[#131826] px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#f3ce7f]">
            <Sparkle size={13} weight="fill" />
            <span>IA Multimodal Gemini integrada en App y Web</span>
          </div>
          <h2
            id="ia-heading"
            className="text-3xl font-bold tracking-tight text-[#f3f5fa] sm:text-5xl leading-[1.08]"
          >
            Registra en 2 toques. Elige cómo te habla.
          </h2>
          <p className="mt-4 text-base leading-relaxed text-[#b3bccd] sm:text-lg">
            Anota cada gasto o ingreso al instante directamente en tu celular con el teclado rápido de Cuen-tita y personaliza la personalidad de tu app entre Cariño, Pana o Sargento.
          </p>
        </div>

        {/* Interactive Controls Bar: 3 Personalities + Cycler Button */}
        <div className="mt-9 flex flex-col justify-between gap-4 rounded-3xl border border-[#1e2942] bg-[#131826]/90 p-4 lg:flex-row lg:items-center">
          {/* 3 Personalities Selector from @control-gastos/core */}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <span className="px-1 text-xs font-semibold text-[#8893a6]">
              Personalidad IA:
            </span>
            <div
              role="radiogroup"
              aria-label="Seleccionar tono del asistente IA"
              className="grid grid-cols-3 gap-2"
            >
              {TONE_ORDER.map((toneKey) => {
                const meta = ASSISTANT_TONES[toneKey];
                const active = selectedTone === toneKey;
                return (
                  <button
                    key={toneKey}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setSelectedTone(toneKey)}
                    className={`relative inline-flex items-center justify-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-all active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f3ce7f] ${
                      active
                        ? 'bg-gradient-to-b from-[#f3ce7f] to-[#d0a55c] text-[#1a1206] shadow-[0_6px_20px_rgba(208,165,92,0.3)]'
                        : 'border border-[#1e2942] bg-[#080b12]/80 text-[#b3bccd] hover:border-[#d0a55c]/40 hover:text-[#f3f5fa]'
                    }`}
                  >
                    <span
                      style={{
                        color: active ? '#1a1206' : meta.accentColor,
                      }}
                    >
                      <ToneGlyph tone={toneKey} />
                    </span>
                    <span>{meta.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Cycle Receipt Button */}
          <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
            <span className="font-mono text-xs text-[#8893a6]">
              Ejemplo {sampleIndex + 1} de {RECEIPT_SAMPLES.length}
            </span>
            <button
              type="button"
              onClick={handleCycleSample}
              className="inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-[#d0a55c]/55 bg-[#1b2234] px-5 py-2.5 text-sm font-semibold text-[#f3ce7f] shadow-[0_6px_18px_rgba(0,0,0,0.35)] transition-all hover:border-[#f3ce7f] hover:bg-[#232c43] active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f3ce7f]"
            >
              <ArrowsClockwise size={17} weight="bold" />
              <span>Probar otro comprobante</span>
            </button>
          </div>
        </div>

        {/* Direct Quick-Select Pills for all 4 Realistic Receipts */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {RECEIPT_SAMPLES.map((sample, idx) => {
            const isCurrent = idx === sampleIndex;
            return (
              <button
                key={sample.id}
                type="button"
                onClick={() => setSampleIndex(idx)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-all ${
                  isCurrent
                    ? 'border border-[#d0a55c]/70 bg-[#d0a55c]/18 text-[#f3ce7f]'
                    : 'border border-[#1e2942] bg-[#080b12]/70 text-[#8893a6] hover:border-[#d0a55c]/35 hover:text-[#f3f5fa]'
                }`}
              >
                {sample.shortLabel}
              </button>
            );
          })}
        </div>

        {/* Dual-Stage Interactive Simulator */}
        <div className="mt-7 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left 5 cols: Scanned Voucher / Receipt Visual Specimen */}
          <div className="lg:col-span-5">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentSample.id}
                initial={reduceMotion ? { opacity: 1 } : { opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={reduceMotion ? { opacity: 1 } : { opacity: 0, x: 10 }}
                transition={{ type: 'spring', stiffness: 280, damping: 26 }}
                className="clay-card relative flex h-full flex-col justify-between overflow-hidden rounded-3xl p-6"
              >
                {/* Animated Optical Gold Scan Bar */}
                {!reduceMotion && (
                  <motion.div
                    aria-hidden="true"
                    initial={{ top: '6%', opacity: 0.9 }}
                    animate={{ top: ['8%', '88%', '8%'], opacity: [0.35, 0.85, 0.35] }}
                    transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
                    className="pointer-events-none absolute left-4 right-4 h-[2px] bg-gradient-to-r from-transparent via-[#f3ce7f] to-transparent shadow-[0_0_14px_#f3ce7f]"
                  />
                )}

                <div>
                  <div className="flex items-center justify-between gap-2 border-b border-[#1e2942] pb-4">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-[#d0a55c]/35 bg-[#080b12] text-[#f3ce7f]">
                        <Camera size={20} weight="duotone" />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-[#f3ce7f]">
                          {currentSample.voucherType}
                        </p>
                        <p className="font-mono text-[11px] text-[#8893a6]">
                          {currentSample.voucherCode}
                        </p>
                      </div>
                    </div>
                    <span className="rounded-full border border-[#1e2942] bg-[#080b12] px-2.5 py-1 font-mono text-[11px] text-[#b3bccd]">
                      {currentSample.timestamp}
                    </span>
                  </div>

                  {/* Simulated Document Body */}
                  <div className="mt-5 rounded-2xl border border-dashed border-[#d0a55c]/35 bg-[#080b12]/90 p-4">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-bold text-[#f3f5fa]">
                        {currentSample.merchant}
                      </p>
                      <Receipt size={18} className="text-[#d0a55c]" />
                    </div>
                    <p className="mt-1 text-xs text-[#8893a6]">
                      {currentSample.rawInputPreview}
                    </p>

                    <div className="mt-4 space-y-2 border-t border-[#1e2942] pt-3">
                      {currentSample.lineItems.map((line) => (
                        <div
                          key={line.item}
                          className="flex items-center justify-between gap-2 text-xs"
                        >
                          <span className="text-[#b3bccd]">{line.item}</span>
                          <span className="font-mono tabular-nums text-[#f3f5fa]">
                            {line.price}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-[#1e2942] pt-3">
                      <span className="font-mono text-xs uppercase text-[#8893a6]">
                        Total Comprobante
                      </span>
                      <span className="font-mono text-xl font-bold tabular-nums text-[#f3ce7f]">
                        {formatMoney(currentSample.amount, currentSample.currency)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between rounded-2xl bg-[#080b12]/70 px-3.5 py-2.5 text-xs text-[#8893a6]">
                  <span>Motor: Gemini 2.5 Flash Vision</span>
                  <span className="inline-flex items-center gap-1 font-medium text-[#4ade80]">
                    <CheckCircle size={14} weight="fill" /> Lectura verificada
                  </span>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Right 7 cols: Extracted Fields { monto, categoría, comercio, modo } + Dynamic Tone Reply */}
          <div className="flex flex-col justify-between gap-5 lg:col-span-7">
            {/* Extracted Structured Data Card */}
            <AnimatePresence mode="wait">
              <motion.div
                key={`extract-${currentSample.id}`}
                initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduceMotion ? { opacity: 1 } : { opacity: 0, y: -8 }}
                transition={{ type: 'spring', stiffness: 280, damping: 26 }}
                className="clay-card-accent rounded-3xl p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex h-2.5 w-2.5 rounded-full bg-[#4ade80] shadow-[0_0_8px_#4ade80]" />
                    <h3 className="text-sm font-semibold text-[#f3f5fa]">
                      Extracción estructurada instantánea
                    </h3>
                  </div>

                  {currentSample.taxBadge && (
                    <span className="rounded-full border border-[#d0a55c]/50 bg-[#d0a55c]/15 px-3 py-1 font-mono text-[11px] font-semibold text-[#f3ce7f]">
                      {currentSample.taxBadge}
                    </span>
                  )}
                </div>

                {/* 4 Extracted Keys Grid: monto, categoría, comercio, modo */}
                <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {/* monto */}
                  <div className="rounded-2xl border border-[#1e2942] bg-[#080b12]/90 p-4">
                    <span className="font-mono text-[11px] text-[#8893a6]">monto</span>
                    <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#f3ce7f]">
                      {formatMoney(currentSample.amount, currentSample.currency)}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#8893a6]">
                      Moneda nativa: {currentSample.currency}
                    </p>
                  </div>

                  {/* categoría */}
                  <div className="flex items-center justify-between rounded-2xl border border-[#1e2942] bg-[#080b12]/90 p-4">
                    <div>
                      <span className="font-mono text-[11px] text-[#8893a6]">categoría</span>
                      <p className="mt-1 text-base font-bold text-[#f3f5fa]">
                        {currentSample.categoryName}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#8893a6]">
                        Clasificación automática
                      </p>
                    </div>
                    <img
                      src={`/assets/universe/${currentSample.categoryAsset}`}
                      alt={currentSample.categoryName}
                      width={44}
                      height={44}
                      className="h-11 w-11 shrink-0 object-contain"
                    />
                  </div>

                  {/* comercio */}
                  <div className="rounded-2xl border border-[#1e2942] bg-[#080b12]/90 p-4">
                    <span className="font-mono text-[11px] text-[#8893a6]">comercio</span>
                    <p className="mt-1 text-base font-bold text-[#f3f5fa]">
                      {currentSample.merchant}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#8893a6]">
                      Emisor identificado por visión
                    </p>
                  </div>

                  {/* modo */}
                  <div className="rounded-2xl border border-[#1e2942] bg-[#080b12]/90 p-4">
                    <span className="font-mono text-[11px] text-[#8893a6]">modo</span>
                    <div className="mt-1.5 flex items-center gap-2">
                      {currentSample.mode === 'empresa' ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#d0a55c]/50 bg-[#d0a55c]/18 px-3 py-1 text-xs font-semibold text-[#f3ce7f]">
                          <Buildings size={14} weight="duotone" />
                          Modo Empresa
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1e2942] bg-[#131826] px-3 py-1 text-xs font-semibold text-[#f3f5fa]">
                          <User size={14} weight="duotone" className="text-[#f3ce7f]" />
                          Modo Personal
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-[11px] text-[#8893a6]">
                      {currentSample.mode === 'empresa'
                        ? 'Enrutado por RUC sin mezclar caja personal'
                        : 'Asignado a tu billetera personal'}
                    </p>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>

            {/* Dynamic Personality Reply Card */}
            <AnimatePresence mode="wait">
              <motion.div
                key={`reply-${currentSample.id}-${selectedTone}`}
                initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduceMotion ? { opacity: 1 } : { opacity: 0, y: -6 }}
                transition={{ type: 'spring', stiffness: 300, damping: 26 }}
                className="rounded-3xl border border-[#1e2942] bg-[#131826] p-6 shadow-[0_14px_32px_rgba(0,0,0,0.4)]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-[#080b12]"
                      style={{ color: currentToneMeta.accentColor }}
                    >
                      <ToneGlyph tone={selectedTone} />
                    </span>
                    <div>
                      <p className="text-xs font-bold text-[#f3f5fa]">
                        Respuesta en tono {currentToneMeta.name}
                      </p>
                      <p className="text-[11px] text-[#8893a6]">
                        {currentToneMeta.subtitle}
                      </p>
                    </div>
                  </div>
                  <span className="rounded-full bg-[#080b12] px-2.5 py-1 font-mono text-[11px] text-[#f3ce7f]">
                    Cambiar tono arriba actualiza al instante
                  </span>
                </div>

                <blockquote className="mt-4 rounded-2xl border border-[#1e2942] bg-[#080b12]/85 p-4 text-sm leading-relaxed text-[#f3f5fa] sm:text-base">
                  “{currentSample.replies[selectedTone]}”
                </blockquote>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
