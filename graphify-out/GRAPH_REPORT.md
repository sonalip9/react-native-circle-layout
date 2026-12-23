# Graph Report - react-native-circle-layout  (2026-12-23)

## Corpus Check
- 173 files · ~154,875 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 1088 nodes · 2192 edges · 96 communities (79 shown, 17 thin omitted)
- Extraction: 95% EXTRACTED · 5% INFERRED · 0% AMBIGUOUS · INFERRED: 104 edges (avg confidence: 0.89)
- Token cost: 459,100 subagent tokens in total (input/output split not available)

## Community Hubs (Navigation)
- Example Demo Screens
- Example Theming Components
- Placement And Rotation Tests
- Lint And Commit Tooling
- Expo App Config
- Package Metadata
- Example Expo Dependencies
- Library TypeScript Config
- Public Types And Exports
- Example Package Manifest
- Animation Driver Contract
- Reanimated Driver Demo
- Layout Context And Bg Tests
- Example TypeScript Config
- Circle Geometry Helpers
- Sector Path Shapes
- CircleLayout And Validation
- Example Design Tokens
- RN Animated Driver
- Item Positioning Components
- Provider And Reduce Motion
- Domain Glossary
- Issue Tracker Docs
- Gesture Selector Demo
- Media Reel Demo
- Ring Menu Demos
- Visibility And Presence Hold
- Architecture Component Tree
- Item Presence Merging
- Agent And Architecture Docs
- Component Angle Computation
- ESLint Config
- Example App Shell
- useCircleLayoutItem Hook
- Background Sector Rendering
- Turbo Build Tasks
- Release Configuration
- Animation Hooks
- Item Transition Tests
- Contributing And Conduct
- Item Identity And README API
- Layout Props And Rotation
- Metro Config
- Donut Chart Demo
- Circle Position Hooks
- TypeDoc Config
- Contributor Workflow
- CI And Publishing
- Background Gradients
- Imperative Visibility Ref
- Imperative Ref ADR
- Package Scripts
- Entry Exit Animations GIF
- README Sections
- Combined Animation Tests
- Rerender Tests
- Domain Docs Guidance
- Git Hooks And Commits
- Radial Menu GIF
- Example App Scripts
- Playground Screen
- Jest Config
- Prettier Config
- Angle Convention Tests
- Sector Gradient Tests
- Rounded Sector Path Tests
- Code Of Conduct Enforcement
- Arc Layouts Illustration
- Library Scaffold Config
- Expo Version Pinning
- Donut Chart GIF
- Peer Dependencies
- Builder Bob Config
- Build TypeScript Config
- Item Context
- Optional SVG Tests
- Multi Context Docs
- Example Dev Dependencies
- Commitlint Extends
- Optional SVG Peer
- Publish Config
- Repository Field
- Triage Labels
- Graphify Instructions
- Bugs URL
- Package Exports
- Android Foreground Icon
- Android Monochrome Icon
- Favicon
- App Icon
- Splash Icon
- Bug Report Template
- Issue Template Config

## God Nodes (most connected - your core abstractions)
1. `CircleLayout()` - 38 edges
2. `AnimationDriver` - 34 edges
3. `AnimationType` - 27 edges
4. `@testing-library/react-native` - 25 edges
5. `compilerOptions` - 24 edges
6. `rnAnimatedDriver` - 22 edges
7. `Domain Context — react-native-circle-layout` - 22 edges
8. `@shopify/restyle` - 21 edges
9. `Theme` - 19 edges
10. `useThemedStyles()` - 19 edges

## Surprising Connections (you probably didn't know these)
- `Preferred terminology` --references--> `CircleLayout()`  [INFERRED]
  CONTEXT.md → src/CircleLayout.tsx
- `Consequences` --references--> `CircleLayout()`  [INFERRED]
  docs/adr/0001-imperative-ref-api.md → src/CircleLayout.tsx
- `Decision` --references--> `CircleLayout()`  [INFERRED]
  docs/adr/0001-imperative-ref-api.md → src/CircleLayout.tsx
- `Rationale` --references--> `CircleLayout()`  [INFERRED]
  docs/adr/0001-imperative-ref-api.md → src/CircleLayout.tsx
