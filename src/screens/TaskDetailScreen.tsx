import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { MemberAvatar } from "@/components/MemberAvatar";
import { useAuth } from "@/context/AuthContext";
import { useNeuTheme } from "@/context/ThemeContext";
import { UnauthorizedError } from "@/lib/api/client";
import type { PatchTaskBody, SpaceMemberDto, TaskDto, TaskEventDto } from "@/lib/api/dto";
import { getSpaceMembers } from "@/lib/api/members";
import {
  completeTask,
  deleteTask,
  deleteTaskAssignee,
  getTask,
  getTaskEvents,
  patchTask,
  postTaskAssignees,
  reopenTask,
} from "@/lib/api/tasks";
import { loadSpaceTasksSnapshot } from "@/lib/cache/space-tasks-snapshot";
import { isLikelyNetworkError } from "@/lib/net/is-likely-network-error";
import type { HomeStackParamList } from "@/navigation/types";
import { datetimeLocalToIso, isoToDatetimeLocalValue } from "@/lib/tasks/datetime";
import {
  computedStatusLabel,
  formatDueDateLong,
  formatWhen,
  priorityLabel,
  taskEventTypeLabel,
} from "@/lib/tasks/labels";
import { priorityTagColors } from "@/lib/tasks/priority-style";
import type { NeuPalette, NeuTextStyles } from "@/theme/neumorphism";

type Props = NativeStackScreenProps<HomeStackParamList, "TaskDetail">;

function assigneeDisplay(
  members: SpaceMemberDto[],
  assignee: TaskDto["assignees"][number],
): { name: string; imageUrl: string | null } {
  const m = members.find((x) => x.userId === assignee.userId);
  return {
    name: m?.name ?? assignee.user.name,
    imageUrl: m?.imageUrl ?? null,
  };
}

