'use client';

import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowsLeftRight,
  Buildings,
  CheckCircle,
  Coins,
  ShieldCheck,
  User,
} from '@phosphor-icons/react';
import {
  CURRENCIES,
  formatMoney,
  type AccountMode,
  type CurrencyCode,
} from '@control-gastos/core';

interface ModePreviewData {
  mode: AccountMode;
  title: string;
  subtitle: string;
  heroAsset: string;
  secondaryAsset: string;
  availablePen: number;
  availableUsd: number;
  incomeLabel: string;
  incomeAmount: string;
  spentLabel: string;
  spentAmount: string;
  highlightTag: string;
  entries: readonly {
    concept: string;
    detail: string;
    amount: string;
    positive: boolean;
  }[];
}

const MODE_PREVIEWS: Record<AccountMode, ModePreviewData> = {
  personal: {
    mode: 'personal',
    title: 'Finanzas Personales',
    subtitle: 'Tu sueldo, gastos de casa, salidas y alcancías personales libres de ruido comercial.',
    heroAsset: 'balance.png',
    secondaryAsset: 'ahorro.png',
    availablePen: 2981.0,
    availableUsd: 120.0,
    incomeLabel: 'Sueldo y honorarios',
    incomeAmount: '+S/ 4,200.00',
    spentLabel: 'Gastos personales del mes',
    spentAmount: '-S/ 1,219.00',
    highlightTag: 'Caja personal protegida · Cero cruce con facturas del negocio',
    entries: [
      {
        concept: 'Ingreso principal del mes',
        detail: 'Abono mensual · Categoría Sueldo',
        amount: '+S/ 4,200.00',
        positive: true,
      },
      {
        concept: 'Minimarket La Esquina',
        detail: 'Boleta electrónica · Compras hogar',
        amount: '-S/ 94.00',
        positive: false,
      },
      {
        concept: 'Fondo de Libertad & Viaje',
        detail: 'Aporte a meta personal (68% logrado)',
        amount: '+S/ 880.00',
        positive: true,
      },
    ],
  },
  empresa: {
    mode: 'empresa',
    title: 'Finanzas de Empresa',
    subtitle: 'Ventas diarias, compras con RUC, crédito fiscal IGV, alquiler de local y cobros a clientes.',
    heroAsset: '3d-accounting.png',
    secondaryAsset: '3d-edc-machine.png',
    availablePen: 4480.0,
    availableUsd: 850.0,
    incomeLabel: 'Ventas cobradas',
    incomeAmount: '+S/ 6,850.00',
    spentLabel: 'Insumos y operación (RUC)',
    spentAmount: '-S/ 2,370.00',
    highlightTag: 'Contabilidad limpia · RUC e IGV 18% deducible identificados',
    entries: [
      {
        concept: 'Ventas de la semana',
        detail: 'Ingresos comerciales · POS y transferencias',
        amount: '+S/ 1,850.00',
        positive: true,
      },
      {
        concept: 'Distribuidora Andina SAC',
        detail: 'Factura F001-03419 · IGV 18% deducible',
        amount: '-S/ 420.00',
        positive: false,
      },
      {
        concept: 'Alquiler Local Comercial',
        detail: 'Fijo operativo · Vencimiento día 28',
        amount: '-S/ 950.00',
        positive: false,
      },
    ],
  },
};

interface CurrencyVaultSample {
  code: CurrencyCode;
  available: number;
  lastMovement: string;
  useCase: string;
}

