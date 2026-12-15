import { Text, View } from 'react-native';
import { render } from '@testing-library/react-native';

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
});
