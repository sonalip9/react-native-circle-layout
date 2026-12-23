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
  withSpring,
  interpolate,
} from 'react-native-reanimated';

import { AnimationType, CircleLayout } from 'react-native-circle-layout';

import { AnimView } from '../AnimatedComponents';

import { CircleBadge, View } from '../design_system/atoms';
import { ScreenHeader } from '../design_system/molecules';
import {
  fonts,
  type,
  useThemedStyles,
  type Colors,
  type Theme,
} from '../design_system/style';
import { useCircleVisibilityRef } from '../hooks/useCircleVisibilityRef';
import { sequenceAnimation } from '../utils/animationPresets';

const NAV_ITEMS: {
  icon: AntDesignIconName;
  label: string;
  color: 'chart1' | 'chart2';
}[] = [
  { icon: 'home', label: 'Home', color: 'chart1' },
  { icon: 'search', label: 'Search', color: 'chart2' },
  { icon: 'heart', label: 'Favorites', color: 'chart1' },
  { icon: 'user', label: 'Profile', color: 'chart2' },
  { icon: 'setting', label: 'Settings', color: 'chart1' },
];

const RADIUS = 140;

const CircularNavMenu = () => {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme<Theme>();
  const [isOpen, setIsOpen] = React.useState(false);
  const expanded = useSharedValue(0);
  const { ref: circleLayoutRef, show, hide } = useCircleVisibilityRef();

  const toggle = () => {
    const next = !isOpen;
    setIsOpen(next);
    expanded.value = withSpring(next ? 1 : 0, {
      damping: 15,
      stiffness: 120,
      mass: 0.8,
    });
    if (next) {
      show();
    } else {
      hide();
    }
  };

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: interpolate(expanded.value, [0, 1], [0, 0.5]),
  }));

  const fabRotation = useAnimatedStyle(() => ({
    transform: [
      {
        rotate: `${interpolate(expanded.value, [0, 1], [0, 45])}deg`,
      },
    ],
  }));

  return (
    <View flex={1}>
      <View flex={1}>
        <ScreenHeader
          title="Circular navigation"
          subtitle="CircleLayout half-circle fan-out from bottom"
        />

        <RNView style={styles.pageContent}>
          <AntDesign name="home" size={48} color={colors.textLink} />
          <Text style={styles.pageTitle}>Home</Text>
          <Text style={styles.subtitle}>Tap the + button below</Text>
        </RNView>
      </View>

      {isOpen && (
        <AnimView style={[styles.backdrop, backdropStyle]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={toggle} />
        </AnimView>
      )}

      <CircleLayout
        components={NAV_ITEMS.map((item) => (
          <Pressable key={item.label}>
            <CircleBadge size={64} color={colors[item.color]}>
              <AntDesign
                name={item.icon}
                size={20}
                color={
                  colors[item.color === 'chart1' ? 'onChart1' : 'onChart2']
                }
              />
              <Text
                style={[
                  styles.navLabel,
                  item.color === 'chart2' && { color: colors.onChart2 },
                ]}
              >
                {item.label}
              </Text>
            </CircleBadge>
          </Pressable>
        ))}
        centerComponent={
          <RNView style={styles.fabContainer}>
            <Pressable onPress={toggle}>
              <AnimView style={fabRotation}>
                <CircleBadge size={56} color={colors.actionPrimaryBg}>
                  <AntDesign
                    name="plus"
                    size={24}
                    color={colors.actionPrimaryText}
                  />
                </CircleBadge>
              </AnimView>
            </Pressable>
          </RNView>
        }
        radius={RADIUS}
        sweepAngle={Math.PI}
        ref={circleLayoutRef}
        containerStyle={styles.menuContainer}
        animationProps={sequenceAnimation(
          {
            [AnimationType.LINEAR]: { duration: 300 },
            [AnimationType.OPACITY]: { duration: 200 },
          },
          50
        )}
      />
    </View>
  );
};

const createStyles = (colors: Colors) =>
  StyleSheet.create({
    subtitle: {
      ...type.bodySm,
      color: colors.textSecondary,
    },
    pageContent: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
    },
    pageTitle: {
      ...type.title,
      color: colors.textPrimary,
      marginTop: 16,
    },
    backdrop: {
      ...StyleSheet.absoluteFill,
      backgroundColor: colors.scrim,
    },
    menuContainer: {
      position: 'absolute',
      bottom: 0,
      left: 0,
      right: 0,
    },
    navLabel: {
      ...type.caption,
      fontFamily: fonts.sansBold,
      color: colors.onChart1,
    },
    fabContainer: {
      alignItems: 'center',
    },
  });

export default CircularNavMenu;
