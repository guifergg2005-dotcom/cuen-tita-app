import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import {
  acceptQuoteAndGenerateSale,
  buildToneFeedback,
  computeRealRankingStats,
  createInitialAppState,
  DEFAULT_CATEGORIES,
  isCloudSyncConfigured,
  isWendyVipUser,
  normalizeCatalogProduct,
  normalizePhoneDigits,
  parseLocalBackup,
  pickWendyDailyNotification,
  pullAccountFromCloud,
  pushAccountToCloud,
  resolveActiveTheme,
  serializeLocalBackup,
  testCloudConnection,
  WENDY_FG_NOTIFICATIONS,
  type AcceptQuoteSaleResult,
  type AccountMode,
  type AppFullState,
  type AppLockSettings,
  type AppThemeId,
  type AssistantTone,
  type CatalogProduct,
  type CloudSyncConfig,
  type CurrencyCode,
  type FixedExpense,
  type QuoteRecord,
  type ReceivableItem,
  type RecurringIncome,
  type SavingsGoal,
  type ThemeTokens,
  type TransactionItem,
  type UserProfile,
  type WendyNotificationItem,
} from '@control-gastos/core';
import {
  ensureNotificationHandler,
  scheduleGeneralDailyReminderNative,
  scheduleSmartStreakRemindersNative,
  scheduleWendyDailyNotificationNative,
  sendInstantLocalNotificationNative,
} from '@/utils/notifications';
import { hapticMedium, hapticSuccess } from '@/utils/haptics';

const STORAGE_STATE_KEY = 'cuentita_mobile_state_v3';
const STORAGE_AUTH_KEY = 'cuentita_mobile_auth_v3';
const STORAGE_CLOUD_CONFIG_KEY = 'cuentita_mobile_cloud_config_v2';
const STORAGE_ACCESS_PIN_KEY = 'cuentita_mobile_access_pin_v2';

function getEnvMobileCloudConfig(): CloudSyncConfig {
  return {
    projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || '',
    apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY || '',
  };
}

export interface ToastBannerState {
  id: string;
  title?: string;
  message: string;
  emoji?: string;
  variant?: 'info' | 'success' | 'wendy' | 'error';
}

export interface MobileStoreContextValue {
  state: AppFullState;
  theme: ThemeTokens;
  isHydrated: boolean;
  isLoggedIn: boolean;
  toast: ToastBannerState | null;
  wendyLetterOpen: boolean;
  cloudConfig: CloudSyncConfig;
  cloudConnected: boolean;
  cloudAccessPin: string;
  lastCloudSyncAt: string | null;
  syncBusy: boolean;
  showToast: (toast: Omit<ToastBannerState, 'id'>, durationMs?: number) => void;
  dismissToast: () => void;
  openWendyLetter: () => void;
  closeWendyLetter: () => void;
  registerUser: (params: {
    name: string;
    phone: string;
    email?: string;
    companyName?: string;
    accessPin?: string;
  }) => Promise<void>;
  logoutUser: () => Promise<void>;
  configureCloudSync: (
    config: CloudSyncConfig,
    accessPin?: string
  ) => Promise<{ ok: boolean; message: string }>;
  syncAccountWithCloud: (direction?: 'auto' | 'push' | 'pull', overridePin?: string) => Promise<void>;
  updateProfile: (patch: Partial<UserProfile>) => void;
  setActiveMode: (mode: AccountMode) => void;
  setPreferredTone: (tone: AssistantTone) => void;
  setPreferredTheme: (themeId: AppThemeId) => void;
  setOpeningBalance: (currency: CurrencyCode, amount: number) => void;
  updateAppLock: (patch: Partial<AppLockSettings>) => void;
  exportLocalBackup: () => Promise<void>;
  importLocalBackup: () => Promise<boolean>;
  resetAllDataToZero: () => void;
  addTransaction: (
    tx: Omit<TransactionItem, 'id' | 'dateIso'> & { dateIso?: string },
    options?: { silentToast?: boolean }
  ) => TransactionItem;
  deleteTransaction: (id: string) => void;
  updateCategoryBudget: (categoryId: string, monthlyBudget: number) => void;
  addSavingsGoal: (goal: {
    name: string;
    targetAmount: number;
    currency: CurrencyCode;
    deadlineIso?: string;
    color?: string;
    iconAsset?: string;
  }) => void;
  addSavingsInstallment: (goalId: string, amount: number, note?: string) => void;
  deleteSavingsGoal: (goalId: string) => void;
  addFixedExpense: (item: {
    name: string;
    amount: number;
    currency: CurrencyCode;
    categoryId: string;
    dueDayOfMonth: number;
  }) => void;
  toggleFixedExpensePaid: (id: string, yearMonth: string) => void;
  deleteFixedExpense: (id: string) => void;
  addReceivable: (item: {
    debtorName: string;
    debtorPhone?: string;
    concept: string;
    amount: number;
    currency: CurrencyCode;
    dueDateIso?: string;
  }) => void;
  registerReceivablePayment: (id: string, paymentAmount: number) => void;
  deleteReceivable: (id: string) => void;
  addRecurringIncome: (item: {
    name: string;
    amount: number;
    currency: CurrencyCode;
    dayOfMonth: number;
  }) => void;
  deleteRecurringIncome: (id: string) => void;
  connectDuoPartner: (params: {
    partnerName: string;
    partnerEmail?: string;
    sharedMonthlyBudget?: number;
    splitRatioUser?: number;
  }) => void;
  disconnectDuoPartner: () => void;
  addDuoSharedExpense: (
    description: string,
    amount: number,
    paidBy: 'me' | 'partner'
  ) => void;
  uploadPhoto: (productId: string, dataUrl: string) => Promise<string>;
  upsertWendyProduct: (
    draft: Partial<CatalogProduct> & { nombre: string; precio: number }
  ) => CatalogProduct;
  deleteWendyProduct: (productId: string) => void;
  saveWendyQuote: (quote: QuoteRecord) => void;
  deleteWendyQuote: (quoteId: string) => void;
  acceptWendyQuoteSale: (quote: QuoteRecord) => AcceptQuoteSaleResult;
  toggleWorkOrderItemDispatched: (workOrderId: string, itemId: string) => void;
  advanceWorkOrderStatus: (workOrderId: string) => void;
  triggerWendyFgNotification: (customItem?: WendyNotificationItem) => Promise<void>;
  enableDailyPushReminders: () => Promise<boolean>;
}

