'use client';

import React from 'react';
import confetti from 'canvas-confetti';
import { Crown, LockKey, Sparkle } from '@phosphor-icons/react';

const WENDY_ROSE_GOLD_PALETTE = [
  '#f472b6',
  '#f9a8d4',
  '#db2777',
  '#f3ce7f',
  '#d0a55c',
  '#fdf2f8',
];

const WENDY_SALE_PALETTE = [
  '#34d399',
  '#f472b6',
  '#f3ce7f',
  '#d0a55c',
  '#f9a8d4',
];

export function fireWendyConfetti(mode: 'welcome' | 'grand' | 'sale' = 'welcome'): void {
  if (typeof window === 'undefined') return;

  try {
    if (mode === 'welcome') {
      void confetti({
        particleCount: 65,
        spread: 74,
        startVelocity: 36,
        origin: { x: 0.5, y: 0.65 },
        colors: WENDY_ROSE_GOLD_PALETTE,
        zIndex: 9999,
      });
      return;
    }

    if (mode === 'sale') {
      void confetti({
        particleCount: 80,
        spread: 80,
        startVelocity: 42,
        origin: { x: 0.5, y: 0.6 },
        colors: WENDY_SALE_PALETTE,
        zIndex: 9999,
      });
      window.setTimeout(() => {
        try {
          void confetti({
            particleCount: 45,
            angle: 60,
            spread: 55,
            origin: { x: 0.15, y: 0.68 },
            colors: WENDY_SALE_PALETTE,
            zIndex: 9999,
          });
          void confetti({
            particleCount: 45,
            angle: 120,
            spread: 55,
            origin: { x: 0.85, y: 0.68 },
            colors: WENDY_SALE_PALETTE,
            zIndex: 9999,
          });
        } catch {
          // ignore
        }
      }, 180);
      return;
    }

    // Grand ceremony burst when Wendy opens F.G's letter
    void confetti({
      particleCount: 95,
      spread: 90,
      startVelocity: 44,
      origin: { x: 0.5, y: 0.56 },
      colors: WENDY_ROSE_GOLD_PALETTE,
      zIndex: 9999,
    });

    window.setTimeout(() => {
      try {
        void confetti({
          particleCount: 55,
          angle: 62,
          spread: 60,
          origin: { x: 0.1, y: 0.72 },
          colors: WENDY_ROSE_GOLD_PALETTE,
          zIndex: 9999,
        });
        void confetti({
          particleCount: 55,
          angle: 118,
          spread: 60,
          origin: { x: 0.9, y: 0.72 },
          colors: WENDY_ROSE_GOLD_PALETTE,
          zIndex: 9999,
        });
      } catch {
        // ignore
      }
    }, 220);
  } catch {
    // Graceful fallback if canvas context is restricted
  }
}

/**
 * Resizes and compresses an uploaded image file client-side to a max 720px JPEG dataURL
 * so Firestore & Firebase Storage remain fast, crisp, and lightweight.
 */
export function compressImageFileToDataUrl(
  file: File,
  maxDimension = 720,
  quality = 0.82
): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Selecciona un archivo de imagen válido (JPG, PNG o WebP).'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer la imagen seleccionada.'));
    reader.onload = () => {
      const result = reader.result;
      if (typeof result !== 'string') {
        reject(new Error('Formato de imagen incompatible.'));
        return;
      }

      const img = new window.Image();
      img.onerror = () => reject(new Error('No se pudo procesar la foto seleccionada.'));
      img.onload = () => {
        let targetWidth = img.naturalWidth || img.width;
        let targetHeight = img.naturalHeight || img.height;

        if (targetWidth <= 0 || targetHeight <= 0) {
          reject(new Error('Dimensiones de imagen inválidas.'));
          return;
        }

        if (targetWidth > maxDimension || targetHeight > maxDimension) {
          if (targetWidth >= targetHeight) {
            targetHeight = Math.round((targetHeight * maxDimension) / targetWidth);
            targetWidth = maxDimension;
          } else {
            targetWidth = Math.round((targetWidth * maxDimension) / targetHeight);
            targetHeight = maxDimension;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = targetWidth;
        canvas.height = targetHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(result);
          return;
        }

        // Subtle dark obsidian backdrop for transparent PNGs before JPEG encoding
        ctx.fillStyle = '#140c14';
        ctx.fillRect(0, 0, targetWidth, targetHeight);
        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

        try {
          const compressed = canvas.toDataURL('image/jpeg', quality);
          resolve(compressed);
        } catch {
          resolve(result);
        }
      };
      img.src = result;
    };

    reader.readAsDataURL(file);
  });
}

export function WendyVipLockedGuard({ moduleTitle }: { moduleTitle: string }) {
  return (
    <div className="mx-auto my-10 max-w-xl rounded-3xl p-8 text-center clay-card-accent">
      <div
        className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border"
        style={{
          backgroundColor: 'var(--app-accent-soft)',
          borderColor: 'var(--app-border-accent)',
          color: 'var(--app-accent-bright)',
        }}
      >
        <LockKey size={30} weight="duotone" />
      </div>
      <div
        className="mb-3 inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-semibold tracking-wide"
        style={{
          backgroundColor: 'var(--app-accent-soft)',
          borderColor: 'var(--app-border-accent)',
          color: 'var(--app-accent-bright)',
        }}
      >
        <Crown size={14} weight="fill" />
        <span>Acceso Exclusivo VIP</span>
      </div>
      <h2 className="text-xl font-bold tracking-tight" style={{ color: 'var(--app-text)' }}>
        {moduleTitle}
      </h2>
      <p className="mt-2 text-sm leading-relaxed" style={{ color: 'var(--app-text-secondary)' }}>
        Esta suite premium con catálogo visual y motor comercial Coty Ya GG fue diseñada en exclusiva
        por F.G para la cuenta verificada de Wendy.
      </p>
      <div
        className="mt-5 inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs"
        style={{
          borderColor: 'var(--app-border)',
          backgroundColor: 'rgba(0, 0, 0, 0.25)',
          color: 'var(--app-text-muted)',
        }}
      >
        <Sparkle size={14} weight="fill" style={{ color: 'var(--app-accent)' }} />
        <span>Verifica tu nombre y teléfono autorizado en Ajustes para desbloquear</span>
      </div>
    </div>
  );
}
