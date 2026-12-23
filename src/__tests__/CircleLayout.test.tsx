import { use, useRef } from 'react';
import { Pressable, processColor, Text } from 'react-native';
import {
  render,
  act,
  fireEvent,
  isHiddenFromAccessibility,
  renderHook,
} from '@testing-library/react-native';

import { CircleLayout } from '../CircleLayout';
import { CircleLayoutContext } from '../CircleLayoutContext';
import { CircleLayoutProvider } from '../CircleLayoutProvider';
import type { CircleLayoutRef } from '../types';
import {
  getExpandedRadiusWarning,
  normalizeProps,
  validateProps,
} from '../utils';
import {
  expectPlacedAt,
  pointAt,
  readPlacement,
} from '../__fixtures__/placement';

const makeComponents = (n: number) =>
  Array.from({ length: n }, (_, i) => <Text key={i}>Item {i}</Text>);

const withHidden = { includeHiddenElements: true };

type Screen = Awaited<ReturnType<typeof render>>;

/**
 * Reads the angle each `Item i` sits at.
 * @param screen The rendered layout.
 * @param count How many items to read.
 * @returns Each item's angle, in whole degrees from 0 to 359, measured
 * clockwise from the left as the library does.
 */
const placedDegrees = (screen: Screen, count: number) =>
  Array.from({ length: count }, (_, i) => {
    const { x, y } = readPlacement(screen.getByText(`Item ${i}`, withHidden));
    return Math.round(((Math.atan2(-y, -x) * 180) / Math.PI + 360) % 360);
  });

/**
 * Reads the opacity of each `Item i`.
 * @param screen The rendered layout.
 * @param count How many items to read.
 * @returns Each item's opacity.
 */
const placedOpacities = (screen: Screen, count: number) =>
  Array.from(
    { length: count },
    (_, i) => readPlacement(screen.getByText(`Item ${i}`, withHidden)).opacity
  );

/**
 * Reads the processed fill colour of each background sector.
 * @param screen The rendered layout.
 * @returns Each sector's fill colour.
 */
const sectorFills = (screen: Screen) =>
  screen
    .getAllByTestId(/^circle-layout-bg-path-/, withHidden)
    .map((path) => (path.props.fill as { payload: unknown }).payload);

/**
 * Reads the arc radius of each background sector.
 * @param screen The rendered layout.
 * @returns Each sector's arc radius.
 */
const sectorArcRadii = (screen: Screen) =>
  screen
    .getAllByTestId(/^circle-layout-bg-path-/, withHidden)
    .map((path) => Number((path.props.d as string).split(' ')[7]));

/**
 * Reads the style list of the layout's outer container.
 * @param screen The rendered layout.
 * @returns The container's style entries, in order.
 */
const containerStyles = (screen: Screen) =>
  (screen.toJSON() as unknown as { props: { style: unknown[] } }).props.style;

// ─── validateProps unit tests ────────────────────────────────────────────────

const baseProps = { components: [null, null], radius: 100 };