const MobileStoreContext = createContext<MobileStoreContextValue | null>(null);

function sanitizeHydratedState(raw: Partial<AppFullState> | null): AppFullState {
  const fallback = createInitialAppState();
  if (!raw || !raw.profile) return fallback;
  return {
    ...fallback,
    ...raw,
    profile: {
      ...fallback.profile,
      ...raw.profile,
      openingBalances: {
        ...fallback.profile.openingBalances,
        ...(raw.profile.openingBalances || {}),
      },
    },
    categories:
      Array.isArray(raw.categories) && raw.categories.length > 0
        ? raw.categories
        : DEFAULT_CATEGORIES,
    transactions: Array.isArray(raw.transactions) ? raw.transactions : fallback.transactions,
    savingsGoals: Array.isArray(raw.savingsGoals) ? raw.savingsGoals : fallback.savingsGoals,
    fixedExpenses: Array.isArray(raw.fixedExpenses) ? raw.fixedExpenses : fallback.fixedExpenses,
    receivables: Array.isArray(raw.receivables) ? raw.receivables : fallback.receivables,
    recurringIncomes: Array.isArray(raw.recurringIncomes)
      ? raw.recurringIncomes
      : fallback.recurringIncomes,
    duo: raw.duo ? { ...fallback.duo, ...raw.duo } : fallback.duo,
    wendyCatalog: Array.isArray(raw.wendyCatalog) ? raw.wendyCatalog : fallback.wendyCatalog,
    wendyQuotes: Array.isArray(raw.wendyQuotes) ? raw.wendyQuotes : [],
    wendyWorkOrders: Array.isArray(raw.wendyWorkOrders) ? raw.wendyWorkOrders : [],
    wendyClients: Array.isArray(raw.wendyClients) ? raw.wendyClients : [],
    wendyNotificationsLog:
      Array.isArray(raw.wendyNotificationsLog) && raw.wendyNotificationsLog.length > 0
        ? raw.wendyNotificationsLog
        : fallback.wendyNotificationsLog,
    updatedAt: raw.updatedAt || new Date().toISOString(),
  };
}

