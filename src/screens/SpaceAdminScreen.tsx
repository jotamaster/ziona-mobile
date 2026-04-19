import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useAuth } from "@/context/AuthContext";
import { useNeuTheme } from "@/context/ThemeContext";
import type { SpaceMemberDto } from "@/lib/api/dto";
import { UnauthorizedError } from "@/lib/api/client";
import { createInvitation } from "@/lib/api/invitations";
import { getSpaceMembers } from "@/lib/api/members";
import type { HomeStackParamList } from "@/navigation/types";
import { homeRoleLabel } from "@/lib/invitations/labels";
import type { NeuPalette, NeuTextStyles } from "@/theme/neumorphism";

type Props = NativeStackScreenProps<HomeStackParamList, "SpaceAdmin">;

function createStyles(p: NeuPalette, t: NeuTextStyles) {
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: p.bg },
    scroll: { padding: 16, paddingBottom: 32 },
    centered: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: p.bg },
    error: { color: p.error, marginBottom: 10, fontSize: 13 },
    h2: { ...t.body, fontWeight: "700", fontSize: 17, marginBottom: 12 },
    sp: { marginTop: 28 },
    help: { ...t.caption, fontSize: 13, marginBottom: 12 },
    member: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      padding: 14,
      marginBottom: 8,
    },
    memberName: { fontWeight: "600", color: p.text },
    mono: { fontFamily: "monospace", fontSize: 12, color: p.textMuted, marginTop: 4 },
    role: { color: p.textMuted, fontSize: 13 },
    inviteRow: { flexDirection: "row", gap: 10, alignItems: "center" },
    input: { flex: 1, paddingHorizontal: 12, paddingVertical: 12, color: p.text },
    inviteBtn: { paddingHorizontal: 16, paddingVertical: 12 },
    inviteBtnText: { color: p.textOnAccent, fontWeight: "600" },
    disabled: { opacity: 0.5 },
    pressed: { opacity: 0.9 },
  });
}

export function SpaceAdminScreen({ route }: Props) {
  const { spaceId } = route.params;
  const { accessToken, signOut } = useAuth();
  const { palette, text, inset, raisedAccent } = useNeuTheme();
  const styles = useMemo(() => createStyles(palette, text), [palette, text]);

  const [members, setMembers] = useState<SpaceMemberDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [publicCode, setPublicCode] = useState("");
  const [inviting, setInviting] = useState(false);

  const load = useCallback(async () => {
    if (!accessToken) return;
    setError(null);
    try {
      const list = await getSpaceMembers(accessToken, spaceId);
      setMembers(list);
    } catch (e) {
      if (e instanceof UnauthorizedError) {
        await signOut();
        return;
      }
      setError(e instanceof Error ? e.message : "Error al cargar miembros.");
    }
  }, [accessToken, spaceId, signOut]);

  useEffect(() => {
    if (!accessToken) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      await load();
      if (!cancelled) setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [accessToken, load]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const invite = async () => {
    const code = publicCode.trim();
    if (!code || !accessToken) return;
    setInviting(true);
    setError(null);
    try {
      await createInvitation(accessToken, spaceId, code);
      setPublicCode("");
    } catch (e) {
      if (e instanceof UnauthorizedError) {
        await signOut();
        return;
      }
      setError(e instanceof Error ? e.message : "No se pudo enviar la invitación.");
    } finally {
      setInviting(false);
    }
  };

  if (loading && members.length === 0) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={palette.accent} />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={["bottom"]}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={palette.accent} />
        }
      >
        {error ? <Text style={styles.error}>{error}</Text> : null}

        <Text style={styles.h2}>Miembros</Text>
        {members.map((m) => (
          <View key={m.userId} style={[inset(12), styles.member]}>
            <View>
              <Text style={styles.memberName}>{m.name}</Text>
              <Text style={styles.mono}>{m.publicCode}</Text>
            </View>
            <Text style={styles.role}>{homeRoleLabel(m.role)}</Text>
          </View>
        ))}

        <Text style={[styles.h2, styles.sp]}>Invitar por código público</Text>
        <Text style={styles.help}>
          La otra persona debe darte su código público (visible en Perfil). Recibirá una invitación
          pendiente.
        </Text>
        <View style={styles.inviteRow}>
          <TextInput
            style={[inset(12), styles.input]}
            placeholder="Código público"
            placeholderTextColor={palette.textMuted}
            value={publicCode}
            onChangeText={setPublicCode}
            autoCapitalize="none"
            editable={!inviting}
          />
          <Pressable
            onPress={invite}
            disabled={inviting || !publicCode.trim()}
            style={({ pressed }) => [
              raisedAccent(12),
              styles.inviteBtn,
              (inviting || !publicCode.trim()) && styles.disabled,
              pressed && publicCode.trim() && !inviting && styles.pressed,
            ]}
          >
            <Text style={styles.inviteBtnText}>{inviting ? "…" : "Invitar"}</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
