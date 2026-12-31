import { create } from 'zustand';

import type { Page } from '@/shared/papers/types';

/** Pages sent from another app, until someone says where they go. Never saved. */
export const useSharedPages = create<{ pages: Page[] }>(() => ({ pages: [] }));
export const clearSharedPages = () => useSharedPages.setState({ pages: [] });
