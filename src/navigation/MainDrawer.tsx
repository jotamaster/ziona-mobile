import { createDrawerNavigator } from "@react-navigation/drawer";
import { useMemo } from "react";
import { Platform } from "react-native";

import { useNeuTheme } from "@/context/ThemeContext";
import { InvitationsScreen } from "@/screens/InvitationsScreen";

import { AppDrawerContent } from "./AppDrawerContent";
import { DrawerMenuButton } from "./DrawerMenuButton";
import { HomeStackNavigator } from "./HomeStack";
import type { AppDrawerParamList } from "./types";

const Drawer = createDrawerNavigator<AppDrawerParamList>();

export function MainDrawerNavigator() {
  const { palette } = useNeuTheme();

  const drawerHeaderScreenOptions = useMemo(
    () => ({
      headerStyle: { backgroundColor: palette.surfaceElevated },
      headerTintColor: palette.text,
      headerTitleStyle: { fontWeight: "600" as const, color: palette.text },
      headerShadowVisible: false,
    }),
    [palette],
  );

  const drawerScreenOptions = useMemo(
    () => ({
      drawerPosition: "left" as const,
      headerShown: false,
      drawerType: "front" as const,
      drawerStyle: {
        backgroundColor: palette.surfaceElevated,
        width: "86%" as const,
        maxWidth: 320,
        ...Platform.select({
          ios: {
            borderTopRightRadius: 0,
            borderBottomRightRadius: 0,
            overflow: "hidden" as const,
          },
          default: {},
        }),
      },
    }),
    [palette.surfaceElevated],
  );

  return (
    <Drawer.Navigator drawerContent={(props) => <AppDrawerContent {...props} />} screenOptions={drawerScreenOptions}>
      <Drawer.Screen name="Home" component={HomeStackNavigator} options={{ title: "Espacios" }} />
      <Drawer.Screen
        name="Invitations"
        component={InvitationsScreen}
        options={({ navigation }) => ({
          ...drawerHeaderScreenOptions,
          headerShown: true,
          title: "Invitaciones",
          headerLeft: () => <DrawerMenuButton onPress={() => navigation.openDrawer()} />,
          contentStyle: { backgroundColor: palette.bg },
        })}
      />
    </Drawer.Navigator>
  );
}
