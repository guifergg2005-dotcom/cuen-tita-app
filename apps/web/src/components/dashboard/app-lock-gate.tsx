'use client';

import React, { useEffect, useRef, useState } from 'react';
import { LockKey } from '@phosphor-icons/react';
import { APP_BRAND, verifyLockPattern } from '@control-gastos/core';
import { useAppStore } from '@/context/app-store';

const NODES = [0, 1, 2, 3, 4, 5, 6, 7, 8];

export function WebPatternPad({
  onComplete,
  hasError = false,
}: {
  onComplete: (nodes: number[]) => void;
  hasError?: boolean;
}) {
  const [selected, setSelected] = useState<number[]>([]);
  const draggingRef = useRef(false);
  const selectedRef = useRef<number[]>([]);

  const addNode = (idx: number) => {
    if (!selectedRef.current.includes(idx)) {
      const next = [...selectedRef.current, idx];
      selectedRef.current = next;
      setSelected(next);
    }
  };

  const finish = () => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    const result = [...selectedRef.current];
    if (result.length > 0) {
      onComplete(result);
    }
    setTimeout(() => {
      selectedRef.current = [];
      setSelected([]);
    }, 240);
  };

  useEffect(() => {
    const up = () => finish();
    window.addEventListener('pointerup', up);
    return () => window.removeEventListener('pointerup', up);
  });

  const getCenter = (idx: number) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    return { x: col * 84 + 42, y: row * 84 + 42 };
  };

  return (
    <div className="flex flex-col items-center gap-2 select-none">
      <div
        className="relative h-[252px] w-[252px] touch-none rounded-3xl border p-0"
        style={{
          backgroundColor: 'var(--app-surface)',
          borderColor: hasError ? 'var(--app-negative)' : 'var(--app-border-accent)',
        }}
      >
        <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 252 252">
          {selected.slice(0, -1).map((nodeIdx, i) => {
            const a = getCenter(nodeIdx);
            const b = getCenter(selected[i + 1]);
            return (
              <line
                key={`${nodeIdx}-${selected[i + 1]}`}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke={hasError ? 'var(--app-negative)' : 'var(--app-accent-bright)'}
                strokeWidth="4"
                strokeLinecap="round"
              />
            );
          })}
        </svg>

        <div className="grid h-full w-full grid-cols-3 grid-rows-3">
          {NODES.map((idx) => {
            const active = selected.includes(idx);
            return (
              <div
                key={idx}
                onPointerDown={() => {
                  draggingRef.current = true;
                  selectedRef.current = [];
                  setSelected([]);
                  addNode(idx);
                }}
                onPointerEnter={() => {
                  if (draggingRef.current) addNode(idx);
                }}
                className="flex cursor-pointer items-center justify-center"
              >
                <div
                  className="flex h-12 w-12 items-center justify-center rounded-full border-2 transition"
                  style={{
                    borderColor: active
                      ? hasError
                        ? 'var(--app-negative)'
                        : 'var(--app-accent-bright)'
                      : 'var(--app-border)',
                    backgroundColor: active ? 'var(--app-accent-soft)' : 'transparent',
                  }}
                >
                  <div
                    className="h-3.5 w-3.5 rounded-full"
                    style={{
                      backgroundColor: active
                        ? hasError
                          ? 'var(--app-negative)'
                          : 'var(--app-accent-bright)'
                        : 'var(--app-border)',
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <span className="text-[11px]" style={{ color: 'var(--app-text-muted)' }}>
        Arrastra conectando al menos 4 puntos
      </span>
    </div>
  );
}

export function AppLockGate() {
  const { hydrated, isLoggedIn, state } = useAppStore();
  const lock = state.appLock;
  const enabled = Boolean(hydrated && isLoggedIn && lock?.enabled && lock.patternEnabled && lock.patternHash);

  const [locked, setLocked] = useState(false);
  const [error, setError] = useState('');
  const checkedRef = useRef(false);

  useEffect(() => {
    if (!hydrated || checkedRef.current) return;
    checkedRef.current = true;
    if (enabled) setLocked(true);
  }, [hydrated, enabled]);

  if (!locked || !enabled) return null;

  return (
    <div
      className="fixed inset-0 z-[120] flex flex-col items-center justify-center gap-4 p-6 backdrop-blur-xl"
      style={{ backgroundColor: 'var(--app-bg)' }}
    >
      <img
        src="/assets/universe/logo_circle.png"
        alt={APP_BRAND.name}
        className="h-16 w-16 rounded-full border"
        style={{ borderColor: 'var(--app-border-accent)' }}
      />
      <div className="flex items-center gap-2 text-xl font-extrabold">
        <LockKey size={22} weight="fill" style={{ color: 'var(--app-accent)' }} />
        {APP_BRAND.name} bloqueada
      </div>
      <p className="text-xs" style={{ color: 'var(--app-text-secondary)' }}>
        Dibuja tu patrón secreto para acceder a tus finanzas locales
      </p>

      <WebPatternPad
        hasError={Boolean(error)}
        onComplete={(nodes) => {
          if (verifyLockPattern(nodes, lock?.patternHash)) {
            setError('');
            setLocked(false);
          } else {
            setError('Patrón incorrecto. Inténtalo de nuevo.');
          }
        }}
      />

      {error && (
        <p className="text-xs font-bold" style={{ color: 'var(--app-negative)' }}>
          {error}
        </p>
      )}
    </div>
  );
}
