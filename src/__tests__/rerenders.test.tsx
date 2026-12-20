import { Profiler } from 'react';
import { Text } from 'react-native';
import { act, fireEvent, render } from '@testing-library/react-native';

import { CircleLayout } from '../CircleLayout';
import { useVisibilityAnimation } from '../hooks/useVisibilityAnimation';

jest.mock('../hooks/useVisibilityAnimation', () => {
  const actual = jest.requireActual('../hooks/useVisibilityAnimation');
  return { useVisibilityAnimation: jest.fn(actual.useVisibilityAnimation) };
});

const hookCalls = useVisibilityAnimation as jest.MockedFunction<
  typeof useVisibilityAnimation
>;

const layoutEvent = (width: number, height: number) => ({
  nativeEvent: { layout: { x: 0, y: 0, width, height } },
});

const components = [0, 1, 2].map((i) => (
  <Text key={i} testID={`item-${i}`}>
    Item {i}
  </Text>
));

const renderLayout = async (onCommit: () => void) =>
  render(
    <Profiler id="layout" onRender={onCommit}>
      <CircleLayout
        components={components}
        radius={100}
        visible
        centerComponent={<Text testID="center">Center</Text>}
      />
    </Profiler>
  );

const callsFor = (index: number) =>
  hookCalls.mock.calls.filter(([props]) => props.index === index).length;

// Only the background sectors pass `useNativeDriver: false`.
const sectorCallsFor = (index: number) =>
  hookCalls.mock.calls.filter(
    ([props]) => props.index === index && props.useNativeDriver === false
  ).length;

describe('re-renders on layout', () => {
  beforeEach(() => hookCalls.mockClear());

  it('does not re-render when a component reports the same size again', async () => {
    const onCommit = jest.fn();
    const { getByTestId } = await renderLayout(onCommit);
    await act(() =>
      fireEvent(getByTestId('item-0'), 'layout', layoutEvent(20, 10))
    );
    const commits = onCommit.mock.calls.length;

    await act(() =>
      fireEvent(getByTestId('item-0'), 'layout', layoutEvent(20, 10))
    );

    expect(onCommit.mock.calls.length).toBe(commits);
  });

  it('does not re-render when the center reports the same size again', async () => {
    const onCommit = jest.fn();
    const { getByTestId } = await renderLayout(onCommit);
    await act(() =>
      fireEvent(getByTestId('center'), 'layout', layoutEvent(30, 30))
    );
    const commits = onCommit.mock.calls.length;

    await act(() =>
      fireEvent(getByTestId('center'), 'layout', layoutEvent(30, 30))
    );

    expect(onCommit.mock.calls.length).toBe(commits);
  });

  it('does not re-render other components when one smaller than the largest resizes', async () => {
    const { getByTestId } = await renderLayout(() => {});
    await act(() =>
      fireEvent(getByTestId('item-1'), 'layout', layoutEvent(40, 40))
    );
    const before = callsFor(2);

    await act(() =>
      fireEvent(getByTestId('item-0'), 'layout', layoutEvent(10, 10))
    );

    expect(callsFor(2)).toBe(before);
  });
});

describe('re-renders of background sectors', () => {
  beforeEach(() => hookCalls.mockClear());

  const sectorLayout = (color: string[], containerStyle: object = {}) => (
    <CircleLayout
      components={components}
      radius={100}
      bgConfig={{ color }}
      containerStyle={containerStyle}
    />
  );

  it('does not re-render sectors when the parent re-renders with the same config', async () => {
    const color = ['red', 'green', 'blue'];
    const { rerender } = await render(sectorLayout(color));
    const before = [0, 1, 2].map(sectorCallsFor);

    await rerender(sectorLayout([...color], { padding: 1 }));

    expect([0, 1, 2].map(sectorCallsFor)).toEqual(before);
  });

  it('re-renders only the sector whose config changed', async () => {
    const { rerender } = await render(sectorLayout(['red', 'green', 'blue']));
    const before = [0, 1, 2].map(sectorCallsFor);

    await rerender(sectorLayout(['red', 'black', 'blue']));

    const after = [0, 1, 2].map(sectorCallsFor);
    expect(after[0]).toBe(before[0]);
    expect(after[1]).toBeGreaterThan(before[1]!);
    expect(after[2]).toBe(before[2]);
  });
});
