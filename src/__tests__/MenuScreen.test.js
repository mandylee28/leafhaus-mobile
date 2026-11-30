// Component tests for the menu screen (src/screens/MenuScreen.js):
// the 7-drink menu, search, category chips, the Singapore menu, and the
// coming-soon state for a market with no stores yet.
// The screen reads the cart and the market from context and the menu
// from Supabase when configured, so all three are faked here: the cart
// is empty, the market is Malaysia, and Supabase is replaced with "not
// configured" — exactly the local-mode fallback the app uses without a
// .env, so the built-in menu data is shown and no network is touched.
// Run them with: npm test

import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DRINKS, MARKETS } from '../data';
import { LanguageProvider, LANGUAGE_STORAGE_KEY } from '../i18n';

const mockNavigate = jest.fn();
const mockSetStore = jest.fn();
const mockSetMarket = jest.fn();

// The cart contents and the picked store for the current test.
let mockCart = [];
let mockStore = null;

// The market for the current test: Malaysia unless a test switches it.
let mockMarket = MARKETS[0];

// Fake navigation: the screen only navigates to Customise now — the
// order history and the cart live on the bottom tabs.
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ navigate: mockNavigate, goBack: jest.fn() }),
}));

// Fake cart: the screen reads cart/store and calls setStore.
jest.mock('../cart', () => ({
  useCart: () => ({ cart: mockCart, store: mockStore, setStore: mockSetStore }),
}));

// Fake market: the screen reads the market and calls setMarket.
jest.mock('../market', () => ({
  useMarket: () => ({ market: mockMarket, setMarket: mockSetMarket }),
}));

// Fake Supabase as "not configured" by default, like the app without a
// .env. The mock module object is grabbed below so a test can flip it
// to "configured" with a fake client before render.
jest.mock('../supabase', () => ({
  supabase: null,
  isSupabaseConfigured: false,
}));

import MenuScreen from '../screens/MenuScreen';

// The mocked Supabase module: tests mutate its two fields to switch the
// screen between local mode and a fake configured client.
const mockSupabase = jest.requireMock('../supabase');

beforeEach(async () => {
  mockNavigate.mockClear();
  mockSetStore.mockClear();
  mockSetMarket.mockClear();
  mockCart = [];
  mockStore = null;
  mockMarket = MARKETS[0];
  mockSupabase.isSupabaseConfigured = false;
  mockSupabase.supabase = null;
  // The language provider reads the saved language on mount, so a
  // choice saved by an earlier test must not leak into the next one.
  await AsyncStorage.clear();
});

