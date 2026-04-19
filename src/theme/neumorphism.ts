import { Platform, type TextStyle, type ViewStyle } from "react-native";

/**
 * Neumorphism 2.0 — soft UI para zionamobile (claro / oscuro).
 */
export type NeuPalette = {
  variant: "light" | "dark";
  bg: string;
  surface: string;
  surfaceElevated: string;
  insetWell: string;
  accent: string;
  accentMuted: string;
  text: string;
  textMuted: string;
  textOnAccent: string;
  warn: string;
  error: string;
  borderLight: string;
  borderSoft: string;
};

/** Paleta clara (histórica). */
export const neuLight: NeuPalette = {
  variant: "light",
  bg: "#dde2eb",
  surface: "#e8ecf4",
  surfaceElevated: "#eef1f7",
  insetWell: "#d4d8e3",
  accent: "#334155",
  accentMuted: "#475569",
  text: "#1e293b",
  textMuted: "#64748b",
  textOnAccent: "#f8fafc",
  warn: "#b45309",
  error: "#b91c1c",
  borderLight: "rgba(255, 255, 255, 0.55)",
  borderSoft: "rgba(148, 163, 184, 0.35)",
};

/** Paleta oscura — zinc/slate suave, contraste legible. */
export const neuDark: NeuPalette = {
  variant: "dark",
  bg: "#1a1f2e",
  surface: "#232a3a",
  surfaceElevated: "#2c3447",
  insetWell: "#131722",
  accent: "#cbd5e1",
  accentMuted: "#94a3b8",
  text: "#f1f5f9",
  textMuted: "#94a3b8",
  textOnAccent: "#0f172a",
  warn: "#fbbf24",
  error: "#f87171",
  borderLight: "rgba(255, 255, 255, 0.1)",
  borderSoft: "rgba(148, 163, 184, 0.22)",
};

/** @deprecated Usar `useNeuTheme().palette` o `neuLight` explícito. */
export const neu: NeuPalette = neuLight;

function raisedShadowIOS(p: NeuPalette): ViewStyle {
  if (p.variant === "dark") {
    return {
      shadowColor: "#000",
      shadowOffset: { width: 4, height: 4 },
      shadowOpacity: 0.45,
      shadowRadius: 12,
    };
  }
  return {
    shadowColor: "#8b95a8",
    shadowOffset: { width: 5, height: 5 },
    shadowOpacity: 0.28,
    shadowRadius: 12,
  };
}

function raisedShadowAndroid(p: NeuPalette): ViewStyle {
  return {
    elevation: p.variant === "dark" ? 8 : 6,
    shadowColor: "#000",
  };
}

/** Tarjeta o bloque elevado sobre el canvas. */
export function neuRaised(p: NeuPalette, radius = 20): ViewStyle {
  return {
    backgroundColor: p.surface,
    borderRadius: radius,
    borderWidth: 1,
    borderColor: p.borderLight,
    ...Platform.select<ViewStyle>({
      ios: raisedShadowIOS(p),
      android: raisedShadowAndroid(p),
      default: raisedShadowAndroid(p),
    }),
  };
}

/** Botón / control principal más marcado. */
export function neuRaisedAccent(p: NeuPalette, radius = 18): ViewStyle {
  const shadowIOS =
    p.variant === "dark"
      ? {
          shadowColor: "#000",
          shadowOffset: { width: 3, height: 3 },
          shadowOpacity: 0.4,
          shadowRadius: 8,
        }
      : {
          shadowColor: "#1e293b",
          shadowOffset: { width: 4, height: 4 },
          shadowOpacity: 0.35,
          shadowRadius: 8,
        };
  return {
    backgroundColor: p.accent,
    borderRadius: radius,
    borderWidth: 1,
    borderColor: p.variant === "dark" ? "rgba(0,0,0,0.25)" : "rgba(255,255,255,0.12)",
    ...Platform.select<ViewStyle>({
      ios: shadowIOS,
      android: { elevation: p.variant === "dark" ? 6 : 5, shadowColor: "#000" },
      default: { elevation: 5 },
    }),
  };
}

/** Campo o superficie “hundida”. */
export function neuInset(p: NeuPalette, radius = 16): ViewStyle {
  const insetShadowIOS =
    p.variant === "dark"
      ? {
          shadowColor: "#000",
          shadowOffset: { width: 2, height: 2 },
          shadowOpacity: 0.35,
          shadowRadius: 4,
        }
      : {
          shadowColor: "#64748b",
          shadowOffset: { width: 3, height: 3 },
          shadowOpacity: 0.22,
          shadowRadius: 5,
        };
  return {
    backgroundColor: p.insetWell,
    borderRadius: radius,
    borderWidth: 1,
    borderColor: p.borderSoft,
    ...Platform.select<ViewStyle>({
      ios: insetShadowIOS,
      android: { elevation: 0 },
      default: {},
    }),
  };
}

export type NeuTextStyles = {
  title: TextStyle;
  subtitle: TextStyle;
  body: TextStyle;
  caption: TextStyle;
  button: TextStyle;
};

export function buildNeuText(p: NeuPalette): NeuTextStyles {
  return {
    title: {
      fontSize: 30,
      fontWeight: "700",
      color: p.text,
      letterSpacing: -0.5,
    },
    subtitle: {
      fontSize: 16,
      color: p.textMuted,
      lineHeight: 22,
    },
    body: {
      fontSize: 15,
      color: p.text,
    },
    caption: {
      fontSize: 12,
      color: p.textMuted,
      lineHeight: 18,
    },
    button: {
      fontSize: 16,
      fontWeight: "600",
      color: p.textOnAccent,
    },
  };
}

/** @deprecated Usar `useNeuTheme().text` o `buildNeuText(neuLight)`. */
export const neuText = buildNeuText(neuLight);