- `Gallery` --references--> `CircleLayout()`  [INFERRED]
  README.md → src/CircleLayout.tsx

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Workflows sharing the Setup action** — github_actions_setup_action_setup, github_workflows_ci_ci_workflow, github_workflows_deploy_pages_deploy_pages_workflow, github_workflows_eas_build_eas_build_workflow, github_workflows_npm_publish_release_workflow [EXTRACTED 1.00]
- **CircleLayout render pipeline** — agents_circlelayout, agents_circlelayoutprovider, agents_circle_layout_content, agents_circle_layout_array, agents_circle_layout_component_wrapper, agents_use_animation, agents_use_combined_animation [EXTRACTED 1.00]
- **Side-by-side comparison of the three animation types** — docs_media_animations_fade_ring, docs_media_animations_radial_ring, docs_media_animations_travel_ring [EXTRACTED 1.00]
- **Arc sweep variants: full, half and quarter** — docs_media_arcs_full_circle_layout, docs_media_arcs_semicircle_layout, docs_media_arcs_quarter_arc_layout [EXTRACTED 1.00]
- **Donut chart composition: sectors, pop-out highlight and centre hub** — docs_media_donut_donut_chart, docs_media_donut_popped_out_sector, docs_media_donut_center_hub [EXTRACTED 1.00]
- **Show/hide visibility control** — docs_adr_0001_imperative_ref_api_adr_0001_imperative_ref_api_for_show_hide, readme_show_components, readme_hide_components, docs_adr_0001_imperative_ref_api_visible_prop, readme_show_end_hide_end [INFERRED 0.85]
- **Radial menu interaction** — docs_media_menu_toggle_button, docs_media_menu_action_items, docs_media_menu_semicircular_item_arc, docs_media_menu_expand_collapse_animation [INFERRED 0.95]

## Communities (96 total, 17 thin omitted)

### Community 0 - "Example Demo Screens"
Cohesion: 0.10
Nodes (26): AnimPressable, AnimView, CircularNavMenu(), createStyles(), NAV_ITEMS, AnimatedPressable, createStyles(), FAB_SPRING (+18 more)

### Community 1 - "Example Theming Components"
Cohesion: 0.10
Nodes (22): TextProps, Text, ViewProps, Box, Dropdown, DropdownComponentProps, DropdownOption, DropdownOwnProps (+14 more)

### Community 2 - "Placement And Rotation Tests"
Cohesion: 0.08
Nodes (25): composeTransform(), expectPlacedAt(), Placement, pointAt(), readPlacement(), readTransform(), RenderedElement, TransformStep (+17 more)

### Community 3 - "Lint And Commit Tooling"
Cohesion: 0.06
Nodes (34): devDependencies, commitlint, @commitlint/config-conventional, del-cli, eslint, @eslint-community/eslint-plugin-eslint-comments, @eslint/compat, eslint-config-prettier (+26 more)

### Community 4 - "Expo App Config"
Cohesion: 0.06
Nodes (30): backgroundColor, backgroundImage, foregroundImage, monochromeImage, adaptiveIcon, package, predictiveBackGestureEnabled, projectId (+22 more)

### Community 5 - "Package Metadata"
Cohesion: 0.07
Nodes (29): author, description, files, homepage, react, keywords, license, main (+21 more)

### Community 6 - "Example Expo Dependencies"
Cohesion: 0.07
Nodes (28): dependencies, expo, expo-constants, @expo/dom-webview, expo-font, @expo-google-fonts/atkinson-hyperlegible, @expo-google-fonts/fira-code, @expo-google-fonts/libre-baskerville (+20 more)

### Community 7 - "Library TypeScript Config"
Cohesion: 0.07
Nodes (26): compilerOptions, allowUnreachableCode, allowUnusedLabels, customConditions, esModuleInterop, forceConsistentCasingInFileNames, jsx, lib (+18 more)

### Community 8 - "Public Types And Exports"
Cohesion: 0.15
Nodes (18): Animations, animationProps, items, Equal, AnimationCombinationType, PARALLEL, SEQUENCE, AnimationConfig (+10 more)

### Community 9 - "Example Package Manifest"
Cohesion: 0.08
Nodes (23): description, react, main, name, private, version, react-native, react-native-svg (+15 more)

### Community 10 - "Animation Driver Contract"
Cohesion: 0.13
Nodes (8): AnimatedNode, AnimationDriver, useRotationNodes(), read(), resolved(), InterpolationConfig, getRotationNodes(), RotationNodes

### Community 11 - "Reanimated Driver Demo"
Cohesion: 0.14
Nodes (20): createSpringDriver(), createStyles(), deriveSharedValue(), DriverNode, ICONS, METRICS_ITEMS, PRESETS, readNumber() (+12 more)

