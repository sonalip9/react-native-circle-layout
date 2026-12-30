# Upgrading from 1.x to 2.x

2.0.0 has one breaking change: the circle helpers return `x` and `y` with the opposite sign. If you only use `CircleLayout`, your components stay where they are.

This guide compares 1.8.0 with 2.7.0. If you are on an older 1.x version, update to 1.8.0 first, because the changes before it are not covered here.

| If your app uses | What to do |
| --- | --- |
| `CircleLayout` with a list that never changes | Nothing |
| `pointOnCircle`, `pointOnCircleX`, `pointOnCircleY`, `useCirclePosition` or `useCirclePositions` | [Check the sign](#1-check-the-sign-of-x-and-y) |
| The `angle` returned by the hooks | [Check negative start angles](#2-check-angle-if-startangle-is-negative) |
| `CircleLayout` with components that are added, removed or reordered | [Give them keys](#3-give-components-a-key-if-the-list-changes) |

## 1. Check the sign of x and y

In 1.x, angle 0 was the leftmost point for `CircleLayout` but the rightmost point for the helpers. Since 2.0.0 it is the leftmost point for both, so helper positions line up with your components.

For a radius of 100:

| Angle | 1.x helpers | 2.x helpers and `CircleLayout` |
| --- | --- | --- |
| `0` | `x: 100, y: 0` | `x: -100, y: 0` (left) |
| `Math.PI / 2` | `x: 0, y: 100` | `x: 0, y: -100` (top) |
| `Math.PI` | `x: -100, y: 0` | `x: 100, y: 0` (right) |
| `3 * Math.PI / 2` | `x: 0, y: -100` | `x: 0, y: 100` (bottom) |

The types are the same, so TypeScript does not flag the change. To find the code to check, search your source folder:

```sh
grep -rnE "pointOnCircle|useCirclePosition" src
```

### If you corrected the helpers to match CircleLayout

Remove the correction, or your points land on the opposite side. It is usually an offset of π or a flipped sign.

An offset in a hook:

```diff
 const labels = useCirclePositions({
   count: 6,
   radius: 100,
-  startAngle: Math.PI,
 });
```

An offset in a function:

```diff
-const { x, y } = pointOnCircle({ radius: 100, radians: angle + Math.PI });
+const { x, y } = pointOnCircle({ radius: 100, radians: angle });
```

A flipped sign:

```diff
-const style = { transform: [{ translateX: -x }, { translateY: -y }] };
+const style = { transform: [{ translateX: x }, { translateY: y }] };
```

### If you use the helpers without CircleLayout

Add π to keep your points where they were:

```diff
-const { x, y } = pointOnCircle({ radius: 100, radians: angle });
+const { x, y } = pointOnCircle({ radius: 100, radians: angle + Math.PI });
```

For the hooks, add it to `startAngle`. The `angle` they return moves by π too.

## 2. Check angle if startAngle is negative

Since 2.2.0, the hooks wrap `startAngle` to between 0 and 2π, as `CircleLayout` does. For a start angle outside that range, the `angle` they return can differ from 1.x by a full turn:

```ts
const [first] = useCirclePositions({
  count: 4,
  radius: 100,
  startAngle: -Math.PI / 2,
});

first.angle; // 1.x: -Math.PI / 2, since 2.2.0: 3 * Math.PI / 2
```

Both point the same way, so a rotation style looks the same. Check code that compares angles or animates between them.

## 3. Give components a key if the list changes

Since 2.6.0, `CircleLayout` follows each component by its `key`, so a component keeps its state when others are added, removed or reordered. In 1.x it went by position. Without a `key` it still does. Keys have to be unique: a repeated one logs a warning in development.

```diff
 <CircleLayout
   components={people.map((person) => (
-    <Avatar person={person} />
+    <Avatar key={person.id} person={person} />
   ))}
   radius={100}
 />
```

If `animationProps` has an `OPACITY` or `LINEAR` animation, you will also see these differences while the layout is shown:

- **Removed components animate out.** In 1.x they disappeared at once. Now they stay until the exit animation ends, so a test that expects one to be gone has to wait for it.
- **Without keys, the wrong component animates out.** Remove A from A, B, C and a second C fades out, because the last position is the one that went. Adding keys fixes it.
- **A new `key` animates.** If you change a `key` to reset a component, the old one now animates out while the new one animates in.
- **A custom `animationDriver` has to call `onComplete`.** Without that call from `start`, a removed component never leaves.

An added component also enters at its own angle now, without the `CIRCULAR` animation.

## What is new

The other additions in 2.x are off until you set them, such as `rotation`, `layoutAnimationConfig`, `onShowEnd`, and gaps, rounded corners and gradients for background sectors. The [README](../README.md#props) describes each one.
