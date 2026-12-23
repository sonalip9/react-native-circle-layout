import { useTheme } from '@shopify/restyle';
import { use, useCallback, useMemo, useReducer, useState } from 'react';
import {
  Platform,
  ScrollView,
  TouchableOpacity,
  useWindowDimensions,
} from 'react-native';
import {
  AnimationCombinationType,
  AnimationType,
  CircleLayout,
  type AnimationConfig,
} from 'react-native-circle-layout';

import { AppContext } from '../AppContext';
import { Button, Text, View } from '../design_system/atoms';
import { Dropdown, SliderWithLabel, Switch } from '../design_system/molecules';
import type { ColorName, Theme } from '../design_system/style';

const DEFAULT_OUTER_RADIUS = 100;
const DEFAULT_EXPANDED_OUTER_RADIUS = 130;
const DEFAULT_BG_COLOR: ColorName = 'chart1';

type State = {
  isCenterClickable: boolean;
  showCircle: boolean;
  radius: number;
  sweepAngle: number;
  startAngle: number;
  numberOfPoints: number;
  isParallelAnimation: boolean;
  animationTypeList: AnimationType[];
  animationDuration: number;
  animationGap: number;
  animationDelay: number;
  isLayoutAnimated: boolean;
  layoutAnimationDuration: number;
  showBackground: boolean;
  bgColor: ColorName;
  strokeColor: ColorName;
  strokeWidth: number;
  innerRadius: number;
  outerRadius: number;
  enableSectorSelect: boolean;
  selectedIndex?: number;
  expandedOuterRadius: number;
  showContainerBackground: boolean;
  highlightCenterComponent: boolean;
  weights?: number[];
};

const initialState: State = {
  isCenterClickable: false,
  showCircle: false,
  radius: 100,
  sweepAngle: 2 * Math.PI,
  startAngle: 0,
  numberOfPoints: 10,
  isParallelAnimation: false,
  animationTypeList: [
    AnimationType.OPACITY,
    AnimationType.LINEAR,
    AnimationType.CIRCULAR,
  ],
  animationDuration: 500,
  animationGap: 0,
  animationDelay: 0,
  isLayoutAnimated: false,
  layoutAnimationDuration: 500,
  showBackground: false,
  bgColor: DEFAULT_BG_COLOR,
  strokeColor: DEFAULT_BG_COLOR,
  strokeWidth: 1,
  innerRadius: 0,
  outerRadius: DEFAULT_OUTER_RADIUS,
  enableSectorSelect: false,
  selectedIndex: undefined,
  expandedOuterRadius: DEFAULT_EXPANDED_OUTER_RADIUS,
  showContainerBackground: false,
  highlightCenterComponent: false,
};

type Action =
  | { type: 'SET'; field: keyof State; value: State[keyof State] }
  | { type: 'TOGGLE_CIRCLE' }
  | { type: 'RESET' };

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'SET':
      if (action.field === 'numberOfPoints') {
        const numberOfPoints = action.value as number;
        const weights = state.weights
          ? Array.from(
              { length: numberOfPoints },
              (_, i) => state.weights?.[i] ?? Math.floor(Math.random() * 10) + 1
            )
          : state.weights;
        const selectedIndex =
          state.selectedIndex !== undefined &&
          state.selectedIndex >= numberOfPoints
            ? undefined
            : state.selectedIndex;
        return { ...state, numberOfPoints, weights, selectedIndex };
      }
      if (action.field === 'enableSectorSelect' && !action.value) {
        return {
          ...state,
          enableSectorSelect: false,
          selectedIndex: undefined,
        };
      }
      return { ...state, [action.field]: action.value };
    case 'TOGGLE_CIRCLE':
      return { ...state, showCircle: !state.showCircle };
    case 'RESET':
      return initialState;
  }
}

