import { use, useLayoutEffect } from 'react';

import { VisibilityContext } from '../VisibilityContext';

import { useCombinedAnimation } from './useCombinedAnimation';

/**
 * Runs an element's entry or exit animation whenever the layout's visibility
 * changes, so each element doesn't wire that up itself.
 * @param props The same props as {@link useCombinedAnimation}.
 * @returns The animated values and whether the layout is visible.
 */
export const useVisibilityAnimation = (
  props: Parameters<typeof useCombinedAnimation>[0]
) => {
  const isVisible = use(VisibilityContext);
  const { showComponent, hideComponent, ...values } =
    useCombinedAnimation(props);

  useLayoutEffect(() => {
    if (isVisible) {
      showComponent();
    } else {
      hideComponent();
    }
  }, [hideComponent, isVisible, showComponent]);

  return { ...values, isVisible };
};
