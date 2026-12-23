import { useTheme } from '@shopify/restyle';
import { AntDesign } from '@react-native-vector-icons/ant-design';
import { use } from 'react';

import { AnimationType, CircleLayout } from 'react-native-circle-layout';

import { AppContext } from '../AppContext';

import { Pressable, TouchableOpacity } from 'react-native';
import { CircleBadge, View } from '../design_system/atoms';
import type { Theme } from '../design_system/style';
import { useToggle } from '../hooks/useToggle';
import { parallelAnimation } from '../utils/animationPresets';

type Icon = 'delete' | 'edit' | 'home' | 'star';

const RadialMenu = () => {
  const icons: Icon[] = ['edit', 'home', 'star', 'delete'];
  const [showCircleComponent, toggleShowCircleComponent] = useToggle();
  const { showPopUp } = use(AppContext);
  const { colors } = useTheme<Theme>();

  return (
    <View flex={1}>
      <CircleLayout
        visible={showCircleComponent}
        centerComponent={
          <TouchableOpacity onPress={toggleShowCircleComponent}>
            <CircleBadge size={56} color={colors.actionPrimaryBg}>
              <AntDesign
                color={colors.actionPrimaryText}
                name={showCircleComponent ? 'close' : 'appstore'}
                size={24}
              />
            </CircleBadge>
          </TouchableOpacity>
        }
        components={icons.map((icon) => (
          <Pressable
            key={icon}
            onPress={() =>
              showPopUp({ message: `The ${icon} button was clicked.` })
            }
          >
            <CircleBadge size={48} color={colors.bgSubtle}>
              <AntDesign color={colors.textPrimary} name={icon} size={24} />
            </CircleBadge>
          </Pressable>
        ))}
        containerStyle={{
          bottom: 0,
          left: 0,
          right: 0,
          position: 'absolute',
        }}
        animationProps={parallelAnimation({
          [AnimationType.LINEAR]: { duration: 500 },
          [AnimationType.OPACITY]: { duration: 500 },
        })}
        radius={100}
        startAngle={0}
        sweepAngle={Math.PI}
      />
    </View>
  );
};

export default RadialMenu;
