'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowUpRight, List, X } from '@phosphor-icons/react';
import { APP_BRAND } from '@control-gastos/core';

interface NavLinkItem {
  label: string;
  href: string;
}

const NAV_LINKS: readonly NavLinkItem[] = [
  { label: 'Mundos', href: '#mundos' },
  { label: 'Tonos y Registro', href: '#ia' },
  { label: 'Personal & Empresa', href: '#modo-dual' },
  { label: 'Multimoneda', href: '#multimoneda' },
  { label: 'Seguridad', href: '#seguridad' },
];

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const reduceMotion = useReducedMotion();

  return (
    <header className="sticky top-0 z-50 h-16 md:h-[72px] w-full border-b border-[#1e2942]/80 bg-[#080b12]/85 backdrop-blur-xl supports-[backdrop-filter]:bg-[#080b12]/75">
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link
          href="/"
          className="group flex shrink-0 items-center gap-3 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f3ce7f]"
        >
          <div className="relative flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-[#d0a55c]/45 bg-[#131826] shadow-[0_0_18px_rgba(243,206,127,0.18)] transition-transform duration-200 group-hover:scale-105">
            <img
              src="/assets/universe/logo_circle.png"
              alt="Logo de Cuen-tita"
              width={36}
              height={36}
              className="h-full w-full object-cover"
            />
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-lg font-bold tracking-tight text-[#f3f5fa]">
              {APP_BRAND.name}
            </span>
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full bg-[#f3ce7f] shadow-[0_0_8px_#f3ce7f]"
            />
          </div>
        </Link>

        {/* Desktop Single-Line Navigation */}
        <nav aria-label="Navegación principal" className="hidden lg:flex lg:items-center lg:gap-1 xl:gap-2">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-medium text-[#b3bccd] transition-colors duration-150 hover:bg-[#131826] hover:text-[#f3ce7f] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#d0a55c]"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Primary CTA + Mobile Hamburger */}
        <div className="flex shrink-0 items-center gap-2.5">
          <Link
            href="/app"
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-gradient-to-b from-[#f3ce7f] via-[#d0a55c] to-[#b88940] px-4 py-2 text-sm font-semibold text-[#1a1206] shadow-[0_6px_22px_rgba(208,165,92,0.32),inset_0_1px_0_rgba(255,255,255,0.45)] transition-all duration-150 hover:brightness-105 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f3ce7f] sm:px-5 sm:py-2.5"
          >
            <span>Abrir Aplicación</span>
            <ArrowUpRight size={16} weight="bold" />
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={mobileOpen ? 'Cerrar menú de navegación' : 'Abrir menú de navegación'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#1e2942] bg-[#131826] text-[#f3f5fa] transition-colors hover:border-[#d0a55c]/50 hover:text-[#f3ce7f] active:scale-[0.97] lg:hidden"
          >
            {mobileOpen ? <X size={20} weight="bold" /> : <List size={20} weight="bold" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            id="mobile-nav-drawer"
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
            animate={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            className="border-b border-[#1e2942] bg-[#0d1320]/98 px-4 pb-5 pt-3 shadow-2xl backdrop-blur-2xl lg:hidden"
          >
            <nav aria-label="Navegación móvil" className="mx-auto flex max-w-7xl flex-col gap-1">
              {NAV_LINKS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-between rounded-2xl px-4 py-3 text-base font-medium text-[#f3f5fa] transition-colors hover:bg-[#1b2234] hover:text-[#f3ce7f]"
                >
                  <span>{item.label}</span>
                  <ArrowUpRight size={16} className="text-[#d0a55c]" />
                </a>
              ))}
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