describe('MenuScreen', () => {
  // The full menu is shown: all 7 drinks by name.
  test('renders all 7 drink names', () => {
    render(<MenuScreen />);
    DRINKS.forEach((drink) => {
      expect(screen.getByText(drink.name)).toBeOnTheScreen();
    });
  });

  // Every drink card shows its photo.
  test('each drink shows its photo', () => {
    render(<MenuScreen />);
    DRINKS.forEach((drink) => {
      expect(screen.getByTestId(`drink-photo-${drink.id}`)).toBeOnTheScreen();
    });
  });

  // The top bar has the Leafhaus brand and the search box.
  test('renders the brand and the search box', () => {
    render(<MenuScreen />);
    expect(screen.getByText(/Leafhaus/)).toBeOnTheScreen();
    expect(screen.getByPlaceholderText('Search drinks…')).toBeOnTheScreen();
  });

  // The category chips are shown: All plus one per category.
  test('renders the category chips', () => {
    render(<MenuScreen />);
    ['All', 'Milk Tea', 'Pure Tea', 'Fruit Tea', 'Matcha'].forEach((c) => {
      expect(screen.getByText(c)).toBeOnTheScreen();
    });
  });

  // Without a .env the screen says so — it runs in local mode.
  test('shows the local-mode database status', () => {
    render(<MenuScreen />);
    expect(screen.getByText(/Local mode/)).toBeOnTheScreen();
  });

  // Typing in the search box filters the menu down to matching drinks.
  test('search filters the menu', () => {
    render(<MenuScreen />);
    fireEvent.changeText(screen.getByPlaceholderText('Search drinks…'), 'Mango');
    expect(screen.getByText('Mango Green Tea')).toBeOnTheScreen();
    expect(screen.queryByText('Jasmine Matcha Pure Tea')).toBeNull();
  });

  // A search with no match shows the empty message instead of the menu.
  test('a search with no match shows the empty message', () => {
    render(<MenuScreen />);
    fireEvent.changeText(screen.getByPlaceholderText('Search drinks…'), 'zzz');
    expect(screen.getByText('No drinks match your search.')).toBeOnTheScreen();
    expect(screen.queryByText('Mango Green Tea')).toBeNull();
  });

  // Tapping a drink card opens the Customise screen for that drink.
  test('tapping a drink opens Customise with that drink', () => {
    render(<MenuScreen />);
    fireEvent.press(screen.getByText('Mango Green Tea'));
    expect(mockNavigate).toHaveBeenCalledWith(
      'Customise',
      expect.objectContaining({ drink: expect.objectContaining({ id: 5 }) })
    );
  });

  // Tapping a category chip filters the menu to that category.
  test('tapping a category chip filters the menu', () => {
    render(<MenuScreen />);
    fireEvent.press(screen.getByText('Matcha'));
    expect(screen.getByText('Jasmine Matcha Pure Tea')).toBeOnTheScreen();
    expect(screen.queryByText('Mango Green Tea')).toBeNull();
    expect(screen.queryByText('Jasmine Green Milk Tea')).toBeNull();
  });

  // The search also matches the drink description, not just the name.
  test('search matches the drink description', () => {
    render(<MenuScreen />);
    fireEvent.changeText(screen.getByPlaceholderText('Search drinks…'), 'pearls');
    expect(screen.getByText('Brown Sugar Pearl Milk Tea')).toBeOnTheScreen();
    expect(screen.queryByText('Mango Green Tea')).toBeNull();
  });

  // Tapping a store chip asks the cart to switch the store.
  test('tapping a store chip switches the store', () => {
    render(<MenuScreen />);
    // The store-sync effect picks the first store on mount — clear that
    // call so only the tap is counted below.
    mockSetStore.mockClear();
    fireEvent.press(screen.getByText('Eco Botanic'));
    expect(mockSetStore).toHaveBeenCalledTimes(1);
    expect(mockSetStore).toHaveBeenCalledWith('Leafhaus MY Eco Botanic');
  });

  // The picked store's chip shows as selected.
  test('the picked store chip shows as selected', () => {
    mockStore = 'Leafhaus MY Horizon Mall';
    render(<MenuScreen />);
    const chip = screen.getByText('Horizon Mall').parent;
    expect(chip.props.style[1]).toBeTruthy();
  });

  // The top bar is just the brand now — My Orders and the Cart live on
  // the bottom tabs, so they are not on this screen any more.
  test('the top bar has no My Orders or Cart button', () => {
    render(<MenuScreen />);
    expect(screen.queryByText('My Orders')).toBeNull();
    expect(screen.queryByText('Cart')).toBeNull();
  });

  // A market with no stores yet: the menu is replaced by a coming-soon
  // card instead of the drink list.
  test('a coming-soon market shows the card instead of the menu', () => {
    mockMarket = { ...MARKETS[1], comingSoon: true };
    render(<MenuScreen />);
    expect(screen.getByText(/Singapore — Coming soon/)).toBeOnTheScreen();
    expect(screen.queryByText('Jasmine Matcha Pure Tea')).toBeNull();
    expect(screen.queryByPlaceholderText('Search drinks…')).toBeNull();
  });

  // The coming-soon card offers a way back to the Malaysia menu.
  test('the coming-soon card switches back to Malaysia', () => {
    mockMarket = { ...MARKETS[1], comingSoon: true };
    render(<MenuScreen />);
    fireEvent.press(screen.getByText('Browse Malaysia stores'));
    expect(mockSetMarket).toHaveBeenCalledTimes(1);
    expect(mockSetMarket).toHaveBeenCalledWith('MY');
  });

  // A market with no stores at all shows the coming-soon card and picks
  // no store.
  test('a market with no stores shows the card and picks no store', () => {
    mockMarket = { id: 'XX', name: 'Testland', flag: '🏳️', comingSoon: true, stores: [], currency: 'RM' };
    render(<MenuScreen />);
    expect(screen.getByText('Browse Malaysia stores')).toBeOnTheScreen();
    expect(screen.queryByText('Jasmine Matcha Pure Tea')).toBeNull();
    expect(mockSetStore).not.toHaveBeenCalled();
  });
});

// The menu in another language: with Malay saved on the device, the
// drink names, the search box and the category chips show in Malay.
// The screen is rendered inside the real LanguageProvider, so the
// language is the real one, not a fake.
describe('MenuScreen in Malay', () => {
  test('a saved Malay choice shows the menu in Malay', async () => {
    await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, 'ms');
    render(
      <LanguageProvider>
        <MenuScreen />
      </LanguageProvider>
    );
    expect(await screen.findByText('Teh Tulen Matcha Melati')).toBeOnTheScreen();
    expect(screen.getByText('Teh Hijau Mangga')).toBeOnTheScreen();
    expect(screen.getByPlaceholderText('Cari minuman…')).toBeOnTheScreen();
    expect(screen.getByText('Semua')).toBeOnTheScreen();
  });
});

