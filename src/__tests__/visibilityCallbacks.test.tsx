import { createRef, StrictMode } from 'react';
import { AccessibilityInfo, Text } from 'react-native';
import { act, render } from '@testing-library/react-native';

import type { AnimationDriver } from '../animation/types';
import { rnAnimatedDriver } from '../animation/rnAnimatedDriver';
import { CircleLayout } from '../CircleLayout';
import { resetReduceMotionCache } from '../hooks/useReduceMotion';
import {
  AnimationCombinationType,
  AnimationType,
  type AnimationProps,
  type CircleLayoutProps,
  type CircleLayoutRef,
} from '../types';

const animationProps: AnimationProps = {
  animationConfigs: { [AnimationType.OPACITY]: { duration: 500 } },
  animationCombinationType: AnimationCombinationType.PARALLEL,
};

const makeItems = (count: number) =>
  Array.from({ length: count }, (_, i) => <Text key={i}>Item {i}</Text>);

/**
 * A driver whose animations finish only when the test says so. It has none of
 * the optional methods, so a replaced animation still calls back later.
 * @returns The driver, what it is running, and ways to finish it.
 */
const manualDriver = () => {
  const running: { complete: () => void; sector: boolean }[] = [];
  // Background sectors are the only JS-driven animations here.
  const sectorAnimations = new WeakSet<object>();
  const required = { ...rnAnimatedDriver };
  delete required.getRestingValue;
  delete required.stopAnimation;
  const driver: typeof rnAnimatedDriver = {
    ...required,
    timing: (value, toValue, config, useNativeDriver) => {
      const animation = required.timing(
        value,
        toValue,
        config,
        useNativeDriver
      );
      if (useNativeDriver === false) sectorAnimations.add(animation);
      return animation;
    },
    parallel: (animations) => {
      const animation = required.parallel(animations);
      if (animations.some((part) => sectorAnimations.has(part))) {
        sectorAnimations.add(animation);
      }
      return animation;
    },
    start: (animation, onComplete) => {
      running.push({
        complete: () => onComplete?.(),
        sector: sectorAnimations.has(animation),
      });
    },
  };
  return {
    driver,
    /** The animations started and not yet finished, oldest first. */
    running,
    /**
     * Finishes the oldest animations.
     * @param count How many, by default all of them.
     */
    finish: async (count = running.length) => {
      await act(() => {
        running.splice(0, count).forEach(({ complete }) => complete());
      });
    },
    /** Finishes every component's animations, leaving the sectors'. */
    finishComponents: async () => {
      await act(() => {
        running
          .filter(({ sector }) => !sector)
          .forEach(({ complete }) => complete());
      });
    },
  };
};

type Props = Partial<CircleLayoutProps<AnimationDriver>> & {
  ref?: React.Ref<CircleLayoutRef>;
};

const setup = async (initial: Props = {}, strict = false) => {
  const onShowEnd = jest.fn();
  const onHideEnd = jest.fn();
  const manual = manualDriver();
  const layout = (props: Props) => {
    const element = (
      <CircleLayout
        components={makeItems(3)}
        radius={100}
        animationProps={animationProps}
        animationDriver={manual.driver as unknown as typeof rnAnimatedDriver}
        onShowEnd={onShowEnd}
        onHideEnd={onHideEnd}
        {...(props as object)}
      />
    );
    return strict ? <StrictMode>{element}</StrictMode> : element;
  };
  const screen = await render(layout(initial));
  await act(async () => {});
  return {
    ...manual,
    onShowEnd,
    onHideEnd,
    unmount: screen.unmount,
    update: async (props: Props) => {
      await act(async () => {
        await screen.rerender(layout(props));
      });
    },
  };
};