describe('normalizeProps and validateProps', () => {
  describe('validation errors', () => {
    it('throws when fewer than 2 components provided', () => {
      expect(() => validateProps({ ...baseProps, components: [null] })).toThrow(
        'At least two components need to be passed to CircleLayout'
      );
    });

    it('throws when radius is 0', () => {
      expect(() => validateProps({ ...baseProps, radius: 0 })).toThrow(
        'Radius needs to be a finite number greater than 0'
      );
    });

    it('throws when radius is negative', () => {
      expect(() => validateProps({ ...baseProps, radius: -1 })).toThrow(
        'Radius needs to be a finite number greater than 0'
      );
    });

    it('throws when sweepAngle is 0', () => {
      expect(() => validateProps({ ...baseProps, sweepAngle: 0 })).toThrow(
        'Sweep angle cannot be 0'
      );
    });

    it('collects multiple errors into a single throw', () => {
      expect(() => validateProps({ components: [null], radius: -5 })).toThrow(
        'At least two components need to be passed to CircleLayout\nRadius needs to be a finite number greater than 0'
      );
    });
  });

  describe('sweepAngle normalization', () => {
    it('defaults to 2π when sweepAngle not provided', () => {
      const result = normalizeProps(baseProps);
      expect(result.sweepAngle).toBeCloseTo(2 * Math.PI);
    });

    it('returns 2π for exact 2π input', () => {
      const result = normalizeProps({ ...baseProps, sweepAngle: 2 * Math.PI });
      expect(result.sweepAngle).toBeCloseTo(2 * Math.PI);
    });

    it('normalizes sweepAngle > 2π via modulo', () => {
      const result = normalizeProps({ ...baseProps, sweepAngle: 3 * Math.PI });
      expect(result.sweepAngle).toBeCloseTo(Math.PI);
    });

    it('returns 2π when sweepAngle is an exact multiple of 2π', () => {
      const result = normalizeProps({ ...baseProps, sweepAngle: 4 * Math.PI });
      expect(result.sweepAngle).toBeCloseTo(2 * Math.PI);
    });

    it('passes through sweepAngle < 2π unchanged', () => {
      const result = normalizeProps({ ...baseProps, sweepAngle: Math.PI });
      expect(result.sweepAngle).toBeCloseTo(Math.PI);
    });
  });

  describe('startAngle normalization', () => {
    it('defaults startAngle to 0 when not provided', () => {
      const result = normalizeProps(baseProps);
      expect(result.startAngle).toBe(0);
    });

    it('normalizes startAngle > 2π via modulo', () => {
      const result = normalizeProps({ ...baseProps, startAngle: 3 * Math.PI });
      expect(result.startAngle).toBeCloseTo(Math.PI);
    });

    it('passes through startAngle < 2π unchanged', () => {
      const result = normalizeProps({ ...baseProps, startAngle: Math.PI / 4 });
      expect(result.startAngle).toBeCloseTo(Math.PI / 4);
    });
  });

  describe('prop passthrough', () => {
    it('preserves all other props', () => {
      const containerStyle = { flex: 1 };
      const result = normalizeProps({ ...baseProps, containerStyle });
      expect(result.containerStyle).toBe(containerStyle);
      expect(result.radius).toBe(100);
      expect(result.components).toBe(baseProps.components);
    });

    it('normalized sweepAngle overrides original value in returned object', () => {
      const result = normalizeProps({ ...baseProps, sweepAngle: 4 * Math.PI });
      expect(result.sweepAngle).toBeCloseTo(2 * Math.PI);
    });
  });

  describe('edge cases', () => {
    it('throws when components array is empty', () => {
      expect(() => validateProps({ ...baseProps, components: [] })).toThrow(
        'At least two components need to be passed to CircleLayout'
      );
    });

    it('normalizes startAngle of exactly 2π to 0', () => {
      const result = normalizeProps({ ...baseProps, startAngle: 2 * Math.PI });
      expect(result.startAngle).toBeCloseTo(0);
    });

    it('normalizes negative startAngle into [0, 2π)', () => {
      const result = normalizeProps({
        ...baseProps,
        startAngle: -Math.PI / 4,
      });
      expect(result.startAngle).toBeCloseTo((7 * Math.PI) / 4);
    });

    it('normalizes negative startAngle beyond -2π into [0, 2π)', () => {
      const result = normalizeProps({
        ...baseProps,
        startAngle: -3 * Math.PI,
      });
      expect(result.startAngle).toBeCloseTo(Math.PI);
    });

    it('normalizes exact multiple startAngle (4π) to 0', () => {
      const result = normalizeProps({ ...baseProps, startAngle: 4 * Math.PI });
      expect(result.startAngle).toBeCloseTo(0);
    });

    it('does not throw when sweepAngle is negative', () => {
      expect(() =>
        validateProps({ ...baseProps, sweepAngle: -Math.PI })
      ).not.toThrow();
    });

    it('normalizes negative sweepAngle via modulo (preserves sign)', () => {
      const result = normalizeProps({ ...baseProps, sweepAngle: -Math.PI });
      expect(result.sweepAngle).toBeCloseTo(-Math.PI);
    });

    it('does not throw for a very small positive sweepAngle', () => {
      expect(() =>
        validateProps({ ...baseProps, sweepAngle: 0.0001 })
      ).not.toThrow();
    });
  });

  describe('bgConfig array validation', () => {
    it('passes when color is a single string', () => {
      expect(() =>
        validateProps({ ...baseProps, bgConfig: { color: 'red' } })
      ).not.toThrow();
    });

    it('passes when color array length matches components', () => {
      expect(() =>
        validateProps({
          ...baseProps,
          bgConfig: { color: ['red', 'blue'] },
        })
      ).not.toThrow();
    });

    it('throws when color array length mismatches components', () => {
      expect(() =>
        validateProps({
          ...baseProps,
          bgConfig: { color: ['red'] },
        })
      ).toThrow(
        'bgConfig.color array length (1) must match components length (2)'
      );
    });

    it('throws when strokeColor array length mismatches components', () => {
      expect(() =>
        validateProps({
          ...baseProps,
          bgConfig: { strokeColor: ['red', 'blue', 'green'] },
        })
      ).toThrow(
        'bgConfig.strokeColor array length (3) must match components length (2)'
      );
    });

    it('throws when strokeWidth array length mismatches components', () => {
      expect(() =>
        validateProps({
          ...baseProps,
          bgConfig: { strokeWidth: [1] },
        })
      ).toThrow(
        'bgConfig.strokeWidth array length (1) must match components length (2)'
      );
    });

    it('passes when color is a function', () => {
      expect(() =>
        validateProps({
          ...baseProps,
          bgConfig: { color: (i: number) => (i === 0 ? 'red' : 'blue') },
        })
      ).not.toThrow();
    });

    it('throws when innerRadius array length mismatches components', () => {
      expect(() =>
        validateProps({
          ...baseProps,
          bgConfig: { innerRadius: [10] },
        })
      ).toThrow(
        'bgConfig.innerRadius array length (1) must match components length (2)'
      );
    });

    it('throws when outerRadius array length mismatches components', () => {
      expect(() =>
        validateProps({
          ...baseProps,
          bgConfig: { outerRadius: [50, 60, 70] },
        })
      ).toThrow(
        'bgConfig.outerRadius array length (3) must match components length (2)'
      );
    });

    it('passes when innerRadius/outerRadius arrays match components length', () => {
      expect(() =>
        validateProps({
          ...baseProps,
          bgConfig: { innerRadius: [10, 20], outerRadius: [50, 60] },
        })
      ).not.toThrow();
    });

    it('passes when selectedIndex is within bounds', () => {
      expect(() =>
        validateProps({
          ...baseProps,
          bgConfig: { selectedIndex: 1, expandedOuterRadius: 150 },
        })
      ).not.toThrow();
    });

    it('throws when selectedIndex is out of bounds', () => {
      expect(() =>
        validateProps({
          ...baseProps,
          bgConfig: { selectedIndex: 2 },
        })
      ).toThrow('bgConfig.selectedIndex (2) must be an integer within [0, 2)');
    });

    it('throws when selectedIndex is negative', () => {
      expect(() =>
        validateProps({
          ...baseProps,
          bgConfig: { selectedIndex: -1 },
        })
      ).toThrow('bgConfig.selectedIndex (-1) must be an integer within [0, 2)');
    });

    it('throws when expandedOuterRadius is not greater than 0', () => {
      expect(() =>
        validateProps({
          ...baseProps,
          bgConfig: { expandedOuterRadius: 0 },
        })
      ).toThrow(
        'bgConfig.expandedOuterRadius must be a finite number greater than 0'
      );
    });
  });
});

