// Leafhaus — price maths, kept as pure functions (no React, no network).
// The Cart screen uses these, and the unit tests in src/__tests__/
// check them. Keeping the maths here means a test can import it
// directly, without rendering a screen.

import { VOUCHERS, priceForMarket } from './data';

// A Large drink costs 2.00 more than a Regular one, in the market's
// currency (RM 2.00 in Malaysia, S$ 2.00 in Singapore).
export const LARGE_EXTRA = 2;

// The price of one drink in a given size, in the line's market.
// marketId is the cart line's market ('MY' when absent) — Singapore
// lines use the drink's SGD price.
export function unitPrice(drink, size, marketId) {
  return priceForMarket(drink, marketId) + (size === 'Large' ? LARGE_EXTRA : 0);
}

// The discount rate for a voucher code, or null when the code is not valid.
// The code is trimmed and upper-cased first, so "welcome50" and
// "  WELCOME50  " both work — that is the same behaviour as the
// Cart screen's voucher box.
export function voucherRate(code) {
  if (!code) return null;
  const key = String(code).trim().toUpperCase();
  return VOUCHERS[key] ?? null;
}

// Totals for a cart.
// items: cart lines { drinkId, size, qty, marketId } — the same shape the
// cart stores (marketId is 'MY' when absent, so old lines still price in
// RM). drinks: the DRINKS list, so each line can look up its drink price.
// voucherCode: a voucher code string, or null for no voucher.
// Returns { subtotal, discount, total, rate } — all in the cart's market
// currency (every line shares a market in practice).
export function calcTotals(items, drinks, voucherCode) {
  const subtotal = items.reduce((sum, item) => {
    const drink = drinks.find((d) => d.id === item.drinkId);
    if (!drink) return sum; // skip lines whose drink no longer exists
    return sum + unitPrice(drink, item.size, item.marketId) * item.qty;
  }, 0);
  const rate = voucherRate(voucherCode);
  const discount = rate ? subtotal * rate : 0;
  return { subtotal, discount, total: subtotal - discount, rate };
}

