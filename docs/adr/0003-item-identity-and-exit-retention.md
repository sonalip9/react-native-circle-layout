# ADR-0003: Items are identified by element key, and removed ones are retained

**Status:** Accepted

## Decision

A component and its background sector are identified by the element's `key`, or by the index without one (`getItemIds`). A removed item stays rendered, with the element and placement it last had, until its exit animation ends (`mergePresence`).

Per-sector settings (`weights`, the arrays and functions in `bgConfig`, `selectedIndex`) stay positional.

## Rationale

Keying wrappers by index moved state between items, or remounted keyed ones, whenever a component other than the last was removed or moved.

Retaining removed items in the library, rather than asking the caller to keep them in `components`, keeps `components` as the single description of what is on the circle: angles, `weights` and the placement hooks only ever see current items.

## Consequences

- Remaining items take their new places at once (or over `layoutAnimationConfig`); an exiting item keeps its old one and is drawn underneath, so the two can overlap briefly.
- Added and removed items skip the `CIRCULAR` animation.
- A removed item's effect cleanups run after its exit, not at the render that removed it.
- Changing an element's `key` to reset it now exits the old one and enters the new one.
- An exiting item is not waited for by `onShowEnd` or `onHideEnd`.
