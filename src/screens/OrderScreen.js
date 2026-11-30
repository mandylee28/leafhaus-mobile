// Leafhaus — Order Details screen: pickup number, Tea Leaves, status tracker
// (dashed connectors between the steps), discount/subtotal/payment summary,
// and order time and order number behind a "More Details" fold.

import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect, useRoute } from '@react-navigation/native';
import { COLORS } from '../theme';
import Header from '../Header';
import { STATUS_STEPS, currencyForStore, formatTime, localizeItemName, money } from '../data';
import { fetchOrder, updateOrderStatus } from '../orders';
import { optionLabel, paymentLabel, useLanguage } from '../i18n';

export default function OrderScreen() {
  const route = useRoute();
  const { orderId } = route.params;
  const { t, lang } = useLanguage();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [advancing, setAdvancing] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);

  const load = useCallback(async () => {
    const found = await fetchOrder(orderId);
    setOrder(found);
    setLoading(false);
  }, [orderId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  async function advance() {
    if (!order || order.status >= 3 || advancing) return;
    setAdvancing(true);
    const next = { ...order, status: order.status + 1 };
    try {
      await updateOrderStatus(next);
      setOrder(next);
    } catch (e) {
      // Keep the old status if the update fails.
    } finally {
      setAdvancing(false);
    }
  }

  if (loading) {
    return (
      <View style={styles.wrap}>
        <Header title={t('order.title')} />
        <View style={styles.center}>
          <ActivityIndicator color={COLORS.navy} />
        </View>
      </View>
    );
  }

  if (!order) {
    return (
      <View style={styles.wrap}>
        <Header title={t('order.title')} />
        <View style={styles.center}>
          <Text style={styles.muted}>{t('order.notFound')}</Text>
        </View>
      </View>
    );
  }

  const done = order.status >= 3;

  // The currency follows the store the order was placed at.
  const currency = currencyForStore(order.store);

  return (
    <View style={styles.wrap}>
      <Header title={t('order.title')} />
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.hero}>
        <Text style={styles.heroTitle}>{done ? t('order.completedTitle') : t('order.statusTitle', { step: t('status.' + STATUS_STEPS[order.status]).toUpperCase() })}</Text>
        <Text style={styles.heroLabel}>{t('order.pickupNumber')}</Text>
        <Text style={styles.pickup}>{order.pickupNumber}</Text>
        <Text style={styles.leaves}>{t('order.leavesEarned', { leaves: order.leaves })}</Text>
      </View>

      <View style={styles.tracker}>
        {[0, 1, 2].map((i) => (
          <View
            key={`connector-${i}`}
            testID="tracker-connector"
            style={[
              styles.connector,
              { left: `${(2 * i + 1) * 12.5}%`, width: '25%' },
            ]}
          />
        ))}
        <View style={styles.trackerRow}>
          {STATUS_STEPS.map((step, i) => {
            const isDone = i <= order.status;
            return (
              <View key={step} style={styles.step}>
                <View style={[styles.dot, isDone && styles.dotDone]}>
                  <Text style={[styles.dotText, isDone && styles.dotTextDone]}>
                    {isDone ? '✓' : i + 1}
                  </Text>
                </View>
                <Text style={[styles.stepLabel, isDone && styles.stepLabelDone]}>{t('status.' + step)}</Text>
              </View>
            );
          })}
        </View>
      </View>

      <View style={styles.line}>
        <Text style={styles.label}>{t('order.store')}</Text>
        <Text>{order.store}</Text>
      </View>

      {order.items.map((item, i) => (
        <View key={i} style={styles.itemRow}>
          <View>
            <Text style={styles.itemName}>{localizeItemName(item.name, lang)}</Text>
            <Text style={styles.itemMeta}>
              {optionLabel(lang, 'size', item.size)}, {optionLabel(lang, 'ice', item.ice)}, {optionLabel(lang, 'sweet', item.sweet)}
            </Text>
          </View>
          <Text>
            {money(item.unitPrice, currency)} × {item.qty}
          </Text>
        </View>
      ))}

      <View style={styles.summary}>
        <View style={styles.summaryRow}>
          <Text>{t('order.totalDiscount')}</Text>
          <Text style={styles.discount}>- {money(order.discount, currency)}</Text>
        </View>
        {order.voucher ? (
          <View style={styles.summaryRow}>
            <Text>{t('order.voucherApplied')}</Text>
            <Text>{order.voucher}</Text>
          </View>
        ) : null}
        <View style={[styles.summaryRow, styles.summaryTotal]}>
          <Text style={styles.totalLabel}>{t('order.subtotal')}</Text>
          <Text style={styles.totalLabel}>{money(order.total, currency)}</Text>
        </View>
        <View style={styles.summaryRow}>
          <Text>{paymentLabel(lang, order.payment)}</Text>
          <Text>{money(order.total, currency)}</Text>
        </View>
      </View>

      <TouchableOpacity
        style={styles.detailsToggle}
        testID="order-details-toggle"
        onPress={() => setDetailsOpen((open) => !open)}
      >
        <Text style={styles.detailsToggleText}>
          {detailsOpen ? t('order.fold') : t('order.moreDetails')}
        </Text>
      </TouchableOpacity>

      {detailsOpen ? (
        <>
          <View style={styles.line}>
            <Text style={styles.label}>{t('order.orderTime')}</Text>
            <Text>{formatTime(order.time)}</Text>
          </View>
          <View style={styles.line}>
            <Text style={styles.label}>{t('order.orderNumber')}</Text>
            <Text>{order.orderNumber}</Text>
          </View>
        </>
      ) : null}

      <TouchableOpacity
        style={[styles.primary, done && styles.primaryDisabled]}
        onPress={advance}
        disabled={done || advancing}
      >
        {advancing ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.primaryText}>
            {done ? t('order.completedButton') : t('order.advanceButton')}
          </Text>
        )}
      </TouchableOpacity>
      <Text style={styles.hint}>{t('order.savedHint')}</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: COLORS.cream },
  container: { flex: 1, backgroundColor: COLORS.cream },
  content: { padding: 20, paddingBottom: 40 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.cream },
  muted: { color: COLORS.muted },
  hero: {
    backgroundColor: COLORS.cream2,
    borderWidth: 1,
    borderColor: COLORS.line,
    borderRadius: 12,
    alignItems: 'center',
    padding: 24,
    marginBottom: 20,
  },
  heroTitle: { letterSpacing: 2, color: COLORS.navy, fontWeight: '700' },
  heroLabel: { color: COLORS.muted, marginTop: 10 },
  pickup: { fontSize: 40, fontWeight: '700', color: COLORS.navy, letterSpacing: 3, marginVertical: 6 },
  leaves: { color: COLORS.gold, fontWeight: '600' },
  tracker: { marginVertical: 20 },
  trackerRow: { flexDirection: 'row', justifyContent: 'space-between' },
  // Dashed line between two adjacent step dots: absolutely positioned so
  // it runs from one dot's centre to the next (dot centres sit at 1/8,
  // 3/8, 5/8 and 7/8 of the tracker width), at dot height (the 28px dot's
  // centre is 14px down; the 2px border sits at 13–15px). The dots are
  // opaque and paint over the line ends, so the line looks joined to them.
  connector: {
    position: 'absolute',
    top: 13,
    height: 0,
    borderTopWidth: 2,
    borderStyle: 'dashed',
    borderColor: COLORS.goldSoft,
  },
  step: { flex: 1, alignItems: 'center' },
  dot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.cream2,
    borderWidth: 2,
    borderColor: COLORS.goldSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotDone: { backgroundColor: COLORS.navy, borderColor: COLORS.navy },
  dotText: { fontSize: 13, color: COLORS.gold },
  dotTextDone: { color: '#fff' },
  stepLabel: { fontSize: 11, color: COLORS.muted, textTransform: 'uppercase', marginTop: 4 },
  stepLabelDone: { color: COLORS.navy, fontWeight: '700' },
  line: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  label: { color: COLORS.muted },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.line,
  },
  itemName: { fontWeight: '600' },
  itemMeta: { fontSize: 13, color: COLORS.muted },
  summary: { marginTop: 20, borderTopWidth: 1, borderTopColor: COLORS.line, paddingTop: 12 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 3 },
  summaryTotal: {
    borderTopWidth: 1,
    borderTopColor: COLORS.line,
    marginTop: 6,
    paddingTop: 8,
  },
  totalLabel: { fontWeight: '700', color: COLORS.navy, fontSize: 17 },
  discount: { color: COLORS.red },
  detailsToggle: {
    borderWidth: 1,
    borderColor: COLORS.line,
    borderRadius: 8,
    backgroundColor: COLORS.cream2,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 12,
  },
  detailsToggleText: { color: COLORS.gold, fontWeight: '600', fontSize: 15 },
  primary: {
    backgroundColor: COLORS.navy,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 28,
  },
  primaryDisabled: { opacity: 0.5 },
  primaryText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  hint: { color: COLORS.muted, fontSize: 13, textAlign: 'center', marginTop: 10 },
});
