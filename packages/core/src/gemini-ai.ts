import type {
  AccountMode,
  AssistantTone,
  CategoryItem,
  CurrencyCode,
  TransactionItem,
  TransactionType,
} from './types';
import { DEFAULT_CATEGORIES, extractLocalDateKey, formatMoney, toLocalDateKey } from './finance-engine';
import { round2 } from './coty-ya';

export interface GeminiParsedTransaction {
  type: TransactionType;
  amount: number;
  currency: CurrencyCode;
  categoryId: string;
  description: string;
  merchant?: string;
  confidence: number;
  usedGemini: boolean;
  note?: string;
}

const INCOME_KEYWORDS = [
  'sueldo',
  'salario',
  'pago',
  'pagaron',
  'cobre',
  'cobré',
  'vendí',
  'vendi',
  'venta',
  'ingreso',
  'ingresó',
  'deposito',
  'depósito',
  'depositaron',
  'yapeo',
  'me yapearon',
  'me plinearon',
  'gané',
  'gane',
  'honorarios',
  'bono',
  'reembolso',
];

const CATEGORY_HINTS: Array<{ id: string; words: string[] }> = [
  { id: 'alimentacion', words: ['almuerzo', 'cena', 'desayuno', 'comida', 'pollo', 'cafe', 'café', 'restaurante', 'menu', 'menú', 'pizza', 'burger', 'pan', 'mercado', 'tottus', 'plaza vea', 'wong', 'metro', 'tambo', 'oxxo'] },
  { id: 'transporte', words: ['uber', 'taxi', 'indrive', 'didi', 'cabify', 'pasaje', 'bus', 'metropolitano', 'tren', 'gasolina', 'combustible', 'grifo', 'peaje', 'cochera'] },
  { id: 'servicios', words: ['luz', 'agua', 'internet', 'claro', 'movistar', 'entel', 'bitel', 'celular', 'recibo', 'alquiler', 'renta', 'gas'] },
  { id: 'entretenimiento', words: ['cine', 'netflix', 'spotify', 'hbo', 'disney', 'youtube', 'juego', 'concierto', 'bar', 'fiesta', 'salida'] },
  { id: 'salud', words: ['farmacia', 'inkafarma', 'mifarma', 'doctor', 'médico', 'medico', 'clinica', 'clínica', 'pastilla', 'medicina', 'dentista', 'consulta'] },
  { id: 'compras', words: ['ropa', 'zapatillas', 'amazon', 'mercadolibre', 'shein', 'falabella', 'ripley', 'tienda', 'regalo', 'celular', 'laptop'] },
  { id: 'insumos_empresa', words: ['insumo', 'mercaderia', 'mercadería', 'stock', 'proveedor', 'material', 'mayorista', 'paquete', 'empaque', 'bolsas'] },
  { id: 'operaciones_empresa', words: ['local', 'oficina', 'envio', 'envío', 'courier', 'motorizado', 'publicidad', 'facebook ads', 'tiktok ads', 'contador', 'sunat'] },
  { id: 'ventas_negocio', words: ['venta', 'vendí', 'vendi', 'cliente', 'pedido', 'cotizacion', 'cotización', 'adelanto'] },
  { id: 'sueldo', words: ['sueldo', 'salario', 'quincena', 'planilla', 'honorarios', 'chamba'] },
];

