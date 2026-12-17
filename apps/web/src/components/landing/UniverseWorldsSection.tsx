'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowUpRight,
  CalendarBlank,
  CheckCircle,
  Compass,
  Sparkle,
} from '@phosphor-icons/react';
import type { UniverseWorldId } from '@control-gastos/core';

interface WorldKpiMetric {
  label: string;
  value: string;
  tone: 'neutral' | 'positive' | 'negative' | 'gold';
}

interface WorldActivityLine {
  title: string;
  meta: string;
  amount: string;
  tone: 'neutral' | 'positive' | 'negative' | 'gold';
}

interface ShowcaseWorldItem {
  id: UniverseWorldId;
  name: string;
  tagline: string;
  iconAsset: string;
  orbitTag: string;
  primaryKpiLabel: string;
  primaryKpiValue: string;
  summary: string;
  metrics: readonly [WorldKpiMetric, WorldKpiMetric, WorldKpiMetric];
  liveRows: readonly [WorldActivityLine, WorldActivityLine, WorldActivityLine];
}

const ORBITAL_WORLDS: readonly ShowcaseWorldItem[] = [
  {
    id: 'resumen',
    name: 'Resumen',
    tagline: 'Lo que entra, sale y te queda hoy',
    iconAsset: 'resumen.png',
    orbitTag: 'Órbita Central · Caja en vivo',
    primaryKpiLabel: 'Disponible Neto PEN',
    primaryKpiValue: 'S/ 2,981.00',
    summary:
      'Vista inmediata de tus ingresos, gastos y saldo real separado por moneda y por modo Personal o Empresa.',
    metrics: [
      { label: 'Ingresos del mes', value: '+S/ 4,200.00', tone: 'positive' },
      { label: 'Gastos acumulados', value: '-S/ 1,219.00', tone: 'negative' },
      { label: 'Bóveda paralela USD', value: '$ 120.00', tone: 'gold' },
    ],
    liveRows: [
      { title: 'Sueldo & Honorarios', meta: '01 dic · Ingreso fijo', amount: '+S/ 4,200.00', tone: 'positive' },
      { title: 'Villa Chicken · Yape IA', meta: 'Hoy 13:20 · Alimentación', amount: '-S/ 24.50', tone: 'negative' },
      { title: 'Recibo Luz del Sur', meta: '05 dic · Escáner Gemini', amount: '-S/ 86.40', tone: 'negative' },
    ],
  },
  {
    id: 'como_vas',
    name: 'Cómo vas',
    tagline: 'Presupuestos frente al mes anterior',
    iconAsset: 'como-vas.png',
    orbitTag: 'Control de Ritmo · Semáforo',
    primaryKpiLabel: 'Margen de Presupuesto Libre',
    primaryKpiValue: 'S/ 1,481.00',
    summary:
      'Compara tu velocidad de gasto diario frente a tus topes por categoría antes de pasarte a mitad de mes.',
    metrics: [
      { label: 'Tope mensual definido', value: 'S/ 2,700.00', tone: 'neutral' },
      { label: 'Ejecutado a la fecha', value: 'S/ 1,219.00', tone: 'gold' },
      { label: 'Variación vs. mes previo', value: '-14.2% gasto', tone: 'positive' },
    ],
    liveRows: [
      { title: 'Alimentación', meta: 'Tope S/ 900.00 · En rango saludable', amount: 'S/ 412.50', tone: 'positive' },
      { title: 'Transporte & Movilidad', meta: 'Tope S/ 400.00 · Deducible', amount: 'S/ 168.00', tone: 'neutral' },
      { title: 'Compras & Retail', meta: 'Tope S/ 500.00 · Atención fin de semana', amount: 'S/ 390.00', tone: 'gold' },
    ],
  },
  {
    id: 'calendario',
    name: 'Calendario Tu Mes',
    tagline: 'Mapa diario de cargos e ingresos',
    iconAsset: '3d-payment-deadline.png',
    orbitTag: 'Cronología Diaria · Vista 30 días',
    primaryKpiLabel: 'Días con Gasto Hormiga Cero',
    primaryKpiValue: '11 días',
    summary:
      'Inspecciona cada día del calendario para detectar picos de fin de semana, cobros programados y días limpios.',
    metrics: [
      { label: 'Promedio diario real', value: 'S/ 54.80', tone: 'neutral' },
      { label: 'Día de menor gasto', value: 'Martes · S/ 0.00', tone: 'positive' },
      { label: 'Próximo cargo agendado', value: 'Día 15 · Fibra', tone: 'gold' },
    ],
    liveRows: [
      { title: 'Martes 08 · Día limpio', meta: 'Sin salidas no planificadas', amount: 'S/ 0.00', tone: 'positive' },
      { title: 'Miércoles 09 · 2 movimientos', meta: 'Uber S/ 14.00 + Almuerzo S/ 24.50', amount: '-S/ 38.50', tone: 'negative' },
      { title: 'Martes 15 · Recordatorio', meta: 'Internet Fibra + Plan Móvil', amount: 'S/ 119.00', tone: 'gold' },
    ],
  },
  {
    id: 'fijos',
    name: 'Fijos del mes',
    tagline: 'Alquiler, luz, internet y suscripciones',
    iconAsset: 'fijos.png',
    orbitTag: 'Compromisos Recurrentes',
    primaryKpiLabel: 'Total Comprometido Mensual',
    primaryKpiValue: 'S/ 1,113.90',
    summary:
      'Separa tus pagos obligatorios del dinero libre para que nunca uses por error el monto del alquiler o servicios.',
    metrics: [
      { label: 'Fijos Personales', value: 'S/ 163.90', tone: 'neutral' },
      { label: 'Fijos Modo Empresa', value: 'S/ 950.00', tone: 'gold' },
      { label: 'Pagados este mes', value: '2 de 3 al día', tone: 'positive' },
    ],
    liveRows: [
      { title: 'Internet Fibra + Plan Móvil', meta: 'Vence día 15 · Recordatorio activo', amount: 'S/ 119.00', tone: 'gold' },
      { title: 'Streaming & Cloud Backup', meta: 'Vence día 20 · Débito controlado', amount: 'S/ 44.90', tone: 'neutral' },
      { title: 'Alquiler Local Comercial', meta: 'Vence día 28 · Modo Empresa', amount: 'S/ 950.00', tone: 'gold' },
    ],
  },
  {
    id: 'ahorro',
    name: 'Ahorro',
    tagline: 'Tus metas y alcancías con abonos',
    iconAsset: 'ahorro.png',
    orbitTag: 'Bóvedas de Propósito',
    primaryKpiLabel: 'Capital Acumulado en Metas',
    primaryKpiValue: 'S/ 5,580.00',
    summary:
      'Crea alcancías para viajes, fondo de emergencia o capital de trabajo con registro histórico de cada cuota.',
    metrics: [
      { label: 'Fondo Libertad & Viaje', value: 'S/ 2,380 / 3,500', tone: 'positive' },
      { label: 'Capital de Expansión', value: 'S/ 3,200 / 8,000', tone: 'gold' },
      { label: 'Último aporte registrado', value: '+S/ 880.00', tone: 'positive' },
    ],
    liveRows: [
      { title: 'Aporte mensual automático', meta: 'Fondo de Libertad & Viaje', amount: '+S/ 880.00', tone: 'positive' },
      { title: 'Ahorro base inicial', meta: 'Reserva intocable PEN', amount: '+S/ 1,500.00', tone: 'positive' },
      { title: 'Reserva Expansión Negocio', meta: 'Meta Modo Empresa · Stock Q1', amount: 'S/ 3,200.00', tone: 'gold' },
    ],
  },
  {
    id: 'cobros',
    name: 'Cobros',
    tagline: 'Quién te debe, abonos y saldos',
    iconAsset: 'cobrar.png',
    orbitTag: 'Cuentas por Cobrar',
    primaryKpiLabel: 'Saldo Pendiente por Recuperar',
    primaryKpiValue: 'S/ 430.00',
    summary:
      'Registra préstamos personales o adelantos de clientes con seguimiento de pagos parciales hasta liquidar.',
    metrics: [
      { label: 'Total facturado / prestado', value: 'S/ 630.00', tone: 'neutral' },
      { label: 'Abonos ya recibidos', value: '+S/ 200.00', tone: 'positive' },
      { label: 'Deudores activos', value: '2 cuentas', tone: 'gold' },
    ],
    liveRows: [
      { title: 'Carlos Mendoza', meta: 'Préstamo compartido · Pendiente', amount: 'S/ 150.00', tone: 'gold' },
      { title: 'Cliente Pedido Especial', meta: 'Abonó S/ 200 de S/ 480 · Modo Empresa', amount: 'S/ 280.00', tone: 'positive' },
      { title: 'Liquidación inmediata', meta: 'Pasa a tu saldo disponible en 1 clic', amount: '100% trazable', tone: 'neutral' },
    ],
  },
  {
    id: 'proyeccion',
    name: 'Proyección',
    tagline: 'Cuánto te sobrará a fin de mes',
    iconAsset: 'proyeccion.png',
    orbitTag: 'Radar de Cierre Mensual',
    primaryKpiLabel: 'Cierre Estimado al Día 30',
    primaryKpiValue: 'S/ 2,140.00',
    summary:
      'Cruza tu saldo disponible actual con los pagos fijos pendientes y tu ritmo diario para anticipar tu cierre.',
    metrics: [
      { label: 'Fijos aún por descontar', value: '-S/ 163.90', tone: 'negative' },
      { label: 'Gasto variable estimado', value: '-S/ 677.10', tone: 'neutral' },
      { label: 'Capacidad de ahorro extra', value: '+S/ 640.00', tone: 'positive' },
    ],
    liveRows: [
      { title: 'Escenario Conservador', meta: 'Manteniendo tope diario S/ 45.00', amount: 'S/ 2,140.00', tone: 'positive' },
      { title: 'Escenario Disciplinado', meta: 'Reduciendo delivery de viernes', amount: 'S/ 2,410.00', tone: 'gold' },
      { title: 'Cobertura de Fijos', meta: '100% cubiertos antes del día 20', amount: 'Blindado', tone: 'positive' },
    ],
  },
  {
    id: 'analitica',
    name: 'Analítica',
    tagline: 'En qué comercios y días gastas más',
    iconAsset: 'analisis.png',
    orbitTag: 'Radiografía por Categoría',
    primaryKpiLabel: 'Categoría Principal del Mes',
    primaryKpiValue: '33.8% Comida',
    summary:
      'Desglose exacto por categoría, comercio recurrente y gastos deducibles de impuestos para tu negocio.',
    metrics: [
      { label: 'Ticket promedio compra', value: 'S/ 36.90', tone: 'neutral' },
      { label: 'Gastos con IGV deducible', value: 'S/ 506.40', tone: 'gold' },
      { label: 'Lecturas vía IA Gemini', value: '74% del total', tone: 'positive' },
    ],
    liveRows: [
      { title: 'Alimentación & Restaurantes', meta: '14 registros · Mayoría vía Yape', amount: 'S/ 412.50', tone: 'gold' },
      { title: 'Mercadería / Insumos', meta: 'Modo Empresa · Con factura RUC', amount: 'S/ 420.00', tone: 'positive' },
      { title: 'Servicios & Conectividad', meta: 'Luz, fibra y telefonía', amount: 'S/ 205.40', tone: 'neutral' },
    ],
  },
  {
    id: 'ranking',
    name: 'Ranking',
    tagline: 'Tu racha diaria y liga de constancia',
    iconAsset: 'trofeo-3d.png',
    orbitTag: 'Constancia & Hábito Financiero',
    primaryKpiLabel: 'Racha Activa sin Fallar',
    primaryKpiValue: '15 días · #3',
    summary:
      'Convierte el orden financiero en un hábito ligero: suma puntos registrando tus movimientos o cerrando días cero.',
    metrics: [
      { label: 'Posición actual', value: 'Top #3 Liga Oro', tone: 'gold' },
      { label: 'Puntaje acumulado', value: '230 pts', tone: 'positive' },
      { label: 'Tiempo medio por registro', value: '2.4 segundos', tone: 'neutral' },
    ],
    liveRows: [
      { title: 'Bono Racha de 15 Días', meta: 'Constancia ininterrumpida en diciembre', amount: '+50 pts', tone: 'gold' },
      { title: 'Escaneo IA Instantáneo', meta: 'Boleta registrada al momento de compra', amount: '+15 pts', tone: 'positive' },
      { title: 'Meta de Ahorro Cumplida', meta: 'Cuota mensual depositada a tiempo', amount: '+30 pts', tone: 'positive' },
    ],
  },
  {
    id: 'duo',
    name: 'Dúo',
    tagline: 'Gastos compartidos en pareja o socio',
    iconAsset: 'duo.png',
    orbitTag: 'Órbita Compartida · Código ORBITA-772',
    primaryKpiLabel: 'Fondo Común Mensual',
    primaryKpiValue: 'S/ 1,800.00',
    summary:
      'Sincroniza gastos de casa, viajes o sociedad comercial definiendo división 50/50 o proporción personalizada.',
    metrics: [
      { label: 'Proporción configurada', value: '50% / 50%', tone: 'gold' },
      { label: 'Aportado este mes', value: 'S/ 1,120.00', tone: 'positive' },
      { label: 'Balance entre ambos', value: 'A mano · S/ 0', tone: 'neutral' },
    ],
    liveRows: [
      { title: 'Compras Supermercado Casa', meta: 'Pagado por ti · División 50/50', amount: 'S/ 240.00', tone: 'neutral' },
      { title: 'Internet & Servicios Hogar', meta: 'Pagado por tu pareja · División 50/50', amount: 'S/ 240.00', tone: 'positive' },
      { title: 'Privacidad garantizada', meta: 'Solo se comparte lo que marcas como Dúo', amount: 'Aislado', tone: 'gold' },
    ],
  },
];