// The Singapore menu: JEM is the store, the prices are in SGD, and
// there is no coming-soon card any more.
describe('MenuScreen in Singapore', () => {
  beforeEach(() => {
    mockMarket = MARKETS[1];
  });

  // The JEM store chip is shown, and the Malaysia stores are not.
  test('shows the JEM store chip', () => {
    render(<MenuScreen />);
    expect(screen.getByText('JEM')).toBeOnTheScreen();
    expect(screen.queryByText('Horizon Mall')).toBeNull();
  });

  // The drink prices are in SGD: three drinks at S$ 4.90, three at
  // S$ 6.90, one at S$ 4.50 — and no RM price anywhere.
  test('shows the drink prices in SGD', () => {
    render(<MenuScreen />);
    expect(screen.getAllByText('S$ 4.90')).toHaveLength(3);
    expect(screen.getAllByText('S$ 6.90')).toHaveLength(3);
    expect(screen.getAllByText('S$ 4.50')).toHaveLength(1);
    expect(screen.queryByText('RM 11.90')).toBeNull();
  });

  // Switching markets moves the picked store to the new market's first
  // store, so an order never goes to a store in the other market.
  test('switching markets moves the picked store to JEM', () => {
    mockMarket = MARKETS[0];
    mockStore = 'Leafhaus MY Horizon Mall';
    const { rerender } = render(<MenuScreen />);
    expect(mockSetStore).not.toHaveBeenCalled();
    mockMarket = MARKETS[1];
    rerender(<MenuScreen />);
    expect(mockSetStore).toHaveBeenCalledWith('Leafhaus SG JEM');
  });
});