function createStyles(p: NeuPalette, t: NeuTextStyles) {
  const modalBackdrop =
    p.variant === "dark" ? "rgba(0,0,0,0.65)" : "rgba(30,41,59,0.35)";
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: p.bg },
    scroll: { padding: 16, paddingBottom: 40 },
    centered: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: p.bg },
    card: { padding: 18, marginBottom: 16 },
    cardTitle: { fontSize: 17, fontWeight: "700", color: p.text, marginBottom: 12 },
    assignTitle: { fontSize: 17, fontWeight: "700", color: p.text },
    title: { fontSize: 22, fontWeight: "700", color: p.text },
    desc: { marginTop: 10, fontSize: 15, color: p.textMuted, lineHeight: 22 },
    detRow: { marginBottom: 10 },
    detLabel: { fontSize: 13, color: p.textMuted, marginBottom: 2 },
    detValue: { fontSize: 14, color: p.text },
    descSection: {
      marginTop: 14,
      paddingTop: 14,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: p.borderSoft,
    },
    descHeading: { fontSize: 13, fontWeight: "600", color: p.textMuted, marginBottom: 8 },
    badges: { flexDirection: "row", gap: 8, marginTop: 14, flexWrap: "wrap", alignItems: "center" },
    badge: { paddingHorizontal: 10, paddingVertical: 6 },
    badgeText: { fontSize: 12, fontWeight: "600", color: p.accentMuted },
    prioPill: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999 },
    prioPillText: { fontSize: 12, fontWeight: "600" },
    assignHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 12,
      gap: 12,
    },
    assigneeItem: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingVertical: 10,
      paddingHorizontal: 4,
      marginBottom: 8,
      gap: 12,
    },
    assigneeLeft: { flexDirection: "row", alignItems: "center", gap: 12, flex: 1, minWidth: 0 },
    assigneeName: { fontSize: 14, color: p.text, flex: 1 },
    unassignBtn: { paddingVertical: 6, paddingHorizontal: 8 },
    unassignTxt: { fontSize: 13, fontWeight: "600", color: p.error },
    rowBtns: { flexDirection: "row", gap: 10, marginBottom: 10 },
    btn: { flex: 1, paddingVertical: 14, alignItems: "center" },
    btnLight: { color: p.textOnAccent, fontWeight: "600" },
    btnDark: { color: p.text, fontWeight: "600" },
    pressed: { opacity: 0.9, transform: [{ scale: 0.99 }] },
    deleteLink: { alignItems: "center", marginBottom: 24 },
    deleteText: { color: p.error, fontWeight: "600" },
    h2: { ...t.body, fontWeight: "700", marginBottom: 10 },
    muted: { color: p.textMuted, marginBottom: 12 },
    ev: { padding: 12, marginBottom: 8 },
    evHead: { flexDirection: "row", justifyContent: "space-between" },
    evType: { fontWeight: "600", color: p.text },
    evWhen: { fontSize: 11, color: p.textMuted },
    evActor: { marginTop: 6, fontSize: 13, color: p.textMuted },
    error: { color: p.error, padding: 16 },
    cacheBanner: {
      marginBottom: 16,
      paddingVertical: 10,
      paddingHorizontal: 12,
      borderRadius: 12,
      backgroundColor: p.variant === "dark" ? "rgba(255,255,255,0.06)" : "rgba(15,23,42,0.06)",
    },
    cacheBannerText: { fontSize: 13, color: p.textMuted, lineHeight: 18 },
    modalBackdrop: {
      flex: 1,
      backgroundColor: modalBackdrop,
      justifyContent: "center",
      padding: 20,
    },
    editModalKav: { flex: 1 },
    editModalScroll: { flex: 1 },
    editModalScrollContent: {
      flexGrow: 1,
      justifyContent: "center",
      paddingVertical: 8,
    },
    modalBox: { padding: 20, maxHeight: "90%" },
    modalTitle: { fontSize: 18, fontWeight: "700", marginBottom: 14, color: p.text },
    modalInput: { padding: 12, color: p.text, marginBottom: 10 },
    modalArea: { padding: 12, color: p.text, marginBottom: 10, minHeight: 80, textAlignVertical: "top" },
    label: { fontSize: 12, color: p.textMuted, marginBottom: 6 },
    prioRow: { flexDirection: "row", gap: 8, marginBottom: 12, flexWrap: "wrap" },
    prioChipColored: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 2 },
    prioTextColored: { fontSize: 13 },
    modalActions: { flexDirection: "row", gap: 10, marginTop: 8 },
    modalBtn: { flex: 1, paddingVertical: 12, alignItems: "center" },
    disabled: { opacity: 0.5 },
    assignScroll: { maxHeight: 280, marginBottom: 12 },
    assignRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      padding: 12,
      marginBottom: 8,
    },
    assignName: { fontWeight: "600", color: p.text },
    assignOn: { color: p.error, fontWeight: "600" },
    assignOff: { color: p.accent, fontWeight: "600" },
    closeAssign: { paddingVertical: 14, alignItems: "center" },
  });
}