### Community 12 - "Layout Context And Bg Tests"
Cohesion: 0.14
Nodes (9): CircleLayoutContext, baseContext, zeroLayout, makeContext(), renderArray(), zeroCenterLayout, context, CircleLayoutContextType (+1 more)

### Community 13 - "Example TypeScript Config"
Cohesion: 0.10
Nodes (20): compilerOptions, allowUnreachableCode, allowUnusedLabels, forceConsistentCasingInFileNames, noFallthroughCasesInSwitch, noImplicitReturns, noImplicitUseStrict, noStrictGenericChecks (+12 more)

### Community 14 - "Circle Geometry Helpers"
Cohesion: 0.13
Nodes (16): Helpers, angle(), ANIMATED_ANGLE_RANGE, BgGeometry, BgGeometryInput, CirclePathProps, ComponentAngles, ComponentAnglesInput (+8 more)

### Community 15 - "Sector Path Shapes"
Cohesion: 0.16
Nodes (16): deriveSectorPath(), PathBuilder, SECTOR_KEYS, SectorNumbers, UseAnimatedSectorPath, useListenedSectorPath(), ring, getArc() (+8 more)

### Community 16 - "CircleLayout And Validation"
Cohesion: 0.25
Nodes (14): Android Icon Background, CircleLayout(), items(), paths(), resolveBgConfig(), resolveValue(), normalizeAngle(), normalizeSweepAngle() (+6 more)

### Community 17 - "Example Design Tokens"
Cohesion: 0.16
Nodes (11): ButtonProps, styles, PopUpProps, radii, space, type, ColorName, Colors (+3 more)

### Community 18 - "RN Animated Driver"
Cohesion: 0.16
Nodes (10): @testing-library/react-native, rnAnimatedDriver, RNAnimationConfig, center, AnimationConfig, baseConfig, drawn(), edges() (+2 more)

### Community 19 - "Item Positioning Components"
Cohesion: 0.22
Nodes (15): asAnimatedProp(), CircleLayoutArray(), CircleLayoutComponent, circleComponentStyles, ComponentProps, animatedAngleRange(), ContainerLayout, getContainerLayout() (+7 more)

### Community 20 - "Provider And Reduce Motion"
Cohesion: 0.15
Nodes (12): CircleLayoutProvider(), CircleLayoutProviderProps, resetReduceMotionCache(), useReduceMotion(), Listener, base, items, jsDriver (+4 more)

### Community 21 - "Domain Glossary"
Cohesion: 0.15
Nodes (15): animation combination type, animation gap, center component, circle layout, Domain Context — react-native-circle-layout, exit animation, exiting item, Glossary (+7 more)

### Community 22 - "Issue Tracker Docs"
Cohesion: 0.14
Nodes (14): Issue tracker (agent skill), Conventions, Deferred work becomes a GitHub issue, gh CLI issue operations, Issue tracker: GitHub, Triggers that should create an issue, When a skill says "fetch the relevant ticket", When a skill says "publish to the issue tracker" (+6 more)

### Community 23 - "Gesture Selector Demo"
Cohesion: 0.23
Nodes (13): angleAt(), COLORS, createStyles(), createWheel(), GestureSelector(), indexAtTop(), nearestEquivalentAngle(), nearestSnap() (+5 more)

### Community 24 - "Media Reel Demo"
Cohesion: 0.19
Nodes (14): ALBUMS, CalloutRow(), createStyles(), MediaReel(), MONTHS, nearestEquivalentAngle(), nearestSlot(), REEL_ANIMATION (+6 more)

### Community 25 - "Ring Menu Demos"
Cohesion: 0.22
Nodes (11): Component(), Icon, icons, NestedRingMenu(), RING_ANIMATION, subIcons, Icon, RadialMenu() (+3 more)

### Community 26 - "Visibility And Presence Hold"
Cohesion: 0.24
Nodes (10): CircleLayoutContent(), useHeldMax(), loadSvg(), warnMissingSvg(), change(), setup(), TransitionContext, createTransitionTracker() (+2 more)

### Community 27 - "Architecture Component Tree"
Cohesion: 0.14
Nodes (14): Bg[] (background sectors), CircleLayoutArray, CircleLayoutComponent (wrapper), CircleLayoutContent (provides VisibilityContext), CircleLayout component, CircleLayoutContext, CircleLayoutProvider, Polar-to-Cartesian conversion (+6 more)

