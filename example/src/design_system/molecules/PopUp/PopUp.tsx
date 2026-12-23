import { use, useEffect } from 'react';

import { AppContext } from '../../../AppContext';
import { Text } from '../../atoms/Text';
import { View } from '../../atoms/View';
import { radii, space } from '../../style';

export type PopUpProps = {
  message: string;
};

const PopUp = ({ message }: PopUpProps) => {
  const { closePopUp } = use(AppContext);

  useEffect(() => {
    const id = setTimeout(() => {
      closePopUp();
    }, 1000 * 5);

    return () => {
      clearTimeout(id);
    };
  }, [closePopUp, message]);

  return (
    <View
      backgroundColor="bgInverse"
      bottom={0}
      justifyContent="center"
      left={0}
      margin="l"
      minHeight={48}
      paddingStart="m"
      position="absolute"
      right={0}
      style={{ borderRadius: radii.m, paddingVertical: space.sm }}
    >
      <Text color="textInverse">{message}</Text>
    </View>
  );
};

export default PopUp;
