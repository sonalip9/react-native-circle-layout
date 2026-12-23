# Domain Context — react-native-circle-layout

## Glossary

| Term | Definition |
|---|---|
| circle layout | Container component that positions children on a circle, evenly or in proportion to `weights` |
| sweep angle | Arc in radians the layout spans; default `2π` (full circle). Prop: `sweepAngle` |
| start angle | Radian offset, clockwise, of the first component from the 9 o'clock position (0 = leftward). The same convention applies to every angle in the library. Prop: `startAngle` |
| total parts | Number of angular divisions used for even spacing. `n` for full circles, `n-1` for partial arcs. See ADR-0002 |
| weights | Optional per-component numbers that size each component's share of the sweep. Prop: `weights` |
| sector | The wedge of background drawn behind one component when `bgConfig` is set |
| polar-to-Cartesian | Coordinate transform `x = -r·cosθ, y = -r·sinθ` (screen coordinates, so angle 0 is leftward) used to position each component. Implemented in `src/utils/circle.ts` |
| entry animation | Transition played when components are shown, by `visible={true}` or `showComponents()` on the ref |
| exit animation | Transition played when components are hidden, by `visible={false}` or `hideComponents()` on the ref |
| item id | What identifies a component and its sector across renders: the element's `key`, or its index without one. See ADR-0003 |
| exiting item | A component removed from `components` that stays rendered until its exit animation ends |
| layout animation | Transition played when `radius`, `startAngle`, `sweepAngle` or `weights` change. Opt-in with `animationProps.layoutAnimationConfig` |
| rotation | Offset in radians, clockwise, that turns the components and sectors after they are placed. Components stay upright unless `rotateItems`. May be an animated node. Prop: `rotation` |
| animation gap | Millisecond delay between consecutive component animations (`animationProps.animationGap`) |
| animation combination type | Whether multiple animation types run in `PARALLEL` or `SEQUENCE` (`AnimationCombinationType`) |
| center component | Optional component rendered at the centre of the circle. Prop: `centerComponent` |

## Preferred terminology

- "sweep angle" not "arc angle"
- "radians" not "degrees" — all angular values throughout the codebase are in radians
- "entry/exit animation" not "show/hide animation"
- "circle layout component" (the wrapper, `CircleLayoutComponent`) vs "circle layout" (the public `CircleLayout` component)

## Example app runtime

- The example app in `example/` uses React 19; `example/package.json` has the exact version.
- React 19 APIs are valid there, including context provider shorthand (`<Context value={...}>`) and `use` for consuming context.
- If you are reading older React docs, prefer the React 19 reference when reviewing the example app.

## What this library does NOT do

- Does not handle gestures or taps on child components. The only press it handles is a tap on a background sector (`bgConfig.onSectorPress`)
- Does not own visibility state. Consumers drive it, either declaratively with the `visible` prop or imperatively via the ref
- Does not lay components out on anything but a circle or arc (no ellipses or spirals)