describe('weights validation', () => {
  it('throws when weights length does not match components length', () => {
    expect(() => validateProps({ ...baseProps, weights: [1, 2, 3] })).toThrow(
      'Weights length (3) must match components length (2)'
    );
  });

  it('throws when any weight is 0', () => {
    expect(() => validateProps({ ...baseProps, weights: [1, 0] })).toThrow(
      'All weights must be finite numbers greater than 0'
    );
  });

  it('throws when any weight is negative', () => {
    expect(() => validateProps({ ...baseProps, weights: [1, -1] })).toThrow(
      'All weights must be finite numbers greater than 0'
    );
  });

  it('does not throw when weights are valid', () => {
    expect(() =>
      validateProps({ ...baseProps, weights: [1, 2] })
    ).not.toThrow();
  });

  it('does not throw when weights are omitted', () => {
    expect(() => validateProps(baseProps)).not.toThrow();
  });

  it('throws when any weight is NaN', () => {
    expect(() => validateProps({ ...baseProps, weights: [1, NaN] })).toThrow(
      'All weights must be finite numbers greater than 0'
    );
  });

  it('throws when any weight is Infinity', () => {
    expect(() =>
      validateProps({ ...baseProps, weights: [1, Infinity] })
    ).toThrow('All weights must be finite numbers greater than 0');
  });

  it('throws when any weight is -Infinity', () => {
    expect(() =>
      validateProps({ ...baseProps, weights: [1, -Infinity] })
    ).toThrow('All weights must be finite numbers greater than 0');
  });

  it('collects weights error with other errors', () => {
    expect(() =>
      validateProps({ components: [null], radius: -1, weights: [0] })
    ).toThrow(/At least two.*\nRadius.*\nAll weights/s);
  });
});

describe('validateProps value checks', () => {
  it.each([NaN, Infinity])('throws when radius is %s', (radius) => {
    expect(() => validateProps({ ...baseProps, radius })).toThrow(
      'Radius needs to be a finite number greater than 0'
    );
  });

  it.each([NaN, Infinity])('throws when sweepAngle is %s', (sweepAngle) => {
    expect(() => validateProps({ ...baseProps, sweepAngle })).toThrow(
      'Sweep angle must be a finite number'
    );
  });

  it.each([NaN, -Infinity])('throws when startAngle is %s', (startAngle) => {
    expect(() => validateProps({ ...baseProps, startAngle })).toThrow(
      'Start angle must be a finite number'
    );
  });

  it('throws when innerRadius is not smaller than the default outer radius', () => {
    expect(() =>
      validateProps({ ...baseProps, bgConfig: { innerRadius: 100 } })
    ).toThrow(
      'bgConfig.innerRadius (100) must be less than outerRadius (100) at index 0'
    );
  });

  it('throws when an innerRadius array entry reaches its outerRadius', () => {
    expect(() =>
      validateProps({
        ...baseProps,
        bgConfig: { innerRadius: [10, 70], outerRadius: [50, 60] },
      })
    ).toThrow(
      'bgConfig.innerRadius (70) must be less than outerRadius (60) at index 1'
    );
  });

  it('checks values returned by function props', () => {
    expect(() =>
      validateProps({
        ...baseProps,
        bgConfig: { outerRadius: (i: number) => (i === 0 ? 80 : NaN) },
      })
    ).toThrow(
      'bgConfig.outerRadius at index 1 must be a finite number greater than 0'
    );
  });

  it('throws when strokeWidth is negative', () => {
    expect(() =>
      validateProps({ ...baseProps, bgConfig: { strokeWidth: -1 } })
    ).toThrow(
      'bgConfig.strokeWidth at index 0 must be a finite number of at least 0'
    );
  });

  it('throws when innerRadius is negative', () => {
    expect(() =>
      validateProps({ ...baseProps, bgConfig: { innerRadius: [0, -5] } })
    ).toThrow(
      'bgConfig.innerRadius at index 1 must be a finite number of at least 0'
    );
  });

  it('accepts a donut whose inner radius is below its outer radius', () => {
    expect(() =>
      validateProps({
        ...baseProps,
        bgConfig: {
          innerRadius: 40,
          outerRadius: (i: number) => 60 + i,
          strokeWidth: 0,
        },
      })
    ).not.toThrow();
  });
});

