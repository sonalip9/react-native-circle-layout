# Graph Report - react-native-circle-layout  (2026-12-23)

## Corpus Check
- 122 files · ~72,475 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 8 file(s) not represented in the graph (top: (none) 7, .css 1)

## Summary
- 911 nodes · 1579 edges · 80 communities (58 shown, 22 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 17 edges (avg confidence: 0.86)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `e0f09c59`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- devDependencies
- circle.ts
- app/index.tsx
- compilerOptions
- dependencies
- expo
- useCombinedAnimation.test.tsx
- Props
- Contributing Guide
- compilerOptions
- Domain Context - react-native-circle-layout
- package.json
- Triage Labels mapping
- CircleLayoutComponent.test.tsx
- CircleLayout (exported component)
- CircleLayoutContext
- CircularNavMenu.tsx
- CircleLayoutProvider
- src/index.tsx (public API)
- release-it
- CircleLayout Component
- AnimationProps (type)
- Contributor Covenant Code of Conduct
- scripts
- Domain Docs
- @testing-library/react-native
- Triage Labels
- Domain Context — react-native-circle-layout
- jest
- Issue tracker: GitHub
- prettier
- create-react-native-library
- exports
- Issue Tracker Agent Skill
- peerDependencies
- eslint.config.mjs
- Android Icon Foreground (Adaptive Icon Layer)
- Android Monochrome Icon (App Logo - Arrow/Chevron Mark)
- Example App Favicon (favicon.png)
- App Icon (icon.png)
- Splash Icon (Concentric Circles)
- Bug Report Issue Template
- build-library job
- lint job
- test job
- Deploy Pages Workflow
- EAS Build Workflow
- Release Workflow (npm-publish)
- react-native-builder-bob
- publishConfig
- repository
- tsconfig.build.json
- example/package.json
- rnAnimatedDriver.ts
- CLAUDE.md project instructions
- MotiIntegration.tsx
- Issue Template Config
- GestureSelector.tsx
- NestedRingMenu.tsx
- src/index.tsx
- ReanimatedDriver.tsx
- src/types.ts
- CircleLayout
- MediaReel.tsx
- AnimationDriver
- turbo.json
- CircleLayout.test.tsx
- typedoc.json
- rerenders.test.tsx
- atoms/index.ts
- DriverMetrics.tsx
- ADR-0002: totalParts invariant for partial arcs
- CircleLayoutArray.test.tsx
- ADR-0001: Imperative ref API for show/hide
- commitlint
- peerDependenciesMeta
- bugs

## God Nodes (most connected - your core abstractions)
1. `AnimationDriver` - 30 edges
2. `compilerOptions` - 24 edges
3. `AnimationType` - 21 edges
4. `CircleLayout()` - 20 edges
5. `rnAnimatedDriver` - 18 edges
6. `Box` - 17 edges
7. `compilerOptions` - 16 edges
8. `@testing-library/react-native` - 16 edges
9. `expo` - 15 edges
10. `AnimationCombinationType` - 14 edges

## Surprising Connections (you probably didn't know these)
- `pnpm Workspace Config` --conceptually_related_to--> `CircleLayout Component`  [INFERRED]
  pnpm-workspace.yaml → AGENTS.md
- `example package` --conceptually_related_to--> `example app`  [INFERRED]
  pnpm-workspace.yaml → CONTRIBUTING.md
- `OrbitRing()` --calls--> `useCirclePositions()`  [EXTRACTED]
  example/src/app/OrbitalAnimation.tsx → src/hooks/useCirclePositions.ts
- `CLAUDE.md project instructions` --conceptually_related_to--> `graphify query/path/explain workflow`  [INFERRED]
  CLAUDE.md → .github/copilot-instructions.md
- `build-web job` --references--> `example app`  [EXTRACTED]
  .github/workflows/ci.yml → CONTRIBUTING.md

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Agent Skills System** — docs_agents_issue_tracker, agents_triage_labels, agents_domain_docs, agents_github_issues [EXTRACTED 1.00]

## Communities (80 total, 22 thin omitted)

### Community 0 - "devDependencies"
Cohesion: 0.06
Nodes (34): devDependencies, commitlint, @commitlint/config-conventional, del-cli, eslint, @eslint-community/eslint-plugin-eslint-comments, @eslint/compat, eslint-config-prettier (+26 more)

### Community 1 - "circle.ts"
Cohesion: 0.06
Nodes (54): ADR-0002, asAnimatedProp(), Bg, CircleLayoutArray(), CircleLayoutComponent, CircleLayoutContent(), CircleLayoutContext, deriveSectorPath() (+46 more)

### Community 2 - "app/index.tsx"
Cohesion: 0.07
Nodes (47): Action, colorOptions, initialState, Playground(), reducer(), State, AppContext, AppContextValue (+39 more)

### Community 3 - "compilerOptions"
Cohesion: 0.07
Nodes (26): compilerOptions, allowUnreachableCode, allowUnusedLabels, customConditions, esModuleInterop, forceConsistentCasingInFileNames, jsx, lib (+18 more)

### Community 4 - "dependencies"
Cohesion: 0.08
Nodes (24): dependencies, expo, expo-constants, @expo/dom-webview, expo-linking, @expo/metro-runtime, expo-router, expo-splash-screen (+16 more)

### Community 5 - "expo"
Cohesion: 0.06
Nodes (30): backgroundColor, backgroundImage, foregroundImage, monochromeImage, adaptiveIcon, package, predictiveBackGestureEnabled, projectId (+22 more)

### Community 6 - "useCombinedAnimation.test.tsx"
Cohesion: 0.21
Nodes (5): useAnimation(), useCombinedAnimation, baseContext, HookResult, jsDriver

### Community 7 - "Props"
Cohesion: 0.08
Nodes (25): AnimationCombinationType, AnimationConfig, `animationProps`, AnimationProps, AnimationType, Authors, `bgConfig`, BgConfig (+17 more)

### Community 8 - "Contributing Guide"
Cohesion: 0.13
Nodes (18): Contributing Guide, Conventional Commits specification, example app, pnpm workspaces, release-it, build-web job, CI Workflow, build job (deploy-pages) (+10 more)

### Community 9 - "compilerOptions"
Cohesion: 0.10
Nodes (20): compilerOptions, allowUnreachableCode, allowUnusedLabels, forceConsistentCasingInFileNames, noFallthroughCasesInSwitch, noImplicitReturns, noImplicitUseStrict, noStrictGenericChecks (+12 more)

### Community 10 - "Domain Context - react-native-circle-layout"
Cohesion: 0.18
Nodes (11): animation gap, center component, circle layout (glossary term), Domain Context - react-native-circle-layout, polar-to-Cartesian, start angle, sweep angle, total parts (+3 more)

### Community 11 - "package.json"
Cohesion: 0.06
Nodes (31): author, description, files, homepage, react, react-native, react-native-svg, keywords (+23 more)

### Community 12 - "Triage Labels mapping"
Cohesion: 0.33
Nodes (6): needs-info label, needs-triage label, ready-for-agent label, ready-for-human label, Triage Labels mapping, wontfix label

### Community 13 - "CircleLayoutComponent.test.tsx"
Cohesion: 0.27
Nodes (5): baseContext, zeroCenterLayout, context, CircleLayoutContextType, VisibilityContext

### Community 14 - "CircleLayout (exported component)"
Cohesion: 0.29
Nodes (7): entry animation, exit animation, CircleLayout (exported component), CircleLayoutRef (type), hideComponents(), react-native-circle-layout README, showComponents()

### Community 15 - "CircleLayoutContext"
Cohesion: 0.20
Nodes (10): Bg (Background Sector), Bg[] (background sectors), CircleLayoutArray, CircleLayoutComponent (wrapper), CircleLayoutContent, CircleLayoutContext, useAnimatedSectorPath, useAnimation (+2 more)

### Community 16 - "CircularNavMenu.tsx"
Cohesion: 0.31
Nodes (7): CircularNavMenu(), NAV_ITEMS, styles, ScreenHeader(), useCircleVisibilityRef(), sequenceAnimation(), CircleLayoutRef

### Community 17 - "CircleLayoutProvider"
Cohesion: 0.40
Nodes (5): ADR 0002 - totalParts Invariant for Partial Arcs, CircleLayoutProvider, React Context for Shared Props, totalParts invariant, totalParts Invariant for Partial Arcs

### Community 18 - "src/index.tsx (public API)"
Cohesion: 0.25
Nodes (8): AnimationCombinationType, AnimationConfig, AnimationType, BgConfig, CircleLayoutProps, CircleLayoutRef, src/index.tsx (public API), animation combination type (glossary)

### Community 19 - "release-it"
Cohesion: 0.17
Nodes (12): commitMessage, tagName, release, publish, @release-it/conventional-changelog, name, release-it, preset (+4 more)

### Community 20 - "CircleLayout Component"
Cohesion: 0.33
Nodes (6): CircleLayout Component, Polar-to-Cartesian Conversion, Public API Surface, useAnimation Hook, useCombinedAnimation Hook, pnpm Workspace Config

### Community 21 - "AnimationProps (type)"
Cohesion: 0.33
Nodes (6): AnimationCombinationType (enum, README), AnimationConfig (type, README), AnimationProps (type), AnimationType (enum, README), BgConfig (type, README), CircleLayoutProps (type)

### Community 22 - "Contributor Covenant Code of Conduct"
Cohesion: 0.06
Nodes (27): Agent skills, Architecture, Commands, Domain docs, graphify, Issue tracker, Triage labels, react-native-circle-layout (+19 more)

### Community 23 - "scripts"
Cohesion: 0.22
Nodes (9): scripts, clean, docs:api, example, lint, prepare, release, test (+1 more)

### Community 24 - "Domain Docs"
Cohesion: 0.33
Nodes (5): Before exploring, read these, Domain Docs, File structure, Flag ADR conflicts, Use the glossary's vocabulary

### Community 25 - "@testing-library/react-native"
Cohesion: 0.22
Nodes (4): @testing-library/react-native, EXPECTED, LABELS, withHidden

### Community 27 - "Domain Context — react-native-circle-layout"
Cohesion: 0.33
Nodes (5): Domain Context — react-native-circle-layout, Example app runtime, Glossary, Preferred terminology, What this library does NOT do

### Community 28 - "jest"
Cohesion: 0.33
Nodes (6): jest, modulePathIgnorePatterns, preset, setupFilesAfterEnv, testPathIgnorePatterns, transformIgnorePatterns

### Community 29 - "Issue tracker: GitHub"
Cohesion: 0.29
Nodes (6): Conventions, Issue tracker: GitHub, Triggers that should create an issue, When a skill says "fetch the relevant ticket", When a skill says "publish to the issue tracker", gh CLI

### Community 30 - "prettier"
Cohesion: 0.33
Nodes (6): prettier, quoteProps, singleQuote, tabWidth, trailingComma, useTabs

### Community 31 - "create-react-native-library"
Cohesion: 0.40
Nodes (5): create-react-native-library, languages, tools, type, version

### Community 33 - "Issue Tracker Agent Skill"
Cohesion: 0.50
Nodes (5): gh CLI for Issue Operations, GitHub Issues (sonalip9/react-native-circle-layout), Triage Labels, Issue Tracker Agent Skill, AGENTS.md - Project Documentation

### Community 34 - "peerDependencies"
Cohesion: 0.50
Nodes (4): peerDependencies, react, react-native, react-native-svg

### Community 35 - "eslint.config.mjs"
Cohesion: 0.15
Nodes (12): flatCompat, @eslint-community/eslint-plugin-eslint-comments, @eslint/compat, eslint-config-prettier, @eslint/eslintrc, @eslint/js, eslint-plugin-jest, eslint-plugin-jsdoc (+4 more)

### Community 51 - "react-native-builder-bob"
Cohesion: 0.50
Nodes (4): react-native-builder-bob, output, source, targets

### Community 52 - "publishConfig"
Cohesion: 0.67
Nodes (3): publishConfig, access, registry

### Community 53 - "repository"
Cohesion: 0.67
Nodes (3): repository, type, url

### Community 54 - "tsconfig.build.json"
Cohesion: 0.50
Nodes (3): ./tsconfig, exclude, extends

### Community 55 - "example/package.json"
Cohesion: 0.05
Nodes (40): config, framerMotionBundle, fs, { getDefaultConfig }, motiDir, path, root, { withMetroConfig } (+32 more)

### Community 56 - "rnAnimatedDriver.ts"
Cohesion: 0.16
Nodes (11): rnAnimatedDriver, RNAnimationConfig, AnimatedNode, DriverComposite, DriverConfig, DriverValue, AnimationArgs, AnimationConfig (+3 more)

### Community 58 - "MotiIntegration.tsx"
Cohesion: 0.18
Nodes (9): AnimatedPressable, FAB_SPRING, ICONS, ITEM_ANIMATION, METRICS_ITEMS, MotiIntegration(), PRESS_SPRING, styles (+1 more)

### Community 60 - "GestureSelector.tsx"
Cohesion: 0.14
Nodes (18): AnimPressable, AnimView, angleAt(), COLORS, GestureSelector(), nearestEquivalentAngle(), nearestSnap(), normalizeAngle() (+10 more)

### Community 61 - "NestedRingMenu.tsx"
Cohesion: 0.23
Nodes (11): Component(), Icon, icons, NestedRingMenu(), RING_ANIMATION, subIcons, Icon, RadialMenu() (+3 more)

### Community 62 - "src/index.tsx"
Cohesion: 0.13
Nodes (16): DATA, styles, TOTAL, AnimationConfigs, Equal, AnimationCombinationType, PARALLEL, SEQUENCE (+8 more)

### Community 63 - "ReanimatedDriver.tsx"
Cohesion: 0.21
Nodes (12): createSpringDriver(), deriveSharedValue(), DriverNode, ICONS, METRICS_ITEMS, PRESETS, readNumber(), ReanimatedDriver() (+4 more)

### Community 64 - "src/types.ts"
Cohesion: 0.17
Nodes (12): Android Icon Background, CircleLayoutProvider(), CircleLayoutProviderProps, resetReduceMotionCache(), useReduceMotion(), Listener, animationProps, items (+4 more)

### Community 65 - "CircleLayout"
Cohesion: 0.32
Nodes (9): CircleLayout(), PER_SECTOR_BG_KEYS, resolveBgConfig(), resolveValue(), normalizeAngle(), getExpandedRadiusWarning(), normalizeProps(), validateBgConfig() (+1 more)

### Community 66 - "MediaReel.tsx"
Cohesion: 0.18
Nodes (10): ALBUMS, MediaReel(), MONTHS, nearestEquivalentAngle(), nearestSlot(), REEL_ANIMATION, ROWS, SNAP_SPRING (+2 more)

### Community 68 - "turbo.json"
Cohesion: 0.15
Nodes (12): env, inputs, outputs, env, inputs, outputs, globalDependencies, globalEnv (+4 more)

### Community 69 - "CircleLayout.test.tsx"
Cohesion: 0.16
Nodes (11): expectPlacedAt(), Placement, pointAt(), readPlacement(), RenderedElement, baseProps, placedDegrees(), placedOpacities() (+3 more)

### Community 70 - "typedoc.json"
Cohesion: 0.18
Nodes (10): entryPoints, excludeInternal, excludePrivate, intentionallyNotExported, name, out, readme, $schema (+2 more)

### Community 72 - "atoms/index.ts"
Cohesion: 0.36
Nodes (5): CircleBadge(), CircleBadgeProps, CircleBadgeShadow, SHADOW_PRESETS, styles

### Community 73 - "DriverMetrics.tsx"
Cohesion: 0.39
Nodes (7): blockJsThread(), DriverColumnMetrics, DriverCost, DriverMetricsFooter(), styles, useJsThreadFps(), useStressDropMetric()

### Community 74 - "ADR-0002: totalParts invariant for partial arcs"
Cohesion: 0.33
Nodes (5): ADR-0002: totalParts invariant for partial arcs, Consequences, Decision, Rationale, With `weights`

### Community 75 - "CircleLayoutArray.test.tsx"
Cohesion: 0.40
Nodes (3): makeContext(), renderArray(), zeroCenterLayout

### Community 78 - "ADR-0001: Imperative ref API for show/hide"
Cohesion: 0.40
Nodes (4): ADR-0001: Imperative ref API for show/hide, Consequences, Decision, Rationale

### Community 80 - "commitlint"
Cohesion: 0.67
Nodes (3): commitlint, extends, @commitlint/config-conventional

### Community 81 - "peerDependenciesMeta"
Cohesion: 0.67
Nodes (3): peerDependenciesMeta, react-native-svg, optional

## Knowledge Gaps
- **474 isolated node(s):** `flatCompat`, `name`, `slug`, `version`, `orientation` (+469 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 536 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **22 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `@testing-library/react-native` connect `@testing-library/react-native` to `src/types.ts`, `circle.ts`, `CircleLayout.test.tsx`, `useCombinedAnimation.test.tsx`, `rerenders.test.tsx`, `CircleLayoutArray.test.tsx`, `package.json`, `CircleLayoutComponent.test.tsx`, `rnAnimatedDriver.ts`?**
  _High betweenness centrality (0.185) - this node is a cross-community bridge._
- **Why does `Domain Context - react-native-circle-layout` connect `Domain Context - react-native-circle-layout` to `src/index.tsx (public API)`, `CircleLayout (exported component)`?**
  _High betweenness centrality (0.078) - this node is a cross-community bridge._
- **Why does `polar-to-Cartesian` connect `Domain Context - react-native-circle-layout` to `circle.ts`?**
  _High betweenness centrality (0.077) - this node is a cross-community bridge._
- **What connects `flatCompat`, `name`, `slug` to the rest of the system?**
  _474 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `devDependencies` be split into smaller, more focused modules?**
  _Cohesion score 0.058823529411764705 - nodes in this community are weakly interconnected._
- **Should `circle.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.058276333789329685 - nodes in this community are weakly interconnected._
- **Should `app/index.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.07039337474120083 - nodes in this community are weakly interconnected._