import { useTheme } from '@shopify/restyle';
import { AntDesign } from '@react-native-vector-icons/ant-design';
import * as React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View as RNView,
  useWindowDimensions,
} from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import {
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withSpring,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import {
  AnimationType,
  CircleLayout,
  useCircleLayoutItem,
} from 'react-native-circle-layout';

import { AnimView } from '../AnimatedComponents';
import {
  CONTROL_MIN,
  fonts,
  radii,
  type,
  useThemedStyles,
  type Colors,
  type Theme,
} from '../design_system/style';
import { parallelAnimation } from '../utils/animationPresets';
import { ScreenHeader } from '@/design_system/molecules';

const TITLES = [
  'Sunset Drive',
  'Nueva Familia',
  'Harbour Lights',
  'Desert Run',
  'First Snow',
  'Rooftop Party',
  'Coast Road',
  'Studio Days',
  'Night Market',
  'Old Town',
  'Lake House',
  'Morning Fog',
  'Summer Camp',
  'City Rain',
  'Field Notes',
  'Long Weekend',
  'Backyard',
  'Train Window',
  'Winter Trail',
  'Festival',
  'Low Tide',
  'Garden Party',
  'Road Trip',
  'Last Light',
];

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

// Neighbouring slots differ, so the slices read apart.
const SECTOR_COLORS = [
  'chart1',
  'chart2',
  'textSecondary',
  'textPrimary',
] as const;

const ALBUMS = TITLES.map((title, index) => ({
  title,
  date: `${MONTHS[index % MONTHS.length]} ${2022 + (index % 4)}`,
  photos: 8 + ((index * 7) % 40),
  color: SECTOR_COLORS[index % SECTOR_COLORS.length]!,
}));

const COUNT = ALBUMS.length;
const STEP = (2 * Math.PI) / COUNT;
const TWO_PI = 2 * Math.PI;

// The wheel is deliberately larger than the viewport: only the slice of arc
// that fits on screen is visible, so the reel reads as a band that runs off
// the top and bottom edges — the rest keeps turning out of sight.
const RADIUS = 290;
// Each album is an annular sector of a band centred on RADIUS; the focused one
// swells outwards by EXPAND.
const BAND = 84;
const EXPAND = 20;
const FOCUS_EDGE = BAND / 2 + EXPAND;
const WHEEL_SIZE = RADIUS * 2 + BAND * 2;

// A second, much larger ring of hairlines. Each one is placed half a slot off
// the tiles, so they land on the boundaries between slots and fan outwards
// across the screen — the wedge they open up is where the callout sits.
const RAY_W = 620;
const RAY_RADIUS = RADIUS + FOCUS_EDGE + 18 + RAY_W / 2;

// The arc's rightmost point — the focus slot — sits this far from the left
// edge, which puts the circle's center off-canvas at FOCUS_X - RADIUS. A phone
// pulls it in so the callout still has room beside the reel.
const FOCUS_X = 120;
const FOCUS_X_COMPACT = 84;

// One slot of the reel, measured along the band, is also the height of one
// row of callout text — so the text scrolls at exactly the reel's pace.
const ROW_H = RADIUS * STEP;
const ARC_STROKE = 3;

// The strip is padded with a copy of the last album above and the first below,
// so there is always a neighbour to scroll in from either end.
const ROWS = [ALBUMS[COUNT - 1]!, ...ALBUMS, ALBUMS[0]!];

const SNAP_SPRING = { damping: 22, stiffness: 140 };
const REEL_ANIMATION = parallelAnimation(
  { [AnimationType.OPACITY]: { duration: 420 } },
  16
);

/**
 * Snaps a wheel rotation to the nearest album slot.
 * @param angle The rotation, in radians.
 * @returns The rotation of the closest slot, in radians.
 */
function nearestSlot(angle: number): number {
  'worklet';
  return Math.round(angle / STEP) * STEP;
}

/**
 * Picks the representation of `target` that is closest to `reference`, so the
 * wheel takes the short way round instead of unwinding whole turns.
 * @param target The angle to move to, in radians.
 * @param reference The angle the wheel is resting at, in radians.
 * @returns The equivalent of `target` nearest to `reference`, in radians.
 */
function nearestEquivalentAngle(target: number, reference: number): number {
  'worklet';
  const diff = target - reference;
  return reference + diff - TWO_PI * Math.round(diff / TWO_PI);
}

/**
 * One hairline of the fan.
 * @param props The properties passed to the component.
 * @param props.focused Whether it borders the focused slot.
 * @returns A radial hairline.
 */
const Ray = ({ focused }: { focused: boolean }) => {
  const { angle } = useCircleLayoutItem()!;
  const { colors } = useTheme<Theme>();

  return (
    <RNView
      style={{
        width: RAY_W,
        height: 1,
        backgroundColor: focused ? colors.textSecondary : colors.borderDefault,
        // Half a turn past the item's angle points it away from the center.
        transform: [{ rotate: `${angle + Math.PI}rad` }],
      }}
    />
  );
};

/**
 * One album's line of callout text, fading out as its slot leaves the wedge.
 * @param props The properties passed to the component.
 * @param props.album The album this row describes.
 * @param props.row The row's position in the padded strip.
 * @param props.rotation The reel's rotation, in radians.
 * @returns A row that dims with its distance from the focus point.
 */
const CalloutRow = ({
  album,
  row,
  rotation,
}: {
  album: (typeof ALBUMS)[number];
  row: number;
  rotation: SharedValue<number>;
}) => {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme<Theme>();
  const style = useAnimatedStyle(() => {
    const period = COUNT * ROW_H;
    const offset = (((-rotation.value * RADIUS) % period) + period) % period;
    const distance = Math.abs((row - 1) * ROW_H - offset);
    return { opacity: Math.max(0, 1 - distance / (ROW_H * 1.15)) };
  });

  return (
    <AnimView style={[styles.row, style]}>
      <Text style={styles.calloutTitle} numberOfLines={1}>
        {album.title}
      </Text>
      <Text style={styles.calloutDate} numberOfLines={1}>
        {album.date} · {album.photos} photos
      </Text>
      <RNView style={styles.calloutActions}>
        <AntDesign name="heart" size={14} color={colors.textSecondary} />
        <AntDesign name="info-circle" size={14} color={colors.textSecondary} />
        <AntDesign name="share-alt" size={14} color={colors.textSecondary} />
      </RNView>
    </AnimView>
  );
};

const MediaReel = () => {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme<Theme>();
  const { width: windowWidth } = useWindowDimensions();
  const compact = windowWidth < 500;
  const focusX = compact ? FOCUS_X_COMPACT : FOCUS_X;
  const centerX = focusX - RADIUS;
  const rotation = useSharedValue(0);
  const rotationStart = useSharedValue(0);
  const isDragging = useSharedValue(false);
  const stageHeight = useSharedValue(0);
  const [focusedIndex, setFocusedIndex] = React.useState(0);

  const wheelShift = windowWidth / 2 - centerX;

  const updateFocused = React.useCallback((index: number) => {
    setFocusedIndex(index);
  }, []);

  useDerivedValue(() => {
    const slot = Math.round(-rotation.value / STEP) % COUNT;
    scheduleOnRN(updateFocused, (slot + COUNT) % COUNT);
  });

  const panGesture = Gesture.Pan()
    .minDistance(4)
    .onBegin(() => {
      isDragging.value = false;
      rotationStart.value = rotation.value;
    })
    .onStart(() => {
      isDragging.value = true;
    })
    .onUpdate((e) => {
      // Drag distance along the reel converts to arc length: θ = s / r.
      rotation.value = rotationStart.value + e.translationY / RADIUS;
    })
    // onFinalize rather than onEnd: the reel must settle on a slot even when
    // the gesture is cancelled rather than cleanly ended. A tap also
    // finalizes the pan without starting it, and must be left to the tap.
    .onFinalize((e) => {
      if (!isDragging.value) return;
      const projected = rotation.value + (e.velocityY / RADIUS) * 0.12;
      rotation.value = withSpring(nearestSlot(projected), SNAP_SPRING);
    });

  // Tapping the stage brings the nearest slot to the focus point: the tap's
  // angle around the (off-canvas) center identifies the slot, so no per-tile
  // press handler is needed.
  const tapGesture = Gesture.Tap().onEnd((e) => {
    const angle = Math.atan2(e.y - stageHeight.value / 2, e.x - centerX);
    const slot = Math.round((angle - rotation.value) / STEP);
    rotation.value = withSpring(
      nearestEquivalentAngle(-slot * STEP, rotation.value),
      SNAP_SPRING
    );
  });

  const stageGesture = Gesture.Exclusive(panGesture, tapGesture);

  // The shift has to live in the animated transform too: a style array does
  // not merge `transform`, the last one wins.
  const wheelStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: -wheelShift },
      { rotate: `${rotation.value}rad` },
    ],
  }));

  // The callout hangs off the reel at a fixed distance, so its highlight can
  // be struck from the wheel's own centre — concentric with the sector edge it
  // sits beside, which is what keeps the two arcs parallel.
  const calloutLeft = focusX + FOCUS_EDGE + (compact ? 18 : 30);
  const arcRadius = calloutLeft - centerX;
  // The wedge is narrowest at the callout's inner edge, so sizing the window
  // there keeps the text clear of both rays all the way out.
  const windowH = Math.round(2 * arcRadius * Math.tan(STEP / 2));
  const arcBulge =
    Math.ceil(arcRadius - Math.sqrt(arcRadius ** 2 - (windowH / 2) ** 2)) +
    ARC_STROKE;

  const stripStyle = useAnimatedStyle(() => {
    const period = COUNT * ROW_H;
    const offset = (((-rotation.value * RADIUS) % period) + period) % period;
    return {
      transform: [{ translateY: (windowH - ROW_H) / 2 - ROW_H - offset }],
    };
  });

  return (
    <RNView style={styles.screen}>
      <ScreenHeader
        title="Media reel"
        subtitle="An off-canvas wheel cropped to the screen edge — drag to spin it, or tap to bring a slot to the focus point."
      />

      <RNView style={styles.body}>
        <GestureDetector gesture={stageGesture}>
          <RNView
            style={styles.stage}
            onLayout={(e) => {
              stageHeight.value = e.nativeEvent.layout.height;
            }}
          >
            <AnimView style={[styles.wheel, wheelStyle]}>
              {/* Both rings share one center and one rotation: the hairlines
                  sweep with the reel they belong to. */}
              <RNView style={styles.ring}>
                <CircleLayout
                  visible
                  radius={RAY_RADIUS}
                  startAngle={Math.PI + STEP / 2}
                  animationProps={REEL_ANIMATION}
                  components={ALBUMS.map((album, index) => (
                    <Ray
                      key={album.title}
                      focused={
                        index === focusedIndex ||
                        index === (focusedIndex + COUNT - 1) % COUNT
                      }
                    />
                  ))}
                />
              </RNView>

              <RNView style={styles.ring}>
                <CircleLayout
                  visible
                  radius={RADIUS}
                  // Angle 0 is the leftmost point, so a startAngle of π puts item 0
                  // at the arc's rightmost point.
                  startAngle={Math.PI}
                  animationProps={REEL_ANIMATION}
                  // The albums themselves are the library's background
                  // sectors: one annular slice each, the focused one expanded.
                  bgConfig={{
                    color: (index) =>
                      index === focusedIndex
                        ? colors.chart3
                        : colors[ALBUMS[index]!.color],
                    strokeColor: colors.bgPage,
                    strokeWidth: 3,
                    innerRadius: RADIUS - BAND / 2,
                    outerRadius: RADIUS + BAND / 2,
                    selectedIndex: focusedIndex,
                    expandedOuterRadius: RADIUS + FOCUS_EDGE,
                  }}
                  components={ALBUMS.map((album) => (
                    <RNView key={album.title} style={styles.sun} />
                  ))}
                />
              </RNView>
            </AnimView>
          </RNView>
        </GestureDetector>

        {/* Sits in the wedge the two focused hairlines open up. */}
        <RNView
          style={[
            styles.callout,
            { left: calloutLeft, height: windowH, marginTop: -windowH / 2 },
          ]}
          pointerEvents="box-none"
        >
          <RNView style={[styles.arcClip, { width: arcBulge }]}>
            <RNView
              style={[
                styles.arc,
                {
                  width: arcRadius * 2,
                  height: arcRadius * 2,
                  borderRadius: arcRadius,
                  top: windowH / 2 - arcRadius,
                },
              ]}
            />
          </RNView>

          <RNView style={styles.textWindow}>
            <AnimView style={stripStyle}>
              {ROWS.map((album, row) => (
                <CalloutRow
                  key={`${album.title}-${row}`}
                  album={album}
                  row={row}
                  rotation={rotation}
                />
              ))}
            </AnimView>
          </RNView>

          <Pressable style={[styles.play, compact && styles.playCompact]}>
            <AntDesign
              name="caret-right"
              size={compact ? 22 : 26}
              color={colors.onChart3}
            />
          </Pressable>
        </RNView>
      </RNView>
    </RNView>
  );
};