describe('normalizeProps', () => {
  it('does not validate, so callers must run validateProps first', () => {
    expect(() => normalizeProps({ ...baseProps, radius: -1 })).not.toThrow();
  });
});

describe('getExpandedRadiusWarning', () => {
  it('returns nothing without bgConfig', () => {
    expect(getExpandedRadiusWarning(baseProps)).toBeUndefined();
  });

  it('returns nothing when expandedOuterRadius is at least the resting radius', () => {
    expect(
      getExpandedRadiusWarning({
        ...baseProps,
        bgConfig: { expandedOuterRadius: 100 },
      })
    ).toBeUndefined();
    expect(
      getExpandedRadiusWarning({
        ...baseProps,
        bgConfig: { outerRadius: 80, expandedOuterRadius: 90 },
      })
    ).toBeUndefined();
  });

  it('warns when expandedOuterRadius is below the default resting radius', () => {
    expect(
      getExpandedRadiusWarning({
        ...baseProps,
        bgConfig: { expandedOuterRadius: 50 },
      })
    ).toBe(
      'bgConfig.expandedOuterRadius (50) is smaller than the resting outer radius of sectors 0 (100), 1 (100), so a selected sector shrinks instead of growing'
    );
  });

  it('names only the sectors whose per-sector outerRadius is larger', () => {
    expect(
      getExpandedRadiusWarning({
        components: [null, null, null],
        radius: 100,
        bgConfig: { outerRadius: [60, 120, 90], expandedOuterRadius: 100 },
      })
    ).toBe(
      'bgConfig.expandedOuterRadius (100) is smaller than the resting outer radius of sector 1 (120), so a selected sector shrinks instead of growing'
    );
  });

  it('resolves outerRadius given as a function', () => {
    expect(
      getExpandedRadiusWarning({
        ...baseProps,
        bgConfig: {
          outerRadius: (index) => (index === 0 ? 70 : 130),
          expandedOuterRadius: 110,
        },
      })
    ).toBe(
      'bgConfig.expandedOuterRadius (110) is smaller than the resting outer radius of sector 1 (130), so a selected sector shrinks instead of growing'
    );
  });
});

// ─── CircleLayout integration tests ─────────────────────────────────────────

