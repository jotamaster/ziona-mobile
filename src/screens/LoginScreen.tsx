import { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useAuth } from "@/context/AuthContext";
import { useNeuTheme } from "@/context/ThemeContext";
import { isSignInCancelledError } from "@/lib/auth/google-sign-in";
import { getGoogleOAuthSetupIssue, isGoogleOAuthEnvReadyForPlatform } from "@/lib/config";
import type { NeuPalette, NeuTextStyles } from "@/theme/neumorphism";

function createStyles(p: NeuPalette, t: NeuTextStyles) {
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: p.bg },
    box: {
      flex: 1,
      padding: 24,
      justifyContent: "center",
    },
    heroCard: {
      padding: 28,
      marginBottom: 20,
    },
    subtitleSpacing: { marginTop: 8, marginBottom: 24 },
    warn: {
      color: p.warn,
      marginBottom: 12,
      fontSize: 14,
      lineHeight: 20,
    },
    error: {
      color: p.error,
      marginBottom: 12,
      fontSize: 13,
      lineHeight: 18,
    },
    button: {
      paddingVertical: 16,
      alignItems: "center",
    },
    buttonDisabled: { opacity: 0.55 },
    buttonPressed: {
      opacity: 0.92,
      transform: [{ scale: 0.985 }],
    },
    hintCard: {
      padding: 16,
    },
  });
}

export function LoginScreen() {
  const { signIn, isSigningIn } = useAuth();
  const { palette, text, raised, raisedAccent } = useNeuTheme();
  const styles = useMemo(() => createStyles(palette, text), [palette, text]);
  const [error, setError] = useState<string | null>(null);
  const oauthReady = isGoogleOAuthEnvReadyForPlatform();
  const oauthSetupIssue = getGoogleOAuthSetupIssue();

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.box}>
        <View style={[raised(24), styles.heroCard]}>
          <Text style={text.title}>Ziona</Text>
          <Text style={[text.subtitle, styles.subtitleSpacing]}>
            Inicia sesión con Google para continuar.
          </Text>

          {oauthSetupIssue ? <Text style={styles.warn}>{oauthSetupIssue}</Text> : null}

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <Pressable
            onPress={async () => {
              setError(null);
              try {
                await signIn();
              } catch (e) {
                if (isSignInCancelledError(e)) {
                  setError(null);
                  return;
                }
                setError(e instanceof Error ? e.message : "Error al iniciar sesión.");
              }
            }}
            disabled={isSigningIn || !oauthReady}
            style={({ pressed }) => [
              raisedAccent(18),
              styles.button,
              (isSigningIn || !oauthReady) && styles.buttonDisabled,
              pressed && !(isSigningIn || !oauthReady) && styles.buttonPressed,
            ]}
          >
            <Text style={text.button}>
              {isSigningIn ? "Conectando…" : "Continuar con Google"}
            </Text>
          </Pressable>
        </View>

        <View style={[raised(16), styles.hintCard]}>
          <Text style={text.caption}>
            Requiere un development build (Google Sign-In no está en Expo Go). Usa npm run ios o npm
            run android tras configurar OAuth y prebuild.
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}
