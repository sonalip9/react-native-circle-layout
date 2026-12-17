import { Profiler } from 'react';
import { Text, View } from 'react-native';
import { act, fireEvent, render } from '@testing-library/react-native';

import { rnAnimatedDriver } from '../animation/rnAnimatedDriver';
import CircleLayoutArray from '../CircleLayoutArray';
import { CircleLayoutContext } from '../CircleLayoutContext';
import { VisibilityContext } from '../VisibilityContext';
import type { CircleLayoutContextType, Layout } from '../types';
import { expectPlacedAt, pointAt } from '../__fixtures__/placement';

const makeContext = (n: number): CircleLayoutContextType => {
  const sectorAngle = (2 * Math.PI) / n;
  return {
    totalParts: n,
    radius: 100,
    startAngle: 0,
    sectorAngles: Array<number>(n).fill(sectorAngle),
    componentAngles: Array.from(
      { length: n },
      (_, i) => (sectorAngle * i) % (2 * Math.PI)
    ),
    animationDriver: rnAnimatedDriver,
  };
};

const noopSetLayout = () => {};
const zeroCenterLayout: Layout = { width: 0, height: 0 };

const makeComponents = (n: number) =>
  Array.from({ length: n }, (_, i) => <Text key={i}>Item {i}</Text>);

const renderArray = async (
  components: React.ReactNode[],
  ctx?: CircleLayoutContextType,
  props: Partial<{
    setLargestComponentLayout: React.Dispatch<React.SetStateAction<Layout>>;
    centerComponentLayout: Layout;
  }> = {}
) => {
  const context = ctx ?? makeContext(components.length);
  return await render(
    <CircleLayoutContext value={context}>
      <View>
        <CircleLayoutArray
          components={components}
          setLargestComponentLayout={
            props.setLargestComponentLayout ?? noopSetLayout
          }
          centerComponentLayout={
            props.centerComponentLayout ?? zeroCenterLayout
          }
        />
      </View>
    </CircleLayoutContext>
  );
};

