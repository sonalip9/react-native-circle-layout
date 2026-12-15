import { useImperativeHandle, useState, type Ref } from 'react';

import type { CircleLayoutRef } from '../types';

/**
 * Resolves whether the layout's components are visible. The `visible` prop
 * wins whenever it is set; otherwise the ref's `showComponents` and
 * `hideComponents` decide, starting hidden.
 * @param visible The declarative `visible` prop, if any.
 * @param ref The ref that exposes `showComponents` and `hideComponents`.
 * @returns Whether the components are visible.
 */
export function useImperativeVisibility(
  visible: boolean | undefined,
  ref: Ref<CircleLayoutRef> | undefined
): boolean {
  const [imperativeVisible, setImperativeVisible] = useState(false);

  useImperativeHandle(
    ref,
    () => ({
      hideComponents: () => {
        if (visible !== undefined) return;
        setImperativeVisible(false);
      },
      showComponents: () => {
        if (visible !== undefined) return;
        setImperativeVisible(true);
      },
    }),
    [visible]
  );

  return visible ?? imperativeVisible;
}
