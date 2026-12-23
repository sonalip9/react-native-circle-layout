import { useTheme } from '@shopify/restyle';
import {
  AntDesign,
  type AntDesignIconName,
} from '@react-native-vector-icons/ant-design';
import * as React from 'react';
import { Animated, StyleSheet, Text, View as RNView } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';

import { CircleLayout } from 'react-native-circle-layout';

import { CircleBadge, View } from '../design_system/atoms';
import { ScreenHeader } from '../design_system/molecules';
import {
  type,
  useThemedStyles,
  type ColorName,
  type Colors,
  type Theme,
} from '../design_system/style';
import { useShowOnMount } from '../hooks/useShowOnMount';

const COLORS: {
  name: string;
  color: ColorName;
  onColor: ColorName;
  icon: AntDesignIconName;
}[] = [
  {
    name: 'chart-1',
    color: 'chart1',
    onColor: 'onChart1',
    icon: 'heart',
  },
  {
    name: 'chart-2',
    color: 'chart2',
    onColor: 'onChart2',
    icon: 'fire',
  },
  {
    name: 'chart-3',
    color: 'chart3',
    onColor: 'onChart3',
    icon: 'star',
  },
  {
    name: 'chart-4',
    color: 'chart4',
    onColor: 'onChart4',
    icon: 'like',
  },
  {
    name: 'text-primary',
    color: 'textPrimary',
    onColor: 'textInverse',
    icon: 'trophy',
  },
  {
    name: 'text-secondary',
    color: 'textSecondary',
    onColor: 'textInverse',
    icon: 'cloud',
  },
  {
    name: 'action-primary-pressed',
    color: 'actionPrimaryPressed',
    onColor: 'actionPrimaryText',
    icon: 'rocket',
  },
  {
    name: 'bg-subtle',
    color: 'bgSubtle',
    onColor: 'textPrimary',
    icon: 'gift',
  },
];

const RADIUS = 130;
const SNAP_ANGLE = (2 * Math.PI) / COLORS.length;
const TWO_PI = 2 * Math.PI;
const SNAP_SPRING = { damping: 20, stiffness: 150, useNativeDriver: true };

/**
 * Normalizes an angle to the range [0, 2π).
 * @param angle The angle to normalize.
 * @returns The normalized angle in the range [0, 2π).
 */
function normalizeAngle(angle: number): number {
  return ((angle % TWO_PI) + TWO_PI) % TWO_PI;
}

/**
 * Snaps the given angle to the nearest increment defined by SNAP_ANGLE.
 * @param angle The angle to snap to the nearest increment.
 * @returns The snapped angle.
 */
function nearestSnap(angle: number): number {
  return Math.round(angle / SNAP_ANGLE) * SNAP_ANGLE;
}

/**
 * Finds the nearest equivalent angle to the target angle relative to the reference angle.
 * @param target The target angle.
 * @param reference The reference angle.
 * @returns The nearest equivalent angle to the target relative to the reference.
 */
function nearestEquivalentAngle(target: number, reference: number): number {
  const diff = target - reference;
  return reference + diff - TWO_PI * Math.round(diff / TWO_PI);
}

const WHEEL_SIZE = RADIUS * 2 + 84;
const WHEEL_CENTER = WHEEL_SIZE / 2;

/**
 * Calculates the angle of the point (x, y) relative to the center of the wheel.
 * @param x The x-coordinate of the point.
 * @param y The y-coordinate of the point.
 * @returns The angle in radians relative to the center of the wheel.
 */
function angleAt(x: number, y: number): number {
  return Math.atan2(y - WHEEL_CENTER, x - WHEEL_CENTER);
}

/**
 * Finds which color sits under the pointer at the top of the wheel.
 * @param rotation The wheel's rotation in radians.
 * @returns The index of the color.
 */
function indexAtTop(rotation: number): number {
  const slot = Math.round(normalizeAngle(-rotation - Math.PI) / SNAP_ANGLE);
  return slot % COLORS.length;
}

/**
 * The wheel's rotation and the ways to move it. The library turns the layout;
 * reading the touches is left to the app.
 * @returns The animated rotation and the functions that change it.
 */