describe('CircleLayout', () => {
  describe('rendering', () => {
    it('places 2 components on opposite sides of a container sized to the circle', async () => {
      const screen = await render(
        <CircleLayout components={makeComponents(2)} radius={100} ref={null} />
      );

      expectPlacedAt(screen.getByText('Item 0', withHidden), pointAt(100, 0));
      expectPlacedAt(
        screen.getByText('Item 1', withHidden),
        pointAt(100, Math.PI)
      );
      const style = containerStyles(screen);
      expect(style[0]).toMatchObject({ minWidth: 200, minHeight: 200 });
    });

    it('renders all provided components', async () => {
      const { getAllByText } = await render(
        <CircleLayout
          components={[
            <Text key="A">A</Text>,
            <Text key="B">B</Text>,
            <Text key="C">C</Text>,
          ]}
          radius={100}
          ref={null}
        />
      );
      expect(
        getAllByText(/^[ABC]$/, { includeHiddenElements: true })
      ).toHaveLength(3);
    });

    it('renders center component when provided', async () => {
      const { getByText } = await render(
        <CircleLayout
          components={makeComponents(3)}
          radius={100}
          centerComponent={<Text>Center</Text>}
          ref={null}
        />
      );
      expect(getByText('Center')).toBeTruthy();
    });

    it('applies a custom containerStyle after its own styles', async () => {
      const screen = await render(
        <CircleLayout
          components={makeComponents(2)}
          radius={100}
          containerStyle={{ backgroundColor: 'red' }}
          ref={null}
        />
      );

      const style = containerStyles(screen);
      expect(style.at(-1)).toEqual({ backgroundColor: 'red' });
    });
  });

  describe('background (bgConfig)', () => {
    it('does not render a background when bgConfig is not provided', async () => {
      const { queryAllByTestId } = await render(
        <CircleLayout components={makeComponents(2)} radius={100} ref={null} />
      );
      expect(
        queryAllByTestId(/^circle-layout-bg-svg-/, {
          includeHiddenElements: true,
        })
      ).toHaveLength(0);
    });

    it('renders one background sector per component when bgConfig is provided', async () => {
      const { queryAllByTestId } = await render(
        <CircleLayout
          components={makeComponents(3)}
          radius={100}
          bgConfig={{ color: 'red' }}
          ref={null}
        />
      );
      expect(
        queryAllByTestId(/^circle-layout-bg-svg-/, {
          includeHiddenElements: true,
        })
      ).toHaveLength(3);
    });

    it('fills each sector with its own colour from a per-sector array', async () => {
      const screen = await render(
        <CircleLayout
          components={makeComponents(3)}
          radius={100}
          bgConfig={{ color: ['red', 'green', 'blue'] }}
          ref={null}
        />
      );

      expect(sectorFills(screen)).toEqual(
        ['red', 'green', 'blue'].map((c) => processColor(c))
      );
    });

    it('fills each sector with the colour a function returns for its index', async () => {
      const screen = await render(
        <CircleLayout
          components={makeComponents(3)}
          radius={100}
          bgConfig={{ color: (i: number) => ['red', 'green', 'blue'][i]! }}
          ref={null}
        />
      );

      expect(sectorFills(screen)).toEqual(
        ['red', 'green', 'blue'].map((c) => processColor(c))
      );
    });

    it('throws when bgConfig color array length mismatches components', async () => {
      await expect(
        render(
          <CircleLayout
            components={makeComponents(3)}
            radius={100}
            bgConfig={{ color: ['red', 'blue'] }}
            ref={null}
          />
        )
      ).rejects.toThrow(
        'bgConfig.color array length (2) must match components length (3)'
      );
    });

    it('draws donut sectors between innerRadius and outerRadius', async () => {
      const screen = await render(
        <CircleLayout
          components={makeComponents(3)}
          radius={100}
          bgConfig={{ innerRadius: 20, outerRadius: 150 }}
          ref={null}
        />
      );

      for (const path of screen.getAllByTestId(
        /^circle-layout-bg-path-/,
        withHidden
      )) {
        const radii = [...(path.props.d as string).matchAll(/A (\S+) /g)].map(
          (m) => Number(m[1])
        );
        expect(radii).toEqual([150, 20]);
      }
    });

    it('draws each sector at the outerRadius a function returns for its index', async () => {
      const screen = await render(
        <CircleLayout
          components={makeComponents(3)}
          radius={100}
          bgConfig={{ outerRadius: (i: number) => 80 + i * 20 }}
          ref={null}
        />
      );

      expect(sectorArcRadii(screen)).toEqual([80, 100, 120]);
    });

    it('draws each sector at its own outerRadius when given a per-sector array', async () => {
      const { getAllByTestId } = await render(
        <CircleLayout
          components={makeComponents(3)}
          radius={100}
          bgConfig={{ outerRadius: [80, 100, 120], color: 'red' }}
          ref={null}
        />
      );

      const arcRadii = getAllByTestId(/^circle-layout-bg-path-/, {
        includeHiddenElements: true,
      }).map((path) => Number((path.props.d as string).split(' ')[7]));

      expect(arcRadii).toEqual([80, 100, 120]);
    });

    it('draws only the selected sector at expandedOuterRadius', async () => {
      const screen = await render(
        <CircleLayout
          components={makeComponents(3)}
          radius={100}
          bgConfig={{
            outerRadius: 100,
            selectedIndex: 1,
            expandedOuterRadius: 150,
          }}
          ref={null}
        />
      );

      expect(sectorArcRadii(screen)).toEqual([100, 150, 100]);
    });

    it('calls onSectorPress with the pressed sector index', async () => {
      const onSectorPress = jest.fn();
      const { getAllByTestId } = await render(
        <CircleLayout
          components={makeComponents(3)}
          radius={100}
          bgConfig={{ color: 'red', onSectorPress }}
          visible={true}
          ref={null}
        />
      );

      await fireEvent.press(getAllByTestId(/^circle-layout-bg-path-/)[2]!);

      expect(onSectorPress).toHaveBeenCalledWith(2);
    });

    it('ignores sector presses while the layout is hidden', async () => {
      const onSectorPress = jest.fn();
      const { getAllByTestId } = await render(
        <CircleLayout
          components={makeComponents(3)}
          radius={100}
          bgConfig={{ color: 'red', onSectorPress }}
          visible={false}
          ref={null}
        />
      );

      await fireEvent.press(
        getAllByTestId(/^circle-layout-bg-path-/, {
          includeHiddenElements: true,
        })[2]!
      );

      expect(onSectorPress).not.toHaveBeenCalled();
    });

    it('shows and hides the background with the ref methods', async () => {
      const { result } = await renderHook(() => useRef<CircleLayoutRef>(null));
      const ref = result.current;
      const screen = await render(
        <CircleLayout
          components={makeComponents(2)}
          radius={100}
          bgConfig={{ color: 'blue' }}
          ref={ref}
        />
      );
      const sectorsShown = () =>
        screen.queryAllByTestId(/^circle-layout-bg-svg-/).length;

      expect(sectorsShown()).toBe(0);
      await act(() => {
        ref.current?.showComponents();
      });
      expect(sectorsShown()).toBe(2);
      await act(() => {
        ref.current?.hideComponents();
      });
      expect(sectorsShown()).toBe(0);
    });
  });

  describe('prop validation', () => {
    const layoutWarnings = (warn: jest.SpyInstance) =>
      warn.mock.calls.filter(
        ([message]) =>
          typeof message === 'string' &&
          message.startsWith('react-native-circle-layout: ')
      );

    it('warns once in development when expandedOuterRadius would shrink the selected sector', async () => {
      const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
      try {
        const screen = await render(
          <CircleLayout
            components={makeComponents(2)}
            radius={100}
            bgConfig={{ selectedIndex: 0, expandedOuterRadius: 50 }}
            ref={null}
          />
        );
        // A new but equal bgConfig object must not warn again.
        await screen.rerender(
          <CircleLayout
            components={makeComponents(2)}
            radius={100}
            bgConfig={{ selectedIndex: 0, expandedOuterRadius: 50 }}
            ref={null}
          />
        );

        expect(layoutWarnings(warn)).toEqual([
          [
            'react-native-circle-layout: bgConfig.expandedOuterRadius (50) is smaller than the resting outer radius of sectors 0 (100), 1 (100), so a selected sector shrinks instead of growing',
          ],
        ]);
      } finally {
        warn.mockRestore();
      }
    });

    it('skips the check in production builds', async () => {
      const globals = globalThis as unknown as { __DEV__: boolean };
      const wasDev = globals.__DEV__;
      const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
      globals.__DEV__ = false;
      try {
        await render(
          <CircleLayout
            components={makeComponents(2)}
            radius={100}
            bgConfig={{ selectedIndex: 0, expandedOuterRadius: 50 }}
            ref={null}
          />
        );
        expect(layoutWarnings(warn)).toEqual([]);
      } finally {
        globals.__DEV__ = wasDev;
        warn.mockRestore();
      }
    });

    it('does not warn when expandedOuterRadius grows the selected sector', async () => {
      const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
      try {
        await render(
          <CircleLayout
            components={makeComponents(2)}
            radius={100}
            bgConfig={{ selectedIndex: 0, expandedOuterRadius: 120 }}
            ref={null}
          />
        );
        expect(layoutWarnings(warn)).toEqual([]);
      } finally {
        warn.mockRestore();
      }
    });

    it('throws when fewer than 2 components passed', async () => {
      await expect(
        render(
          <CircleLayout
            components={[<Text key="A">A</Text>]}
            radius={100}
            ref={null}
          />
        )
      ).rejects.toThrow(
        'At least two components need to be passed to CircleLayout'
      );
    });

    it('throws when radius is 0', async () => {
      await expect(
        render(
          <CircleLayout components={makeComponents(2)} radius={0} ref={null} />
        )
      ).rejects.toThrow('Radius needs to be a finite number greater than 0');
    });

    it('throws when sweepAngle is 0', async () => {
      await expect(
        render(
          <CircleLayout
            components={makeComponents(2)}
            radius={100}
            sweepAngle={0}
            ref={null}
          />
        )
      ).rejects.toThrow('Sweep angle cannot be 0');
    });
  });

  describe('ref methods', () => {
    it('showComponents shows every component and hideComponents hides them again', async () => {
      const { result } = await renderHook(() => useRef<CircleLayoutRef>(null));
      const ref = result.current;
      const screen = await render(
        <CircleLayout components={makeComponents(3)} radius={100} ref={ref} />
      );
      expect(placedOpacities(screen, 3)).toEqual([0, 0, 0]);

      await act(() => {
        ref.current?.showComponents();
      });
      expect(placedOpacities(screen, 3)).toEqual([1, 1, 1]);

      await act(() => {
        ref.current?.hideComponents();
      });
      expect(placedOpacities(screen, 3)).toEqual([0, 0, 0]);
    });
  });

  describe('visible prop', () => {
    const makePressables = (n: number, onPress: (index: number) => void) =>
      Array.from({ length: n }, (_, i) => (
        <Pressable key={i} testID={`item-${i}`} onPress={() => onPress(i)}>
          <Text>Item {i}</Text>
        </Pressable>
      ));

    it('ignores presses on hidden components', async () => {
      const onPress = jest.fn();
      const { getByTestId } = await render(
        <CircleLayout
          components={makePressables(3, onPress)}
          radius={100}
          visible={false}
          ref={null}
        />
      );

      await fireEvent.press(
        getByTestId('item-1', { includeHiddenElements: true })
      );

      expect(onPress).not.toHaveBeenCalled();
    });

    it('hides hidden components from screen readers', async () => {
      const { getByTestId } = await render(
        <CircleLayout
          components={makePressables(3, jest.fn())}
          radius={100}
          visible={false}
          ref={null}
        />
      );

      expect(
        isHiddenFromAccessibility(
          getByTestId('item-1', { includeHiddenElements: true })
        )
      ).toBe(true);
    });

    it('lets visible components be pressed and read', async () => {
      const onPress = jest.fn();
      const { getByTestId } = await render(
        <CircleLayout
          components={makePressables(3, onPress)}
          radius={100}
          visible={true}
          ref={null}
        />
      );

      const item = getByTestId('item-1');
      await fireEvent.press(item);

      expect(onPress).toHaveBeenCalledWith(1);
      expect(isHiddenFromAccessibility(item)).toBe(false);
    });

    it('renders every component at opacity 0 with visible={false}', async () => {
      const screen = await render(
        <CircleLayout
          components={makeComponents(3)}
          radius={100}
          visible={false}
          ref={null}
        />
      );

      expect(placedOpacities(screen, 3)).toEqual([0, 0, 0]);
    });

    it('renders every component at opacity 1 with visible={true}', async () => {
      const screen = await render(
        <CircleLayout
          components={makeComponents(3)}
          radius={100}
          visible={true}
          ref={null}
        />
      );

      expect(placedOpacities(screen, 3)).toEqual([1, 1, 1]);
    });

    it('toggles visibility when visible prop changes', async () => {
      const layout = (visible: boolean) => (
        <CircleLayout
          components={makeComponents(3)}
          radius={100}
          visible={visible}
          ref={null}
        />
      );
      const screen = await render(layout(false));

      await screen.rerender(layout(true));
      expect(placedOpacities(screen, 3)).toEqual([1, 1, 1]);

      await screen.rerender(layout(false));
      expect(placedOpacities(screen, 3)).toEqual([0, 0, 0]);
    });

    it('imperative ref methods are no-op when visible is defined', async () => {
      const { result } = await renderHook(() => useRef<CircleLayoutRef>(null));
      const ref = result.current;
      const screen = await render(
        <CircleLayout
          components={makeComponents(3)}
          radius={100}
          visible={false}
          ref={ref}
        />
      );

      await act(() => {
        ref.current?.showComponents();
      });

      expect(placedOpacities(screen, 3)).toEqual([0, 0, 0]);
    });
  });

  describe('edge cases', () => {
    it('places 20 components evenly around the circle', async () => {
      const screen = await render(
        <CircleLayout components={makeComponents(20)} radius={100} ref={null} />
      );

      expect(placedDegrees(screen, 20)).toEqual(
        Array.from({ length: 20 }, (_, i) => i * 18)
      );
    });

    it('wraps a sweepAngle above 2π (3π spreads like π)', async () => {
      const screen = await render(
        <CircleLayout
          components={makeComponents(3)}
          radius={100}
          sweepAngle={3 * Math.PI}
          ref={null}
        />
      );

      expect(placedDegrees(screen, 3)).toEqual([0, 90, 180]);
    });

    it('wraps a startAngle above 2π (5π starts at π)', async () => {
      const screen = await render(
        <CircleLayout
          components={makeComponents(3)}
          radius={100}
          startAngle={5 * Math.PI}
          ref={null}
        />
      );

      expect(placedDegrees(screen, 3)).toEqual([180, 300, 60]);
    });

    it('places components on a smaller radius', async () => {
      const screen = await render(
        <CircleLayout components={makeComponents(2)} radius={50} ref={null} />
      );

      expectPlacedAt(screen.getByText('Item 0', withHidden), pointAt(50, 0));
      expectPlacedAt(
        screen.getByText('Item 1', withHidden),
        pointAt(50, Math.PI)
      );
    });
  });

  describe('sweepAngle variations', () => {
    it('spreads components from end to end of a semi-circle', async () => {
      const screen = await render(
        <CircleLayout
          components={makeComponents(4)}
          radius={100}
          sweepAngle={Math.PI}
          ref={null}
        />
      );

      expect(placedDegrees(screen, 4)).toEqual([0, 60, 120, 180]);
    });

    it('spreads components from end to end of a quarter-circle', async () => {
      const screen = await render(
        <CircleLayout
          components={makeComponents(3)}
          radius={100}
          sweepAngle={Math.PI / 2}
          ref={null}
        />
      );

      expect(placedDegrees(screen, 3)).toEqual([0, 45, 90]);
    });

    it('starts the first component at a custom startAngle', async () => {
      const screen = await render(
        <CircleLayout
          components={makeComponents(3)}
          radius={100}
          startAngle={Math.PI / 4}
          ref={null}
        />
      );

      expect(placedDegrees(screen, 3)).toEqual([45, 165, 285]);
    });
  });

  describe('dynamic component changes', () => {
    it('adds new component to layout when components prop grows', async () => {
      const { rerender, getAllByText } = await render(
        <CircleLayout
          components={[<Text key="A">A</Text>, <Text key="B">B</Text>]}
          radius={100}
          ref={null}
        />
      );
      await rerender(
        <CircleLayout
          components={[
            <Text key="A">A</Text>,
            <Text key="B">B</Text>,
            <Text key="C">C</Text>,
          ]}
          radius={100}
          ref={null}
        />
      );
      expect(
        getAllByText(/^[ABC]$/, { includeHiddenElements: true })
      ).toHaveLength(3);
    });

    it('removes component from layout when components prop shrinks', async () => {
      const { rerender, queryByText } = await render(
        <CircleLayout
          components={[
            <Text key="A">A</Text>,
            <Text key="B">B</Text>,
            <Text key="C">C</Text>,
          ]}
          radius={100}
          ref={null}
        />
      );
      await rerender(
        <CircleLayout
          components={[<Text key="A">A</Text>, <Text key="B">B</Text>]}
          radius={100}
          ref={null}
        />
      );
      expect(queryByText('C')).toBeNull();
    });
  });

  describe('weighted angles', () => {
    it('places components the same with equal weights as with none', async () => {
      const weighted = await render(
        <CircleLayout
          components={makeComponents(3)}
          radius={100}
          weights={[1, 1, 1]}
          ref={null}
        />
      );

      expect(placedDegrees(weighted, 3)).toEqual([0, 120, 240]);
    });

    it('gives a heavier component a wider share of the circle', async () => {
      const screen = await render(
        <CircleLayout
          components={makeComponents(3)}
          radius={100}
          weights={[3, 1, 1]}
          ref={null}
        />
      );

      // Shares are 3/5, 1/5 and 1/5 of 360°: 216°, 72° and 72°.
      expect(placedDegrees(screen, 3)).toEqual([0, 216, 288]);
    });

    it('splits weighted background sectors halfway between neighbouring markers', async () => {
      const screen = await render(
        <CircleLayout
          components={makeComponents(3)}
          radius={100}
          weights={[2, 1, 1]}
          bgConfig={{ color: 'red' }}
          ref={null}
        />
      );

      const sweeps = screen
        .getAllByTestId(/^circle-layout-bg-path-/, withHidden)
        .map((path) => {
          const [cx, cy, sx, sy, , , , , , ex, ey] = (path.props.d as string)
            .match(/-?[\d.]+/g)!
            .map(Number);
          const angle = (x: number, y: number) =>
            (Math.atan2(y - cy!, x - cx!) * 180) / Math.PI;
          return Math.round((angle(ex!, ey!) - angle(sx!, sy!) + 360) % 360);
        });
      // Markers sit at 0°, 180° and 270°, and each wedge runs from halfway
      // to the previous marker to halfway to the next one.
      expect(sweeps).toEqual([135, 135, 90]);
    });

    it('throws when weights length mismatches components', async () => {
      await expect(
        render(
          <CircleLayout
            components={makeComponents(3)}
            radius={100}
            weights={[1, 2]}
            ref={null}
          />
        )
      ).rejects.toThrow('Weights length (2) must match components length (3)');
    });

    it('throws when a weight is zero', async () => {
      await expect(
        render(
          <CircleLayout
            components={makeComponents(2)}
            radius={100}
            weights={[1, 0]}
            ref={null}
          />
        )
      ).rejects.toThrow('All weights must be finite numbers greater than 0');
    });
  });
});