const Playground = () => {
  const { showPopUp } = use(AppContext);
  const { colors, borderRadii } = useTheme<Theme>();
  const colorOptions = Object.keys(colors)
    .filter((name) => name !== 'transparent')
    .map((name) => ({ label: name, value: name }));
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const maxRadius = useMemo(
    () => Number((Math.min(windowWidth, windowHeight) * 0.4).toFixed(0)),
    [windowWidth, windowHeight]
  );

  const [state, dispatch] = useReducer(reducer, initialState);
  const [hasWeights, setHasWeights] = useState(false);

  const set = useCallback(
    <K extends keyof State>(field: K) =>
      (value: State[K]) =>
        dispatch({ type: 'SET', field, value }),
    []
  );

  const createComponents = (n: number) => {
    const components = [];

    for (let i = 0; i < n; i += 1) {
      components.push(
        <View key={i} alignItems="center">
          <View bg="chart1" borderRadius={'pill'} height={10} width={10} />
          <Text>Point {i}</Text>
        </View>
      );
    }

    return components;
  };

  return (
    <ScrollView
      contentContainerStyle={{
        flexDirection: windowWidth > windowHeight ? 'row' : 'column',
        alignItems: 'center',
        justifyContent: 'space-around',
        minHeight: '100%',
        minWidth: '100%',
        padding: 24,
        gap: 24,
        overflow: Platform.select({ web: 'scroll', default: 'visible' }),
      }}
      style={{ flex: 1 }}
    >
      <CircleLayout
        visible={state.showCircle}
        animationProps={{
          animationCombinationType: state.isParallelAnimation
            ? AnimationCombinationType.PARALLEL
            : AnimationCombinationType.SEQUENCE,
          animationGap: state.animationGap,
          animationConfigs: state.animationTypeList.reduce<
            Partial<Record<AnimationType, AnimationConfig>>
          >(
            (acc, animationType) => ({
              ...acc,
              [animationType]: {
                duration: state.animationDuration,
                delay: state.animationDelay,
              },
            }),
            {}
          ),
          ...(state.isLayoutAnimated && {
            layoutAnimationConfig: {
              duration: state.layoutAnimationDuration,
            },
          }),
        }}
        bgConfig={
          state.showBackground
            ? {
                color: colors[state.bgColor],
                strokeColor: colors[state.strokeColor],
                strokeWidth: state.strokeWidth,
                innerRadius: state.innerRadius,
                outerRadius: state.outerRadius,
                ...(state.enableSectorSelect && {
                  selectedIndex: state.selectedIndex,
                  expandedOuterRadius: state.expandedOuterRadius,
                  onSectorPress: (index: number) =>
                    dispatch({
                      type: 'SET',
                      field: 'selectedIndex',
                      value: state.selectedIndex === index ? undefined : index,
                    }),
                }),
              }
            : undefined
        }
        centerComponent={
          <TouchableOpacity
            style={{
              backgroundColor: colors.actionPrimaryBg,
              borderRadius: borderRadii.pill,
              height: 25,
              width: 25,
            }}
            disabled={!state.isCenterClickable}
            onPress={() => dispatch({ type: 'TOGGLE_CIRCLE' })}
          ></TouchableOpacity>
        }
        centerComponentContainerStyle={
          state.highlightCenterComponent
            ? {
                borderWidth: 2,
                borderColor: colors.chart3,
                borderRadius: 999,
              }
            : undefined
        }
        components={createComponents(state.numberOfPoints)}
        containerStyle={{
          height: maxRadius * 2.2,
          width: maxRadius * 2.2,
          borderWidth: 1,
          borderColor: colors.borderDefault,
          borderRadius: borderRadii.l,
          backgroundColor: state.showContainerBackground
            ? colors.bgSubtle
            : 'transparent',
        }}
        radius={state.radius}
        startAngle={state.startAngle}
        sweepAngle={state.sweepAngle}
        weights={state.weights}
      />

      <View
        gap="xl"
        alignItems="center"
        borderWidth={1}
        borderColor="borderDefault"
        backgroundColor="bgSurface"
        padding="m"
        borderRadius="l"
      >
        <View gap="s">
          <Text variant="label">Layout</Text>
          <Switch
            leftLabel="Center clickable"
            value={state.isCenterClickable}
            onValueChange={set('isCenterClickable')}
          />
          <SliderWithLabel
            label="Radius"
            maximumValue={maxRadius}
            minimumValue={1}
            onValueChange={set('radius')}
            step={1}
            value={state.radius}
          />
          <SliderWithLabel
            label="Sweep angle"
            maximumValue={360}
            minimumValue={0}
            onValueChange={(value) =>
              dispatch({
                type: 'SET',
                field: 'sweepAngle',
                value: (value * Math.PI) / 180,
              })
            }
            step={5}
            value={(state.sweepAngle * 180) / Math.PI}
            unit="°"
          />
          <SliderWithLabel
            label="Start angle"
            maximumValue={360}
            minimumValue={0}
            onValueChange={(value) =>
              dispatch({
                type: 'SET',
                field: 'startAngle',
                value: (value * Math.PI) / 180,
              })
            }
            step={5}
            value={(state.startAngle * 180) / Math.PI}
            unit="°"
          />
          <SliderWithLabel
            label="Number of points"
            maximumValue={20}
            minimumValue={2}
            onValueChange={set('numberOfPoints')}
            step={1}
            value={state.numberOfPoints}
          />
          <Switch
            leftLabel="Container background off"
            rightLabel="Container background on"
            value={state.showContainerBackground}
            onValueChange={set('showContainerBackground')}
          />
          <Switch
            leftLabel="Center component plain"
            rightLabel="Center component highlighted"
            value={state.highlightCenterComponent}
            onValueChange={set('highlightCenterComponent')}
          />
          <Switch
            leftLabel="Weights off"
            rightLabel="Weights on"
            value={hasWeights}
            onValueChange={(value) => {
              setHasWeights(value);
              if (value) {
                const weights = Array.from(
                  { length: state.numberOfPoints },
                  () => Math.floor(Math.random() * 10) + 1
                );
                dispatch({ type: 'SET', field: 'weights', value: weights });
              } else {
                dispatch({ type: 'SET', field: 'weights', value: undefined });
              }
            }}
          />
          {hasWeights && (
            <View gap="s">
              <Text variant="label">Weights</Text>
              {state.weights?.map((weight, index) => (
                <SliderWithLabel
                  key={index}
                  label={`Weight ${index + 1}`}
                  maximumValue={10}
                  minimumValue={1}
                  onValueChange={(value) => {
                    const newWeights = [...(state.weights || [])];
                    newWeights[index] = value;
                    dispatch({
                      type: 'SET',
                      field: 'weights',
                      value: newWeights,
                    });
                  }}
                  step={1}
                  value={weight}
                />
              ))}
            </View>
          )}
        </View>

        <View gap="s">
          <Text variant="label">Background</Text>
          <Switch
            leftLabel="Background off"
            rightLabel="Background on"
            value={state.showBackground}
            onValueChange={set('showBackground')}
          />
          <Dropdown
            onValueChange={(value) =>
              dispatch({
                type: 'SET',
                field: 'bgColor',
                value: value as ColorName,
              })
            }
            label="Background color"
            options={colorOptions}
            placeholder="Select a color"
            value={state.bgColor}
            variant="single"
            isDisabled={!state.showBackground}
            width={'100%'}
          />
          <Dropdown
            onValueChange={(value) =>
              dispatch({
                type: 'SET',
                field: 'strokeColor',
                value: value as ColorName,
              })
            }
            label="Stroke color"
            options={colorOptions}
            placeholder="Select a color"
            value={state.strokeColor}
            variant="single"
            isDisabled={!state.showBackground}
            width={'100%'}
          />
          <SliderWithLabel
            label="Stroke width"
            maximumValue={10}
            minimumValue={0}
            onValueChange={set('strokeWidth')}
            step={1}
            value={state.strokeWidth}
            isDisabled={!state.showBackground}
          />
          <SliderWithLabel
            label="Inner radius"
            maximumValue={maxRadius}
            minimumValue={0}
            onValueChange={set('innerRadius')}
            step={1}
            value={state.innerRadius}
            isDisabled={!state.showBackground}
          />
          <SliderWithLabel
            label="Outer radius"
            maximumValue={maxRadius}
            minimumValue={0}
            onValueChange={set('outerRadius')}
            step={1}
            value={state.outerRadius}
            isDisabled={!state.showBackground}
          />
          <Switch
            leftLabel="Sector select off"
            rightLabel="Sector select on"
            value={state.enableSectorSelect}
            onValueChange={set('enableSectorSelect')}
            isDisabled={!state.showBackground}
          />
          <SliderWithLabel
            label="Expanded outer radius"
            maximumValue={maxRadius}
            minimumValue={state.outerRadius}
            onValueChange={set('expandedOuterRadius')}
            step={1}
            value={state.expandedOuterRadius}
            isDisabled={!state.showBackground || !state.enableSectorSelect}
          />
          {state.enableSectorSelect && (
            <Text>
              {state.selectedIndex === undefined
                ? 'Tap a sector to expand it'
                : `Selected sector: ${state.selectedIndex}`}
            </Text>
          )}
        </View>

        <View gap="s">
          <Text variant="label">Animation</Text>
          <Switch
            leftLabel="Sequential animation"
            rightLabel="Parallel animation"
            value={state.isParallelAnimation}
            onValueChange={set('isParallelAnimation')}
          />
          <Dropdown
            onValueChange={(value) =>
              dispatch({
                type: 'SET',
                field: 'animationTypeList',
                value: value as AnimationType[],
              })
            }
            label="Animation types"
            options={Object.values(AnimationType).map(
              (animationType: AnimationType) => ({
                label: animationType,
                value: animationType,
              })
            )}
            placeholder="Select animation types"
            value={state.animationTypeList}
            variant="multiple"
            maintainSelectionOrder
            width={'100%'}
          />
          <SliderWithLabel
            label="Animation duration"
            maximumValue={2000}
            minimumValue={0}
            onValueChange={set('animationDuration')}
            step={100}
            value={state.animationDuration}
            unit="ms"
          />
          <SliderWithLabel
            label="Animation gap"
            maximumValue={300}
            minimumValue={0}
            onValueChange={set('animationGap')}
            step={10}
            value={state.animationGap}
            unit="ms"
          />
          <SliderWithLabel
            label="Animation delay"
            maximumValue={1000}
            minimumValue={0}
            onValueChange={set('animationDelay')}
            step={50}
            value={state.animationDelay}
            unit="ms"
          />
          <Switch
            leftLabel="Layout animation off"
            rightLabel="Layout animation on"
            value={state.isLayoutAnimated}
            onValueChange={set('isLayoutAnimated')}
          />
          <SliderWithLabel
            label="Layout Duration"
            maximumValue={2000}
            minimumValue={0}
            onValueChange={set('layoutAnimationDuration')}
            step={100}
            value={state.layoutAnimationDuration}
            unit="ms"
            isDisabled={!state.isLayoutAnimated}
          />
        </View>

        <View gap="s" width="90%">
          <Button
            onPress={() => {
              if (state.isCenterClickable) {
                showPopUp({
                  message:
                    "Click the center component's circle to toggle the layout!",
                });
              } else {
                dispatch({ type: 'TOGGLE_CIRCLE' });
              }
            }}
            label={
              state.showCircle ? 'Hide circle layout' : 'Show circle layout'
            }
          />
          <Button
            onPress={() => dispatch({ type: 'RESET' })}
            label="Reset"
            variant="secondary"
          />
        </View>
      </View>
    </ScrollView>
  );
};

export default Playground;
