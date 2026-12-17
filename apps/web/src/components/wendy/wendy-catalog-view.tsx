'use client';

import React, { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Calculator,
  Camera,
  Check,
  Crown,
  ImageSquare,
  MagnifyingGlass,
  Minus,
  Package,
  PencilSimple,
  Percent,
  Plus,
  ShoppingBag,
  Sparkle,
  Stack,
  Tag,
  Trash,
  WarningCircle,
  Wrench,
  X,
} from '@phosphor-icons/react';
import {
  calculateComboCost,
  calculatePriceFromMarginPercent,
  formatMoney,
  round2,
  type CatalogProduct,
  type ComboComponentRow,
  type ProductCategoryType,
  type ProductUnit,
} from '@control-gastos/core';
import { useAppStore } from '@/context/app-store';
import { compressImageFileToDataUrl, WendyVipLockedGuard } from './wendy-helpers';

export interface WendyCatalogViewProps {
  onGoToQuotes?: (preselectedProduct?: CatalogProduct) => void;
}

const SELECTABLE_UNITS: Array<{ value: ProductUnit; label: string }> = [
  { value: 'UND', label: 'UND · Unidad' },
  { value: 'M2', label: 'M2 · Metro cuadrado' },
  { value: 'SRV', label: 'SRV · Servicio' },
  { value: 'DIA', label: 'DIA · Día / Jornada' },
];

const QUICK_MARGIN_PRESETS = [30, 50, 80, 100, 150];
const SUGGESTED_GROUPS = ['Destacados', 'Productos', 'Servicios', 'Combos VIP', 'General'];

