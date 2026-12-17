'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Buildings,
  CalendarBlank,
  Crown,
  GearSix,
  House,
  Palette,
  Planet,
  Plus,
  ShoppingBag,
  ShoppingCart,
  Sparkle,
  User,
} from '@phosphor-icons/react';
import {
  APP_BRAND,
  UNIVERSE_WORLDS,
  type CatalogProduct,
  type UniverseWorldId,
} from '@control-gastos/core';
import { useAppStore } from '@/context/app-store';
import {
  AppLockGate,
  AuthGateView,
  CalendarTuMesView,
  FinanceWorldsView,
  QuickTransactionModal,
  ResumenView,
  UniverseWheelModal,
  WelcomeOnboardingModal,
  type SecondaryFinanceWorldId,
} from '@/components/dashboard';
import {
  WendyCatalogView,
  WendyCotySalesView,
  WendyFgMessagesCard,
  WendyFloatingToast,
  WendyLetterCeremonyModal,
} from '@/components/wendy';

export default function WebApplicationPage() {
  const {
    hydrated,
    isLoggedIn,
    state,
    setAccountMode,
    setPreferredTheme,
    reopenWendyLetter,
  } = useAppStore();

  const [activeWorld, setActiveWorld] = useState<UniverseWorldId>('resumen');
  const [universeOpen, setUniverseOpen] = useState(false);
  const [quickTxOpen, setQuickTxOpen] = useState(false);
  const [quickTxDateIso, setQuickTxDateIso] = useState<string | undefined>(undefined);
  const [preselectedQuoteProduct, setPreselectedQuoteProduct] = useState<CatalogProduct | null>(null);

  if (!hydrated) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center" style={{ backgroundColor: 'var(--app-bg)' }}>
        <div className="flex flex-col items-center gap-3">
          <img src="/assets/universe/logo_circle.png" alt="Cargando" className="h-14 w-14 animate-pulse rounded-full" />
          <span className="text-xs font-semibold tracking-wider uppercase" style={{ color: 'var(--app-accent-bright)' }}>
            Cargando universo financiero...
          </span>
        </div>
      </div>
    );
  }

  if (!isLoggedIn) {
    return (
      <>
        <WendyFloatingToast />
        <AuthGateView />
      </>
    );
  }

  const isWendy = state.profile.isWendyVip;
  const activeMode = state.profile.activeMode;

  const openAddModal = (dateIso?: string) => {
    setQuickTxDateIso(dateIso);
    setQuickTxOpen(true);
  };

  return (
    <div
      className="min-h-[100dvh] pb-24 lg:pb-8"
      style={{ backgroundColor: 'var(--app-bg)', color: 'var(--app-text)' }}
    >
      <WendyFloatingToast />
      <WendyLetterCeremonyModal />
      <AppLockGate />

      <div className="mx-auto flex max-w-[1440px] gap-6 px-3 pt-4 sm:px-6 lg:pt-6">
        {/* Desktop Claymorphism Sidebar */}
        <aside className="hidden w-72 shrink-0 flex-col justify-between rounded-3xl p-5 lg:flex clay-card h-[calc(100dvh-3rem)] sticky top-6 overflow-y-auto">
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <Link href="/" className="flex items-center gap-3">
                <img
                  src="/assets/universe/logo_circle.png"
                  alt={APP_BRAND.name}
                  className="h-10 w-10 rounded-full border"
                  style={{ borderColor: 'var(--app-border-accent)' }}
                />
                <div>
                  <div className="text-base font-extrabold tracking-tight">{APP_BRAND.name}</div>
                  <div className="text-[11px]" style={{ color: 'var(--app-text-muted)' }}>
                    by {APP_BRAND.creator}
                  </div>
                </div>
              </Link>
              {isWendy && (
                <button
                  type="button"
                  onClick={() =>
                    setPreferredTheme(
                      state.profile.preferredTheme === 'wendy_rose' ? 'original' : 'wendy_rose'
                    )
                  }
                  title="Cambiar tema exclusivo de Wendy"
                  className="rounded-full border p-2 transition hover:brightness-110"
                  style={{ borderColor: 'var(--app-border-accent)', color: 'var(--app-accent-bright)' }}
                >
                  <Palette size={17} weight="fill" />
                </button>
              )}
            </div>

            {/* Switch Personal <-> Empresa */}
            <div
              className="grid grid-cols-2 gap-1.5 rounded-2xl border p-1.5"
              style={{ borderColor: 'var(--app-border)', backgroundColor: 'var(--app-bg-secondary)' }}
            >
              <button
                type="button"
                onClick={() => setAccountMode('personal')}
                className="flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition"
                style={{
                  backgroundColor: activeMode === 'personal' ? 'var(--app-accent)' : 'transparent',
                  color: activeMode === 'personal' ? 'var(--app-accent-ink)' : 'var(--app-text-secondary)',
                }}
              >
                <User size={14} weight="bold" /> Personal
              </button>
              <button
                type="button"
                onClick={() => setAccountMode('empresa')}
                className="flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition"
                style={{
                  backgroundColor: activeMode === 'empresa' ? 'var(--app-accent)' : 'transparent',
                  color: activeMode === 'empresa' ? 'var(--app-accent-ink)' : 'var(--app-text-secondary)',
                }}
              >
                <Buildings size={14} weight="bold" /> Empresa
              </button>
            </div>

            <button
              type="button"
              onClick={() => openAddModal()}
              className="flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-extrabold shadow-lg transition hover:brightness-105"
              style={{ backgroundColor: 'var(--app-accent)', color: 'var(--app-accent-ink)' }}
            >
              <Plus size={18} weight="bold" /> Registrar Movimiento
            </button>

            {/* Exclusive Wendy VIP Navigation */}
            {isWendy && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between px-2 text-[11px] font-extrabold uppercase tracking-wider"
                  style={{ color: 'var(--app-accent-bright)' }}>
                  <span className="inline-flex items-center gap-1">
                    <Crown size={13} weight="fill" /> Exclusivo Wendy
                  </span>
                  <button type="button" onClick={reopenWendyLetter} className="hover:underline">
                    💌 Carta
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveWorld('wendy_catalogo')}
                  className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-xs font-bold transition"
                  style={{
                    backgroundColor: activeWorld === 'wendy_catalogo' ? 'var(--app-accent-soft)' : 'transparent',
                    color: activeWorld === 'wendy_catalogo' ? 'var(--app-accent-bright)' : 'var(--app-text-secondary)',
                    border: activeWorld === 'wendy_catalogo' ? '1px solid var(--app-border-accent)' : '1px solid transparent',
                  }}
                >
                  <ShoppingBag size={18} weight="duotone" />
                  Mi Catálogo con Fotos
                </button>

                <button
                  type="button"
                  onClick={() => setActiveWorld('wendy_ventas')}
                  className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-xs font-bold transition"
                  style={{
                    backgroundColor: activeWorld === 'wendy_ventas' ? 'var(--app-accent-soft)' : 'transparent',
                    color: activeWorld === 'wendy_ventas' ? 'var(--app-accent-bright)' : 'var(--app-text-secondary)',
                    border: activeWorld === 'wendy_ventas' ? '1px solid var(--app-border-accent)' : '1px solid transparent',
                  }}
                >
                  <ShoppingCart size={18} weight="duotone" />
                  Ventas · Motor Coty Ya
                </button>
              </div>
            )}

            {/* Main Worlds Navigation */}
            <nav className="space-y-1">
              <div className="px-2 pb-1 text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--app-text-muted)' }}>
                Tus Mundos
              </div>
              {[
                { id: 'resumen' as UniverseWorldId, label: 'Resumen', iconAsset: 'resumen.png' },
                { id: 'calendario' as UniverseWorldId, label: 'Tu mes (Calendario)', iconAsset: '3d-payment-deadline.png' },
                ...UNIVERSE_WORLDS.filter((w) => w.id !== 'resumen'),
              ].map((item) => {
                const selected = activeWorld === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveWorld(item.id)}
                    className="flex w-full items-center gap-3 rounded-2xl px-3 py-2 text-left text-xs font-semibold transition"
                    style={{
                      backgroundColor: selected ? 'var(--app-accent-soft)' : 'transparent',
                      color: selected ? 'var(--app-accent-bright)' : 'var(--app-text-secondary)',
                    }}
                  >
                    <img
                      src={`/assets/universe/${item.iconAsset}`}
                      alt={item.label}
                      className="h-6 w-6 object-contain"
                    />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <button
            type="button"
            onClick={() => setUniverseOpen(true)}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl border py-2.5 text-xs font-bold transition hover:brightness-110"
            style={{ borderColor: 'var(--app-border-accent)', color: 'var(--app-accent-bright)' }}
          >
            <Planet size={17} weight="duotone" /> Abrir Rueda Orbital &amp; Tonos
          </button>
        </aside>

        {/* Main Content Canvas */}
        <main className="min-w-0 flex-1 space-y-6">
          {/* Dedicated F.G Messages Banner on Resumen when Wendy is logged in */}
          {isWendy && activeWorld === 'resumen' && <WendyFgMessagesCard />}

          {activeWorld === 'resumen' && (
            <ResumenView
              onNavigateWorld={(w) => setActiveWorld(w)}
              onOpenAddTransaction={() => openAddModal()}
              onOpenUniverse={() => setUniverseOpen(true)}
            />
          )}

          {activeWorld === 'calendario' && (
            <CalendarTuMesView onOpenAddForDate={(dateIso) => openAddModal(dateIso)} />
          )}

          {activeWorld === 'wendy_catalogo' && (
            <WendyCatalogView
              onGoToQuotes={(prod) => {
                if (prod) setPreselectedQuoteProduct(prod);
                setActiveWorld('wendy_ventas');
              }}
            />
          )}

          {activeWorld === 'wendy_ventas' && (
            <WendyCotySalesView
              initialProduct={preselectedQuoteProduct}
              onClearInitialProduct={() => setPreselectedQuoteProduct(null)}
            />
          )}

          {activeWorld !== 'resumen' &&
            activeWorld !== 'calendario' &&
            activeWorld !== 'wendy_catalogo' &&
            activeWorld !== 'wendy_ventas' && (
              <FinanceWorldsView
                world={activeWorld as SecondaryFinanceWorldId}
                onBackToResumen={() => setActiveWorld('resumen')}
              />
            )}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-around border-t px-2 py-2 backdrop-blur-xl lg:hidden"
        style={{
          backgroundColor: 'rgba(13, 15, 24, 0.92)',
          borderColor: 'var(--app-border)',
        }}
      >
        <button
          type="button"
          onClick={() => setActiveWorld('resumen')}
          className="flex flex-col items-center gap-0.5 px-2 py-1 text-[11px] font-bold"
          style={{ color: activeWorld === 'resumen' ? 'var(--app-accent-bright)' : 'var(--app-text-muted)' }}
        >
          <House size={20} weight={activeWorld === 'resumen' ? 'fill' : 'regular'} />
          Resumen
        </button>

        <button
          type="button"
          onClick={() => setActiveWorld('calendario')}
          className="flex flex-col items-center gap-0.5 px-2 py-1 text-[11px] font-bold"
          style={{ color: activeWorld === 'calendario' ? 'var(--app-accent-bright)' : 'var(--app-text-muted)' }}
        >
          <CalendarBlank size={20} weight={activeWorld === 'calendario' ? 'fill' : 'regular'} />
          Tu mes
        </button>

        <button
          type="button"
          onClick={() => openAddModal()}
          className="flex h-12 w-12 -translate-y-3 items-center justify-center rounded-full shadow-xl"
          style={{ backgroundColor: 'var(--app-accent)', color: 'var(--app-accent-ink)' }}
          aria-label="Registrar movimiento"
        >
          <Plus size={24} weight="bold" />
        </button>

        {isWendy ? (
          <button
            type="button"
            onClick={() =>
              setActiveWorld(activeWorld === 'wendy_catalogo' ? 'wendy_ventas' : 'wendy_catalogo')
            }
            className="flex flex-col items-center gap-0.5 px-2 py-1 text-[11px] font-bold"
            style={{
              color:
                activeWorld === 'wendy_catalogo' || activeWorld === 'wendy_ventas'
                  ? 'var(--app-accent-bright)'
                  : 'var(--app-text-muted)',
            }}
          >
            <Sparkle size={20} weight="fill" />
            Wendy VIP
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setActiveWorld('ajustes')}
            className="flex flex-col items-center gap-0.5 px-2 py-1 text-[11px] font-bold"
            style={{ color: activeWorld === 'ajustes' ? 'var(--app-accent-bright)' : 'var(--app-text-muted)' }}
          >
            <GearSix size={20} />
            Ajustes
          </button>
        )}

        <button
          type="button"
          onClick={() => setUniverseOpen(true)}
          className="flex flex-col items-center gap-0.5 px-2 py-1 text-[11px] font-bold"
          style={{ color: 'var(--app-accent-bright)' }}
        >
          <Planet size={20} weight="duotone" />
          Universo
        </button>
      </nav>

      {/* Modals */}
      <UniverseWheelModal
        open={universeOpen}
        activeWorld={activeWorld}
        onSelectWorld={(w) => {
          setActiveWorld(w);
          setUniverseOpen(false);
        }}
        onOpenAddTransaction={() => {
          setUniverseOpen(false);
          openAddModal();
        }}
        onClose={() => setUniverseOpen(false)}
      />

      <QuickTransactionModal
        open={quickTxOpen}
        initialDateIso={quickTxDateIso}
        onClose={() => setQuickTxOpen(false)}
      />

      <WelcomeOnboardingModal />
    </div>
  );
}