export function parseTransactionOfflineSpanish(
  rawText: string,
  mode: AccountMode = 'personal',
  defaultCurrency: CurrencyCode = 'PEN',
  categories: CategoryItem[] = DEFAULT_CATEGORIES
): GeminiParsedTransaction {
  const text = rawText.trim();
  const lower = text.toLowerCase();

  // Detect currency
  let currency: CurrencyCode = defaultCurrency;
  if (/\b(usd|dolar|dólar|dolares|dólares)\b|\$/i.test(text)) currency = 'USD';
  else if (/\b(eur|euro|euros)\b|€/i.test(text)) currency = 'EUR';
  else if (/\b(pen|sol|soles)\b|s\//i.test(text)) currency = 'PEN';

  // Extract first numeric amount
  const numMatch = text.match(/(\d+(?:[.,]\d{1,2})?)/);
  const amount = numMatch ? round2(parseFloat(numMatch[1].replace(',', '.'))) : 0;

  // Detect income vs spent
  const isIncome = INCOME_KEYWORDS.some((kw) => lower.includes(kw));
  const type: TransactionType = isIncome ? 'income' : 'spent';

  // Detect category
  let categoryId = type === 'income' ? (mode === 'empresa' ? 'ventas_negocio' : 'sueldo') : 'alimentacion';
  for (const hint of CATEGORY_HINTS) {
    if (hint.words.some((w) => lower.includes(w))) {
      const cat = categories.find((c) => c.id === hint.id);
      if (cat && (cat.type === type || cat.type === 'both')) {
        categoryId = hint.id;
        break;
      }
    }
  }

  // Clean description
  const cleanedDesc = text
    .replace(/^(gast[eé]|pagu[eé]|compr[eé]|ingres[oó]|recib[ií]|me pagaron|cobr[eé])\s+/i, '')
    .replace(/(s\/\.?|usd|\$|€)\s*\d+(?:[.,]\d{1,2})?/gi, '')
    .replace(/\b\d+(?:[.,]\d{1,2})?\s*(soles|sol|dolares|dólares|usd|euros|eur)?\b/gi, '')
    .replace(/^\s*(en|de|por|para)\s+/i, '')
    .replace(/\s{2,}/g, ' ')
    .trim();

  const description =
    cleanedDesc.length >= 2
      ? cleanedDesc.charAt(0).toUpperCase() + cleanedDesc.slice(1)
      : text.slice(0, 60) || (type === 'income' ? 'Ingreso registrado' : 'Gasto registrado');

  return {
    type,
    amount,
    currency,
    categoryId,
    description,
    confidence: amount > 0 ? 0.82 : 0.4,
    usedGemini: false,
  };
}

export async function parseTransactionWithGemini(params: {
  apiKey?: string;
  text?: string;
  imageBase64?: string;
  imageMimeType?: string;
  mode: AccountMode;
  defaultCurrency: CurrencyCode;
  tone?: AssistantTone;
  categories?: CategoryItem[];
}): Promise<GeminiParsedTransaction> {
  const categories = params.categories && params.categories.length > 0 ? params.categories : DEFAULT_CATEGORIES;
  const fallback = parseTransactionOfflineSpanish(
    params.text || '',
    params.mode,
    params.defaultCurrency,
    categories
  );

  const apiKey = (params.apiKey || '').trim();
  if (!apiKey || (!params.text?.trim() && !params.imageBase64)) {
    return fallback;
  }

  const validCatIds = categories
    .filter((c) => c.modeScope === params.mode || c.modeScope === 'both')
    .map((c) => `${c.id} (${c.name}, ${c.type})`)
    .join(', ');

  const systemPrompt = [
    'Eres el motor financiero preciso de Cuen-tita.',
    'Extrae los datos de un gasto o ingreso desde el texto o foto de boleta/comprobante.',
    `Modo actual: ${params.mode}. Moneda por defecto: ${params.defaultCurrency}.`,
    `Categorías válidas: ${validCatIds}.`,
    'Responde EXCLUSIVAMENTE con un objeto JSON válido sin markdown ni texto extra con esta estructura exacta:',
    '{"type":"spent"|"income","amount":number,"currency":"PEN"|"USD"|"EUR"|"MXN"|"COP"|"CLP","categoryId":"string","description":"string corta clara","merchant":"string opcional"}',
  ].join('\n');

  const parts: Array<Record<string, unknown>> = [{ text: systemPrompt }];
  if (params.text?.trim()) {
    parts.push({ text: `Entrada del usuario: "${params.text.trim()}"` });
  }
  if (params.imageBase64) {
    const cleanB64 = params.imageBase64.replace(/^data:[^;]+;base64,/, '');
    parts.push({
      inline_data: {
        mime_type: params.imageMimeType || 'image/jpeg',
        data: cleanB64,
      },
    });
  }

  const models = ['gemini-2.5-flash', 'gemini-2.0-flash'];
  for (const model of models) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts }],
          generationConfig: {
            temperature: 0.1,
            responseMimeType: 'application/json',
          },
        }),
      });

      if (!res.ok) continue;

      const data = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const raw = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!raw) continue;

      const jsonText = raw.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
      const parsed = JSON.parse(jsonText) as Partial<GeminiParsedTransaction>;

      const amount = round2(Number(parsed.amount || fallback.amount || 0));
      const type: TransactionType = parsed.type === 'income' ? 'income' : 'spent';
      const currency: CurrencyCode =
        parsed.currency && ['PEN', 'USD', 'EUR', 'MXN', 'COP', 'CLP'].includes(parsed.currency)
          ? parsed.currency
          : params.defaultCurrency;
      const matchedCat = categories.find((c) => c.id === parsed.categoryId);
      const categoryId = matchedCat ? matchedCat.id : fallback.categoryId;

      return {
        type,
        amount,
        currency,
        categoryId,
        description: (parsed.description || fallback.description || 'Movimiento').trim().slice(0, 90),
        merchant: parsed.merchant?.trim() || undefined,
        confidence: 0.96,
        usedGemini: true,
      };
    } catch {
      // try next model or fallback
    }
  }

  return {
    ...fallback,
    note: 'Procesado en modo local inteligente.',
  };
}


