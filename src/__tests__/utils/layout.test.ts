import {
  getContainerLayout,
  getLargestLayout,
  hiddenElementProps,
} from '../../utils/layout';

describe('getLargestLayout', () => {
  it('takes the largest width and height separately', () => {
    expect(
      getLargestLayout([
        { width: 10, height: 40 },
        { width: 30, height: 5 },
      ])
    ).toEqual({ width: 30, height: 40 });
  });

  it('is zero for no layouts', () => {
    expect(getLargestLayout([])).toEqual({ width: 0, height: 0 });
  });

  it('skips slots that have not been measured yet', () => {
    expect(
      getLargestLayout([undefined, { width: 30, height: 5 }, undefined])
    ).toEqual({ width: 30, height: 5 });
  });
});

describe('getContainerLayout', () => {
  it('fits the whole circle and centres it when the sweep is at least half a turn', () => {
    expect(
      getContainerLayout({
        radius: 100,
        sweepAngle: Math.PI,
        largestComponentLayout: { width: 20, height: 30 },
      })
    ).toEqual({ minWidth: 220, minHeight: 230, justifyContent: 'center' });
  });

  it('fits one radius and aligns to the bottom for a smaller sweep', () => {
    expect(
      getContainerLayout({
        radius: 100,
        sweepAngle: Math.PI / 2,
        largestComponentLayout: { width: 20, height: 30 },
      })
    ).toEqual({ minWidth: 120, minHeight: 130, justifyContent: 'flex-end' });
  });
});

describe('hiddenElementProps', () => {
  it('lets a visible element take touches and be read by screen readers', () => {
    expect(hiddenElementProps(true, 'box-none')).toEqual({
      pointerEvents: 'box-none',
      accessibilityElementsHidden: false,
      importantForAccessibility: 'auto',
    });
  });

  it('stops a hidden element taking touches or being read', () => {
    expect(hiddenElementProps(false, 'box-none')).toEqual({
      pointerEvents: 'none',
      accessibilityElementsHidden: true,
      importantForAccessibility: 'no-hide-descendants',
    });
  });

  it('defaults to auto touches when visible', () => {
    expect(hiddenElementProps(true).pointerEvents).toBe('auto');
  });
});
