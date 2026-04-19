import { useMemo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useAuth } from "@/context/AuthContext";
import { useNeuTheme } from "@/context/ThemeContext";
import type { NeuPalette, NeuTextStyles } from "@/theme/neumorphism";

function createStyles(p: NeuPalette, t: NeuTextStyles) {
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: p.bg },
    pad: { padding: 20, gap: 20 },
    card: { padding: 22 },
    name: { ...t.title, fontSize: 22 },
    email: { ...t.subtitle, marginTop: 6 },
    codeRow: { marginTop: 16, paddingTop: 16, borderTopWidth: 1, borderTopColor: p.borderSoft },
    codeLabel: { ...t.caption, marginBottom: 4 },
    code: { fontFamily: "monospace", fontSize: 15, color: p.text, fontWeight: "600" },
    signOut: { paddingVertical: 16, alignItems: "center" },
    pressed: { opacity: 0.88, transform: [{ scale: 0.99 }] },
    signOutText: { color: p.error, fontSize: 16, fontWeight: "600" },
  });
}

export function ProfileScreen() {
  const { user, signOut } = useAuth();
  const { palette, text, raised } = useNeuTheme();
  const styles = useMemo(() => createStyles(palette, text), [palette, text]);

  return (
    <SafeAreaView style={styles.safe} edges={["bottom"]}>
      <View style={styles.pad}>
        <View style={[raised(20), styles.card]}>
          <Text style={styles.name}>{user?.name ?? "Usuario"}</Text>
          {user?.email ? <Text style={styles.email}>{user.email}</Text> : null}
          <View style={styles.codeRow}>
            <Text style={styles.codeLabel}>Código público</Text>
            <Text style={styles.code}>{user?.publicCode ?? "—"}</Text>
          </View>
        </View>

        <Pressable
          onPress={() => void signOut()}
          style={({ pressed }) => [raised(16), styles.signOut, pressed && styles.pressed]}
        >
          <Text style={styles.signOutText}>Cerrar sesión</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
