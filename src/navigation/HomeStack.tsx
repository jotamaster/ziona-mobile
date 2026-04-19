import { HeaderBackButton } from "@react-navigation/elements";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useMemo } from "react";

import { useNeuTheme } from "@/context/ThemeContext";
import { HomeHubScreen } from "@/screens/HomeHubScreen";
import { SpaceAdminScreen } from "@/screens/SpaceAdminScreen";
import { SpaceDetailScreen } from "@/screens/SpaceDetailScreen";
import { SpacesScreen } from "@/screens/SpacesScreen";
import { TaskDetailScreen } from "@/screens/TaskDetailScreen";

import { DrawerMenuButton } from "./DrawerMenuButton";
import { openDrawerFromChild } from "./openDrawerFromChild";
import type { HomeStackParamList } from "./types";

const Stack = createNativeStackNavigator<HomeStackParamList>();

export function HomeStackNavigator() {
  const { palette } = useNeuTheme();

  const stackOptions = useMemo(
    () => ({
      headerStyle: { backgroundColor: palette.surfaceElevated },
      headerTintColor: palette.text,
      headerTitleStyle: { fontWeight: "600" as const, color: palette.text },
      headerShadowVisible: false,
      contentStyle: { backgroundColor: palette.bg },
    }),
    [palette],
  );

  return (
    <Stack.Navigator
      screenOptions={({ navigation }) => ({
        ...stackOptions,
        headerLeft: (props) =>
          props.canGoBack ? (
            <HeaderBackButton
              label={props.label}
              tintColor={props.tintColor ?? palette.text}
              onPress={() => navigation.goBack()}
            />
          ) : (
            <DrawerMenuButton onPress={() => openDrawerFromChild(navigation)} />
          ),
      })}
      initialRouteName="HomeHub"
    >
      <Stack.Screen name="HomeHub" component={HomeHubScreen} options={{ title: "Inicio" }} />
      <Stack.Screen name="SpacesList" component={SpacesScreen} options={{ title: "Espacios" }} />
      <Stack.Screen
        name="SpaceDetail"
        component={SpaceDetailScreen}
        options={({ route }) => ({ title: route.params.spaceName })}
      />
      <Stack.Screen name="TaskDetail" component={TaskDetailScreen} options={{ title: "Tarea" }} />
      <Stack.Screen
        name="SpaceAdmin"
        component={SpaceAdminScreen}
        options={{ title: "Administrar espacio" }}
      />
    </Stack.Navigator>
  );
}