### Community 28 - "Item Presence Merging"
Cohesion: 0.30
Nodes (10): Decision, BgSectors(), usePresence(), animatesSectorExit(), getDuplicateKeys(), getItemIds(), has(), keyOf() (+2 more)

### Community 29 - "Agent And Architecture Docs"
Cohesion: 0.17
Nodes (10): Agent skills, Architecture, Commands, Domain docs, graphify, Issue tracker, Public API surface (src/index.tsx exports), react-native-circle-layout (+2 more)

### Community 30 - "Component Angle Computation"
Cohesion: 0.22
Nodes (11): totalParts invariant, total parts, ADR-0002: totalParts invariant for partial arcs, Consequences, Decision, effectiveSweep for weighted sectors, Rationale, With `weights` (+3 more)

### Community 31 - "ESLint Config"
Cohesion: 0.15
Nodes (12): flatCompat, @eslint-community/eslint-plugin-eslint-comments, @eslint/compat, eslint-config-prettier, @eslint/eslintrc, @eslint/js, eslint-plugin-jest, eslint-plugin-jsdoc (+4 more)

### Community 32 - "Example App Shell"
Cohesion: 0.19
Nodes (11): App(), createScreenOptions(), AppContext, AppContextValue, darkTheme, lightTheme, expo-font, @expo-google-fonts/atkinson-hyperlegible (+3 more)

### Community 33 - "useCircleLayoutItem Hook"
Cohesion: 0.19
Nodes (9): Ray(), useCircleLayoutItem hook, useCircleLayoutItem(), degrees(), items, latest(), placement(), Probe() (+1 more)

### Community 34 - "Background Sector Rendering"
Cohesion: 0.31
Nodes (8): Bg, BgSector(), SectorGradientDefs(), SvgComponents, Layout, resolveBgGeometry(), getSectorBounds(), getSectorTrim()

### Community 35 - "Turbo Build Tasks"
Cohesion: 0.15
Nodes (12): env, inputs, outputs, env, inputs, outputs, globalDependencies, globalEnv (+4 more)

### Community 36 - "Release Configuration"
Cohesion: 0.17
Nodes (12): commitMessage, tagName, release, publish, @release-it/conventional-changelog, name, release-it, preset (+4 more)

### Community 37 - "Animation Hooks"
Cohesion: 0.32
Nodes (8): DriverComposite, DriverConfig, DriverValue, AnimationArgs, useAnimation(), OwnMove, UseCombinedAnimation, useVisibilityAnimation()

### Community 38 - "Item Transition Tests"
Cohesion: 0.20
Nodes (8): advance(), hidden, jsDriver, keyed(), log, opacity, setup(), View

### Community 39 - "Contributing And Conduct"
Cohesion: 0.18
Nodes (8): Attribution, Contributor Covenant Code of Conduct, Enforcement, Enforcement Responsibilities, Our Pledge, Our Standards, Scope, Contributing

### Community 40 - "Item Identity And README API"
Cohesion: 0.18
Nodes (10): item id, ADR-0003: Items are identified by element key, and removed ones are retained, Consequences, Rationale, API reference, BgConfig background sectors, Geometry helpers (pointOnCircle, useCirclePosition(s)), Adding, removing and reordering by element key (+2 more)

### Community 41 - "Layout Props And Rotation"
Cohesion: 0.18
Nodes (11): layout animation, rotation, Adding, removing and reordering components, AnimationDriver / rnAnimatedDriver, AnimationProps (entry, exit, layout animations), Background, Props, reduceMotion handling (+3 more)

### Community 42 - "Metro Config"
Cohesion: 0.18
Nodes (9): config, framerMotionBundle, fs, { getDefaultConfig }, motiDir, path, root, { withMetroConfig } (+1 more)

### Community 43 - "Donut Chart Demo"
Cohesion: 0.27
Nodes (7): createStyles(), DATA, DonutChart(), TOTAL, ScreenHeader(), ScreenHeaderProps, CONTROL_MIN

### Community 44 - "Circle Position Hooks"
Cohesion: 0.35
Nodes (9): CirclePosition, CirclePositionsConfig, pointAngles(), toPosition(), useCirclePosition(), useCirclePositions(), useStableWeights(), throwIfErrors() (+1 more)

### Community 45 - "TypeDoc Config"
Cohesion: 0.18
Nodes (10): entryPoints, excludeInternal, excludePrivate, intentionallyNotExported, name, out, readme, $schema (+2 more)

