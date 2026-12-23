import type { SvgComponents } from './svg';
import type { GradientShape } from './utils/gradient';

/**
 * Defines the gradient one sector fills with.
 * @param props The properties passed to the component
 * @param props.id The id the sector's path refers to.
 * @param props.shape Where the gradient goes on the sector's canvas.
 * @param props.svg The `react-native-svg` components to draw with.
 * @returns The definition.
 */
export function SectorGradientDefs({
  id,
  shape,
  svg: { Defs, LinearGradient, RadialGradient, Stop },
}: {
  id: string;
  shape: GradientShape;
  svg: SvgComponents;
}) {
  const stops = shape.stops.map(({ offset, color, opacity = 1 }, i) => (
    <Stop
      // Stops have nothing but their place to tell them apart.
      // eslint-disable-next-line @eslint-react/no-array-index-key -- two stops may be identical, and they are never reordered on their own.
      key={i}
      offset={offset}
      stopColor={color}
      stopOpacity={opacity}
    />
  ));

  return (
    <Defs>
      {shape.type === 'linear' ? (
        <LinearGradient
          id={id}
          gradientUnits="userSpaceOnUse"
          x1={shape.x1}
          y1={shape.y1}
          x2={shape.x2}
          y2={shape.y2}
        >
          {stops}
        </LinearGradient>
      ) : (
        <RadialGradient
          id={id}
          gradientUnits="userSpaceOnUse"
          cx={shape.cx}
          cy={shape.cy}
          fx={shape.cx}
          fy={shape.cy}
          r={shape.r}
        >
          {stops}
        </RadialGradient>
      )}
    </Defs>
  );
}
