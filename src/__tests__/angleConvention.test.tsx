import { Text } from 'react-native';
import { render, renderHook } from '@testing-library/react-native';

import { readPlacement } from '../__fixtures__/placement';
import {
  CircleLayout,
  pointOnCircle,
  useCirclePosition,
  useCirclePositions,
} from '..';

const RADIUS = 100;
const LABELS = ['A', 'B', 'C', 'D'];
/** Where four evenly spaced points sit on screen: left, top, right, bottom. */
const EXPECTED = [
  { x: -RADIUS, y: 0 },
  { x: 0, y: -RADIUS },
  { x: RADIUS, y: 0 },
  { x: 0, y: RADIUS },
];

const expectPoint = (
  actual: { x: number; y: number },
  expected: { x: number; y: number }
) => {
  expect(actual.x).toBeCloseTo(expected.x, 5);
  expect(actual.y).toBeCloseTo(expected.y, 5);
};

describe('angle 0 points left everywhere', () => {
  it('CircleLayout places its components clockwise from the left', async () => {
    const screen = await render(
      <CircleLayout
        visible
        radius={RADIUS}
        components={LABELS.map((label) => (
          <Text key={label}>{label}</Text>
        ))}
      />
    );

    LABELS.forEach((label, i) => {
      // Components and center have no measured size here, so the placement
      // read back is the on-screen offset from the center.
      expectPoint(
        readPlacement(screen.getByText(label, { includeHiddenElements: true })),
        EXPECTED[i]!
      );
    });
  });

  it('pointOnCircle returns the same points', () => {
    EXPECTED.forEach((expected, i) => {
      expectPoint(
        pointOnCircle({ radius: RADIUS, radians: (i * Math.PI) / 2 }),
        expected
      );
    });
  });

  it('useCirclePositions returns the same points', async () => {
    const { result } = await renderHook(() =>
      useCirclePositions({ count: 4, radius: RADIUS })
    );

    result.current.forEach((position, i) => {
      expectPoint(position, EXPECTED[i]!);
    });
  });

  it('useCirclePosition returns the same point', async () => {
    const { result } = await renderHook(() =>
      useCirclePosition({ index: 1, count: 4, radius: RADIUS })
    );

    expectPoint(result.current, EXPECTED[1]!);
  });
});
