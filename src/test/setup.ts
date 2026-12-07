import '@testing-library/jest-dom';
import { vi, beforeAll, afterAll, beforeEach } from 'vitest';

// Mock IndexedDB for tests
const mockIDB = {
  openDB: vi.fn(),
  deleteDB: vi.fn(),
  wrap: vi.fn(),
  unwrap: vi.fn(),
};

Object.defineProperty(global, 'indexedDB', {
  value: mockIDB,
  writable: true,
});

// Mock URL.createObjectURL/revokeObjectURL
global.URL.createObjectURL = vi.fn(() => 'blob:mock-url');
global.URL.revokeObjectURL = vi.fn();

// Mock navigator.share
Object.defineProperty(global.navigator, 'share', {
  value: vi.fn(() => Promise.resolve()),
  writable: true,
});

Object.defineProperty(global.navigator, 'canShare', {
  value: vi.fn(() => true),
  writable: true,
});

// Mock Worker for tests
class MockWorker {
  url: string;
  onmessage: ((e: MessageEvent) => void) | null = null;
  onerror: ((e: ErrorEvent) => void) | null = null;
  constructor(stringUrl: string | URL) {
    this.url = stringUrl.toString();
  }
  postMessage(msg: any) {
    // Simulate synchronous worker response for tests if needed
    if (this.onmessage) {
      this.onmessage({ data: { success: true, blob: new Blob(['pdf'], { type: 'application/pdf' }) } } as MessageEvent);
    }
  }
  terminate() {}
}
(global as any).Worker = MockWorker as any;

// Suppress console.error in tests unless explicitly needed
const originalError = console.error;
beforeAll(() => {
  console.error = (...args: any[]) => {
    if (args[0]?.includes?.('Warning: ReactDOM.render is no longer supported')) return;
    if (args[0]?.includes?.('act(...)')) return;
    originalError.apply(console, args);
  };
});

afterAll(() => {
  console.error = originalError;
});

// Reset all mocks and set document attributes between tests
beforeEach(() => {
  vi.clearAllMocks();
  document.documentElement.setAttribute('lang', 'pt-BR');
  if (!document.querySelector('meta[name="viewport"]')) {
    const meta = document.createElement('meta');
    meta.name = 'viewport';
    meta.content = 'width=device-width, initial-scale=1.0';
    document.head.appendChild(meta);
  }
});

// Custom matchers
import { expect } from 'vitest';

expect.extend({
  toBeValidDate(received: string) {
    const date = new Date(received);
    const pass = !isNaN(date.getTime());
    return {
      pass,
      message: () => pass
        ? `expected ${received} not to be a valid date`
        : `expected ${received} to be a valid date`,
    };
  },
});

declare module 'vitest' {
  interface Assertion<T = any> {
    toBeValidDate(): T;
  }
}
