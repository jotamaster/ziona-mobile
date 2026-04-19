import { ActivityIndicator, StyleSheet, View } from "react-native";
import { useMemo } from "react";

import { useAuth } from "@/context/AuthContext";
import { SelectedSpaceProvider } from "@/context/SelectedSpaceContext";
import { useNeuTheme } from "@/context/ThemeContext";
import { LoginScreen } from "@/screens/LoginScreen";

import { MainDrawerNavigator } from "./MainDrawer";

export function RootNavigator() {
  const { isReady, accessToken } = useAuth();
  const { palette } = useNeuTheme();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        centered: {
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: palette.bg,
        },
      }),
    [palette],
  );

  if (!isReady) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={palette.accent} />
      </View>
    );
  }

  if (!accessToken) {
    return <LoginScreen />;
  }

  return (
    <SelectedSpaceProvider>
      <MainDrawerNavigator />
    </SelectedSpaceProvider>
  );
}
