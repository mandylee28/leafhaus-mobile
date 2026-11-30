// Leafhaus — built-in menu data.
// Used as the fallback when Supabase is not configured, and while the
// database lists are loading. Matches the seed data in supabase-schema.sql.

export const STORES = [
  'Leafhaus MY Horizon Mall',
  'Leafhaus MY Eco Botanic',
  'Leafhaus MY Aeon Bukit Indah',
];

// Markets (countries) the app serves. Only Malaysia has stores so far;
// Singapore is listed as coming soon.
export const MARKETS = [
  { id: 'MY', name: 'Malaysia', flag: '🇲🇾', comingSoon: false, stores: STORES },
  { id: 'SG', name: 'Singapore', flag: '🇸🇬', comingSoon: true, stores: [] },
];

export const DEFAULT_MARKET_ID = 'MY';
export const MARKET_STORAGE_KEY = 'leafhaus_market_v1';

export const CATEGORIES = ['All', 'Milk Tea', 'Pure Tea', 'Fruit Tea', 'Matcha'];

export const VOUCHERS = {
  WELCOME50: 0.5,
  TEA20: 0.2,
  LEAF10: 0.1,
};

export const DRINKS = [
  { id: 1, name: 'Jasmine Matcha Pure Tea', price: 11.9, category: 'Matcha',
    desc: 'Jasmine green tea with matcha', color: '#7a9b57', bg: '#f3ecdc',
    names: { en: 'Jasmine Matcha Pure Tea', 'zh-CN': '茉莉抹茶纯茶', 'zh-TW': '茉莉抹茶純茶', ms: 'Teh Tulen Matcha Melati' },
    descs: { en: 'Jasmine green tea with matcha', 'zh-CN': '茉莉绿茶加抹茶', 'zh-TW': '茉莉綠茶加抹茶', ms: 'Teh hijau melati dengan matcha' },
    image: require('../assets/drinks/drink-1-jasmine-matcha.png') },
  { id: 2, name: 'Jasmine Green Milk Tea', price: 12.9, category: 'Milk Tea',
    desc: 'Jasmine green tea, fresh milk', color: '#b9c98a', bg: '#f3ecdc',
    names: { en: 'Jasmine Green Milk Tea', 'zh-CN': '茉莉绿奶茶', 'zh-TW': '茉莉綠奶茶', ms: 'Teh Susu Hijau Melati' },
    descs: { en: 'Jasmine green tea, fresh milk', 'zh-CN': '茉莉绿茶，新鲜牛奶', 'zh-TW': '茉莉綠茶，新鮮牛奶', ms: 'Teh hijau melati, susu segar' },
    image: require('../assets/drinks/drink-2-jasmine-milk-tea.png') },
  { id: 3, name: 'Brown Sugar Pearl Milk Tea', price: 13.9, category: 'Milk Tea',
    desc: 'Brown sugar pearls, milk tea', color: '#8a5a33', bg: '#f3ecdc',
    names: { en: 'Brown Sugar Pearl Milk Tea', 'zh-CN': '黑糖珍珠奶茶', 'zh-TW': '黑糖珍珠奶茶', ms: 'Teh Susu Mutiara Gula Perang' },
    descs: { en: 'Brown sugar pearls, milk tea', 'zh-CN': '黑糖珍珠，奶茶', 'zh-TW': '黑糖珍珠，奶茶', ms: 'Mutiara gula perang, teh susu' },
    image: require('../assets/drinks/drink-3-brown-sugar-pearl.png') },
  { id: 4, name: 'White Peach Oolong Tea', price: 12.9, category: 'Fruit Tea',
    desc: 'White peach, roasted oolong', color: '#e8a0a8', bg: '#f3ecdc',
    names: { en: 'White Peach Oolong Tea', 'zh-CN': '白桃乌龙茶', 'zh-TW': '白桃烏龍茶', ms: 'Teh Oolong Pic Putih' },
    descs: { en: 'White peach, roasted oolong', 'zh-CN': '白桃，焙炒乌龙', 'zh-TW': '白桃，焙炒烏龍', ms: 'Pic putih, oolong panggang' },
    image: require('../assets/drinks/drink-4-white-peach-oolong.png') },
  { id: 5, name: 'Mango Green Tea', price: 11.9, category: 'Fruit Tea',
    desc: 'Fresh mango, jasmine green tea', color: '#f0a832', bg: '#f3ecdc',
    names: { en: 'Mango Green Tea', 'zh-CN': '芒果绿茶', 'zh-TW': '芒果綠茶', ms: 'Teh Hijau Mangga' },
    descs: { en: 'Fresh mango, jasmine green tea', 'zh-CN': '新鲜芒果，茉莉绿茶', 'zh-TW': '新鮮芒果，茉莉綠茶', ms: 'Mangga segar, teh hijau melati' },
    image: require('../assets/drinks/drink-5-mango-green-tea.png') },
  { id: 6, name: 'Roasted Oolong Milk Tea', price: 12.9, category: 'Milk Tea',
    desc: 'Roasted oolong, fresh milk', color: '#a97c2f', bg: '#f3ecdc',
    names: { en: 'Roasted Oolong Milk Tea', 'zh-CN': '焙炒乌龙奶茶', 'zh-TW': '焙炒烏龍奶茶', ms: 'Teh Susu Oolong Panggang' },
    descs: { en: 'Roasted oolong, fresh milk', 'zh-CN': '焙炒乌龙，新鲜牛奶', 'zh-TW': '焙炒烏龍，新鮮牛奶', ms: 'Oolong panggang, susu segar' },
    image: require('../assets/drinks/drink-6-roasted-oolong.png') },
  { id: 7, name: 'Lemon Honey Black Tea', price: 10.9, category: 'Pure Tea',
    desc: 'Lemon, honey, black tea', color: '#d9b23a', bg: '#f3ecdc',
    names: { en: 'Lemon Honey Black Tea', 'zh-CN': '柠檬蜂蜜红茶', 'zh-TW': '檸檬蜂蜜紅茶', ms: 'Teh Hitam Lemon Madu' },
    descs: { en: 'Lemon, honey, black tea', 'zh-CN': '柠檬，蜂蜜，红茶', 'zh-TW': '檸檬，蜂蜜，紅茶', ms: 'Lemon, madu, teh hitam' },
    image: require('../assets/drinks/drink-7-lemon-honey.png') },
];

