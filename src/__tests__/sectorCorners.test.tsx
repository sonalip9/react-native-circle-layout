import { Text } from 'react-native';
import { render } from '@testing-library/react-native';

import { CircleLayout } from '../index';
import type { BgConfig } from '../types';
import { validateProps } from '../utils/validation';

const items = (n: number) =>
  Array.from({ length: n }, (_, i) => <Text key={i}>Item {i}</Text>);

const paths = async (bgConfig: BgConfig) => {
  const screen = await render(
    <CircleLayout components={items(3)} radius={100} bgConfig={bgConfig} />
  );
  return screen
    .getAllByTestId(/^circle-layout-bg-path-/, {
      includeHiddenElements: true,
    })
    .map((node) => node.props.d as string);
};

describe('bgConfig.cornerRadius', () => {
  it('rounds the sectors it is given for, one value per sector', async () => {
    const [sharp, rounded] = await paths({ cornerRadius: [0, 8, 0] });

    expect(sharp).not.toContain('A 8 8');
    expect(rounded).toContain('A 8 8');
  });

  it('leaves the path as it was at 0', async () => {
    expect(await paths({ cornerRadius: 0 })).toEqual(await paths({}));
  });

  it.each([-1, NaN, Infinity])('rejects a corner radius of %s', (value) => {
    expect(() =>
      validateProps({
        components: items(3),
        radius: 100,
        bgConfig: { cornerRadius: value },
      })
    ).toThrow(
      'bgConfig.cornerRadius at index 0 must be a finite number of at least 0'
    );
  });

  it('checks the length of an array of corner radii', () => {
    expect(() =>
      validateProps({
        components: items(3),
        radius: 100,
        bgConfig: { cornerRadius: [1, 2] },
      })
    ).toThrow('bgConfig.cornerRadius array length (2)');
  });
});
