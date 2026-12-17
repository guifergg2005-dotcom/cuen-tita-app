import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  addProductToQuoteSection,
  buildQuotePrintableHtml,
  calculatePriceFromMarginPercent,
  calculateQuoteTotals,
  createEmptyQuote,
  formatMoney,
  WENDY_FG_NOTIFICATIONS,
  type CatalogProduct,
  type QuoteRecord,
} from '@control-gastos/core';
import { useMobileStore } from '@/context/mobile-store';
import { hapticMedium, hapticSuccess } from '@/utils/haptics';

export default function MobileWendyVipScreen() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ tab?: string }>();
  const {
    state,
    theme,
    uploadPhoto,
    upsertWendyProduct,
    deleteWendyProduct,
    saveWendyQuote,
    acceptWendyQuoteSale,
    advanceWorkOrderStatus,
    openWendyLetter,
    triggerWendyFgNotification,
    setPreferredTheme,
    showToast,
  } = useMobileStore();

  const [subTab, setSubTab] = useState<'catalogo' | 'ventas' | 'fg'>(
    params.tab === 'ventas' ? 'ventas' : 'catalogo'
  );

  // Catalog form state
  const [prodName, setProdName] = useState('');
  const [prodDesc, setProdDesc] = useState('');
  const [prodCost, setProdCost] = useState('');
  const [prodMargin, setProdMargin] = useState('60');
  const [prodPrice, setProdPrice] = useState('');
  const [prodStock, setProdStock] = useState('15');
  const [prodPhotoDataUrl, setProdPhotoDataUrl] = useState<string | undefined>(undefined);

  // Coty Ya quote builder state
  const [draftQuote, setDraftQuote] = useState<QuoteRecord>(() =>
    createEmptyQuote(state.wendyQuotes.length + 1, state.profile.defaultCurrency)
  );

  const quoteTotals = useMemo(() => calculateQuoteTotals(draftQuote), [draftQuote]);

  if (!state.profile.isWendyVip) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: theme.colors.bg,
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24,
        }}
      >
        <Text style={{ color: theme.colors.textPrimary, fontSize: 18, fontWeight: '900' }}>
          🔒 Espacio Exclusivo VIP
        </Text>
        <Text
          style={{
            color: theme.colors.textSecondary,
            fontSize: 13,
            textAlign: 'center',
            marginTop: 8,
          }}
        >
          Esta sección está reservada exclusivamente para la cuenta autorizada por el creador F.G.
        </Text>
      </View>
    );
  }

  const handlePickProductPhoto = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      base64: true,
      quality: 0.55,
    });
    if (!res.canceled && res.assets[0]?.base64) {
      const mime = res.assets[0].mimeType || 'image/jpeg';
      setProdPhotoDataUrl(`data:${mime};base64,${res.assets[0].base64}`);
    }
  };

  const handleSaveProduct = async () => {
    const price = parseFloat(prodPrice);
    if (!prodName.trim() || !Number.isFinite(price) || price <= 0) {
      showToast({ message: 'Completa el nombre y precio de tu producto.', variant: 'error' });
      return;
    }
    hapticSuccess();
    const tempId = `w-prod-${Date.now()}`;
    let finalPhoto = prodPhotoDataUrl;
    if (prodPhotoDataUrl) {
      finalPhoto = await uploadPhoto(tempId, prodPhotoDataUrl);
    }
    upsertWendyProduct({
      id: tempId,
      nombre: prodName.trim(),
      descripcion: prodDesc.trim(),
      categoria: 'Producto',
      unidad: 'UND',
      costo: parseFloat(prodCost) || 0,
      precio: price,
      stock: parseFloat(prodStock) || 0,
      photoUrl: finalPhoto,
    });
    setProdName('');
    setProdDesc('');
    setProdCost('');
    setProdPrice('');
    setProdPhotoDataUrl(undefined);
  };

  const handleExportPdfNative = async (quote: QuoteRecord) => {
    try {
      const html = buildQuotePrintableHtml(
        quote,
        state.profile.companyName || 'Catálogo Exclusivo · Wendy',
        theme.colors.accent
      );
      const { uri } = await Print.printToFileAsync({ html });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: 'application/pdf',
          dialogTitle: `Compartir ${quote.numero}`,
        });
      }
    } catch {
      showToast({ message: 'No se pudo generar el PDF en este dispositivo.', variant: 'error' });
    }
  };

  const handleCloseSale = () => {
    try {
      saveWendyQuote(draftQuote);
      const res = acceptWendyQuoteSale(draftQuote);
      hapticSuccess();
      showToast({
        title: '¡Venta registrada en Empresa! 💖',
        message: `Sumaste ${formatMoney(res.saleTransaction.amount, res.saleTransaction.currency)} con el motor Coty Ya GG.`,
        emoji: '💎',
        variant: 'wendy',
      });
      setDraftQuote(createEmptyQuote(state.wendyQuotes.length + 2, state.profile.defaultCurrency));
    } catch (err) {
      showToast({
        message: err instanceof Error ? err.message : 'Agrega productos y verifica el stock.',
        variant: 'error',
      });
    }
  };

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={{ flex: 1, backgroundColor: theme.colors.bg }}
      contentContainerStyle={[
        styles.container,
        { paddingTop: insets.top + 14, paddingBottom: 44 },
      ]}
    >
      <View style={styles.headerBanner}>
        <Text style={{ color: theme.colors.accentBright, fontSize: 11, fontWeight: '900' }}>
          ✨ SUITE EXCLUSIVA PARA WENDY · BY F.G
        </Text>
        <Text style={{ color: theme.colors.textPrimary, fontSize: 22, fontWeight: '900', marginTop: 2 }}>
          Tu Catálogo &amp; Motor Coty Ya
        </Text>
      </View>

      {/* Sub-navigation */}
      <View style={styles.subTabs}>
        {([
          { id: 'catalogo', label: '🛍️ Mi Catálogo' },
          { id: 'ventas', label: '💎 Ventas Coty Ya' },
          { id: 'fg', label: '💌 Mensajes F.G' },
        ] as const).map((t) => (
          <Pressable
            key={t.id}
            onPress={() => setSubTab(t.id)}
            style={[
              styles.subTabBtn,
              {
                backgroundColor: subTab === t.id ? theme.colors.accent : theme.colors.surface,
              },
            ]}
          >
            <Text
              style={{
                color: subTab === t.id ? theme.colors.accentInk : theme.colors.textSecondary,
                fontWeight: '800',
                fontSize: 12,
              }}
            >
              {t.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* 1. MI CATÁLOGO CON FOTOS Y PRECIOS */}
      {subTab === 'catalogo' ? (
        <View style={{ gap: 14 }}>
          <View
            style={[
              styles.card,
              { backgroundColor: theme.colors.surface, borderColor: theme.colors.borderAccent },
            ]}
          >
            <Text style={{ color: theme.colors.textPrimary, fontWeight: '900', fontSize: 16 }}>
              Agregar producto a tu catálogo
            </Text>

            <Pressable
              onPress={() => void handlePickProductPhoto()}
              style={[
                styles.photoPicker,
                { backgroundColor: theme.colors.bgSecondary, borderColor: theme.colors.borderAccent },
              ]}
            >
              {prodPhotoDataUrl ? (
                <Image
                  source={{ uri: prodPhotoDataUrl }}
                  style={{ width: '100%', height: 140, borderRadius: 14 }}
                  contentFit="cover"
                />
              ) : (
                <Text style={{ color: theme.colors.accentBright, fontWeight: '800' }}>
                  📸 Subir foto del producto
                </Text>
              )}
            </Pressable>

            <TextInput
              value={prodName}
              onChangeText={setProdName}
              placeholder="Nombre del producto"
              placeholderTextColor={theme.colors.textMuted}
              style={[
                styles.input,
                {
                  backgroundColor: theme.colors.bgSecondary,
                  borderColor: theme.colors.border,
                  color: theme.colors.textPrimary,
                },
              ]}
            />
            <TextInput
              value={prodDesc}
              onChangeText={setProdDesc}
              placeholder="Descripción o detalle"
              placeholderTextColor={theme.colors.textMuted}
              style={[
                styles.input,
                {
                  backgroundColor: theme.colors.bgSecondary,
                  borderColor: theme.colors.border,
                  color: theme.colors.textPrimary,
                },
              ]}
            />

            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TextInput
                value={prodCost}
                onChangeText={(v) => {
                  setProdCost(v);
                  const c = parseFloat(v);
                  const m = parseFloat(prodMargin);
                  if (Number.isFinite(c) && c > 0 && Number.isFinite(m)) {
                    setProdPrice(String(calculatePriceFromMarginPercent(c, m)));
                  }
                }}
                keyboardType="decimal-pad"
                placeholder="Costo"
                placeholderTextColor={theme.colors.textMuted}
                style={[
                  styles.input,
                  {
                    flex: 1,
                    backgroundColor: theme.colors.bgSecondary,
                    borderColor: theme.colors.border,
                    color: theme.colors.textPrimary,
                  },
                ]}
              />
              <TextInput
                value={prodMargin}
                onChangeText={(v) => {
                  setProdMargin(v);
                  const c = parseFloat(prodCost);
                  const m = parseFloat(v);
                  if (Number.isFinite(c) && c > 0 && Number.isFinite(m)) {
                    setProdPrice(String(calculatePriceFromMarginPercent(c, m)));
                  }
                }}
                keyboardType="decimal-pad"
                placeholder="% Util."
                placeholderTextColor={theme.colors.textMuted}
                style={[
                  styles.input,
                  {
                    width: 82,
                    backgroundColor: theme.colors.bgSecondary,
                    borderColor: theme.colors.border,
                    color: theme.colors.textPrimary,
                  },
                ]}
              />
              <TextInput
                value={prodPrice}
                onChangeText={setProdPrice}
                keyboardType="decimal-pad"
                placeholder="Precio Venta"
                placeholderTextColor={theme.colors.textMuted}
                style={[
                  styles.input,
                  {
                    flex: 1,
                    backgroundColor: theme.colors.bgSecondary,
                    borderColor: theme.colors.borderAccent,
                    color: theme.colors.textPrimary,
                  },
                ]}
              />
            </View>

            <TextInput
              value={prodStock}
              onChangeText={setProdStock}
              keyboardType="numeric"
              placeholder="Stock inicial"
              placeholderTextColor={theme.colors.textMuted}
              style={[
                styles.input,
                {
                  backgroundColor: theme.colors.bgSecondary,
                  borderColor: theme.colors.border,
                  color: theme.colors.textPrimary,
                },
              ]}
            />

            <Pressable
              onPress={() => void handleSaveProduct()}
              style={[styles.primaryBtn, { backgroundColor: theme.colors.accent }]}
            >
              <Text style={{ color: theme.colors.accentInk, fontWeight: '900' }}>
                + Guardar en Mi Catálogo
              </Text>
            </Pressable>
          </View>

          {state.wendyCatalog.map((item: CatalogProduct) => (
            <View
              key={item.id}
              style={[
                styles.productCard,
                { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
              ]}
            >
              {item.photoUrl ? (
                <Image
                  source={{ uri: item.photoUrl }}
                  style={{ width: 64, height: 64, borderRadius: 14 }}
                  contentFit="cover"
                />
              ) : (
                <View
                  style={{
                    width: 64,
                    height: 64,
                    borderRadius: 14,
                    backgroundColor: theme.colors.accentSoftBg,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Text style={{ fontSize: 24 }}>🛍️</Text>
                </View>
              )}

              <View style={{ flex: 1, gap: 2 }}>
                <Text style={{ color: theme.colors.textPrimary, fontWeight: '800', fontSize: 14 }}>
                  {item.nombre}
                </Text>
                <Text
                  selectable
                  style={{
                    color: theme.colors.accentBright,
                    fontWeight: '900',
                    fontVariant: ['tabular-nums'],
                  }}
                >
                  {formatMoney(item.precio, state.profile.defaultCurrency)} · Stock: {item.stock}
                </Text>
              </View>

              <View style={{ gap: 6 }}>
                <Pressable
                  onPress={() => {
                    hapticMedium();
                    setDraftQuote((prev) => addProductToQuoteSection(prev, item));
                    setSubTab('ventas');
                  }}
                  style={{
                    backgroundColor: theme.colors.accent,
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 99,
                  }}
                >
                  <Text style={{ color: theme.colors.accentInk, fontSize: 11, fontWeight: '900' }}>
                    Vender
                  </Text>
                </Pressable>

                <Pressable onPress={() => deleteWendyProduct(item.id)}>
                  <Text style={{ color: theme.colors.negative, fontSize: 11, textAlign: 'center' }}>
                    Borrar
                  </Text>
                </Pressable>
              </View>
            </View>
          ))}
        </View>
      ) : null}

      {/* 2. VENTAS CON MOTOR COTY YA GG */}
      {subTab === 'ventas' ? (
        <View style={{ gap: 14 }}>
          <View
            style={[
              styles.card,
              { backgroundColor: theme.colors.surface, borderColor: theme.colors.borderAccent },
            ]}
          >
            <Text style={{ color: theme.colors.accentBright, fontWeight: '900', fontSize: 12 }}>
              COTIZADOR &amp; VENTAS COTY YA GG · {draftQuote.numero}
            </Text>

            <TextInput
              value={draftQuote.cliente.nombre}
              onChangeText={(v) =>
                setDraftQuote((p) => ({ ...p, cliente: { ...p.cliente, nombre: v } }))
              }
              placeholder="Nombre del cliente"
              placeholderTextColor={theme.colors.textMuted}
              style={[
                styles.input,
                {
                  backgroundColor: theme.colors.bgSecondary,
                  borderColor: theme.colors.border,
                  color: theme.colors.textPrimary,
                },
              ]}
            />

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {state.wendyCatalog.map((prod) => (
                <Pressable
                  key={prod.id}
                  onPress={() => setDraftQuote((p) => addProductToQuoteSection(p, prod))}
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                    borderRadius: 12,
                    backgroundColor: theme.colors.bgSecondary,
                    borderWidth: 1,
                    borderColor: theme.colors.borderAccent,
                  }}
                >
                  <Text style={{ color: theme.colors.textPrimary, fontSize: 12, fontWeight: '700' }}>
                    + {prod.nombre} ({formatMoney(prod.precio, draftQuote.moneda)})
                  </Text>
                </Pressable>
              ))}
            </ScrollView>

            {draftQuote.sections[0]?.items.map((line) => (
              <View
                key={line.uid}
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  paddingVertical: 6,
                  borderBottomWidth: StyleSheet.hairlineWidth,
                  borderBottomColor: theme.colors.border,
                }}
              >
                <Text style={{ color: theme.colors.textPrimary, fontSize: 13 }}>
                  {line.cantidad} × {line.nombre}
                </Text>
                <Text
                  style={{
                    color: theme.colors.accentBright,
                    fontWeight: '800',
                    fontVariant: ['tabular-nums'],
                  }}
                >
                  {formatMoney(line.total, draftQuote.moneda)}
                </Text>
              </View>
            ))}

            <Pressable
              onPress={() => setDraftQuote((p) => ({ ...p, omitIgv: !p.omitIgv }))}
              style={{
                paddingVertical: 8,
                paddingHorizontal: 12,
                borderRadius: 12,
                backgroundColor: theme.colors.bgSecondary,
                alignSelf: 'flex-start',
              }}
            >
              <Text style={{ color: theme.colors.textSecondary, fontSize: 12, fontWeight: '700' }}>
                {draftQuote.omitIgv ? 'Modo: Precio directo (Sin IGV)' : 'Modo: Con IGV (+18%)'}
              </Text>
            </Pressable>

            <Text
              selectable
              style={{
                color: theme.colors.accentBright,
                fontSize: 22,
                fontWeight: '900',
                fontVariant: ['tabular-nums'],
              }}
            >
              Total: {formatMoney(quoteTotals.totalFinal, draftQuote.moneda)}
            </Text>

            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Pressable
                onPress={() => void handleExportPdfNative(draftQuote)}
                style={[
                  styles.secondaryBtn,
                  { borderColor: theme.colors.borderAccent, flex: 1 },
                ]}
              >
                <Text style={{ color: theme.colors.accentBright, fontWeight: '800', fontSize: 12 }}>
                  📄 Exportar PDF
                </Text>
              </Pressable>
              <Pressable
                onPress={handleCloseSale}
                style={[
                  styles.primaryBtn,
                  { backgroundColor: theme.colors.accent, flex: 1.4, marginTop: 0 },
                ]}
              >
                <Text style={{ color: theme.colors.accentInk, fontWeight: '900', fontSize: 12 }}>
                  💎 Cerrar Venta
                </Text>
              </Pressable>
            </View>
          </View>

          {state.wendyWorkOrders.map((wo) => (
            <Pressable
              key={wo.id}
              onPress={() => advanceWorkOrderStatus(wo.id)}
              style={[
                styles.card,
                { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
              ]}
            >
              <Text style={{ color: theme.colors.textPrimary, fontWeight: '800' }}>
                🚚 {wo.quoteNumber} · {wo.cliente}
              </Text>
              <Text style={{ color: theme.colors.accentBright, fontSize: 12, fontWeight: '700' }}>
                Estado: {wo.estado} (toca para avanzar)
              </Text>
            </Pressable>
          ))}
        </View>
      ) : null}

      {/* 3. MENSAJES PERSONALIZADOS DE F.G & TEMA */}
      {subTab === 'fg' ? (
        <View style={{ gap: 12 }}>
          <View
            style={[
              styles.card,
              { backgroundColor: theme.colors.surfaceRaised, borderColor: theme.colors.borderAccent },
            ]}
          >
            <Text style={{ color: theme.colors.textPrimary, fontSize: 16, fontWeight: '900' }}>
              Dedicatoria &amp; Estilo Exclusivo
            </Text>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 6 }}>
              <Pressable
                onPress={openWendyLetter}
                style={[styles.primaryBtn, { flex: 1, backgroundColor: theme.colors.accent }]}
              >
                <Text style={{ color: theme.colors.accentInk, fontWeight: '900', fontSize: 12 }}>
                  💌 Abrir Carta F.G
                </Text>
              </Pressable>
              <Pressable
                onPress={() =>
                  setPreferredTheme(
                    state.profile.preferredTheme === 'wendy_rose' ? 'original' : 'wendy_rose'
                  )
                }
                style={[styles.secondaryBtn, { flex: 1, borderColor: theme.colors.borderAccent }]}
              >
                <Text style={{ color: theme.colors.accentBright, fontWeight: '800', fontSize: 12 }}>
                  🌸 Cambiar Tema
                </Text>
              </Pressable>
            </View>
          </View>

          {WENDY_FG_NOTIFICATIONS.map((item) => (
            <Pressable
              key={item.id}
              onPress={() => void triggerWendyFgNotification(item)}
              style={[
                styles.card,
                { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
              ]}
            >
              <Text style={{ color: theme.colors.accentBright, fontWeight: '800', fontSize: 13 }}>
                {item.emoji} {item.title}
              </Text>
              <Text style={{ color: theme.colors.textSecondary, fontSize: 13, lineHeight: 19 }}>
                {item.message}
              </Text>
              <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                Toca para recibir esta notificación en tu celular
              </Text>
            </Pressable>
          ))}
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    gap: 14,
  },
  headerBanner: {
    marginBottom: 2,
  },
  subTabs: {
    flexDirection: 'row',
    gap: 8,
  },
  subTabBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 999,
    alignItems: 'center',
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 15,
    gap: 10,
  },
  photoPicker: {
    minHeight: 88,
    borderRadius: 16,
    borderWidth: 1,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  input: {
    borderRadius: 13,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
  },
  primaryBtn: {
    paddingVertical: 13,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  secondaryBtn: {
    paddingVertical: 13,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  productCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 18,
    borderWidth: 1,
    padding: 12,
  },
});
