'use client';

import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  acceptQuoteAndGenerateSale,
  computeRealRankingStats,
  createInitialAppState,
  isCloudSyncConfigured,
  isWendyVipUser,
  normalizeCatalogProduct,
  parseLocalBackup,
  pickWendyDailyNotification,
  pullAccountFromCloud,
  pushAccountToCloud,
  resolveActiveTheme,
  serializeLocalBackup,
  testCloudConnection,
  type AccountMode,
  type AppFullState,
  type AppLockSettings,
  type AppThemeId,
  type AssistantTone,
  type CatalogProduct,
  type CategoryItem,
  type CloudSyncConfig,
  type DuoPartnerState,
  type FixedExpense,
  type QuoteRecord,
  type ReceivableItem,
  type SavingsGoal,
  type ThemeTokens,
  type TransactionItem,
  type UserProfile,
  type WorkOrderRecord,
} from '@control-gastos/core';

const STORAGE_STATE_KEY = 'cuentita_app_state_v3';
const STORAGE_AUTH_KEY = 'cuentita_logged_in_v3';
const STORAGE_CLOUD_CONFIG_KEY = 'cuentita_cloud_config_v2';
const STORAGE_ACCESS_PIN_KEY = 'cuentita_access_pin_v2';

function getEnvCloudConfig(): CloudSyncConfig {
  return {
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || '',
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || '',
  };
}

export interface ToastNotice {
  id: string;
  title: string;
  message: string;
  emoji?: string;
}

export interface AppStoreContextValue {
  hydrated: boolean;
  isLoggedIn: boolean;
  state: AppFullState;
  theme: ThemeTokens;
  showWendyLetterModal: boolean;
  activeToast: ToastNotice | null;
  cloudConfig: CloudSyncConfig;
  cloudConnected: boolean;
  cloudAccessPin: string;
  lastCloudSyncAt: string | null;
  syncBusy: boolean;

  registerOrLoginUser: (params: {
    name: string;
    email?: string;
    phone: string;
    uid?: string;
    accessPin?: string;
  }) => Promise<void>;
  logoutUser: () => Promise<void>;
  configureCloudSync: (config: CloudSyncConfig, accessPin?: string) => Promise<{ ok: boolean; message: string }>;
  syncAccountWithCloud: (direction?: 'auto' | 'push' | 'pull', overridePin?: string) => Promise<void>;
  dismissWendyLetter: () => void;
  reopenWendyLetter: () => void;
  dismissToast: () => void;
  pushToast: (notice: Omit<ToastNotice, 'id'>) => void;

  setAccountMode: (mode: AccountMode) => void;
  setAssistantTone: (tone: AssistantTone) => void;
  setPreferredTheme: (themeId: AppThemeId) => void;
  updateProfile: (patch: Partial<UserProfile>) => void;
  updateAppLock: (patch: Partial<AppLockSettings>) => void;
  exportLocalBackup: () => void;
  importLocalBackup: (rawJson: string) => void;
  resetAllDataToZero: () => void;

  addTransaction: (tx: Omit<TransactionItem, 'id'>) => TransactionItem;
  deleteTransaction: (id: string) => void;
  addCategory: (cat: Omit<CategoryItem, 'id'>) => void;

  upsertSavingsGoal: (goal: SavingsGoal) => void;
  addSavingsInstallment: (goalId: string, amount: number, note?: string) => void;
  upsertFixedExpense: (item: FixedExpense) => void;
  toggleFixedExpensePaid: (id: string, yearMonth: string) => void;
  upsertReceivable: (item: ReceivableItem) => void;
  registerReceivablePayment: (id: string, amount: number) => void;
  updateDuo: (patch: Partial<DuoPartnerState>) => void;

  upsertWendyProduct: (
    draft: Partial<CatalogProduct> & { nombre: string; precio: number },
    photoDataUrl?: string
  ) => Promise<CatalogProduct>;
  deleteWendyProduct: (productId: string) => void;
  saveWendyQuote: (quote: QuoteRecord) => void;
  deleteWendyQuote: (quoteId: string) => void;
  acceptWendyQuoteAsSale: (quoteOrId: string | QuoteRecord) => TransactionItem;
  updateWendyWorkOrderStatus: (workOrderId: string, estado: WorkOrderRecord['estado']) => void;
  triggerWendyFgNotification: (seedIndex?: number) => void;
}

