export type AccountMode = 'personal' | 'empresa';

export type AssistantTone = 'carino' | 'pana' | 'sargento';

export type AppThemeId =
  | 'original'
  | 'emerald_night'
  | 'cyber_ocean'
  | 'amethyst_noir'
  | 'crimson_carbon'
  | 'wendy_rose'
  | 'wendy_pro';

export type CurrencyCode = 'PEN' | 'USD' | 'EUR' | 'MXN' | 'COP' | 'CLP';

export type TransactionType = 'spent' | 'income';

export type TransactionSource = 'manual' | 'coty_sale';

export type LockMethod = 'biometric' | 'pattern';

export interface AppLockSettings {
  enabled: boolean;
  biometricsEnabled: boolean;
  patternEnabled: boolean;
  /** Secuencia de nodos 0..8 hasheada con SHA-256 o hash local simple (nunca en claro) */
  patternHash?: string;
  lockOnBackground: boolean;
}

export type UniverseWorldId =
  | 'resumen'
  | 'calendario'
  | 'ahorro'
  | 'analitica'
  | 'como_vas'
  | 'cobros'
  | 'proyeccion'
  | 'fijos'
  | 'ranking'
  | 'duo'
  | 'ajustes'
  | 'wendy_catalogo'
  | 'wendy_ventas';

export interface CurrencyInfo {
  code: CurrencyCode;
  symbol: string;
  name: string;
  country: string;
  flag: string;
}

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  phone: string;
  activeMode: AccountMode;
  companyName?: string;
  companyRuc?: string;
  preferredTone: AssistantTone;
  preferredTheme: AppThemeId;
  defaultCurrency: CurrencyCode;
  openingBalances: Partial<Record<CurrencyCode, number>>;
  isWendyVip: boolean;
  wendyLetterSeen: boolean;
  onboardingSeen?: boolean;
  streakDays: number;
  rankingPoints: number;
  rankingPosition: number;
  createdAt: string;
}

export interface CategoryItem {
  id: string;
  name: string;
  emoji: string;
  iconAsset: string;
  color: string;
  type: 'spent' | 'income' | 'both';
  modeScope: 'personal' | 'empresa' | 'both';
  monthlyBudget?: number;
  taxDeductible?: boolean;
}

export interface TransactionItem {
  id: string;
  type: TransactionType;
  amount: number;
  currency: CurrencyCode;
  categoryId: string;
  description: string;
  merchant?: string;
  dateIso: string; // ISO 8601 timestamp
  mode: AccountMode;
  source: TransactionSource;
  receiptImageUri?: string;
  quoteId?: string;
  taxDeductible?: boolean;
}

export interface SavingsInstallment {
  id: string;
  amount: number;
  dateIso: string;
  note?: string;
}

export interface SavingsGoal {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  currency: CurrencyCode;
  deadlineIso?: string;
  iconAsset: string;
  color: string;
  mode: AccountMode;
  installments: SavingsInstallment[];
}

export interface FixedExpense {
  id: string;
  name: string;
  amount: number;
  currency: CurrencyCode;
  categoryId: string;
  dueDayOfMonth: number; // 1-31
  paidMonths: string[]; // e.g. ["2026-12"]
  mode: AccountMode;
  autoRemind: boolean;
}

export interface ReceivableItem {
  id: string;
  debtorName: string;
  debtorPhone?: string;
  concept: string;
  amount: number;
  paidAmount: number;
  currency: CurrencyCode;
  dueDateIso?: string;
  status: 'pending' | 'partial' | 'paid';
  mode: AccountMode;
  createdAt: string;
}

export interface RecurringIncome {
  id: string;
  name: string;
  amount: number;
  currency: CurrencyCode;
  dayOfMonth: number;
  mode: AccountMode;
}

export interface DuoPartnerState {
  connected: boolean;
  partnerName?: string;
  partnerEmail?: string;
  inviteCode: string;
  sharedMonthlyBudget: number;
  currency: CurrencyCode;
  splitRatioUser: number; // e.g. 50 for 50/50
  sharedExpenses: Array<{
    id: string;
    description: string;
    amount: number;
    paidBy: 'me' | 'partner';
    dateIso: string;
  }>;
}

// ============================================================================
// MOTOR COTY YA GG (Exclusivo para Catálogo y Ventas de Wendy)
// ============================================================================

export type ProductUnit = 'UND' | 'M2' | 'SRV' | 'CMB' | 'DIA';
export type ProductCategoryType = 'Producto' | 'Servicio' | 'Combo';

export interface ComboComponentRow {
  productId: string;
  nombre: string;
  unidad: ProductUnit | string;
  categoria: string;
  cantidad: number;
  costo: number;
}

export interface CatalogProduct {
  id: string;
  nombre: string;
  descripcion: string;
  categoria: ProductCategoryType;
  tagGrupo?: string;
  unidad: ProductUnit;
  costo: number;
  precio: number;
  stock: number;
  photoUrl?: string;
  notas?: string;
  componentes?: ComboComponentRow[];
  requiereConfiguracion?: boolean;
  createdAt: string;
}

export interface QuoteLineItem extends CatalogProduct {
  uid: string;
  cantidad: number;
  ancho?: number;
  alto?: number;
  total: number;
}

export interface QuoteSection {
  id: string;
  name: string;
  items: QuoteLineItem[];
  visible: boolean;
  subtotalManual?: number | null;
}

export interface QuoteClient {
  id?: string;
  nombre: string;
  ruc?: string;
  direccion?: string;
  contacto?: string;
  telefono?: string;
}

export type QuoteStatus = 'Pendiente' | 'Aceptada' | 'Rechazada';

export interface QuoteTotals {
  subtotal: number;
  ganancia: number;
  baseImponible: number;
  igv: number;
  totalFinal: number;
}

export interface QuoteRecord {
  id: string;
  numero: string;
  fecha: string;
  cliente: QuoteClient;
  sections: QuoteSection[];
  omitIgv: boolean;
  ganancia: number;
  moneda: CurrencyCode;
  observaciones: string;
  status: QuoteStatus;
  saleRegistered?: boolean;
  acceptedAt?: string;
  subtotal?: number;
  igv?: number;
  totalFinal?: number;
  sourceQuoteId?: string;
}

export interface WorkOrderRecord {
  id: string;
  quoteId: string;
  quoteNumber: string;
  cliente: string;
  fecha: string;
  estado: 'Por Despachar' | 'En Proceso' | 'Entregado';
  items: Array<{
    id: string;
    nombre: string;
    cantidad: number;
    unidad: string;
    despachado: boolean;
  }>;
}

export interface WendyNotificationItem {
  id: string;
  title: string;
  message: string;
  emoji: string;
  timeSlot: 'morning' | 'afternoon' | 'evening' | 'any';
  createdAt?: string;
  read?: boolean;
}

export interface AppFullState {
  profile: UserProfile;
  categories: CategoryItem[];
  transactions: TransactionItem[];
  savingsGoals: SavingsGoal[];
  fixedExpenses: FixedExpense[];
  receivables: ReceivableItem[];
  recurringIncomes: RecurringIncome[];
  duo: DuoPartnerState;
  // Exclusive Wendy VIP state (Coty Ya GG + Catalog + FG Notifications)
  wendyCatalog: CatalogProduct[];
  wendyQuotes: QuoteRecord[];
  wendyWorkOrders: WorkOrderRecord[];
  wendyClients: QuoteClient[];
  wendyNotificationsLog: WendyNotificationItem[];
  appLock?: AppLockSettings;
  updatedAt: string;
}
