import '@testing-library/jest-dom';
import { vi, expect } from 'vitest';

// Mock Tauri APIs
vi.mock('@tauri-apps/api/core', () => ({
  invoke: vi.fn(),
}));

vi.mock('@tauri-apps/plugin-fs', () => ({
  readTextFile: vi.fn(),
  writeTextFile: vi.fn(),
  exists: vi.fn(),
  mkdir: vi.fn(),
  remove: vi.fn(),
  BaseDirectory: {
    AppData: 'appdata',
    AppConfig: 'appconfig',
    AppCache: 'appcache',
    AppLocalData: 'applocaldata',
    Audio: 'audio',
    Cache: 'cache',
    Config: 'config',
    Data: 'data',
    Desktop: 'desktop',
    Document: 'document',
    Download: 'download',
    Executable: 'executable',
    Font: 'font',
    Home: 'home',
    LocalData: 'localdata',
    Picture: 'picture',
    Public: 'public',
    Runtime: 'runtime',
    Template: 'template',
    Video: 'video',
  },
}));

vi.mock('@tauri-apps/plugin-dialog', () => ({
  open: vi.fn(),
  save: vi.fn(),
  message: vi.fn(),
  ask: vi.fn(),
  confirm: vi.fn(),
}));

vi.mock('@tauri-apps/plugin-notification', () => ({
  sendNotification: vi.fn(),
  requestPermission: vi.fn(),
  isPermissionGranted: vi.fn(),
}));

vi.mock('@tauri-apps/plugin-store', () => ({
  Store: vi.fn().mockImplementation(() => ({
    get: vi.fn(),
    set: vi.fn(),
    delete: vi.fn(),
    save: vi.fn(),
    clear: vi.fn(),
  })),
}));

vi.mock('@tauri-apps/plugin-opener', () => ({
  openPath: vi.fn(),
  openUrl: vi.fn(),
}));

// Mock window.__TAURI__
Object.defineProperty(window, '__TAURI__', {
  value: {},
  writable: true,
});

// Suppress console errors in tests
const originalError = console.error;
console.error = (...args) => {
  if (args[0]?.includes?.('Warning: ReactDOM.render is no longer supported')) return;
  originalError.apply(console, args);
};