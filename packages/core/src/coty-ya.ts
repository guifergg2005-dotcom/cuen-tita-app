import type {
  CatalogProduct,
  ComboComponentRow,
  CurrencyCode,
  QuoteLineItem,
  QuoteRecord,
  QuoteSection,
  QuoteTotals,
  TransactionItem,
  WorkOrderRecord,
} from './types';

export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function nonNegative(value: unknown, label = 'Valor'): number {
  const num = typeof value === 'number' ? value : parseFloat(String(value ?? 0));
  if (!Number.isFinite(num) || num < 0) {
    throw new Error(`${label} debe ser un número válido mayor o igual a cero.`);
  }
  return num;
}

export function money(value: unknown): number {
  return round2(nonNegative(value, 'Importe'));
}

export function isComboProduct(product?: Pick<CatalogProduct, 'categoria'> | null): boolean {
  return product?.categoria === 'Combo';
}

export function calculateComboCost(rows: ComboComponentRow[]): number {
  return money(
    (rows || []).reduce(
      (sum, row) => sum + money(nonNegative(row.cantidad, 'Cantidad') * nonNegative(row.costo, 'Costo')),
      0
    )
  );
}

export function validateComboComponents(
  rows: ComboComponentRow[],
  products: CatalogProduct[]
): ComboComponentRow[] {
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new Error('Agrega al menos un producto o servicio al combo.');
  }
  if (rows.length > 100) {
    throw new Error('Un combo admite hasta 100 componentes.');
  }
  const seenIds = new Set<string>();
  return rows.map((row) => {
    const product = products.find((p) => String(p.id) === String(row.productId));
    if (!product) {
      throw new Error('Falta un producto del combo. Reemplázalo o quítalo del desglose.');
    }
    if (isComboProduct(product)) {
      throw new Error('Usa productos o servicios directamente; no se permiten combos dentro de otros combos.');
    }
    if (seenIds.has(String(product.id))) {
      throw new Error(`Producto repetido en el combo: ${product.nombre}. Agrupa su cantidad en una sola fila.`);
    }
    seenIds.add(String(product.id));
    const cantidad = nonNegative(row.cantidad, `Cantidad de ${product.nombre}`);
    if (cantidad <= 0) {
      throw new Error(`Completa la cantidad de ${product.nombre} o quita ese componente.`);
    }
    return {
      productId: product.id,
      nombre: product.nombre,
      unidad: product.unidad || 'UND',
      categoria: product.categoria || 'Producto',
      cantidad,
      costo: money(row.costo ?? product.costo ?? product.precio ?? 0),
    };
  });
}

