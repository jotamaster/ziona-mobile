import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useColorScheme } from "react-native";

import {
  buildNeuText,
  neuDark,
  neuInset,
  neuLight,
  neuRaised,
  neuRaisedAccent,
  type NeuPalette,
  type NeuTextStyles,
} from "@/theme/neumorphism";

const STORAGE_KEY = "@ziona/theme-preference";

export type ThemePreference = "system" | "light" | "dark";

type NeuThemeValue = {
  preference: ThemePreference;
  setPreference: (p: ThemePreference) => void;
  hydrated: boolean;
  resolvedScheme: "light" | "dark";
  palette: NeuPalette;
  text: NeuTextStyles;
  raised: (radius?: number) => ReturnType<typeof neuRaised>;
  inset: (radius?: number) => ReturnType<typeof neuInset>;
  raisedAccent: (radius?: number) => ReturnType<typeof neuRaisedAccent>;
};

const ThemeContext = createContext<NeuThemeValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemColorScheme = useColorScheme();
  const [preference, setPreferenceState] = useState<ThemePreference>("system");
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (!cancelled && (raw === "light" || raw === "dark" || raw === "system")) {
          setPreferenceState(raw);
        }
      } finally {
        if (!cancelled) setHydrated(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const setPreference = useCallback((p: ThemePreference) => {
    setPreferenceState(p);
    void AsyncStorage.setItem(STORAGE_KEY, p);
  }, []);

  const resolvedScheme: "light" | "dark" =
    preference === "system" ? (systemColorScheme === "dark" ? "dark" : "light") : preference;

  const palette = resolvedScheme === "dark" ? neuDark : neuLight;

  const value = useMemo<NeuThemeValue>(() => {
    const text = buildNeuText(palette);
    return {
      preference,
      setPreference,
      hydrated,
      resolvedScheme,
      palette,
      text,
      raised: (radius = 20) => neuRaised(palette, radius),
      inset: (radius = 16) => neuInset(palette, radius),
      raisedAccent: (radius = 18) => neuRaisedAccent(palette, radius),
    };
  }, [preference, setPreference, hydrated, resolvedScheme, palette]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useNeuTheme(): NeuThemeValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useNeuTheme must be used within ThemeProvider");
  }
  return ctx;
}
