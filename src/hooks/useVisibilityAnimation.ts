import { use, useLayoutEffect, useState } from 'react';

import { TransitionContext } from '../TransitionContext';
import { VisibilityContext } from '../VisibilityContext';

import { useCombinedAnimation } from './useCombinedAnimation';

/**
 * Runs an element's entry or exit animation whenever the layout's visibility
 * changes, so each element doesn't wire that up itself, and tells the
 * layout's transition tracker when it starts and finishes.
 * @param props The same props as {@link useCombinedAnimation}.
 * @returns The animated values and whether the layout is visible.
 */
export const useVisibilityAnimation = (
  props: Parameters<typeof useCombinedAnimation>[0]
) => {
  const isVisible = use(VisibilityContext);
  const tracker = use(TransitionContext);
  const { showComponent, hideComponent, ...values } =
    useCombinedAnimation(props);
  // This element's identity in the tracker.
  const [element] = useState(() => ({}));

  useLayoutEffect(() => () => tracker?.leave(element), [element, tracker]);

  useLayoutEffect(() => {
    tracker?.start(element);
    const end = () => tracker?.end(element);
    if (isVisible) {
      showComponent(end);
    } else {
      hideComponent(end);
    }
  }, [element, hideComponent, isVisible, showComponent, tracker]);

  return { ...values, isVisible };
};