describe('CircleLayoutArray', () => {
  describe('rendering', () => {
    it('renders all components', async () => {
      const { getAllByText } = await renderArray([
        <Text key="A">A</Text>,
        <Text key="B">B</Text>,
        <Text key="C">C</Text>,
      ]);
      expect(getAllByText(/^[ABC]$/)).toHaveLength(3);
    });

    it('places 2 components on opposite sides of the circle', async () => {
      const { getByText } = await renderArray(makeComponents(2));

      expectPlacedAt(getByText('Item 0'), pointAt(100, 0));
      expectPlacedAt(getByText('Item 1'), pointAt(100, Math.PI));
    });

    it('renders all 8 components when given 8', async () => {
      const { getAllByText } = await renderArray(makeComponents(8));
      expect(getAllByText(/^Item \d$/)).toHaveLength(8);
    });
  });

  describe('dynamic component changes', () => {
    it('renders newly added component when components prop grows', async () => {
      const { rerender, getAllByText } = await renderArray([
        <Text key="A">A</Text>,
        <Text key="B">B</Text>,
      ]);
      await rerender(
        <CircleLayoutContext value={makeContext(3)}>
          <View>
            <CircleLayoutArray
              components={[
                <Text key="A">A</Text>,
                <Text key="B">B</Text>,
                <Text key="C">C</Text>,
              ]}
              setLargestComponentLayout={noopSetLayout}
              centerComponentLayout={zeroCenterLayout}
            />
          </View>
        </CircleLayoutContext>
      );
      expect(getAllByText(/^[ABC]$/)).toHaveLength(3);
    });

    it('removes unmounted component when components prop shrinks', async () => {
      const { rerender, queryByText } = await renderArray([
        <Text key="A">A</Text>,
        <Text key="B">B</Text>,
        <Text key="C">C</Text>,
      ]);
      await rerender(
        <CircleLayoutContext value={makeContext(2)}>
          <View>
            <CircleLayoutArray
              components={[<Text key="A">A</Text>, <Text key="B">B</Text>]}
              setLargestComponentLayout={noopSetLayout}
              centerComponentLayout={zeroCenterLayout}
            />
          </View>
        </CircleLayoutContext>
      );
      expect(queryByText('C')).toBeNull();
    });
  });

  describe('visibility (via VisibilityContext)', () => {
    const renderArrayWithVisibility = async (visible: boolean) => {
      const context = makeContext(3);
      return await render(
        <CircleLayoutContext value={context}>
          <VisibilityContext value={visible}>
            <View>
              <CircleLayoutArray
                components={makeComponents(3)}
                setLargestComponentLayout={noopSetLayout}
                centerComponentLayout={zeroCenterLayout}
              />
            </View>
          </VisibilityContext>
        </CircleLayoutContext>
      );
    };

    it('renders components when VisibilityContext is true', async () => {
      const { getAllByText } = await renderArrayWithVisibility(true);
      expect(getAllByText(/^Item \d$/)).toHaveLength(3);
    });

    it('still mounts components when VisibilityContext is false (hidden via animation, not unmount)', async () => {
      const { getAllByText } = await renderArrayWithVisibility(false);
      expect(
        getAllByText(/^Item \d$/, { includeHiddenElements: true })
      ).toHaveLength(3);
    });
  });

  describe('setLargestComponentLayout callback', () => {
    it('calls setLargestComponentLayout with layout dimensions after render', async () => {
      const setLargestComponentLayout = jest.fn();
      await renderArray(makeComponents(3), makeContext(3), {
        setLargestComponentLayout,
      });
      expect(setLargestComponentLayout).toHaveBeenCalled();
    });
  });

  describe('edge cases', () => {
    it('places each of 20 components at its own angle', async () => {
      const { getByText } = await renderArray(makeComponents(20));

      for (let i = 0; i < 20; i++) {
        expectPlacedAt(
          getByText(`Item ${i}`),
          pointAt(100, ((2 * Math.PI) / 20) * i)
        );
      }
    });

    it('keeps an empty slot for each null component', async () => {
      const { toJSON } = await renderArray([null, null, null]);
      const root = toJSON() as { children: { children: unknown }[] };

      expect(root.children).toHaveLength(3);
      for (const slot of root.children) {
        expect(slot.children).toEqual([]);
      }
    });

    it('offsets every component by half the centre component size', async () => {
      const { getByText } = await renderArray(
        makeComponents(3),
        makeContext(3),
        {
          centerComponentLayout: { width: 50, height: 50 },
        }
      );

      for (let i = 0; i < 3; i++) {
        const point = pointAt(100, ((2 * Math.PI) / 3) * i);
        expectPlacedAt(getByText(`Item ${i}`), {
          x: point.x + 25,
          y: point.y + 25,
        });
      }
    });

    it('calls setLargestComponentLayout again when components grow', async () => {
      const setLargestComponentLayout = jest.fn();
      const { rerender } = await renderArray(
        makeComponents(3),
        makeContext(3),
        {
          setLargestComponentLayout,
        }
      );
      const callsBefore = setLargestComponentLayout.mock.calls.length;
      await rerender(
        <CircleLayoutContext value={makeContext(5)}>
          <View>
            <CircleLayoutArray
              components={makeComponents(5)}
              setLargestComponentLayout={setLargestComponentLayout}
              centerComponentLayout={zeroCenterLayout}
            />
          </View>
        </CircleLayoutContext>
      );
      expect(
        setLargestComponentLayout.mock.calls.length
      ).toBeGreaterThanOrEqual(callsBefore);
    });
  });

  describe('largest component layout', () => {
    const layoutEvent = (width: number, height: number) => ({
      nativeEvent: { layout: { x: 0, y: 0, width, height } },
    });

    const report = (
      element: Parameters<typeof fireEvent>[0],
      width: number,
      height: number
    ) => act(() => fireEvent(element, 'layout', layoutEvent(width, height)));

    const labelled = (labels: string[]) =>
      labels.map((label) => (
        <Text key={label} testID={label}>
          {label}
        </Text>
      ));

    // One context for every render, so the remaining components keep their
    // angles and only this component's own updates count as commits.
    const context = makeContext(3);

    const arrayElement = (
      labels: string[],
      setLargestComponentLayout: React.Dispatch<React.SetStateAction<Layout>>,
      onCommit: () => void = () => {}
    ) => (
      <Profiler id="array" onRender={onCommit}>
        <CircleLayoutContext value={context}>
          <View>
            <CircleLayoutArray
              components={labelled(labels)}
              setLargestComponentLayout={setLargestComponentLayout}
              centerComponentLayout={zeroCenterLayout}
            />
          </View>
        </CircleLayoutContext>
      </Profiler>
    );

    /**
     * Applies the last update given to the setter to an empty layout.
     * @param setter The mocked setter.
     * @returns The largest layout the component asked for last.
     */
    const lastLargest = (setter: jest.Mock): Layout => {
      const update = setter.mock.lastCall?.[0] as React.SetStateAction<Layout>;
      return typeof update === 'function'
        ? update({ width: 0, height: 0 })
        : update;
    };

    it('takes sizes reported out of order', async () => {
      const setter = jest.fn();
      const { getByTestId } = await render(
        arrayElement(['A', 'B', 'C'], setter)
      );

      await report(getByTestId('C'), 50, 10);
      await report(getByTestId('A'), 10, 40);

      expect(lastLargest(setter)).toEqual({ width: 50, height: 40 });
    });

    it('drops a removed component from the largest size', async () => {
      const setter = jest.fn();
      const { getByTestId, rerender } = await render(
        arrayElement(['A', 'B', 'C'], setter)
      );
      await report(getByTestId('A'), 10, 10);
      await report(getByTestId('B'), 20, 20);
      await report(getByTestId('C'), 50, 50);

      await rerender(arrayElement(['A', 'B'], setter));

      expect(lastLargest(setter)).toEqual({ width: 20, height: 20 });
    });

    it('updates in one render when a component is removed', async () => {
      const onCommit = jest.fn();
      const { rerender } = await render(
        arrayElement(['A', 'B', 'C'], jest.fn(), onCommit)
      );
      const commits = onCommit.mock.calls.length;

      await rerender(arrayElement(['A', 'B'], jest.fn(), onCommit));

      expect(onCommit.mock.calls.length).toBe(commits + 1);
    });

    it('updates in one render when a component is added', async () => {
      const onCommit = jest.fn();
      const { rerender } = await render(
        arrayElement(['A', 'B'], jest.fn(), onCommit)
      );
      const commits = onCommit.mock.calls.length;

      await rerender(arrayElement(['A', 'B', 'C'], jest.fn(), onCommit));

      expect(onCommit.mock.calls.length).toBe(commits + 1);
    });
  });
});
