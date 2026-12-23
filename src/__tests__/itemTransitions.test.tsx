import { StrictMode, useEffect, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { act, render } from '@testing-library/react-native';

import { rnAnimatedDriver } from '../animation/rnAnimatedDriver';
import { CircleLayout } from '../CircleLayout';
import {
  AnimationCombinationType,
  AnimationType,
  type AnimationProps,
  type CircleLayoutProps,
} from '../types';

const opacity: AnimationProps = {
  animationConfigs: { [AnimationType.OPACITY]: { duration: 500 } },
  animationCombinationType: AnimationCombinationType.PARALLEL,
};

// Native-driven values don't reach the test renderer, so drive everything
// from JS.
const jsDriver: typeof rnAnimatedDriver = {
  ...rnAnimatedDriver,
  timing: (value, toValue, config) =>
    rnAnimatedDriver.timing(value, toValue, config, false),
};

const log: string[] = [];

/**
 * Remembers the name it was first rendered with, and logs its lifetime.
 * @param props The props.
 * @param props.name The item's name.
 * @returns The item.
 */
function Item({ name }: { name: string }) {
  const [born] = useState(name);
  useEffect(() => {
    log.push(`mount ${born}`);
    return () => {
      log.push(`unmount ${born}`);
    };
  }, [born]);
  return (
    <Text testID={name}>
      {name} holds {born}
    </Text>
  );
}

const keyed = (...names: string[]) =>
  names.map((name) => <Item key={name} name={name} />);

const setup = async (
  initial: Partial<CircleLayoutProps> = {},
  strict = false
) => {
  const onShowEnd = jest.fn();
  const onHideEnd = jest.fn();
  const layout = (props: Partial<CircleLayoutProps>) => {
    const element = (
      <CircleLayout
        components={keyed('a', 'b', 'c')}
        radius={100}
        visible
        reduceMotion="never"
        animationDriver={jsDriver}
        animationProps={opacity}
        onShowEnd={onShowEnd}
        onHideEnd={onHideEnd}
        {...initial}
        {...props}
      />
    );
    return strict ? <StrictMode>{element}</StrictMode> : element;
  };
  const view = await render(layout({}));
  await advance(1000);
  onShowEnd.mockClear();
  log.length = 0;
  return {
    ...view,
    onShowEnd,
    onHideEnd,
    update: (props: Partial<CircleLayoutProps>) => view.rerender(layout(props)),
  };
};

const advance = (ms: number) =>
  act(() => {
    jest.advanceTimersByTime(ms);
  });

const hidden = { includeHiddenElements: true };

type View = Awaited<ReturnType<typeof setup>>;

const textOf = (view: View, name: string) =>
  view.queryByTestId(name, hidden)?.props.children.join('');

/**
 * The animated style of the wrapper around an item.
 * @param view The rendered layout.
 * @param name The item's name.
 * @returns The wrapper's style and accessibility setting.
 */
const wrapperStyle = (view: View, name: string) => {
  let node = view.getByTestId(name, hidden).parent;
  while (node && node.props.importantForAccessibility === undefined) {
    node = node.parent;
  }
  return {
    ...(StyleSheet.flatten(node!.props.style) as {
      opacity: number;
      transform: { translateX?: number; translateY?: number }[];
    }),
    accessibility: node!.props.importantForAccessibility as string,
  };
};

beforeEach(() => {
  jest.useFakeTimers();
  log.length = 0;
});

afterEach(() => {
  jest.useRealTimers();
});

describe('items keep their identity', () => {
  it('keeps every other item when a middle one is removed', async () => {
    const view = await setup({ animationProps: undefined });

    await view.update({ components: keyed('a', 'c') });

    expect(log).toEqual(['unmount b']);
    expect(textOf(view, 'c')).toBe('c holds c');
  });

  it('moves state with its item on reorder', async () => {
    const view = await setup();

    await view.update({ components: keyed('c', 'a', 'b') });

    expect(log).toEqual([]);
    expect(textOf(view, 'a')).toBe('a holds a');
  });

  it('warns about a repeated key and still renders both', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const error = jest.spyOn(console, 'error').mockImplementation(() => {});

    const view = await setup({ components: keyed('a', 'a') });

    expect(view.getAllByTestId('a')).toHaveLength(2);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('the key a'));
    expect(error).not.toHaveBeenCalled();
    warn.mockRestore();
    error.mockRestore();
  });
});

describe.each([false, true])('removed items (StrictMode: %s)', (strict) => {
  it('stay, hidden from touches and screen readers, until faded out', async () => {
    const view = await setup({}, strict);

    await view.update({ components: keyed('a', 'c') });
    await advance(250);

    expect(wrapperStyle(view, 'b').opacity).toBeGreaterThan(0);
    expect(wrapperStyle(view, 'b').opacity).toBeLessThan(1);
    expect(wrapperStyle(view, 'b').accessibility).toBe('no-hide-descendants');
    expect(log.filter((line) => line === 'unmount b').length).toBe(0);

    await advance(500);

    expect(view.queryByTestId('b', hidden)).toBeNull();
  });
});