### Community 46 - "Contributor Workflow"
Cohesion: 0.33
Nodes (10): Commit message convention, Contributing guide, Development workflow, example app, pnpm workspaces monorepo, Publishing to npm, Scripts, Sending a pull request (+2 more)

### Community 47 - "CI And Publishing"
Cohesion: 0.29
Nodes (10): release-it publishing, Setup composite action (Node, pnpm, cached install), CI build-library job (pnpm prepare), CI build-web job (expo web export), CI workflow, CI lint job (lint, typecheck, docs:api), CI test job (jest coverage to Codecov), Deploy Pages workflow (example web app and API reference) (+2 more)

### Community 48 - "Background Gradients"
Cohesion: 0.29
Nodes (8): isSameSector(), circle, stops, getGradientShape(), GradientShape, isFraction(), isSameGradient(), validateGradient()

### Community 49 - "Imperative Visibility Ref"
Cohesion: 0.29
Nodes (7): useImperativeVisibility(), animationProps, makeItems(), manualDriver(), Props, setup(), CircleLayoutRef

### Community 50 - "Imperative Ref ADR"
Cohesion: 0.28
Nodes (8): ADR-0001: Imperative ref API for show/hide, Consequences, Decision, Rationale, Declarative visible prop (controlled mode), CircleLayoutRef (type), hideComponents(), showComponents()

### Community 51 - "Package Scripts"
Cohesion: 0.22
Nodes (9): scripts, clean, docs:api, example, lint, prepare, release, test (+1 more)

### Community 52 - "Entry Exit Animations GIF"
Cohesion: 0.25
Nodes (8): entry animation, Fade in place ring (left demo), Entry and exit animations demo GIF, Move out from centre ring (middle demo), Travel round the circle ring (right demo), CIRCULAR, LINEAR, OPACITY

### Community 53 - "README Sections"
Cohesion: 0.25
Nodes (8): Authors, Contributing, Gallery, Installation, License, Methods, React Native Circle Layout, Usage

### Community 54 - "Combined Animation Tests"
Cohesion: 0.25
Nodes (3): baseContext, HookResult, jsDriver

### Community 56 - "Domain Docs Guidance"
Cohesion: 0.33
Nodes (5): Before exploring, read these, Domain Docs, File structure, Flag ADR conflicts, Use the glossary's vocabulary

### Community 57 - "Git Hooks And Commits"
Cohesion: 0.33
Nodes (6): Conventional Commits convention, commitlint (commit-msg hook), ESLint (pre-commit lint), lefthook git hooks config, pre-push test hook (pnpm test), pre-push typecheck hook (tsc --noEmit)

### Community 58 - "Radial Menu GIF"
Cohesion: 0.40
Nodes (6): Radial action menu demo (menu.gif), Five action items: camera, image, edit, link, star, Expand and collapse animation, Radial floating action menu, Semicircular item arrangement, Central toggle button (plus to close)

### Community 59 - "Example App Scripts"
Cohesion: 0.33
Nodes (6): scripts, android, ios, start, typecheck, web

### Community 60 - "Playground Screen"
Cohesion: 0.40
Nodes (5): Action, initialState, Playground(), reducer(), State

### Community 61 - "Jest Config"
Cohesion: 0.33
Nodes (6): jest, modulePathIgnorePatterns, preset, setupFilesAfterEnv, testPathIgnorePatterns, transformIgnorePatterns

### Community 62 - "Prettier Config"
Cohesion: 0.33
Nodes (6): prettier, quoteProps, singleQuote, tabWidth, trailingComma, useTabs

### Community 63 - "Angle Convention Tests"
Cohesion: 0.33
Nodes (4): EXPECTED, LABELS, distance(), position()

### Community 64 - "Sector Gradient Tests"
Cohesion: 0.40
Nodes (4): components, hookCalls, layout(), sectorProps()

### Community 65 - "Rounded Sector Path Tests"
Cohesion: 0.40
Nodes (4): Arc, arcs(), base, cornerRadii()

### Community 66 - "Code Of Conduct Enforcement"
Cohesion: 0.40
Nodes (5): 1. Correction, 2. Warning, 3. Temporary Ban, 4. Permanent Ban, Enforcement Guidelines

### Community 67 - "Arc Layouts Illustration"
Cohesion: 0.60
Nodes (5): Arc layouts illustration (arcs.png), Placing items evenly on an arc around a center point, Full circle layout (8 items, 45 degree spacing), Quarter arc layout (3 items, top to right), Semicircle arc layout (5 items over upper half)

