# ADR-0002: totalParts invariant for partial arcs

**Status:** Accepted

## Decision

`totalParts = components.length` for full circles (`sweepAngle === 2π`), but `components.length - 1` for partial arcs (`sweepAngle !== 2π`).

## Rationale

Each component is placed at angle `startAngle + sweepAngle * (index / totalParts)`.

**Full circle case:** The last component at `index = n-1` must NOT land on the same position as the first component at `index = 0`. Using `totalParts = n` spaces them evenly and the gap between the last and first component closes the circle naturally.

**Partial arc case:** The last component at `index = n-1` MUST land exactly on `startAngle + sweepAngle` (the arc's endpoint). Using `totalParts = n-1` achieves this:

```
angle[n-1] = startAngle + sweepAngle * ((n-1) / (n-1))
           = startAngle + sweepAngle
```

Using `totalParts = n` would place the last component one step short of the endpoint, leaving the arc's end position empty.

### With `weights`

When `weights` has one entry per component, each component owns a share of the sweep in proportion to its weight, and sits at the start of its share:

```
angle[i] = startAngle + Σ(j < i) sector[j]
sector[i] = effectiveSweep * (weight[i] / totalWeight)
```

The same invariant holds through `effectiveSweep`:

- **Full circle:** `effectiveSweep = sweepAngle`, so the last share ends where the first begins.
- **Partial arc:** `effectiveSweep = sweepAngle * totalWeight / (totalWeight - weight[n-1])`, so the shares before the last one add up to exactly `sweepAngle` and the last component lands on `startAngle + sweepAngle`. Equal weights reduce this to the `n-1` rule above.

## Consequences

- This logic lives in `computeComponentAngles` (with `computeSectorAngles`) in `src/utils/circle.ts`, which `CircleLayoutProvider` and the `useCirclePosition(s)` hooks call
- Any code that needs per-component angles must read `componentAngles` and `sectorAngles` from context (or call `computeComponentAngles`), not derive them from `components.length` directly
- Adding or removing components changes `totalParts` and thus repositions all components — this is expected behaviour