describe('onShowEnd and onHideEnd', () => {
  beforeEach(() => {
    resetReduceMotionCache();
    jest
      .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
      .mockResolvedValue(false);
  });
  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('driven by the visible prop', () => {
    it('fires onShowEnd once, after the last component finishes', async () => {
      const t = await setup({ visible: false });
      await t.finish();

      await t.update({ visible: true });
      await t.finish(2);
      expect(t.onShowEnd).not.toHaveBeenCalled();

      await t.finish();
      expect(t.onShowEnd).toHaveBeenCalledTimes(1);
      expect(t.onHideEnd).not.toHaveBeenCalled();
    });

    it('fires onHideEnd once, after the last component finishes', async () => {
      const t = await setup({ visible: true });
      await t.finish();

      await t.update({ visible: false });
      await t.finish(2);
      expect(t.onHideEnd).not.toHaveBeenCalled();

      await t.finish();
      expect(t.onHideEnd).toHaveBeenCalledTimes(1);
    });

    it('does not fire again on a later render', async () => {
      const t = await setup({ visible: true });
      await t.finish();

      await t.update({ visible: true, radius: 120 });
      await t.finish();

      expect(t.onShowEnd).toHaveBeenCalledTimes(1);
    });
  });

  describe('driven by the ref', () => {
    it('fires for showComponents and hideComponents', async () => {
      const ref = createRef<CircleLayoutRef>();
      const t = await setup({ ref });
      await t.finish();

      await act(() => ref.current?.showComponents());
      await t.finish();
      expect(t.onShowEnd).toHaveBeenCalledTimes(1);

      await act(() => ref.current?.hideComponents());
      await t.finish();
      expect(t.onHideEnd).toHaveBeenCalledTimes(1);
    });

    it('does not fire when nothing changes', async () => {
      const ref = createRef<CircleLayoutRef>();
      const t = await setup({ ref });

      await act(() => ref.current?.hideComponents());
      await t.finish();

      expect(t.onHideEnd).not.toHaveBeenCalled();
    });
  });

  describe('first mount', () => {
    it('fires onShowEnd when the layout mounts visible', async () => {
      const t = await setup({ visible: true });
      expect(t.onShowEnd).not.toHaveBeenCalled();

      await t.finish();

      expect(t.onShowEnd).toHaveBeenCalledTimes(1);
    });

    it('does not fire onHideEnd when the layout mounts hidden', async () => {
      const t = await setup({ visible: false });

      await t.finish();

      expect(t.onHideEnd).not.toHaveBeenCalled();
    });

    it('fires once under StrictMode', async () => {
      const t = await setup({ visible: true }, true);

      await t.finish();

      expect(t.onShowEnd).toHaveBeenCalledTimes(1);
    });
  });

  describe('interrupted', () => {
    it('does not fire for the abandoned show', async () => {
      const t = await setup({ visible: false });
      await t.finish();

      await t.update({ visible: true });
      await t.update({ visible: false });
      // The replaced entry animations still call back.
      await t.finish(3);
      expect(t.onShowEnd).not.toHaveBeenCalled();
      expect(t.onHideEnd).not.toHaveBeenCalled();

      await t.finish();
      expect(t.onHideEnd).toHaveBeenCalledTimes(1);
      expect(t.onShowEnd).not.toHaveBeenCalled();
    });

    it('does not fire for the abandoned hide', async () => {
      const t = await setup({ visible: true });
      await t.finish();
      t.onShowEnd.mockClear();

      await t.update({ visible: false });
      await t.update({ visible: true });
      await t.finish();

      expect(t.onHideEnd).not.toHaveBeenCalled();
      expect(t.onShowEnd).toHaveBeenCalledTimes(1);
    });

    it('does not fire when the layout unmounts mid-animation', async () => {
      const t = await setup({ visible: true });
      await t.finish();
      await t.update({ visible: false });

      await act(async () => {
        await t.unmount();
      });
      await t.finish();

      expect(t.onHideEnd).not.toHaveBeenCalled();
    });
  });

  describe('changes during an animation', () => {
    it('stops waiting for removed components', async () => {
      const t = await setup({ visible: false });
      await t.finish();
      await t.update({ visible: true });
      await t.finish(2);

      await t.update({ visible: true, components: makeItems(2) });
      await t.finish();

      expect(t.onShowEnd).toHaveBeenCalledTimes(1);
    });

    it('waits for the background sectors too', async () => {
      const bgConfig = { color: 'red' };
      const t = await setup({ visible: false, bgConfig });
      await t.finish();

      await t.update({ visible: true, bgConfig });
      await t.finishComponents();
      expect(t.onShowEnd).not.toHaveBeenCalled();

      await t.finish();
      expect(t.onShowEnd).toHaveBeenCalledTimes(1);
    });

    it('calls the latest callback', async () => {
      const t = await setup({ visible: true });
      await t.finish();
      await t.update({ visible: false });

      const latest = jest.fn();
      await t.update({ visible: false, onHideEnd: latest });
      await t.finish();

      expect(latest).toHaveBeenCalledTimes(1);
      expect(t.onHideEnd).not.toHaveBeenCalled();
    });
  });

  describe('when animations are skipped', () => {
    it.each([
      ['there are no animationProps', { animationProps: undefined }],
      ['reduceMotion skips them', { reduceMotion: 'always' as const }],
    ])('fires at once when %s', async (_case, props) => {
      const t = await setup({ ...props, visible: true });
      expect(t.onShowEnd).toHaveBeenCalledTimes(1);

      await t.update({ ...props, visible: false });
      expect(t.onHideEnd).toHaveBeenCalledTimes(1);

      await t.update({ ...props, visible: true });
      expect(t.onShowEnd).toHaveBeenCalledTimes(2);
      expect(t.running).toHaveLength(0);
    });
  });

  describe("with Animated's own timings", () => {
    // Native-driven animations end at once under Jest, so use the JS loop.
    const jsDriver: typeof rnAnimatedDriver = {
      ...rnAnimatedDriver,
      timing: (value, toValue, config) =>
        rnAnimatedDriver.timing(value, toValue, config, false),
    };

    beforeEach(() => {
      jest.useFakeTimers();
    });
    afterEach(() => {
      jest.useRealTimers();
    });

    it('fires only for the direction that finishes', async () => {
      const onShowEnd = jest.fn();
      const onHideEnd = jest.fn();
      const layout = (visible: boolean) => (
        <CircleLayout
          components={makeItems(3)}
          radius={100}
          animationProps={{ ...animationProps, animationGap: 50 }}
          animationDriver={jsDriver}
          visible={visible}
          onShowEnd={onShowEnd}
          onHideEnd={onHideEnd}
        />
      );
      const screen = await render(layout(false));
      await act(() => {
        jest.runAllTimers();
      });

      await act(async () => {
        await screen.rerender(layout(true));
      });
      await act(() => {
        jest.advanceTimersByTime(100);
      });
      await act(async () => {
        await screen.rerender(layout(false));
      });
      await act(() => {
        jest.runAllTimers();
      });

      expect(onShowEnd).not.toHaveBeenCalled();
      expect(onHideEnd).toHaveBeenCalledTimes(1);
    });
  });
});
