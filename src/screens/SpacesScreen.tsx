import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { type NavigationProp } from "@react-navigation/native";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useAuth } from "@/context/AuthContext";
import { useSelectedSpace } from "@/context/SelectedSpaceContext";
import { useNeuTheme } from "@/context/ThemeContext";
import type { SpaceDto } from "@/lib/api/dto";
import { UnauthorizedError } from "@/lib/api/client";
import { getInvitationsReceived } from "@/lib/api/invitations";
import { createSpace, deleteSpace } from "@/lib/api/spaces";
import type { AppDrawerParamList, HomeStackParamList } from "@/navigation/types";
import type { NeuPalette, NeuTextStyles } from "@/theme/neumorphism";

type Props = NativeStackScreenProps<HomeStackParamList, "SpacesList">;

function createStyles(p: NeuPalette, t: NeuTextStyles) {
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: p.bg },
    centered: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: p.bg },
    inviteBanner: { marginHorizontal: 16, marginTop: 8, marginBottom: 4, padding: 14 },
    inviteBannerText: { color: p.textOnAccent, fontWeight: "600", textAlign: "center" },
    row: { flexDirection: "row", paddingHorizontal: 16, paddingVertical: 8, gap: 10 },
    input: {
      flex: 1,
      paddingHorizontal: 14,
      paddingVertical: 12,
      color: p.text,
      fontSize: 15,
    },
    addBtn: {
      justifyContent: "center",
      paddingHorizontal: 18,
      minWidth: 84,
      alignItems: "center",
    },
    addBtnDisabled: { opacity: 0.5 },
    addBtnText: { color: p.textOnAccent, fontWeight: "600" },
    error: { color: p.error, paddingHorizontal: 16, marginBottom: 8, fontSize: 13 },
    listContent: { paddingBottom: 24, paddingHorizontal: 16 },
    emptyCard: { marginHorizontal: 16, marginTop: 16, padding: 22 },
    emptyTitle: { fontWeight: "700", fontSize: 17, color: p.text },
    emptySub: { ...t.caption, marginTop: 10, fontSize: 14, lineHeight: 20 },
    card: { marginBottom: 10, overflow: "hidden" },
    cardMain: { padding: 18 },
    cardTitle: { fontSize: 16, fontWeight: "600", color: p.text },
    cardHint: { fontSize: 12, color: p.textMuted, marginTop: 6 },
    deleteBtn: { paddingVertical: 10, alignItems: "center", borderTopWidth: 1, borderTopColor: p.borderSoft },
    deleteText: { color: p.error, fontWeight: "600", fontSize: 14 },
    pressed: { opacity: 0.92, transform: [{ scale: 0.99 }] },
  });
}

export function SpacesScreen({ navigation }: Props) {
  const { accessToken, signOut, refreshUser, user } = useAuth();
  const { spaces, loading, hydrated, refreshSpaces, setSelectedSpaceId } = useSelectedSpace();
  const { palette, text, raised, inset, raisedAccent } = useNeuTheme();
  const styles = useMemo(() => createStyles(palette, text), [palette, text]);

  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [newName, setNewName] = useState("");
  const [creating, setCreating] = useState(false);
  const [pendingInvites, setPendingInvites] = useState(0);

  const loadInvitesCount = useCallback(async () => {
    if (!accessToken) return;
    try {
      const rec = await getInvitationsReceived(accessToken);
      setPendingInvites(rec.filter((i) => i.status === "pending").length);
    } catch {
      setPendingInvites(0);
    }
  }, [accessToken]);

  useEffect(() => {
    if (!accessToken) return;
    void loadInvitesCount();
  }, [accessToken, loadInvitesCount]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      setError(null);
      await refreshSpaces({ silent: true });
      await loadInvitesCount();
      await refreshUser();
    } finally {
      setRefreshing(false);
    }
  }, [refreshSpaces, loadInvitesCount, refreshUser]);

  const goInvitations = () => {
    navigation.getParent<NavigationProp<AppDrawerParamList>>()?.navigate("Invitations");
  };

  const create = async () => {
    const name = newName.trim();
    if (!name || !accessToken) return;
    setCreating(true);
    setError(null);
    try {
      const s = await createSpace(accessToken, name);
      setNewName("");
      await refreshSpaces({ silent: true });
      setSelectedSpaceId(s.id);
    } catch (e) {
      if (e instanceof UnauthorizedError) {
        await signOut();
        return;
      }
      setError(e instanceof Error ? e.message : "No se pudo crear el espacio.");
    } finally {
      setCreating(false);
    }
  };

  const confirmDelete = (item: SpaceDto) => {
    if (!accessToken) return;
    Alert.alert(
      "Eliminar espacio",
      `¿Eliminar «${item.name}»? Solo el creador puede hacerlo.`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Eliminar",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteSpace(accessToken, item.id);
              await refreshSpaces({ silent: true });
            } catch (e) {
              Alert.alert("Error", e instanceof Error ? e.message : "");
            }
          },
        },
      ],
    );
  };

  const isOwner = (item: SpaceDto) =>
    Boolean(user?.id && item.createdByUserId && user.id === item.createdByUserId);

  if (loading && !hydrated && spaces.length === 0) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={palette.accent} />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={["bottom"]}>
      {pendingInvites > 0 ? (
        <Pressable
          onPress={goInvitations}
          style={({ pressed }) => [raisedAccent(14), styles.inviteBanner, pressed && styles.pressed]}
        >
          <Text style={styles.inviteBannerText}>
            Tienes {pendingInvites} invitación{pendingInvites === 1 ? "" : "es"} pendiente
            {pendingInvites === 1 ? "" : "s"} · Ver
          </Text>
        </Pressable>
      ) : null}

      <View style={styles.row}>
        <TextInput
          style={[inset(14), styles.input]}
          placeholder="Nuevo espacio"
          placeholderTextColor={palette.textMuted}
          value={newName}
          onChangeText={setNewName}
          editable={!creating}
        />
        <Pressable
          style={({ pressed }) => [
            raisedAccent(14),
            styles.addBtn,
            (creating || !newName.trim()) && styles.addBtnDisabled,
            pressed && !(creating || !newName.trim()) && styles.pressed,
          ]}
          onPress={create}
          disabled={creating || !newName.trim()}
        >
          <Text style={styles.addBtnText}>{creating ? "…" : "Crear"}</Text>
        </Pressable>
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      {spaces.length === 0 ? (
        <View style={[raised(18), styles.emptyCard]}>
          <Text style={styles.emptyTitle}>Aún no tienes espacios</Text>
          <Text style={styles.emptySub}>
            Crea uno arriba para organizar tareas con otras personas. Podrás invitar miembros desde la
            administración del espacio.
          </Text>
        </View>
      ) : (
        <FlatList
          data={spaces}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={palette.accent} />
          }
          renderItem={({ item }) => (
            <View style={[raised(18), styles.card]}>
              <Pressable
                onPress={() => {
                  setSelectedSpaceId(item.id);
                  navigation.navigate("SpaceDetail", { spaceId: item.id, spaceName: item.name });
                }}
                style={({ pressed }) => [styles.cardMain, pressed && styles.pressed]}
              >
                <Text style={styles.cardTitle}>{item.name}</Text>
                <Text style={styles.cardHint}>Ver tareas</Text>
              </Pressable>
              {isOwner(item) ? (
                <Pressable onPress={() => confirmDelete(item)} style={styles.deleteBtn}>
                  <Text style={styles.deleteText}>Eliminar</Text>
                </Pressable>
              ) : null}
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}
