'use client';

import Link from 'next/link';
import {
  ArrowRight,
  DeviceMobile,
  Desktop,
  Fingerprint,
  LockKey,
  QrCode,
  ShieldCheck,
  Sparkle,
} from '@phosphor-icons/react';
import { APP_BRAND } from '@control-gastos/core';

export function SecurityFooterSection() {
  return (
    <>
      <section id="seguridad" className="relative border-t border-[#1e2942]/80 py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#d0a55c]/35 bg-[#d0a55c]/10 px-4 py-1.5 text-xs font-semibold tracking-wider text-[#f3ce7f] uppercase">
              <ShieldCheck size={15} weight="fill" /> 100% Local · Privado · En tu celular
            </span>
            <h2 className="mt-5 text-3xl font-bold tracking-tight text-[#f3f5fa] sm:text-5xl">
              Tus datos viven solo en tu teléfono, protegidos con Face ID, Huella y Patrón.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[#b3bccd] sm:text-lg">
              Sin servidores externos, sin suscripciones ni nube obligatoria. Cada persona guarda sus finanzas directamente en su propio iPhone, Android o navegador con respaldo local exportable.
            </p>
          </div>

          <div className="mt-14 grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="rounded-3xl border border-[#1e2942] bg-[#0d1320]/90 p-7 shadow-xl">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#d0a55c]/35 bg-[#d0a55c]/12 text-[#f3ce7f]">
                <Fingerprint size={24} weight="duotone" />
              </div>
              <h3 className="mt-5 text-lg font-bold text-[#f3f5fa]">Face ID, Huella y Patrón 3×3</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#b3bccd]">
                Bloqueo biométrico nativo en iPhone (Face ID / Touch ID) y Android (Huella), más patrón secreto 3×3 resguardado en Keychain y Keystore.
              </p>
            </div>

            <div className="rounded-3xl border border-[#1e2942] bg-[#0d1320]/90 p-7 shadow-xl">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#4ade80]/35 bg-[#4ade80]/12 text-[#4ade80]">
                <DeviceMobile size={24} weight="duotone" />
              </div>
              <h3 className="mt-5 text-lg font-bold text-[#f3f5fa]">100% Offline en cada celular</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#b3bccd]">
                Funciona incluso sin internet. Todo se almacena en el dispositivo de cada usuario con opción de exportar y restaurar copia de seguridad JSON.
              </p>
            </div>

            <div className="rounded-3xl border border-[#1e2942] bg-[#0d1320]/90 p-7 shadow-xl">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#5bd6f0]/35 bg-[#5bd6f0]/12 text-[#5bd6f0]">
                <LockKey size={24} weight="duotone" />
              </div>
              <h3 className="mt-5 text-lg font-bold text-[#f3f5fa]">Instalación segura en iPhone</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#b3bccd]">
                Configurada con estándares de Apple (`NSFaceIDUsageDescription`, `ITSAppUsesNonExemptEncryption: false`) lista para Expo Go, TestFlight y App Store.
              </p>
            </div>
          </div>

          <div className="relative mt-16 overflow-hidden rounded-[2rem] border border-[#d0a55c]/45 bg-gradient-to-br from-[#161c2e] via-[#0f1422] to-[#1a1408] p-8 sm:p-12 shadow-[0_24px_80px_rgba(0,0,0,0.65)]">
            <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
              <div className="lg:col-span-8">
                <div className="inline-flex items-center gap-2 rounded-full bg-[#d0a55c]/15 px-3.5 py-1 text-xs font-semibold text-[#f3ce7f]">
                  <Sparkle size={14} weight="fill" /> Empieza hoy · Sin tarjetas ni servidores
                </div>
                <h3 className="mt-4 text-3xl font-bold tracking-tight text-[#f3f5fa] sm:text-4xl">
                  Pon tus finanzas personales y tu negocio en órbita ahora mismo.
                </h3>
                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#b3bccd] sm:text-base">
                  Prueba la versión web ahora mismo o instala la app nativa en tu iPhone o Android con Face ID, huella y patrón incluidos.
                </p>
                <div className="mt-7 flex flex-wrap items-center gap-4">
                  <Link
                    href="/app"
                    className="inline-flex items-center gap-2.5 rounded-full bg-gradient-to-r from-[#d0a55c] to-[#f3ce7f] px-7 py-3.5 text-sm font-bold text-[#1a1206] shadow-[0_0_28px_rgba(243,206,127,0.3)] transition hover:brightness-105"
                  >
                    <Desktop size={18} weight="bold" />
                    Abrir Aplicación Web
                    <ArrowRight size={16} weight="bold" />
                  </Link>
                  <div className="inline-flex items-center gap-2.5 rounded-full border border-[#1e2942] bg-[#080b12]/80 px-5 py-3.5 text-xs font-semibold text-[#b3bccd]">
                    <QrCode size={18} className="text-[#f3ce7f]" />
                    <span>App Nativa iOS &amp; Android (`apps/mobile`)</span>
                  </div>
                </div>
              </div>

              <div className="flex justify-center lg:col-span-4">
                <img
                  src="/assets/universe/proyeccion.png"
                  alt="Cohete Proyección Financiera"
                  className="h-44 w-44 object-contain drop-shadow-[0_18px_36px_rgba(243,206,127,0.28)]"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-[#1e2942]/80 bg-[#06080e] py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 text-xs text-[#8893a6] sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <img
              src="/assets/universe/logo_circle.png"
              alt={APP_BRAND.name}
              className="h-7 w-7 rounded-full border border-[#d0a55c]/40"
            />
            <span className="font-semibold text-[#f3f5fa]">
              {APP_BRAND.name} · {APP_BRAND.tagline}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <a href="#mundos" className="hover:text-[#f3ce7f]">Mundos</a>
            <a href="#ia" className="hover:text-[#f3ce7f]">Registro</a>
            <a href="#multimoneda" className="hover:text-[#f3ce7f]">Multimoneda</a>
            <Link href="/app" className="font-semibold text-[#f3ce7f] hover:underline">
              Entrar a la App
            </Link>
          </div>

          <div>
            Diseñado y desarrollado por <strong className="text-[#f3ce7f]">{APP_BRAND.creator}</strong> · v{APP_BRAND.version}
          </div>
        </div>
      </footer>
    </>
  );
}
