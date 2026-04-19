import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { useCallback, useMemo, useState } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { DrawerContentScrollView, type DrawerContentComponentProps } from "@react-navigation/drawer";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "@/context/AuthContext";
import { type ThemePreference, useNeuTheme } from "@/context/ThemeContext";
import type { NeuPalette, NeuTextStyles } from "@/theme/neumorphism";

const rowMinHeight = 44;

const THEME_OPTIONS: { id: ThemePreference; label: string }[] = [
  { id: "system", label: "Sistema" },
  { id: "light", label: "Claro" },
  { id: "dark", label: "Oscuro" },
];

function createStyles(p: NeuPalette, t: NeuTextStyles) {
  const navPressed = p.variant === "dark" ? "rgba(255,255,255,0.08)" : "rgba(30, 41, 59, 0.06)";
  return StyleSheet.create({
    scroll: { backgroundColor: p.surfaceElevated },
    scrollContent: { paddingHorizontal: 20, paddingBottom: 24 },
    headerRow: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 12,
      paddingBottom: 16,
      borderBottomWidth: 1,
      borderBottomColor: p.borderSoft,
    },
    avatar: {
      width: 48,
      height: 48,
      alignItems: "center",
      justifyContent: "center",
      overflow: "hidden",
    },
    avatarImg: { width: 48, height: 48 },
    avatarLetter: { fontSize: 18, fontWeight: "700", color: p.accent },
    headerText: { flex: 1, minWidth: 0, paddingTop: 2 },
    name: { ...t.body, fontSize: 16, fontWeight: "600" },
    email: { ...t.caption, marginTop: 2, fontSize: 13 },
    closeBtn: { padding: 8, marginTop: -4, marginRight: -4 },
    pressed: { opacity: 0.85 },
    codeBlock: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: p.borderSoft,
    },
    codeTextWrap: { flex: 1, minWidth: 0 },
    codeLabel: { ...t.caption, fontSize: 13 },
    codeValue: {
      fontFamily: "monospace",
      fontSize: 13,
      color: p.text,
      fontWeight: "600",
    },
    copyBtn: { padding: 8 },
    nav: { paddingTop: 8, gap: 4 },
    navRow: {
      minHeight: rowMinHeight,
      justifyContent: "center",
      borderRadius: 12,
      paddingHorizontal: 12,
    },
    navRowPressed: { backgroundColor: navPressed },
    navRowText: { ...t.body, fontSize: 16, fontWeight: "500" },
    appearanceSection: {
      marginTop: 12,
      paddingTop: 12,
      borderTopWidth: 1,
      borderTopColor: p.borderSoft,
    },
    appearanceLabel: { ...t.caption, fontWeight: "600", marginBottom: 8 },
    segmentWrap: { flexDirection: "row", gap: 6, flexWrap: "wrap" },
    segmentBtn: {
      paddingVertical: 10,
      paddingHorizontal: 14,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: p.borderSoft,
    },
    segmentBtnActive: {
      backgroundColor: p.insetWell,
      borderColor: p.accent,
    },
    segmentLabel: { ...t.caption, fontSize: 13, fontWeight: "500" },
    segmentLabelActive: { color: p.text, fontWeight: "700" },
    signOut: {
      marginTop: 20,
      paddingVertical: 14,
      paddingHorizontal: 12,
      alignItems: "flex-start",
      borderTopWidth: 1,
      borderTopColor: p.borderSoft,
      paddingTop: 16,
    },
    signOutText: { color: p.accent, fontSize: 16, fontWeight: "600" },
  });
}

