import {
  AtkinsonHyperlegible_400Regular,
  AtkinsonHyperlegible_700Bold,
} from '@expo-google-fonts/atkinson-hyperlegible';
import { FiraCode_400Regular } from '@expo-google-fonts/fira-code';
import { LibreBaskerville_700Bold } from '@expo-google-fonts/libre-baskerville';
import { useFonts } from 'expo-font';
import { Drawer } from 'expo-router/drawer';

import { ThemeProvider } from '@shopify/restyle';
import { StatusBar } from 'expo-status-bar';
import { useMemo, useState } from 'react';

import { AppContext, type AppContextValue } from '../AppContext';
import { PopUp } from '../design_system/molecules';
import type { PopUpProps } from '../design_system/molecules';
import theme, { fonts, palette } from '../design_system/style';

const screenOptions = {
  headerStyle: {
    backgroundColor: palette.paper,
    borderBottomColor: palette.hairline,
    borderBottomWidth: 1,
  },
  headerShadowVisible: false,
  headerTintColor: palette.ink,
  headerTitleStyle: { fontFamily: fonts.serif, fontSize: 18 },
  sceneStyle: { backgroundColor: palette.paper },
  drawerStyle: { backgroundColor: palette.paper },
  drawerActiveTintColor: palette.ink,
  drawerActiveBackgroundColor: palette.gelato,
  drawerInactiveTintColor: palette.muted,
  drawerLabelStyle: { fontFamily: fonts.sansBold },
};

const App = () => {
  const [fontsLoaded, fontError] = useFonts({
    AtkinsonHyperlegible_400Regular,
    AtkinsonHyperlegible_700Bold,
    FiraCode_400Regular,
    LibreBaskerville_700Bold,
  });
  const [popUp, setPopUp] = useState<PopUpProps | undefined>();
  const contextValue: AppContextValue = useMemo(
    () => ({
      closePopUp: () => setPopUp(undefined),
      showPopUp: (popUpProps: PopUpProps) => setPopUp(popUpProps),
    }),
    []
  );

  // Fall back to the system fonts if loading fails.
  if (!fontsLoaded && !fontError) return null;

  return (
    <AppContext value={contextValue}>
      <ThemeProvider theme={theme}>
        <StatusBar style="dark" />
        <Drawer screenOptions={screenOptions}>
          <Drawer.Screen name="index" options={{ title: 'Playground' }} />
          <Drawer.Screen name="RadialMenu" options={{ title: 'Radial menu' }} />
          <Drawer.Screen
            name="NestedRingMenu"
            options={{ title: 'Nested ring menu' }}
          />
          <Drawer.Screen
            name="ReanimatedDriver"
            options={{ title: 'Reanimated driver' }}
          />
          <Drawer.Screen
            name="MotiIntegration"
            options={{ title: 'Moti integration' }}
          />
          <Drawer.Screen
            name="GestureSelector"
            options={{ title: 'Gesture selector' }}
          />
          <Drawer.Screen name="DonutChart" options={{ title: 'Donut chart' }} />
          <Drawer.Screen
            name="OrbitalAnimation"
            options={{ title: 'Orbital animation' }}
          />
          <Drawer.Screen
            name="CircularNavMenu"
            options={{ title: 'Circular nav menu' }}
          />
          <Drawer.Screen name="MediaReel" options={{ title: 'Media reel' }} />
        </Drawer>
        {popUp ? <PopUp {...popUp} /> : null}
      </ThemeProvider>
    </AppContext>
  );
};

export default App;
