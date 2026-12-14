import { Pressable } from 'react-native';
import Animated from 'react-native-reanimated';

export const AnimView = Animated.View;
export const AnimPressable = Animated.createAnimatedComponent(Pressable);
