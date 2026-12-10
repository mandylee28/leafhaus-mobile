// Leafhaus — Cart / Checkout screen: quantity editing, voucher, payment,
// place order (Supabase, or AsyncStorage when not configured).
//
// The store follows the market (Malaysia or Singapore). A market with no
// stores yet disables ordering until stores open.

import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { COLORS } from '../theme';
import Header from '../Header';
import { DRINKS, LEAVES_PER_ORDER, currencyForMarket, localizeDrink, money } from '../data';
import { cartMarketIds, useCart } from '../cart';
import { useMarket } from '../market';
import { saveOrder } from '../orders';
import { calcTotals, unitPrice, voucherRate } from '../pricing';
import { optionLabel, paymentLabel, useLanguage } from '../i18n';

export default function CartScreen() {
  const navigation = useNavigation();
  const { cart, setQty, clearCart, store } = useCart();
  const { market } = useMarket();
  const { t, lang } = useLanguage();
  const [voucherCode, setVoucherCode] = useState('');
  const [voucher, setVoucher] = useState(null); // { code, rate }
  const [voucherMsg, setVoucherMsg] = useState('');
  const [payment, setPayment] = useState("Touch 'n Go");
  const [placing, setPlacing] = useState(false);

  // The store follows the market; a market with no stores cannot order.
  const marketStores = market.stores;
  const canOrder = marketStores.length > 0;

  // The maths lives in src/pricing.js so it can be unit-tested directly.
  // Every line shares a market in practice, so the summary uses the
  // first line's currency.
  const { subtotal, discount, total } = calcTotals(
    cart,
    DRINKS,
    voucher ? voucher.code : null
  );
  const currency = currencyForMarket(cart[0]?.marketId);

  function applyVoucher() {
    const rate = voucherRate(voucherCode);
    if (rate) {
      const code = voucherCode.trim().toUpperCase();
      setVoucher({ code, rate });
      setVoucherMsg(t('cart.voucherApplied', { percent: Math.round(rate * 100) }));
    } else {
      setVoucher(null);
      setVoucherMsg(t('cart.voucherInvalid'));
    }
  }

  async function placeOrder() {
    if (cart.length === 0 || placing) return;
    // One order is one country. The Customise screen already asks before
    // a second market is added, but a mixed cart must never be saved even
    // if it got here another way — refuse it with a clear message instead
    // of the generic connection error.
    if (cartMarketIds(cart).length > 1) {
      Alert.alert(t('cart.mixedMarketTitle'), t('cart.mixedMarketMessage'));
      return;
    }
    setPlacing(true);
    try {
      const order = await saveOrder({
        orderNumber: String(Date.now()).slice(-12),
        store: marketStores.includes(store) ? store : marketStores[0],
        items: cart.map((item) => {
          const drink = DRINKS.find((d) => d.id === item.drinkId);
          return {
            name: drink.name,
            size: item.size,
            ice: item.ice,
            sweet: item.sweet,
            qty: item.qty,
            unitPrice: unitPrice(drink, item.size, item.marketId),
          };
        }),
        subtotal,
        discount,
        total,
        voucher: voucher ? voucher.code : null,
        payment,
        leaves: LEAVES_PER_ORDER,
        status: 0,
        time: new Date().toISOString(),
      });
      clearCart();
      setVoucher(null);
      setVoucherCode('');
      navigation.navigate('Order', { orderId: order.id });
    } catch (e) {
      Alert.alert(t('cart.orderFailedTitle'), t('cart.orderFailedMessage'));
    } finally {
      setPlacing(false);
    }
  }

  if (cart.length === 0) {
    return (
      <View style={styles.container}>
        <Header title={t('cart.title')} />
        <View style={styles.emptyWrap}>
          <Text style={styles.empty}>{t('cart.empty')}</Text>
          <TouchableOpacity style={styles.primary} onPress={() => navigation.navigate('Home', { screen: 'Menu' })}>
            <Text style={styles.primaryText}>{t('cart.browseMenu')}</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Header title={t('cart.title')} />
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      {cart.map((item, i) => {
        const drink = DRINKS.find((d) => d.id === item.drinkId);
        // The name on screen is localised; the order itself keeps the
        // English name (see placeOrder), so the order history can
        // localise it again later.
        const shown = localizeDrink(drink, lang);
        const line = unitPrice(drink, item.size, item.marketId) * item.qty;
        return (
          <View key={i} style={styles.item}>
            <View style={[styles.thumb, { backgroundColor: drink.bg }]}>
              {drink.image ? (
                <Image
                  source={drink.image}
                  style={styles.thumbImage}
                  resizeMode="contain"
                  testID={`cart-photo-${drink.id}`}
                  accessibilityLabel={shown.name}
                />
              ) : null}
            </View>
            <View style={styles.info}>
              <Text style={styles.itemName}>{shown.name}</Text>
              <Text style={styles.itemMeta}>
                {optionLabel(lang, 'size', item.size)}, {optionLabel(lang, 'ice', item.ice)}, {optionLabel(lang, 'sweet', item.sweet)}
              </Text>
              <View style={styles.qty}>
                <TouchableOpacity
                  style={styles.qtyBtn}
                  onPress={() => setQty(i, item.qty - 1)}
                >
                  <Text style={styles.qtyBtnText}>−</Text>
                </TouchableOpacity>
                <Text style={styles.qtyNum}>{item.qty}</Text>
                <TouchableOpacity
                  style={styles.qtyBtn}
                  onPress={() => setQty(i, item.qty + 1)}
                >
                  <Text style={styles.qtyBtnText}>+</Text>
                </TouchableOpacity>
              </View>
            </View>
            <Text style={styles.lineTotal}>{money(line, currencyForMarket(item.marketId))}</Text>
          </View>
        );
      })}

      <View style={styles.voucherRow}>
        <TextInput
          style={styles.voucherInput}
          testID="voucher-input"
          placeholder={t('cart.voucherPlaceholder')}
          value={voucherCode}
          onChangeText={setVoucherCode}
          autoCapitalize="characters"
        />
        <TouchableOpacity style={styles.applyButton} onPress={applyVoucher}>
          <Text style={styles.applyButtonText}>{t('cart.apply')}</Text>
        </TouchableOpacity>
      </View>
      {voucherMsg ? (
        <Text style={[styles.hint, voucher && styles.hintOk]}>{voucherMsg}</Text>
      ) : null}

      <Text style={styles.label}>{t('cart.paymentMethod')}</Text>
      <View style={styles.options}>
        {["Touch 'n Go", 'Card', 'Cash'].map((method) => (
          <TouchableOpacity
            key={method}
            style={[styles.opt, payment === method && styles.optSelected]}
            onPress={() => setPayment(method)}
          >
            <Text style={[styles.optText, payment === method && styles.optTextSelected]}>
              {paymentLabel(lang, method)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.summary}>
        <View style={styles.summaryRow}>
          <Text>{t('cart.subtotal')}</Text>
          <Text>{money(subtotal, currency)}</Text>
        </View>
        <View style={styles.summaryRow}>
          <Text>{t('cart.totalDiscount')}{voucher ? ` (${voucher.code})` : ''}</Text>
          <Text style={styles.discount}>- {money(discount, currency)}</Text>
        </View>
        <View style={[styles.summaryRow, styles.summaryTotal]}>
          <Text style={styles.totalLabel}>{t('cart.total')}</Text>
          <Text style={styles.totalLabel}>{money(total, currency)}</Text>
        </View>
      </View>

      {!canOrder ? (
        <Text style={styles.comingSoonNote}>
          {t('cart.noStores')}
        </Text>
      ) : null}

      <TouchableOpacity
        style={[styles.primary, placing && styles.primaryDisabled]}
        onPress={placeOrder}
        disabled={placing || !canOrder}
      >
        {placing ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.primaryText}>{t('cart.placeOrder')} · {money(total, currency)}</Text>
        )}
      </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.cream },
  scroll: { flex: 1 },
  content: { padding: 20, paddingBottom: 40 },
  emptyWrap: {
    flex: 1,
    backgroundColor: COLORS.cream,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  empty: { color: COLORS.muted, fontSize: 16, marginBottom: 16 },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.line,
    paddingVertical: 16,
  },
  thumb: {
    width: 52,
    height: 64,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbImage: { width: '100%', height: '100%', borderRadius: 8 },
  info: { flex: 1 },
  itemName: { fontWeight: '700', color: COLORS.navy },
  itemMeta: { fontSize: 13, color: COLORS.muted, marginTop: 2 },
  qty: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 6 },
  qtyBtn: {
    width: 30,
    height: 30,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.goldSoft,
    backgroundColor: COLORS.cream2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyBtnText: { fontSize: 18, color: COLORS.navy },
  qtyNum: { fontWeight: '700', color: COLORS.navy },
  lineTotal: { fontWeight: '700', color: COLORS.gold },
  voucherRow: { flexDirection: 'row', gap: 8, marginTop: 20 },
  voucherInput: {
    flex: 1,
    backgroundColor: COLORS.cream2,
    borderWidth: 1,
    borderColor: COLORS.line,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  applyButton: {
    borderWidth: 1,
    borderColor: COLORS.navy,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  applyButtonText: { color: COLORS.navy, fontWeight: '700' },
  hint: { color: COLORS.muted, fontSize: 13, marginTop: 6 },
  hintOk: { color: COLORS.green },
  label: { fontWeight: '600', color: COLORS.navy, marginTop: 24, marginBottom: 8 },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  opt: {
    borderWidth: 1,
    borderColor: COLORS.line,
    backgroundColor: COLORS.cream2,
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  optSelected: { backgroundColor: COLORS.navy, borderColor: COLORS.navy },
  optText: { color: COLORS.ink },
  optTextSelected: { color: '#fff' },
  summary: { marginTop: 24, borderTopWidth: 1, borderTopColor: COLORS.line, paddingTop: 12 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 3 },
  summaryTotal: {
    borderTopWidth: 1,
    borderTopColor: COLORS.line,
    marginTop: 6,
    paddingTop: 8,
  },
  totalLabel: { fontWeight: '700', color: COLORS.navy, fontSize: 17 },
  discount: { color: COLORS.red },
  comingSoonNote: { color: COLORS.muted, marginTop: 16, textAlign: 'center' },
  primary: {
    backgroundColor: COLORS.navy,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 24,
  },
  primaryDisabled: { opacity: 0.5 },
  primaryText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
