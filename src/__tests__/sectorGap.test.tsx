import { Text } from 'react-native';
import { render } from '@testing-library/react-native';

import { rnAnimatedDriver } from '../animation/rnAnimatedDriver';
import { useAnimatedSectorPath } from '../hooks';
import { CircleLayout } from '../index';
import type { BgConfig } from '../types';
import { getSectorGapWarning, validateProps } from '../utils/validation';

const items = (n: number) =>
  Array.from({ length: n }, (_, i) => <Text key={i}>Item {i}</Text>);

/**
 * The start and end angle, in degrees, of a drawn pie slice.
 * @param path The slice's SVG path.
 * @returns The two angles.
 */
const edges = (path: string) => {
  const t = path.split(' ').map(Number);
  const [cx, cy, sx, sy, ex, ey] = [t[1]!, t[2]!, t[4]!, t[5]!, t[12]!, t[13]!];
  const degrees = (x: number, y: number) =>
    ((Math.atan2(cy - y, cx - x) * 180) / Math.PI + 360) % 360;
  return [degrees(sx, sy), degrees(ex, ey)] as const;
};

const drawn = async (
  bgConfig: BgConfig,
  props: { sweepAngle?: number } = {}
) => {
  const screen = await render(
    <CircleLayout
      components={items(3)}
      radius={100}
      bgConfig={bgConfig}
      {...props}
    />
  );
  return screen
    .getAllByTestId(/^circle-layout-bg-path-/, {
      includeHiddenElements: true,
    })
    .map((node) => edges(node.props.d as string));
};

describe('bgConfig.gapAngle', () => {
  const gapAngle = Math.PI / 18; // 10 degrees

  it('separates neighbouring sectors by the gap, all round a full circle', async () => {
    const sectors = await drawn({ gapAngle });

    sectors.forEach(([, end], i) => {
      const [nextStart] = sectors[(i + 1) % sectors.length]!;
      expect((nextStart - end + 360) % 360).toBeCloseTo(10);
    });
  });

  it('does not trim the two outer ends of a partial arc', async () => {
    const plain = await drawn({}, { sweepAngle: Math.PI });
    const gapped = await drawn({ gapAngle }, { sweepAngle: Math.PI });

    expect(gapped[0]![0]).toBeCloseTo(plain[0]![0]);
    expect(gapped[2]![1]).toBeCloseTo(plain[2]![1]);
    expect(gapped[0]![1]).toBeCloseTo(plain[0]![1] - 5);
  });

  it.each([-0.1, NaN, Infinity])('rejects a gap of %s', (value) => {
    expect(() =>
      validateProps({
        components: items(3),
        radius: 100,
        bgConfig: { gapAngle: value },
      })
    ).toThrow('bgConfig.gapAngle must be a finite number of at least 0');
  });

  describe('getSectorGapWarning', () => {
    const props = { components: items(3), radius: 100, weights: [1, 1, 98] };

    it('names the sectors the gap removes', () => {
      expect(
        getSectorGapWarning({ ...props, bgConfig: { gapAngle: 0.2 } })
      ).toContain('sector 1');
    });

    it('is quiet when every sector is wider than the gap', () => {
      expect(
        getSectorGapWarning({ ...props, bgConfig: { gapAngle: 0.01 } })
      ).toBeUndefined();
    });

    it('is quiet without a gap', () => {
      expect(getSectorGapWarning(props)).toBeUndefined();
    });
  });
});

describe('useAnimatedSectorPath with a trimmed sector', () => {
  // Both large-arc flags of a donut sector, which must never be blended.
  const flags = (path: string) => {
    const t = path.split(' ');
    return t.flatMap((token, i) => (token === 'A' ? [Number(t[i + 4])] : []));
  };

  it.each([0, 1, 4.1887902047863905, 5.5])(
    'keeps whole large-arc flags while the end angle sweeps from %s',
    async (startAngle) => {
      const value = rnAnimatedDriver.createValue(startAngle);
      let node: unknown;
      const Probe = () => {
        node = useAnimatedSectorPath({
          driver: rnAnimatedDriver,
          radius: 100,
          innerRadius: 40,
          startAngle,
          endAngle: value,
          center: { x: 0, y: 0 },
          trim: { start: 0.15, end: 0.15 },
        });
        return null;
      };
      await render(<Probe />);
      const path = node as { __getValue: () => string };

      for (let swept = 0; swept < 2 * Math.PI; swept += 0.001) {
        value.setValue(startAngle + swept);
        for (const flag of flags(path.__getValue())) {
          expect([0, 1]).toContain(flag);
        }
      }
    }
  );
});
