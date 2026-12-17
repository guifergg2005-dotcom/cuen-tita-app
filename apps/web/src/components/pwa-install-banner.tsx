'use client';

import React, { useEffect, useState } from 'react';
import { DeviceMobile, DownloadSimple, Export, X } from '@phosphor-icons/react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const DISMISS_KEY = 'cuentita_pwa_banner_dismissed_v1';

export function PwaInstallBanner() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isIosSafari, setIsIosSafari] = useState(false);
  const [showIosGuide, setShowIosGuide] = useState(false);
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (isStandalone) return;

    const alreadyDismissed = sessionStorage.getItem(DISMISS_KEY) === '1';
    if (alreadyDismissed) return;

    const ua = window.navigator.userAgent;
    const ios = /iPad|iPhone|iPod/.test(ua);
    const safari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
    if (ios && safari) {
      setIsIosSafari(true);
      setDismissed(false);
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setDismissed(false);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstall);
  }, []);

  if (dismissed || (!deferredPrompt && !isIosSafari)) return null;

  const handleDismiss = () => {
    setDismissed(true);
    try {
      sessionStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // ignore
    }
  };

  const handleInstallAndroid = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setDeferredPrompt(null);
      setDismissed(true);
    }
  };

  return (
    <div className="fixed bottom-4 left-1/2 z-40 w-[calc(100%-2rem)] max-w-md -translate-x-1/2">
      <div
        className="clay-card-accent rounded-2xl p-3.5 shadow-2xl"
        style={{ backgroundColor: 'var(--app-surface-raised)' }}
      >
        <div className="flex items-center gap-3">
          <img
            src="/assets/universe/logo_circle.png"
            alt="Cuen-tita"
            className="h-10 w-10 rounded-xl object-contain shrink-0"
          />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-extrabold" style={{ color: 'var(--app-text)' }}>
              Instala Cuen-tita en tu teléfono
            </p>
            <p className="text-[11px]" style={{ color: 'var(--app-text-secondary)' }}>
              {isIosSafari
                ? 'App oficial en iPhone (pantalla completa y sin App Store)'
                : 'Acceso directo con ícono, modo offline y misma cuenta'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleDismiss}
            className="rounded-full p-1 hover:bg-white/10"
            aria-label="Cerrar aviso de instalación"
          >
            <X size={15} />
          </button>
        </div>

        {deferredPrompt ? (
          <button
            type="button"
            onClick={() => void handleInstallAndroid()}
            className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-xl py-2 text-xs font-extrabold cursor-pointer"
            style={{ backgroundColor: 'var(--app-accent)', color: 'var(--app-accent-ink)' }}
          >
            <DownloadSimple size={15} weight="bold" />
            Instalar App ahora
          </button>
        ) : (
          <div className="mt-2.5">
            {!showIosGuide ? (
              <button
                type="button"
                onClick={() => setShowIosGuide(true)}
                className="flex w-full items-center justify-center gap-2 rounded-xl py-2 text-xs font-extrabold cursor-pointer"
                style={{ backgroundColor: 'var(--app-accent)', color: 'var(--app-accent-ink)' }}
              >
                <DeviceMobile size={15} weight="bold" />
                Cómo instalar en iPhone (2 pasos)
              </button>
            ) : (
              <div
                className="rounded-xl border p-2.5 text-[11px] space-y-1.5"
                style={{
                  borderColor: 'var(--app-border)',
                  backgroundColor: 'var(--app-bg-secondary)',
                  color: 'var(--app-text-secondary)',
                }}
              >
                <p className="flex items-center gap-1.5">
                  <Export size={14} weight="bold" style={{ color: 'var(--app-accent-bright)' }} />
                  <span>
                    <strong>1.</strong> Toca el botón <strong>Compartir</strong> abajo en Safari.
                  </span>
                </p>
                <p>
                  <strong>2.</strong> Baja y elige <strong>“Agregar a pantalla de inicio”</strong> →{' '}
                  <strong>Agregar</strong>.
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
