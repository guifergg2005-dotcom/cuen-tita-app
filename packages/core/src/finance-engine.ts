import type {
  AccountMode,
  AppFullState,
  AssistantTone,
  CategoryItem,
  CurrencyCode,
  CurrencyInfo,
  TransactionItem,
  UniverseWorldId,
  UserProfile,
} from './types';
import { isWendyVipUser, WENDY_FG_NOTIFICATIONS } from './wendy-vip';
import { round2 } from './coty-ya';

export const APP_BRAND = {
  name: 'Cuen-tita',
  tagline: 'Tu dinero, bajo control',
  creator: 'F.G',
  version: '2.0.0',
} as const;

export const CURRENCIES: Record<CurrencyCode, CurrencyInfo> = {
  PEN: { code: 'PEN', symbol: 'S/', name: 'Soles peruanos', country: 'Perú', flag: '🇵🇪' },
  USD: { code: 'USD', symbol: '$', name: 'Dólares americanos', country: 'EE. UU.', flag: '🇺🇸' },
  EUR: { code: 'EUR', symbol: '€', name: 'Euros', country: 'España', flag: '🇪🇸' },
  MXN: { code: 'MXN', symbol: 'MX$', name: 'Pesos mexicanos', country: 'México', flag: '🇲🇽' },
  COP: { code: 'COP', symbol: 'COL$', name: 'Pesos colombianos', country: 'Colombia', flag: '🇨🇴' },
  CLP: { code: 'CLP', symbol: 'CLP$', name: 'Pesos chilenos', country: 'Chile', flag: '🇨🇱' },
};

