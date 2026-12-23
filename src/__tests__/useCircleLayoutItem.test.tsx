import { Text } from 'react-native';
import { render } from '@testing-library/react-native';

import {
  CircleLayout,
  useCircleLayoutItem,
  type CircleLayoutItem,
  type CircleLayoutProps,
} from '..';

const RADIUS = 100;

/** Records what the hook returned on each render, under a name. */
const seen = new Map<string, (CircleLayoutItem | null)[]>();

const Probe = ({ name }: { name: string }) => {
  const item = useCircleLayoutItem();
  seen.set(name, [...(seen.get(name) ?? []), item]);
  return <Text>{name}</Text>;
};

const latest = (name: string) => seen.get(name)!.at(-1)!;
const renders = (name: string) => seen.get(name)!.length;

const probes = (...names: string[]) =>
  names.map((name) => <Probe key={name} name={name} />);

/** One array for every render, as an app that memoizes its items would pass. */
const items = probes('a', 'b', 'c', 'd');

const layout = (props: Partial<CircleLayoutProps> = {}) => (
  <CircleLayout radius={RADIUS} components={items} {...props} />
);

const degrees = (radians: number) => Math.round((radians * 180) / Math.PI);

const placement = (name: string) => {
  const item = latest(name)!;
  return [item.index, degrees(item.angle), degrees(item.sectorAngle)];
};

describe('useCircleLayoutItem', () => {
  beforeEach(() => seen.clear());

  it('gives each item its index, the count, its angle and sector size', async () => {
    await render(layout());

    expect(['a', 'b', 'c', 'd'].map(placement)).toEqual([
      [0, 0, 90],
      [1, 90, 90],
      [2, 180, 90],
      [3, 270, 90],
    ]);
    expect(latest('d')!.count).toBe(4);
  });

  it('wraps angles that run past a full turn', async () => {
    await render(layout({ startAngle: Math.PI }));

    expect(['a', 'b', 'c', 'd'].map((name) => placement(name)[1])).toEqual([
      180, 270, 0, 90,
    ]);
  });

  it('keeps angles positive and sectors negative on a negative sweep', async () => {
    await render(
      layout({ components: probes('a', 'b', 'c'), sweepAngle: -Math.PI })
    );

    expect(['a', 'b', 'c'].map(placement)).toEqual([
      [0, 0, -90],
      [1, 270, -90],
      [2, 180, -90],
    ]);
  });

  it("gives each item its weight's share of the sweep", async () => {
    await render(
      layout({ components: probes('a', 'b', 'c'), weights: [1, 2, 3] })
    );

    expect(['a', 'b', 'c'].map(placement)).toEqual([
      [0, 0, 60],
      [1, 60, 120],
      [2, 180, 180],
    ]);
  });

  it('returns null outside a circle layout', async () => {
    await render(<Probe name="alone" />);

    expect(latest('alone')).toBeNull();
  });

  it('returns null in the center component', async () => {
    await render(layout({ centerComponent: <Probe name="center" /> }));

    expect(latest('center')).toBeNull();
  });

  it('gives a nested layout its own values, not the outer item’s', async () => {
    const nested = (
      <CircleLayout
        radius={RADIUS}
        components={probes('inner-0', 'inner-1')}
        centerComponent={<Probe name="inner-center" />}
      />
    );

    await render(layout({ components: [...probes('outer'), nested] }));

    expect(latest('inner-1')).toMatchObject({ index: 1, count: 2 });
    expect(latest('inner-center')).toBeNull();
  });

  it('updates when the layout moves the item', async () => {
    const { rerender } = await render(layout());

    await rerender(layout({ startAngle: Math.PI / 2 }));

    expect(placement('a')).toEqual([0, 90, 90]);
  });

  it('does not re-render an item whose placement has not changed', async () => {
    const { rerender } = await render(layout());
    const before = renders('b');

    await rerender(layout({ radius: 2 * RADIUS, visible: false }));

    expect(renders('b')).toBe(before);
  });
});
