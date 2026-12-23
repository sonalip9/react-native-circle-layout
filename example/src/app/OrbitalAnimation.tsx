import { useTheme } from '@shopify/restyle';
import {
  AntDesign,
  type AntDesignIconName,
} from '@react-native-vector-icons/ant-design';
import * as React from 'react';
import { Pressable, StyleSheet, Text, View as RNView } from 'react-native';
import {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  Easing,
  cancelAnimation,
} from 'react-native-reanimated';

import { CircleLayout, useCirclePositions } from 'react-native-circle-layout';

import { AnimView } from '../AnimatedComponents';

import { Button, CircleBadge, View } from '../design_system/atoms';
import { ScreenHeader } from '../design_system/molecules';
import {
  radii,
  type,
  useThemedStyles,
  type Colors,
  type Theme,
} from '../design_system/style';
import { useShowOnMount } from '../hooks/useShowOnMount';

type OrbitalRing = {
  radius: number;
  speed: number;
  color: 'chart1' | 'chart2' | 'textSecondary';
  items: { icon: AntDesignIconName; label: string }[];
};

const RINGS: OrbitalRing[] = [
  {
    radius: 60,
    speed: 8000,
    color: 'chart1',
    items: [
      { icon: 'api', label: 'API' },
      { icon: 'database', label: 'DB' },
    ],
  },
  {
    radius: 110,
    speed: 12000,
    color: 'chart2',
    items: [
      { icon: 'mobile', label: 'Mobile' },
      { icon: 'laptop', label: 'Web' },
      { icon: 'tablet', label: 'Tablet' },
    ],
  },
  {
    radius: 160,
    speed: 18000,
    color: 'textSecondary',
    items: [
      { icon: 'user', label: 'Users' },
      { icon: 'team', label: 'Teams' },
      { icon: 'global', label: 'Global' },
      { icon: 'cloud', label: 'Cloud' },
    ],
  },
];

const OrbitRing = ({
  ring,
  onItemPress,
  isPaused,
}: {
  ring: OrbitalRing;
  onItemPress: (label: string) => void;
  isPaused: boolean;
}) => {
  const rotation = useSharedValue(0);
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme<Theme>();
  const color = colors[ring.color];
  const onColor = {
    chart1: colors.onChart1,
    chart2: colors.onChart2,
    textSecondary: colors.textInverse,
  }[ring.color];

  React.useEffect(() => {
    if (isPaused) {
      cancelAnimation(rotation);
    } else {
      rotation.value = withRepeat(
        withTiming(rotation.value + 2 * Math.PI, {
          duration: ring.speed,
          easing: Easing.linear,
        }),
        -1,
        false
      );
    }
  }, [isPaused, ring.speed, rotation]);

  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}rad` }],
  }));

  const counterRotationStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${-rotation.value}rad` }],
  }));

  const circleLayoutRef = useShowOnMount();

  const pathMarkers = useCirclePositions({
    count: 16,
    radius: ring.radius,
  });

  return (
    <RNView style={styles.ringWrapper}>
      <RNView
        style={[
          styles.orbitPath,
          {
            width: ring.radius * 2,
            height: ring.radius * 2,
            borderRadius: ring.radius,
            borderColor: `${color}30`,
          },
        ]}
      />
      {pathMarkers.map((pos, i) => (
        <RNView
          key={i}
          style={[
            styles.pathDot,
            {
              backgroundColor: `${color}20`,
              transform: [{ translateX: pos.x }, { translateY: pos.y }],
            },
          ]}
        />
      ))}
      <AnimView style={ringStyle}>
        <CircleLayout
          ref={circleLayoutRef}
          components={ring.items.map((item) => (
            <AnimView key={item.label} style={counterRotationStyle}>
              <Pressable onPress={() => onItemPress(item.label)}>
                <CircleBadge size={36} color={color}>
                  <AntDesign name={item.icon} size={16} color={onColor} />
                </CircleBadge>
              </Pressable>
            </AnimView>
          ))}
          radius={ring.radius}
          startAngle={-Math.PI / 2}
        />
      </AnimView>
    </RNView>
  );
};

const OrbitalAnimation = () => {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme<Theme>();
  const [paused, setPaused] = React.useState(false);
  const [detail, setDetail] = React.useState<string | null>(null);

  const handleItemPress = (label: string) => {
    setPaused(true);
    setDetail(label);
  };

  const handleResume = () => {
    setPaused(false);
    setDetail(null);
  };

  return (
    <View flex={1}>
      <ScreenHeader
        title="Orbital system"
        subtitle="CircleLayout per ring · useCirclePositions markers · Tap to pause"
      />

      <View flex={1} alignItems="center" justifyContent="center">
        <RNView style={styles.solarSystem}>
          <Pressable style={styles.sunWrapper} onPress={handleResume}>
            <CircleBadge size={48} color={colors.chart4}>
              <AntDesign
                name="code-sandbox"
                size={24}
                color={colors.onChart4}
              />
            </CircleBadge>
          </Pressable>

          {RINGS.map((ring, i) => (
            <OrbitRing
              key={i}
              ring={ring}
              onItemPress={handleItemPress}
              isPaused={paused}
            />
          ))}
        </RNView>

        {detail && (
          <RNView style={styles.detailCard}>
            <Text style={styles.detailTitle}>{detail}</Text>
            <Text style={styles.subtitle}>
              Orbits paused. Tap center to resume.
            </Text>
            <Button label="Resume" onPress={handleResume} />
          </RNView>
        )}
      </View>
    </View>
  );
};

const createStyles = (colors: Colors) =>
  StyleSheet.create({
    subtitle: {
      ...type.bodySm,
      color: colors.textSecondary,
    },
    solarSystem: {
      width: 360,
      height: 360,
      alignItems: 'center',
      justifyContent: 'center',
    },
    sunWrapper: {
      zIndex: 10,
    },
    ringWrapper: {
      position: 'absolute',
      alignItems: 'center',
      justifyContent: 'center',
    },
    orbitPath: {
      position: 'absolute',
      borderWidth: 1,
      borderStyle: 'dashed',
    },
    pathDot: {
      position: 'absolute',
      width: 4,
      height: 4,
      borderRadius: 2,
      marginLeft: -2,
      marginTop: -2,
    },
    detailCard: {
      marginTop: 24,
      backgroundColor: colors.bgSubtle,
      padding: 16,
      borderRadius: radii.l,
      alignItems: 'center',
      gap: 8,
    },
    detailTitle: {
      ...type.heading,
      color: colors.textPrimary,
    },
  });

export default OrbitalAnimation;
