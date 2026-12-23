/**
 * Told when a change of visibility has finished, with the new visibility.
 */
export type TransitionEndListener = (visible: boolean) => void;

/**
 * Follows the layout's changes of visibility across every element it
 * animates, and reports each change once: after the last element finishes.
 * A change that a newer one replaces is never reported.
 *
 * An element is busy from {@link start} until {@link end} or {@link leave}.
 * @returns A tracker for one layout.
 */
export function createTransitionTracker() {
  const busy = new Set<unknown>();
  let target: boolean | undefined;
  let pending = false;
  let listener: TransitionEndListener | undefined;

  /**
   * Reports the requested visibility if it is due: not yet reported, no
   * element still animating, and someone listening.
   */
  const flush = () => {
    if (!pending || busy.size > 0 || !listener) return;
    pending = false;
    listener(target!);
  };

  return {
    flush,
    /**
     * Marks an element as animating.
     * @param element The element's identity.
     */
    start: (element: unknown) => {
      busy.add(element);
    },
    /**
     * Marks an element's latest animation as finished.
     * @param element The element's identity.
     */
    end: (element: unknown) => {
      if (busy.delete(element)) flush();
    },
    /**
     * Stops waiting for an element that is gone. Reports nothing by itself,
     * so a layout that is unmounting stays silent; call {@link flush} after.
     * @param element The element's identity.
     */
    leave: (element: unknown) => {
      busy.delete(element);
    },
    /**
     * Records the visibility the layout now asks for. The hidden state a
     * layout starts in is not a change, so it is never reported.
     * @param visible Whether the components should be visible.
     */
    request: (visible: boolean) => {
      if (visible === target) return;
      pending = visible || target !== undefined;
      target = visible;
    },
    /**
     * Sets who is told about finished changes. A change that finishes while
     * nobody listens is kept until the next {@link flush}.
     * @param next The listener.
     * @returns A function that removes the listener.
     */
    listen: (next: TransitionEndListener) => {
      listener = next;
      return () => {
        listener = undefined;
      };
    },
  };
}

export type TransitionTracker = ReturnType<typeof createTransitionTracker>;
