import React from 'react';

import type { TransitionTracker } from './utils/transitionTracker';

/**
 * The tracker that each animated element reports its entry and exit
 * animations to. Provided by CircleLayoutContent; `null` for an element
 * rendered on its own.
 */
export const TransitionContext = React.createContext<TransitionTracker | null>(
  null
);