export function TaskDetailScreen({ route, navigation }: Props) {
  const { spaceId, taskId } = route.params;
  const { accessToken, signOut, user } = useAuth();
  const { palette, text, raised, inset, raisedAccent } = useNeuTheme();
  const styles = useMemo(() => createStyles(palette, text), [palette, text]);

  const [task, setTask] = useState<TaskDto | null>(null);
  const [events, setEvents] = useState<TaskEventDto[]>([]);
  const [members, setMembers] = useState<SpaceMemberDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editPriority, setEditPriority] = useState<TaskDto["priority"]>("medium");
  const [editDue, setEditDue] = useState("");
  const [offlineReadOnly, setOfflineReadOnly] = useState(false);
  const [offlineSavedAt, setOfflineSavedAt] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!accessToken) return;
    setError(null);
    setOfflineReadOnly(false);
    setOfflineSavedAt(null);
    try {
      const [t, ev, mem] = await Promise.all([
        getTask(accessToken, spaceId, taskId),
        getTaskEvents(accessToken, spaceId, taskId),
        getSpaceMembers(accessToken, spaceId),
      ]);
      setTask(t);
      setEvents(ev);
      setMembers(mem);
    } catch (e) {
      if (e instanceof UnauthorizedError) {
        await signOut();
        return;
      }
      if (isLikelyNetworkError(e) && user?.id) {
        const snap = await loadSpaceTasksSnapshot(user.id, spaceId);
        const t = snap?.tasks.find((x) => x.id === taskId);
        if (t && snap) {
          setTask(t);
          setEvents([]);
          setMembers(snap.members);
          setOfflineReadOnly(true);
          setOfflineSavedAt(snap.savedAt);
          setError(null);
          return;
        }
      }
      setError(e instanceof Error ? e.message : "Error al cargar.");
    }
  }, [accessToken, spaceId, taskId, signOut, user?.id]);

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

  const openEdit = () => {
    if (!task) return;
    setEditTitle(task.title);
    setEditDescription(task.description ?? "");
    setEditPriority(task.priority);
    setEditDue(isoToDatetimeLocalValue(task.dueDate));
    setEditOpen(true);
  };

  const saveEdit = async () => {
    if (!accessToken || !task) return;
    const title = editTitle.trim();
    if (!title) return;
    let duePatch: string | null = null;
    if (editDue.trim()) {
      const iso = datetimeLocalToIso(editDue);
      if (!iso) {
        Alert.alert("Fecha no válida", "Revisa el vencimiento (formato local, p. ej. AAAA-MM-DDTHH:mm).");
        return;
      }
      duePatch = iso;
    } else {
      duePatch = null;
    }
    setSaving(true);
    try {
      const body: PatchTaskBody = {
        title,
        description: editDescription.trim() || null,
        priority: editPriority,
        dueDate: duePatch,
      };
      const updated = await patchTask(accessToken, spaceId, taskId, body);
      setTask(updated);
      setEditOpen(false);
      const ev = await getTaskEvents(accessToken, spaceId, taskId);
      setEvents(ev);
    } catch (e) {
      if (e instanceof UnauthorizedError) {
        await signOut();
        return;
      }
      Alert.alert("Error", e instanceof Error ? e.message : "No se pudo guardar.");
    } finally {
      setSaving(false);
    }
  };

  const onDelete = () => {
    if (!accessToken) return;
    Alert.alert("Eliminar tarea", "¿Seguro? Esta acción no se puede deshacer.", [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Eliminar",
        style: "destructive",
        onPress: async () => {
          try {
            await deleteTask(accessToken, spaceId, taskId);
            navigation.goBack();
          } catch (e) {
            Alert.alert("Error", e instanceof Error ? e.message : "");
          }
        },
      },
    ]);
  };

  const toggleAssign = async (userId: string, isAssigned: boolean) => {
    if (!accessToken || !task) return;
    try {
      const updated = isAssigned
        ? await deleteTaskAssignee(accessToken, spaceId, taskId, userId)
        : await postTaskAssignees(accessToken, spaceId, taskId, [userId]);
      setTask(updated);
      const ev = await getTaskEvents(accessToken, spaceId, taskId);
      setEvents(ev);
    } catch (e) {
      if (e instanceof UnauthorizedError) {
        await signOut();
        return;
      }
      Alert.alert("Error", e instanceof Error ? e.message : "");
    }
  };

  const onUnassignFromList = async (userId: string) => {
    if (!accessToken || !task) return;
    try {
      const updated = await deleteTaskAssignee(accessToken, spaceId, taskId, userId);
      setTask(updated);
      const ev = await getTaskEvents(accessToken, spaceId, taskId);
      setEvents(ev);
    } catch (e) {
      if (e instanceof UnauthorizedError) {
        await signOut();
        return;
      }
      Alert.alert("Error", e instanceof Error ? e.message : "");
    }
  };

  const onCompleteToggle = async () => {
    if (!accessToken || !task) return;
    try {
      const updated =
        task.status === "completed"
          ? await reopenTask(accessToken, spaceId, taskId)
          : await completeTask(accessToken, spaceId, taskId);
      setTask(updated);
      const ev = await getTaskEvents(accessToken, spaceId, taskId);
      setEvents(ev);
    } catch (e) {
      if (e instanceof UnauthorizedError) {
        await signOut();
        return;
      }
      Alert.alert("Error", e instanceof Error ? e.message : "");
    }
  };

  if (loading && !task) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={palette.accent} />
      </View>
    );
  }

  if (error && !task) {
    return (
      <SafeAreaView style={styles.safe}>
        <Text style={styles.error}>{error}</Text>
      </SafeAreaView>
    );
  }

  if (!task) return null;

  const assignedIds = new Set(task.assignees.map((a) => a.userId));
  const prioColors = priorityTagColors(palette, task.priority);

  return (
    <SafeAreaView style={styles.safe} edges={["bottom"]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        {offlineReadOnly && offlineSavedAt ? (
          <View style={[inset(12), styles.cacheBanner]} accessibilityRole="text">
            <Text style={styles.cacheBannerText}>
              Sin conexión. Datos guardados ({formatWhen(offlineSavedAt)}). Solo lectura.
            </Text>
          </View>
        ) : null}
        <View style={[raised(18), styles.card]}>
          <Text style={styles.title}>{task.title}</Text>
          <View style={styles.badges}>
            <View style={[inset(8), styles.badge]}>
              <Text style={styles.badgeText}>{computedStatusLabel(task.computedStatus)}</Text>
            </View>
            <View style={[styles.prioPill, { backgroundColor: prioColors.backgroundColor }]}>
              <Text style={[styles.prioPillText, { color: prioColors.color }]}>
                {priorityLabel(task.priority)}
              </Text>
            </View>
          </View>
        </View>

        {!offlineReadOnly ? (
          <View style={styles.rowBtns}>
            <Pressable
              onPress={onCompleteToggle}
              style={({ pressed }) => [raisedAccent(12), styles.btn, pressed && styles.pressed]}
            >
              <Text style={styles.btnLight}>
                {task.status === "completed" ? "Reabrir" : "Completar"}
              </Text>
            </Pressable>
            <Pressable
              onPress={openEdit}
              style={({ pressed }) => [raised(12), styles.btn, pressed && styles.pressed]}
            >
              <Text style={styles.btnDark}>Editar</Text>
            </Pressable>
          </View>
        ) : null}

        <View style={[raised(18), styles.card]}>
          <Text style={styles.cardTitle}>Detalles</Text>
          <View style={styles.detRow}>
            <Text style={styles.detLabel}>Creada</Text>
            <Text style={styles.detValue}>{formatDueDateLong(task.createdAt) ?? "—"}</Text>
          </View>
          <View style={styles.detRow}>
            <Text style={styles.detLabel}>Fecha límite</Text>
            <Text style={styles.detValue}>
              {task.dueDate ? formatDueDateLong(task.dueDate) : "—"}
            </Text>
          </View>
          {task.completedAt ? (
            <View style={styles.detRow}>
              <Text style={styles.detLabel}>Completada</Text>
              <Text style={styles.detValue}>{formatDueDateLong(task.completedAt)}</Text>
            </View>
          ) : null}
          {task.description ? (
            <View style={styles.descSection}>
              <Text style={styles.descHeading}>Descripción</Text>
              <Text style={styles.desc}>{task.description}</Text>
            </View>
          ) : null}
        </View>

        <View style={[raised(18), styles.card]}>
          <View style={styles.assignHeader}>
            <Text style={styles.assignTitle}>Asignados</Text>
            {!offlineReadOnly ? (
              <Pressable
                onPress={() => setAssignOpen(true)}
                style={({ pressed }) => [
                  raisedAccent(10),
                  { paddingVertical: 8, paddingHorizontal: 12 },
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.btnLight}>Asignar</Text>
              </Pressable>
            ) : null}
          </View>
          {task.assignees.length === 0 ? (
            <Text style={styles.muted}>Nadie asignado aún.</Text>
          ) : (
            task.assignees.map((a) => {
              const { name, imageUrl } = assigneeDisplay(members, a);
              return (
                <View key={a.id} style={[inset(10), styles.assigneeItem]}>
                  <View style={styles.assigneeLeft}>
                    <MemberAvatar name={name} imageUrl={imageUrl} size={40} />
                    <Text style={styles.assigneeName} numberOfLines={1}>
                      {name}
                    </Text>
                  </View>
                  {!offlineReadOnly ? (
                    <Pressable
                      onPress={() => void onUnassignFromList(a.userId)}
                      style={({ pressed }) => [styles.unassignBtn, pressed && styles.pressed]}
                    >
                      <Text style={styles.unassignTxt}>Quitar</Text>
                    </Pressable>
                  ) : null}
                </View>
              );
            })
          )}
        </View>

        {!offlineReadOnly ? (
          <Pressable onPress={onDelete} style={styles.deleteLink}>
            <Text style={styles.deleteText}>Eliminar tarea</Text>
          </Pressable>
        ) : null}

        <Text style={styles.h2}>Actividad</Text>
        {offlineReadOnly ? (
          <Text style={styles.muted}>Historial no disponible sin conexión.</Text>
        ) : events.length === 0 ? (
          <Text style={styles.muted}>Sin actividad registrada.</Text>
        ) : (
          events.map((ev) => (
            <View key={ev.id} style={[inset(12), styles.ev]}>
              <View style={styles.evHead}>
                <Text style={styles.evType}>{taskEventTypeLabel(ev.type)}</Text>
                <Text style={styles.evWhen}>{formatWhen(ev.createdAt)}</Text>
              </View>
              <Text style={styles.evActor}>{ev.actor.name}</Text>
            </View>
          ))
        )}
      </ScrollView>

      <Modal visible={editOpen} animationType="slide" transparent>
        <KeyboardAvoidingView
          style={styles.editModalKav}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <View style={styles.modalBackdrop}>
            <ScrollView
              style={styles.editModalScroll}
              contentContainerStyle={styles.editModalScrollContent}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
              showsVerticalScrollIndicator={false}
            >
              <View style={[raised(20), styles.modalBox]}>
                <Text style={styles.modalTitle}>Editar tarea</Text>
                <TextInput
                  style={[inset(10), styles.modalInput]}
                  value={editTitle}
                  onChangeText={setEditTitle}
                  placeholder="Título"
                  placeholderTextColor={palette.textMuted}
                />
                <TextInput
                  style={[inset(10), styles.modalArea]}
                  value={editDescription}
                  onChangeText={setEditDescription}
                  placeholder="Descripción"
                  placeholderTextColor={palette.textMuted}
                  multiline
                />
                <Text style={styles.label}>Prioridad</Text>
                <View style={styles.prioRow}>
                  {(["low", "medium", "high"] as const).map((pr) => {
                    const tag = priorityTagColors(palette, pr);
                    const sel = editPriority === pr;
                    return (
                      <Pressable
                        key={pr}
                        onPress={() => setEditPriority(pr)}
                        style={[
                          styles.prioChipColored,
                          {
                            backgroundColor: tag.backgroundColor,
                            borderColor: sel ? palette.accent : "transparent",
                          },
                        ]}
                      >
                        <Text style={[styles.prioTextColored, { color: tag.color, fontWeight: sel ? "700" : "600" }]}>
                          {priorityLabel(pr)}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
                <Text style={styles.label}>Vencimiento (opcional, formato local)</Text>
                <TextInput
                  style={[inset(10), styles.modalInput]}
                  value={editDue}
                  onChangeText={setEditDue}
                  placeholder="AAAA-MM-DDTHH:mm"
                  placeholderTextColor={palette.textMuted}
                />
                <View style={styles.modalActions}>
                  <Pressable
                    onPress={() => {
                      Keyboard.dismiss();
                      setEditOpen(false);
                    }}
                    style={[raised(12), styles.modalBtn]}
                  >
                    <Text style={styles.btnDark}>Cancelar</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      Keyboard.dismiss();
                      void saveEdit();
                    }}
                    disabled={saving}
                    style={[raisedAccent(12), styles.modalBtn, saving && styles.disabled]}
                  >
                    <Text style={styles.btnLight}>{saving ? "…" : "Guardar"}</Text>
                  </Pressable>
                </View>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal visible={assignOpen} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={[raised(20), styles.modalBox]}>
            <Text style={styles.modalTitle}>Asignaciones</Text>
            <ScrollView style={styles.assignScroll}>
              {members.map((m) => {
                const on = assignedIds.has(m.userId);
                return (
                  <Pressable
                    key={m.userId}
                    onPress={() => void toggleAssign(m.userId, on)}
                    style={[inset(10), styles.assignRow]}
                  >
                    <Text style={styles.assignName}>{m.name}</Text>
                    <Text style={on ? styles.assignOn : styles.assignOff}>{on ? "Quitar" : "Asignar"}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>
            <Pressable
              onPress={() => setAssignOpen(false)}
              style={[raisedAccent(12), styles.closeAssign]}
            >
              <Text style={styles.btnLight}>Listo</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