export function WendyCatalogView({ onGoToQuotes }: WendyCatalogViewProps) {
  const {
    state,
    upsertWendyProduct,
    deleteWendyProduct,
    pushToast,
  } = useAppStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'Todos' | ProductCategoryType>('Todos');
  const [groupFilter, setGroupFilter] = useState<string>('Todos');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [categoria, setCategoria] = useState<ProductCategoryType>('Producto');
  const [tagGrupo, setTagGrupo] = useState('Destacados');
  const [unidad, setUnidad] = useState<ProductUnit>('UND');
  const [costoInput, setCostoInput] = useState('0');
  const [utilityPctInput, setUtilityPctInput] = useState('50');
  const [precioInput, setPrecioInput] = useState('0');
  const [stockInput, setStockInput] = useState('10');
  const [existingPhotoUrl, setExistingPhotoUrl] = useState<string | undefined>(undefined);
  const [newPhotoDataUrl, setNewPhotoDataUrl] = useState<string | undefined>(undefined);
  const [comboRows, setComboRows] = useState<ComboComponentRow[]>([]);
  const [selectedComponentId, setSelectedComponentId] = useState<string>('');

  const [photoLoading, setPhotoLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const currency = state.profile.defaultCurrency;
  const catalog = state.wendyCatalog;

  const availableGroups = useMemo(() => {
    const groups = new Set<string>();
    for (const item of catalog) {
      if (item.tagGrupo?.trim()) {
        groups.add(item.tagGrupo.trim());
      }
    }
    return ['Todos', ...Array.from(groups)];
  }, [catalog]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return catalog.filter((item) => {
      if (typeFilter !== 'Todos' && item.categoria !== typeFilter) return false;
      if (groupFilter !== 'Todos' && (item.tagGrupo || 'General') !== groupFilter) return false;
      if (!q) return true;
      return (
        item.nombre.toLowerCase().includes(q) ||
        item.descripcion.toLowerCase().includes(q) ||
        (item.tagGrupo || '').toLowerCase().includes(q)
      );
    });
  }, [catalog, searchQuery, typeFilter, groupFilter]);

  const stats = useMemo(() => {
    let physicalCount = 0;
    let totalUnits = 0;
    let combosAndServices = 0;
    let retailInventoryValue = 0;
    let costInventoryValue = 0;

    for (const p of catalog) {
      if (p.categoria === 'Producto') {
        physicalCount += 1;
        totalUnits += Math.max(0, Number(p.stock) || 0);
        retailInventoryValue += Math.max(0, Number(p.stock) || 0) * Math.max(0, Number(p.precio) || 0);
        costInventoryValue += Math.max(0, Number(p.stock) || 0) * Math.max(0, Number(p.costo) || 0);
      } else {
        combosAndServices += 1;
      }
    }

    return {
      totalItems: catalog.length,
      physicalCount,
      totalUnits: round2(totalUnits),
      combosAndServices,
      retailInventoryValue: round2(retailInventoryValue),
      costInventoryValue: round2(costInventoryValue),
    };
  }, [catalog]);

  const eligibleComboComponents = useMemo(
    () => catalog.filter((p) => p.categoria !== 'Combo' && p.id !== editingId),
    [catalog, editingId]
  );

  const liveComboCost = useMemo(() => calculateComboCost(comboRows), [comboRows]);

  const comboIndividualRetailSum = useMemo(() => {
    return round2(
      comboRows.reduce((sum, row) => {
        const found = catalog.find((p) => p.id === row.productId);
        const unitSalePrice = found ? found.precio : row.costo;
        return sum + (Number(row.cantidad) || 0) * unitSalePrice;
      }, 0)
    );
  }, [comboRows, catalog]);

  const effectiveCost = useMemo(() => {
    if (categoria === 'Combo') return liveComboCost;
    const parsed = parseFloat(costoInput);
    return Number.isFinite(parsed) && parsed >= 0 ? round2(parsed) : 0;
  }, [categoria, liveComboCost, costoInput]);

  const effectivePrice = useMemo(() => {
    const parsed = parseFloat(precioInput);
    return Number.isFinite(parsed) && parsed >= 0 ? round2(parsed) : 0;
  }, [precioInput]);

  const liveUnitProfit = round2(effectivePrice - effectiveCost);
  const liveMarginPct =
    effectiveCost > 0 ? round2(((effectivePrice - effectiveCost) / effectiveCost) * 100) : 0;

  if (!state.profile.isWendyVip) {
    return <WendyVipLockedGuard moduleTitle="Mi Catálogo Exclusivo · Wendy" />;
  }

  const openCreateModal = (initialType: ProductCategoryType = 'Producto') => {
    setEditingId(null);
    setNombre('');
    setDescripcion('');
    setCategoria(initialType);
    setTagGrupo(initialType === 'Combo' ? 'Combos VIP' : initialType === 'Servicio' ? 'Servicios' : 'Destacados');
    setUnidad(initialType === 'Servicio' ? 'SRV' : 'UND');
    setCostoInput('0');
    setUtilityPctInput('50');
    setPrecioInput('0');
    setStockInput(initialType === 'Producto' ? '12' : '0');
    setExistingPhotoUrl(undefined);
    setNewPhotoDataUrl(undefined);
    setComboRows([]);
    setSelectedComponentId(eligibleComboComponents[0]?.id || '');
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (product: CatalogProduct) => {
    setEditingId(product.id);
    setNombre(product.nombre);
    setDescripcion(product.descripcion || '');
    setCategoria(product.categoria);
    setTagGrupo(product.tagGrupo || 'General');
    setUnidad(product.categoria === 'Combo' ? 'UND' : product.unidad);
    setCostoInput(String(product.costo ?? 0));
    const computedPct =
      product.costo > 0
        ? String(Math.max(0, round2(((product.precio - product.costo) / product.costo) * 100)))
        : '50';
    setUtilityPctInput(computedPct);
    setPrecioInput(String(product.precio ?? 0));
    setStockInput(String(product.stock ?? 0));
    setExistingPhotoUrl(product.photoUrl);
    setNewPhotoDataUrl(undefined);
    setComboRows(product.componentes ? product.componentes.map((r) => ({ ...r })) : []);
    const candidates = catalog.filter((p) => p.categoria !== 'Combo' && p.id !== product.id);
    setSelectedComponentId(candidates[0]?.id || '');
    setFormError(null);
    setModalOpen(true);
  };

  const handleTypeChange = (nextType: ProductCategoryType) => {
    setCategoria(nextType);
    if (nextType === 'Servicio' && unidad === 'UND') {
      setUnidad('SRV');
    } else if (nextType === 'Producto' && unidad === 'SRV') {
      setUnidad('UND');
    }
    if (nextType === 'Combo' && !selectedComponentId && eligibleComboComponents.length > 0) {
      setSelectedComponentId(eligibleComboComponents[0].id);
    }
  };

  const applyMarginToPrice = (pctValue: number, costOverride?: number) => {
    try {
      const baseCost = costOverride !== undefined ? costOverride : effectiveCost;
      const nextPrice = calculatePriceFromMarginPercent(baseCost, Math.max(0, pctValue));
      setUtilityPctInput(String(round2(Math.max(0, pctValue))));
      setPrecioInput(String(nextPrice));
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Verifica el costo y el porcentaje.');
    }
  };

  const handlePhotoSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setPhotoLoading(true);
    setFormError(null);
    try {
      const compressedDataUrl = await compressImageFileToDataUrl(file, 720, 0.82);
      setNewPhotoDataUrl(compressedDataUrl);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Error al procesar la foto.');
    } finally {
      setPhotoLoading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleAddComponentToCombo = () => {
    const targetId = selectedComponentId || eligibleComboComponents[0]?.id;
    if (!targetId) {
      setFormError('Primero crea al menos un Producto o Servicio para poder armar un Combo.');
      return;
    }
    const found = eligibleComboComponents.find((p) => p.id === targetId);
    if (!found) return;

    setFormError(null);
    setComboRows((prev) => {
      const exists = prev.find((r) => r.productId === found.id);
      const nextRows = exists
        ? prev.map((r) =>
            r.productId === found.id ? { ...r, cantidad: round2(r.cantidad + 1) } : r
          )
        : [
            ...prev,
            {
              productId: found.id,
              nombre: found.nombre,
              unidad: found.unidad,
              categoria: found.categoria,
              cantidad: 1,
              costo: found.costo,
            },
          ];

      // Auto-refresh suggested sale price if current price is still 0
      const nextCost = calculateComboCost(nextRows);
      if (parseFloat(precioInput || '0') <= 0 && nextCost > 0) {
        const pct = Math.max(0, parseFloat(utilityPctInput) || 40);
        setPrecioInput(String(calculatePriceFromMarginPercent(nextCost, pct)));
      }
      return nextRows;
    });
  };

  const handleUpdateComboRowQty = (productId: string, nextQty: number) => {
    if (nextQty <= 0) {
      setComboRows((prev) => prev.filter((r) => r.productId !== productId));
      return;
    }
    setComboRows((prev) =>
      prev.map((r) => (r.productId === productId ? { ...r, cantidad: round2(nextQty) } : r))
    );
  };

  const handleUpdateComboRowCost = (productId: string, nextCost: number) => {
    setComboRows((prev) =>
      prev.map((r) =>
        r.productId === productId ? { ...r, costo: round2(Math.max(0, nextCost)) } : r
      )
    );
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const parsedPrice = parseFloat(precioInput);
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      setFormError('Ingresa un precio de venta válido.');
      return;
    }

    const parsedStock = parseFloat(stockInput);
    if (categoria === 'Producto' && (!Number.isFinite(parsedStock) || parsedStock < 0)) {
      setFormError('Ingresa un stock válido mayor o igual a cero.');
      return;
    }

    setSaving(true);
    try {
      const saved = await upsertWendyProduct(
        {
          id: editingId ?? undefined,
          nombre,
          descripcion,
          categoria,
          tagGrupo: tagGrupo.trim() || 'General',
          unidad: categoria === 'Combo' ? 'CMB' : unidad,
          costo: effectiveCost,
          precio: round2(parsedPrice),
          stock: categoria === 'Producto' ? round2(parsedStock) : 0,
          photoUrl: newPhotoDataUrl ? undefined : existingPhotoUrl,
          componentes: categoria === 'Combo' ? comboRows : undefined,
        },
        newPhotoDataUrl
      );

      pushToast({
        emoji: saved.categoria === 'Combo' ? '🎁' : '🛍️',
        title: editingId ? 'Ítem actualizado en tu catálogo' : '¡Nuevo ítem agregado al catálogo!',
        message: `${saved.nombre} · Precio: ${formatMoney(saved.precio, currency)}`,
      });
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'No se pudo guardar el producto.');
    } finally {
      setSaving(false);
    }
  };

  const handleSendToQuote = (product: CatalogProduct) => {
    if (onGoToQuotes) {
      onGoToQuotes(product);
    } else {
      pushToast({
        emoji: '💎',
        title: 'Listo para cotizar',
        message: `Abre la pestaña "Ventas Coty Ya" para agregar "${product.nombre}" a tu propuesta.`,
      });
    }
  };

  const computeComboAvailableAssemblies = (combo: CatalogProduct): number | null => {
    if (!combo.componentes || combo.componentes.length === 0) return null;
    let minAssemblies = Infinity;
    let hasPhysical = false;
    for (const comp of combo.componentes) {
      const source = catalog.find((p) => p.id === comp.productId);
      if (source && source.categoria === 'Producto' && comp.cantidad > 0) {
        hasPhysical = true;
        const possible = Math.floor(source.stock / comp.cantidad);
        if (possible < minAssemblies) minAssemblies = possible;
      }
    }
    return hasPhysical && Number.isFinite(minAssemblies) ? Math.max(0, minAssemblies) : null;
  };

  const previewPhoto = newPhotoDataUrl ?? existingPhotoUrl;

  return (
    <div className="space-y-6">
      {/* ===================================================================
          HERO HEADER & SUMMARY STRIP
         =================================================================== */}
      <header className="relative overflow-hidden rounded-3xl p-6 sm:p-7 clay-card-accent">
        <div
          className="pointer-events-none absolute -top-20 -right-16 h-56 w-56 rounded-full opacity-30 blur-3xl"
          style={{ backgroundColor: 'var(--app-accent)' }}
        />

        <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold"
              style={{
                backgroundColor: 'var(--app-accent-soft)',
                borderColor: 'var(--app-border-accent)',
                color: 'var(--app-accent-bright)',
              }}
            >
              <Crown size={14} weight="fill" />
              <span>Suite Comercial Exclusiva · Wendy</span>
            </div>
            <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight sm:text-3xl" style={{ color: 'var(--app-text)' }}>
              Mi Catálogo de Productos, Servicios &amp; Combos
            </h1>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed" style={{ color: 'var(--app-text-secondary)' }}>
              Sube fotos optimizadas, calcula tus márgenes de ganancia reales y arma paquetes promocionales conectados directo con tu cotizador Coty Ya GG.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {onGoToQuotes && (
              <button
                type="button"
                onClick={() => onGoToQuotes()}
                className="inline-flex cursor-pointer items-center gap-2 rounded-2xl border px-4 py-3 text-xs font-bold transition-all hover:opacity-95 sm:text-sm"
                style={{
                  backgroundColor: 'rgba(0, 0, 0, 0.28)',
                  borderColor: 'var(--app-border-accent)',
                  color: 'var(--app-accent-bright)',
                }}
              >
                <span>Ir a Ventas Coty Ya</span>
                <ArrowRight size={16} weight="bold" />
              </button>
            )}

            <button
              type="button"
              onClick={() => openCreateModal('Combo')}
              className="inline-flex cursor-pointer items-center gap-2 rounded-2xl border px-4 py-3 text-xs font-bold transition-all hover:opacity-95 sm:text-sm"
              style={{
                backgroundColor: 'var(--app-accent-soft)',
                borderColor: 'var(--app-border-accent)',
                color: 'var(--app-accent-bright)',
              }}
            >
              <Stack size={17} weight="duotone" />
              <span>+ Armar Combo</span>
            </button>

            <button
              type="button"
              onClick={() => openCreateModal('Producto')}
              className="inline-flex cursor-pointer items-center gap-2 rounded-2xl px-5 py-3 text-xs font-extrabold tracking-wide shadow-lg transition-transform active:scale-[0.98] sm:text-sm"
              style={{
                background:
                  'linear-gradient(135deg, var(--app-accent-bright) 0%, var(--app-accent) 55%, var(--app-accent-deep) 100%)',
                color: 'var(--app-accent-ink)',
                boxShadow: '0 10px 26px var(--app-star-glow)',
              }}
            >
              <Plus size={17} weight="bold" />
              <span>Nuevo Producto / Servicio</span>
            </button>
          </div>
        </div>

        {/* KPI Pills */}
        <div className="relative z-10 mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div
            className="rounded-2xl border p-3.5"
            style={{
              backgroundColor: 'rgba(0, 0, 0, 0.25)',
              borderColor: 'var(--app-border)',
            }}
          >
            <div className="text-xs font-medium" style={{ color: 'var(--app-text-muted)' }}>
              Total en Catálogo
            </div>
            <div className="mt-1 text-xl font-extrabold tabular-nums" style={{ color: 'var(--app-text)' }}>
              {stats.totalItems} ítems
            </div>
          </div>

          <div
            className="rounded-2xl border p-3.5"
            style={{
              backgroundColor: 'rgba(0, 0, 0, 0.25)',
              borderColor: 'var(--app-border)',
            }}
          >
            <div className="text-xs font-medium" style={{ color: 'var(--app-text-muted)' }}>
              Stock Físico Disponible
            </div>
            <div className="mt-1 text-xl font-extrabold tabular-nums" style={{ color: 'var(--app-positive)' }}>
              {stats.totalUnits} und.
            </div>
            <div className="text-[11px]" style={{ color: 'var(--app-text-muted)' }}>
              en {stats.physicalCount} productos
            </div>
          </div>

          <div
            className="rounded-2xl border p-3.5"
            style={{
              backgroundColor: 'rgba(0, 0, 0, 0.25)',
              borderColor: 'var(--app-border)',
            }}
          >
            <div className="text-xs font-medium" style={{ color: 'var(--app-text-muted)' }}>
              Combos &amp; Servicios
            </div>
            <div className="mt-1 text-xl font-extrabold tabular-nums" style={{ color: 'var(--app-accent-bright)' }}>
              {stats.combosAndServices} activos
            </div>
          </div>

          <div
            className="rounded-2xl border p-3.5"
            style={{
              backgroundColor: 'rgba(0, 0, 0, 0.25)',
              borderColor: 'var(--app-border)',
            }}
          >
            <div className="text-xs font-medium" style={{ color: 'var(--app-text-muted)' }}>
              Valor Venta en Stock
            </div>
            <div className="mt-1 text-xl font-extrabold tabular-nums" style={{ color: 'var(--app-text)' }}>
              {formatMoney(stats.retailInventoryValue, currency)}
            </div>
            <div className="text-[11px] tabular-nums" style={{ color: 'var(--app-text-muted)' }}>
              Costo: {formatMoney(stats.costInventoryValue, currency)}
            </div>
          </div>
        </div>
      </header>

      {/* ===================================================================
          SEARCH & FILTER BAR
         =================================================================== */}
      <div className="flex flex-col gap-3 rounded-2xl p-4 clay-card sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <MagnifyingGlass
            size={17}
            className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2"
            style={{ color: 'var(--app-text-muted)' }}
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar producto, servicio, combo o grupo..."
            className="w-full rounded-xl border py-2.5 pr-4 pl-10 text-sm outline-none transition-colors"
            style={{
              backgroundColor: 'rgba(0, 0, 0, 0.28)',
              borderColor: 'var(--app-border)',
              color: 'var(--app-text)',
            }}
          />
        </div>

        {/* Type Filter Segmented Pills */}
        <div
          className="inline-flex flex-wrap items-center gap-1 rounded-xl border p-1"
          style={{
            backgroundColor: 'rgba(0, 0, 0, 0.26)',
            borderColor: 'var(--app-border)',
          }}
        >
          {(['Todos', 'Producto', 'Servicio', 'Combo'] as const).map((tab) => {
            const active = typeFilter === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setTypeFilter(tab)}
                className="cursor-pointer rounded-lg px-3 py-1.5 text-xs font-bold transition-all"
                style={{
                  backgroundColor: active ? 'var(--app-accent)' : 'transparent',
                  color: active ? 'var(--app-accent-ink)' : 'var(--app-text-secondary)',
                }}
              >
                {tab}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tag Group Filter Chips */}
      {availableGroups.length > 2 && (
        <div className="flex flex-wrap items-center gap-2">
          {availableGroups.map((grp) => {
            const selected = groupFilter === grp;
            return (
              <button
                key={grp}
                type="button"
                onClick={() => setGroupFilter(grp)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-all"
                style={{
                  backgroundColor: selected ? 'var(--app-accent-soft)' : 'rgba(0, 0, 0, 0.2)',
                  borderColor: selected ? 'var(--app-border-accent)' : 'var(--app-border)',
                  color: selected ? 'var(--app-accent-bright)' : 'var(--app-text-muted)',
                }}
              >
                <Tag size={12} weight={selected ? 'fill' : 'regular'} />
                <span>{grp}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* ===================================================================
          VISUAL PRODUCT CARDS GRID
         =================================================================== */}
      {filteredProducts.length === 0 ? (
        <div className="rounded-3xl p-10 text-center clay-card">
          <div
            className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border"
            style={{
              backgroundColor: 'var(--app-accent-soft)',
              borderColor: 'var(--app-border-accent)',
              color: 'var(--app-accent-bright)',
            }}
          >
            <ShoppingBag size={28} weight="duotone" />
          </div>
          <h3 className="text-lg font-bold" style={{ color: 'var(--app-text)' }}>
            {catalog.length === 0
              ? 'Tu catálogo exclusivo está listo para estrenarse'
              : 'No encontramos ítems con ese filtro'}
          </h3>
          <p className="mx-auto mt-1 max-w-md text-sm" style={{ color: 'var(--app-text-muted)' }}>
            {catalog.length === 0
              ? 'Agrega tu primer producto con foto, servicio o combo promocional para empezar a cotizar al instante.'
              : 'Prueba buscando con otro término o limpia los filtros activos.'}
          </p>
          <button
            type="button"
            onClick={() => openCreateModal('Producto')}
            className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-extrabold"
            style={{
              backgroundColor: 'var(--app-accent)',
              color: 'var(--app-accent-ink)',
            }}
          >
            <Plus size={16} weight="bold" />
            <span>Crear ítem ahora</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {filteredProducts.map((product) => {
            const marginAmount = round2(product.precio - product.costo);
            const marginPct =
              product.costo > 0 ? round2(((product.precio - product.costo) / product.costo) * 100) : 100;
            const comboAvailable =
              product.categoria === 'Combo' ? computeComboAvailableAssemblies(product) : null;
            const isConfirmingDelete = confirmDeleteId === product.id;

            return (
              <motion.article
                key={product.id}
                layout
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="group flex flex-col overflow-hidden rounded-3xl transition-all clay-card hover:border-[var(--app-border-accent)]"
              >
                {/* Visual Photo or Stylish Rose/Gold Placeholder */}
                <div className="relative h-48 w-full overflow-hidden border-b" style={{ borderColor: 'var(--app-border)' }}>
                  {product.photoUrl ? (
                    <img
                      src={product.photoUrl}
                      alt={product.nombre}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div
                      className="flex h-full w-full flex-col items-center justify-center p-6 text-center"
                      style={{
                        background:
                          'radial-gradient(circle at 30% 25%, var(--app-accent-soft) 0%, rgba(12, 8, 16, 0.85) 75%)',
                      }}
                    >
                      <div
                        className="flex h-14 w-14 items-center justify-center rounded-2xl border"
                        style={{
                          backgroundColor: 'var(--app-accent-soft)',
                          borderColor: 'var(--app-border-accent)',
                          color: 'var(--app-accent-bright)',
                        }}
                      >
                        {product.categoria === 'Combo' ? (
                          <Stack size={28} weight="duotone" />
                        ) : product.categoria === 'Servicio' ? (
                          <Wrench size={28} weight="duotone" />
                        ) : (
                          <Package size={28} weight="duotone" />
                        )}
                      </div>
                      <span className="mt-2 text-xs font-semibold" style={{ color: 'var(--app-text-muted)' }}>
                        {product.categoria} · {product.unidad}
                      </span>
                    </div>
                  )}

                  {/* Top Badges Overlay */}
                  <div className=" absolute inset-x-3 top-3 flex items-center justify-between gap-2">
                    <span
                      className="rounded-full border px-2.5 py-1 text-[11px] font-bold backdrop-blur-md"
                      style={{
                        backgroundColor: 'rgba(10, 6, 12, 0.76)',
                        borderColor: 'var(--app-border-accent)',
                        color: 'var(--app-accent-bright)',
                      }}
                    >
                      {product.categoria} · {product.unidad}
                    </span>

                    {product.tagGrupo && (
                      <span
                        className="rounded-full border px-2.5 py-1 text-[11px] font-semibold backdrop-blur-md"
                        style={{
                          backgroundColor: 'rgba(10, 6, 12, 0.72)',
                          borderColor: 'rgba(255, 255, 255, 0.14)',
                          color: 'var(--app-text-secondary)',
                        }}
                      >
                        {product.tagGrupo}
                      </span>
                    )}
                  </div>

                  {/* Stock / Availability Pill */}
                  <div className="absolute right-3 bottom-3">
                    {product.categoria === 'Producto' ? (
                      <span
                        className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold tabular-nums backdrop-blur-md"
                        style={{
                          backgroundColor: 'rgba(10, 6, 12, 0.82)',
                          borderColor:
                            product.stock <= 0
                              ? 'var(--app-negative)'
                              : product.stock <= 5
                              ? '#f59e0b'
                              : 'var(--app-positive)',
                          color:
                            product.stock <= 0
                              ? 'var(--app-negative)'
                              : product.stock <= 5
                              ? '#fbbf24'
                              : 'var(--app-positive)',
                        }}
                      >
                        {product.stock <= 0
                          ? 'Sin stock (0)'
                          : `Stock: ${product.stock} ${product.unidad}`}
                      </span>
                    ) : product.categoria === 'Combo' ? (
                      <span
                        className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold backdrop-blur-md"
                        style={{
                          backgroundColor: 'rgba(10, 6, 12, 0.82)',
                          borderColor: 'var(--app-border-accent)',
                          color: 'var(--app-accent-bright)',
                        }}
                      >
                        {comboAvailable !== null
                          ? `${comboAvailable} combos armables`
                          : `${product.componentes?.length || 0} componentes`}
                      </span>
                    ) : (
                      <span
                        className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold backdrop-blur-md"
                        style={{
                          backgroundColor: 'rgba(10, 6, 12, 0.82)',
                          borderColor: 'var(--app-positive)',
                          color: 'var(--app-positive)',
                        }}
                      >
                        Servicio disponible
                      </span>
                    )}
                  </div>
                </div>

                {/* Card Body */}
                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <h3 className="text-base font-extrabold leading-snug" style={{ color: 'var(--app-text)' }}>
                      {product.nombre}
                    </h3>
                    {product.descripcion && (
                      <p
                        className="mt-1 line-clamp-2 text-xs leading-relaxed"
                        style={{ color: 'var(--app-text-secondary)' }}
                      >
                        {product.descripcion}
                      </p>
                    )}

                    {/* Combo Components Mini Breakdown */}
                    {product.categoria === 'Combo' &&
                      product.componentes &&
                      product.componentes.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {product.componentes.map((comp) => (
                            <span
                              key={comp.productId}
                              className="rounded-lg border px-2 py-0.5 text-[11px] font-medium"
                              style={{
                                backgroundColor: 'rgba(0, 0, 0, 0.25)',
                                borderColor: 'var(--app-border)',
                                color: 'var(--app-text-secondary)',
                              }}
                            >
                              {comp.cantidad}× {comp.nombre}
                            </span>
                          ))}
                        </div>
                      )}
                  </div>

                  <div className="mt-4 pt-3 border-t" style={{ borderColor: 'var(--app-border)' }}>
                    {/* Price + Internal Cost & Margin Row */}
                    <div className="flex items-end justify-between gap-2">
                      <div>
                        <div className="text-[11px] font-medium" style={{ color: 'var(--app-text-muted)' }}>
                          Precio de venta
                        </div>
                        <div
                          className="text-xl font-extrabold tabular-nums"
                          style={{ color: 'var(--app-accent-bright)' }}
                        >
                          {formatMoney(product.precio, currency)}
                        </div>
                      </div>

                      <div className="text-right">
                        <span
                          className="inline-block rounded-lg border px-2 py-0.5 text-[11px] font-bold tabular-nums"
                          style={{
                            backgroundColor:
                              marginAmount >= 0
                                ? 'rgba(52, 211, 153, 0.12)'
                                : 'rgba(251, 113, 133, 0.14)',
                            borderColor:
                              marginAmount >= 0
                                ? 'rgba(52, 211, 153, 0.35)'
                                : 'rgba(251, 113, 133, 0.4)',
                            color:
                              marginAmount >= 0 ? 'var(--app-positive)' : 'var(--app-negative)',
                          }}
                        >
                          {marginAmount >= 0 ? '+' : ''}
                          {marginPct}% ({formatMoney(marginAmount, currency)})
                        </span>
                        <div
                          className="mt-0.5 text-[11px] tabular-nums"
                          style={{ color: 'var(--app-text-muted)' }}
                        >
                          Costo int.: {formatMoney(product.costo, currency)}
                        </div>
                      </div>
                    </div>

                    {/* Card Actions */}
                    <div className="mt-4 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleSendToQuote(product)}
                        className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-extrabold tracking-wide transition-transform active:scale-[0.98]"
                        style={{
                          background:
                            'linear-gradient(135deg, var(--app-accent-bright) 0%, var(--app-accent) 65%, var(--app-accent-deep) 100%)',
                          color: 'var(--app-accent-ink)',
                        }}
                      >
                        <ShoppingBag size={15} weight="fill" />
                        <span>Agregar a Venta / Cotizar</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => openEditModal(product)}
                        aria-label={`Editar ${product.nombre}`}
                        className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border transition-colors"
                        style={{
                          backgroundColor: 'rgba(0, 0, 0, 0.28)',
                          borderColor: 'var(--app-border)',
                          color: 'var(--app-text-secondary)',
                        }}
                      >
                        <PencilSimple size={16} weight="bold" />
                      </button>

                      {isConfirmingDelete ? (
                        <button
                          type="button"
                          onClick={() => {
                            deleteWendyProduct(product.id);
                            setConfirmDeleteId(null);
                            pushToast({
                              emoji: '🗑️',
                              title: 'Ítem eliminado',
                              message: `"${product.nombre}" se quitó de tu catálogo.`,
                            });
                          }}
                          onBlur={() => setConfirmDeleteId(null)}
                          className="cursor-pointer rounded-xl border px-2.5 py-2 text-[11px] font-extrabold"
                          style={{
                            backgroundColor: 'rgba(251, 113, 133, 0.18)',
                            borderColor: 'var(--app-negative)',
                            color: 'var(--app-negative)',
                          }}
                        >
                          Confirmar
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(product.id)}
                          aria-label={`Eliminar ${product.nombre}`}
                          className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border transition-colors"
                          style={{
                            backgroundColor: 'rgba(0, 0, 0, 0.28)',
                            borderColor: 'var(--app-border)',
                            color: 'var(--app-negative)',
                          }}
                        >
                          <Trash size={16} weight="bold" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}

      {/* ===================================================================
          CREATE / EDIT PRODUCT & COMBO MODAL
         =================================================================== */}
      <AnimatePresence>
        {modalOpen && (
          <motion.div
            key="wendy-catalog-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[90] flex items-center justify-center overflow-y-auto px-4 py-6"
            style={{
              backgroundColor: 'rgba(5, 4, 9, 0.82)',
              backdropFilter: 'blur(10px)',
            }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              transition={{ type: 'spring', stiffness: 280, damping: 26 }}
              className="relative my-auto w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-3xl border p-6 sm:p-7 shadow-2xl"
              style={{
                background:
                  'linear-gradient(160deg, var(--app-surface-raised) 0%, var(--app-surface) 100%)',
                borderColor: 'var(--app-border-accent)',
              }}
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between gap-3 border-b pb-4" style={{ borderColor: 'var(--app-border)' }}>
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--app-accent-bright)' }}>
                    {editingId ? 'Editar Ítem del Catálogo' : 'Nuevo Ítem Exclusivo'}
                  </span>
                  <h2 className="text-xl font-extrabold" style={{ color: 'var(--app-text)' }}>
                    {categoria === 'Combo'
                      ? 'Armador de Combo Promocional'
                      : categoria === 'Servicio'
                      ? 'Configurar Servicio'
                      : 'Configurar Producto'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border"
                  style={{
                    borderColor: 'var(--app-border)',
                    backgroundColor: 'rgba(0, 0, 0, 0.25)',
                    color: 'var(--app-text-muted)',
                  }}
                >
                  <X size={18} weight="bold" />
                </button>
              </div>

              <form onSubmit={handleSaveProduct} className="mt-5 space-y-5">
                {formError && (
                  <div
                    className="flex items-start gap-2.5 rounded-2xl border p-3.5 text-xs font-semibold"
                    style={{
                      backgroundColor: 'rgba(251, 113, 133, 0.14)',
                      borderColor: 'var(--app-negative)',
                      color: 'var(--app-negative)',
                    }}
                  >
                    <WarningCircle size={18} weight="fill" className="shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                {/* Photo Upload & Live Preview */}
                <div className="flex flex-col gap-4 rounded-2xl border p-4 sm:flex-row sm:items-center" style={{ borderColor: 'var(--app-border)', backgroundColor: 'rgba(0, 0, 0, 0.22)' }}>
                  <div
                    className="relative flex h-28 w-full shrink-0 items-center justify-center overflow-hidden rounded-2xl border sm:w-36"
                    style={{
                      borderColor: 'var(--app-border-accent)',
                      backgroundColor: 'var(--app-accent-soft)',
                    }}
                  >
                    {previewPhoto ? (
                      <img
                        src={previewPhoto}
                        alt="Vista previa"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex flex-col items-center gap-1 text-center" style={{ color: 'var(--app-accent-bright)' }}>
                        <ImageSquare size={30} weight="duotone" />
                        <span className="text-[11px] font-semibold">Sin foto aún</span>
                      </div>
                    )}
                  </div>

                  <div className="flex-1 space-y-2">
                    <div className="text-sm font-bold" style={{ color: 'var(--app-text)' }}>
                      Foto del Producto / Combo
                    </div>
                    <p className="text-xs leading-relaxed" style={{ color: 'var(--app-text-muted)' }}>
                      Se optimiza automáticamente en tu dispositivo (JPEG máx. 720px) para sincronizar ultra rápido con la nube.
                    </p>
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handlePhotoSelect}
                        className="hidden"
                      />
                      <button
                        type="button"
                        disabled={photoLoading}
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors"
                        style={{
                          backgroundColor: 'var(--app-accent-soft)',
                          borderColor: 'var(--app-border-accent)',
                          color: 'var(--app-accent-bright)',
                        }}
                      >
                        <Camera size={15} weight="fill" />
                        <span>
                          {photoLoading
                            ? 'Optimizando...'
                            : previewPhoto
                            ? 'Cambiar foto'
                            : 'Subir foto desde dispositivo'}
                        </span>
                      </button>

                      {previewPhoto && (
                        <button
                          type="button"
                          onClick={() => {
                            setExistingPhotoUrl(undefined);
                            setNewPhotoDataUrl(undefined);
                          }}
                          className="cursor-pointer rounded-xl border px-3 py-2 text-xs font-semibold"
                          style={{
                            borderColor: 'var(--app-border)',
                            color: 'var(--app-text-muted)',
                          }}
                        >
                          Quitar foto
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Tipo Selector: Producto | Servicio | Combo */}
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--app-text-muted)' }}>
                    Tipo de Ítem
                  </label>
                  <div className="grid grid-cols-3 gap-2.5">
                    {(['Producto', 'Servicio', 'Combo'] as const).map((t) => {
                      const active = categoria === t;
                      return (
                        <button
                          key={t}
                          type="button"
                          onClick={() => handleTypeChange(t)}
                          className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-extrabold transition-all sm:text-sm"
                          style={{
                            backgroundColor: active ? 'var(--app-accent-soft)' : 'rgba(0, 0, 0, 0.24)',
                            borderColor: active ? 'var(--app-accent)' : 'var(--app-border)',
                            color: active ? 'var(--app-accent-bright)' : 'var(--app-text-secondary)',
                          }}
                        >
                          {active && <Check size={14} weight="bold" />}
                          <span>{t}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Nombre & Descripción */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-bold" style={{ color: 'var(--app-text-secondary)' }}>
                      Nombre comercial *
                    </label>
                    <input
                      type="text"
                      required
                      value={nombre}
                      onChange={(e) => setNombre(e.target.value)}
                      placeholder="Ej. Pack Especial Edición Rosas / Servicio Express"
                      className="w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none"
                      style={{
                        backgroundColor: 'rgba(0, 0, 0, 0.28)',
                        borderColor: 'var(--app-border)',
                        color: 'var(--app-text)',
                      }}
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-bold" style={{ color: 'var(--app-text-secondary)' }}>
                      Descripción comercial (visible en cotizaciones PDF)
                    </label>
                    <textarea
                      rows={2}
                      value={descripcion}
                      onChange={(e) => setDescripcion(e.target.value)}
                      placeholder="Detalle atractivo para el cliente: presentación, garantías o alcances..."
                      className="w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none"
                      style={{
                        backgroundColor: 'rgba(0, 0, 0, 0.28)',
                        borderColor: 'var(--app-border)',
                        color: 'var(--app-text)',
                      }}
                    />
                  </div>

                  {/* Categoría / Grupo */}
                  <div>
                    <label className="mb-1 block text-xs font-bold" style={{ color: 'var(--app-text-secondary)' }}>
                      Categoría / Grupo
                    </label>
                    <input
                      type="text"
                      value={tagGrupo}
                      onChange={(e) => setTagGrupo(e.target.value)}
                      placeholder="Ej. Destacados"
                      className="w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none"
                      style={{
                        backgroundColor: 'rgba(0, 0, 0, 0.28)',
                        borderColor: 'var(--app-border)',
                        color: 'var(--app-text)',
                      }}
                    />
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {SUGGESTED_GROUPS.map((g) => (
                        <button
                          key={g}
                          type="button"
                          onClick={() => setTagGrupo(g)}
                          className="cursor-pointer rounded-md border px-2 py-0.5 text-[10px] font-semibold"
                          style={{
                            borderColor: 'var(--app-border)',
                            backgroundColor: tagGrupo === g ? 'var(--app-accent-soft)' : 'transparent',
                            color: tagGrupo === g ? 'var(--app-accent-bright)' : 'var(--app-text-muted)',
                          }}
                        >
                          {g}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Unidad */}
                  <div>
                    <label className="mb-1 block text-xs font-bold" style={{ color: 'var(--app-text-secondary)' }}>
                      Unidad de medida
                    </label>
                    {categoria === 'Combo' ? (
                      <div
                        className="flex h-[42px] items-center rounded-xl border px-3.5 text-sm font-bold"
                        style={{
                          backgroundColor: 'rgba(0, 0, 0, 0.2)',
                          borderColor: 'var(--app-border)',
                          color: 'var(--app-accent-bright)',
                        }}
                      >
                        CMB · Paquete / Combo
                      </div>
                    ) : (
                      <select
                        value={unidad}
                        onChange={(e) => setUnidad(e.target.value as ProductUnit)}
                        className="w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none"
                        style={{
                          backgroundColor: 'var(--app-surface)',
                          borderColor: 'var(--app-border)',
                          color: 'var(--app-text)',
                        }}
                      >
                        {SELECTABLE_UNITS.map((u) => (
                          <option key={u.value} value={u.value}>
                            {u.label}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                </div>

                {/* ===========================================================
                    INTERACTIVE ARMADOR DE COMBO (Coty Ya GG Engine)
                   =========================================================== */}
                {categoria === 'Combo' && (
                  <div
                    className="space-y-3.5 rounded-2xl border p-4"
                    style={{
                      backgroundColor: 'rgba(0, 0, 0, 0.26)',
                      borderColor: 'var(--app-border-accent)',
                    }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Stack size={18} weight="duotone" style={{ color: 'var(--app-accent-bright)' }} />
                        <span className="text-sm font-extrabold" style={{ color: 'var(--app-text)' }}>
                          Armador de Combo (Motor Coty Ya GG)
                        </span>
                      </div>
                      <span className="text-xs font-semibold tabular-nums" style={{ color: 'var(--app-accent-bright)' }}>
                        Costo interno combo: {formatMoney(liveComboCost, currency)}
                      </span>
                    </div>

                    {/* Picker row */}
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <select
                        value={selectedComponentId}
                        onChange={(e) => setSelectedComponentId(e.target.value)}
                        className="flex-1 rounded-xl border px-3 py-2.5 text-xs sm:text-sm outline-none"
                        style={{
                          backgroundColor: 'var(--app-surface)',
                          borderColor: 'var(--app-border)',
                          color: 'var(--app-text)',
                        }}
                      >
                        {eligibleComboComponents.length === 0 ? (
                          <option value="">No hay productos o servicios creados aún</option>
                        ) : (
                          eligibleComboComponents.map((item) => (
                            <option key={item.id} value={item.id}>
                              [{item.categoria}] {item.nombre} — Costo: {formatMoney(item.costo, currency)} / P.Venta: {formatMoney(item.precio, currency)}
                            </option>
                          ))
                        )}
                      </select>

                      <button
                        type="button"
                        onClick={handleAddComponentToCombo}
                        disabled={eligibleComboComponents.length === 0}
                        className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-extrabold disabled:opacity-40"
                        style={{
                          backgroundColor: 'var(--app-accent)',
                          color: 'var(--app-accent-ink)',
                        }}
                      >
                        <Plus size={15} weight="bold" />
                        <span>Agregar componente</span>
                      </button>
                    </div>

                    {/* Selected Component Rows */}
                    {comboRows.length === 0 ? (
                      <p className="rounded-xl border border-dashed p-3 text-center text-xs" style={{ borderColor: 'var(--app-border)', color: 'var(--app-text-muted)' }}>
                        Selecciona productos o servicios arriba para componer este paquete y calcular su costo interno automáticamente.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {comboRows.map((row) => (
                          <div
                            key={row.productId}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2.5"
                            style={{
                              borderColor: 'var(--app-border)',
                              backgroundColor: 'rgba(255, 255, 255, 0.03)',
                            }}
                          >
                            <div className="min-w-[140px] flex-1">
                              <div className="text-xs font-bold" style={{ color: 'var(--app-text)' }}>
                                {row.nombre}
                              </div>
                              <div className="text-[11px]" style={{ color: 'var(--app-text-muted)' }}>
                                {row.categoria} · {row.unidad}
                              </div>
                            </div>

                            {/* Quantity Stepper */}
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleUpdateComboRowQty(row.productId, round2(row.cantidad - 1))}
                                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border"
                                style={{ borderColor: 'var(--app-border)', color: 'var(--app-text)' }}
                              >
                                <Minus size={12} weight="bold" />
                              </button>
                              <input
                                type="number"
                                step="0.01"
                                min="0.01"
                                value={row.cantidad}
                                onChange={(e) =>
                                  handleUpdateComboRowQty(row.productId, parseFloat(e.target.value) || 0)
                                }
                                className="w-16 rounded-lg border px-2 py-1 text-center text-xs font-bold tabular-nums outline-none"
                                style={{
                                  backgroundColor: 'rgba(0, 0, 0, 0.3)',
                                  borderColor: 'var(--app-border)',
                                  color: 'var(--app-text)',
                                }}
                              />
                              <button
                                type="button"
                                onClick={() => handleUpdateComboRowQty(row.productId, round2(row.cantidad + 1))}
                                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border"
                                style={{ borderColor: 'var(--app-border)', color: 'var(--app-text)' }}
                              >
                                <Plus size={12} weight="bold" />
                              </button>
                            </div>

                            {/* Unit Cost & Subtotal */}
                            <div className="flex items-center gap-2">
                              <div className="text-right">
                                <label className="block text-[10px]" style={{ color: 'var(--app-text-muted)' }}>
                                  Costo unit.
                                </label>
                                <input
                                  type="number"
                                  step="0.01"
                                  min="0"
                                  value={row.costo}
                                  onChange={(e) =>
                                    handleUpdateComboRowCost(row.productId, parseFloat(e.target.value) || 0)
                                  }
                                  className="w-20 rounded-lg border px-2 py-1 text-right text-xs font-semibold tabular-nums outline-none"
                                  style={{
                                    backgroundColor: 'rgba(0, 0, 0, 0.3)',
                                    borderColor: 'var(--app-border)',
                                    color: 'var(--app-text-secondary)',
                                  }}
                                />
                              </div>

                              <button
                                type="button"
                                onClick={() => handleUpdateComboRowQty(row.productId, 0)}
                                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border"
                                style={{
                                  borderColor: 'var(--app-border)',
                                  color: 'var(--app-negative)',
                                }}
                                aria-label={`Quitar ${row.nombre}`}
                              >
                                <Trash size={13} weight="bold" />
                              </button>
                            </div>
                          </div>
                        ))}

                        <div
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs"
                          style={{
                            borderColor: 'var(--app-border)',
                            backgroundColor: 'rgba(0, 0, 0, 0.25)',
                          }}
                        >
                          <span style={{ color: 'var(--app-text-muted)' }}>
                            Suma precios individuales:{' '}
                            <strong className="tabular-nums" style={{ color: 'var(--app-text)' }}>
                              {formatMoney(comboIndividualRetailSum, currency)}
                            </strong>
                          </span>
                          <span style={{ color: 'var(--app-accent-bright)' }}>
                            Costo interno total:{' '}
                            <strong className="tabular-nums">
                              {formatMoney(liveComboCost, currency)}
                            </strong>
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* ===========================================================
                    COSTO INTERNO + CALCULADORA DE % UTILIDAD + PRECIO + STOCK
                   =========================================================== */}
                <div
                  className="space-y-4 rounded-2xl border p-4"
                  style={{
                    backgroundColor: 'rgba(0, 0, 0, 0.22)',
                    borderColor: 'var(--app-border)',
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <Calculator size={17} weight="duotone" style={{ color: 'var(--app-accent)' }} />
                      <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--app-text)' }}>
                        Estructura de Costos &amp; Calculadora de Utilidad
                      </span>
                    </div>
                    <span
                      className="rounded-full border px-2.5 py-0.5 text-[11px] font-bold tabular-nums"
                      style={{
                        backgroundColor:
                          liveUnitProfit >= 0
                            ? 'rgba(52, 211, 153, 0.12)'
                            : 'rgba(251, 113, 133, 0.14)',
                        borderColor:
                          liveUnitProfit >= 0
                            ? 'rgba(52, 211, 153, 0.35)'
                            : 'rgba(251, 113, 133, 0.35)',
                        color: liveUnitProfit >= 0 ? 'var(--app-positive)' : 'var(--app-negative)',
                      }}
                    >
                      Ganancia: {formatMoney(liveUnitProfit, currency)} ({liveMarginPct >= 0 ? '+' : ''}
                      {liveMarginPct}%)
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                    {/* Costo Interno */}
                    <div>
                      <label className="mb-1 block text-xs font-bold" style={{ color: 'var(--app-text-secondary)' }}>
                        Costo interno (oculto al cliente)
                      </label>
                      {categoria === 'Combo' ? (
                        <div
                          className="flex h-[42px] items-center justify-between rounded-xl border px-3.5 text-sm font-extrabold tabular-nums"
                          style={{
                            backgroundColor: 'rgba(0, 0, 0, 0.25)',
                            borderColor: 'var(--app-border-accent)',
                            color: 'var(--app-accent-bright)',
                          }}
                        >
                          <span>Auto</span>
                          <span>{formatMoney(liveComboCost, currency)}</span>
                        </div>
                      ) : (
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={costoInput}
                          onChange={(e) => setCostoInput(e.target.value)}
                          className="w-full rounded-xl border px-3.5 py-2.5 text-sm font-bold tabular-nums outline-none"
                          style={{
                            backgroundColor: 'rgba(0, 0, 0, 0.3)',
                            borderColor: 'var(--app-border)',
                            color: 'var(--app-text)',
                          }}
                        />
                      )}
                    </div>

                    {/* Calculadora % Utilidad */}
                    <div>
                      <label className="mb-1 block text-xs font-bold" style={{ color: 'var(--app-text-secondary)' }}>
                        % Utilidad deseada
                      </label>
                      <div className="flex items-center gap-1.5">
                        <div className="relative flex-1">
                          <input
                            type="number"
                            step="1"
                            min="0"
                            value={utilityPctInput}
                            onChange={(e) => {
                              const raw = e.target.value;
                              setUtilityPctInput(raw);
                              const num = parseFloat(raw);
                              if (Number.isFinite(num) && num >= 0) {
                                const suggested = calculatePriceFromMarginPercent(effectiveCost, num);
                                setPrecioInput(String(suggested));
                              }
                            }}
                            className="w-full rounded-xl border py-2.5 pr-7 pl-3 text-sm font-bold tabular-nums outline-none"
                            style={{
                              backgroundColor: 'rgba(0, 0, 0, 0.3)',
                              borderColor: 'var(--app-border)',
                              color: 'var(--app-text)',
                            }}
                          />
                          <Percent
                            size={14}
                            weight="bold"
                            className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2"
                            style={{ color: 'var(--app-accent)' }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Precio de Venta */}
                    <div>
                      <label className="mb-1 block text-xs font-bold" style={{ color: 'var(--app-accent-bright)' }}>
                        Precio de venta final *
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        required
                        value={precioInput}
                        onChange={(e) => setPrecioInput(e.target.value)}
                        className="w-full rounded-xl border px-3.5 py-2.5 text-sm font-extrabold tabular-nums outline-none"
                        style={{
                          backgroundColor: 'var(--app-accent-soft)',
                          borderColor: 'var(--app-border-accent)',
                          color: 'var(--app-text)',
                        }}
                      />
                    </div>
                  </div>

                  {/* Quick Margin Preset Chips */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="mr-1 text-[11px] font-semibold" style={{ color: 'var(--app-text-muted)' }}>
                      Calcular precio rápido:
                    </span>
                    {QUICK_MARGIN_PRESETS.map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => applyMarginToPrice(pct)}
                        className="cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-colors"
                        style={{
                          backgroundColor: 'rgba(0, 0, 0, 0.28)',
                          borderColor: 'var(--app-border-accent)',
                          color: 'var(--app-accent-bright)',
                        }}
                      >
                        +{pct}%
                      </button>
                    ))}
                  </div>

                  {/* Stock Disponible */}
                  {categoria === 'Producto' ? (
                    <div className="pt-1">
                      <label className="mb-1 block text-xs font-bold" style={{ color: 'var(--app-text-secondary)' }}>
                        Stock disponible en almacén ({unidad})
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={stockInput}
                        onChange={(e) => setStockInput(e.target.value)}
                        className="w-full max-w-[200px] rounded-xl border px-3.5 py-2 text-sm font-bold tabular-nums outline-none"
                        style={{
                          backgroundColor: 'rgba(0, 0, 0, 0.3)',
                          borderColor: 'var(--app-border)',
                          color: 'var(--app-text)',
                        }}
                      />
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--app-text-muted)' }}>
                      <Sparkle size={14} weight="fill" style={{ color: 'var(--app-accent)' }} />
                      <span>
                        {categoria === 'Combo'
                          ? 'Al cerrar una venta de este Combo, el motor Coty Ya descontará automáticamente el stock de cada producto físico que lo compone.'
                          : 'Los servicios no descuentan inventario físico al contabilizar ventas.'}
                      </span>
                    </div>
                  )}
                </div>

                {/* Modal Footer */}
                <div className="flex flex-wrap items-center justify-end gap-3 border-t pt-4" style={{ borderColor: 'var(--app-border)' }}>
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="cursor-pointer rounded-xl border px-4 py-2.5 text-xs font-bold sm:text-sm"
                    style={{
                      borderColor: 'var(--app-border)',
                      color: 'var(--app-text-secondary)',
                    }}
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={saving || photoLoading}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-xl px-6 py-2.5 text-xs font-extrabold tracking-wide shadow-lg disabled:opacity-50 sm:text-sm"
                    style={{
                      background:
                        'linear-gradient(135deg, var(--app-accent-bright) 0%, var(--app-accent) 55%, var(--app-accent-deep) 100%)',
                      color: 'var(--app-accent-ink)',
                    }}
                  >
                    <Check size={16} weight="bold" />
                    <span>
                      {saving
                        ? 'Guardando...'
                        : editingId
                        ? 'Guardar cambios'
                        : 'Guardar en Mi Catálogo'}
                    </span>
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