// The menu with Supabase configured: the screen loads the stores, drinks
// and vouchers from the database instead of the built-in lists.
describe('MenuScreen with Supabase configured', () => {
  // A fake Supabase client: each table answers with fixed rows, and the
  // query chain (from → select → order) resolves like the real one.
  function makeChain(result) {
    const p = Promise.resolve(result);
    p.order = () => Promise.resolve(result);
    return p;
  }

  // Database rows: one store, three drinks (one with full details, one
  // with none, so the fallbacks are used, and one whose id matches a
  // built-in drink, so it reuses that drink's photo), one voucher.
  const dbRows = {
    stores: { error: null, data: [{ name: 'Leafhaus MY Test Store' }] },
    drinks: {
      error: null,
      data: [
        { id: 101, name: 'DB Test Tea', price: 12.5, category: 'Pure Tea', description: 'From the database', color: '#123456', bg: '#f0f0f0' },
        { id: 102, name: 'DB Plain Tea', price: 9.9, category: 'Pure Tea' },
        { id: 3, name: 'DB Pearl Tea', price: 13.9, category: 'Milk Tea', description: 'From the database too', color: '#654321', bg: '#f0e0d0' },
      ],
    },
    vouchers: { error: null, data: [{ code: 'DB50', discount_rate: 0.5 }] },
  };

  beforeEach(() => {
    mockSupabase.isSupabaseConfigured = true;
    mockSupabase.supabase = {
      from: jest.fn((table) => ({ select: () => makeChain(dbRows[table]) })),
    };
  });

  // The database lists replace the built-in ones: its drinks, store and
  // voucher are shown, and the built-in drinks are gone.
  test('loads the menu, stores and vouchers from the database', async () => {
    render(<MenuScreen />);
    await screen.findByText('Connected to the Supabase database.');
    await screen.findByText('DB Test Tea');
    expect(screen.getByText('DB Plain Tea')).toBeOnTheScreen();
    expect(screen.getByText('RM 12.50')).toBeOnTheScreen();
    expect(screen.getByText('Test Store')).toBeOnTheScreen();
    // The built-in stores stay too: the database stores are added to
    // them, not a replacement.
    expect(screen.getByText('Horizon Mall')).toBeOnTheScreen();
    expect(screen.getByText('Vouchers: DB50')).toBeOnTheScreen();
    expect(screen.queryByText('Jasmine Matcha Pure Tea')).toBeNull();
    // A database drink with no built-in match has no photo; one whose id
    // matches a built-in drink reuses that drink's photo.
    expect(screen.queryByTestId('drink-photo-101')).toBeNull();
    expect(screen.queryByTestId('drink-photo-102')).toBeNull();
    expect(screen.getByTestId('drink-photo-3')).toBeOnTheScreen();
  });

  // Database drinks are matched back to the built-in drink by their
  // English name, so the menu still shows in the current language when
  // it loads from the database — a name that matches nothing stays in
  // English. (This is the bug where the menu stayed in English even
  // though the rest of the app was in Chinese.)
  test('database drinks show in the current language', async () => {
    await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, 'zh-CN');
    mockSupabase.supabase = {
      from: jest.fn((table) => ({
        select: () => makeChain(
          table === 'drinks'
            ? { error: null, data: [
                { id: 1, name: 'Jasmine Matcha Pure Tea', price: 11.9, category: 'Matcha', description: 'Jasmine green tea with matcha' },
                { id: 101, name: 'DB Test Tea', price: 12.5, category: 'Pure Tea', description: 'From the database' },
              ] }
            : dbRows[table]
        ),
      })),
    };
    render(
      <LanguageProvider>
        <MenuScreen />
      </LanguageProvider>
    );
    expect(await screen.findByText('茉莉抹茶纯茶')).toBeOnTheScreen();
    expect(screen.getByText('茉莉绿茶加抹茶')).toBeOnTheScreen();
    expect(screen.getByText('DB Test Tea')).toBeOnTheScreen();
    expect(screen.queryByText('Jasmine Matcha Pure Tea')).toBeNull();
  });

  // Database drinks carry their SGD price: with the migration run, the
  // menu shows the database price_sgd in Singapore. (The test price
  // S$ 5.50 differs from the built-in S$ 4.90, so it proves the database
  // value is the one shown.)
  test('database drinks show their price_sgd in Singapore', async () => {
    mockMarket = MARKETS[1];
    mockSupabase.supabase = {
      from: jest.fn((table) => ({
        select: () => makeChain(
          table === 'drinks'
            ? { error: null, data: [
                { id: 1, name: 'Jasmine Matcha Pure Tea', price: 11.9, price_sgd: 5.5, category: 'Matcha', description: 'Jasmine green tea with matcha' },
              ] }
            : dbRows[table]
        ),
      })),
    };
    render(<MenuScreen />);
    // The database replaces the built-in menu: only its one drink stays.
    // Assert on a boolean, not on the node itself: expect(node).toBeNull()
    // serialises the whole fibre tree into the failure message, and
    // waitFor retrying that every 50 ms starves the event loop, so the
    // database load the test waits for can never finish.
    await waitFor(() => {
      expect(screen.queryByText('Mango Green Tea') === null).toBe(true);
    });
    expect(screen.getByText('S$ 5.50')).toBeOnTheScreen();
    expect(screen.queryByText('RM 11.90')).toBeNull();
  });

  // Before the migration runs, the database has no price_sgd — the menu
  // falls back to the built-in drink's SGD price.
  test('database drinks without price_sgd fall back to the built-in SGD price', async () => {
    mockMarket = MARKETS[1];
    mockSupabase.supabase = {
      from: jest.fn((table) => ({
        select: () => makeChain(
          table === 'drinks'
            ? { error: null, data: [
                { id: 2, name: 'Jasmine Green Milk Tea', price: 12.9, category: 'Milk Tea', description: 'Jasmine green tea, fresh milk' },
              ] }
            : dbRows[table]
        ),
      })),
    };
    render(<MenuScreen />);
    await waitFor(() => {
      expect(screen.queryByText('Mango Green Tea') === null).toBe(true);
    });
    expect(screen.getByText('S$ 6.90')).toBeOnTheScreen();
  });

  // When the database answers with errors or empty lists, the built-in
  // lists stay in place.
  test('keeps the built-in lists when the database answers with errors', async () => {
    const fakeClient = {
      from: jest.fn((table) => ({
        select: () => makeChain(
          table === 'drinks'
            ? { error: null, data: [] }
            : { error: { message: 'db down' }, data: null }
        ),
      })),
    };
    mockSupabase.supabase = fakeClient;
    render(<MenuScreen />);
    await screen.findByText('Connected to the Supabase database.');
    await waitFor(() => {
      expect(fakeClient.from).toHaveBeenCalledTimes(3);
    });
    expect(screen.getByText('Jasmine Matcha Pure Tea')).toBeOnTheScreen();
    expect(screen.getByText('Horizon Mall')).toBeOnTheScreen();
    expect(screen.getByText('Vouchers: WELCOME50 · TEA20 · LEAF10')).toBeOnTheScreen();
  });
});
