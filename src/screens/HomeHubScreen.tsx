import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useSelectedSpace } from "@/context/SelectedSpaceContext";
import { useNeuTheme } from "@/context/ThemeContext";
import type { SpaceDto } from "@/lib/api/dto";
import type { HomeStackParamList } from "@/navigation/types";
import type { NeuPalette, NeuTextStyles } from "@/theme/neumorphism";

type Props = NativeStackScreenProps<HomeStackParamList, "HomeHub">;

function createStyles(p: NeuPalette, t: NeuTextStyles) {
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: p.bg },
    centered: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: p.bg },
    scroll: { flex: 1 },
    scrollContent: { padding: 16, paddingBottom: 32 },
    emptyCard: { padding: 22 },
    emptyTitle: { fontWeight: "700", fontSize: 18, color: p.text, textAlign: "center" },
    emptySub: { ...t.caption, marginTop: 12, fontSize: 14, lineHeight: 20, color: p.textMuted, textAlign: "center" },
    linkBtn: { marginTop: 20, alignSelf: "center", paddingVertical: 12, paddingHorizontal: 16 },
    linkText: { color: p.accent, fontWeight: "600", fontSize: 15 },
    spaceRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 16,
      gap: 12,
    },
    spaceLabel: { ...t.caption, fontSize: 12, color: p.textMuted, marginBottom: 4 },
    spaceName: { fontSize: 17, fontWeight: "600", color: p.text, flex: 1 },
    changeBtn: { paddingVertical: 8, paddingHorizontal: 10 },
    changeBtnText: { color: p.accent, fontWeight: "600", fontSize: 14 },
    sectionTitle: { ...t.body, fontWeight: "700", fontSize: 15, marginBottom: 12, color: p.textMuted },
    moduleCard: { padding: 18, marginBottom: 12 },
    moduleTitle: { fontSize: 17, fontWeight: "600", color: p.text },
    moduleSub: { ...t.caption, marginTop: 6, fontSize: 14, color: p.textMuted },
    moduleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
    pressed: { opacity: 0.92, transform: [{ scale: 0.99 }] },
    modalRoot: {
      flex: 1,
      justifyContent: "flex-end",
      backgroundColor: p.variant === "dark" ? "rgba(0,0,0,0.65)" : "rgba(30,41,59,0.35)",
    },
    modalSheet: {
      padding: 16,
      paddingBottom: 12,
      maxHeight: "70%",
      borderTopLeftRadius: 16,
      borderTopRightRadius: 16,
    },
    modalTitle: { fontSize: 17, fontWeight: "700", marginBottom: 12, color: p.text },
    modalRow: { paddingVertical: 14 },
    modalRowText: { fontSize: 16, color: p.text },
    modalClose: { marginTop: 8, paddingVertical: 14, alignItems: "center" },
    modalCloseText: { color: p.accent, fontWeight: "600" },
  });
}

export function HomeHubScreen({ navigation }: Props) {
  const { palette, text, raised, inset, raisedAccent } = useNeuTheme();
  const styles = useMemo(() => createStyles(palette, text), [palette, text]);
  const { spaces, selectedSpace, loading, hydrated, setSelectedSpaceId, refreshSpaces } = useSelectedSpace();
  const [pickerOpen, setPickerOpen] = useState(false);
  const skipNextHubFocusRefresh = useRef(true);

  useFocusEffect(
    useCallback(() => {
      if (skipNextHubFocusRefresh.current) {
        skipNextHubFocusRefresh.current = false;
        return;
      }
      void refreshSpaces({ silent: true });
    }, [refreshSpaces]),
  );

  useLayoutEffect(() => {
    navigation.setOptions({
      title: selectedSpace?.name ?? "Inicio",
    });
  }, [navigation, selectedSpace?.name]);

  const goSpacesAdmin = () => {
    navigation.navigate("SpacesList");
  };

  const openTasks = () => {
    if (!selectedSpace) return;
    navigation.navigate("SpaceDetail", {
      spaceId: selectedSpace.id,
      spaceName: selectedSpace.name,
    });
  };

  const pickSpace = (s: SpaceDto) => {
    setSelectedSpaceId(s.id);
    setPickerOpen(false);
  };

  if (loading && !hydrated) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={palette.accent} />
      </View>
    );
  }

  if (spaces.length === 0) {
    return (
      <SafeAreaView style={styles.safe} edges={["bottom"]}>
        <ScrollView contentContainerStyle={[styles.scrollContent, { flexGrow: 1, justifyContent: "center" }]}>
          <View style={[raised(18), styles.emptyCard]}>
            <Text style={styles.emptyTitle}>Aún no tienes espacios</Text>
            <Text style={styles.emptySub}>
              Crea tu primer espacio para organizar tareas e invitar a quien quieras. Podrás gestionarlos desde
              administración de espacios.
            </Text>
            <Pressable
              onPress={goSpacesAdmin}
              style={({ pressed }) => [styles.linkBtn, pressed && styles.pressed]}
              accessibilityRole="link"
              accessibilityLabel="Ir a administración de espacios"
            >
              <Text style={styles.linkText}>Ir a administración de espacios →</Text>
            </Pressable>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={["bottom"]}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
        <View style={styles.spaceRow}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={styles.spaceLabel}>Espacio activo</Text>
            <Text style={styles.spaceName} numberOfLines={2}>
              {selectedSpace?.name ?? "—"}
            </Text>
          </View>
          {spaces.length > 1 ? (
            <Pressable
              onPress={() => setPickerOpen(true)}
              style={({ pressed }) => [styles.changeBtn, pressed && styles.pressed]}
            >
              <Text style={styles.changeBtnText}>Cambiar</Text>
            </Pressable>
          ) : null}
        </View>

        <Text style={styles.sectionTitle}>En este espacio</Text>

        <Pressable
          onPress={openTasks}
          style={({ pressed }) => [raised(16), styles.moduleCard, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel="Abrir tareas del espacio"
        >
          <View style={styles.moduleRow}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.moduleTitle}>Tareas</Text>
              <Text style={styles.moduleSub}>Ver y crear tareas de este espacio</Text>
            </View>
            <Ionicons name="chevron-forward" size={22} color={palette.textMuted} />
          </View>
        </Pressable>
      </ScrollView>

      <Modal visible={pickerOpen} animationType="slide" transparent onRequestClose={() => setPickerOpen(false)}>
        <View style={styles.modalRoot}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setPickerOpen(false)} />
          <SafeAreaView edges={["bottom"]} style={[raised(20), styles.modalSheet]}>
            <Text style={styles.modalTitle}>Elegir espacio</Text>
            <FlatList
              data={spaces}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <Pressable
                  onPress={() => pickSpace(item)}
                  style={({ pressed }) => [
                    inset(12),
                    styles.modalRow,
                    item.id === selectedSpace?.id && { borderLeftWidth: 3, borderLeftColor: palette.accent },
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={styles.modalRowText}>{item.name}</Text>
                </Pressable>
              )}
            />
            <Pressable onPress={() => setPickerOpen(false)} style={[raisedAccent(12), styles.modalClose]}>
              <Text style={{ color: palette.textOnAccent, fontWeight: "600" }}>Cerrar</Text>
            </Pressable>
          </SafeAreaView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
