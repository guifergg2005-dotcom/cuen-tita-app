import type { WendyNotificationItem } from './types';

export const WENDY_TARGET_PHONE = '925717923';

const WENDY_ACCEPTED_NAMES = new Set([
  'wendy',
  'wendy guerrero',
  'wendy gerrero',
  'wendy guerrero calva',
  'wendy gerrero calva',
]);

export function normalizePersonName(rawName: string): string {
  return (rawName || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizePhoneDigits(rawPhone?: string): string {
  const digits = (rawPhone || '').replace(/\D+/g, '');
  if (digits.length > 9 && digits.startsWith('51')) {
    return digits.slice(2);
  }
  if (digits.length > 9) {
    return digits.slice(-9);
  }
  return digits;
}

/**
 * Verifica si el usuario registrado corresponde a Wendy Guerrero Calva
 * con cualquiera de las variantes de nombre indicadas y su número 925717923.
 */
export function isWendyVipUser(name: string, phone?: string): boolean {
  const cleanName = normalizePersonName(name);
  const cleanPhone = normalizePhoneDigits(phone);

  if (!cleanName || cleanPhone !== WENDY_TARGET_PHONE) {
    return false;
  }

  if (WENDY_ACCEPTED_NAMES.has(cleanName)) {
    return true;
  }

  return (
    cleanName.startsWith('wendy guerrero') ||
    cleanName.startsWith('wendy gerrero')
  );
}

export const WENDY_CREATOR_LETTER = {
  sealText: 'Para Wendy · Te hemos estado esperando 💖',
  envelopeSubtitle: 'Esta carta y estas funciones te han estado esperando...',
  headline: 'Te hemos estado esperando, Wendy ✨💖',
  body: 'El creador hizo esta aplicación pensando en ti, tus necesidades y lo que un día le dijiste. Todas estas funciones especiales solo funcionan contigo: tu catálogo propio para tus productos y ventas, tu nueva interfaz exclusiva y más sorpresas guardadas solo para ti.',
  unlockHighlight: '✨ Has desbloqueado funciones premium y exclusivas que solo funcionan contigo ✨',
  signature: '— Creado especialmente para ti por F.G',
  unlockedFeatures: [
    {
      id: 'catalogo',
      title: 'Mi Catálogo Exclusivo de Productos',
      description: 'Solo disponible para ti: crea tu catálogo con fotos, costos, stock y precios de todos tus productos y combos.',
      emoji: '🛍️',
    },
    {
      id: 'ventas_coty',
      title: 'Ventas con Motor Coty Ya (Seryver G&G)',
      description: 'Cotiza al instante, genera PDFs profesionales y registra tus ventas directo en tus ingresos empresariales.',
      emoji: '💎',
    },
    {
      id: 'tema_wendy',
      title: 'Nuevas Interfaces: Obsidiana & Rosa y Wendy Pro',
      description: 'Alterna entre tu diseño Negro & Rosado, la nueva edición de lujo Wendy Pro (Negro & Dorado con animaciones premium) o el clásico.',
      emoji: '👑',
    },
    {
      id: 'notificaciones_fg',
      title: 'Mensajes Personalizados de F.G y Más Sorpresas',
      description: 'Recordatorios diarios hechos con cariño y sorpresas exclusivas pensadas solo para acompañarte.',
      emoji: '💌',
    },
  ],
} as const;

export const WENDY_FG_NOTIFICATIONS: WendyNotificationItem[] = [
  {
    id: 'fg-1',
    title: 'Mensaje especial de F.G 💖',
    message: 'Hola Wendy, el creador F.G desea que tengas un gran día y que no te olvides de cuadrar tus gastos ✨📊',
    emoji: '💖',
    timeSlot: 'morning',
  },
  {
    id: 'fg-2',
    title: 'Brilla hoy, Wendy 🌸',
    message: '¡Buenos días, Wendy! 🌷 F.G te manda buenas vibras para tus ventas de hoy. Revisa tu catálogo y empieza con todo 💪✨',
    emoji: '🌸',
    timeSlot: 'morning',
  },
  {
    id: 'fg-3',
    title: 'Tu negocio en orden ✨',
    message: 'Hola Wendy 💎, recuerda registrar tus movimientos del día en modo Personal o Empresa para que tus cuentas cierren impecables 📈💖',
    emoji: '💎',
    timeSlot: 'afternoon',
  },
  {
    id: 'fg-4',
    title: 'Pausa y control 🌺',
    message: 'Wendy ✨, F.G pasó a recordarte lo capaz que eres. ¡Que cada venta en tu motor Coty Ya sume a tus metas de este mes! 🚀💗',
    emoji: '🚀',
    timeSlot: 'afternoon',
  },
  {
    id: 'fg-5',
    title: 'Cierre de día perfecto 🌙',
    message: 'Buenas noches, Wendy 🌙💖. Antes de descansar, dale una mirada rápida a tus gastos de hoy. F.G te desea un descanso lindo ✨',
    emoji: '🌙',
    timeSlot: 'evening',
  },
  {
    id: 'fg-6',
    title: 'Metas cada vez más cerca 🌟',
    message: 'Hola Wendy 🥰, cada sol que ordenas hoy construye lo que sueñas mañana. ¡F.G confía en ti y te desea un día increíble! 🌸📊',
    emoji: '🌟',
    timeSlot: 'any',
  },
];

export function pickWendyDailyNotification(hour: number = new Date().getHours(), seedIndex?: number): WendyNotificationItem {
  if (typeof seedIndex === 'number' && seedIndex >= 0) {
    return WENDY_FG_NOTIFICATIONS[seedIndex % WENDY_FG_NOTIFICATIONS.length];
  }
  if (hour < 12) {
    return WENDY_FG_NOTIFICATIONS[0];
  }
  if (hour < 19) {
    return WENDY_FG_NOTIFICATIONS[2];
  }
  return WENDY_FG_NOTIFICATIONS[4];
}