const CURRENCY_VAULTS: readonly CurrencyVaultSample[] = [
  {
    code: 'PEN',
    available: 2981.0,
    lastMovement: 'Yape Villa Chicken · -S/ 24.50',
    useCase: 'Gastos diarios, servicios, Yape, Plin y facturación local en Perú.',
  },
  {
    code: 'USD',
    available: 640.0,
    lastMovement: 'Cobro freelance exterior · +$ 520.00',
    useCase: 'Ahorros en dólares, suscripciones cloud e importación de mercadería.',
  },
  {
    code: 'EUR',
    available: 310.0,
    lastMovement: 'Reserva viaje Madrid · +€ 310.00',
    useCase: 'Fondos para viajes, estudios o clientes en zona euro sin conversión forzada.',
  },
  {
    code: 'MXN',
    available: 4250.0,
    lastMovement: 'Viáticos Ciudad de México · -MX$ 380.00',
    useCase: 'Operaciones regionales, viajes corporativos y cobros en México.',
  },
  {
    code: 'COP',
    available: 890000.0,
    lastMovement: 'Pago proveedor Bogotá · -COL$ 140,000.00',
    useCase: 'Control exacto con decimales y miles nativos para pesos colombianos.',
  },
  {
    code: 'CLP',
    available: 215000.0,
    lastMovement: 'Servicio digital Santiago · +CLP$ 85,000.00',
    useCase: 'Saldos independientes para ventas o viajes en Chile.',
  },
];