// ─── Weighted angle computation tests ─────────────────────────────────────────

describe('CircleLayoutProvider weighted angles', () => {
  let capturedContext: { componentAngles: number[]; sectorAngles: number[] };

  const ContextCapture = () => {
    const ctx = use(CircleLayoutContext);
    capturedContext = {
      componentAngles: ctx.componentAngles,
      sectorAngles: ctx.sectorAngles,
    };
    return null;
  };

  const renderProvider = async (
    count: number,
    sweepAngle = 2 * Math.PI,
    weights?: number[],
    startAngle = 0
  ) => {
    await render(
      <CircleLayoutProvider
        sweepAngle={sweepAngle}
        radius={100}
        startAngle={startAngle}
        componentLength={count}
        weights={weights}
      >
        <ContextCapture />
      </CircleLayoutProvider>
    );
    return capturedContext;
  };

  it('equal weights produce same angles as uniform (full circle)', async () => {
    const uniform = await renderProvider(3);
    const weighted = await renderProvider(3, 2 * Math.PI, [1, 1, 1]);

    uniform.componentAngles.forEach((angle, i) => {
      expect(weighted.componentAngles[i]).toBeCloseTo(angle, 5);
    });
    uniform.sectorAngles.forEach((sector, i) => {
      expect(weighted.sectorAngles[i]).toBeCloseTo(sector, 5);
    });
  });

  it('equal weights produce same angles as uniform (partial arc)', async () => {
    const sweep = Math.PI;
    const uniform = await renderProvider(3, sweep);
    const weighted = await renderProvider(3, sweep, [1, 1, 1]);

    uniform.componentAngles.forEach((angle, i) => {
      expect(weighted.componentAngles[i]).toBeCloseTo(angle, 5);
    });
  });

  it('first component placed at startAngle with weights (full circle)', async () => {
    const ctx = await renderProvider(3, 2 * Math.PI, [3, 1, 1]);
    expect(ctx.componentAngles[0]).toBeCloseTo(0, 5);
  });

  it('last component at startAngle + sweepAngle (partial arc)', async () => {
    const sweep = Math.PI;
    const ctx = await renderProvider(3, sweep, [2, 1, 1]);
    expect(ctx.componentAngles[ctx.componentAngles.length - 1]).toBeCloseTo(
      sweep,
      5
    );
  });

  it('sector angles are proportional to weights', async () => {
    const ctx = await renderProvider(2, 2 * Math.PI, [2, 1]);
    expect(ctx.sectorAngles[0]! / ctx.sectorAngles[1]!).toBeCloseTo(2, 5);
  });

  // CIRCULAR animation moves each component from startAngle to its angle, so
  // the angles must keep increasing; wrapping one back below startAngle makes
  // that component animate the wrong way round the circle.
  it.each([
    ['uniform', undefined],
    ['weighted', [1, 2, 1, 1]],
  ])(
    'keeps %s angles increasing past 2π instead of wrapping',
    async (_label, weights) => {
      const startAngle = Math.PI / 2;
      const ctx = await renderProvider(4, 2 * Math.PI, weights, startAngle);

      expect(ctx.componentAngles[0]).toBeCloseTo(startAngle, 5);
      ctx.componentAngles.slice(1).forEach((angle, i) => {
        expect(angle).toBeGreaterThan(ctx.componentAngles[i]!);
      });
      expect(ctx.componentAngles[3]).toBeGreaterThan(2 * Math.PI - 1e-9);
    }
  );

  it('sector angles sum to sweepAngle (full circle)', async () => {
    const ctx = await renderProvider(3, 2 * Math.PI, [3, 1, 2]);
    const sum = ctx.sectorAngles.reduce((a, b) => a + b, 0);
    expect(sum).toBeCloseTo(2 * Math.PI, 5);
  });
});
