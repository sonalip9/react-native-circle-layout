import { useTheme } from '@shopify/restyle';
import { Pressable, StyleSheet, Text } from 'react-native';

import { CONTROL_MIN, radii, space, type, type Theme } from '../../style';

export type ButtonProps = {
  onPress: () => void;
  label: string;
  /** Use one primary button per view. */
  variant?: 'primary' | 'secondary';
  disabled?: boolean;
};

const Button = ({
  onPress,
  label,
  variant = 'primary',
  disabled = false,
}: ButtonProps) => {
  const { colors } = useTheme<Theme>();

  const resolveColors = (pressed: boolean) => {
    if (disabled) {
      return {
        background: colors.actionDisabledBg,
        text: colors.actionDisabledText,
        border: colors.transparent,
      };
    }
    if (variant === 'primary') {
      return {
        background: pressed
          ? colors.actionPrimaryPressed
          : colors.actionPrimaryBg,
        text: colors.actionPrimaryText,
        border: colors.transparent,
      };
    }
    const text = pressed
      ? colors.actionSecondaryPressedText
      : colors.actionSecondaryText;
    return {
      background: pressed
        ? colors.actionSecondaryPressed
        : colors.actionSecondaryBg,
      text,
      border: text,
    };
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => {
        const { background, border } = resolveColors(pressed);
        return [
          styles.button,
          { backgroundColor: background, borderColor: border },
        ];
      }}
    >
      {({ pressed }) => (
        <Text style={[type.button, { color: resolveColors(pressed).text }]}>
          {label}
        </Text>
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: CONTROL_MIN,
    paddingHorizontal: space.l,
    borderWidth: 2,
    borderRadius: radii.m,
  },
});

export default Button;