export function normalizeCatalogProduct(
  draft: Partial<CatalogProduct> & { nombre: string; precio: number },
  allProducts: CatalogProduct[]
): CatalogProduct {
  const trimmedName = String(draft.nombre || '').trim();
  if (!trimmedName) {
    throw new Error('Introduce el nombre del producto.');
  }
  const base: CatalogProduct = {
    id: draft.id || `prod-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    nombre: trimmedName,
    descripcion: String(draft.descripcion || '').trim(),
    categoria: draft.categoria || 'Producto',
    tagGrupo: draft.tagGrupo || 'General',
    unidad: draft.categoria === 'Combo' ? 'CMB' : draft.unidad || 'UND',
    costo: money(draft.costo ?? draft.precio ?? 0),
    precio: money(draft.precio ?? 0),
    stock: draft.categoria === 'Combo' || draft.categoria === 'Servicio' ? 0 : nonNegative(draft.stock ?? 0, 'Stock'),
    photoUrl: draft.photoUrl,
    notas: draft.notas,
    createdAt: draft.createdAt || new Date().toISOString(),
  };

  if (isComboProduct(base)) {
    const componentes = validateComboComponents(draft.componentes || [], allProducts);
    base.componentes = componentes;
    base.costo = calculateComboCost(componentes);
    base.requiereConfiguracion = false;
  }

  return base;
}

export function calculatePriceFromMarginPercent(cost: number, utilityPercent: number): number {
  const safeCost = money(cost);
  const pct = nonNegative(utilityPercent, 'Porcentaje de utilidad');
  return round2(safeCost * (1 + pct / 100));
}

export function calculateSectionSubtotal(section?: QuoteSection | null): number {
  if (!section || !Array.isArray(section.items)) return 0;
  return round2(
    section.items.reduce((sum, item) => sum + Math.max(0, Number(item.total) || 0), 0)
  );
}

export function calculateQuoteTotals(quote?: Partial<QuoteRecord> | null): QuoteTotals {
  if (!quote || !Array.isArray(quote.sections)) {
    return { subtotal: 0, ganancia: 0, baseImponible: 0, igv: 0, totalFinal: 0 };
  }

  if (
    (quote.saleRegistered || quote.status === 'Aceptada') &&
    typeof quote.totalFinal === 'number' &&
    Number.isFinite(quote.totalFinal) &&
    typeof quote.igv === 'number' &&
    Number.isFinite(quote.igv)
  ) {
    const base = round2(quote.totalFinal - quote.igv);
    return {
      subtotal: round2(quote.subtotal ?? base),
      ganancia: Number(quote.ganancia) || 0,
      baseImponible: base,
      igv: quote.igv,
      totalFinal: quote.totalFinal,
    };
  }

  let subtotal = 0;
  for (const section of quote.sections) {
    if (section.visible) {
      subtotal += calculateSectionSubtotal(section);
    }
  }

  const ganancia = Math.max(0, Number(quote.ganancia) || 0);
  const baseImponible = round2(subtotal + ganancia);
  const igv = quote.omitIgv ? 0 : round2(baseImponible * 0.18);
  const totalFinal = quote.omitIgv ? baseImponible : round2(baseImponible * 1.18);

  return {
    subtotal: round2(subtotal),
    ganancia: round2(ganancia),
    baseImponible,
    igv,
    totalFinal,
  };
}

export function reverseCalculateGanancia(
  desiredTotal: number,
  itemsTotal: number,
  omitIgv: boolean
): number {
  const desired = Number(desiredTotal) || 0;
  const items = Number(itemsTotal) || 0;
  if (omitIgv) return Math.max(0, round2(desired - items));
  return Math.max(0, round2(desired / 1.18 - items));
}

export function createEmptyQuote(
  nextSequenceNumber: number,
  currency: CurrencyCode = 'PEN',
  defaultObservaciones = 'Cotización válida por 7 días. Incluye atención personalizada.'
): QuoteRecord {
  const padded = String(nextSequenceNumber).padStart(4, '0');
  return {
    id: `cot-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    numero: `COT-${padded}`,
    fecha: new Date().toISOString().slice(0, 10),
    cliente: {
      nombre: '',
      ruc: '',
      direccion: '',
      contacto: '',
      telefono: '',
    },
    sections: [
      {
        id: `sec-${Date.now()}`,
        name: 'Propuesta Comercial',
        items: [],
        visible: true,
      },
    ],
    omitIgv: true,
    ganancia: 0,
    moneda: currency,
    observaciones: defaultObservaciones,
    status: 'Pendiente',
    saleRegistered: false,
  };
}

export function addProductToQuoteSection(
  quote: QuoteRecord,
  product: CatalogProduct,
  sectionId?: string,
  quantity = 1
): QuoteRecord {
  if (quote.saleRegistered || quote.status === 'Aceptada') {
    throw new Error('Esta venta ya está contabilizada. Duplica la cotización para crear otra propuesta.');
  }
  const targetSectionId = sectionId || quote.sections[0]?.id;
  if (!targetSectionId) {
    throw new Error('No hay sección activa en la cotización.');
  }
  const qty = Math.max(0.01, nonNegative(quantity, 'Cantidad'));
  const lineItem: QuoteLineItem = {
    ...product,
    uid: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    cantidad: qty,
    ancho: 1,
    alto: 1,
    total: round2(qty * product.precio),
  };

  return {
    ...quote,
    sections: quote.sections.map((sec) =>
      sec.id === targetSectionId ? { ...sec, items: [...sec.items, lineItem] } : sec
    ),
  };
}

export function updateQuoteLineItem(
  quote: QuoteRecord,
  sectionId: string,
  itemUid: string,
  updates: Partial<Pick<QuoteLineItem, 'cantidad' | 'precio' | 'ancho' | 'alto' | 'nombre' | 'descripcion'>>
): QuoteRecord {
  if (quote.saleRegistered || quote.status === 'Aceptada') {
    throw new Error('Esta venta ya está contabilizada.');
  }
  return {
    ...quote,
    sections: quote.sections.map((sec) => {
      if (sec.id !== sectionId) return sec;
      return {
        ...sec,
        items: sec.items.map((item) => {
          if (item.uid !== itemUid) return item;
          const next = { ...item, ...updates };
          if (
            String(next.unidad).toUpperCase() === 'M2' &&
            (updates.ancho !== undefined || updates.alto !== undefined)
          ) {
            const ancho = nonNegative(next.ancho ?? 1, 'Ancho');
            const alto = nonNegative(next.alto ?? 1, 'Alto');
            next.cantidad = round2(ancho * alto);
          }
          const cantidad = nonNegative(next.cantidad, 'Cantidad');
          const precio = nonNegative(next.precio, 'Precio');
          next.cantidad = cantidad;
          next.precio = precio;
          next.total = round2(cantidad * precio);
          return next;
        }),
      };
    }),
  };
}

