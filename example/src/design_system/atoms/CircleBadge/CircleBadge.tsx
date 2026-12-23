import * as React from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';

export type CircleBadgeProps = {
  /** Diameter in pixels. */
  size: number;
  /** Fill color. */
  color: string;
  style?: ViewStyle;
  children?: React.ReactNode;
};

const CircleBadge = ({ size, color, style, children }: CircleBadgeProps) => {
  return (
    <View
      style={[
        styles.badge,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default CircleBadge;