// A drink with its name and description in the given language. The
// English name/desc stay on the drink as the canonical values (the cart
// and the order history store them). A drink without translations of its
// own — one loaded from the database, for example — is matched back to
// the built-in drink by its English name, so it still shows in the
// current language. A name that matches nothing is shown as stored.
export function localizeDrink(drink, lang) {
  if (!drink) return drink;
  const source =
    drink.names || drink.descs
      ? drink
      : DRINKS.find((d) => d.name === drink.name) || drink;
  return {
    ...drink,
    name: (source.names && source.names[lang]) || drink.name,
    desc: (source.descs && source.descs[lang]) || drink.desc,
  };
}

// The order history stores the English drink name only, so an old order
// cannot be looked up by id — match it back to the built-in drink by
// its English name and show the name in the current language instead.
// A name that matches no built-in drink (a database drink, or a drink
// that no longer exists) is shown as stored.
export function localizeItemName(name, lang) {
  const drink = DRINKS.find((d) => d.name === name);
  return drink ? localizeDrink(drink, lang).name : name;
}

export const STATUS_STEPS = ['Ordered', 'Preparing', 'Collection', 'Completed'];
export const LEAVES_PER_ORDER = 15;
export const STORAGE_KEY = 'leafhaus_orders_v1';

export function money(n) {
  return 'RM ' + Number(n).toFixed(2);
}

export function formatTime(value) {
  const d = new Date(value);
  const pad = (x) => String(x).padStart(2, '0');
  return (
    pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear() +
    ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds())
  );
}
