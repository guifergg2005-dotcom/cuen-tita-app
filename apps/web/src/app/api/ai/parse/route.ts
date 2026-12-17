import { NextResponse } from 'next/server';
import {
  parseTransactionWithGemini,
  type AccountMode,
  type AssistantTone,
  type CurrencyCode,
} from '@control-gastos/core';

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      text?: string;
      imageBase64?: string;
      imageMimeType?: string;
      mode?: AccountMode;
      defaultCurrency?: CurrencyCode;
      tone?: AssistantTone;
      customApiKey?: string;
    };

    const apiKey = body.customApiKey?.trim() || process.env.GEMINI_API_KEY || '';
    const parsed = await parseTransactionWithGemini({
      apiKey,
      text: body.text,
      imageBase64: body.imageBase64,
      imageMimeType: body.imageMimeType,
      mode: body.mode || 'personal',
      defaultCurrency: body.defaultCurrency || 'PEN',
      tone: body.tone || 'pana',
    });

    return NextResponse.json({ ok: true, result: parsed });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : 'No se pudo procesar el texto con Gemini.',
      },
      { status: 400 }
    );
  }
}