const createStyles = (colors: Colors) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.bgPage,
    },
    body: {
      flex: 1,
    },
    stage: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
    },
    wheel: {
      width: WHEEL_SIZE,
      height: WHEEL_SIZE,
      alignItems: 'center',
      justifyContent: 'center',
    },
    ring: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      alignItems: 'center',
      justifyContent: 'center',
    },
    sun: {
      width: 12,
      height: 12,
      borderRadius: 6,
      backgroundColor: colors.chart4,
    },
    callout: {
      position: 'absolute',
      right: 12,
      maxWidth: 320,
      top: '50%',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
    },
    // A sliver of a circle struck from the wheel's own centre, so the highlight
    // runs parallel to the sector edge beside it.
    arcClip: {
      height: '100%',
      overflow: 'hidden',
    },
    arc: {
      position: 'absolute',
      right: 0,
      borderWidth: ARC_STROKE,
      borderColor: colors.chart3,
    },
    textWindow: {
      flex: 1,
      height: '100%',
      overflow: 'hidden',
    },
    row: {
      height: ROW_H,
      justifyContent: 'center',
      gap: 1,
    },
    calloutTitle: {
      color: colors.textPrimary,
      ...type.label,
      fontFamily: fonts.serif,
    },
    calloutDate: {
      color: colors.textSecondary,
      ...type.caption,
    },
    calloutActions: {
      flexDirection: 'row',
      gap: 14,
      marginTop: 4,
    },
    playCompact: {
      width: CONTROL_MIN,
      height: CONTROL_MIN,
    },
    play: {
      width: 52,
      height: 52,
      borderRadius: radii.m,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.chart3,
    },
  });

export default MediaReel;
