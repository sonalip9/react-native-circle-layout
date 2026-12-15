import { Text } from 'react-native';
import { render } from '@testing-library/react-native';

import type * as Index from '../index';
import type * as SvgModule from '../svg';

const items = (n: number) =>
  Array.from({ length: n }, (_, i) => <Text key={i}>Item {i}</Text>);

const withHidden = { includeHiddenElements: true };

/**
 * Loads a fresh copy of a module with `react-native-svg` missing, the way
 * Metro reports an optional dependency that isn't installed. React and React
 * Native stay shared with the test.
 * @param path The module to load.
 * @returns The module, loaded without `react-native-svg`.
 */
function loadWithoutSvg<T>(path: string): T {
  const react = jest.requireActual<object>('react');
  const reactNative = jest.requireActual<object>('react-native');
  let loaded: T | undefined;
  jest.isolateModules(() => {
    // Share this file's React and React Native so the fresh copy renders
    // with the same renderer as the test.
    jest.doMock('react', () => react);
    jest.doMock('react-native', () => reactNative);
    jest.doMock('react-native-svg', () => {
      throw new Error("Cannot find module 'react-native-svg'");
    });
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- the module has to load inside isolateModules to see the mock.
    loaded = require(path) as T;
  });
  return loaded!;
}

describe('react-native-svg as an optional peer', () => {
  let warn: jest.SpyInstance;

  beforeEach(() => {
    warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    warn.mockRestore();
    jest.dontMock('react');
    jest.dontMock('react-native');
    jest.dontMock('react-native-svg');
  });

  it('loads the SVG components when react-native-svg is installed', () => {
    const { loadSvg } = jest.requireActual<typeof SvgModule>('../svg');
    const svg = loadSvg();
    expect(svg).not.toBeNull();
    expect(svg?.Svg).toBeDefined();
    expect(svg?.Path).toBeDefined();
  });

  it('returns null when react-native-svg is missing', () => {
    const { loadSvg } = loadWithoutSvg<typeof SvgModule>('../svg');
    expect(loadSvg()).toBeNull();
  });

  it('places the components without a background when react-native-svg is missing', async () => {
    const { CircleLayout } = loadWithoutSvg<typeof Index>('../index');
    const screen = await render(
      <CircleLayout components={items(3)} radius={100} />
    );

    expect(screen.getByText('Item 2', withHidden)).toBeTruthy();
    expect(warn).not.toHaveBeenCalled();
  });

  it('skips the background and warns once when bgConfig is set without react-native-svg', async () => {
    const { CircleLayout } = loadWithoutSvg<typeof Index>('../index');
    const screen = await render(
      <CircleLayout
        components={items(3)}
        radius={100}
        bgConfig={{ color: 'red' }}
      />
    );
    await screen.rerender(
      <CircleLayout
        components={items(3)}
        radius={100}
        bgConfig={{ color: 'blue' }}
      />
    );

    expect(screen.getByText('Item 0', withHidden)).toBeTruthy();
    expect(
      screen.queryAllByTestId(/^circle-layout-bg-path-/, withHidden)
    ).toHaveLength(0);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]![0]).toMatch(/react-native-svg/);
  });

  it('warns only once for several layouts without react-native-svg', async () => {
    const { CircleLayout } = loadWithoutSvg<typeof Index>('../index');
    await render(
      <>
        <CircleLayout components={items(2)} radius={50} bgConfig={{}} />
        <CircleLayout components={items(2)} radius={50} bgConfig={{}} />
      </>
    );

    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('still draws the background when react-native-svg is installed', async () => {
    const { CircleLayout } = jest.requireActual<typeof Index>('../index');
    const screen = await render(
      <CircleLayout
        components={items(3)}
        radius={100}
        bgConfig={{ color: 'red' }}
      />
    );

    expect(
      screen.getAllByTestId(/^circle-layout-bg-path-/, withHidden)
    ).toHaveLength(3);
    expect(warn).not.toHaveBeenCalled();
  });
});