export function AppDrawerContent({ navigation }: DrawerContentComponentProps) {
  const insets = useSafeAreaInsets();
  const { user, signOut } = useAuth();
  const { preference, setPreference, palette, text, inset } = useNeuTheme();
  const styles = useMemo(() => createStyles(palette, text), [palette, text]);

  const [imageFailed, setImageFailed] = useState(false);
  const [copied, setCopied] = useState(false);

  const name = user?.name ?? "Usuario";
  const email = user?.email;
  const imageUrl = user?.imageUrl;
  const publicCode = user?.publicCode;

  const showPhoto = Boolean(imageUrl) && !imageFailed;

  const copyPublicCode = useCallback(async () => {
    if (!publicCode) return;
    try {
      await Clipboard.setStringAsync(publicCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  }, [publicCode]);

  const goToHub = () => {
    navigation.navigate("Home", { screen: "HomeHub" });
    navigation.closeDrawer();
  };

  const goSpaces = () => {
    navigation.navigate("Home", { screen: "SpacesList" });
    navigation.closeDrawer();
  };

  const goInvitations = () => {
    navigation.navigate("Invitations");
    navigation.closeDrawer();
  };

  const onSignOut = () => {
    navigation.closeDrawer();
    void signOut();
  };

  return (
    <DrawerContentScrollView
      contentContainerStyle={[styles.scrollContent, { paddingTop: insets.top + 12 }]}
      style={styles.scroll}
    >
      <View style={styles.headerRow}>
        <View style={[inset(999), styles.avatar]}>
          {showPhoto ? (
            <Image
              source={{ uri: imageUrl! }}
              style={styles.avatarImg}
              onError={() => setImageFailed(true)}
              accessibilityIgnoresInvertColors
            />
          ) : (
            <Text style={styles.avatarLetter}>{name.charAt(0).toUpperCase()}</Text>
          )}
        </View>
        <View style={styles.headerText}>
          <Text style={styles.name} numberOfLines={1}>
            {name}
          </Text>
          {email ? (
            <Text style={styles.email} numberOfLines={1}>
              {email}
            </Text>
          ) : null}
        </View>
        <Pressable
          onPress={() => navigation.closeDrawer()}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Cerrar menú"
          style={({ pressed }) => [styles.closeBtn, pressed && styles.pressed]}
        >
          <Ionicons name="close" size={22} color={palette.textMuted} />
        </Pressable>
      </View>

      {publicCode ? (
        <View style={styles.codeBlock}>
          <View style={styles.codeTextWrap}>
            <Text style={styles.codeLabel}>Copiar ID: </Text>
            <Text style={styles.codeValue} selectable>
              {publicCode}
            </Text>
          </View>
          <Pressable
            onPress={() => void copyPublicCode()}
            accessibilityLabel={copied ? "Copiado" : "Copiar ID al portapapeles"}
            style={({ pressed }) => [styles.copyBtn, pressed && styles.pressed]}
          >
            <Ionicons
              name={copied ? "checkmark-circle-outline" : "copy-outline"}
              size={22}
              color={copied ? palette.accent : palette.textMuted}
            />
          </Pressable>
        </View>
      ) : null}

      <View style={styles.nav}>
        <Pressable
          onPress={goToHub}
          style={({ pressed }) => [styles.navRow, pressed && styles.navRowPressed]}
        >
          <Text style={styles.navRowText}>Inicio</Text>
        </Pressable>
        <Pressable
          onPress={goSpaces}
          style={({ pressed }) => [styles.navRow, pressed && styles.navRowPressed]}
        >
          <Text style={styles.navRowText}>Espacios</Text>
        </Pressable>
        <Pressable
          onPress={goInvitations}
          style={({ pressed }) => [styles.navRow, pressed && styles.navRowPressed]}
        >
          <Text style={styles.navRowText}>Invitaciones</Text>
        </Pressable>
      </View>

      <View style={styles.appearanceSection}>
        <Text style={styles.appearanceLabel}>Apariencia</Text>
        <View style={styles.segmentWrap} accessibilityRole="radiogroup" accessibilityLabel="Tema de la aplicación">
          {THEME_OPTIONS.map((opt) => {
            const active = preference === opt.id;
            return (
              <Pressable
                key={opt.id}
                onPress={() => setPreference(opt.id)}
                accessibilityRole="radio"
                accessibilityState={{ checked: active }}
                style={[styles.segmentBtn, active && styles.segmentBtnActive]}
              >
                <Text style={[styles.segmentLabel, active && styles.segmentLabelActive]}>{opt.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <Pressable
        onPress={onSignOut}
        style={({ pressed }) => [styles.signOut, pressed && styles.pressed]}
      >
        <Text style={styles.signOutText}>Salir</Text>
      </Pressable>
    </DrawerContentScrollView>
  );
}
