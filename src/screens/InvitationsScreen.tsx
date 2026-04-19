import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useAuth } from "@/context/AuthContext";
import { useNeuTheme } from "@/context/ThemeContext";
import type { InvitationListItem } from "@/lib/api/dto";
import { UnauthorizedError } from "@/lib/api/client";
import {
  acceptInvitation,
  cancelInvitation,
  getInvitationsReceived,
  getInvitationsSent,
  rejectInvitation,
} from "@/lib/api/invitations";
import { invitationStatusLabel } from "@/lib/invitations/labels";
import type { NeuPalette, NeuTextStyles } from "@/theme/neumorphism";

function formatWhen(iso: string) {
  try {
    return new Date(iso).toLocaleString("es", { dateStyle: "short", timeStyle: "short" });
  } catch {
    return iso;
  }
}

function createStyles(p: NeuPalette, t: NeuTextStyles) {
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: p.bg },
    scroll: { padding: 16, paddingBottom: 32 },
    centered: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: p.bg },
    error: { color: p.error, marginBottom: 12, fontSize: 13 },
    sectionTitle: { ...t.body, fontWeight: "700", fontSize: 17, marginBottom: 10 },
    sectionSp: { marginTop: 24 },
    empty: { ...t.caption, fontSize: 14, marginBottom: 8 },
    row: { padding: 14, marginBottom: 10, gap: 10 },
    rowBody: { flex: 1 },
    rowTitle: { fontWeight: "600", color: p.text, fontSize: 15 },
    rowMeta: { fontSize: 13, color: p.textMuted, marginTop: 4 },
    rowSmall: { fontSize: 11, color: p.textMuted, marginTop: 6 },
    mono: { fontFamily: "monospace", fontSize: 11 },
    actions: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
    smallBtn: { paddingHorizontal: 14, paddingVertical: 8, alignSelf: "flex-start" },
    smallBtnText: { color: p.textOnAccent, fontWeight: "600", fontSize: 13 },
    rejectBtn: { paddingHorizontal: 14, paddingVertical: 8, alignSelf: "flex-start" },
    rejectText: { color: p.text, fontWeight: "600", fontSize: 13 },
    pressed: { opacity: 0.88 },
  });
}

export function InvitationsScreen() {
  const { accessToken, signOut } = useAuth();
  const { palette, text, raised, inset, raisedAccent } = useNeuTheme();
  const styles = useMemo(() => createStyles(palette, text), [palette, text]);

  const [sent, setSent] = useState<InvitationListItem[]>([]);
  const [received, setReceived] = useState<InvitationListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!accessToken) return;
    setError(null);
    try {
      const [s, r] = await Promise.all([
        getInvitationsSent(accessToken),
        getInvitationsReceived(accessToken),
      ]);
      setSent(s);
      setReceived(r);
    } catch (e) {
      if (e instanceof UnauthorizedError) {
        await signOut();
        return;
      }
      setError(e instanceof Error ? e.message : "Error al cargar invitaciones.");
    }
  }, [accessToken, signOut]);

  useEffect(() => {
    if (!accessToken) {
      setLoading(false);
      return;
    }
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

  const run = async (fn: () => Promise<unknown>) => {
    setBusyId("x");
    setError(null);
    try {
      await fn();
      await load();
    } catch (e) {
      if (e instanceof UnauthorizedError) {
        await signOut();
        return;
      }
      setError(e instanceof Error ? e.message : "Error.");
    } finally {
      setBusyId(null);
    }
  };

  if (loading && sent.length === 0 && received.length === 0) {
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

        <Text style={styles.sectionTitle}>Enviadas</Text>
        {sent.length === 0 ? (
          <Text style={styles.empty}>No has enviado invitaciones aún.</Text>
        ) : (
          sent.map((item) => (
            <View key={item.id} style={[inset(14), styles.row]}>
              <View style={styles.rowBody}>
                <Text style={styles.rowTitle}>{item.space.name}</Text>
                {item.invitedUser ? (
                  <Text style={styles.rowMeta}>
                    Invitado: {item.invitedUser.name}{" "}
                    <Text style={styles.mono}>({item.invitedUser.publicCode})</Text>
                  </Text>
                ) : null}
                <Text style={styles.rowSmall}>
                  {invitationStatusLabel(item.status)} · Enviada {formatWhen(item.createdAt)}
                  {item.respondedAt ? ` · Respondida ${formatWhen(item.respondedAt)}` : ""}
                </Text>
              </View>
              {item.status === "pending" ? (
                <Pressable
                  disabled={busyId !== null}
                  onPress={() => accessToken && run(() => cancelInvitation(accessToken, item.id))}
                  style={({ pressed }) => [
                    raisedAccent(10),
                    styles.smallBtn,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={styles.smallBtnText}>Cancelar</Text>
                </Pressable>
              ) : null}
            </View>
          ))
        )}

        <Text style={[styles.sectionTitle, styles.sectionSp]}>Recibidas</Text>
        {received.length === 0 ? (
          <Text style={styles.empty}>No tienes invitaciones recibidas.</Text>
        ) : (
          received.map((item) => (
            <View key={item.id} style={[inset(14), styles.row]}>
              <View style={styles.rowBody}>
                <Text style={styles.rowTitle}>{item.space.name}</Text>
                {item.invitedBy ? (
                  <Text style={styles.rowMeta}>
                    De: {item.invitedBy.name}{" "}
                    <Text style={styles.mono}>({item.invitedBy.publicCode})</Text>
                  </Text>
                ) : null}
                <Text style={styles.rowSmall}>
                  {invitationStatusLabel(item.status)} · Recibida {formatWhen(item.createdAt)}
                  {item.respondedAt ? ` · Respondida ${formatWhen(item.respondedAt)}` : ""}
                </Text>
              </View>
              {item.status === "pending" ? (
                <View style={styles.actions}>
                  <Pressable
                    disabled={busyId !== null}
                    onPress={() => accessToken && run(() => acceptInvitation(accessToken, item.id))}
                    style={({ pressed }) => [
                      raisedAccent(10),
                      styles.smallBtn,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text style={styles.smallBtnText}>Aceptar</Text>
                  </Pressable>
                  <Pressable
                    disabled={busyId !== null}
                    onPress={() => accessToken && run(() => rejectInvitation(accessToken, item.id))}
                    style={({ pressed }) => [
                      raised(10),
                      styles.rejectBtn,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text style={styles.rejectText}>Rechazar</Text>
                  </Pressable>
                </View>
              ) : null}
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
