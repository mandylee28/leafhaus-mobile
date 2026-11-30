// Leafhaus — Menu screen: store picker, search, category chips, drink menu.
//
// Stores follow the market (Malaysia or Singapore) from the market
// provider. A market with no stores yet shows a coming-soon card
// instead of the menu.

import React, { useEffect, useState } from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS } from '../theme';
import { CATEGORIES, DRINKS, SG_STORES, STORES, VOUCHERS, localizeDrink, money, priceForMarket } from '../data';
import { isSupabaseConfigured, supabase } from '../supabase';
import { useCart } from '../cart';
import { useMarket } from '../market';
import { useLanguage } from '../i18n';

export default function MenuScreen() {
  const navigation = useNavigation();
  const { store, setStore } = useCart();
  const { market, setMarket } = useMarket();
  const { t, lang } = useLanguage();
  const [stores, setStores] = useState([...STORES, ...SG_STORES]);
  const [drinks, setDrinks] = useState(DRINKS);
  const [vouchers, setVouchers] = useState(VOUCHERS);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  // null = still checking, false = local mode, true = connected.
  const [dbConnected, setDbConnected] = useState(null);

  // The stores for the current market, matched by the "Leafhaus MY/SG "
  // name prefix — the same drink list serves both markets.
  const marketPrefix = 'Leafhaus ' + market.id + ' ';
  const marketStores = stores.filter((s) => s.startsWith(marketPrefix));
  const activeStore = marketStores.includes(store)
    ? store
    : marketStores[0];

  // Keep the picked store in the current market: switching markets (or
  // the stores loading) moves the pick to that market's first store, so
  // an order never goes to a store in the other market.
  useEffect(() => {
    if (marketStores.length > 0 && !marketStores.includes(store)) {
      setStore(marketStores[0]);
    }
  }, [market.id, stores, store]);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setDbConnected(false);
      return;
    }
    setDbConnected(true);
    (async () => {
      try {
        const storesRes = await supabase.from('stores').select('name').order('id');
        if (!storesRes.error && storesRes.data && storesRes.data.length > 0) {
          // The union of the built-in stores and the database stores, so
          // a store shows even before the database has it (Singapore's
          // JEM, for example, until the migration runs).
          setStores((prev) => [
            ...new Set([...prev, ...storesRes.data.map((s) => s.name)]),
          ]);
        }
        const drinksRes = await supabase.from('drinks').select('*').order('id');
        if (!drinksRes.error && drinksRes.data && drinksRes.data.length > 0) {
          setDrinks(
            drinksRes.data.map((d) => {
              // The database holds no photos: reuse the built-in photo for
              // the same drink id, so database drinks show a photo too.
              const local = DRINKS.find((b) => b.id === d.id);
              return {
                id: d.id,
                name: d.name,
                price: Number(d.price),
                // The SGD price comes from the database when the
                // migration has run; before that, the built-in drink's
                // price is used.
                priceSG:
                  d.price_sgd != null
                    ? Number(d.price_sgd)
                    : local
                      ? local.priceSG
                      : undefined,
                category: d.category,
                desc: d.description || '',
                color: d.color || '#a97c2f',
                // One neutral photo background for every drink, so
                // database drinks match the built-in ones.
                bg: '#f3ecdc',
                image: local ? local.image : undefined,
              };
            })
          );
        }
        const vouchersRes = await supabase.from('vouchers').select('code, discount_rate');
        if (!vouchersRes.error && vouchersRes.data && vouchersRes.data.length > 0) {
          const map = {};
          vouchersRes.data.forEach((v) => {
            map[v.code] = Number(v.discount_rate);
          });
          setVouchers(map);
        }
      } catch (e) {
        // Keep the built-in lists when the database cannot be reached.
      }
    })();
  }, []);

  const q = query.trim().toLowerCase();
  // The menu is shown in the current language, at this market's prices:
  // a database drink has no translations of its own, so localizeDrink
  // matches it back to the built-in drink by its English name. Search
  // matches the shown name/desc, and the drink handed to Customise is
  // already localised and already priced for this market.
  const visible = drinks
    .map((d) => ({
      ...localizeDrink(d, lang),
      price: priceForMarket(d, market.id),
    }))
    .filter((d) => {
      const inCategory = category === 'All' || d.category === category;
      const inQuery =
        !q || d.name.toLowerCase().includes(q) || d.desc.toLowerCase().includes(q);
      return inCategory && inQuery;
    });

  return (
    <View style={styles.container}>
      <SafeAreaView edges={['top']} style={styles.topSafe}>
        <View style={styles.topBar}>
          <Text style={styles.brand}>🍃 Leafhaus</Text>
        </View>
      </SafeAreaView>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      {market.comingSoon ? (
        <View style={styles.comingSoon}>
          <Text style={styles.comingSoonTitle}>
            {t('menu.comingSoonTitle', {
              flag: market.flag,
              name: t('market.' + market.id),
            })}
          </Text>
          <Text style={styles.comingSoonText}>
            {t('menu.comingSoonText')}
          </Text>
          <TouchableOpacity
            style={styles.comingSoonButton}
            onPress={() => setMarket('MY')}
          >
            <Text style={styles.comingSoonButtonText}>
              {t('menu.browseMalaysia')}
            </Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.storeRow} keyboardShouldPersistTaps="handled">
        {marketStores.map((s) => (
          <TouchableOpacity
            key={s}
            style={[styles.storeChip, s === activeStore && styles.storeChipSelected]}
            onPress={() => setStore(s)}
          >
            <Text style={[styles.storeChipText, s === activeStore && styles.storeChipTextSelected]}>
              {s.replace(marketPrefix, '')}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <TextInput
        style={styles.search}
        placeholder={t('menu.searchPlaceholder')}
        value={query}
        onChangeText={setQuery}
        clearButtonMode="while-editing"
      />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow} keyboardShouldPersistTaps="handled">
        {CATEGORIES.map((c) => (
          <TouchableOpacity
            key={c}
            style={[styles.chip, c === category && styles.chipSelected]}
            onPress={() => setCategory(c)}
          >
            <Text style={[styles.chipText, c === category && styles.chipTextSelected]}>{t('category.' + c)}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {visible.length === 0 ? (
        <Text style={styles.empty}>{t('menu.emptySearch')}</Text>
      ) : (
        <View style={styles.grid}>
          {visible.map((item) => (
            <TouchableOpacity
              key={String(item.id)}
              style={styles.card}
              onPress={() => navigation.navigate('Customise', { drink: item })}
            >
              <View style={[styles.drinkPhoto, { backgroundColor: item.bg }]}>
                {item.image ? (
                  <Image
                    source={item.image}
                    style={styles.drinkImage}
                    resizeMode="contain"
                    testID={`drink-photo-${item.id}`}
                    accessibilityLabel={item.name}
                  />
                ) : null}
              </View>
              <Text style={styles.cardName}>{item.name}</Text>
              <Text style={styles.cardDesc}>{item.desc}</Text>
              <Text style={styles.cardPrice}>{money(item.price, market.currency)}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      <View style={styles.promo}>
        <Text style={styles.promoTitle}>{t('menu.welcomeTitle')}</Text>
        <Text style={styles.promoText}>
          {t('menu.welcomeText')}
        </Text>
      </View>
      <Text style={styles.dbStatus}>
        {dbConnected === null
          ? t('menu.checkingDb')
          : dbConnected
            ? t('menu.connected')
            : t('menu.localMode')}
      </Text>
      <Text style={styles.voucherHint}>
        {t('menu.vouchers')} {Object.keys(vouchers).join(' · ')}
      </Text>
        </>
      )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.cream },
  topSafe: { backgroundColor: COLORS.cream },
  scroll: { flex: 1 },
  content: { padding: 20, paddingTop: 4, paddingBottom: 40 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.line,
  },
  brand: { fontSize: 22, fontWeight: '700', color: COLORS.navy, letterSpacing: 0.5 },
  comingSoon: {
    backgroundColor: COLORS.cream2,
    borderWidth: 1,
    borderColor: COLORS.line,
    borderRadius: 12,
    padding: 20,
    marginTop: 12,
  },
  comingSoonTitle: { fontSize: 18, fontWeight: '700', color: COLORS.navy },
  comingSoonText: { color: COLORS.muted, marginTop: 8 },
  comingSoonButton: {
    backgroundColor: COLORS.navy,
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
    marginTop: 16,
  },
  comingSoonButtonText: { color: '#fff', fontWeight: '700' },
  storeRow: { flexGrow: 0, marginBottom: 10 },
  storeChip: {
    borderWidth: 1,
    borderColor: COLORS.goldSoft,
    borderRadius: 999,
    paddingVertical: 6,
    paddingHorizontal: 12,
    marginRight: 8,
  },
  storeChipSelected: { backgroundColor: COLORS.navy, borderColor: COLORS.navy },
  storeChipText: { color: COLORS.navy, fontWeight: '600' },
  storeChipTextSelected: { color: '#fff' },
  search: {
    backgroundColor: COLORS.cream2,
    borderWidth: 1,
    borderColor: COLORS.line,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 8,
  },
  chipRow: { flexGrow: 0, marginBottom: 8 },
  chip: {
    borderWidth: 1,
    borderColor: COLORS.goldSoft,
    borderRadius: 999,
    paddingVertical: 6,
    paddingHorizontal: 14,
    marginRight: 8,
  },
  chipSelected: { backgroundColor: COLORS.navy, borderColor: COLORS.navy },
  chipText: { color: COLORS.navy },
  chipTextSelected: { color: '#fff' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  card: {
    width: '48%',
    backgroundColor: COLORS.cream2,
    borderWidth: 1,
    borderColor: COLORS.line,
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
  },
  cardName: { fontSize: 15, fontWeight: '700', color: COLORS.navy, marginTop: 8 },
  cardDesc: { fontSize: 12, color: COLORS.muted, marginTop: 2 },
  cardPrice: { fontSize: 15, fontWeight: '700', color: COLORS.gold, marginTop: 6 },
  drinkPhoto: {
    height: 110,
    borderRadius: 8,
    backgroundColor: COLORS.cream2,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  drinkImage: { width: '100%', height: '100%' },
  empty: { textAlign: 'center', color: COLORS.muted, padding: 24 },
  promo: {
    backgroundColor: COLORS.cream2,
    borderWidth: 1,
    borderColor: COLORS.line,
    borderRadius: 12,
    padding: 16,
    marginTop: 12,
  },
  promoTitle: { color: COLORS.navy, fontWeight: '700' },
  promoText: { color: COLORS.muted, marginTop: 4 },
  dbStatus: { textAlign: 'center', color: COLORS.muted, fontSize: 12, marginTop: 10 },
  voucherHint: { textAlign: 'center', color: COLORS.muted, fontSize: 12, marginTop: 4 },
});