function toneColorClass(tone: WorldKpiMetric['tone']): string {
  if (tone === 'positive') return 'text-[#4ade80]';
  if (tone === 'negative') return 'text-[#f87171]';
  if (tone === 'gold') return 'text-[#f3ce7f]';
  return 'text-[#f3f5fa]';
}

export function UniverseWorldsSection() {
  const [selectedId, setSelectedId] = useState<UniverseWorldId>('resumen');
  const reduceMotion = useReducedMotion();

  const activeWorld =
    ORBITAL_WORLDS.find((world) => world.id === selectedId) ?? ORBITAL_WORLDS[0];

  return (
    <section
      id="mundos"
      aria-labelledby="mundos-heading"
      className="relative scroll-mt-20 border-t border-[#1e2942]/80 bg-[#080b12] py-20 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Stacked Header (Zero split-header, zero redundant uppercase eyebrow) */}
        <div className="max-w-2xl">
          <h2
            id="mundos-heading"
            className="text-3xl font-bold tracking-tight text-[#f3f5fa] sm:text-5xl leading-[1.08]"
          >
            Diez mundos orbitales para cada decisión de tu plata.
          </h2>
          <p className="mt-4 text-base leading-relaxed text-[#b3bccd] sm:text-lg">
            Toca cualquier planeta del ecosistema Cuen-tita para explorar sus indicadores en tiempo real. Sin hojas de cálculo ni menús escondidos.
          </p>
        </div>

        {/* 10 Orbital Worlds Selector Grid (Exact 10 cells: 2x5 on mobile, 5x2 on sm+) */}
        <div
          role="tablist"
          aria-label="Selector de los 10 mundos de Cuen-tita"
          className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-5 lg:gap-3.5"
        >
          {ORBITAL_WORLDS.map((world) => {
            const isSelected = world.id === activeWorld.id;
            return (
              <button
                key={world.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                aria-controls={`world-panel-${world.id}`}
                onClick={() => setSelectedId(world.id)}
                className={`group relative flex flex-col items-start rounded-2xl border p-3.5 text-left transition-all duration-150 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f3ce7f] ${
                  isSelected
                    ? 'border-[#d0a55c]/70 bg-[#1b2234] shadow-[0_12px_28px_rgba(0,0,0,0.45),0_0_20px_rgba(243,206,127,0.16)]'
                    : 'border-[#1e2942] bg-[#131826]/80 hover:border-[#d0a55c]/35 hover:bg-[#131826]'
                }`}
              >
                {isSelected && !reduceMotion && (
                  <motion.div
                    layoutId="active-orbital-world-ring"
                    transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                    className="pointer-events-none absolute inset-0 rounded-2xl border border-[#f3ce7f]/65"
                  />
                )}
                <div className="flex w-full items-center justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0d1320]/90 p-1.5 transition-transform duration-200 group-hover:scale-105">
                    <img
                      src={`/assets/universe/${world.iconAsset}`}
                      alt={world.name}
                      width={36}
                      height={36}
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <span
                    aria-hidden="true"
                    className={`h-2 w-2 rounded-full transition-colors ${
                      isSelected
                        ? 'bg-[#f3ce7f] shadow-[0_0_8px_#f3ce7f]'
                        : 'bg-[#1e2942] group-hover:bg-[#d0a55c]/50'
                    }`}
                  />
                </div>
                <p
                  className={`mt-3 text-sm font-semibold ${
                    isSelected ? 'text-[#f3ce7f]' : 'text-[#f3f5fa]'
                  }`}
                >
                  {world.name}
                </p>
                <p className="mt-0.5 line-clamp-1 text-xs text-[#8893a6]">
                  {world.tagline}
                </p>
              </button>
            );
          })}
        </div>

        {/* Live Dynamic KPI Inspection Cockpit */}
        <div className="mt-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeWorld.id}
              id={`world-panel-${activeWorld.id}`}
              role="tabpanel"
              initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? { opacity: 1 } : { opacity: 0, y: -8 }}
              transition={{ type: 'spring', stiffness: 260, damping: 26 }}
              className="clay-card-accent relative overflow-hidden rounded-3xl p-6 sm:p-8"
            >
              {/* Warm golden radial highlight */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -left-20 -top-24 h-64 w-64 rounded-full bg-[#d0a55c]/14 blur-3xl"
              />

              <div className="relative z-10 grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
                {/* Left 5 cols: 3D Planet Artwork + Primary Dynamic KPI */}
                <div className="flex flex-col justify-between space-y-6 lg:col-span-5">
                  <div className="inline-flex w-fit items-center gap-2 rounded-full border border-[#d0a55c]/35 bg-[#0d1320] px-3 py-1 text-xs font-medium text-[#f3ce7f]">
                    <Compass size={14} weight="duotone" />
                    <span>{activeWorld.orbitTag}</span>
                  </div>

                  <div className="flex items-center gap-5">
                    <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl border border-[#d0a55c]/40 bg-[#0d1320] p-3 shadow-[0_12px_28px_rgba(0,0,0,0.45)] sm:h-24 sm:w-24">
                      <img
                        src={`/assets/universe/${activeWorld.iconAsset}`}
                        alt={`Ilustración 3D de ${activeWorld.name}`}
                        width={80}
                        height={80}
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <div>
                      <p className="text-xs font-medium text-[#8893a6]">
                        {activeWorld.primaryKpiLabel}
                      </p>
                      <p className="mt-1 font-mono text-2xl font-bold tracking-tight tabular-nums text-[#f3f5fa] sm:text-3xl">
                        {activeWorld.primaryKpiValue}
                      </p>
                      <p className="mt-1 text-sm font-medium text-[#f3ce7f]">
                        Mundo {activeWorld.name}
                      </p>
                    </div>
                  </div>

                  <p className="text-sm leading-relaxed text-[#b3bccd] sm:text-base">
                    {activeWorld.summary}
                  </p>

                  <div>
                    <Link
                      href="/app"
                      className="inline-flex items-center gap-2 rounded-full border border-[#d0a55c]/50 bg-[#0d1320] px-5 py-2.5 text-sm font-semibold text-[#f3ce7f] transition-all hover:border-[#f3ce7f] hover:bg-[#131826] active:scale-[0.98]"
                    >
                      <span>Abrir {activeWorld.name} en la App</span>
                      <ArrowUpRight size={16} weight="bold" />
                    </Link>
                  </div>
                </div>

                {/* Right 7 cols: 3 KPI Tiles + 3 Live Ledger Entries */}
                <div className="space-y-4 lg:col-span-7">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {activeWorld.metrics.map((metric) => (
                      <div
                        key={metric.label}
                        className="rounded-2xl border border-[#1e2942] bg-[#0d1320]/95 p-4"
                      >
                        <p className="text-xs text-[#8893a6]">{metric.label}</p>
                        <p
                          className={`mt-1.5 font-mono text-base font-bold tabular-nums sm:text-lg ${toneColorClass(
                            metric.tone
                          )}`}
                        >
                          {metric.value}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="rounded-2xl border border-[#1e2942] bg-[#0d1320]/90 p-4 sm:p-5">
                    <div className="mb-3 flex items-center justify-between text-xs text-[#8893a6]">
                      <span className="inline-flex items-center gap-1.5 font-medium text-[#b3bccd]">
                        <CalendarBlank size={14} className="text-[#d0a55c]" />
                        Lectura en vivo del mundo seleccionado
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono text-[#f3ce7f]">
                        <Sparkle size={12} weight="fill" /> Tiempo real
                      </span>
                    </div>

                    <div className="space-y-2.5">
                      {activeWorld.liveRows.map((row) => (
                        <div
                          key={row.title}
                          className="flex items-center justify-between gap-3 rounded-xl border border-[#1e2942]/80 bg-[#131826]/90 px-3.5 py-2.5"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <CheckCircle
                              size={16}
                              weight="fill"
                              className="shrink-0 text-[#d0a55c]"
                            />
                            <div className="min-w-0">
                              <p className="truncate text-xs font-semibold text-[#f3f5fa] sm:text-sm">
                                {row.title}
                              </p>
                              <p className="truncate text-[11px] text-[#8893a6]">
                                {row.meta}
                              </p>
                            </div>
                          </div>
                          <span
                            className={`shrink-0 font-mono text-xs font-semibold tabular-nums sm:text-sm ${toneColorClass(
                              row.tone
                            )}`}
                          >
                            {row.amount}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
