import { Profiler } from 'react';
import { Text } from 'react-native';
import { render } from '@testing-library/react-native';

import { useVisibilityAnimation } from '../hooks/useVisibilityAnimation';
import { CircleLayout } from '../index';
import type { BgConfig, SectorGradient } from '../types';
import { validateProps } from '../utils/validation';

jest.mock('../hooks/useVisibilityAnimation', () => {
  const actual = jest.requireActual('../hooks/useVisibilityAnimation');
  return { useVisibilityAnimation: jest.fn(actual.useVisibilityAnimation) };
});

const hookCalls = useVisibilityAnimation as jest.MockedFunction<
  typeof useVisibilityAnimation
>;

const components = Array.from({ length: 3 }, (_, i) => (
  <Text key={i}>Item {i}</Text>
));

const gradient = (): SectorGradient => ({
  type: 'radial',
  stops: [
    { offset: 0, color: 'red' },
    { offset: 1, color: 'blue' },
  ],
});

const layout = (bgConfig: BgConfig) => (
  <Profiler id="layout" onRender={() => {}}>
    <CircleLayout components={components} radius={100} bgConfig={bgConfig} />
  </Profiler>
);

const sectorProps = async (bgConfig: BgConfig) => {
  const screen = await render(layout(bgConfig));
  return screen
    .getAllByTestId(/^circle-layout-bg-path-/, {
      includeHiddenElements: true,
    })
    .map((node) => node.props);
};

// Only the background sectors pass `useNativeDriver: false`.
const sectorRenders = () =>
  hookCalls.mock.calls.filter(([props]) => props.useNativeDriver === false)
    .length;

describe('bgConfig.gradient', () => {
  beforeEach(() => hookCalls.mockClear());

  it('fills and outlines each sector differently from the solid colour', async () => {
    const [solid] = await sectorProps({ color: 'green' });
    const [filled] = await sectorProps({
      color: 'green',
      gradient: gradient(),
    });

    expect(filled!.fill).not.toEqual(solid!.fill);
    expect(filled!.stroke).toEqual(filled!.fill);
  });

  it('keeps a stroke colour that was asked for', async () => {
    const [solid] = await sectorProps({ strokeColor: 'black' });
    const [filled] = await sectorProps({
      strokeColor: 'black',
      gradient: gradient(),
    });

    expect(filled!.stroke).toEqual(solid!.stroke);
  });

  it('gives each sector its own definition', async () => {
    const sectors = await sectorProps({ gradient: gradient() });

    expect(new Set(sectors.map((p) => JSON.stringify(p.fill))).size).toBe(3);
  });

  it('does not re-render sectors for an equal gradient object', async () => {
    const screen = await render(layout({ gradient: gradient() }));
    const before = sectorRenders();

    await screen.rerender(layout({ gradient: gradient() }));

    expect(sectorRenders()).toBe(before);
  });

  it('re-renders sectors when the gradient changes', async () => {
    const screen = await render(layout({ gradient: gradient() }));
    const before = sectorRenders();

    await screen.rerender(
      layout({ gradient: { ...gradient(), type: 'linear' } })
    );

    expect(sectorRenders()).toBeGreaterThan(before);
  });

  it('rejects a gradient that cannot be drawn', () => {
    expect(() =>
      validateProps({
        components,
        radius: 100,
        bgConfig: { gradient: { type: 'radial', stops: [] } },
      })
    ).toThrow('bgConfig.gradient at index 0 needs at least 2 stops');
  });
});
