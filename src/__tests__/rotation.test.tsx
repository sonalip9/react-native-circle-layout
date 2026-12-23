import type { ComponentType } from 'react';
import { Animated, StyleSheet, Text, type ViewStyle } from 'react-native';
import { act, render } from '@testing-library/react-native';

import {
  composeTransform,
  pointAt,
  readTransform,
} from '../__fixtures__/placement';
import { rnAnimatedDriver } from '../animation/rnAnimatedDriver';
import { CircleLayout } from '../CircleLayout';

const components = [<Text key="a">A</Text>, <Text key="b">B</Text>];

type Screen = Awaited<ReturnType<typeof render>>;

const placed = (screen: Screen, label: string) =>
  composeTransform(readTransform(screen.getByText(label)));

const expectAt = (screen: Screen, label: string, radians: number) => {
  const { x, y } = placed(screen, label);
  const expected = pointAt(100, radians);
  expect(x).toBeCloseTo(expected.x, 5);
  expect(y).toBeCloseTo(expected.y, 5);
};

const styleOf = (screen: Screen, testID: string) =>
  StyleSheet.flatten(screen.getByTestId(testID).props.style) as {
    transform?: { rotate?: string }[];
  };

describe('CircleLayout rotation', () => {
  it('moves every item round the circle and keeps it upright', async () => {
    const screen = await render(
      <CircleLayout visible components={components} radius={100} rotation={1} />
    );

    expectAt(screen, 'A', 1);
    expectAt(screen, 'B', Math.PI + 1);
    expect(placed(screen, 'A').angle).toBeCloseTo(0, 5);
  });

  it('turns items with the ring when rotateItems is set', async () => {
    const screen = await render(
      <CircleLayout
        components={components}
        radius={100}
        visible
        rotation={1}
        rotateItems
      />
    );

    expect(placed(screen, 'A').angle).toBeCloseTo(1, 5);
  });

  it('follows an animated value', async () => {
    const rotation = new Animated.Value(0);
    const screen = await render(
      <CircleLayout
        visible
        components={components}
        radius={100}
        rotation={rotation}
      />
    );

    await act(() => rotation.setValue(2));

    expectAt(screen, 'A', 2);
  });

  it('turns each background sector without redrawing its path', async () => {
    const bgConfig = {};
    const still = await render(
      <CircleLayout
        components={components}
        radius={100}
        visible
        bgConfig={bgConfig}
      />
    );
    const stillPath = still.getByTestId('circle-layout-bg-path-0').props.d;
    await still.unmount();

    const turned = await render(
      <CircleLayout
        components={components}
        radius={100}
        visible
        bgConfig={bgConfig}
        rotation={1}
      />
    );

    expect(turned.getByTestId('circle-layout-bg-path-0').props.d).toEqual(
      stillPath
    );
    expect(styleOf(turned, 'circle-layout-bg-svg-0').transform?.at(-1)).toEqual(
      { rotate: '1rad' }
    );
  });

  it('leaves items and sectors alone without a rotation', async () => {
    const screen = await render(
      <CircleLayout
        visible
        components={components}
        radius={100}
        bgConfig={{}}
      />
    );

    expect(readTransform(screen.getByText('A'))).toHaveLength(2);
    expect(styleOf(screen, 'circle-layout-bg-svg-0').transform).toHaveLength(2);
  });

  it('reserves the whole circle for a small sweep, since it can turn', async () => {
    const screen = await render(
      <CircleLayout
        components={components}
        radius={100}
        visible
        sweepAngle={Math.PI / 2}
        rotation={0}
        containerStyle={{ margin: 1 }}
      />
    );

    const container = StyleSheet.flatten(screen.root!.props.style);
    expect(container).toMatchObject({
      minWidth: 200,
      minHeight: 200,
      justifyContent: 'center',
    });
  });

  it.each([NaN, Infinity])('rejects a rotation of %s', async (rotation) => {
    await expect(
      render(
        <CircleLayout
          components={components}
          radius={100}
          visible
          rotation={rotation}
        />
      )
    ).rejects.toThrow('Rotation must be a finite number');
  });

  // A native-driven view picks a change up when a value it already holds is
  // set, not when it is given a new one.
  it('moves to a new number without replacing its rotate node', async () => {
    const turns: unknown[] = [];
    const driver: typeof rnAnimatedDriver = {
      ...rnAnimatedDriver,
      createAnimatedComponent: <P extends object>(
        Component: ComponentType<P>
      ) => {
        const Animatable = rnAnimatedDriver.createAnimatedComponent(Component);
        return (props: P) => {
          const style = StyleSheet.flatten(
            (props as { style?: ViewStyle }).style
          );
          for (const step of (style?.transform ?? []) as object[]) {
            if ('rotate' in step) turns.push(step.rotate);
          }
          return <Animatable {...props} />;
        };
      },
    };
    const layout = (rotation: number) => (
      <CircleLayout
        visible
        components={components}
        radius={100}
        rotation={rotation}
        animationDriver={driver}
      />
    );

    const screen = await render(layout(1));
    await screen.rerender(layout(2));

    expectAt(screen, 'A', 2);
    // The rotation and its opposite, however often the number changes.
    expect(new Set(turns).size).toBe(2);
  });

  // A native-driven view only takes in a new transform when its animated nodes
  // change: a plain number beside one keeps its first value on the device.
  it.each([
    ['a number', 1],
    ['an animated value', new Animated.Value(1)],
  ])(
    'styles every turned transform with nodes when the rotation is %s',
    async (_label, rotation) => {
      const transforms: object[][] = [];
      const driver: typeof rnAnimatedDriver = {
        ...rnAnimatedDriver,
        createAnimatedComponent: <P extends object>(
          Component: ComponentType<P>
        ) => {
          const Animatable =
            rnAnimatedDriver.createAnimatedComponent(Component);
          return (props: P) => {
            const style = StyleSheet.flatten(
              (props as { style?: ViewStyle }).style
            );
            if (Array.isArray(style?.transform)) {
              transforms.push(style.transform);
            }
            return <Animatable {...props} />;
          };
        },
      };

      await render(
        <CircleLayout
          visible
          components={components}
          radius={100}
          bgConfig={{}}
          rotation={rotation}
          animationDriver={driver}
        />
      );

      const values = transforms.flatMap((steps) =>
        steps.flatMap((step) => Object.values(step))
      );
      expect(values.length).toBeGreaterThan(0);
      expect(values.filter((value) => typeof value !== 'object')).toEqual([]);
    }
  );
});