describe('removed items', () => {
  it('come back with their state if added again in time', async () => {
    const view = await setup();

    await view.update({ components: keyed('a', 'c') });
    await advance(250);
    await view.update({ components: keyed('a', 'b', 'c') });
    await advance(1000);

    expect(log).toEqual([]);
    expect(wrapperStyle(view, 'b').opacity).toBe(1);
    expect(wrapperStyle(view, 'b').accessibility).toBe('auto');
  });

  it('come back without waiting for the items before them', async () => {
    const view = await setup({
      animationProps: {
        ...opacity,
        animationCombinationType: AnimationCombinationType.SEQUENCE,
        animationGap: 1000,
      },
    });
    await advance(5000);

    await view.update({ components: keyed('a', 'b') });
    await advance(250);
    await view.update({ components: keyed('a', 'b', 'c') });
    await advance(600);

    expect(wrapperStyle(view, 'c').opacity).toBe(1);
  });

  it('go at once without an exit to play', async () => {
    const view = await setup({
      animationProps: {
        ...opacity,
        animationConfigs: { [AnimationType.CIRCULAR]: { duration: 500 } },
      },
    });

    await view.update({ components: keyed('a', 'c') });

    expect(view.queryByTestId('b', hidden)).toBeNull();
  });

  it('go at once when the layout is hidden', async () => {
    const view = await setup();

    await view.update({ components: keyed('a', 'c') });
    await view.update({ components: keyed('a', 'c'), visible: false });

    expect(view.queryByTestId('b', hidden)).toBeNull();
  });

  it('report no change of visibility', async () => {
    const view = await setup();

    await view.update({ components: keyed('a', 'c') });
    await advance(1000);

    expect(view.onShowEnd).not.toHaveBeenCalled();
    expect(view.onHideEnd).not.toHaveBeenCalled();
  });

  it('are not waited for when the layout is shown again', async () => {
    const view = await setup();

    await view.update({ components: keyed('a', 'c'), visible: false });
    await advance(1000);
    await view.update({ components: keyed('a', 'c'), visible: true });
    await advance(1000);

    expect(view.onHideEnd).toHaveBeenCalledTimes(1);
    expect(view.onShowEnd).toHaveBeenCalledTimes(1);
  });
});

describe('added items', () => {
  const gap: AnimationProps = { ...opacity, animationGap: 1000 };
  const sequence: AnimationProps = {
    ...gap,
    animationCombinationType: AnimationCombinationType.SEQUENCE,
  };

  it('fade in without waiting for the items before them', async () => {
    const view = await setup({ animationProps: sequence });
    await advance(5000);

    await view.update({ components: keyed('a', 'b', 'c', 'd') });
    await advance(600);

    expect(wrapperStyle(view, 'd').opacity).toBe(1);
  });

  it('take turns among themselves', async () => {
    const view = await setup({ animationProps: sequence });
    await advance(5000);

    await view.update({ components: keyed('a', 'b', 'c', 'd', 'e') });
    await advance(600);

    expect(wrapperStyle(view, 'd').opacity).toBe(1);
    expect(wrapperStyle(view, 'e').opacity).toBe(0);
  });

  it('glide on if the list changes while they are entering', async () => {
    const view = await setup({
      animationProps: {
        ...opacity,
        animationConfigs: {
          [AnimationType.OPACITY]: { duration: 500 },
          [AnimationType.CIRCULAR]: { duration: 500 },
        },
        layoutAnimationConfig: { duration: 500 },
      },
    });
    await view.update({ components: keyed('a', 'b', 'c', 'd') });
    await advance(100);
    const before = wrapperStyle(view, 'd').transform;

    await view.update({ components: keyed('a', 'b', 'c', 'd', 'e') });
    await advance(16);
    const after = wrapperStyle(view, 'd').transform;
    await advance(1000);

    const x = (transform: typeof before) => Number(transform[0]!.translateX);
    const end = x(wrapperStyle(view, 'd').transform);
    expect(Math.abs(x(after) - x(before))).toBeLessThan(
      Math.abs(end - x(before)) / 2
    );
  });

  it('enter at their own angle, not from the start angle', async () => {
    const view = await setup({
      animationProps: {
        ...opacity,
        animationConfigs: {
          [AnimationType.OPACITY]: { duration: 500 },
          [AnimationType.CIRCULAR]: { duration: 500 },
        },
      },
    });

    await view.update({ components: keyed('a', 'b', 'c', 'd') });
    await advance(100);
    const early = wrapperStyle(view, 'd').transform;
    await advance(1000);

    expect(early).toEqual(wrapperStyle(view, 'd').transform);
  });
});

describe('removed sectors', () => {
  const layoutProps: AnimationProps = {
    ...opacity,
    layoutAnimationConfig: { duration: 500 },
  };
  const paths = (view: View) =>
    view.queryAllByTestId(/^circle-layout-bg-svg/, hidden).length;
  // Exiting sectors have no testID, so count every sector drawn.
  const drawn = (view: View) =>
    view.container.queryAll((node) => node.props.fill !== undefined, {
      includeSelf: false,
    }).length;

  it('fade out under the others while those move', async () => {
    const view = await setup({ animationProps: layoutProps, bgConfig: {} });
    const before = drawn(view);

    await view.update({ components: keyed('a', 'c') });
    await advance(250);

    expect(paths(view)).toBe(2);
    expect(drawn(view)).toBe(before);

    await advance(1000);

    expect(drawn(view)).toBeLessThan(before);
  });

  it('go at once without a layout animation', async () => {
    const view = await setup({ bgConfig: {} });
    const before = drawn(view);

    await view.update({ components: keyed('a', 'c') });

    expect(drawn(view)).toBeLessThan(before);
  });
});
