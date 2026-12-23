# React Native Circle Layout

<!-- markdownlint-disable-next-line MD033 -->
<div align='center'>

![NPM Version](https://img.shields.io/npm/v/react-native-circle-layout) ![NPM Last Update](https://img.shields.io/npm/last-update/react-native-circle-layout) ![npms.io](https://img.shields.io/npm/dt/react-native-circle-layout) ![Licence](https://img.shields.io/github/license/sonalip9/react-native-circle-layout)
![Language](https://img.shields.io/github/languages/top/sonalip9/react-native-circle-layout) [![Lines of Code](https://img.shields.io/endpoint?url=https%3A%2F%2Ftokei.kojix2.net%2Fbadge%2Fgithub%2Fsonalip9%2Freact-native-circle-layout%2Flines)](https://tokei.kojix2.net/github/sonalip9/react-native-circle-layout) ![GitHub commit activity](https://img.shields.io/github/commit-activity/m/sonalip9/react-native-circle-layout) ![Codecov](https://img.shields.io/codecov/c/github/sonalip9/react-native-circle-layout)
[![install size](https://packagephobia.com/badge?p=react-native-circle-layout)](https://packagephobia.com/result?p=react-native-circle-layout) ![GitHub repo size](https://img.shields.io/github/repo-size/sonalip9/react-native-circle-layout)
![GitHub Repo stars](https://img.shields.io/github/stars/sonalip9/react-native-circle-layout?style=social)

</div>

Easily create any kind of a circular display of components - complete circle, semi-circle, quarter of a circle, or anything in between. Start anywhere, end anywhere. Animations? They're supported too. (Make sure you have the latest version.)

Don't sit to re-invent the wheel, doing all the math, when you can use `react-native-circle-layout`.

This library does the calculations to figure out where exactly it needs to place your elements so that they will be in a circular layout. Only minimal inputs required. See [this](#props) section for all inputs, and their defaults.

What each element is going to be is left to you - it can be an icon, a button, an image, literally anything.

Star the [project](https://github.com/sonalip9/react-native-circle-layout) to show your support if you liked it!

Share your project [in the discussions](https://github.com/sonalip9/react-native-circle-layout/discussions/29)!

<!-- markdownlint-disable MD033 -->
<div align='center'>
  <img src="docs/media/menu.gif" width="402" alt="Five round buttons fan out in a half circle from a plus button, then fold back into it">
</div>

## Gallery

Every image here is `CircleLayout` with plain views as children.

<img src="docs/media/arcs.png" width="402" alt="Dots arranged on a full circle, a half circle and a quarter circle">

**Any arc.** `sweepAngle` sets how much of the circle to cover and `startAngle` where it begins. The menu above is `sweepAngle={Math.PI}`.

<img src="docs/media/animations.gif" width="402" alt="Three rings of dots entering and leaving: one fades, one moves out from the centre, one travels round the circle">

**Entry and exit animations.** From left to right: `OPACITY`, `LINEAR` and `CIRCULAR`, set through `animationProps`.

<img src="docs/media/donut.gif" width="402" alt="A donut chart with five unequal sectors, each growing outwards in turn">

**Weighted sectors.** `weights` sizes each share, `bgConfig` draws the sectors and `selectedIndex` expands one. Needs `react-native-svg`.

<!-- markdownlint-enable MD033 -->

## Installation

```sh
npm install react-native-circle-layout
```

or

```sh
yarn add react-native-circle-layout
```

or

```sh
pnpm add react-native-circle-layout
```

The peer dependencies are React 19 or newer and React Native. To draw background sectors with `bgConfig`, also install `react-native-svg` 15:

```sh
npm install react-native-svg
```

Without it, `bgConfig` logs one warning and the components are placed without a background.

## Usage

```tsx
import { CircleLayout } from 'react-native-circle-layout';

const Example = () => {
  const components = [];
  for (let i = 0; i < 6; i++) {
    components.push(
      <View style={{ alignItems: 'center' }}>
        <View style={styles.circleLayoutComponent} />
        <Text>Point {i}</Text>
      </View>
    );
  }

  return <CircleLayout components={components} radius={100} />;
};
```

## API reference

The full API reference, with every type, default and example, is generated from the code comments: **[sonalip9.github.io/react-native-circle-layout/api](https://sonalip9.github.io/react-native-circle-layout/api/)**. The sections below are a short guide; the reference is the source of truth.

## Props

Angles are in radians. Angle 0 is the leftmost point of the circle (9 o'clock) and angles increase clockwise.

| Prop                            | Type                                                                                                           | Default            | What it does                                                                                            |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------- | ------------------ | ------------------------------------------------------------------------------------------------------- |
| `components`                    | `ReactNode[]`                                                                                                  | **required**       | The components to place on the circle.                                                                  |
| `radius`                        | `number`                                                                                                       | **required**       | The radius of the circle.                                                                               |
| `centerComponent`               | `ReactNode`                                                                                                    | none               | A component shown at the centre.                                                                        |
| `startAngle`                    | `number`                                                                                                       | `0`                | Where the first component goes.                                                                         |
| `sweepAngle`                    | `number`                                                                                                       | `2 * Math.PI`      | How much of the circle to cover, e.g. `Math.PI` for a semicircle.                                       |
| `weights`                       | `number[]`                                                                                                     | equal spacing      | One positive weight per component, to space them in proportion.                                         |
| `rotation`                      | `number` or animated value                                                                                     | none               | Turns the components and sectors round the centre. See [Rotation](#rotation).                           |
| `rotateItems`                   | `boolean`                                                                                                      | `false`            | Whether components turn with `rotation` instead of staying upright.                                     |
| `visible`                       | `boolean`                                                                                                      | none               | Shows or hides the components declaratively. While set, the ref methods do nothing.                     |
| `onShowEnd`                     | `() => void`                                                                                                   | none               | Called once the last entry animation has finished.                                                      |
| `onHideEnd`                     | `() => void`                                                                                                   | none               | Called once the last exit animation has finished.                                                       |
| `containerStyle`                | `StyleProp<ViewStyle>`                                                                                         | none               | Style for the whole layout's container.                                                                 |
| `centerComponentContainerStyle` | `StyleProp<ViewStyle>`                                                                                         | none               | Style for the centre component's container.                                                             |
| `animationProps`                | [`AnimationProps`](https://sonalip9.github.io/react-native-circle-layout/api/types/AnimationProps.html)        | none               | Entry, exit and layout-change animations.                                                               |
| `bgConfig`                      | [`BgConfig`](https://sonalip9.github.io/react-native-circle-layout/api/types/BgConfig.html)                    | none               | Background sectors behind the components. With no value, no background is drawn.                        |
| `animationDriver`               | [`AnimationDriver`](https://sonalip9.github.io/react-native-circle-layout/api/interfaces/AnimationDriver.html) | `rnAnimatedDriver` | The animation engine. The default uses React Native's `Animated`; pass your own to use another library. |
| `reduceMotion`                  | `'system' \| 'always' \| 'never'`                                                                              | `'system'`         | When to skip animations for people who turned on reduce motion. `'system'` follows the device setting.  |

### Animations

```tsx
import {
  AnimationCombinationType,
  AnimationType,
  CircleLayout,
} from 'react-native-circle-layout';

<CircleLayout
  components={components}
  radius={100}
  animationProps={{
    animationConfigs: {
      [AnimationType.OPACITY]: {
        duration: 500,
        easing: Easing.inOut(Easing.ease),
      },
      [AnimationType.LINEAR]: { duration: 500 },
    },
    animationCombinationType: AnimationCombinationType.PARALLEL,
    animationGap: 50,
  }}
/>;
```

`AnimationType` is `OPACITY` (fade), `LINEAR` (from the centre outwards) or `CIRCULAR` (along the circle from the first component). `AnimationCombinationType` is `PARALLEL` or `SEQUENCE`; a sequence follows the key order of `animationConfigs`.

When the device's reduce-motion setting is on, the layout skips these animations: components appear and disappear at once, and a selected background sector jumps to its `expandedOuterRadius`. Set `reduceMotion="never"` to keep animating anyway, or `"always"` to never animate.

To act when an animation is over, for example to remove a backdrop once a menu has closed, use `onShowEnd` and `onHideEnd`:

```tsx
<CircleLayout
  components={components}
  radius={100}
  animationProps={animationProps}
  visible={open}
  onHideEnd={() => setMounted(false)}
/>
```

Each is called once per change, after the last component and background sector has finished, whether `visible` or the ref made the change. Without `animationProps`, or while reduce motion skips the animations, they are called at once. An interrupted animation doesn't call the callback for the direction it left. A layout that mounts with `visible={true}` calls `onShowEnd`; one that mounts hidden doesn't call `onHideEnd`.

Entry and exit animations don't run again when `radius`, `startAngle`, `sweepAngle` or `weights` change. To animate those changes, set `layoutAnimationConfig`, which takes the same timing options:

```tsx
<CircleLayout
  components={components}
  radius={radius}
  weights={weights}
  bgConfig={bgConfig}
  animationProps={{
    animationConfigs: {},
    animationCombinationType: AnimationCombinationType.PARALLEL,
    layoutAnimationConfig: { duration: 300 },
  }}
/>
```

Items and background sectors move together from where they are, without `animationGap`. `startAngle` takes the shortest way round, and the container keeps the larger size until a shrink has finished. Without `layoutAnimationConfig`, or while reduce motion skips animations, everything jumps to its new place.

### Rotation

`rotation` turns the components and background sectors round the centre, clockwise, in radians. Components stay upright unless `rotateItems` is set. Unlike a change to `startAngle`, it doesn't place anything again, so it suits a wheel that follows a gesture. The library doesn't handle gestures; set the value from your own.

```tsx
const [rotation] = useState(() => new Animated.Value(0));

<CircleLayout components={components} radius={100} rotation={rotation} />;

// from a gesture
rotation.setValue(angle);
// or snap to a slot
Animated.spring(rotation, { toValue: slot, useNativeDriver: true }).start();
```

- Animate the value with `useNativeDriver: true`. Once a component has animated natively, React Native rejects a JavaScript-driven animation on the same value.
- A custom `animationDriver` takes its own animated values. Its `interpolate` must continue the line outside the range it samples, as React Native's does.
- While `rotation` is set, the container is sized for the whole circle, whatever the `sweepAngle`.
- The `angle` from `useCircleLayoutItem` doesn't include the rotation.

### Background

`bgConfig` takes `color`, `strokeColor`, `strokeWidth`, `innerRadius` and `outerRadius`. Each is a single value, an array with one value per component, or a function of the component index. A non-zero `innerRadius` draws a donut. `selectedIndex` with `expandedOuterRadius` grows one sector (a smaller `expandedOuterRadius` than a sector's resting outer radius shrinks it instead, and logs a warning in development), and `onSectorPress` is called with the index of a pressed sector.

## Methods

These methods are available via the `ref` prop on `CircleLayout`. They do nothing while the `visible` prop is set.

```tsx
const ref = useRef<CircleLayoutRef>(null);
<CircleLayout ref={ref} components={components} radius={100} />;

ref.current?.showComponents();
ref.current?.hideComponents();
```

- `showComponents()` shows every component, running the entry animation if `animationProps` is set.
- `hideComponents()` hides every component, running the exit animation if `animationProps` is set.

## Helpers

A component inside one of `components` can ask where it was placed:

```tsx
import { Text } from 'react-native';
import { useCircleLayoutItem } from 'react-native-circle-layout';

const Label = () => {
  const item = useCircleLayoutItem();
  if (!item) return null;
  // Turn the label so that its top faces away from the centre.
  const rotate = `${item.angle - Math.PI / 2}rad`;
  return <Text style={{ transform: [{ rotate }] }}>{item.index + 1}</Text>;
};
```

`useCircleLayoutItem` returns the item's `index`, the `count` of items, its `angle` and its `sectorAngle`, or `null` outside a layout's `components`.

The library also exports the geometry it uses, for your own layouts:

- `pointOnCircle`, `pointOnCircleX`, `pointOnCircleY` work out a point on a circle from a radius and an angle.
- All of these return `x` and `y` as offsets from the centre in screen coordinates, with angle 0 on the left and angles increasing clockwise, as `CircleLayout` does.
- `useCirclePosition` and `useCirclePositions` give the x, y and angle of one point or of `count` points, placed as `CircleLayout` places its components. They take the same `startAngle`, `sweepAngle` and `weights`, for example to label a donut chart.
- `rnAnimatedDriver` is the default animation driver, to wrap or extend.

See the [API reference](https://sonalip9.github.io/react-native-circle-layout/api/) for their signatures.

## Authors

- [@sonalip9](https://www.github.com/sonalip9)

## Contributing

See the [contributing guide](CONTRIBUTING.md) to learn how to contribute to the repository and the development workflow.

You can [report bugs or request a feature](https://github.com/sonalip9/react-native-circle-layout/issues) on GitHub.

## License

[MIT](LICENSE)

---

Made with [create-react-native-library](https://github.com/callstack/react-native-builder-bob)
