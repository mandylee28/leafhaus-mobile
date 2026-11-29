// Jest setup — runs once before every test file.
//
// The app stores offline orders in AsyncStorage, which is a native
// (phone-only) module: in Jest there is no phone, so importing it throws
// "NativeModule: AsyncStorage is null". The fix is the one the
// AsyncStorage docs recommend: replace it with the in-memory mock the
// package itself ships. No real storage is touched by the tests.
import mockAsyncStorage from '@react-native-async-storage/async-storage/jest/async-storage-mock';

jest.mock('@react-native-async-storage/async-storage', () => mockAsyncStorage);

// expo-localization is a native (phone-only) module: getLocales reads the
// device language. In Jest there is no device, so the module is replaced
// with a stub. The stub's locale is US English by default; a test can
// change it by setting the __leafhausMockLocales global (a list of
// { languageTag } objects, like the real getLocales returns) before
// rendering — the stub reads the global at call time, so each test can
// pick its own device locale.
jest.mock('expo-localization', () => ({
  getLocales: () =>
    globalThis.__leafhausMockLocales || [
      { languageTag: 'en-US', languageCode: 'en' },
    ],
}));