export function DualModeCurrencySection() {
  const [activeMode, setActiveMode] = useState<AccountMode>('personal');
  const [selectedCurrency, setSelectedCurrency] = useState<CurrencyCode>('PEN');
  const reduceMotion = useReducedMotion();

  const currentModeData = MODE_PREVIEWS[activeMode];
  const currentVault =
    CURRENCY_VAULTS.find((v) => v.code === selectedCurrency) ?? CURRENCY_VAULTS[0];
  const currentCurrencyInfo = CURRENCIES[currentVault.code];

  return (
    <section
      aria-label="Modo Dual Personal y Empresa y sistema Multimoneda"
      className="relative border-t border-[#1e2942]/80 bg-[#080b12] py-20 sm:py-24"
    >
      <div className="mx-auto max-w-7xl space-y-20 px-4 sm:px-6 lg:px-8">
        {/* PART 1: MODO DUAL PERSONAL <-> EMPRESA (#modo-dual) */}
        <div id="modo-dual" className="scroll-mt-24">
          <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <h2 className="text-3xl font-bold tracking-tight text-[#f3f5fa] sm:text-5xl leading-[1.08]">
                Tu vida personal y tu empresa en una sola cuenta, jamás mezcladas.
              </h2>
              <p className="mt-4 text-base leading-relaxed text-[#b3bccd] sm:text-lg">
                Cambia de órbita con un toque. Cada modo mantiene sus propios saldos, presupuestos, categorías deducibles y metas de ahorro.
              </p>
            </div>

            {/* Interactive Personal <-> Empresa Pill Switch */}
            <div
              role="tablist"
              aria-label="Cambiar entre Finanzas Personales y Finanzas de Empresa"
              className="inline-flex rounded-full border border-[#d0a55c]/45 bg-[#131826] p-1.5 shadow-[0_10px_28px_rgba(0,0,0,0.45)]"
            >
              {(['personal', 'empresa'] as const).map((modeKey) => {
                const isSelected = activeMode === modeKey;
                return (
                  <button
                    key={modeKey}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setActiveMode(modeKey)}
                    className={`relative inline-flex items-center gap-2 whitespace-nowrap rounded-full px-5 py-2.5 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f3ce7f] ${
                      isSelected ? 'text-[#1a1206]' : 'text-[#b3bccd] hover:text-[#f3f5fa]'
                    }`}
                  >
                    {isSelected && (
                      <motion.span
                        layoutId="dual-mode-pill-bg"
                        transition={{ type: 'spring', stiffness: 340, damping: 28 }}
                        className="absolute inset-0 rounded-full bg-gradient-to-b from-[#f3ce7f] to-[#d0a55c]"
                      />
                    )}
                    <span className="relative z-10 flex items-center gap-2">
                      {modeKey === 'personal' ? (
                        <User size={17} weight="bold" />
                      ) : (
                        <Buildings size={17} weight="bold" />
                      )}
                      <span>
                        {modeKey === 'personal' ? 'Modo Personal' : 'Modo Empresa'}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live Dual-Mode Ledger Preview Stage */}
          <div className="mt-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentModeData.mode}
                initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduceMotion ? { opacity: 1 } : { opacity: 0, y: -8 }}
                transition={{ type: 'spring', stiffness: 280, damping: 26 }}
                className="clay-card-accent overflow-hidden rounded-3xl p-6 sm:p-8"
              >
                <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                  {/* Left 5 cols: Vault summary */}
                  <div className="flex flex-col justify-between rounded-2xl border border-[#1e2942] bg-[#0d1320]/95 p-5 lg:col-span-5">
                    <div>
                      <div className="flex items-center justify-between gap-3">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#d0a55c]/40 bg-[#d0a55c]/15 px-3 py-1 text-xs font-semibold text-[#f3ce7f]">
                          <ArrowsLeftRight size={14} weight="bold" />
                          {currentModeData.title}
                        </span>
                        <img
                          src={`/assets/universe/${currentModeData.secondaryAsset}`}
                          alt=""
                          width={36}
                          height={36}
                          className="h-9 w-9 object-contain"
                        />
                      </div>

                      <div className="mt-5 flex items-center gap-4">
                        <img
                          src={`/assets/universe/${currentModeData.heroAsset}`}
                          alt={currentModeData.title}
                          width={68}
                          height={68}
                          className="h-16 w-16 shrink-0 object-contain"
                        />
                        <div>
                          <p className="text-xs text-[#8893a6]">Saldo disponible PEN</p>
                          <p className="font-mono text-3xl font-bold tabular-nums text-[#f3f5fa]">
                            {formatMoney(currentModeData.availablePen, 'PEN')}
                          </p>
                          <p className="mt-0.5 font-mono text-xs tabular-nums text-[#f3ce7f]">
                            + Caja USD: {formatMoney(currentModeData.availableUsd, 'USD')}
                          </p>
                        </div>
                      </div>

                      <p className="mt-4 text-sm leading-relaxed text-[#b3bccd]">
                        {currentModeData.subtitle}
                      </p>
                    </div>

                    <div className="mt-5 grid grid-cols-2 gap-2.5 border-t border-[#1e2942] pt-4">
                      <div className="rounded-xl bg-[#131826] p-3">
                        <p className="text-[11px] text-[#8893a6]">{currentModeData.incomeLabel}</p>
                        <p className="mt-1 font-mono text-sm font-bold tabular-nums text-[#4ade80]">
                          {currentModeData.incomeAmount}
                        </p>
                      </div>
                      <div className="rounded-xl bg-[#131826] p-3">
                        <p className="text-[11px] text-[#8893a6]">{currentModeData.spentLabel}</p>
                        <p className="mt-1 font-mono text-sm font-bold tabular-nums text-[#f87171]">
                          {currentModeData.spentAmount}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Right 7 cols: Isolated ledger lines */}
                  <div className="flex flex-col justify-between space-y-4 lg:col-span-7">
                    <div className="flex items-center gap-2 rounded-2xl border border-[#d0a55c]/30 bg-[#0d1320]/80 px-4 py-3 text-xs font-medium text-[#f3ce7f]">
                      <ShieldCheck size={17} weight="fill" className="shrink-0" />
                      <span>{currentModeData.highlightTag}</span>
                    </div>

                    <div className="space-y-2.5">
                      {currentModeData.entries.map((entry) => (
                        <div
                          key={entry.concept}
                          className="flex items-center justify-between gap-4 rounded-2xl border border-[#1e2942] bg-[#0d1320]/90 px-4 py-3.5"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[#f3f5fa]">
                              {entry.concept}
                            </p>
                            <p className="truncate text-xs text-[#8893a6]">{entry.detail}</p>
                          </div>
                          <span
                            className={`shrink-0 font-mono text-sm font-bold tabular-nums ${
                              entry.positive ? 'text-[#4ade80]' : 'text-[#f87171]'
                            }`}
                          >
                            {entry.amount}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* PART 2: REGLA DE ORO MULTIMONEDA (#multimoneda) */}
        <div
          id="multimoneda"
          className="scroll-mt-24 rounded-3xl border border-[#1e2942] bg-[#0d1320]/90 p-6 sm:p-10"
        >
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            {/* Left 5 cols: Principle & 3D Money Exchange Asset */}
            <div className="space-y-5 lg:col-span-5">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#d0a55c]/40 bg-[#131826] p-2.5 shadow-[0_10px_24px_rgba(0,0,0,0.4)]">
                <img
                  src="/assets/universe/3d-money-exchange.png"
                  alt="Bóveda multimoneda 3D"
                  width={52}
                  height={52}
                  className="h-full w-full object-contain"
                />
              </div>

              <h3 className="text-2xl font-bold tracking-tight text-[#f3f5fa] sm:text-4xl leading-[1.1]">
                Cada movimiento guarda su moneda y los totales nunca se mezclan.
              </h3>

              <p className="text-sm leading-relaxed text-[#b3bccd] sm:text-base">
                Olvídate de tipos de cambio ficticios que distorsionan tu caja. Si ahorras en dólares y gastas en soles, Cuen-tita conserva cada bóveda intacta con precisión centesimal.
              </p>

              <div className="inline-flex items-center gap-2 rounded-2xl border border-[#1e2942] bg-[#131826] px-4 py-2.5 text-xs text-[#b3bccd]">
                <Coins size={16} weight="duotone" className="text-[#f3ce7f]" />
                <span>6 divisas nativas listas para Perú, LATAM, EE. UU. y Europa</span>
              </div>
            </div>

            {/* Right 7 cols: 6 Interactive Currency Vaults (Exact 6 cells: 2x3 / 3x2) */}
            <div className="space-y-4 lg:col-span-7">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {CURRENCY_VAULTS.map((vault) => {
                  const info = CURRENCIES[vault.code];
                  const active = vault.code === selectedCurrency;
                  return (
                    <button
                      key={vault.code}
                      type="button"
                      onClick={() => setSelectedCurrency(vault.code)}
                      className={`flex flex-col items-start rounded-2xl border p-4 text-left transition-all active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f3ce7f] ${
                        active
                          ? 'border-[#d0a55c]/80 bg-[#1b2234] shadow-[0_10px_26px_rgba(0,0,0,0.45),0_0_18px_rgba(243,206,127,0.16)]'
                          : 'border-[#1e2942] bg-[#131826]/85 hover:border-[#d0a55c]/40'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between">
                        <span className="rounded-md bg-[#080b12] px-2 py-0.5 font-mono text-xs font-bold text-[#f3ce7f]">
                          {info.code}
                        </span>
                        <span className="font-mono text-xs font-semibold text-[#8893a6]">
                          {info.symbol}
                        </span>
                      </div>
                      <p className="mt-3 font-mono text-base font-bold tabular-nums text-[#f3f5fa] sm:text-lg">
                        {formatMoney(vault.available, vault.code)}
                      </p>
                      <p className="mt-0.5 text-xs text-[#8893a6]">{info.name}</p>
                    </button>
                  );
                })}
              </div>

              {/* Active Currency Inspection Strip */}
              <div className="rounded-2xl border border-[#d0a55c]/35 bg-[#131826] p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <CheckCircle size={16} weight="fill" className="text-[#4ade80]" />
                    <span className="text-xs font-semibold text-[#f3f5fa]">
                      Bóveda aislada {currentCurrencyInfo.code} ({currentCurrencyInfo.country})
                    </span>
                  </div>
                  <span className="font-mono text-xs tabular-nums text-[#f3ce7f]">
                    {currentVault.lastMovement}
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#b3bccd] sm:text-sm">
                  {currentVault.useCase}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
