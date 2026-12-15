import { act, renderHook } from '@testing-library/react-native';
import { createRef } from 'react';

import { useImperativeVisibility } from '../../hooks/useImperativeVisibility';
import type { CircleLayoutRef } from '../../types';

describe('useImperativeVisibility', () => {
  it('starts hidden and follows showComponents and hideComponents', async () => {
    const ref = createRef<CircleLayoutRef>();
    const { result } = await renderHook(() =>
      useImperativeVisibility(undefined, ref)
    );

    expect(result.current).toBe(false);

    await act(() => ref.current!.showComponents());
    expect(result.current).toBe(true);

    await act(() => ref.current!.hideComponents());
    expect(result.current).toBe(false);
  });

  it('follows the visible prop and ignores the ref while it is set', async () => {
    const ref = createRef<CircleLayoutRef>();
    const { result } = await renderHook(() =>
      useImperativeVisibility(true, ref)
    );

    expect(result.current).toBe(true);

    await act(() => ref.current!.hideComponents());
    expect(result.current).toBe(true);
  });
});
