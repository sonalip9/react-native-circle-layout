# react-native-circle-layout

Open source React Native library for arranging components in a circular layout. Consumers pass child components and a radius; the library computes positions on the circle and renders children at the correct coordinates and angles.

**Repo:** `sonalip9/react-native-circle-layout`
**Package manager:** pnpm (workspaces)
**Language:** TypeScript
**Platforms:** iOS, Android, Web (via React Native Web)

## Commands

All commands are in [CONTRIBUTING.md](CONTRIBUTING.md#scripts). Before pushing, run the full CI check:

```sh
pnpm lint && pnpm typecheck && pnpm test && pnpm prepare
```

## Architecture

Components are positioned using polar-to-Cartesian conversion (x = -r·cosθ, y = -r·sinθ in screen coordinates, so angle 0 is leftward and angles increase clockwise). Each child is wrapped in `CircleLayoutComponent` which handles absolute positioning and animation. Shared layout/animation props flow via React Context rather than prop-drilling.

```
CircleLayout (validates props, ref prop)
  └─ CircleLayoutProvider
       └─ CircleLayoutContext     ← radius, startAngle, totalParts, componentAngles, sectorAngles, animationProps, animationDriver
            └─ CircleLayoutContent       ← provides VisibilityContext (visible prop or ref)
                 ├─ Bg[]          ← one per component; animated background sector (bgConfig)
                 │    └─ useAnimatedSectorPath ← derives SVG path from (possibly animated) radius/angle
                 └─ CircleLayoutArray
                      └─ CircleLayoutComponent[] ← one per child; handles position + animation
                           └─ useAnimation       ← per-axis Animated.Value (opacity, radius, radians)
                                └─ useCombinedAnimation ← parallel/sequence orchestration
```

**Key invariant:** `totalParts = components.length` for full circles, `components.length - 1` for partial arcs — so the last component lands exactly on `startAngle + sweepAngle`, not one step past it. The angles, including `weights`, are computed by `computeComponentAngles` in `src/utils/circle.ts`. See `docs/adr/0002-totalparts-invariant-for-partial-arcs.md`.

**Public API surface:** whatever `src/index.tsx` exports. The generated reference (`pnpm docs:api`, published at https://sonalip9.github.io/react-native-circle-layout/api/) lists it with types and defaults, so don't copy the list here.

## Agent skills

### Issue tracker

Issues live in GitHub Issues (`sonalip9/react-native-circle-layout`). Deferred work — "future update", "tech debt", "future enhancement" — should be filed as a GitHub issue. See `docs/agents/issue-tracker.md`.

### Triage labels

Default label vocabulary — needs-triage, needs-info, ready-for-agent, ready-for-human, wontfix. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context repo — one `CONTEXT.md` + `docs/adr/` at root. See `docs/agents/domain.md`.

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

Rules:

- For codebase questions ("how do I…", "where is…", "what does … do", adding or changing a component, how files relate), first run `graphify query "<question>"` when graphify-out/graph.json exists. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- Read source files only when modifying or debugging specific code, when the graph lacks the detail, or when it is missing or stale.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
