import { useCallback, useState } from 'react';

import { mergePresence } from '../utils/presence';

/**
 * Keeps removed items rendered while they animate out.
 * @param items The current items, in order. Pass the same array until they
 * change.
 * @param retain Whether removed items stay.
 * @returns What to render, and a way to drop an item whose exit has finished.
 */
export function usePresence<T>(
  items: readonly { id: string; value: T }[],
  retain: boolean
) {
  const [state, setState] = useState(() => ({
    items,
    retain,
    entries: mergePresence([], items, retain),
  }));

  // Updated while rendering, so a removed item is never unmounted and mounted
  // again.
  let { entries } = state;
  if (state.items !== items || state.retain !== retain) {
    entries = mergePresence(entries, items, retain);
    setState({ items, retain, entries });
  }

  const remove = useCallback((id: string) => {
    setState((previous) => ({
      ...previous,
      entries: previous.entries.filter(
        (entry) => entry.id !== id || !entry.exiting
      ),
    }));
  }, []);

  return { entries, remove };
}