export function formatMoney(amount: number, currency: CurrencyCode = 'PEN'): string {
  const info = CURRENCIES[currency] ?? CURRENCIES.PEN;
  const formatted = Math.abs(Number(amount) || 0).toLocaleString('es-PE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return amount < 0 ? `-${info.symbol} ${formatted}` : `${info.symbol} ${formatted}`;
}

export const ASSISTANT_TONES: Record<
  AssistantTone,
  {
    id: AssistantTone;
    name: string;
    subtitle: string;
    emoji: string;
    accentColor: string;
    sampleReply: string;
  }
> = {
  carino: {
    id: 'carino',
    name: 'Cariño',
    subtitle: 'Cálido y cariñoso, siempre pendiente de ti.',
    emoji: '💖',
    accentColor: '#f472b6',
    sampleReply: 'Holi ✨, anoté tu gasto con mucho cuidado. ¡Vas súper bien hoy, cuídate un poquito!',
  },
  pana: {
    id: 'pana',
    name: 'Pana',
    subtitle: 'Un pata de confianza, al natural.',
    emoji: '💛',
    accentColor: '#eab308',
    sampleReply: 'Listo causa, ya quedó anotado al toque. Vamos tranqui pero atentos con el mes.',
  },
  sargento: {
    id: 'sargento',
    name: 'Sargento',
    subtitle: 'Directo y sin rodeos. Te jala las orejas.',
    emoji: '❤️',
    accentColor: '#ef4444',
    sampleReply: 'Anotado. Ojo con esos gastos hormiga hoy: ¡disciplina que el mes todavía no acaba!',
  },
};

export interface UniverseWorldMeta {
  id: UniverseWorldId;
  label: string;
  description: string;
  iconAsset: string;
  exclusiveWendy?: boolean;
}

export const UNIVERSE_WORLDS: UniverseWorldMeta[] = [
  { id: 'resumen', label: 'Resumen', description: 'Lo que entra, sale y te queda', iconAsset: 'resumen.png' },
  { id: 'ahorro', label: 'Ahorro', description: 'Tus metas y alcancías con progreso', iconAsset: 'ahorro.png' },
  { id: 'analitica', label: 'Analítica', description: 'En qué y qué día gastas más', iconAsset: 'analisis.png' },
  { id: 'como_vas', label: 'Cómo vas', description: 'Presupuestos vs. el mes pasado', iconAsset: 'como-vas.png' },
  { id: 'cobros', label: 'Cobros', description: 'Quién te debe y cuándo vence', iconAsset: 'cobrar.png' },
  { id: 'proyeccion', label: 'Proyección', description: 'Cuánto te sobrará a fin de mes', iconAsset: 'proyeccion.png' },
  { id: 'fijos', label: 'Fijos del mes', description: 'Alquiler, luz, internet y suscripciones', iconAsset: 'fijos.png' },
  { id: 'ranking', label: 'Ranking', description: 'Tu racha diaria y puntaje mensual', iconAsset: 'trofeo-3d.png' },
  { id: 'duo', label: 'Dúo', description: 'Gastos compartidos en pareja o socio', iconAsset: 'duo.png' },
  { id: 'ajustes', label: 'Ajustes', description: 'Perfil, modo Empresa, monedas y tono', iconAsset: '3d-financial-management.png' },
];

export const WENDY_EXCLUSIVE_WORLDS: UniverseWorldMeta[] = [
  {
    id: 'wendy_catalogo',
    label: 'Mi Catálogo',
    description: 'Tus productos, fotos, combos y precios exclusivos',
    iconAsset: '3d-money-bag.png',
    exclusiveWendy: true,
  },
  {
    id: 'wendy_ventas',
    label: 'Ventas Coty Ya',
    description: 'Cotizador Seryver G&G, PDFs y cierre de ventas',
    iconAsset: '3d-edc-machine.png',
    exclusiveWendy: true,
  },
];

export const DEFAULT_CATEGORIES: CategoryItem[] = [
  { id: 'alimentacion', name: 'Alimentación', emoji: '🍔', iconAsset: '3d-money-cash.png', color: '#f59e0b', type: 'spent', modeScope: 'both', monthlyBudget: 900 },
  { id: 'transporte', name: 'Transporte', emoji: '🚗', iconAsset: 'proyeccion.png', color: '#3b82f6', type: 'spent', modeScope: 'both', monthlyBudget: 400, taxDeductible: true },
  { id: 'servicios', name: 'Servicios', emoji: '💡', iconAsset: 'fijos.png', color: '#8b5cf6', type: 'spent', modeScope: 'both', monthlyBudget: 350, taxDeductible: true },
  { id: 'compras', name: 'Compras', emoji: '🛒', iconAsset: '3d-money-card.png', color: '#10b981', type: 'spent', modeScope: 'both', monthlyBudget: 500 },
  { id: 'entretenimiento', name: 'Entretenimiento', emoji: '🎬', iconAsset: 'luna.png', color: '#ec4899', type: 'spent', modeScope: 'personal', monthlyBudget: 250 },
  { id: 'salud', name: 'Salud', emoji: '💊', iconAsset: 'ahorro.png', color: '#14b8a6', type: 'spent', modeScope: 'personal', monthlyBudget: 300 },
  { id: 'insumos_empresa', name: 'Mercadería / Insumos', emoji: '📦', iconAsset: '3d-accounting.png', color: '#f97316', type: 'spent', modeScope: 'empresa', monthlyBudget: 2500, taxDeductible: true },
  { id: 'operaciones_empresa', name: 'Operación / Logística', emoji: '🏢', iconAsset: '3d-payment-deadline.png', color: '#6366f1', type: 'spent', modeScope: 'empresa', monthlyBudget: 1200, taxDeductible: true },
  { id: 'sueldo', name: 'Sueldo / Honorarios', emoji: '💰', iconAsset: 'balance.png', color: '#22c55e', type: 'income', modeScope: 'personal' },
  { id: 'ventas_negocio', name: 'Ventas', emoji: '💎', iconAsset: '3d-edc-machine.png', color: '#ec4899', type: 'income', modeScope: 'empresa' },
  { id: 'otros_ingresos', name: 'Otros Ingresos', emoji: '✨', iconAsset: '3d-money-exchange.png', color: '#34d399', type: 'income', modeScope: 'both' },
];

export interface CurrencyBalanceSummary {
  currency: CurrencyCode;
  openingBalance: number;
  totalIncome: number;
  totalSpent: number;
  available: number;
  transactionCount: number;
}

export function toLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function extractLocalDateKey(dateIso: string): string {
  if (!dateIso) return '';
  // Plain YYYY-MM-DD date string
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateIso)) return dateIso;
  const parsed = new Date(dateIso);
  if (!Number.isNaN(parsed.getTime())) {
    return toLocalDateKey(parsed);
  }
  return dateIso.slice(0, 10);
}

/**
 * Calcula la racha real de días consecutivos con al menos 1 movimiento registrado.
 * Si no hay movimientos, devuelve 0 (racha desde cero).
 */
