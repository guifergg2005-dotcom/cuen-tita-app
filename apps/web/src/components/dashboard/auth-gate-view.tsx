'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  EnvelopeSimple,
  Key,
  Phone,
  ShieldCheck,
  Sparkle,
  UploadSimple,
  User,
  WarningCircle,
} from '@phosphor-icons/react';
import { APP_BRAND } from '@control-gastos/core';
import { useAppStore } from '@/context/app-store';

export function AuthGateView() {
  const { registerOrLoginUser, importLocalBackup, cloudConnected } = useAppStore();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [accessPin, setAccessPin] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleImportExistingAccount = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    try {
      const text = await file.text();
      importLocalBackup(text);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'No pudimos leer el archivo de respaldo. Verifica que sea un .json de Cuen-tita.'
      );
    } finally {
      e.target.value = '';
    }
  };

  const handleManualSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanName = name.trim();
    const digitsOnly = phone.replace(/\D+/g, '');

    if (cleanName.length < 2) {
      setErrorMsg('Por favor ingresa tu nombre completo para personalizar tu espacio.');
      return;
    }

    if (digitsOnly.length < 9) {
      setErrorMsg('Ingresa un número de celular válido (mínimo 9 dígitos).');
      return;
    }

    setSubmitting(true);
    try {
      await registerOrLoginUser({
        name: cleanName,
        phone: digitsOnly,
        email: email.trim() || undefined,
        accessPin: accessPin.trim() || undefined,
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'No pudimos iniciar tu sesión en este momento. Inténtalo de nuevo.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="relative min-h-screen w-full flex flex-col items-center justify-center px-4 py-10 overflow-hidden"
      style={{ backgroundColor: 'var(--app-bg)', color: 'var(--app-text)' }}
    >
      {/* Ambient cosmic glow rings */}
      <div
        className="pointer-events-none absolute -top-36 left-1/2 -translate-x-1/2 h-[440px] w-[440px] rounded-full blur-3xl opacity-50"
        style={{ background: 'radial-gradient(circle, var(--app-accent-soft), transparent 70%)' }}
      />
      <div
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[540px] w-[540px] rounded-full border border-dashed opacity-20"
        style={{ borderColor: 'var(--app-border-accent)' }}
      />

      <div className="relative z-10 w-full max-w-md">
        <div className="mb-5 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium transition-transform hover:scale-[1.02]"
            style={{
              backgroundColor: 'var(--app-surface)',
              border: '1px solid var(--app-border)',
              color: 'var(--app-text-secondary)',
            }}
          >
            <ArrowLeft size={14} weight="bold" />
            Volver al inicio
          </Link>

          <span
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold"
            style={{
              backgroundColor: 'var(--app-accent-soft)',
              border: '1px solid var(--app-border-accent)',
              color: 'var(--app-accent-bright)',
            }}
          >
            <Sparkle size={12} weight="fill" />
            {cloudConnected ? 'Sincronizado iPhone · Android · Web' : 'Privado en tu dispositivo'}
          </span>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 18, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
          className="clay-card-accent rounded-3xl p-6 sm:p-8"
        >
          {/* Logo Header */}
          <div className="flex flex-col items-center text-center mb-6">
            <motion.div
              animate={{ y: [0, -5, 0] }}
              transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
              className="relative mb-3.5 flex h-20 w-20 items-center justify-center rounded-full p-1.5"
              style={{
                backgroundColor: 'var(--app-accent-soft)',
                border: '1px solid var(--app-border-accent)',
              }}
            >
              <img
                src="/assets/universe/logo_circle.png"
                alt={APP_BRAND.name}
                className="h-full w-full rounded-full object-contain"
                draggable={false}
              />
            </motion.div>

            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Bienvenido a{' '}
              <span style={{ color: 'var(--app-accent-bright)' }}>{APP_BRAND.name}</span>
            </h1>
            <p
              className="mt-1.5 text-sm leading-relaxed"
              style={{ color: 'var(--app-text-secondary)' }}
            >
              Controla tus finanzas en modo <strong>Personal</strong> y <strong>Empresa</strong> sin
              mezclar monedas.
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleManualSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="auth-name"
                className="block text-xs font-semibold uppercase tracking-wider mb-1.5"
                style={{ color: 'var(--app-text-secondary)' }}
              >
                Nombre y Apellido <span style={{ color: 'var(--app-accent)' }}>*</span>
              </label>
              <div className="relative">
                <span
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2"
                  style={{ color: 'var(--app-text-muted)' }}
                >
                  <User size={18} weight="duotone" />
                </span>
                <input
                  id="auth-name"
                  type="text"
                  required
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ej: Wendy Guerrero Calva"
                  className="w-full rounded-2xl pl-10 pr-4 py-3 text-sm font-medium outline-none transition-all"
                  style={{
                    backgroundColor: 'var(--app-bg-secondary)',
                    border: '1px solid var(--app-border)',
                    color: 'var(--app-text)',
                  }}
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="auth-phone"
                className="block text-xs font-semibold uppercase tracking-wider mb-1.5"
                style={{ color: 'var(--app-text-secondary)' }}
              >
                Número de celular <span style={{ color: 'var(--app-accent)' }}>*</span>
              </label>
              <div className="relative">
                <span
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2"
                  style={{ color: 'var(--app-text-muted)' }}
                >
                  <Phone size={18} weight="duotone" />
                </span>
                <input
                  id="auth-phone"
                  type="tel"
                  required
                  inputMode="tel"
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Ej: 987 654 321 (9 dígitos)"
                  className="w-full rounded-2xl pl-10 pr-4 py-3 text-sm font-medium tabular-nums outline-none transition-all"
                  style={{
                    backgroundColor: 'var(--app-bg-secondary)',
                    border: '1px solid var(--app-border)',
                    color: 'var(--app-text)',
                  }}
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="auth-email"
                className="block text-xs font-semibold uppercase tracking-wider mb-1.5"
                style={{ color: 'var(--app-text-secondary)' }}
              >
                Correo electrónico (Gmail o personal){' '}
                <span style={{ color: 'var(--app-accent)' }}>*</span>
              </label>
              <div className="relative">
                <span
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2"
                  style={{ color: 'var(--app-text-muted)' }}
                >
                  <EnvelopeSimple size={18} weight="duotone" />
                </span>
                <input
                  id="auth-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tu.correo@gmail.com"
                  className="w-full rounded-2xl pl-10 pr-4 py-3 text-sm font-medium outline-none transition-all"
                  style={{
                    backgroundColor: 'var(--app-bg-secondary)',
                    border: '1px solid var(--app-border)',
                    color: 'var(--app-text)',
                  }}
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="auth-pin"
                className="block text-xs font-semibold uppercase tracking-wider mb-1.5"
                style={{ color: 'var(--app-text-secondary)' }}
              >
                Clave de cuenta{' '}
                <span className="font-normal lowercase" style={{ color: 'var(--app-text-muted)' }}>
                  (para entrar con la misma cuenta en iPhone, Android y Web)
                </span>
              </label>
              <div className="relative">
                <span
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2"
                  style={{ color: 'var(--app-text-muted)' }}
                >
                  <Key size={18} weight="duotone" />
                </span>
                <input
                  id="auth-pin"
                  type="password"
                  autoComplete="current-password"
                  value={accessPin}
                  onChange={(e) => setAccessPin(e.target.value)}
                  placeholder="Ej: 4 a 12 caracteres (opcional)"
                  className="w-full rounded-2xl pl-10 pr-4 py-3 text-sm font-medium outline-none transition-all"
                  style={{
                    backgroundColor: 'var(--app-bg-secondary)',
                    border: '1px solid var(--app-border)',
                    color: 'var(--app-text)',
                  }}
                />
              </div>
            </div>

            {errorMsg && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-start gap-2.5 rounded-2xl p-3.5 text-xs leading-relaxed"
                style={{
                  backgroundColor: 'rgba(248, 113, 113, 0.12)',
                  border: '1px solid rgba(248, 113, 113, 0.35)',
                  color: 'var(--app-negative)',
                }}
              >
                <WarningCircle size={18} weight="fill" className="shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </motion.div>
            )}

            <motion.button
              whileTap={{ scale: 0.98 }}
              type="submit"
              disabled={submitting}
              className="w-full rounded-2xl py-3.5 px-5 text-sm font-extrabold tracking-wide shadow-lg transition-opacity disabled:opacity-60 cursor-pointer"
              style={{
                background: 'linear-gradient(135deg, var(--app-accent-bright), var(--app-accent))',
                color: 'var(--app-accent-ink)',
              }}
            >
              {submitting ? 'Preparando tu universo...' : 'Entrar a mi universo ✨'}
            </motion.button>

            <button
              type="button"
              onClick={() => {
                const gEmail = window.prompt(
                  'Ingresa tu correo de Google (@gmail.com) para vincular tu cuenta:'
                );
                if (!gEmail || !gEmail.includes('@')) return;
                setEmail(gEmail.trim());
                if (!name.trim()) {
                  const guessed = gEmail
                    .split('@')[0]
                    .replace(/[._-]+/g, ' ')
                    .replace(/\b\w/g, (c) => c.toUpperCase());
                  setName(guessed);
                }
                const phoneEl = document.getElementById('auth-phone');
                phoneEl?.focus();
              }}
              className="w-full flex items-center justify-center gap-2.5 rounded-2xl py-3 px-4 text-xs font-bold transition hover:brightness-110 cursor-pointer"
              style={{
                backgroundColor: '#ffffff',
                color: '#111827',
              }}
            >
              <span className="font-extrabold text-sm">G</span>
              Continuar con correo de Google
            </button>
          </form>

          <div className="mt-4 pt-4 border-t" style={{ borderColor: 'var(--app-border)' }}>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportExistingAccount}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full flex items-center justify-center gap-2 rounded-2xl py-2.5 px-4 text-xs font-semibold transition-opacity hover:opacity-90 cursor-pointer"
              style={{
                backgroundColor: 'var(--app-bg-secondary)',
                border: '1px solid var(--app-border)',
                color: 'var(--app-text-secondary)',
              }}
            >
              <UploadSimple size={16} weight="bold" />
              ¿Ya usas Cuen-tita en tu celular? Importar cuenta (.json)
            </button>
          </div>

          <div
            className="mt-4 flex items-center justify-center gap-2 text-[11px]"
            style={{ color: 'var(--app-text-muted)' }}
          >
            <ShieldCheck size={15} weight="duotone" style={{ color: 'var(--app-positive)' }} />
            <span>
              Tus datos se guardan primero en tu dispositivo y se sincronizan solo si activas tu
              nube.
            </span>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
