import {
  color,
  createRestyleComponent,
  spacing,
  useTheme,
  type ColorProps,
  type SpacingProps,
} from '@shopify/restyle';
import { Switch as RNSwitch, type ViewStyle } from 'react-native';

import type { Theme } from '../../style';
import { Text } from '../../atoms/Text';
import { View, type ViewProps } from '../../atoms/View';
import { resolveStyles } from '../../../utils/resolveStyles';

type SwitchOwnProps = {
  leftLabel: string;
  rightLabel?: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  isDisabled?: boolean;
};

type SwitchComponentProps = Omit<ViewProps, 'style'> &
  SwitchOwnProps & { style?: (ViewStyle & { color?: string })[] };

const SwitchComponent = ({
  leftLabel,
  rightLabel,
  value,
  onValueChange,
  isDisabled = false,
  style,
}: SwitchComponentProps) => {
  const containerStyle = resolveStyles(style);
  const { colors } = useTheme<Theme>();

  return (
    <View
      alignItems="center"
      style={containerStyle}
      flexDirection="row"
      gap="s"
    >
      <View flex={1} flexDirection="row" justifyContent="flex-end">
        <Text flexWrap={'wrap'} textAlign="right">
          {leftLabel}
        </Text>
      </View>

      <RNSwitch
        value={value}
        onValueChange={onValueChange}
        disabled={isDisabled}
        trackColor={{
          false: colors.actionDisabledBg,
          true: colors.actionPrimaryBg,
        }}
        thumbColor={colors.white}
        style={{ alignSelf: 'center' }}
      />

      {
        <View flex={1} flexDirection="row">
          <Text flexWrap={'wrap'}>{rightLabel}</Text>
        </View>
      }
    </View>
  );
};

export type SwitchProps = SpacingProps<Theme> &
  ColorProps<Theme> &
  SwitchOwnProps;

const Switch = createRestyleComponent<SwitchProps, Theme>(
  [spacing, color],
  SwitchComponent
);

export default Switch;
