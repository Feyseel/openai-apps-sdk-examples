import '@testing-library/jest-dom';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

// Cleanup after each test
afterEach(() => {
  cleanup();
});

// Mock window.openai global for widget tests
global.window = global.window || ({} as any);
window.openai = {
  theme: 'light',
  displayMode: 'inline',
  maxHeight: 800,
  locale: 'en-US',
  userAgent: {
    platform: 'web',
    isMobile: false,
    isTablet: false,
    isDesktop: true,
  },
  safeArea: {
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  toolInput: {},
  toolOutput: null,
  toolResponseMetadata: null,
  widgetState: null,
  setWidgetState: vi.fn().mockResolvedValue(undefined),
  callTool: vi.fn().mockResolvedValue({ content: [] }),
  sendFollowUpMessage: vi.fn().mockResolvedValue(undefined),
  openExternal: vi.fn(),
  requestDisplayMode: vi.fn().mockResolvedValue({ mode: 'inline' }),
} as any;

// Mock webplus (for fullscreen API)
window.webplus = {
  requestDisplayMode: vi.fn().mockResolvedValue({ mode: 'inline' }),
} as any;

// Mock mapbox-gl for map widget tests
vi.mock('mapbox-gl', () => ({
  default: {
    Map: vi.fn(() => ({
      on: vi.fn(),
      remove: vi.fn(),
      addControl: vi.fn(),
      flyTo: vi.fn(),
      getCanvas: vi.fn(() => ({
        style: {},
      })),
    })),
    NavigationControl: vi.fn(),
    Marker: vi.fn(() => ({
      setLngLat: vi.fn().mockReturnThis(),
      addTo: vi.fn().mockReturnThis(),
      getElement: vi.fn(() => document.createElement('div')),
    })),
  },
}));

// Mock IntersectionObserver
global.IntersectionObserver = class IntersectionObserver {
  constructor() {}
  disconnect() {}
  observe() {}
  takeRecords() {
    return [];
  }
  unobserve() {}
} as any;

// Mock ResizeObserver
global.ResizeObserver = class ResizeObserver {
  constructor() {}
  disconnect() {}
  observe() {}
  unobserve() {}
} as any;

// Suppress console errors in tests (optional - remove if you want to see them)
// vi.spyOn(console, 'error').mockImplementation(() => {});
