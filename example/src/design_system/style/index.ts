import { createTheme, useTheme } from '@shopify/restyle';
import { useMemo } from 'react';

import { darkColors, lightColors, type Colors } from './tokens';

export type { ColorName, Colors } from './tokens';

/**
 * The brand families. Each weight is its own family on native, so pick the
 * family and leave `fontWeight` unset.
 */
export const fonts = {
  serif: 'LibreBaskerville_700Bold',
  sans: 'AtkinsonHyperlegible_400Regular',
  sansBold: 'AtkinsonHyperlegible_700Bold',
  mono: 'FiraCode_400Regular',
};

/** The `ui-*` type styles. Line heights are whole points. */
export const type = {
  displayPhone: { fontFamily: fonts.serif, fontSize: 28, lineHeight: 32 },
  title: { fontFamily: fonts.serif, fontSize: 26, lineHeight: 33 },
  heading: { fontFamily: fonts.serif, fontSize: 20, lineHeight: 26 },
  body: { fontFamily: fonts.sans, fontSize: 16, lineHeight: 24 },
  bodySm: { fontFamily: fonts.sans, fontSize: 14, lineHeight: 21 },
  button: { fontFamily: fonts.sansBold, fontSize: 16, lineHeight: 21 },
  label: {
    fontFamily: fonts.sansBold,
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: 0.28,
  },
  caption: { fontFamily: fonts.sans, fontSize: 12, lineHeight: 16 },
  code: { fontFamily: fonts.mono, fontSize: 15, lineHeight: 23 },
};

export const space = {
  xs: 4,
  s: 8,
  sm: 12,
  m: 16,
  l: 24,
  xl: 32,
  xxl: 48,
};

export const radii = { s: 4, m: 8, l: 10, pill: 99, full: 9999 };

/** Minimum height of buttons, inputs and tap targets. */
export const CONTROL_MIN = 48;

const createAppTheme = (colors: Colors) =>
  createTheme({
    breakpoints: {},
    colors,
    spacing: space,
    borderRadii: radii,
    textVariants: {
      defaults: { color: 'textPrimary', ...type.body },
      label: { color: 'textPrimary', ...type.label },
      screenTitle: { color: 'textPrimary', ...type.displayPhone },
      screenSubtitle: { color: 'textSecondary', ...type.bodySm },
    },
  });

export const lightTheme = createAppTheme(lightColors);
export const darkTheme = createAppTheme(darkColors);

export type Theme = typeof lightTheme;

/**
 * Builds styles from the current theme's colours.
 * @param createStyles A module-level factory, so that the result is memoised.
 * @returns The styles for the current theme.
 */
export function useThemedStyles<T>(createStyles: (colors: Colors) => T): T {
  const { colors } = useTheme<Theme>();
  return useMemo(() => createStyles(colors), [colors, createStyles]);
}
