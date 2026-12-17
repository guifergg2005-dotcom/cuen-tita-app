'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle,
  Copy,
  Crown,
  FilePdf,
  Package,
  Plus,
  Printer,
  Receipt,
  ShoppingCart,
  Sparkle,
  Trash,
  Truck,
  User,
  X,
} from '@phosphor-icons/react';
import {
  addProductToQuoteSection,
  buildQuotePrintableHtml,
  calculateQuoteTotals,
  createEmptyQuote,
  formatMoney,
  reverseCalculateGanancia,
  updateQuoteLineItem,
  type CatalogProduct,
  type QuoteRecord,
} from '@control-gastos/core';
import { useAppStore } from '@/context/app-store';
import { fireWendyConfetti, WendyVipLockedGuard } from './wendy-helpers';

export interface WendyCotySalesViewProps {
  initialProduct?: CatalogProduct | null;
  onClearInitialProduct?: () => void;
}

export function WendyCotySalesView({
  initialProduct,
  onClearInitialProduct,
}: WendyCotySalesViewProps) {
  const {
    state,
    theme,
    saveWendyQuote,
    deleteWendyQuote,
    acceptWendyQuoteAsSale,
    updateWendyWorkOrderStatus,
    setAccountMode,
    pushToast,
  } = useAppStore();

  const [tab, setTab] = useState<'builder' | 'history' | 'orders'>('builder');
  const [draftQuote, setDraftQuote] = useState<QuoteRecord>(() =>
    createEmptyQuote(state.wendyQuotes.length + 1, state.profile.defaultCurrency)
  );
  const [desiredTotalInput, setDesiredTotalInput] = useState('');
  const [previewHtmlQuote, setPreviewHtmlQuote] = useState<QuoteRecord | null>(null);

  useEffect(() => {
    if (initialProduct) {
      setTab('builder');
      setDraftQuote((prev) => {
        if (prev.saleRegistered || prev.status === 'Aceptada') {
          const fresh = createEmptyQuote(state.wendyQuotes.length + 1, state.profile.defaultCurrency);
          return addProductToQuoteSection(fresh, initialProduct);
        }
        return addProductToQuoteSection(prev, initialProduct);
      });
      onClearInitialProduct?.();
    }
  }, [initialProduct, onClearInitialProduct, state.wendyQuotes.length, state.profile.defaultCurrency]);

  const totals = useMemo(() => calculateQuoteTotals(draftQuote), [draftQuote]);

  if (!state.profile.isWendyVip) {
    return <WendyVipLockedGuard moduleTitle="Ventas & Cotizador Coty Ya GG" />;
  }

  const handleStartFreshQuote = () => {
    setDraftQuote(createEmptyQuote(state.wendyQuotes.length + 1, state.profile.defaultCurrency));
    setDesiredTotalInput('');
  };

  const handleAddCatalogItem = (prod: CatalogProduct) => {
    try {
      setDraftQuote((prev) => addProductToQuoteSection(prev, prod));
    } catch (err) {
      pushToast({
        title: 'Aviso Coty Ya',
        message: err instanceof Error ? err.message : 'No se pudo agregar el producto.',
        emoji: '⚠️',
      });
    }
  };

  const handleRemoveLineItem = (sectionId: string, uid: string) => {
    setDraftQuote((prev) => ({
      ...prev,
      sections: prev.sections.map((s) =>
        s.id === sectionId ? { ...s, items: s.items.filter((i) => i.uid !== uid) } : s
      ),
    }));
  };

  const handleApplyDesiredTotal = () => {
    const val = parseFloat(desiredTotalInput);
    if (!Number.isFinite(val) || val <= 0) return;
    const g = reverseCalculateGanancia(val, totals.subtotal, draftQuote.omitIgv);
    setDraftQuote((prev) => ({ ...prev, ganancia: g }));
  };

  const handleSaveDraft = () => {
    const withTotals: QuoteRecord = {
      ...draftQuote,
      subtotal: totals.subtotal,
      igv: totals.igv,
      totalFinal: totals.totalFinal,
    };
    saveWendyQuote(withTotals);
    setDraftQuote(withTotals);
    pushToast({
      title: 'Cotización guardada 💖',
      message: `${withTotals.numero} quedó registrada en tu historial.`,
      emoji: '📄',
    });
  };

  const handleOpenPrintableWindow = (quoteToPrint: QuoteRecord) => {
    const html = buildQuotePrintableHtml(
      quoteToPrint,
      `${state.profile.companyName || 'Catálogo Exclusivo · Wendy'}`,
      theme.colors.accent
    );
    const win = window.open('', '_blank', 'width=920,height=780');
    if (win) {
      win.document.open();
      win.document.write(html);
      win.document.close();
      win.focus();
      setTimeout(() => win.print(), 350);
    } else {
      setPreviewHtmlQuote(quoteToPrint);
    }
  };

  const handleCloseSaleNow = (quoteToAccept: QuoteRecord) => {
    try {
      const qTotals = calculateQuoteTotals(quoteToAccept);
      const prepared: QuoteRecord = {
        ...quoteToAccept,
        subtotal: qTotals.subtotal,
        igv: qTotals.igv,
        totalFinal: qTotals.totalFinal,
      };
      const tx = acceptWendyQuoteAsSale(prepared);
      setAccountMode('empresa');
      fireWendyConfetti('sale');
      pushToast({
        title: '¡Venta registrada en tus Ingresos! 🎉💖',
        message: `Se descontó el stock, se creó la orden de entrega y sumaste ${formatMoney(tx.amount, tx.currency)} en Modo Empresa.`,
        emoji: '💎',
      });
      setDraftQuote(createEmptyQuote(state.wendyQuotes.length + 2, state.profile.defaultCurrency));
      setTab('history');
    } catch (err) {
      pushToast({
        title: 'No se pudo contabilizar la venta',
        message: err instanceof Error ? err.message : 'Agrega productos y verifica el stock.',
        emoji: '⚠️',
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header VIP Coty Ya */}
      <div className="clay-card-accent rounded-3xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-bold"
              style={{ backgroundColor: 'var(--app-accent-soft)', color: 'var(--app-accent-bright)' }}>
              <Crown size={14} weight="fill" /> Motor Comercial Coty Ya GG · Seryver G&amp;G
            </div>
            <h2 className="mt-2 text-2xl font-bold" style={{ color: 'var(--app-text)' }}>
              Ventas &amp; Cotizaciones de Wendy
            </h2>
            <p className="mt-1 text-sm" style={{ color: 'var(--app-text-secondary)' }}>
              Arma propuestas con tu catálogo, exporta PDFs con texto seleccionable y contabiliza ventas directo en tus ingresos de Empresa.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {([
              { id: 'builder', label: 'Nueva Venta / Cotización' },
              { id: 'history', label: `Historial (${state.wendyQuotes.length})` },
              { id: 'orders', label: `Despachos (${state.wendyWorkOrders.length})` },
            ] as const).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className="rounded-full px-4 py-2 text-xs font-bold transition"
                style={{
                  backgroundColor: tab === t.id ? 'var(--app-accent)' : 'var(--app-surface)',
                  color: tab === t.id ? 'var(--app-accent-ink)' : 'var(--app-text-secondary)',
                  border: '1px solid var(--app-border)',
                }}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {tab === 'builder' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Selector rápido del catálogo */}
          <div className="clay-card rounded-3xl p-5 lg:col-span-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold uppercase tracking-wider" style={{ color: 'var(--app-accent-bright)' }}>
                1. Toca para agregar de tu Catálogo
              </h3>
              <span className="text-xs" style={{ color: 'var(--app-text-muted)' }}>
                {state.wendyCatalog.length} ítems
              </span>
            </div>

            <div className="mt-4 max-h-[480px] space-y-2.5 overflow-y-auto pr-1">
              {state.wendyCatalog.map((prod) => (
                <div
                  key={prod.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border p-3 transition hover:brightness-110"
                  style={{ borderColor: 'var(--app-border)', backgroundColor: 'var(--app-bg-secondary)' }}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {prod.photoUrl ? (
                      <img
                        src={prod.photoUrl}
                        alt={prod.nombre}
                        className="h-12 w-12 shrink-0 rounded-xl object-cover border"
                        style={{ borderColor: 'var(--app-border-accent)' }}
                      />
                    ) : (
                      <div
                        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-lg"
                        style={{ backgroundColor: 'var(--app-accent-soft)', color: 'var(--app-accent-bright)' }}
                      >
                        <Package size={22} weight="duotone" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="truncate text-sm font-bold" style={{ color: 'var(--app-text)' }}>
                        {prod.nombre}
                      </div>
                      <div className="text-xs tabular-nums" style={{ color: 'var(--app-text-muted)' }}>
                        {formatMoney(prod.precio, draftQuote.moneda)} · {prod.unidad}
                        {prod.categoria === 'Producto' ? ` · Stock: ${prod.stock}` : ` · ${prod.categoria}`}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleAddCatalogItem(prod)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold"
                    style={{ backgroundColor: 'var(--app-accent)', color: 'var(--app-accent-ink)' }}
                  >
                    <Plus size={14} weight="bold" /> Agregar
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Constructor de la cotización / venta */}
          <div className="clay-card rounded-3xl p-6 lg:col-span-7 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Receipt size={20} style={{ color: 'var(--app-accent)' }} />
                <span className="text-lg font-bold" style={{ color: 'var(--app-text)' }}>
                  {draftQuote.numero}
                </span>
                <span className="rounded-full px-2.5 py-0.5 text-xs font-semibold"
                  style={{ backgroundColor: 'var(--app-accent-soft)', color: 'var(--app-accent-bright)' }}>
                  {draftQuote.status}
                </span>
              </div>
              <button
                type="button"
                onClick={handleStartFreshQuote}
                className="text-xs font-semibold underline"
                style={{ color: 'var(--app-text-secondary)' }}
              >
                + Nueva numeración limpia
              </button>
            </div>

            {/* Cliente */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-semibold" style={{ color: 'var(--app-text-muted)' }}>
                  Cliente / Comprador
                </label>
                <div className="relative mt-1">
                  <input
                    type="text"
                    list="wendy-clients-list"
                    value={draftQuote.cliente.nombre}
                    onChange={(e) =>
                      setDraftQuote((prev) => ({
                        ...prev,
                        cliente: { ...prev.cliente, nombre: e.target.value },
                      }))
                    }
                    placeholder="Ej: María Fernández"
                    className="w-full rounded-xl border px-3 py-2 text-sm outline-none"
                    style={{
                      backgroundColor: 'var(--app-bg-secondary)',
                      borderColor: 'var(--app-border)',
                      color: 'var(--app-text)',
                    }}
                  />
                  <datalist id="wendy-clients-list">
                    {state.wendyClients.map((c, idx) => (
                      <option key={`${c.nombre}-${idx}`} value={c.nombre} />
                    ))}
                  </datalist>
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold" style={{ color: 'var(--app-text-muted)' }}>
                  Celular / RUC o DNI
                </label>
                <input
                  type="text"
                  value={draftQuote.cliente.telefono || ''}
                  onChange={(e) =>
                    setDraftQuote((prev) => ({
                      ...prev,
                      cliente: { ...prev.cliente, telefono: e.target.value },
                    }))
                  }
                  placeholder="999 888 777"
                  className="mt-1 w-full rounded-xl border px-3 py-2 text-sm outline-none"
                  style={{
                    backgroundColor: 'var(--app-bg-secondary)',
                    borderColor: 'var(--app-border)',
                    color: 'var(--app-text)',
                  }}
                />
              </div>
            </div>

            {/* Ítems */}
            <div className="space-y-3">
              {draftQuote.sections.map((section) => (
                <div
                  key={section.id}
                  className="rounded-2xl border p-4"
                  style={{ borderColor: 'var(--app-border)', backgroundColor: 'var(--app-bg-secondary)' }}
                >
                  <input
                    type="text"
                    value={section.name}
                    onChange={(e) =>
                      setDraftQuote((prev) => ({
                        ...prev,
                        sections: prev.sections.map((s) =>
                          s.id === section.id ? { ...s, name: e.target.value } : s
                        ),
                      }))
                    }
                    className="mb-3 w-full bg-transparent text-xs font-bold uppercase tracking-wider outline-none"
                    style={{ color: 'var(--app-accent-bright)' }}
                  />

                  {section.items.length === 0 ? (
                    <p className="py-6 text-center text-xs" style={{ color: 'var(--app-text-muted)' }}>
                      Selecciona productos de tu catálogo a la izquierda para armar la venta.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {section.items.map((item) => (
                        <div
                          key={item.uid}
                          className="rounded-xl border p-3"
                          style={{ borderColor: 'var(--app-border)', backgroundColor: 'var(--app-surface)' }}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-sm font-bold" style={{ color: 'var(--app-text)' }}>
                              {item.nombre}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleRemoveLineItem(section.id, item.uid)}
                              className="text-xs text-rose-400 hover:text-rose-300"
                              aria-label="Quitar ítem"
                            >
                              <Trash size={16} />
                            </button>
                          </div>

                          <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4">
                            {item.unidad === 'M2' && (
                              <>
                                <div>
                                  <span className="text-[10px]" style={{ color: 'var(--app-text-muted)' }}>Ancho (m)</span>
                                  <input
                                    type="number"
                                    step="0.1"
                                    value={item.ancho ?? 1}
                                    onChange={(e) =>
                                      setDraftQuote((prev) =>
                                        updateQuoteLineItem(prev, section.id, item.uid, {
                                          ancho: parseFloat(e.target.value) || 0,
                                        })
                                      )
                                    }
                                    className="w-full rounded-lg border px-2 py-1 text-xs tabular-nums"
                                    style={{ backgroundColor: 'var(--app-bg)', borderColor: 'var(--app-border)' }}
                                  />
                                </div>
                                <div>
                                  <span className="text-[10px]" style={{ color: 'var(--app-text-muted)' }}>Alto (m)</span>
                                  <input
                                    type="number"
                                    step="0.1"
                                    value={item.alto ?? 1}
                                    onChange={(e) =>
                                      setDraftQuote((prev) =>
                                        updateQuoteLineItem(prev, section.id, item.uid, {
                                          alto: parseFloat(e.target.value) || 0,
                                        })
                                      )
                                    }
                                    className="w-full rounded-lg border px-2 py-1 text-xs tabular-nums"
                                    style={{ backgroundColor: 'var(--app-bg)', borderColor: 'var(--app-border)' }}
                                  />
                                </div>
                              </>
                            )}
                            <div>
                              <span className="text-[10px]" style={{ color: 'var(--app-text-muted)' }}>
                                Cant. ({item.unidad})
                              </span>
                              <input
                                type="number"
                                min="0.1"
                                step="1"
                                value={item.cantidad}
                                onChange={(e) =>
                                  setDraftQuote((prev) =>
                                    updateQuoteLineItem(prev, section.id, item.uid, {
                                      cantidad: parseFloat(e.target.value) || 0,
                                    })
                                  )
                                }
                                className="w-full rounded-lg border px-2 py-1 text-xs tabular-nums"
                                style={{ backgroundColor: 'var(--app-bg)', borderColor: 'var(--app-border)' }}
                              />
                            </div>
                            <div>
                              <span className="text-[10px]" style={{ color: 'var(--app-text-muted)' }}>Precio Unit.</span>
                              <input
                                type="number"
                                min="0"
                                step="0.5"
                                value={item.precio}
                                onChange={(e) =>
                                  setDraftQuote((prev) =>
                                    updateQuoteLineItem(prev, section.id, item.uid, {
                                      precio: parseFloat(e.target.value) || 0,
                                    })
                                  )
                                }
                                className="w-full rounded-lg border px-2 py-1 text-xs tabular-nums"
                                style={{ backgroundColor: 'var(--app-bg)', borderColor: 'var(--app-border)' }}
                              />
                            </div>
                            <div className="flex flex-col justify-end text-right">
                              <span className="text-[10px]" style={{ color: 'var(--app-text-muted)' }}>Importe</span>
                              <span className="text-sm font-bold tabular-nums" style={{ color: 'var(--app-accent-bright)' }}>
                                {formatMoney(item.total, draftQuote.moneda)}
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Ajustes financieros Coty Ya (Ganancia + IGV 18%) */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="text-xs font-semibold" style={{ color: 'var(--app-text-muted)' }}>
                  Utilidad extra ({draftQuote.moneda})
                </label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={draftQuote.ganancia}
                  onChange={(e) =>
                    setDraftQuote((prev) => ({
                      ...prev,
                      ganancia: Math.max(0, parseFloat(e.target.value) || 0),
                    }))
                  }
                  className="mt-1 w-full rounded-xl border px-3 py-2 text-sm tabular-nums"
                  style={{ backgroundColor: 'var(--app-bg-secondary)', borderColor: 'var(--app-border)' }}
                />
              </div>

              <div>
                <label className="text-xs font-semibold" style={{ color: 'var(--app-text-muted)' }}>
                  Fijar Total Deseado
                </label>
                <div className="mt-1 flex gap-1.5">
                  <input
                    type="number"
                    placeholder="Ej: 250"
                    value={desiredTotalInput}
                    onChange={(e) => setDesiredTotalInput(e.target.value)}
                    className="w-full rounded-xl border px-2.5 py-2 text-xs tabular-nums"
                    style={{ backgroundColor: 'var(--app-bg-secondary)', borderColor: 'var(--app-border)' }}
                  />
                  <button
                    type="button"
                    onClick={handleApplyDesiredTotal}
                    className="rounded-xl border px-2.5 text-xs font-bold"
                    style={{ borderColor: 'var(--app-border-accent)', color: 'var(--app-accent-bright)' }}
                  >
                    Aplicar
                  </button>
                </div>
              </div>

              <div className="flex items-end">
                <button
                  type="button"
                  onClick={() => setDraftQuote((prev) => ({ ...prev, omitIgv: !prev.omitIgv }))}
                  className="w-full rounded-xl border px-3 py-2 text-xs font-bold transition"
                  style={{
                    borderColor: draftQuote.omitIgv ? 'var(--app-border)' : 'var(--app-border-accent)',
                    backgroundColor: draftQuote.omitIgv ? 'var(--app-bg-secondary)' : 'var(--app-accent-soft)',
                    color: draftQuote.omitIgv ? 'var(--app-text-secondary)' : 'var(--app-accent-bright)',
                  }}
                >
                  {draftQuote.omitIgv ? 'Sin IGV (Precio directo)' : 'Con IGV (+18% incluido)'}
                </button>
              </div>
            </div>

            {/* Resumen de Totales */}
            <div
              className="rounded-2xl border p-4 space-y-1.5"
              style={{ borderColor: 'var(--app-border-accent)', backgroundColor: 'var(--app-bg-secondary)' }}
            >
              <div className="flex justify-between text-xs" style={{ color: 'var(--app-text-secondary)' }}>
                <span>Subtotal catálogo:</span>
                <span className="tabular-nums">{formatMoney(totals.subtotal, draftQuote.moneda)}</span>
              </div>
              {totals.ganancia > 0 && (
                <div className="flex justify-between text-xs" style={{ color: 'var(--app-text-secondary)' }}>
                  <span>Ganancia comercial añadida:</span>
                  <span className="tabular-nums">+{formatMoney(totals.ganancia, draftQuote.moneda)}</span>
                </div>
              )}
              {!draftQuote.omitIgv && (
                <div className="flex justify-between text-xs" style={{ color: 'var(--app-text-secondary)' }}>
                  <span>IGV (18%):</span>
                  <span className="tabular-nums">{formatMoney(totals.igv, draftQuote.moneda)}</span>
                </div>
              )}
              <div className="flex justify-between border-t pt-2 text-lg font-extrabold"
                style={{ borderColor: 'var(--app-border)', color: 'var(--app-accent-bright)' }}>
                <span>TOTAL VENTA:</span>
                <span className="tabular-nums">{formatMoney(totals.totalFinal, draftQuote.moneda)}</span>
              </div>
            </div>

            {/* Botones de Acción */}
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleSaveDraft}
                className="rounded-full border px-5 py-2.5 text-xs font-bold"
                style={{ borderColor: 'var(--app-border-accent)', color: 'var(--app-text)' }}
              >
                Guardar Cotización
              </button>

              <button
                type="button"
                onClick={() => handleOpenPrintableWindow(draftQuote)}
                className="inline-flex items-center gap-2 rounded-full border px-5 py-2.5 text-xs font-bold"
                style={{ borderColor: 'var(--app-border)', backgroundColor: 'var(--app-surface)', color: 'var(--app-accent-bright)' }}
              >
                <Printer size={16} /> Imprimir / Guardar PDF
              </button>

              <button
                type="button"
                onClick={() => handleCloseSaleNow(draftQuote)}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-full px-6 py-2.5 text-xs font-extrabold shadow-lg transition hover:brightness-110"
                style={{ backgroundColor: 'var(--app-accent)', color: 'var(--app-accent-ink)' }}
              >
                <ShoppingCart size={16} weight="bold" />
                Cerrar Venta y Sumar a mis Ingresos
              </button>
            </div>
          </div>
        </div>
      )}

      {tab === 'history' && (
        <div className="clay-card rounded-3xl p-6">
          {state.wendyQuotes.length === 0 ? (
            <p className="py-10 text-center text-sm" style={{ color: 'var(--app-text-muted)' }}>
              Aún no tienes cotizaciones o ventas registradas. ¡Crea la primera en la pestaña Nueva Venta!
            </p>
          ) : (
            <div className="space-y-3">
              {state.wendyQuotes.map((q) => {
                const qTotals = calculateQuoteTotals(q);
                return (
                  <div
                    key={q.id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-4"
                    style={{ borderColor: 'var(--app-border)', backgroundColor: 'var(--app-bg-secondary)' }}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold" style={{ color: 'var(--app-text)' }}>{q.numero}</span>
                        <span
                          className="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                          style={{
                            backgroundColor: q.status === 'Aceptada' ? 'rgba(52,211,153,0.18)' : 'var(--app-accent-soft)',
                            color: q.status === 'Aceptada' ? 'var(--app-positive)' : 'var(--app-accent-bright)',
                          }}
                        >
                          {q.status === 'Aceptada' ? 'Venta Contabilizada ✓' : q.status}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-2 text-xs" style={{ color: 'var(--app-text-secondary)' }}>
                        <User size={13} /> {q.cliente.nombre || 'Cliente Directo'} · {q.fecha}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="mr-2 text-base font-extrabold tabular-nums" style={{ color: 'var(--app-accent-bright)' }}>
                        {formatMoney(qTotals.totalFinal, q.moneda)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setPreviewHtmlQuote(q)}
                        className="inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-semibold"
                        style={{ borderColor: 'var(--app-border)', color: 'var(--app-text-secondary)' }}
                      >
                        <FilePdf size={15} /> Vista PDF
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const dup = createEmptyQuote(state.wendyQuotes.length + 1, q.moneda, q.observaciones);
                          setDraftQuote({
                            ...q,
                            id: dup.id,
                            numero: dup.numero,
                            fecha: dup.fecha,
                            status: 'Pendiente',
                            saleRegistered: false,
                          });
                          setTab('builder');
                        }}
                        className="inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-semibold"
                        style={{ borderColor: 'var(--app-border)', color: 'var(--app-text-secondary)' }}
                      >
                        <Copy size={14} /> Duplicar
                      </button>
                      {!q.saleRegistered && q.status !== 'Aceptada' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleCloseSaleNow(q)}
                            className="inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-bold"
                            style={{ backgroundColor: 'var(--app-accent)', color: 'var(--app-accent-ink)' }}
                          >
                            <CheckCircle size={15} weight="bold" /> Registrar Venta
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteWendyQuote(q.id)}
                            className="p-1.5 text-rose-400 hover:text-rose-300"
                            aria-label="Eliminar cotización"
                          >
                            <Trash size={15} />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === 'orders' && (
        <div className="clay-card rounded-3xl p-6">
          {state.wendyWorkOrders.length === 0 ? (
            <p className="py-10 text-center text-sm" style={{ color: 'var(--app-text-muted)' }}>
              Cada venta cerrada genera aquí automáticamente su orden de entrega/despacho.
            </p>
          ) : (
            <div className="space-y-3">
              {state.wendyWorkOrders.map((wo) => (
                <div
                  key={wo.id}
                  className="rounded-2xl border p-4"
                  style={{ borderColor: 'var(--app-border)', backgroundColor: 'var(--app-bg-secondary)' }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 font-bold" style={{ color: 'var(--app-text)' }}>
                        <Truck size={18} style={{ color: 'var(--app-accent)' }} />
                        {wo.quoteNumber} · {wo.cliente}
                      </div>
                      <div className="mt-1 text-xs" style={{ color: 'var(--app-text-muted)' }}>
                        Fecha: {wo.fecha} · {wo.items.length} ítem(s)
                      </div>
                    </div>
                    <div className="flex gap-1.5">
                      {(['Por Despachar', 'En Proceso', 'Entregado'] as const).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => updateWendyWorkOrderStatus(wo.id, st)}
                          className="rounded-full px-3 py-1 text-xs font-bold"
                          style={{
                            backgroundColor: wo.estado === st ? 'var(--app-accent)' : 'var(--app-surface)',
                            color: wo.estado === st ? 'var(--app-accent-ink)' : 'var(--app-text-secondary)',
                          }}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Modal de vista previa PDF con texto seleccionable */}
      {previewHtmlQuote && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="flex h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border bg-zinc-900"
            style={{ borderColor: 'var(--app-border-accent)' }}>
            <div className="flex items-center justify-between border-b border-zinc-800 px-5 py-3.5">
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <Sparkle size={16} style={{ color: 'var(--app-accent)' }} />
                Vista Previa Comercial · {previewHtmlQuote.numero}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleOpenPrintableWindow(previewHtmlQuote)}
                  className="inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold"
                  style={{ backgroundColor: 'var(--app-accent)', color: 'var(--app-accent-ink)' }}
                >
                  <Printer size={15} /> Imprimir / Guardar PDF
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewHtmlQuote(null)}
                  className="rounded-full p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white"
                >
                  <X size={18} />
                </button>
              </div>
            </div>
            <iframe
              title={`Vista previa ${previewHtmlQuote.numero}`}
              srcDoc={buildQuotePrintableHtml(
                previewHtmlQuote,
                `${state.profile.companyName || 'Catálogo Exclusivo · Wendy'}`,
                theme.colors.accent
              )}
              className="w-full flex-1 bg-white"
            />
          </div>
        </div>
      )}
    </div>
  );
}