### Community 68 - "Library Scaffold Config"
Cohesion: 0.40
Nodes (5): create-react-native-library, languages, tools, type, version

### Community 69 - "Expo Version Pinning"
Cohesion: 0.50
Nodes (4): Example app runtime, Dependabot configuration (npm root, example, github-actions), Expo SDK version pinning for example app, pnpm transitive dependency version overrides

### Community 70 - "Donut Chart GIF"
Cohesion: 0.50
Nodes (4): Donut chart demo GIF, Concentric centre hub inside the donut hole, Donut chart of unequal coloured annular sectors, Enlarged highlighted sector (pop-out beyond outer radius)

### Community 71 - "Peer Dependencies"
Cohesion: 0.50
Nodes (4): peerDependencies, react, react-native, react-native-svg

### Community 72 - "Builder Bob Config"
Cohesion: 0.50
Nodes (4): react-native-builder-bob, output, source, targets

### Community 73 - "Build TypeScript Config"
Cohesion: 0.50
Nodes (3): ./tsconfig, exclude, extends

### Community 76 - "Multi Context Docs"
Cohesion: 0.67
Nodes (3): CONTEXT-MAP.md (multi-context convention), Domain Docs (agent guidance), /grill-with-docs skill

### Community 77 - "Example Dev Dependencies"
Cohesion: 0.67
Nodes (3): devDependencies, eas-cli, react-native-monorepo-config

### Community 78 - "Commitlint Extends"
Cohesion: 0.67
Nodes (3): commitlint, extends, @commitlint/config-conventional

### Community 79 - "Optional SVG Peer"
Cohesion: 0.67
Nodes (3): peerDependenciesMeta, react-native-svg, optional

### Community 80 - "Publish Config"
Cohesion: 0.67
Nodes (3): publishConfig, access, registry

### Community 81 - "Repository Field"
Cohesion: 0.67
Nodes (3): repository, type, url

## Knowledge Gaps
- **452 isolated node(s):** `TextProps`, `Text`, `Box`, `Before exploring, read these`, `File structure` (+447 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 530 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **17 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `@testing-library/react-native` connect `RN Animated Driver` to `Sector Gradient Tests`, `useCircleLayoutItem Hook`, `Placement And Rotation Tests`, `Package Metadata`, `Item Transition Tests`, `Public Types And Exports`, `Optional SVG Tests`, `Layout Context And Bg Tests`, `Circle Position Hooks`, `CircleLayout And Validation`, `Imperative Visibility Ref`, `Provider And Reduce Motion`, `Combined Animation Tests`, `Rerender Tests`, `Angle Convention Tests`?**
  _High betweenness centrality (0.182) - this node is a cross-community bridge._
- **Why does `CircleLayout()` connect `CircleLayout And Validation` to `Example Demo Screens`, `Placement And Rotation Tests`, `Public Types And Exports`, `Reanimated Driver Demo`, `Circle Geometry Helpers`, `RN Animated Driver`, `Provider And Reduce Motion`, `Domain Glossary`, `Gesture Selector Demo`, `Media Reel Demo`, `Ring Menu Demos`, `Item Presence Merging`, `useCircleLayoutItem Hook`, `Item Transition Tests`, `Donut Chart Demo`, `Imperative Visibility Ref`, `Imperative Ref ADR`, `README Sections`, `Rerender Tests`, `Playground Screen`, `Angle Convention Tests`, `Sector Gradient Tests`?**
  _High betweenness centrality (0.102) - this node is a cross-community bridge._
- **Why does `devDependencies` connect `Lint And Commit Tooling` to `Package Metadata`?**
  _High betweenness centrality (0.086) - this node is a cross-community bridge._
- **Are the 8 inferred relationships involving `CircleLayout()` (e.g. with `Preferred terminology` and `Consequences`) actually correct?**
  _`CircleLayout()` has 8 INFERRED edges - model-reasoned connections that need verification._
- **What connects `TextProps`, `Text`, `Box` to the rest of the system?**
  _452 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Example Demo Screens` be split into smaller, more focused modules?**
  _Cohesion score 0.09841269841269841 - nodes in this community are weakly interconnected._
- **Should `Example Theming Components` be split into smaller, more focused modules?**
  _Cohesion score 0.09682539682539683 - nodes in this community are weakly interconnected._

