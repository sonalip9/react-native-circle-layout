import { useTheme } from '@shopify/restyle';
import {
  AntDesign,
  type AntDesignIconName,
} from '@react-native-vector-icons/ant-design';
import { Pressable, TouchableOpacity } from 'react-native';
import { AnimationType, CircleLayout } from 'react-native-circle-layout';

import { CircleBadge, View } from '../design_system/atoms';
import type { Theme } from '../design_system/style';
import { useToggle } from '../hooks/useToggle';
import { parallelAnimation } from '../utils/animationPresets';

type Icon = AntDesignIconName;

const icons: Icon[] = ['edit', 'home', 'star', 'delete', 'search', 'setting'];
const SECTION_ANGLE = (2 * Math.PI) / icons.length;
const subIcons: Icon[] = ['group', 'idcard', 'phone', 'camera'];

const RING_ANIMATION = parallelAnimation({
  [AnimationType.LINEAR]: { duration: 500 },
  [AnimationType.OPACITY]: { duration: 500 },
});

const Component = ({ icon, rotation }: { icon: Icon; rotation: number }) => {
  const [showCircleComponent, toggleShowCircleComponent] = useToggle();
  const { colors } = useTheme<Theme>();

  return (
    <View style={{ transform: [{ rotate: `${rotation}rad` }] }}>
      <CircleLayout
        visible={showCircleComponent}
        centerComponent={
          <TouchableOpacity onPress={toggleShowCircleComponent}>
            <CircleBadge
              size={48}
              color={colors.bgSurface}
              style={{ transform: [{ rotate: `${-rotation}rad` }] }}
            >
              <AntDesign color={colors.textPrimary} name={icon} size={24} />
            </CircleBadge>
          </TouchableOpacity>
        }
        components={subIcons.map((subIcon) => (
          <AntDesign
            key={subIcon}
            color={colors.onChart2}
            style={{ transform: [{ rotate: `${-rotation}rad` }], padding: 8 }}
            name={subIcon}
            size={12}
          />
        ))}
        animationProps={RING_ANIMATION}
        radius={60}
        startAngle={SECTION_ANGLE / 2}
        sweepAngle={SECTION_ANGLE * 2}
        bgConfig={{ color: colors.chart2, outerRadius: 80, innerRadius: 40 }}
      />
    </View>
  );
};

const NestedRingMenu = () => {
  const [showCircleComponent, toggleShowCircleComponent] = useToggle();
  const { colors } = useTheme<Theme>();

  return (
    <View flex={1} alignItems="center" justifyContent="center">
      <CircleLayout
        visible={showCircleComponent}
        centerComponent={
          <Pressable onPress={toggleShowCircleComponent}>
            <CircleBadge size={48} color={colors.actionPrimaryBg}>
              <AntDesign
                color={colors.actionPrimaryText}
                size={24}
                name={showCircleComponent ? 'close' : 'appstore'}
              />
            </CircleBadge>
          </Pressable>
        }
        components={icons.map((icon, index) => {
          const rotation = index * SECTION_ANGLE - Math.PI / 2;
          return <Component key={icon} icon={icon} rotation={rotation} />;
        })}
        containerStyle={{ bottom: 10, left: 0, position: 'absolute', right: 0 }}
        animationProps={RING_ANIMATION}
        radius={120}
        startAngle={0}
        sweepAngle={Math.PI * 2}
        bgConfig={{ color: colors.bgSubtle, innerRadius: 40, outerRadius: 120 }}
      />
    </View>
  );
};

export default NestedRingMenu;
