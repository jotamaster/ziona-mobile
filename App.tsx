import "react-native-gesture-handler";

import { DefaultTheme, NavigationContainer } from "@react-navigation/native";
import { StatusBar } from "expo-status-bar";
import { useMemo } from "react";

import { AuthProvider } from "@/context/AuthContext";
import { ThemeProvider, useNeuTheme } from "@/context/ThemeContext";
import { RootNavigator } from "@/navigation/RootNavigator";

function ThemedNavigation() {
  const { palette, resolvedScheme } = useNeuTheme();

  const navigationTheme = useMemo(
    () => ({
      ...DefaultTheme,
      dark: resolvedScheme === "dark",
      colors: {
        ...DefaultTheme.colors,
        background: palette.bg,
        card: palette.surfaceElevated,
        text: palette.text,
        primary: palette.accent,
        border: palette.borderSoft,
      },
    }),
    [palette, resolvedScheme],
  );

  return (
    <NavigationContainer theme={navigationTheme}>
      <StatusBar style={resolvedScheme === "dark" ? "light" : "dark"} />
      <RootNavigator />
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <ThemedNavigation />
      </AuthProvider>
    </ThemeProvider>
  );
}