export function computeRealStreakDays(
  transactions: TransactionItem[],
  referenceDate: Date = new Date()
): number {
  if (!transactions || transactions.length === 0) return 0;

  const activeDays = new Set<string>();
  for (const tx of transactions) {
    const key = extractLocalDateKey(tx.dateIso);
    if (key) activeDays.add(key);
  }
  if (activeDays.size === 0) return 0;

  const cursor = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );

  // Si hoy todavía no registra, permite mantener la racha si registró ayer
  if (!activeDays.has(toLocalDateKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
    if (!activeDays.has(toLocalDateKey(cursor))) {
      return 0;
    }
  }

  let streak = 0;
  while (activeDays.has(toLocalDateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

/**
 * Devuelve un arreglo de 7 booleanos [L, M, M, J, V, S, D] indicando qué días
 * de la semana actual el usuario registró movimientos reales.
 */
export function computeWeekActivityFlags(
  transactions: TransactionItem[],
  referenceDate: Date = new Date()
): boolean[] {
  const activeDays = new Set<string>();
  for (const tx of transactions || []) {
    const key = extractLocalDateKey(tx.dateIso);
    if (key) activeDays.add(key);
  }

  const mondayOffset = (referenceDate.getDay() + 6) % 7; // 0 = Lunes .. 6 = Domingo
  const monday = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate() - mondayOffset
  );

  return Array.from({ length: 7 }, (_, idx) => {
    const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + idx);
    return activeDays.has(toLocalDateKey(d));
  });
}

export function computeRealRankingStats(
  transactions: TransactionItem[],
  referenceDate: Date = new Date()
): { streakDays: number; rankingPoints: number; rankingPosition: number } {
  const streakDays = computeRealStreakDays(transactions, referenceDate);
  const txCount = transactions?.length || 0;
  const rankingPoints = txCount * 5 + streakDays * 10;
  const rankingPosition = rankingPoints === 0 ? 0 : Math.max(1, 50 - Math.floor(rankingPoints / 15));
  return { streakDays, rankingPoints, rankingPosition };
}

/**
 * Calcula los saldos por moneda SIN mezclar monedas entre sí (regla de oro de Y Altoque)
 * y filtrando por el modo activo (Personal vs Empresa) y opcionalmente mes YYYY-MM.
 */
export function computeBalancesByCurrency(
  transactions: TransactionItem[],
  mode: AccountMode,
  openingBalances: Partial<Record<CurrencyCode, number>> = {},
  yearMonth?: string
): CurrencyBalanceSummary[] {
  const modeTxs = transactions.filter((t) => t.mode === mode);
  const filtered = yearMonth
    ? modeTxs.filter((t) => t.dateIso.startsWith(yearMonth))
    : modeTxs;

  const currenciesSet = new Set<CurrencyCode>(['PEN', 'USD']);
  for (const t of modeTxs) currenciesSet.add(t.currency);
  for (const k of Object.keys(openingBalances) as CurrencyCode[]) {
    if ((openingBalances[k] ?? 0) !== 0) currenciesSet.add(k);
  }

  return Array.from(currenciesSet).map((currency) => {
    const txs = filtered.filter((t) => t.currency === currency);
    const totalIncome = round2(
      txs
        .filter((t) => t.type === 'income')
        .reduce((acc, t) => acc + Math.max(0, Number(t.amount) || 0), 0)
    );
    const totalSpent = round2(
      txs
        .filter((t) => t.type === 'spent')
        .reduce((acc, t) => acc + Math.max(0, Number(t.amount) || 0), 0)
    );
    const opening = mode === 'personal' ? round2(Number(openingBalances[currency] || 0)) : 0;
    return {
      currency,
      openingBalance: opening,
      totalIncome,
      totalSpent,
      available: round2(opening + totalIncome - totalSpent),
      transactionCount: txs.length,
    };
  });
}

export interface CategoryBreakdownSlice {
  categoryId: string;
  name: string;
  emoji: string;
  color: string;
  amount: number;
  percentage: number;
  budget?: number;
}

export function computeCategoryBreakdown(
  transactions: TransactionItem[],
  categories: CategoryItem[],
  mode: AccountMode,
  currency: CurrencyCode = 'PEN',
  yearMonth?: string
): CategoryBreakdownSlice[] {
  const spentTxs = transactions.filter(
    (t) =>
      t.mode === mode &&
      t.type === 'spent' &&
      t.currency === currency &&
      (!yearMonth || t.dateIso.startsWith(yearMonth))
  );

  const totalSpent = spentTxs.reduce((acc, t) => acc + Number(t.amount || 0), 0);
  if (totalSpent <= 0) return [];

  const grouped = new Map<string, number>();
  for (const tx of spentTxs) {
    grouped.set(tx.categoryId, (grouped.get(tx.categoryId) || 0) + Number(tx.amount || 0));
  }

  return Array.from(grouped.entries())
    .map(([categoryId, amount]) => {
      const cat = categories.find((c) => c.id === categoryId);
      return {
        categoryId,
        name: cat?.name || 'Otros',
        emoji: cat?.emoji || '📌',
        color: cat?.color || '#d0a55c',
        amount: Math.round(amount * 100) / 100,
        percentage: Math.round((amount / totalSpent) * 100),
        budget: cat?.monthlyBudget,
      };
    })
    .sort((a, b) => b.amount - a.amount);
}

export function groupTransactionsByDay(
  transactions: TransactionItem[],
  mode: AccountMode,
  yearMonth: string
): Record<string, { totalSpent: number; totalIncome: number; items: TransactionItem[] }> {
  const map: Record<string, { totalSpent: number; totalIncome: number; items: TransactionItem[] }> = {};
  const matching = transactions
    .filter((t) => t.mode === mode && t.dateIso.startsWith(yearMonth))
    .sort((a, b) => b.dateIso.localeCompare(a.dateIso));

  for (const tx of matching) {
    const dayKey = tx.dateIso.slice(0, 10); // YYYY-MM-DD
    if (!map[dayKey]) {
      map[dayKey] = { totalSpent: 0, totalIncome: 0, items: [] };
    }
    if (tx.type === 'spent') {
      map[dayKey].totalSpent = Math.round((map[dayKey].totalSpent + tx.amount) * 100) / 100;
    } else {
      map[dayKey].totalIncome = Math.round((map[dayKey].totalIncome + tx.amount) * 100) / 100;
    }
    map[dayKey].items.push(tx);
  }
  return map;
}

export function getGreetingByHour(name: string, hour: number = new Date().getHours()): string {
  const firstName = (name || 'Explorador').trim().split(/\s+/)[0];
  if (hour < 12) return `Buenos días, ${firstName}`;
  if (hour < 19) return `Buenas tardes, ${firstName}`;
  return `Buenas noches, ${firstName}`;
}

export function buildToneFeedback(
  tone: AssistantTone,
  tx: Pick<TransactionItem, 'type' | 'amount' | 'currency' | 'description'>,
  isWendy = false
): string {
  const formatted = formatMoney(tx.amount, tx.currency);
  if (tx.type === 'income') {
    if (tone === 'carino') {
      return isWendy
        ? `¡Qué alegría, Wendy! 💖 Ingresaron ${formatted} (${tx.description}). ¡Sigue brillando!`
        : `¡Qué lindo! ✨ Sumaste ${formatted} por ${tx.description}. ¡Sigue así!`;
    }
    if (tone === 'sargento') {
      return `Ingreso recibido: ${formatted} (${tx.description}). ¡No te lo gastes de golpe, soldado!`;
    }
    return `¡Buena! Entraron ${formatted} por ${tx.description}. Tu saldo sube al toque.`;
  }

  if (tone === 'carino') {
    return isWendy
      ? `Listo, Wendy hermosa 🌸. Anoté ${formatted} en ${tx.description}. Todo bajo control 💖`
      : `Holi ✨, ya guardé ${formatted} de ${tx.description}. Cuida tu presupuesto con cariño.`;
  }
  if (tone === 'sargento') {
    return `${formatted} menos por "${tx.description}". Anotado. ¡Ojo con pasarte de la raya hoy!`;
  }
  return `Anotado al toque: ${formatted} en ${tx.description}. Vamos bien, pero siempre atentos.`;
}

export function createInitialAppState(params?: {
  uid?: string;
  name?: string;
  email?: string;
  phone?: string;
}): AppFullState {
  const name = params?.name?.trim() || 'Invitado';
  const phone = params?.phone?.trim() || '';
  const isWendy = isWendyVipUser(name, phone);
  const now = new Date();

  const profile: UserProfile = {
    uid: params?.uid || 'local-user',
    name,
    email: params?.email || '',
    phone,
    activeMode: 'personal',
    companyName: isWendy ? 'Negocio de Wendy' : 'Mi Empresa',
    preferredTone: isWendy ? 'carino' : 'pana',
    preferredTheme: isWendy ? 'wendy_rose' : 'original',
    defaultCurrency: 'PEN',
    openingBalances: { PEN: 0, USD: 0 },
    isWendyVip: isWendy,
    wendyLetterSeen: false,
    streakDays: 0,
    rankingPoints: 0,
    rankingPosition: 0,
    createdAt: now.toISOString(),
  };

  return {
    profile,
    categories: DEFAULT_CATEGORIES,
    transactions: [],
    savingsGoals: [],
    fixedExpenses: [],
    receivables: [],
    recurringIncomes: [],
    duo: {
      connected: false,
      inviteCode: `CT-${String(Math.floor(1000 + Math.random() * 9000))}`,
      sharedMonthlyBudget: 0,
      currency: 'PEN',
      splitRatioUser: 50,
      sharedExpenses: [],
    },
    wendyCatalog: [],
    wendyQuotes: [],
    wendyWorkOrders: [],
    wendyClients: [],
    wendyNotificationsLog: WENDY_FG_NOTIFICATIONS.map((n) => ({
      ...n,
      createdAt: now.toISOString(),
      read: false,
    })),
    updatedAt: now.toISOString(),
  };
}
