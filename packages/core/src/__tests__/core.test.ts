import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isWendyVipUser,
  WENDY_CREATOR_LETTER,
  pickWendyDailyNotification,
  resolveActiveTheme,
  normalizeCatalogProduct,
  createEmptyQuote,
  addProductToQuoteSection,
  calculateQuoteTotals,
  acceptQuoteAndGenerateSale,
  buildQuotePrintableHtml,
  computeBalancesByCurrency,
  computeRealRankingStats,
  createInitialAppState,
  hashLockPattern,
  verifyLockPattern,
  serializeLocalBackup,
  parseLocalBackup,
  deriveCrossDeviceAccountKey,
  parseTransactionOfflineSpanish,
} from '../index';

test('Wendy VIP detector recognizes all requested name variations + phone 925717923', () => {
  assert.equal(isWendyVipUser('Wendy guerrero', '925717923'), true);
  assert.equal(isWendyVipUser('wendy gerrero calva', '+51 925 717 923'), true);
  assert.equal(isWendyVipUser('Wendy Guerrero Calva', '925-717-923'), true);
  assert.equal(isWendyVipUser('wendy', '925717923'), true);

  assert.equal(isWendyVipUser('Wendy Guerrero', '999111222'), false);
  assert.equal(isWendyVipUser('Carlos Perez', '925717923'), false);
});

test('Wendy exclusive themes (Obsidiana & Rosa and Wendy Pro) are locked for non-Wendy users', () => {
  assert.equal(resolveActiveTheme('wendy_rose', false).id, 'original');
  assert.equal(resolveActiveTheme('wendy_pro', false).id, 'original');

  assert.equal(resolveActiveTheme('wendy_rose', true).id, 'wendy_rose');
  assert.equal(resolveActiveTheme('wendy_pro', true).id, 'wendy_pro');
  assert.ok(WENDY_CREATOR_LETTER.headline.toLowerCase().includes('esperando'));
  assert.ok(WENDY_CREATOR_LETTER.body.includes('pensando en ti'));
  assert.ok(pickWendyDailyNotification(9, 0).message.includes('F.G'));
});

test('Coty Ya GG engine calculates totals, deducts stock, creates income in Empresa mode, and hides internal costs in PDF', () => {
  const prod = normalizeCatalogProduct(
    {
      id: 'p1',
      nombre: 'Set Personalizado',
      descripcion: 'Edición especial',
      categoria: 'Producto',
      unidad: 'UND',
      costo: 40,
      precio: 100,
      stock: 10,
    },
    []
  );

  let quote = createEmptyQuote(1, 'PEN');
  quote.cliente.nombre = 'María López';
  quote.omitIgv = false;
  quote.ganancia = 20;
  quote = addProductToQuoteSection(quote, prod, undefined, 2);

  const totals = calculateQuoteTotals(quote);
  assert.equal(totals.subtotal, 200);
  assert.equal(totals.baseImponible, 220);
  assert.equal(totals.igv, 39.6);
  assert.equal(totals.totalFinal, 259.6);

  const html = buildQuotePrintableHtml(quote);
  assert.ok(html.includes('COT-0001'));
  assert.ok(html.includes('María López'));
  assert.equal(html.includes('costo'), false);

  const sale = acceptQuoteAndGenerateSale(quote, [prod]);
  assert.equal(sale.updatedQuote.status, 'Aceptada');
  assert.equal(sale.updatedInventory[0].stock, 8);
  assert.equal(sale.saleTransaction.mode, 'empresa');
  assert.equal(sale.saleTransaction.type, 'income');
  assert.equal(sale.saleTransaction.amount, 259.6);
});

test('Multi-currency finance engine starts at zero, separates Personal vs Empresa, and computes real streak', () => {
  const state = createInitialAppState({ name: 'Wendy Guerrero', phone: '925717923' });
  assert.equal(state.profile.isWendyVip, true);
  assert.equal(state.profile.preferredTheme, 'wendy_rose');
  assert.equal(state.transactions.length, 0);
  assert.equal(state.profile.streakDays, 0);
  assert.equal(state.profile.rankingPoints, 0);
  assert.equal(state.profile.openingBalances.PEN, 0);

  const now = new Date();
  state.transactions.push({
    id: 'usd-1',
    type: 'income',
    amount: 300,
    currency: 'USD',
    categoryId: 'otros_ingresos',
    description: 'Pago freelance USD',
    dateIso: now.toISOString(),
    mode: 'personal',
    source: 'manual',
  });

  const personalBalances = computeBalancesByCurrency(
    state.transactions,
    'personal',
    state.profile.openingBalances
  );
  const pen = personalBalances.find((b) => b.currency === 'PEN');
  const usd = personalBalances.find((b) => b.currency === 'USD');
  assert.ok(pen && usd);
  assert.equal(pen.available, 0);
  assert.equal(usd.available, 300);

  const stats = computeRealRankingStats(state.transactions, now);
  assert.equal(stats.streakDays, 1);
  assert.equal(stats.rankingPoints, 15);
});

test('Gemini offline Spanish parser extracts amount, currency, type, and category accurately', () => {
  const spent = parseTransactionOfflineSpanish('Gasté 24.50 soles en almuerzo pollo');
  assert.equal(spent.type, 'spent');
  assert.equal(spent.amount, 24.5);
  assert.equal(spent.currency, 'PEN');
  assert.equal(spent.categoryId, 'alimentacion');

  const income = parseTransactionOfflineSpanish('Me pagaron 350 dólares por venta de diseño', 'empresa');
  assert.equal(income.type, 'income');
  assert.equal(income.amount, 350);
  assert.equal(income.currency, 'USD');
});

test('Pattern lock hashing and local JSON backup roundtrip work offline', () => {
  const hash = hashLockPattern([0, 1, 2, 5, 8]);
  assert.equal(verifyLockPattern([0, 1, 2, 5, 8], hash), true);
  assert.equal(verifyLockPattern([0, 1, 2, 5, 7], hash), false);
  assert.equal(verifyLockPattern([0, 1, 2], hash), false);

  const state = createInitialAppState({ name: 'Guido', phone: '999000111' });
  const raw = serializeLocalBackup(state);
  const restored = parseLocalBackup(raw);
  assert.equal(restored.profile.name, 'Guido');
  assert.equal(restored.transactions.length, state.transactions.length);
});

test('Cross-device account key is deterministic across phone formats', () => {
  const k1 = deriveCrossDeviceAccountKey('925717923', '2026');
  const k2 = deriveCrossDeviceAccountKey('+51 925-717-923', '2026');
  const k3 = deriveCrossDeviceAccountKey('925717923', '9999');
  assert.equal(k1, k2);
  assert.notEqual(k1, k3);
  assert.ok(k1.startsWith('ct_'));
});