export function computeStockRequirements(
  items: QuoteLineItem[],
  inventory: CatalogProduct[]
): Map<string, number> {
  const quantities = new Map<string, number>();
  const addQty = (id: string, qty: number, name: string) => {
    const product = inventory.find((p) => String(p.id) === String(id));
    if (!product) {
      throw new Error(`El producto "${name}" ya no existe en el catálogo.`);
    }
    if (product.categoria !== 'Servicio') {
      quantities.set(product.id, round2((quantities.get(product.id) || 0) + qty));
    }
  };

  for (const item of items) {
    const qty = nonNegative(item.cantidad, 'Cantidad');
    if (isComboProduct(item)) {
      const rows = validateComboComponents(item.componentes || [], inventory);
      for (const row of rows) {
        addQty(row.productId, round2(row.cantidad * qty), row.nombre);
      }
    } else {
      addQty(item.id, qty, item.nombre);
    }
  }
  return quantities;
}

export interface AcceptQuoteSaleResult {
  updatedQuote: QuoteRecord;
  updatedInventory: CatalogProduct[];
  workOrder: WorkOrderRecord;
  saleTransaction: TransactionItem;
}

/**
 * Motor Coty Ya GG: Acepta una cotización, valida y descuenta stock,
 * genera la orden de entrega y registra automáticamente el Ingreso en Ventas (Modo Empresa).
 */
export function acceptQuoteAndGenerateSale(
  quote: QuoteRecord,
  inventory: CatalogProduct[]
): AcceptQuoteSaleResult {
  if (quote.saleRegistered || quote.status === 'Aceptada') {
    throw new Error('Esta cotización ya fue aceptada y contabilizada.');
  }

  const visibleItems = quote.sections.flatMap((s) => (s.visible ? s.items : []));
  if (visibleItems.length === 0) {
    throw new Error('Agrega al menos un producto del catálogo antes de registrar la venta.');
  }

  const totals = calculateQuoteTotals(quote);
  if (totals.totalFinal <= 0) {
    throw new Error('El total de la venta debe ser mayor a cero.');
  }

  const requiredStock = computeStockRequirements(visibleItems, inventory);
  const updatedInventory = inventory.map((product) => {
    const needed = requiredStock.get(product.id);
    if (!needed || product.categoria === 'Servicio' || product.categoria === 'Combo') {
      return product;
    }
    if (needed > product.stock) {
      throw new Error(
        `Stock insuficiente para "${product.nombre}" (disponible: ${product.stock}, requerido: ${needed}).`
      );
    }
    return {
      ...product,
      stock: round2(product.stock - needed),
    };
  });

  const nowIso = new Date().toISOString();
  const clientLabel = quote.cliente.nombre?.trim() || 'Cliente Directo';

  const updatedQuote: QuoteRecord = {
    ...quote,
    status: 'Aceptada',
    saleRegistered: true,
    acceptedAt: nowIso,
    subtotal: totals.subtotal,
    igv: totals.igv,
    totalFinal: totals.totalFinal,
  };

  const workOrder: WorkOrderRecord = {
    id: `wo-${quote.id}`,
    quoteId: quote.id,
    quoteNumber: quote.numero,
    cliente: clientLabel,
    fecha: nowIso.slice(0, 10),
    estado: 'Por Despachar',
    items: visibleItems.map((i) => ({
      id: i.uid,
      nombre: i.nombre,
      cantidad: i.cantidad,
      unidad: i.unidad,
      despachado: false,
    })),
  };

  const saleTransaction: TransactionItem = {
    id: `sale-${quote.id}`,
    type: 'income',
    amount: totals.totalFinal,
    currency: quote.moneda,
    categoryId: 'ventas_negocio',
    description: `Venta ${quote.numero} · ${clientLabel}`,
    merchant: clientLabel,
    dateIso: nowIso,
    mode: 'empresa',
    source: 'coty_sale',
    quoteId: quote.id,
  };

  return {
    updatedQuote,
    updatedInventory,
    workOrder,
    saleTransaction,
  };
}

