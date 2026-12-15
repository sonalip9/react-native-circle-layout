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
