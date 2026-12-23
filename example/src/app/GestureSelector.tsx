import { useTheme } from '@shopify/restyle';
import {
  AntDesign,
  type AntDesignIconName,
} from '@react-native-vector-icons/ant-design';
import * as React from 'react';
import { StyleSheet, Text, View as RNView } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  useDerivedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { CircleLayout } from 'react-native-circle-layout';

import { AnimView } from '../AnimatedComponents';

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
const SNAP_SPRING = { damping: 20, stiffness: 150 };

/**
 * Normalizes an angle to the range [0, 2π).
 * @param angle The angle to normalize.
 * @returns The normalized angle in the range [0, 2π).
 */
function normalizeAngle(angle: number): number {
  'worklet';

  return ((angle % TWO_PI) + TWO_PI) % TWO_PI;
}

/**
 * Snaps the given angle to the nearest increment defined by SNAP_ANGLE.
 * @param angle The angle to snap to the nearest increment.
 * @returns The snapped angle.
 */
function nearestSnap(angle: number): number {
  'worklet';
  return Math.round(angle / SNAP_ANGLE) * SNAP_ANGLE;
}

/**
 * Finds the nearest equivalent angle to the target angle relative to the reference angle.
 * @param target The target angle.
 * @param reference The reference angle.
 * @returns The nearest equivalent angle to the target relative to the reference.
 */
function nearestEquivalentAngle(target: number, reference: number): number {
  'worklet';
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
  'worklet';
  return Math.atan2(y - WHEEL_CENTER, x - WHEEL_CENTER);
}

const GestureSelector = () => {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme<Theme>();
  const rotation = useSharedValue(0);
  const lastAngle = useSharedValue(0);
  const [selectedIndex, setSelectedIndex] = React.useState(0);
  const circleLayoutRef = useShowOnMount();

  const updateSelected = React.useCallback((index: number) => {
    setSelectedIndex(index);
  }, []);

  useDerivedValue(() => {
    const normalized = normalizeAngle(-rotation.value - Math.PI);
    const idx = Math.round(normalized / SNAP_ANGLE) % COLORS.length;
    scheduleOnRN(updateSelected, idx);
  });

  const panGesture = Gesture.Pan()
    .minDistance(10)
    .onBegin((e) => {
      lastAngle.value = angleAt(e.x, e.y);
    })
    .onUpdate((e) => {
      const current = angleAt(e.x, e.y);
      let delta = current - lastAngle.value;
      delta -= TWO_PI * Math.round(delta / TWO_PI);
      rotation.value += delta;
      lastAngle.value = current;
    })
    .onEnd(() => {
      const snapped = nearestSnap(rotation.value);
      rotation.value = withSpring(snapped, SNAP_SPRING);
    });

  const wheelStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}rad` }],
  }));

  const iconCounterStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${-rotation.value}rad` }],
  }));

  const selectGesture = React.useCallback(
    (index: number) =>
      Gesture.Tap().onEnd(() => {
        const target = -index * SNAP_ANGLE - Math.PI;
        const nearest = nearestEquivalentAngle(target, rotation.value);
        rotation.value = withSpring(nearest, SNAP_SPRING);
      }),
    [rotation]
  );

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
            <AnimView style={[styles.wheelInner, wheelStyle]}>
              <CircleLayout
                components={COLORS.map((color, index) => (
                  <GestureDetector
                    key={color.name}
                    gesture={selectGesture(index)}
                  >
                    <RNView collapsable={false}>
                      <CircleBadge size={44} color={colors[color.color]}>
                        <AnimView style={iconCounterStyle}>
                          <AntDesign
                            name={color.icon}
                            size={20}
                            color={colors[color.onColor]}
                          />
                        </AnimView>
                      </CircleBadge>
                    </RNView>
                  </GestureDetector>
                ))}
                radius={RADIUS}
                startAngle={-Math.PI / 2}
                ref={circleLayoutRef}
              />
            </AnimView>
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
    wheelInner: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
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