function escapeHtml(text: string): string {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Genera un documento HTML limpio con texto 100% seleccionable (sin exponer costos ni notas internas),
 * compatible con impresión PDF en Web y expo-print en iOS/Android.
 */
export function buildQuotePrintableHtml(
  quote: QuoteRecord,
  brandTitle = 'Catálogo & Ventas · Wendy',
  accentHex = '#ec4899'
): string {
  const totals = calculateQuoteTotals(quote);
  const symbol = quote.moneda === 'USD' ? '$' : quote.moneda === 'EUR' ? '€' : 'S/';

  const sectionsHtml = quote.sections
    .filter((s) => s.visible && s.items.length > 0)
    .map((sec) => {
      const rows = sec.items
        .map((item, idx) => {
          const unitPrice = round2(
            item.precio +
              (totals.subtotal > 0 ? (totals.ganancia * (item.total / totals.subtotal)) / item.cantidad : 0)
          );
          const lineDisplayTotal = round2(unitPrice * item.cantidad);
          return `
            <tr>
              <td>${idx + 1}</td>
              <td>
                <strong>${escapeHtml(item.nombre)}</strong>
                ${item.descripcion ? `<div class="desc">${escapeHtml(item.descripcion)}</div>` : ''}
              </td>
              <td class="num">${item.cantidad} ${escapeHtml(item.unidad)}</td>
              <td class="num">${symbol} ${unitPrice.toFixed(2)}</td>
              <td class="num"><strong>${symbol} ${lineDisplayTotal.toFixed(2)}</strong></td>
            </tr>`;
        })
        .join('');

      return `
        <div class="section">
          <h3>${escapeHtml(sec.name)}</h3>
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Descripción Comercial</th>
                <th class="num">Cant.</th>
                <th class="num">P. Unit.</th>
                <th class="num">Importe</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>`;
    })
    .join('');

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <title>Cotización ${escapeHtml(quote.numero)}</title>
  <style>
    * { box-sizing: border-box; font-family: 'Segoe UI', system-ui, -apple-system, sans-serif; }
    body { margin: 0; padding: 28px; color: #18181b; background: #ffffff; font-size: 13px; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3px solid ${accentHex}; padding-bottom: 16px; margin-bottom: 20px; }
    .brand { font-size: 22px; font-weight: 800; color: ${accentHex}; }
    .badge { background: #fdf2f8; border: 1px solid ${accentHex}; color: ${accentHex}; padding: 6px 12px; border-radius: 8px; font-weight: 700; text-align: right; }
    .client-box { background: #fafafa; border: 1px solid #e4e4e7; border-radius: 10px; padding: 14px; margin-bottom: 20px; display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
    h3 { margin: 14px 0 8px; color: #27272a; font-size: 14px; text-transform: uppercase; letter-spacing: 0.04em; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
    th { background: #18181b; color: #ffffff; text-align: left; padding: 9px 10px; font-size: 12px; }
    td { padding: 9px 10px; border-bottom: 1px solid #e4e4e7; vertical-align: top; }
    .num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
    .desc { color: #52525b; font-size: 11.5px; margin-top: 2px; }
    .totals { margin-left: auto; width: 280px; border: 1px solid #e4e4e7; border-radius: 10px; padding: 12px 16px; background: #fafafa; }
    .tot-row { display: flex; justify-content: space-between; padding: 4px 0; }
    .tot-final { border-top: 2px solid ${accentHex}; margin-top: 6px; padding-top: 8px; font-size: 16px; font-weight: 800; color: ${accentHex}; }
    .notes { margin-top: 22px; padding: 12px; border-left: 3px solid ${accentHex}; background: #fafafa; color: #3f3f46; font-size: 12px; }
    .footer { margin-top: 28px; text-align: center; font-size: 11px; color: #71717a; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">${escapeHtml(brandTitle)}</div>
      <div style="color:#52525b;margin-top:4px;">Motor Comercial Coty Ya · Seryver G&amp;G</div>
    </div>
    <div class="badge">
      <div>${escapeHtml(quote.numero)}</div>
      <div style="font-size:11px;font-weight:500;color:#52525b;">Fecha: ${escapeHtml(quote.fecha)}</div>
    </div>
  </div>
  <div class="client-box">
    <div><strong>Cliente:</strong> ${escapeHtml(quote.cliente.nombre || 'Cliente General')}</div>
    <div><strong>RUC / DNI:</strong> ${escapeHtml(quote.cliente.ruc || '—')}</div>
    <div><strong>Teléfono:</strong> ${escapeHtml(quote.cliente.telefono || '—')}</div>
    <div><strong>Dirección:</strong> ${escapeHtml(quote.cliente.direccion || '—')}</div>
  </div>
  ${sectionsHtml}
  <div class="totals">
    <div class="tot-row"><span>Base Imponible:</span><strong>${symbol} ${totals.baseImponible.toFixed(2)}</strong></div>
    ${
      quote.omitIgv
        ? `<div class="tot-row"><span>IGV (No aplica):</span><span>${symbol} 0.00</span></div>`
        : `<div class="tot-row"><span>IGV (18%):</span><strong>${symbol} ${totals.igv.toFixed(2)}</strong></div>`
    }
    <div class="tot-row tot-final"><span>TOTAL:</span><span>${symbol} ${totals.totalFinal.toFixed(2)}</span></div>
  </div>
  ${
    quote.observaciones
      ? `<div class="notes"><strong>Condiciones comerciales:</strong><br/>${escapeHtml(quote.observaciones)}</div>`
      : ''
  }
  <div class="footer">Documento comercial generado con tecnología Coty Ya GG · Texto seleccionable</div>
</body>
</html>`;
}