function createWheel() {
  const rotation = new Animated.Value(0);
  // Follows the animated value, so a gesture can read where the wheel is,
  // even in the middle of a spring.
  let angle = 0;
  let touchAngle = 0;
  rotation.addListener(({ value }) => {
    angle = value;
  });

  const springTo = (toValue: number) => {
    Animated.spring(rotation, { ...SNAP_SPRING, toValue }).start();
  };

  return {
    rotation,
    touch: (x: number, y: number) => {
      touchAngle = angleAt(x, y);
    },
    grab: () => rotation.stopAnimation(),
    drag: (x: number, y: number) => {
      const next = angleAt(x, y);
      let delta = next - touchAngle;
      delta -= TWO_PI * Math.round(delta / TWO_PI);
      touchAngle = next;
      angle += delta;
      rotation.setValue(angle);
    },
    release: () => springTo(nearestSnap(angle)),
    select: (index: number) => {
      const target = -index * SNAP_ANGLE - Math.PI;
      springTo(nearestEquivalentAngle(target, angle));
    },
  };
}

/**
 * Connects the wheel to the gestures that move it.
 * @returns The animated rotation, the selected color and the gestures.
 */
function useWheel() {
  const [wheel] = React.useState(createWheel);
  const [selectedIndex, setSelectedIndex] = React.useState(() => indexAtTop(0));

  React.useEffect(() => {
    const id = wheel.rotation.addListener(({ value }) => {
      setSelectedIndex(indexAtTop(value));
    });
    return () => wheel.rotation.removeListener(id);
  }, [wheel]);

  const panGesture = React.useMemo(
    () =>
      Gesture.Pan()
        .runOnJS(true)
        .minDistance(10)
        .onBegin((e) => wheel.touch(e.x, e.y))
        .onStart(wheel.grab)
        .onUpdate((e) => wheel.drag(e.x, e.y))
        .onEnd(wheel.release),
    [wheel]
  );

  const selectGesture = React.useCallback(
    (index: number) =>
      Gesture.Tap()
        .runOnJS(true)
        .onEnd(() => wheel.select(index)),
    [wheel]
  );

  return {
    rotation: wheel.rotation,
    selectedIndex,
    panGesture,
    selectGesture,
  };
}

const GestureSelector = () => {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme<Theme>();
  const { rotation, selectedIndex, panGesture, selectGesture } = useWheel();
  const circleLayoutRef = useShowOnMount();

  const selected = COLORS[selectedIndex]!;

  return (
    <View flex={1}>
      <ScreenHeader
        title="Color wheel selector"
        subtitle="CircleLayout + gesture rotation · Snaps to nearest"
      />

      <View flex={1} alignItems="center" justifyContent="center">
        <RNView style={styles.selectionIndicator}>
          <RNView style={styles.arrowDown} />
        </RNView>

        <GestureDetector gesture={panGesture}>
          <RNView style={styles.wheel} collapsable={false}>
            <CircleLayout
              components={COLORS.map((color, index) => (
                <GestureDetector
                  key={color.name}
                  gesture={selectGesture(index)}
                >
                  <RNView collapsable={false}>
                    <CircleBadge size={44} color={colors[color.color]}>
                      <AntDesign
                        name={color.icon}
                        size={20}
                        color={colors[color.onColor]}
                      />
                    </CircleBadge>
                  </RNView>
                </GestureDetector>
              ))}
              radius={RADIUS}
              startAngle={-Math.PI / 2}
              rotation={rotation}
              ref={circleLayoutRef}
            />
          </RNView>
        </GestureDetector>

        <RNView style={styles.selectedCard}>
          <CircleBadge size={60} color={colors[selected.color]} />
          <Text style={styles.selectedName}>{selected.name}</Text>
          <Text style={styles.hexText}>{colors[selected.color]}</Text>
        </RNView>
      </View>
    </View>
  );
};

const createStyles = (colors: Colors) =>
  StyleSheet.create({
    wheel: {
      width: WHEEL_SIZE,
      height: WHEEL_SIZE,
      alignItems: 'center',
      justifyContent: 'center',
    },
    selectionIndicator: {
      position: 'absolute',
      top: '14%',
      zIndex: 10,
      alignItems: 'center',
    },
    arrowDown: {
      width: 0,
      height: 0,
      borderLeftWidth: 10,
      borderRightWidth: 10,
      borderTopWidth: 14,
      borderLeftColor: 'transparent',
      borderRightColor: 'transparent',
      borderTopColor: colors.textPrimary,
    },
    selectedCard: {
      marginTop: 32,
      alignItems: 'center',
      gap: 8,
    },
    selectedName: {
      ...type.heading,
      color: colors.textPrimary,
    },
    hexText: {
      ...type.code,
      color: colors.textSecondary,
    },
  });

export default GestureSelector;
