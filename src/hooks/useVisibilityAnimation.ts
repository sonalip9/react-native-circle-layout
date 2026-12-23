import { use, useLayoutEffect, useState } from 'react';

import { TransitionContext } from '../TransitionContext';
import { VisibilityContext } from '../VisibilityContext';

import { useCombinedAnimation } from './useCombinedAnimation';

/**
 * Runs an element's entry or exit animation whenever the layout's visibility
 * changes, or the element is added to or removed from the layout, so each
 * element doesn't wire that up itself. Tells the layout's transition tracker
 * when a change of visibility starts and finishes.
 * @param props The same props as {@link useCombinedAnimation}.
 * @param item The element's own place in the layout.
 * @param item.id The id passed to `onExited`.
 * @param item.exiting Whether the element has been removed.
 * @param item.turn Its place among the elements added or removed together.
 * @param item.inPlace Whether it is added and removed where it sits, without
 * the CIRCULAR animation.
 * @param item.onExited Called once a removed element has animated out.
 * @returns The animated values and whether the element is visible.
 */
export const useVisibilityAnimation = (
  props: Parameters<typeof useCombinedAnimation>[0],
  {
    id,
    exiting = false,
    turn,
    inPlace = false,
    onExited,
  }: {
    id?: string | undefined;
    exiting?: boolean | undefined;
    turn?: number | undefined;
    inPlace?: boolean;
    onExited?: ((id: string) => void) | undefined;
  } = {}
) => {
  const layoutVisible = use(VisibilityContext);
  const isVisible = layoutVisible && !exiting;
  const layoutTracker = use(TransitionContext);
  // A removed element leaving is not a change of the layout's visibility.
  const tracker = exiting ? null : layoutTracker;
  const { showComponent, hideComponent, ...values } =
    useCombinedAnimation(props);
  // This element's identity in the tracker.
  const [element] = useState(() => ({}));

  // An element added later moves on its own until the layout is next shown or
  // hidden.
  const [mountedVisible] = useState(layoutVisible);
  const [toggled, setToggled] = useState(false);
  if (!toggled && layoutVisible !== mountedVisible) setToggled(true);
  const ownTurn = exiting || !toggled ? turn : undefined;

  useLayoutEffect(() => () => tracker?.leave(element), [element, tracker]);

  useLayoutEffect(() => {
    tracker?.start(element);
    const end = () => {
      tracker?.end(element);
      if (exiting && id !== undefined) onExited?.(id);
    };
    const own = ownTurn === undefined ? undefined : { turn: ownTurn, inPlace };
    if (isVisible) {
      showComponent(end, own);
    } else {
      hideComponent(end, own);
    }
  }, [
    element,
    exiting,
    hideComponent,
    id,
    inPlace,
    isVisible,
    onExited,
    ownTurn,
    showComponent,
    tracker,
  ]);

  return { ...values, isVisible };
};
