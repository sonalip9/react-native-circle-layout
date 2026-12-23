import React from 'react';

import type { CircleLayoutItem } from './types';

/**
 * Where the surrounding item sits in its circle layout, or `null` for anything
 * that isn't one of the layout's `components`.
 */
export const CircleLayoutItemContext =
  React.createContext<CircleLayoutItem | null>(null);