export const CREATOR_WHATSAPP_NUMBER = '51902874946';

export function buildWhatsAppFeedbackUrl(params: {
  userName: string;
  category: string;
  rating: number;
  message: string;
  platform: 'Web / PWA' | 'Android' | 'iPhone';
}): string {
  const stars = '⭐'.repeat(Math.max(1, Math.min(5, Math.round(params.rating || 5))));
  const text = [
    `Hola F.G 👋, te envío una recomendación desde *Cuen-tita* (${params.platform}):`,
    `• Usuario: ${params.userName || 'Usuario'}`,
    `• Tipo: ${params.category}`,
    `• Calificación: ${stars} (${params.rating}/5)`,
    `• Mensaje: ${params.message.trim()}`,
  ].join('\n');
  return `https://wa.me/${CREATOR_WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}

export interface WeeklyDayBar {
  dateKey: string;
  label: string;
  spent: number;
  income: number;
}

export interface WeeklySummaryStats {
  currency: CurrencyCode;
  mode: AccountMode;
  totalSpent: number;
  totalIncome: number;
  netBalance: number;
  txCount: number;
  days: WeeklyDayBar[];
  topCategoryName: string;
  topCategoryAmount: number;
  peakDayLabel: string;
  peakDaySpent: number;
}

export interface WeeklyAiReport {
  stats: WeeklySummaryStats;
  tone: AssistantTone;
  headline: string;
  callout: string;
  advice: string[];
  score: number;
  usedGemini: boolean;
}

const SHORT_DAYS = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];

export function computeWeeklySummaryStats(params: {
  transactions: TransactionItem[];
  categories?: CategoryItem[];
  mode: AccountMode;
  currency: CurrencyCode;
  referenceDate?: Date;
}): WeeklySummaryStats {
  const ref = params.referenceDate || new Date();
  const categories = params.categories || DEFAULT_CATEGORIES;

  const days: WeeklyDayBar[] = [];
  const dayMap = new Map<string, WeeklyDayBar>();
  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate() - offset);
    const key = toLocalDateKey(d);
    const bar: WeeklyDayBar = {
      dateKey: key,
      label: SHORT_DAYS[d.getDay()],
      spent: 0,
      income: 0,
    };
    days.push(bar);
    dayMap.set(key, bar);
  }

  let totalSpent = 0;
  let totalIncome = 0;
  let txCount = 0;
  const catTotals = new Map<string, number>();

  for (const tx of params.transactions) {
    if (tx.mode !== params.mode || tx.currency !== params.currency) continue;
    const key = extractLocalDateKey(tx.dateIso);
    const bucket = dayMap.get(key);
    if (!bucket) continue;

    txCount += 1;
    const amt = Math.max(0, Number(tx.amount) || 0);
    if (tx.type === 'spent') {
      bucket.spent = round2(bucket.spent + amt);
      totalSpent = round2(totalSpent + amt);
      catTotals.set(tx.categoryId, round2((catTotals.get(tx.categoryId) || 0) + amt));
    } else {
      bucket.income = round2(bucket.income + amt);
      totalIncome = round2(totalIncome + amt);
    }
  }

  let topCategoryName = 'Sin gastos';
  let topCategoryAmount = 0;
  for (const [catId, amount] of catTotals.entries()) {
    if (amount > topCategoryAmount) {
      topCategoryAmount = amount;
      topCategoryName = categories.find((c) => c.id === catId)?.name || catId;
    }
  }

  let peakDayLabel = '-';
  let peakDaySpent = 0;
  for (const b of days) {
    if (b.spent > peakDaySpent) {
      peakDaySpent = b.spent;
      peakDayLabel = b.label;
    }
  }

  return {
    currency: params.currency,
    mode: params.mode,
    totalSpent,
    totalIncome,
    netBalance: round2(totalIncome - totalSpent),
    txCount,
    days,
    topCategoryName,
    topCategoryAmount,
    peakDayLabel,
    peakDaySpent,
  };
}

function buildOfflineWeeklyReport(
  stats: WeeklySummaryStats,
  tone: AssistantTone,
  userName: string
): WeeklyAiReport {
  const firstName = (userName || 'Explorador').trim().split(/\s+/)[0];
  const spentStr = formatMoney(stats.totalSpent, stats.currency);
  const incStr = formatMoney(stats.totalIncome, stats.currency);
  const topStr = formatMoney(stats.topCategoryAmount, stats.currency);

  if (stats.txCount === 0) {
    if (tone === 'sargento') {
      return {
        stats,
        tone,
        headline: `¡Atención, ${firstName}! Semana en blanco`,
        callout: 'No registraste ni un sol en los últimos 7 días. Sin datos no hay control, soldado.',
        advice: [
          'Registra hoy mismo tu primer gasto o ingreso para activar tu análisis real.',
          'Usa la barra Gemini IA para anotar en 3 segundos.',
        ],
        score: 50,
        usedGemini: false,
      };
    }
    if (tone === 'carino') {
      return {
        stats,
        tone,
        headline: `Hola ${firstName} ✨, tu semana espera por ti`,
        callout: 'Esta semana todavía está en cerito. Anota tus movimientos para poder cuidarte mejor 💖',
        advice: [
          'Empieza anotando un gasto pequeño de hoy para encender tu racha.',
          'Recuerda que puedes separar tus cuentas en Personal y Empresa.',
        ],
        score: 60,
        usedGemini: false,
      };
    }
    return {
      stats,
      tone,
      headline: `¡Hey ${firstName}! Semana lista para arrancar`,
      callout: 'Aún no hay movimientos en los últimos 7 días. ¡Anota hoy y arrancamos el análisis!',
      advice: [
        'Registra tus ingresos y egresos diarios para ver tu gráfico semanal en vivo.',
        'Activa los recordatorios pop-up para no olvidarte de ningún gasto.',
      ],
      score: 55,
      usedGemini: false,
    };
  }

  const ratio = stats.totalIncome > 0 ? stats.totalSpent / stats.totalIncome : stats.totalSpent > 0 ? 1.2 : 0;
  const score = Math.max(15, Math.min(98, Math.round(100 - Math.min(80, ratio * 55))));

  if (tone === 'sargento') {
    return {
      stats,
      tone,
      headline: `Reporte de disciplina semanal, ${firstName}`,
      callout:
        stats.netBalance < 0
          ? `¡ALERTA ROJA! Gastaste ${spentStr} y solo ingresaste ${incStr}. Tu mayor fuga fue ${stats.topCategoryName} (${topStr}). ¡A cortar gastos hormiga YA!`
          : `Gastaste ${spentStr} frente a ${incStr} de ingresos. Ojo con ${stats.topCategoryName} (${topStr}): no bajes la guardia.`,
      advice: [
        `Pon un tope semanal a "${stats.topCategoryName}" para reducir al menos un 15% la próxima semana.`,
        `Tu día de mayor gasto fue (${stats.peakDayLabel}): revisa si fueron compras impulsivas.`,
        'Guarda mínimo el 20% de tu saldo neto en tu mundo de Ahorro hoy mismo.',
      ],
      score,
      usedGemini: false,
    };
  }

  if (tone === 'carino') {
    return {
      stats,
      tone,
      headline: `Tu resumen semanal con cariño, ${firstName} 💖`,
      callout:
        stats.netBalance < 0
          ? `Esta semana saliste un poquito arriba en gastos (${spentStr} vs ${incStr}), sobre todo en ${stats.topCategoryName} (${topStr}). ¡Tranquila/o, la próxima semana lo equilibramos juntos! 🌸`
          : `¡Qué bonito cierre, ${firstName}! Ingresaste ${incStr} y gastaste ${spentStr}. Solo cuida un poquito ${stats.topCategoryName} (${topStr}) ✨`,
      advice: [
        `Tu categoría principal fue ${stats.topCategoryName} (${topStr}): planea ese gasto con calma para la semana que viene.`,
        'Celebra tu constancia anotando tus movimientos, cada registro te acerca a tus metas.',
        'Si te sobró un poquito esta semana, dale un mimo a tu alcancía en Ahorro 💛',
      ],
      score,
      usedGemini: false,
    };
  }

  return {
    stats,
    tone,
    headline: `Así cerró tu semana, ${firstName} 📊`,
    callout:
      stats.netBalance < 0
        ? `Causa, ojo ahí: gastaste ${spentStr} y entraron ${incStr}. Donde más se fue la plata fue en ${stats.topCategoryName} (${topStr}).`
        : `¡Buena semana! Entraron ${incStr} y salieron ${spentStr}. Tu gasto más fuerte fue ${stats.topCategoryName} (${topStr}).`,
    advice: [
      `Revisa tus gastos en ${stats.topCategoryName} (${topStr}) para ver qué puedes optimizar.`,
      `El día ${stats.peakDayLabel} fue tu pico de gasto: tenlo en radar la próxima semana.`,
      'Mantén tu racha diaria activa para que no se te escape ningún gasto chico.',
    ],
    score,
    usedGemini: false,
  };
}

export async function analyzeWeeklyFinancesWithGemini(params: {
  apiKey?: string;
  transactions: TransactionItem[];
  categories?: CategoryItem[];
  mode: AccountMode;
  currency: CurrencyCode;
  tone: AssistantTone;
  userName: string;
  isWendyVip?: boolean;
}): Promise<WeeklyAiReport> {
  const stats = computeWeeklySummaryStats({
    transactions: params.transactions,
    categories: params.categories,
    mode: params.mode,
    currency: params.currency,
  });

  const fallback = buildOfflineWeeklyReport(stats, params.tone, params.userName);
  const apiKey = (params.apiKey || '').trim();
  if (!apiKey || stats.txCount === 0) return fallback;

  const tonePersona =
    params.tone === 'sargento'
      ? 'Sargento estricto, directo, disciplinado y sin rodeos (llama la atención con firmeza pero motivando).'
      : params.tone === 'carino'
      ? 'Cariñoso, cálido, empático y dulce con emojis suaves (cuida al usuario con amor).'
      : 'Pana / amigo peruano de confianza, natural, cercano y claro.';

  const prompt = [
    `Eres el coach financiero semanal de Cuen-tita. Personalidad OBLIGATORIA: ${tonePersona}`,
    `Usuario: ${params.userName}${params.isWendyVip ? ' (Edición especial Wendy VIP)' : ''}.`,
    `Modo: ${stats.mode}. Moneda: ${stats.currency}.`,
    `Resumen últimos 7 días: Ingresos=${stats.totalIncome}, Gastos=${stats.totalSpent}, Balance=${stats.netBalance}, Movimientos=${stats.txCount}, Categoría mayor=${stats.topCategoryName} (${stats.topCategoryAmount}), Día pico=${stats.peakDayLabel} (${stats.peakDaySpent}).`,
    'Responde EXCLUSIVAMENTE en JSON válido sin markdown:',
    '{"headline":"string corto llamativo","callout":"string de 1-2 frases llamando la atención o felicitando según el tono","advice":["consejo 1","consejo 2","consejo 3"],"score":0-100}',
  ].join('\n');

  for (const model of ['gemini-2.5-flash', 'gemini-2.0-flash']) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.55, responseMimeType: 'application/json' },
        }),
      });
      if (!res.ok) continue;
      const data = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const raw = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!raw) continue;
      const parsed = JSON.parse(raw.replace(/^```json\s*/i, '').replace(/```$/i, '').trim()) as {
        headline?: string;
        callout?: string;
        advice?: string[];
        score?: number;
      };
      return {
        stats,
        tone: params.tone,
        headline: parsed.headline?.trim() || fallback.headline,
        callout: parsed.callout?.trim() || fallback.callout,
        advice:
          Array.isArray(parsed.advice) && parsed.advice.length > 0
            ? parsed.advice.slice(0, 3).map(String)
            : fallback.advice,
        score: Math.max(0, Math.min(100, Math.round(Number(parsed.score ?? fallback.score)))),
        usedGemini: true,
      };
    } catch {
      // try next model
    }
  }

  return fallback;
}
