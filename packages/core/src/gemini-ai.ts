import type { AccountMode, AssistantTone, CategoryItem, CurrencyCode, TransactionType } from './types';
import { DEFAULT_CATEGORIES } from './finance-engine';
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