const AppStoreContext = createContext<AppStoreContextValue | null>(null);

export function AppStoreProvider({ children }: { children: React.ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [state, setState] = useState<AppFullState>(() => createInitialAppState());
  const [showWendyLetterModal, setShowWendyLetterModal] = useState(false);
  const [activeToast, setActiveToast] = useState<ToastNotice | null>(null);
  const [cloudConfig, setCloudConfig] = useState<CloudSyncConfig>(() => getEnvCloudConfig());
  const [cloudAccessPin, setCloudAccessPin] = useState<string>('');
  const [lastCloudSyncAt, setLastCloudSyncAt] = useState<string | null>(null);
  const [syncBusy, setSyncBusy] = useState(false);

  const cloudConnected = useMemo(() => isCloudSyncConfigured(cloudConfig), [cloudConfig]);

  const theme = useMemo(
    () => resolveActiveTheme(state.profile.preferredTheme, state.profile.isWendyVip),
    [state.profile.preferredTheme, state.profile.isWendyVip]
  );

  // Hydrate 100% locally from localStorage
  useEffect(() => {
    try {
      const savedAuth = localStorage.getItem(STORAGE_AUTH_KEY);
      const savedState = localStorage.getItem(STORAGE_STATE_KEY);
      const savedCloud = localStorage.getItem(STORAGE_CLOUD_CONFIG_KEY);
      const savedPin = localStorage.getItem(STORAGE_ACCESS_PIN_KEY);
      if (savedCloud) {
        const parsedCloud = JSON.parse(savedCloud) as CloudSyncConfig;
        if (parsedCloud.projectId || parsedCloud.apiKey) {
          setCloudConfig(parsedCloud);
        }
      }
      if (savedPin) {
        setCloudAccessPin(savedPin);
      }
      if (savedState) {
        const parsed = JSON.parse(savedState) as AppFullState;
        setState(parsed);
        if (savedAuth === 'true') {
          setIsLoggedIn(true);
        }
      }
    } catch {
      // fallback to initial state
    } finally {
      setHydrated(true);
    }
  }, []);

  // Apply data-theme attribute to <html>
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', theme.id);
    }
  }, [theme.id]);

  // Persist 100% locally + debounced background cloud push when configured
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_STATE_KEY, JSON.stringify(state));
      localStorage.setItem(STORAGE_AUTH_KEY, isLoggedIn ? 'true' : 'false');
    } catch {
      // ignore quota issues
    }
    if (!isLoggedIn || !cloudConnected || !cloudAccessPin.trim() || !state.profile.phone) return;
    const timer = window.setTimeout(() => {
      pushAccountToCloud(cloudConfig, state.profile.phone, cloudAccessPin, state)
        .then((res) => setLastCloudSyncAt(res.updatedAt))
        .catch(() => {
          // keep local-first silently when offline
        });
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [state, isLoggedIn, hydrated, cloudConnected, cloudConfig, cloudAccessPin]);

  const pushToast = (notice: Omit<ToastNotice, 'id'>) => {
    const id = `toast-${Date.now()}`;
    setActiveToast({ ...notice, id });
  };

  const dismissToast = () => setActiveToast(null);

  const triggerWendyFgNotification = (seedIndex?: number) => {
    const picked = pickWendyDailyNotification(new Date().getHours(), seedIndex);
    pushToast({
      title: picked.title,
      message: picked.message,
      emoji: picked.emoji,
    });

    setState((prev) => ({
      ...prev,
      wendyNotificationsLog: [
        { ...picked, id: `fg-log-${Date.now()}`, createdAt: new Date().toISOString(), read: false },
        ...prev.wendyNotificationsLog.slice(0, 19),
      ],
      updatedAt: new Date().toISOString(),
    }));

    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'granted') {
        new Notification(picked.title, { body: picked.message });
      } else if (Notification.permission !== 'denied') {
        Notification.requestPermission().then((perm) => {
          if (perm === 'granted') {
            new Notification(picked.title, { body: picked.message });
          }
        });
      }
    }
  };

  const registerOrLoginUser = async (params: {
    name: string;
    email?: string;
    phone: string;
    uid?: string;
    accessPin?: string;
  }) => {
    const cleanName = params.name.trim();
    const cleanPhone = params.phone.trim();
    const cleanPin = (params.accessPin || '').trim();
    const vip = isWendyVipUser(cleanName, cleanPhone);
    const uid =
      params.uid ||
      `user-${cleanPhone.replace(/\D+/g, '') || cleanName.toLowerCase().replace(/\s+/g, '-')}`;

    if (cleanPin) {
      setCloudAccessPin(cleanPin);
      try {
        localStorage.setItem(STORAGE_ACCESS_PIN_KEY, cleanPin);
      } catch {
        // ignore
      }
    }

    // If cloud sync is configured and user entered their cross-device PIN, try pulling existing account first
    if (isCloudSyncConfigured(cloudConfig) && cleanPin) {
      try {
        const remote = await pullAccountFromCloud(cloudConfig, cleanPhone, cleanPin);
        if (remote?.state) {
          setState(remote.state);
          setIsLoggedIn(true);
          setLastCloudSyncAt(remote.updatedAt);
          pushToast({
            title: 'Cuenta sincronizada',
            message: `Cargamos tu cuenta de ${remote.state.profile.name} desde la nube.`,
            emoji: '☁️',
          });
          if (remote.state.profile.isWendyVip && !remote.state.profile.wendyLetterSeen) {
            setShowWendyLetterModal(true);
          }
          return;
        }
      } catch {
        // fall through to local account creation if offline
      }
    }

    const base = createInitialAppState({
      uid,
      name: cleanName,
      email: params.email,
      phone: cleanPhone,
    });

    const nextState: AppFullState = {
      ...base,
      profile: {
        ...base.profile,
        uid,
        name: cleanName,
        email: params.email || base.profile.email,
        phone: cleanPhone,
        isWendyVip: vip,
        preferredTheme: vip ? 'wendy_rose' : 'original',
        preferredTone: vip ? 'carino' : base.profile.preferredTone,
      },
      updatedAt: new Date().toISOString(),
    };

    setState(nextState);
    setIsLoggedIn(true);

    if (isCloudSyncConfigured(cloudConfig) && cleanPin) {
      pushAccountToCloud(cloudConfig, cleanPhone, cleanPin, nextState)
        .then((res) => setLastCloudSyncAt(res.updatedAt))
        .catch(() => undefined);
    }

    if (vip) {
      setShowWendyLetterModal(true);
      setTimeout(() => {
        const welcome = pickWendyDailyNotification(9, 0);
        pushToast({
          title: welcome.title,
          message: welcome.message,
          emoji: welcome.emoji,
        });
      }, 1200);
    }
  };

  const configureCloudSync = async (
    config: CloudSyncConfig,
    accessPin?: string
  ): Promise<{ ok: boolean; message: string }> => {
    const cleaned: CloudSyncConfig = {
      projectId: config.projectId.trim(),
      apiKey: config.apiKey.trim(),
    };
    setCloudConfig(cleaned);
    try {
      localStorage.setItem(STORAGE_CLOUD_CONFIG_KEY, JSON.stringify(cleaned));
      if (accessPin !== undefined) {
        const cleanPin = accessPin.trim();
        setCloudAccessPin(cleanPin);
        localStorage.setItem(STORAGE_ACCESS_PIN_KEY, cleanPin);
      }
    } catch {
      // ignore
    }
    const result = await testCloudConnection(cleaned);
    pushToast({
      title: result.ok ? 'Nube conectada' : 'Revisa tus credenciales',
      message: result.message,
      emoji: result.ok ? '☁️' : '⚠️',
    });
    return result;
  };

  const syncAccountWithCloud = async (
    direction: 'auto' | 'push' | 'pull' = 'auto',
    overridePin?: string
  ) => {
    const pin = (overridePin ?? cloudAccessPin).trim();
    if (!isCloudSyncConfigured(cloudConfig)) {
      pushToast({
        title: 'Configura Firebase primero',
        message: 'Ingresa tu Project ID y API Key en Sincronización de Cuenta.',
        emoji: '⚙️',
      });
      return;
    }
    if (!pin) {
      pushToast({
        title: 'Falta tu clave personal',
        message: 'Define una clave de 4 a 12 caracteres para enlazar tu celular con la Web.',
        emoji: '🔑',
      });
      return;
    }

    setSyncBusy(true);
    try {
      if (overridePin !== undefined) {
        setCloudAccessPin(pin);
        localStorage.setItem(STORAGE_ACCESS_PIN_KEY, pin);
      }

      if (direction === 'push') {
        const res = await pushAccountToCloud(cloudConfig, state.profile.phone, pin, state);
        setLastCloudSyncAt(res.updatedAt);
        pushToast({
          title: 'Cuenta guardada en la nube',
          message: 'Ya puedes entrar con la misma cuenta desde iPhone, Android o Web.',
          emoji: '☁️',
        });
        return;
      }

      const remote = await pullAccountFromCloud(cloudConfig, state.profile.phone, pin);
      if (direction === 'pull') {
        if (remote?.state) {
          setState(remote.state);
          setLastCloudSyncAt(remote.updatedAt);
          pushToast({
            title: 'Datos actualizados',
            message: 'Se descargó la versión más reciente de tu cuenta.',
            emoji: '⬇️',
          });
        } else {
          pushToast({
            title: 'Sin copia en la nube aún',
            message: 'Sube primero tu cuenta desde el dispositivo que tiene tus datos.',
            emoji: 'ℹ️',
          });
        }
        return;
      }

      // Auto: newest timestamp wins
      if (remote?.state && new Date(remote.updatedAt).getTime() > new Date(state.updatedAt).getTime()) {
        setState(remote.state);
        setLastCloudSyncAt(remote.updatedAt);
        pushToast({
          title: 'Cuenta sincronizada',
          message: 'Se descargaron cambios más recientes de otro dispositivo.',
          emoji: '🔄',
        });
      } else {
        const res = await pushAccountToCloud(cloudConfig, state.profile.phone, pin, state);
        setLastCloudSyncAt(res.updatedAt);
        pushToast({
          title: 'Cuenta sincronizada',
          message: 'Tu cuenta quedó al día para iPhone, Android y Web.',
          emoji: '✅',
        });
      }
    } catch (err) {
      pushToast({
        title: 'Error de sincronización',
        message: err instanceof Error ? err.message : 'No se pudo sincronizar.',
        emoji: '⚠️',
      });
    } finally {
      setSyncBusy(false);
    }
  };

  const logoutUser = async () => {
    setIsLoggedIn(false);
    setShowWendyLetterModal(false);
  };

  const dismissWendyLetter = () => {
    setShowWendyLetterModal(false);
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, wendyLetterSeen: true },
      updatedAt: new Date().toISOString(),
    }));
  };

  const reopenWendyLetter = () => {
    if (state.profile.isWendyVip) {
      setShowWendyLetterModal(true);
    }
  };

  const setAccountMode = (mode: AccountMode) =>
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, activeMode: mode },
      updatedAt: new Date().toISOString(),
    }));

  const setAssistantTone = (tone: AssistantTone) =>
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, preferredTone: tone },
      updatedAt: new Date().toISOString(),
    }));

  const setPreferredTheme = (themeId: AppThemeId) =>
    setState((prev) => {
      if ((themeId === 'wendy_rose' || themeId === 'wendy_pro') && !prev.profile.isWendyVip) {
        return prev;
      }
      return {
        ...prev,
        profile: { ...prev.profile, preferredTheme: themeId },
        updatedAt: new Date().toISOString(),
      };
    });

  const updateProfile = (patch: Partial<UserProfile>) =>
    setState((prev) => {
      const merged = { ...prev.profile, ...patch };
      const vip = isWendyVipUser(merged.name, merged.phone);
      const justUnlocked = vip && !prev.profile.isWendyVip;
      merged.isWendyVip = vip;
      if (!vip && (merged.preferredTheme === 'wendy_rose' || merged.preferredTheme === 'wendy_pro')) {
        merged.preferredTheme = 'original';
      }
      if (justUnlocked) {
        merged.preferredTheme = 'wendy_rose';
        setShowWendyLetterModal(true);
      }
      return {
        ...prev,
        profile: merged,
        updatedAt: new Date().toISOString(),
      };
    });

  const updateAppLock = (patch: Partial<AppLockSettings>) =>
    setState((prev) => ({
      ...prev,
      appLock: {
        enabled: false,
        biometricsEnabled: false,
        patternEnabled: false,
        lockOnBackground: true,
        ...(prev.appLock || {}),
        ...patch,
      },
      updatedAt: new Date().toISOString(),
    }));

  const exportLocalBackup = () => {
    const json = serializeLocalBackup(state);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cuen-tita-respaldo-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast({
      title: 'Respaldo descargado',
      message: 'Guarda este archivo en tu dispositivo para restaurarlo cuando quieras.',
      emoji: '💾',
    });
  };

  const importLocalBackup = (rawJson: string) => {
    const restored = parseLocalBackup(rawJson);
    setState({ ...restored, updatedAt: new Date().toISOString() });
    setIsLoggedIn(true);
    pushToast({
      title: 'Cuenta restaurada',
      message: `Se cargó la cuenta de ${restored.profile.name} (${restored.transactions.length} movimientos).`,
      emoji: '✅',
    });
  };

  const resetAllDataToZero = () => {
    setState((prev) => {
      const clean = createInitialAppState({
        uid: prev.profile.uid,
        name: prev.profile.name,
        email: prev.profile.email,
        phone: prev.profile.phone,
      });
      return {
        ...clean,
        profile: {
          ...clean.profile,
          activeMode: prev.profile.activeMode,
          companyName: prev.profile.companyName,
          companyRuc: prev.profile.companyRuc,
          preferredTone: prev.profile.preferredTone,
          preferredTheme: prev.profile.preferredTheme,
          defaultCurrency: prev.profile.defaultCurrency,
          wendyLetterSeen: prev.profile.wendyLetterSeen,
        },
        appLock: prev.appLock,
        updatedAt: new Date().toISOString(),
      };
    });
    pushToast({
      title: 'Cuenta reiniciada desde cero',
      message: 'Todos tus saldos, movimientos y racha volvieron a 0.',
      emoji: '✨',
    });
  };

  const addTransaction = (tx: Omit<TransactionItem, 'id'>): TransactionItem => {
    const created: TransactionItem = {
      ...tx,
      id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    setState((prev) => {
      const nextTxs = [created, ...prev.transactions];
      const stats = computeRealRankingStats(nextTxs);
      return {
        ...prev,
        transactions: nextTxs,
        profile: {
          ...prev.profile,
          streakDays: stats.streakDays,
          rankingPoints: stats.rankingPoints,
          rankingPosition: stats.rankingPosition,
        },
        updatedAt: new Date().toISOString(),
      };
    });
    return created;
  };

  const deleteTransaction = (id: string) =>
    setState((prev) => {
      const nextTxs = prev.transactions.filter((t) => t.id !== id);
      const stats = computeRealRankingStats(nextTxs);
      return {
        ...prev,
        transactions: nextTxs,
        profile: {
          ...prev.profile,
          streakDays: stats.streakDays,
          rankingPoints: stats.rankingPoints,
          rankingPosition: stats.rankingPosition,
        },
        updatedAt: new Date().toISOString(),
      };
    });

  const addCategory = (cat: Omit<CategoryItem, 'id'>) =>
    setState((prev) => ({
      ...prev,
      categories: [
        ...prev.categories,
        { ...cat, id: `cat-${Date.now()}-${Math.random().toString(36).slice(2, 5)}` },
      ],
      updatedAt: new Date().toISOString(),
    }));

  const upsertSavingsGoal = (goal: SavingsGoal) =>
    setState((prev) => {
      const exists = prev.savingsGoals.some((g) => g.id === goal.id);
      return {
        ...prev,
        savingsGoals: exists
          ? prev.savingsGoals.map((g) => (g.id === goal.id ? goal : g))
          : [goal, ...prev.savingsGoals],
        updatedAt: new Date().toISOString(),
      };
    });

  const addSavingsInstallment = (goalId: string, amount: number, note?: string) =>
    setState((prev) => ({
      ...prev,
      savingsGoals: prev.savingsGoals.map((g) =>
        g.id === goalId
          ? {
              ...g,
              currentAmount: Math.round((g.currentAmount + amount) * 100) / 100,
              installments: [
                {
                  id: `inst-${Date.now()}`,
                  amount,
                  dateIso: new Date().toISOString(),
                  note,
                },
                ...g.installments,
              ],
            }
          : g
      ),
      updatedAt: new Date().toISOString(),
    }));

  const upsertFixedExpense = (item: FixedExpense) =>
    setState((prev) => {
      const exists = prev.fixedExpenses.some((f) => f.id === item.id);
      return {
        ...prev,
        fixedExpenses: exists
          ? prev.fixedExpenses.map((f) => (f.id === item.id ? item : f))
          : [item, ...prev.fixedExpenses],
        updatedAt: new Date().toISOString(),
      };
    });

  const toggleFixedExpensePaid = (id: string, yearMonth: string) =>
    setState((prev) => ({
      ...prev,
      fixedExpenses: prev.fixedExpenses.map((f) => {
        if (f.id !== id) return f;
        const has = f.paidMonths.includes(yearMonth);
        return {
          ...f,
          paidMonths: has ? f.paidMonths.filter((m) => m !== yearMonth) : [...f.paidMonths, yearMonth],
        };
      }),
      updatedAt: new Date().toISOString(),
    }));

  const upsertReceivable = (item: ReceivableItem) =>
    setState((prev) => {
      const exists = prev.receivables.some((r) => r.id === item.id);
      return {
        ...prev,
        receivables: exists
          ? prev.receivables.map((r) => (r.id === item.id ? item : r))
          : [item, ...prev.receivables],
        updatedAt: new Date().toISOString(),
      };
    });

  const registerReceivablePayment = (id: string, amount: number) =>
    setState((prev) => ({
      ...prev,
      receivables: prev.receivables.map((r) => {
        if (r.id !== id) return r;
        const paidAmount = Math.min(r.amount, Math.round((r.paidAmount + amount) * 100) / 100);
        const status = paidAmount >= r.amount ? 'paid' : paidAmount > 0 ? 'partial' : 'pending';
        return { ...r, paidAmount, status };
      }),
      updatedAt: new Date().toISOString(),
    }));

  const updateDuo = (patch: Partial<DuoPartnerState>) =>
    setState((prev) => ({
      ...prev,
      duo: { ...prev.duo, ...patch },
      updatedAt: new Date().toISOString(),
    }));

  const upsertWendyProduct = async (
    draft: Partial<CatalogProduct> & { nombre: string; precio: number },
    photoDataUrl?: string
  ): Promise<CatalogProduct> => {
    const normalized = normalizeCatalogProduct(draft, state.wendyCatalog);
    if (photoDataUrl) {
      normalized.photoUrl = photoDataUrl;
    }
    setState((prev) => {
      const exists = prev.wendyCatalog.some((p) => p.id === normalized.id);
      return {
        ...prev,
        wendyCatalog: exists
          ? prev.wendyCatalog.map((p) => (p.id === normalized.id ? normalized : p))
          : [normalized, ...prev.wendyCatalog],
        updatedAt: new Date().toISOString(),
      };
    });
    return normalized;
  };

  const deleteWendyProduct = (productId: string) =>
    setState((prev) => ({
      ...prev,
      wendyCatalog: prev.wendyCatalog.filter((p) => p.id !== productId),
      updatedAt: new Date().toISOString(),
    }));

  const saveWendyQuote = (quote: QuoteRecord) =>
    setState((prev) => {
      const exists = prev.wendyQuotes.some((q) => q.id === quote.id);
      const clientName = quote.cliente.nombre?.trim();
      const nextClients = !clientName
        ? prev.wendyClients
        : prev.wendyClients.some((c) => c.nombre.toLowerCase() === clientName.toLowerCase())
        ? prev.wendyClients.map((c) =>
            c.nombre.toLowerCase() === clientName.toLowerCase() ? { ...c, ...quote.cliente } : c
          )
        : [{ ...quote.cliente, id: `cli-${Date.now()}` }, ...prev.wendyClients];

      return {
        ...prev,
        wendyQuotes: exists
          ? prev.wendyQuotes.map((q) => (q.id === quote.id ? quote : q))
          : [quote, ...prev.wendyQuotes],
        wendyClients: nextClients,
        updatedAt: new Date().toISOString(),
      };
    });

  const deleteWendyQuote = (quoteId: string) =>
    setState((prev) => ({
      ...prev,
      wendyQuotes: prev.wendyQuotes.filter((q) => q.id !== quoteId || q.saleRegistered),
      updatedAt: new Date().toISOString(),
    }));

  const acceptWendyQuoteAsSale = (quoteOrId: string | QuoteRecord): TransactionItem => {
    const target =
      typeof quoteOrId === 'string'
        ? state.wendyQuotes.find((q) => q.id === quoteOrId)
        : quoteOrId;
    if (!target) {
      throw new Error('No se encontró la cotización seleccionada.');
    }
    const result = acceptQuoteAndGenerateSale(target, state.wendyCatalog);
    setState((prev) => {
      const exists = prev.wendyQuotes.some((q) => q.id === result.updatedQuote.id);
      const nextQuotes = exists
        ? prev.wendyQuotes.map((q) =>
            q.id === result.updatedQuote.id ? result.updatedQuote : q
          )
        : [result.updatedQuote, ...prev.wendyQuotes];
      const clientName = result.updatedQuote.cliente.nombre?.trim();
      const nextClients = !clientName
        ? prev.wendyClients
        : prev.wendyClients.some((c) => c.nombre.toLowerCase() === clientName.toLowerCase())
        ? prev.wendyClients
        : [{ ...result.updatedQuote.cliente, id: `cli-${Date.now()}` }, ...prev.wendyClients];

      return {
        ...prev,
        wendyCatalog: result.updatedInventory,
        wendyQuotes: nextQuotes,
        wendyClients: nextClients,
        wendyWorkOrders: [result.workOrder, ...prev.wendyWorkOrders],
        transactions: [result.saleTransaction, ...prev.transactions],
        updatedAt: new Date().toISOString(),
      };
    });
    return result.saleTransaction;
  };

  const updateWendyWorkOrderStatus = (workOrderId: string, estado: WorkOrderRecord['estado']) =>
    setState((prev) => ({
      ...prev,
      wendyWorkOrders: prev.wendyWorkOrders.map((wo) =>
        wo.id === workOrderId ? { ...wo, estado } : wo
      ),
      updatedAt: new Date().toISOString(),
    }));

  const value: AppStoreContextValue = {
    hydrated,
    isLoggedIn,
    state,
    theme,
    showWendyLetterModal,
    activeToast,
    cloudConfig,
    cloudConnected,
    cloudAccessPin,
    lastCloudSyncAt,
    syncBusy,
    registerOrLoginUser,
    logoutUser,
    configureCloudSync,
    syncAccountWithCloud,
    dismissWendyLetter,
    reopenWendyLetter,
    dismissToast,
    pushToast,
    setAccountMode,
    setAssistantTone,
    setPreferredTheme,
    updateProfile,
    updateAppLock,
    exportLocalBackup,
    importLocalBackup,
    resetAllDataToZero,
    addTransaction,
    deleteTransaction,
    addCategory,
    upsertSavingsGoal,
    addSavingsInstallment,
    upsertFixedExpense,
    toggleFixedExpensePaid,
    upsertReceivable,
    registerReceivablePayment,
    updateDuo,
    upsertWendyProduct,
    deleteWendyProduct,
    saveWendyQuote,
    deleteWendyQuote,
    acceptWendyQuoteAsSale,
    updateWendyWorkOrderStatus,
    triggerWendyFgNotification,
  };

  return <AppStoreContext.Provider value={value}>{children}</AppStoreContext.Provider>;
}

export function useAppStore(): AppStoreContextValue {
  const ctx = useContext(AppStoreContext);
  if (!ctx) {
    throw new Error('useAppStore debe usarse dentro de <AppStoreProvider>');
  }
  return ctx;
}
