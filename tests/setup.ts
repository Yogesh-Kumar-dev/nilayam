import { vi } from 'vitest';

// Phone-only code that much of the rest leads to.
vi.mock('@/shared/home/device', () => ({
  isWidgetUsed: () => false,
  setShortcuts: async () => {},
  setWidget: async () => {},
}));
