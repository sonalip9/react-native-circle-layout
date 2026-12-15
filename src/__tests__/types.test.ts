import { Animated } from 'react-native';

import {
  AnimationCombinationType,
  AnimationType,
  type AnimationProps,
  type BgConfig,
  type ResolvedBgConfig,
} from '../index';
import { asAnimatedProp } from '../animation/animatedProp';

type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false;
const assertType = <T extends true>(): T | undefined => undefined;

describe('public types', () => {
  it('exports AnimationProps for typing animation settings', () => {
    const props: AnimationProps = {
      animationConfigs: { [AnimationType.OPACITY]: { duration: 200 } },
      animationCombinationType: AnimationCombinationType.PARALLEL,
    };

    expect(props.animationConfigs[AnimationType.OPACITY]).toEqual({
      duration: 200,
    });
  });

  it('gives ResolvedBgConfig the same keys as BgConfig', () => {
    assertType<Equal<keyof ResolvedBgConfig, keyof BgConfig>>();
    expect(true).toBe(true);
  });

  it('resolves per-sector values to a single value', () => {
    assertType<Equal<ResolvedBgConfig['color'], string | undefined>>();
    assertType<Equal<ResolvedBgConfig['strokeWidth'], number | undefined>>();
    assertType<
      Equal<ResolvedBgConfig['onSectorPress'], BgConfig['onSectorPress']>
    >();
    expect(true).toBe(true);
  });
});

describe('asAnimatedProp', () => {
  it('passes an animated node through unchanged', () => {
    const node = new Animated.Value(1);
    expect(asAnimatedProp<number>(node)).toBe(node);
  });

  it('passes a plain value through unchanged', () => {
    expect(asAnimatedProp('M 0 0')).toBe('M 0 0');
  });
});
