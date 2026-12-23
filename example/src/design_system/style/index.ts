import { createTheme } from '@shopify/restyle';

/** Cobalt Dusk, the colour tokens of the "Sonali Parekh" design system. */
export const palette = {
  paper: '#FBF7F0',
  white: '#FFFFFF',
  ink: '#1B2B66',
  muted: '#4A5588',
  gelato: '#FBEFC9',
  blue: '#2E5AA7',
  plum: '#6B3F69',
  ember: '#DC5E48',
  emberText: '#B8432F',
  apricot: '#F8A24F',
  hairline: '#1B2B6629',
  transparent: 'transparent',
};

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

const buttonVariants = {
  defaults: {
    backgroundColor: 'blue',
    padding: 'm',
    borderRadius: 'm',
    alignItems: 'center',
    justifyContent: 'center',
    color: 'paper',
  },
  text: {
    backgroundColor: 'transparent',
    color: 'blue',
  },
  outlined: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: 'ink',
    color: 'ink',
  },
  contained: {},
};

const theme = createTheme({
  breakpoints: {},
  colors: palette,
  spacing: {
    xs: 4,
    s: 8,
    m: 16,
    l: 24,
    xl: 32,
  },
  borderRadii: {
    s: 4,
    m: 8,
    l: 10,
    xl: 99,
    full: 9999,
  },
  textVariants: {
    defaults: {
      color: 'ink',
      fontFamily: fonts.sans,
      fontSize: 16,
    },
    label: {
      color: 'ink',
      fontFamily: fonts.sansBold,
      fontSize: 14,
    },
    screenTitle: {
      color: 'ink',
      fontFamily: fonts.serif,
      fontSize: 20,
      lineHeight: 26,
    },
    screenSubtitle: {
      color: 'muted',
      fontFamily: fonts.sans,
      fontSize: 14,
    },
  },
  buttonVariants,
});

export type Theme = typeof theme;
export default theme;