export function MobileStoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppFullState>(() => createInitialAppState());
  const [isHydrated, setIsHydrated] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [toast, setToast] = useState<ToastBannerState | null>(null);
  const [manualLetterOpen, setManualLetterOpen] = useState(false);
  const [cloudConfig, setCloudConfig] = useState<CloudSyncConfig>(() => getEnvMobileCloudConfig());
  const [cloudAccessPin, setCloudAccessPin] = useState('');
  const [lastCloudSyncAt, setLastCloudSyncAt] = useState<string | null>(null);
  const [syncBusy, setSyncBusy] = useState(false);

  const cloudConnected = useMemo(() => isCloudSyncConfigured(cloudConfig), [cloudConfig]);

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latestUpdatedAtRef = useRef<string>(state.updatedAt);

  useEffect(() => {
    latestUpdatedAtRef.current = state.updatedAt;
  }, [state.updatedAt]);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  }, []);

  const showToast = useCallback(
    (next: Omit<ToastBannerState, 'id'>, durationMs = 4800) => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
      setToast({
        ...next,
        id: `toast-${Date.now()}`,
      });
      toastTimerRef.current = setTimeout(() => {
        setToast(null);
      }, durationMs);
    },
    []
  );

  // Hydrate 100% local state from AsyncStorage on startup
  useEffect(() => {
    ensureNotificationHandler();
    let mounted = true;

    (async () => {
      try {
        const [rawState, rawAuth, rawCloud, rawPin] = await Promise.all([
          AsyncStorage.getItem(STORAGE_STATE_KEY),
          AsyncStorage.getItem(STORAGE_AUTH_KEY),
          AsyncStorage.getItem(STORAGE_CLOUD_CONFIG_KEY),
          AsyncStorage.getItem(STORAGE_ACCESS_PIN_KEY),
        ]);

        if (!mounted) return;

        if (rawCloud) {
          try {
            const parsedCloud = JSON.parse(rawCloud) as CloudSyncConfig;
            if (parsedCloud.projectId || parsedCloud.apiKey) {
              setCloudConfig(parsedCloud);
            }
          } catch {
            // ignore
          }
        }
        if (rawPin) {
          setCloudAccessPin(rawPin);
        }

        if (rawState) {
          try {
            const parsed = sanitizeHydratedState(JSON.parse(rawState) as Partial<AppFullState>);
            setState(parsed);
            latestUpdatedAtRef.current = parsed.updatedAt;
          } catch {
            // keep initial state
          }
        }

        if (rawAuth) {
          try {
            const authObj = JSON.parse(rawAuth) as { isLoggedIn?: boolean };
            setIsLoggedIn(Boolean(authObj.isLoggedIn));
          } catch {
            // ignore
          }
        }
      } finally {
        if (mounted) {
          setIsHydrated(true);
        }
      }
    })();

    return () => {
      mounted = false;
    };
  }, []);

  // Persist 100% locally in AsyncStorage + debounced cloud push when configured
  useEffect(() => {
    if (!isHydrated) return;

    AsyncStorage.setItem(STORAGE_STATE_KEY, JSON.stringify(state)).catch(() => {
      // ignore local write warning
    });

    if (!isLoggedIn || !cloudConnected || !cloudAccessPin.trim() || !state.profile.phone) return;
    const timer = setTimeout(() => {
      pushAccountToCloud(cloudConfig, state.profile.phone, cloudAccessPin, state)
        .then((res) => setLastCloudSyncAt(res.updatedAt))
        .catch(() => undefined);
    }, 1500);
    return () => clearTimeout(timer);
  }, [state, isHydrated, isLoggedIn, cloudConnected, cloudConfig, cloudAccessPin]);

  const mutateState = useCallback((updater: (prev: AppFullState) => AppFullState) => {
    setState((prev) => {
      const updated = updater(prev);
      const nextIso = new Date().toISOString();
      latestUpdatedAtRef.current = nextIso;
      return {
        ...updated,
        updatedAt: nextIso,
      };
    });
  }, []);

  const theme = useMemo(
    () => resolveActiveTheme(state.profile.preferredTheme, state.profile.isWendyVip),
    [state.profile.preferredTheme, state.profile.isWendyVip]
  );

  const wendyLetterOpen = Boolean(
    isLoggedIn &&
      state.profile.isWendyVip &&
      (!state.profile.wendyLetterSeen || manualLetterOpen)
  );

  const openWendyLetter = useCallback(() => {
    setManualLetterOpen(true);
  }, []);

  const closeWendyLetter = useCallback(() => {
    setManualLetterOpen(false);
    mutateState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        wendyLetterSeen: true,
      },
    }));
  }, [mutateState]);

  const registerUser = useCallback(
    async (params: {
      name: string;
      phone: string;
      email?: string;
      companyName?: string;
      accessPin?: string;
    }) => {
      const cleanName = params.name.trim();
      const cleanPhone = normalizePhoneDigits(params.phone);
      const cleanEmail = (params.email || '').trim();
      const cleanPin = (params.accessPin || '').trim();
      const isWendy = isWendyVipUser(cleanName, cleanPhone);

      if (cleanPin) {
        setCloudAccessPin(cleanPin);
        await AsyncStorage.setItem(STORAGE_ACCESS_PIN_KEY, cleanPin).catch(() => undefined);
      }

      if (isCloudSyncConfigured(cloudConfig) && cleanPin) {
        try {
          const remote = await pullAccountFromCloud(cloudConfig, cleanPhone || params.phone, cleanPin);
          if (remote?.state) {
            const hydratedRemote = sanitizeHydratedState(remote.state);
            setState(hydratedRemote);
            setIsLoggedIn(true);
            setLastCloudSyncAt(remote.updatedAt);
            await AsyncStorage.setItem(STORAGE_AUTH_KEY, JSON.stringify({ isLoggedIn: true }));
            await hapticSuccess();
            showToast({
              title: 'Cuenta sincronizada ☁️',
              message: `Bienvenido de vuelta, ${hydratedRemote.profile.name}.`,
              emoji: '☁️',
              variant: 'success',
            });
            return;
          }
        } catch {
          // continue local-first
        }
      }

      const deterministicUid = isWendy
        ? 'wendy-vip-925717923'
        : cleanPhone
        ? `user-${cleanPhone}`
        : cleanEmail
        ? `user-${cleanEmail.toLowerCase().replace(/[^a-z0-9]/g, '')}`
        : `user-${Date.now()}`;

      const fresh = createInitialAppState({
        uid: deterministicUid,
        name: cleanName,
        phone: cleanPhone || params.phone.trim(),
        email: cleanEmail,
      });
      if (params.companyName?.trim()) {
        fresh.profile.companyName = params.companyName.trim();
      }
      setState(fresh);

      setIsLoggedIn(true);
      await AsyncStorage.setItem(STORAGE_AUTH_KEY, JSON.stringify({ isLoggedIn: true }));
      await hapticSuccess();

      if (isCloudSyncConfigured(cloudConfig) && cleanPin) {
        pushAccountToCloud(cloudConfig, cleanPhone || params.phone, cleanPin, fresh)
          .then((res) => setLastCloudSyncAt(res.updatedAt))
          .catch(() => undefined);
      }

      if (isWendy) {
        setManualLetterOpen(true);
        await scheduleWendyDailyNotificationNative(true);
        const fgMsg = WENDY_FG_NOTIFICATIONS[0];
        showToast(
          {
            title: fgMsg.title,
            message: fgMsg.message,
            emoji: fgMsg.emoji,
            variant: 'wendy',
          },
          6500
        );
      } else {
        const firstName = cleanName.split(/\s+/)[0] || 'Explorador';
        showToast({
          title: `¡Bienvenido, ${firstName}! ✨`,
          message: 'Tu universo financiero Cuen-tita está guardado en tu celular.',
          emoji: '🚀',
          variant: 'success',
        });
      }
    },
    [showToast, cloudConfig]
  );

  const configureCloudSync = useCallback(
    async (
      config: CloudSyncConfig,
      accessPin?: string
    ): Promise<{ ok: boolean; message: string }> => {
      const cleaned: CloudSyncConfig = {
        projectId: config.projectId.trim(),
        apiKey: config.apiKey.trim(),
      };
      setCloudConfig(cleaned);
      await AsyncStorage.setItem(STORAGE_CLOUD_CONFIG_KEY, JSON.stringify(cleaned)).catch(
        () => undefined
      );
      if (accessPin !== undefined) {
        const cleanPin = accessPin.trim();
        setCloudAccessPin(cleanPin);
        await AsyncStorage.setItem(STORAGE_ACCESS_PIN_KEY, cleanPin).catch(() => undefined);
      }
      const res = await testCloudConnection(cleaned);
      showToast({
        title: res.ok ? 'Nube conectada ☁️' : 'Revisa tus credenciales',
        message: res.message,
        variant: res.ok ? 'success' : 'error',
      });
      return res;
    },
    [showToast]
  );

  const syncAccountWithCloud = useCallback(
    async (direction: 'auto' | 'push' | 'pull' = 'auto', overridePin?: string) => {
      const pin = (overridePin ?? cloudAccessPin).trim();
      if (!isCloudSyncConfigured(cloudConfig)) {
        showToast({
          title: 'Configura Firebase primero',
          message: 'Ingresa tu Project ID y API Key en Perfil.',
          variant: 'info',
        });
        return;
      }
      if (!pin) {
        showToast({
          title: 'Falta tu clave personal',
          message: 'Escribe una clave de 4 a 12 caracteres para enlazar iPhone, Android y Web.',
          variant: 'info',
        });
        return;
      }
      setSyncBusy(true);
      try {
        if (overridePin !== undefined) {
          setCloudAccessPin(pin);
          await AsyncStorage.setItem(STORAGE_ACCESS_PIN_KEY, pin).catch(() => undefined);
        }
        if (direction === 'push') {
          const res = await pushAccountToCloud(cloudConfig, state.profile.phone, pin, state);
          setLastCloudSyncAt(res.updatedAt);
          showToast({
            title: 'Cuenta subida ☁️',
            message: 'Ya puedes abrir la misma cuenta en la App Web.',
            variant: 'success',
          });
          return;
        }
        const remote = await pullAccountFromCloud(cloudConfig, state.profile.phone, pin);
        if (direction === 'pull') {
          if (remote?.state) {
            setState(sanitizeHydratedState(remote.state));
            setLastCloudSyncAt(remote.updatedAt);
            showToast({
              title: 'Cuenta actualizada ⬇️',
              message: 'Se cargaron los datos más recientes desde la nube.',
              variant: 'success',
            });
          } else {
            showToast({
              title: 'Sin copia previa',
              message: 'Sube primero tu cuenta desde el otro dispositivo.',
              variant: 'info',
            });
          }
          return;
        }
        if (remote?.state && new Date(remote.updatedAt).getTime() > new Date(state.updatedAt).getTime()) {
          setState(sanitizeHydratedState(remote.state));
          setLastCloudSyncAt(remote.updatedAt);
          showToast({
            title: 'Sincronizado 🔄',
            message: 'Se descargaron cambios más recientes de otro dispositivo.',
            variant: 'success',
          });
        } else {
          const res = await pushAccountToCloud(cloudConfig, state.profile.phone, pin, state);
          setLastCloudSyncAt(res.updatedAt);
          showToast({
            title: 'Sincronizado ✅',
            message: 'Tu cuenta quedó al día para iPhone, Android y Web.',
            variant: 'success',
          });
        }
      } catch (err) {
        showToast({
          title: 'Error al sincronizar',
          message: err instanceof Error ? err.message : 'Intenta nuevamente.',
          variant: 'error',
        });
      } finally {
        setSyncBusy(false);
      }
    },
    [cloudAccessPin, cloudConfig, state, showToast]
  );

  const logoutUser = useCallback(async () => {
    setIsLoggedIn(false);
    setManualLetterOpen(false);
    await AsyncStorage.setItem(STORAGE_AUTH_KEY, JSON.stringify({ isLoggedIn: false }));
    showToast({
      title: 'Sesión cerrada',
      message: 'Tus datos locales siguen protegidos en el dispositivo.',
      emoji: '🔒',
      variant: 'info',
    });
  }, [showToast]);

  const updateProfile = useCallback(
    (patch: Partial<UserProfile>) => {
      let unlockedWendyJustNow = false;
      mutateState((prev) => {
        const nextName = patch.name !== undefined ? patch.name : prev.profile.name;
        const nextPhone = patch.phone !== undefined ? patch.phone : prev.profile.phone;
        const nowWendy = isWendyVipUser(nextName, nextPhone);
        if (nowWendy && !prev.profile.isWendyVip) {
          unlockedWendyJustNow = true;
        }
        const isWendyVip = nowWendy || prev.profile.isWendyVip;
        return {
          ...prev,
          profile: {
            ...prev.profile,
            ...patch,
            isWendyVip,
            preferredTheme: unlockedWendyJustNow
              ? 'wendy_rose'
              : patch.preferredTheme ?? prev.profile.preferredTheme,
            wendyLetterSeen: unlockedWendyJustNow
              ? false
              : patch.wendyLetterSeen ?? prev.profile.wendyLetterSeen,
          },
        };
      });

      if (unlockedWendyJustNow) {
        setManualLetterOpen(true);
        scheduleWendyDailyNotificationNative(true).catch(() => {});
        const fgMsg = WENDY_FG_NOTIFICATIONS[0];
        showToast(
          {
            title: fgMsg.title,
            message: fgMsg.message,
            emoji: fgMsg.emoji,
            variant: 'wendy',
          },
          6500
        );
      }
    },
    [mutateState, showToast]
  );

  const setActiveMode = useCallback(
    (mode: AccountMode) => {
      hapticMedium();
      mutateState((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          activeMode: mode,
        },
      }));
    },
    [mutateState]
  );

  const setPreferredTone = useCallback(
    (tone: AssistantTone) => {
      hapticMedium();
      mutateState((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          preferredTone: tone,
        },
      }));
    },
    [mutateState]
  );

  const setPreferredTheme = useCallback(
    (themeId: AppThemeId) => {
      hapticMedium();
      mutateState((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          preferredTheme: themeId === 'wendy_rose' && !prev.profile.isWendyVip ? 'original' : themeId,
        },
      }));
    },
    [mutateState]
  );

  const setOpeningBalance = useCallback(
    (currency: CurrencyCode, amount: number) => {
      mutateState((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          openingBalances: {
            ...prev.profile.openingBalances,
            [currency]: Number.isFinite(amount) ? Math.round(amount * 100) / 100 : 0,
          },
        },
      }));
    },
    [mutateState]
  );

  const updateAppLock = useCallback(
    (patch: Partial<AppLockSettings>) => {
      mutateState((prev) => ({
        ...prev,
        appLock: {
          enabled: false,
          biometricsEnabled: false,
          patternEnabled: false,
          lockOnBackground: true,
          ...(prev.appLock || {}),
          ...patch,
        },
      }));
    },
    [mutateState]
  );

  const exportLocalBackup = useCallback(async () => {
    try {
      const json = serializeLocalBackup(state);
      const fileUri = `${FileSystem.documentDirectory}cuen-tita-respaldo-${new Date()
        .toISOString()
        .slice(0, 10)}.json`;
      await FileSystem.writeAsStringAsync(fileUri, json, {
        encoding: FileSystem.EncodingType.UTF8,
      });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(fileUri, {
          mimeType: 'application/json',
          dialogTitle: 'Guardar respaldo local de Cuen-tita',
        });
      }
      showToast({
        title: 'Respaldo creado',
        message: 'Guarda el archivo en tus Archivos o iCloud Drive si cambias de celular.',
        emoji: '💾',
        variant: 'success',
      });
    } catch {
      showToast({
        title: 'No se pudo exportar',
        message: 'Inténtalo nuevamente.',
        variant: 'error',
      });
    }
  }, [showToast, state]);

  const importLocalBackup = useCallback(async (): Promise<boolean> => {
    try {
      const picked = await DocumentPicker.getDocumentAsync({
        type: 'application/json',
        copyToCacheDirectory: true,
      });
      if (picked.canceled || !picked.assets[0]?.uri) return false;
      const raw = await FileSystem.readAsStringAsync(picked.assets[0].uri, {
        encoding: FileSystem.EncodingType.UTF8,
      });
      const restored = sanitizeHydratedState(parseLocalBackup(raw));
      setState(restored);
      setIsLoggedIn(true);
      await AsyncStorage.setItem(STORAGE_AUTH_KEY, JSON.stringify({ isLoggedIn: true }));
      showToast({
        title: 'Cuenta restaurada',
        message: `Se cargó la cuenta de ${restored.profile.name} (${restored.transactions.length} movimientos).`,
        emoji: '✅',
        variant: 'success',
      });
      return true;
    } catch (err) {
      showToast({
        title: 'Archivo no válido',
        message: err instanceof Error ? err.message : 'No se pudo leer el respaldo.',
        variant: 'error',
      });
      return false;
    }
  }, [showToast]);

  const resetAllDataToZero = useCallback(() => {
    mutateState((prev) => {
      const clean = createInitialAppState({
        uid: prev.profile.uid,
        name: prev.profile.name,
        phone: prev.profile.phone,
        email: prev.profile.email,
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
      };
    });
    showToast({
      title: 'Datos borrados desde cero ✨',
      message: 'Tus gastos, saldos y racha empezaron nuevamente en 0.',
      variant: 'success',
    });
  }, [mutateState, showToast]);

  const addTransaction = useCallback(
    (
      tx: Omit<TransactionItem, 'id' | 'dateIso'> & { dateIso?: string },
      options?: { silentToast?: boolean }
    ): TransactionItem => {
      const created: TransactionItem = {
        ...tx,
        id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        dateIso: tx.dateIso || new Date().toISOString(),
        amount: Math.round(Math.abs(Number(tx.amount) || 0) * 100) / 100,
      };

      mutateState((prev) => {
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
        };
      });

      if (!options?.silentToast) {
        const reply = buildToneFeedback(
          state.profile.preferredTone,
          created,
          state.profile.isWendyVip
        );
        showToast({
          title: created.type === 'income' ? 'Ingreso registrado' : 'Gasto registrado',
          message: reply,
          emoji: created.type === 'income' ? '💰' : '✨',
          variant: state.profile.isWendyVip ? 'wendy' : 'success',
        });
      }

      return created;
    },
    [mutateState, showToast, state.profile.isWendyVip, state.profile.preferredTone]
  );

  const deleteTransaction = useCallback(
    (id: string) => {
      mutateState((prev) => {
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
        };
      });
    },
    [mutateState]
  );

  const updateCategoryBudget = useCallback(
    (categoryId: string, monthlyBudget: number) => {
      mutateState((prev) => ({
        ...prev,
        categories: prev.categories.map((c) =>
          c.id === categoryId
            ? { ...c, monthlyBudget: Math.max(0, Math.round(monthlyBudget * 100) / 100) }
            : c
        ),
      }));
    },
    [mutateState]
  );

  const addSavingsGoal = useCallback(
    (goal: {
      name: string;
      targetAmount: number;
      currency: CurrencyCode;
      deadlineIso?: string;
      color?: string;
      iconAsset?: string;
    }) => {
      const item: SavingsGoal = {
        id: `goal-${Date.now()}`,
        name: goal.name.trim(),
        targetAmount: Math.max(1, Math.round(goal.targetAmount * 100) / 100),
        currentAmount: 0,
        currency: goal.currency,
        deadlineIso: goal.deadlineIso,
        iconAsset: goal.iconAsset || 'ahorro.png',
        color: goal.color || '#4ade80',
        mode: state.profile.activeMode,
        installments: [],
      };
      mutateState((prev) => ({
        ...prev,
        savingsGoals: [item, ...prev.savingsGoals],
      }));
    },
    [mutateState, state.profile.activeMode]
  );

  const addSavingsInstallment = useCallback(
    (goalId: string, amount: number, note?: string) => {
      const safeAmount = Math.max(0.01, Math.round(amount * 100) / 100);
      mutateState((prev) => ({
        ...prev,
        savingsGoals: prev.savingsGoals.map((g) => {
          if (g.id !== goalId) return g;
          return {
            ...g,
            currentAmount: Math.round((g.currentAmount + safeAmount) * 100) / 100,
            installments: [
              {
                id: `inst-${Date.now()}`,
                amount: safeAmount,
                dateIso: new Date().toISOString(),
                note: note?.trim() || 'Aporte a alcancía',
              },
              ...g.installments,
            ],
          };
        }),
      }));
    },
    [mutateState]
  );

  const deleteSavingsGoal = useCallback(
    (goalId: string) => {
      mutateState((prev) => ({
        ...prev,
        savingsGoals: prev.savingsGoals.filter((g) => g.id !== goalId),
      }));
    },
    [mutateState]
  );

  const addFixedExpense = useCallback(
    (item: {
      name: string;
      amount: number;
      currency: CurrencyCode;
      categoryId: string;
      dueDayOfMonth: number;
    }) => {
      const created: FixedExpense = {
        id: `fix-${Date.now()}`,
        name: item.name.trim(),
        amount: Math.max(0.01, Math.round(item.amount * 100) / 100),
        currency: item.currency,
        categoryId: item.categoryId,
        dueDayOfMonth: Math.min(31, Math.max(1, Math.round(item.dueDayOfMonth))),
        paidMonths: [],
        mode: state.profile.activeMode,
        autoRemind: true,
      };
      mutateState((prev) => ({
        ...prev,
        fixedExpenses: [created, ...prev.fixedExpenses],
      }));
    },
    [mutateState, state.profile.activeMode]
  );

  const toggleFixedExpensePaid = useCallback(
    (id: string, yearMonth: string) => {
      let markedPaidItem: FixedExpense | null = null;
      mutateState((prev) => ({
        ...prev,
        fixedExpenses: prev.fixedExpenses.map((f) => {
          if (f.id !== id) return f;
          const alreadyPaid = f.paidMonths.includes(yearMonth);
          if (!alreadyPaid) {
            markedPaidItem = f;
          }
          return {
            ...f,
            paidMonths: alreadyPaid
              ? f.paidMonths.filter((m) => m !== yearMonth)
              : [...f.paidMonths, yearMonth],
          };
        }),
      }));

      if (markedPaidItem) {
        const item = markedPaidItem as FixedExpense;
        addTransaction({
          type: 'spent',
          amount: item.amount,
          currency: item.currency,
          categoryId: item.categoryId,
          description: `Pago fijo: ${item.name}`,
          mode: item.mode,
          source: 'manual',
        });
      }
    },
    [addTransaction, mutateState]
  );

  const deleteFixedExpense = useCallback(
    (id: string) => {
      mutateState((prev) => ({
        ...prev,
        fixedExpenses: prev.fixedExpenses.filter((f) => f.id !== id),
      }));
    },
    [mutateState]
  );

  const addReceivable = useCallback(
    (item: {
      debtorName: string;
      debtorPhone?: string;
      concept: string;
      amount: number;
      currency: CurrencyCode;
      dueDateIso?: string;
    }) => {
      const created: ReceivableItem = {
        id: `rec-${Date.now()}`,
        debtorName: item.debtorName.trim(),
        debtorPhone: item.debtorPhone?.trim(),
        concept: item.concept.trim(),
        amount: Math.max(0.01, Math.round(item.amount * 100) / 100),
        paidAmount: 0,
        currency: item.currency,
        dueDateIso: item.dueDateIso,
        status: 'pending',
        mode: state.profile.activeMode,
        createdAt: new Date().toISOString(),
      };
      mutateState((prev) => ({
        ...prev,
        receivables: [created, ...prev.receivables],
      }));
    },
    [mutateState, state.profile.activeMode]
  );

  const registerReceivablePayment = useCallback(
    (id: string, paymentAmount: number) => {
      const safePay = Math.max(0.01, Math.round(paymentAmount * 100) / 100);
      let targetRec: ReceivableItem | null = null;
      let actualApplied = 0;

      mutateState((prev) => ({
        ...prev,
        receivables: prev.receivables.map((r) => {
          if (r.id !== id) return r;
          targetRec = r;
          const remaining = Math.max(0, r.amount - r.paidAmount);
          actualApplied = Math.min(remaining, safePay);
          const nextPaid = Math.round((r.paidAmount + actualApplied) * 100) / 100;
          const status: ReceivableItem['status'] =
            nextPaid >= r.amount ? 'paid' : nextPaid > 0 ? 'partial' : 'pending';
          return {
            ...r,
            paidAmount: nextPaid,
            status,
          };
        }),
      }));

      if (targetRec && actualApplied > 0) {
        const rec = targetRec as ReceivableItem;
        addTransaction({
          type: 'income',
          amount: actualApplied,
          currency: rec.currency,
          categoryId: 'otros_ingresos',
          description: `Cobro a ${rec.debtorName} · ${rec.concept}`,
          mode: rec.mode,
          source: 'manual',
        });
      }
    },
    [addTransaction, mutateState]
  );

  const deleteReceivable = useCallback(
    (id: string) => {
      mutateState((prev) => ({
        ...prev,
        receivables: prev.receivables.filter((r) => r.id !== id),
      }));
    },
    [mutateState]
  );

  const addRecurringIncome = useCallback(
    (item: { name: string; amount: number; currency: CurrencyCode; dayOfMonth: number }) => {
      const created: RecurringIncome = {
        id: `inc-${Date.now()}`,
        name: item.name.trim(),
        amount: Math.max(0.01, Math.round(item.amount * 100) / 100),
        currency: item.currency,
        dayOfMonth: Math.min(31, Math.max(1, Math.round(item.dayOfMonth))),
        mode: state.profile.activeMode,
      };
      mutateState((prev) => ({
        ...prev,
        recurringIncomes: [created, ...prev.recurringIncomes],
      }));
    },
    [mutateState, state.profile.activeMode]
  );

  const deleteRecurringIncome = useCallback(
    (id: string) => {
      mutateState((prev) => ({
        ...prev,
        recurringIncomes: prev.recurringIncomes.filter((i) => i.id !== id),
      }));
    },
    [mutateState]
  );

  const connectDuoPartner = useCallback(
    (params: {
      partnerName: string;
      partnerEmail?: string;
      sharedMonthlyBudget?: number;
      splitRatioUser?: number;
    }) => {
      mutateState((prev) => ({
        ...prev,
        duo: {
          ...prev.duo,
          connected: true,
          partnerName: params.partnerName.trim(),
          partnerEmail: params.partnerEmail?.trim(),
          sharedMonthlyBudget:
            params.sharedMonthlyBudget !== undefined
              ? Math.max(0, params.sharedMonthlyBudget)
              : prev.duo.sharedMonthlyBudget,
          splitRatioUser:
            params.splitRatioUser !== undefined
              ? Math.min(100, Math.max(0, Math.round(params.splitRatioUser)))
              : prev.duo.splitRatioUser,
        },
      }));
    },
    [mutateState]
  );

  const disconnectDuoPartner = useCallback(() => {
    mutateState((prev) => ({
      ...prev,
      duo: {
        ...prev.duo,
        connected: false,
        partnerName: undefined,
        partnerEmail: undefined,
      },
    }));
  }, [mutateState]);

  const addDuoSharedExpense = useCallback(
    (description: string, amount: number, paidBy: 'me' | 'partner') => {
      const safeAmount = Math.max(0.01, Math.round(amount * 100) / 100);
      mutateState((prev) => ({
        ...prev,
        duo: {
          ...prev.duo,
          sharedExpenses: [
            {
              id: `duo-exp-${Date.now()}`,
              description: description.trim(),
              amount: safeAmount,
              paidBy,
              dateIso: new Date().toISOString(),
            },
            ...prev.duo.sharedExpenses,
          ],
        },
      }));
    },
    [mutateState]
  );

  const uploadPhoto = useCallback(
    async (_productId: string, dataUrl: string): Promise<string> => dataUrl,
    []
  );

  const upsertWendyProduct = useCallback(
    (draft: Partial<CatalogProduct> & { nombre: string; precio: number }): CatalogProduct => {
      const normalized = normalizeCatalogProduct(draft, state.wendyCatalog);
      mutateState((prev) => {
        const exists = prev.wendyCatalog.some((p) => p.id === normalized.id);
        return {
          ...prev,
          wendyCatalog: exists
            ? prev.wendyCatalog.map((p) => (p.id === normalized.id ? normalized : p))
            : [normalized, ...prev.wendyCatalog],
        };
      });
      return normalized;
    },
    [mutateState, state.wendyCatalog]
  );

  const deleteWendyProduct = useCallback(
    (productId: string) => {
      mutateState((prev) => ({
        ...prev,
        wendyCatalog: prev.wendyCatalog.filter((p) => p.id !== productId),
      }));
    },
    [mutateState]
  );

  const saveWendyQuote = useCallback(
    (quote: QuoteRecord) => {
      mutateState((prev) => {
        const exists = prev.wendyQuotes.some((q) => q.id === quote.id);
        const nextQuotes = exists
          ? prev.wendyQuotes.map((q) => (q.id === quote.id ? quote : q))
          : [quote, ...prev.wendyQuotes];

        const cleanClientName = quote.cliente.nombre?.trim();
        const nextClients =
          cleanClientName &&
          !prev.wendyClients.some(
            (c) => c.nombre.toLowerCase() === cleanClientName.toLowerCase()
          )
            ? [{ ...quote.cliente, id: `cli-${Date.now()}` }, ...prev.wendyClients]
            : prev.wendyClients;

        return {
          ...prev,
          wendyQuotes: nextQuotes,
          wendyClients: nextClients,
        };
      });
    },
    [mutateState]
  );

  const deleteWendyQuote = useCallback(
    (quoteId: string) => {
      mutateState((prev) => ({
        ...prev,
        wendyQuotes: prev.wendyQuotes.filter((q) => q.id !== quoteId),
      }));
    },
    [mutateState]
  );

  const acceptWendyQuoteSale = useCallback(
    (quote: QuoteRecord): AcceptQuoteSaleResult => {
      const result = acceptQuoteAndGenerateSale(quote, state.wendyCatalog);
      mutateState((prev) => {
        const exists = prev.wendyQuotes.some((q) => q.id === result.updatedQuote.id);
        return {
          ...prev,
          wendyCatalog: result.updatedInventory,
          wendyQuotes: exists
            ? prev.wendyQuotes.map((q) =>
                q.id === result.updatedQuote.id ? result.updatedQuote : q
              )
            : [result.updatedQuote, ...prev.wendyQuotes],
          wendyWorkOrders: [result.workOrder, ...prev.wendyWorkOrders],
          transactions: [result.saleTransaction, ...prev.transactions],
          profile: {
            ...prev.profile,
            rankingPoints: prev.profile.rankingPoints + 15,
          },
        };
      });

      hapticSuccess();
      showToast(
        {
          title: `¡Venta ${result.updatedQuote.numero} contabilizada! 💎`,
          message: `Stock descontado, orden creada e ingreso registrado en Modo Empresa.`,
          emoji: '💖',
          variant: 'wendy',
        },
        5500
      );

      return result;
    },
    [mutateState, showToast, state.wendyCatalog]
  );

  const toggleWorkOrderItemDispatched = useCallback(
    (workOrderId: string, itemId: string) => {
      mutateState((prev) => ({
        ...prev,
        wendyWorkOrders: prev.wendyWorkOrders.map((wo) => {
          if (wo.id !== workOrderId) return wo;
          const items = wo.items.map((it) =>
            it.id === itemId ? { ...it, despachado: !it.despachado } : it
          );
          const allDone = items.length > 0 && items.every((it) => it.despachado);
          const anyDone = items.some((it) => it.despachado);
          return {
            ...wo,
            items,
            estado: allDone ? 'Entregado' : anyDone ? 'En Proceso' : 'Por Despachar',
          };
        }),
      }));
    },
    [mutateState]
  );

  const advanceWorkOrderStatus = useCallback(
    (workOrderId: string) => {
      mutateState((prev) => ({
        ...prev,
        wendyWorkOrders: prev.wendyWorkOrders.map((wo) => {
          if (wo.id !== workOrderId) return wo;
          const nextStatus: typeof wo.estado =
            wo.estado === 'Por Despachar'
              ? 'En Proceso'
              : wo.estado === 'En Proceso'
              ? 'Entregado'
              : 'Entregado';
          return { ...wo, estado: nextStatus };
        }),
      }));
    },
    [mutateState]
  );

  const triggerWendyFgNotification = useCallback(
    async (customItem?: WendyNotificationItem) => {
      const picked =
        customItem ||
        pickWendyDailyNotification(
          new Date().getHours(),
          Math.floor(Math.random() * WENDY_FG_NOTIFICATIONS.length)
        );

      const logItem: WendyNotificationItem = {
        ...picked,
        id: `fg-live-${Date.now()}`,
        createdAt: new Date().toISOString(),
        read: false,
      };

      mutateState((prev) => ({
        ...prev,
        wendyNotificationsLog: [logItem, ...prev.wendyNotificationsLog],
      }));

      await hapticSuccess();
      await sendInstantLocalNotificationNative(picked.title, picked.message, 'wendy');

      showToast(
        {
          title: picked.title,
          message: picked.message,
          emoji: picked.emoji,
          variant: 'wendy',
        },
        6200
      );
    },
    [mutateState, showToast]
  );

  const enableDailyPushReminders = useCallback(async (): Promise<boolean> => {
    const ok = await scheduleSmartStreakRemindersNative({
      userName: state.profile.name,
      streakDays: state.profile.streakDays,
      tone: state.profile.preferredTone,
      isWendyVip: state.profile.isWendyVip,
      sendWelcomeNow: true,
    });

    if (ok) {
      showToast({
        title: state.profile.isWendyVip
          ? 'Notificaciones Pop-up de F.G activas 💖'
          : 'Notificaciones Pop-up de racha activas 🔔',
        message: state.profile.isWendyVip
          ? 'Recibirás avisos pop-up a las 9:00 a. m., 2:30 p. m. y 8:30 p. m. en tu celular.'
          : 'Programados 3 avisos pop-up diarios (9:00 a. m., 2:30 p. m. y 8:30 p. m.) para cuidar tu racha.',
        emoji: state.profile.isWendyVip ? '💌' : '🔔',
        variant: state.profile.isWendyVip ? 'wendy' : 'success',
      });
    } else {
      showToast({
        title: 'Permiso de notificaciones pendiente',
        message: 'Activa las notificaciones para Cuen-tita en los ajustes de tu teléfono.',
        emoji: '⚠️',
        variant: 'info',
      });
    }
    return ok;
  }, [
    showToast,
    state.profile.isWendyVip,
    state.profile.name,
    state.profile.preferredTone,
    state.profile.streakDays,
  ]);

  const value = useMemo<MobileStoreContextValue>(
    () => ({
      state,
      theme,
      isHydrated,
      isLoggedIn,
      toast,
      wendyLetterOpen,
      cloudConfig,
      cloudConnected,
      cloudAccessPin,
      lastCloudSyncAt,
      syncBusy,
      showToast,
      dismissToast,
      openWendyLetter,
      closeWendyLetter,
      registerUser,
      logoutUser,
      configureCloudSync,
      syncAccountWithCloud,
      updateProfile,
      setActiveMode,
      setPreferredTone,
      setPreferredTheme,
      setOpeningBalance,
      updateAppLock,
      exportLocalBackup,
      importLocalBackup,
      resetAllDataToZero,
      addTransaction,
      deleteTransaction,
      updateCategoryBudget,
      addSavingsGoal,
      addSavingsInstallment,
      deleteSavingsGoal,
      addFixedExpense,
      toggleFixedExpensePaid,
      deleteFixedExpense,
      addReceivable,
      registerReceivablePayment,
      deleteReceivable,
      addRecurringIncome,
      deleteRecurringIncome,
      connectDuoPartner,
      disconnectDuoPartner,
      addDuoSharedExpense,
      uploadPhoto,
      upsertWendyProduct,
      deleteWendyProduct,
      saveWendyQuote,
      deleteWendyQuote,
      acceptWendyQuoteSale,
      toggleWorkOrderItemDispatched,
      advanceWorkOrderStatus,
      triggerWendyFgNotification,
      enableDailyPushReminders,
    }),
    [
      state,
      theme,
      isHydrated,
      isLoggedIn,
      toast,
      wendyLetterOpen,
      cloudConfig,
      cloudConnected,
      cloudAccessPin,
      lastCloudSyncAt,
      syncBusy,
      showToast,
      dismissToast,
      openWendyLetter,
      closeWendyLetter,
      registerUser,
      logoutUser,
      configureCloudSync,
      syncAccountWithCloud,
      updateProfile,
      setActiveMode,
      setPreferredTone,
      setPreferredTheme,
      setOpeningBalance,
      updateAppLock,
      exportLocalBackup,
      importLocalBackup,
      resetAllDataToZero,
      addTransaction,
      deleteTransaction,
      updateCategoryBudget,
      addSavingsGoal,
      addSavingsInstallment,
      deleteSavingsGoal,
      addFixedExpense,
      toggleFixedExpensePaid,
      deleteFixedExpense,
      addReceivable,
      registerReceivablePayment,
      deleteReceivable,
      addRecurringIncome,
      deleteRecurringIncome,
      connectDuoPartner,
      disconnectDuoPartner,
      addDuoSharedExpense,
      uploadPhoto,
      upsertWendyProduct,
      deleteWendyProduct,
      saveWendyQuote,
      deleteWendyQuote,
      acceptWendyQuoteSale,
      toggleWorkOrderItemDispatched,
      advanceWorkOrderStatus,
      triggerWendyFgNotification,
      enableDailyPushReminders,
    ]
  );

  return <MobileStoreContext.Provider value={value}>{children}</MobileStoreContext.Provider>;
}

export function useMobileStore(): MobileStoreContextValue {
  const ctx = useContext(MobileStoreContext);
  if (!ctx) {
    throw new Error('useMobileStore must be used inside MobileStoreProvider');
  }
  return ctx;
}
