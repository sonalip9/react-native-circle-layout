import type SvgComponent from 'react-native-svg';
import type {
  Defs as DefsComponent,
  LinearGradient as LinearGradientComponent,
  Path as PathComponent,
  RadialGradient as RadialGradientComponent,
  Stop as StopComponent,
} from 'react-native-svg';

/**
 * The parts of `react-native-svg` the background sectors draw with.
 */
export type SvgComponents = {
  Svg: typeof SvgComponent;
  Path: typeof PathComponent;
  Defs: typeof DefsComponent;
  LinearGradient: typeof LinearGradientComponent;
  RadialGradient: typeof RadialGradientComponent;
  Stop: typeof StopComponent;
};

let loaded: SvgComponents | null | undefined;
let warnedMissing = false;

/**
 * Loads `react-native-svg`, an optional peer dependency that only the
 * background sectors need. Metro treats a `require` inside `try` as optional,
 * so apps without the package still bundle.
 * @returns The SVG components, or `null` when the package isn't installed.
 */
export function loadSvg(): SvgComponents | null {
  if (loaded === undefined) {
    try {
      // A require inside try is how Metro loads an optional dependency; a
      // static import would make the package required.
      type Svg = typeof import('react-native-svg');
      // eslint-disable-next-line @typescript-eslint/no-require-imports -- optional dependency, see above.
      const svg: Svg = require('react-native-svg');
      const { Defs, LinearGradient, Path, RadialGradient, Stop } = svg;
      loaded = {
        Svg: svg.default,
        Path,
        Defs,
        LinearGradient,
        RadialGradient,
        Stop,
      };
    } catch {
      loaded = null;
    }
  }
  return loaded;
}

/**
 * Warns, once per app run, that `bgConfig` was set but `react-native-svg`
 * isn't installed, so no background is drawn.
 */
export function warnMissingSvg(): void {
  if (warnedMissing) return;
  warnedMissing = true;
  console.warn(
    'react-native-circle-layout: bgConfig needs react-native-svg to draw the background sectors. Install react-native-svg; until then the components are placed without a background.'
  );
}
