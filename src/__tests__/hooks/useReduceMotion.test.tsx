import { AccessibilityInfo } from 'react-native';
import { act, renderHook } from '@testing-library/react-native';

import {
  resetReduceMotionCache,
  useReduceMotion,
} from '../../hooks/useReduceMotion';

type Listener = (enabled: boolean) => void;

/**
 * Stands in for the device setting: `isReduceMotionEnabled` answers with
 * `enabled`, and `change` fires `reduceMotionChanged` to every listener.
 * @param enabled The setting the device reports at first.
 * @returns A way to change the setting and the spy on `remove`.
 */
const mockDeviceSetting = (enabled: boolean) => {
  const listeners = new Set<Listener>();
  const remove = jest.fn();
  jest
    .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
    .mockClear()
    .mockResolvedValue(enabled);
  jest
    .spyOn(AccessibilityInfo, 'addEventListener')
    .mockClear()
    .mockImplementation((_event, handler) => {
      const listener = handler as Listener;
      listeners.add(listener);
      return {
        remove: () => {
          remove();
          listeners.delete(listener);
        },
      } as ReturnType<typeof AccessibilityInfo.addEventListener>;
    });
  return {
    change: (next: boolean) => listeners.forEach((listener) => listener(next)),
    remove,
  };
};

describe('useReduceMotion', () => {
  beforeEach(() => resetReduceMotionCache());
  afterEach(() => jest.restoreAllMocks());

  it('follows the device setting by default', async () => {
    mockDeviceSetting(true);

    const { result } = await renderHook(() => useReduceMotion());

    expect(result.current).toBe(true);
  });

  it('updates when the device setting changes', async () => {
    const device = mockDeviceSetting(false);
    const { result } = await renderHook(() => useReduceMotion('system'));
    expect(result.current).toBe(false);

    await act(() => device.change(true));

    expect(result.current).toBe(true);
  });

  it('stops listening when it unmounts', async () => {
    const device = mockDeviceSetting(false);
    const { unmount } = await renderHook(() => useReduceMotion());

    await unmount();

    expect(device.remove).toHaveBeenCalledTimes(1);
  });

  it('knows the setting on the first render of a later layout', async () => {
    mockDeviceSetting(true);
    await renderHook(() => useReduceMotion());

    const firstRenders: boolean[] = [];
    await renderHook(() => {
      const reduceMotion = useReduceMotion();
      firstRenders.push(reduceMotion);
      return reduceMotion;
    });

    expect(firstRenders[0]).toBe(true);
  });

  it("skips animations with 'always' even when the device allows motion", async () => {
    mockDeviceSetting(false);

    const { result } = await renderHook(() => useReduceMotion('always'));

    expect(result.current).toBe(true);
  });

  it("plays animations with 'never' and doesn't ask the device", async () => {
    mockDeviceSetting(true);

    const { result } = await renderHook(() => useReduceMotion('never'));

    expect(result.current).toBe(false);
    expect(AccessibilityInfo.isReduceMotionEnabled).not.toHaveBeenCalled();
  });

  it('keeps animations on when the device setting cannot be read', async () => {
    jest
      .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
      .mockRejectedValue(new Error('unsupported'));

    const { result } = await renderHook(() => useReduceMotion());

    expect(result.current).toBe(false);
  });
});
