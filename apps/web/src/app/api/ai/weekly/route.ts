import { NextResponse } from 'next/server';
import {
  analyzeWeeklyFinancesWithGemini,
  type AccountMode,
  type AssistantTone,
  type CategoryItem,
  type CurrencyCode,
  type TransactionItem,
} from '@control-gastos/core';

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      transactions: TransactionItem[];
      categories?: CategoryItem[];
      mode: AccountMode;
      currency: CurrencyCode;
      tone: AssistantTone;
      userName: string;
      isWendyVip?: boolean;
    };

    const report = await analyzeWeeklyFinancesWithGemini({
      apiKey: process.env.GEMINI_API_KEY || '',
      transactions: Array.isArray(body.transactions) ? body.transactions : [],
      categories: body.categories,
      mode: body.mode || 'personal',
      currency: body.currency || 'PEN',
      tone: body.tone || 'pana',
      userName: body.userName || 'Usuario',
      isWendyVip: Boolean(body.isWendyVip),
    });

    return NextResponse.json({ ok: true, report });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : 'No se pudo generar el reporte semanal.',
      },
      { status: 400 }
    );
  }
}
