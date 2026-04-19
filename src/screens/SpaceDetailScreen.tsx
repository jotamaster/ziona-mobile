import { useFocusEffect } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { TaskAssigneeAvatars } from "@/components/TaskAssigneeAvatars";
import { TaskListFilters } from "@/components/TaskListFilters";
import { useAuth } from "@/context/AuthContext";
import { useNeuTheme } from "@/context/ThemeContext";
import { UnauthorizedError } from "@/lib/api/client";
import type { CreateTaskBody, SpaceMemberDto, TaskDto } from "@/lib/api/dto";
import { getSpaceMembers } from "@/lib/api/members";
import { createTask, getTasks } from "@/lib/api/tasks";
import {
  loadSpaceTaskShowCompletedPref,
  saveSpaceTaskShowCompletedPref,
} from "@/lib/cache/space-task-list-prefs";
import { loadSpaceTasksSnapshot, saveSpaceTasksSnapshot } from "@/lib/cache/space-tasks-snapshot";
import { isLikelyNetworkError } from "@/lib/net/is-likely-network-error";
import type { HomeStackParamList } from "@/navigation/types";
import { datetimeLocalToIso } from "@/lib/tasks/datetime";
import {
  computedStatusLabel,
  formatDueDateShort,
  formatWhen,
  priorityLabel,
} from "@/lib/tasks/labels";
import type { AssigneeFilterMode } from "@/lib/tasks/filter-tasks";
import { filterTasks } from "@/lib/tasks/filter-tasks";
import { priorityTagColors } from "@/lib/tasks/priority-style";
import type { NeuPalette, NeuTextStyles } from "@/theme/neumorphism";

type Props = NativeStackScreenProps<HomeStackParamList, "SpaceDetail">;

function createStyles(p: NeuPalette, t: NeuTextStyles) {
  const modalBackdrop =
    p.variant === "dark" ? "rgba(0,0,0,0.65)" : "rgba(30,41,59,0.35)";
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: p.bg },
    centered: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: p.bg },
    headerBtn: { marginRight: 8, padding: 8 },
    main: { flex: 1 },
    cacheBanner: {
      marginHorizontal: 16,
      marginBottom: 10,
      paddingVertical: 10,
      paddingHorizontal: 12,
      borderRadius: 12,
      backgroundColor: p.variant === "dark" ? "rgba(255,255,255,0.06)" : "rgba(15,23,42,0.06)",
    },
    cacheBannerText: { fontSize: 13, color: p.textMuted, lineHeight: 18 },
    error: { color: p.error, paddingHorizontal: 16, marginBottom: 8, fontSize: 13 },
    list: { flex: 1 },
    listContent: { paddingHorizontal: 16, paddingBottom: 96 },
    fab: {
      position: "absolute",
      right: 16,
      zIndex: 10,
      width: 56,
      height: 56,
      borderRadius: 28,
      alignItems: "center",
      justifyContent: "center",
    },
    taskRow: { padding: 16, marginBottom: 10 },
    taskRowInner: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 12 },
    taskMain: { flex: 1, minWidth: 0 },
    taskTitle: { fontSize: 16, fontWeight: "600", color: p.text },
    badges: { flexDirection: "row", gap: 8, marginTop: 10, flexWrap: "wrap", alignItems: "center" },
    badge: { paddingHorizontal: 8, paddingVertical: 4 },
    badgeTxt: { fontSize: 11, fontWeight: "600", color: p.accentMuted },
    prioPill: {
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 999,
    },
    prioPillTxt: { fontSize: 11, fontWeight: "600" },
    due: { fontSize: 12, color: p.textMuted, marginTop: 8 },
    empty: { textAlign: "center", color: p.textMuted, marginTop: 24, paddingHorizontal: 20 },
    taskRowCompleted: { opacity: 0.62 },
    taskTitleCompleted: {
      textDecorationLine: "line-through",
      color: p.textMuted,
    },
    pressed: { opacity: 0.92, transform: [{ scale: 0.99 }] },
    modalBackdrop: {
      flex: 1,
      backgroundColor: modalBackdrop,
      justifyContent: "center",
      padding: 16,
    },
    modalBox: { padding: 20, maxHeight: Platform.OS === "ios" ? "88%" : "92%" },
    modalTitle: { fontSize: 18, fontWeight: "700", marginBottom: 14, color: p.text },
    modalScroll: { maxHeight: 420 },
    label: { fontSize: 12, color: p.textMuted, marginBottom: 6 },
    modalInput: { padding: 14, color: p.text, marginBottom: 12 },
    modalArea: {
      padding: 14,
      color: p.text,
      marginBottom: 12,
      minHeight: 72,
      textAlignVertical: "top",
    },
    prioRow: { flexDirection: "row", gap: 8, marginBottom: 12, flexWrap: "wrap" },
    prioChipColored: {
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 10,
      borderWidth: 2,
    },
    prioTextColored: { fontSize: 13 },
    memberRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingVertical: 10,
      paddingHorizontal: 8,
      marginBottom: 6,
    },
    memberName: { fontSize: 14, color: p.text, flex: 1 },
    memberOn: { fontSize: 13, fontWeight: "600", color: p.accent },
    modalErr: { color: p.error, fontSize: 13, marginBottom: 10 },
    modalRow: { flexDirection: "row", gap: 10, marginTop: 8 },
    modalBtn: { flex: 1, paddingVertical: 14, alignItems: "center" },
    modalBtnDark: { fontWeight: "600", color: p.text },
    modalBtnLight: { fontWeight: "600", color: p.textOnAccent },
    disabled: { opacity: 0.5 },
    hint: { ...t.caption, fontSize: 11, color: p.textMuted, marginTop: -8, marginBottom: 10 },
  });
}

export function SpaceDetailScreen({ route, navigation }: Props) {
  const { spaceId, spaceName } = route.params;
  const { accessToken, signOut, user } = useAuth();
  const { palette, text, raised, inset, raisedAccent } = useNeuTheme();
  const styles = useMemo(() => createStyles(palette, text), [palette, text]);
  const insets = useSafeAreaInsets();

  const [tasks, setTasks] = useState<TaskDto[]>([]);
  const [members, setMembers] = useState<SpaceMemberDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [createModalError, setCreateModalError] = useState<string | null>(null);
  const [newTitle, setNewTitle] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newPriority, setNewPriority] = useState<"low" | "medium" | "high">("medium");
  const [newDue, setNewDue] = useState("");
  const [assigneeIds, setAssigneeIds] = useState<Set<string>>(() => new Set());
  const [creating, setCreating] = useState(false);
  const [membersLoading, setMembersLoading] = useState(false);
  const [showCompleted, setShowCompleted] = useState(false);
  const [taskListPrefsReady, setTaskListPrefsReady] = useState(false);
  const [assigneeMode, setAssigneeMode] = useState<AssigneeFilterMode>("all");
  const [selectedUserIds, setSelectedUserIds] = useState<Set<string>>(() => new Set());
  const [servingFromCache, setServingFromCache] = useState(false);
  const [cacheSavedAt, setCacheSavedAt] = useState<string | null>(null);
  /** Evita pantalla de carga completa en visitas posteriores al mismo espacio (p. ej. volver desde detalle de tarea). */
  const tasksHydratedForSpaceRef = useRef(false);

  useEffect(() => {
    tasksHydratedForSpaceRef.current = false;
    setServingFromCache(false);
    setCacheSavedAt(null);
    setTaskListPrefsReady(false);
  }, [spaceId, user?.id]);

  useEffect(() => {
    if (!user?.id) {
      setShowCompleted(false);
      setTaskListPrefsReady(true);
      return;
    }
    let cancelled = false;
    void (async () => {
      const v = await loadSpaceTaskShowCompletedPref(user.id, spaceId);
      if (cancelled) return;
      setShowCompleted(v);
      setTaskListPrefsReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [spaceId, user?.id]);

  const filteredTasks = useMemo(
    () =>
      filterTasks(tasks, {
        showCompleted,
        assigneeMode,
        selectedUserIds,
        currentUserId: user?.id ?? null,
      }),
    [tasks, showCompleted, assigneeMode, selectedUserIds, user?.id],
  );

  const listEmptyByFilters = tasks.length > 0 && filteredTasks.length === 0;

  const onAssigneeSetAll = useCallback(() => {
    setAssigneeMode("all");
    setSelectedUserIds(new Set());
  }, []);

  const onAssigneeSetMe = useCallback(() => {
    setAssigneeMode("me");
    setSelectedUserIds(new Set());
  }, []);

  const onAssigneeToggleMember = useCallback(
    (userId: string) => {
      const nextSet = new Set(assigneeMode === "me" ? [] : selectedUserIds);
      if (nextSet.has(userId)) nextSet.delete(userId);
      else nextSet.add(userId);
      if (nextSet.size === 0) {
        setAssigneeMode("all");
        setSelectedUserIds(new Set());
      } else {
        setAssigneeMode("users");
        setSelectedUserIds(nextSet);
      }
    },
    [assigneeMode, selectedUserIds],
  );

  const load = useCallback(
    async (includeCompletedOverride?: boolean) => {
      if (!accessToken) return;
      const includeCompleted = includeCompletedOverride ?? showCompleted;
      setError(null);
      try {
        const [list, mem] = await Promise.all([
          getTasks(accessToken, spaceId, { includeCompleted }),
          getSpaceMembers(accessToken, spaceId),
        ]);
        setTasks(list);
        setMembers(mem);
        setServingFromCache(false);
        setCacheSavedAt(null);
        if (user?.id) {
          await saveSpaceTasksSnapshot(user.id, spaceId, { tasks: list, members: mem });
        }
      } catch (e) {
      if (e instanceof UnauthorizedError) {
        await signOut();
        return;
      }
      if (isLikelyNetworkError(e) && user?.id) {
        const snap = await loadSpaceTasksSnapshot(user.id, spaceId);
        if (snap) {
          setTasks(snap.tasks);
          setMembers(snap.members);
          setServingFromCache(true);
          setCacheSavedAt(snap.savedAt);
          setError(null);
          return;
        }
      }
      setError(e instanceof Error ? e.message : "Error al cargar tareas.");
    }
    },
    [accessToken, spaceId, showCompleted, signOut, user?.id],
  );

  const onShowCompletedChange = useCallback(
    (value: boolean) => {
      setShowCompleted(value);
      if (user?.id) {
        void saveSpaceTaskShowCompletedPref(user.id, spaceId, value);
      }
      void load(value);
    },
    [load, spaceId, user?.id],
  );

  const taskListHeader = useMemo(
    () => (
      <TaskListFilters
        palette={palette}
        raised={raised}
        inset={inset}
        members={members}
        currentUserId={user?.id ?? null}
        showCompleted={showCompleted}
        onShowCompletedChange={onShowCompletedChange}
        assigneeMode={assigneeMode}
        selectedUserIds={selectedUserIds}
        onSetAll={onAssigneeSetAll}
        onSetMe={onAssigneeSetMe}
        onToggleMember={onAssigneeToggleMember}
      />
    ),
    [
      palette,
      raised,
      inset,
      members,
      user?.id,
      showCompleted,
      onShowCompletedChange,
      assigneeMode,
      selectedUserIds,
      onAssigneeSetAll,
      onAssigneeSetMe,
      onAssigneeToggleMember,
    ],
  );

  useFocusEffect(
    useCallback(() => {
      if (!accessToken || !taskListPrefsReady) return;
      let cancelled = false;
      const showFullScreenLoad = !tasksHydratedForSpaceRef.current;
      if (showFullScreenLoad) setLoading(true);
      void (async () => {
        await load();
        if (cancelled) return;
        tasksHydratedForSpaceRef.current = true;
        if (showFullScreenLoad) setLoading(false);
      })();
      return () => {
        cancelled = true;
      };
    }, [accessToken, load, taskListPrefsReady]),
  );

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <Pressable
          onPress={() => navigation.navigate("SpaceAdmin", { spaceId, spaceName })}
          style={styles.headerBtn}
          accessibilityRole="button"
          accessibilityLabel="Configuración del espacio"
        >
          <Ionicons name="settings-outline" size={24} color={palette.accent} />
        </Pressable>
      ),
    });
  }, [navigation, spaceId, spaceName, styles, palette.accent]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await load();
    } finally {
      setRefreshing(false);
    }
  }, [load]);

  const resetCreateForm = useCallback(() => {
    setNewTitle("");
    setNewDescription("");
    setNewPriority("medium");
    setNewDue("");
    setAssigneeIds(new Set());
    setCreateModalError(null);
  }, []);

  const openCreateModal = useCallback(async () => {
    if (servingFromCache) return;
    setCreateModalError(null);
    if (accessToken) {
      setMembersLoading(true);
      try {
        const mem = await getSpaceMembers(accessToken, spaceId);
        setMembers(mem);
      } catch (e) {
        if (e instanceof UnauthorizedError) {
          await signOut();
          return;
        }
        setCreateModalError(e instanceof Error ? e.message : "No se pudieron cargar miembros.");
      } finally {
        setMembersLoading(false);
      }
    }
    setCreateOpen(true);
  }, [accessToken, servingFromCache, spaceId, signOut]);

  const toggleAssignee = (userId: string) => {
    setAssigneeIds((prev) => {
      const next = new Set(prev);
      if (next.has(userId)) next.delete(userId);
      else next.add(userId);
      return next;
    });
  };

  const submitCreate = async () => {
    if (servingFromCache) return;
    const title = newTitle.trim();
    if (!title || !accessToken) return;
    const dueIso = datetimeLocalToIso(newDue);
    if (newDue.trim() && !dueIso) {
      setCreateModalError("La fecha límite no es válida. Usa un formato reconocible (p. ej. AAAA-MM-DDTHH:mm).");
      return;
    }
    setCreating(true);
    setCreateModalError(null);
    try {
      const body: CreateTaskBody = {
        title,
        ...(newDescription.trim() ? { description: newDescription.trim() } : {}),
        priority: newPriority,
        ...(dueIso ? { dueDate: dueIso } : {}),
        ...(assigneeIds.size > 0 ? { assigneeUserIds: [...assigneeIds] } : {}),
      };
      const t = await createTask(accessToken, spaceId, body);
      setTasks((prev) => [t, ...prev]);
      resetCreateForm();
      setCreateOpen(false);
    } catch (e) {
      if (e instanceof UnauthorizedError) {
        await signOut();
        return;
      }
      setCreateModalError(e instanceof Error ? e.message : "No se pudo crear la tarea.");
    } finally {
      setCreating(false);
    }
  };

  if (loading && tasks.length === 0) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={palette.accent} />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={["bottom"]}>
      <View style={styles.main}>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {servingFromCache && cacheSavedAt ? (
          <View style={[inset(12), styles.cacheBanner]} accessibilityRole="text">
            <Text style={styles.cacheBannerText}>
              Sin conexión. Mostrando datos guardados ({formatWhen(cacheSavedAt)}). Puede haber
              cambios en el servidor.
            </Text>
          </View>
        ) : null}

        <FlatList
          style={styles.list}
          data={filteredTasks}
          keyExtractor={(item) => item.id}
          ListHeaderComponent={taskListHeader}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={palette.accent} />
          }
          renderItem={({ item }) => {
            const due = formatDueDateShort(item.dueDate);
            const prioStyle = priorityTagColors(palette, item.priority);
            const isDone = item.status === "completed";
            return (
              <Pressable
                onPress={() =>
                  navigation.navigate("TaskDetail", {
                    spaceId,
                    taskId: item.id,
                    spaceName,
                  })
                }
                style={({ pressed }) => [
                  raised(16),
                  styles.taskRow,
                  isDone && styles.taskRowCompleted,
                  pressed && styles.pressed,
                ]}
              >
                <View style={styles.taskRowInner}>
                  <View style={styles.taskMain}>
                    <Text style={[styles.taskTitle, isDone && styles.taskTitleCompleted]}>{item.title}</Text>
                    <View style={styles.badges}>
                      <View style={[inset(6), styles.badge]}>
                        <Text style={styles.badgeTxt}>{computedStatusLabel(item.computedStatus)}</Text>
                      </View>
                      <View
                        style={[
                          styles.prioPill,
                          { backgroundColor: prioStyle.backgroundColor },
                        ]}
                      >
                        <Text style={[styles.prioPillTxt, { color: prioStyle.color }]}>
                          {priorityLabel(item.priority)}
                        </Text>
                      </View>
                    </View>
                    {due ? <Text style={styles.due}>Vence {due}</Text> : null}
                  </View>
                  <TaskAssigneeAvatars assignees={item.assignees} members={members} size={28} />
                </View>
              </Pressable>
            );
          }}
          ListEmptyComponent={
            <Text style={styles.empty}>
              {listEmptyByFilters
                ? "Ninguna tarea coincide con los filtros. Ajusta los filtros de arriba."
                : "No hay tareas en este espacio. Toca el botón + abajo a la derecha para crear una."}
            </Text>
          }
        />

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Nueva tarea"
          accessibilityState={{ disabled: servingFromCache }}
          onPress={() => void openCreateModal()}
          disabled={servingFromCache}
          style={({ pressed }) => [
            raisedAccent(28),
            styles.fab,
            { bottom: 16 + insets.bottom },
            pressed && styles.pressed,
            servingFromCache && styles.disabled,
          ]}
        >
          <Ionicons name="add" size={30} color={palette.textOnAccent} />
        </Pressable>
      </View>

      <Modal visible={createOpen} animationType="fade" transparent onRequestClose={() => setCreateOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={[raised(20), styles.modalBox]}>
            <Text style={styles.modalTitle}>Nueva tarea</Text>
            {membersLoading ? (
              <ActivityIndicator size="small" color={palette.accent} style={{ marginBottom: 12 }} />
            ) : null}
            <ScrollView
              style={styles.modalScroll}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <Text style={styles.label}>Título</Text>
              <TextInput
                style={[inset(12), styles.modalInput]}
                placeholder="Título"
                placeholderTextColor={palette.textMuted}
                value={newTitle}
                onChangeText={setNewTitle}
                editable={!creating}
                maxLength={500}
              />
              <Text style={styles.label}>Descripción</Text>
              <TextInput
                style={[inset(12), styles.modalArea]}
                placeholder="Opcional"
                placeholderTextColor={palette.textMuted}
                value={newDescription}
                onChangeText={setNewDescription}
                multiline
                editable={!creating}
                maxLength={20000}
              />
              <Text style={styles.label}>Prioridad</Text>
              <View style={styles.prioRow}>
                {(["low", "medium", "high"] as const).map((pr) => {
                  const tag = priorityTagColors(palette, pr);
                  const sel = newPriority === pr;
                  return (
                    <Pressable
                      key={pr}
                      onPress={() => setNewPriority(pr)}
                      style={[
                        styles.prioChipColored,
                        { backgroundColor: tag.backgroundColor, borderColor: sel ? palette.accent : "transparent" },
                      ]}
                    >
                      <Text style={[styles.prioTextColored, { color: tag.color, fontWeight: sel ? "700" : "600" }]}>
                        {priorityLabel(pr)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              <Text style={styles.label}>Fecha límite</Text>
              <TextInput
                style={[inset(12), styles.modalInput]}
                placeholder="AAAA-MM-DDTHH:mm (opcional)"
                placeholderTextColor={palette.textMuted}
                value={newDue}
                onChangeText={setNewDue}
                editable={!creating}
              />
              <Text style={styles.hint}>Opcional. Deja vacío para sin fecha.</Text>

              {members.length > 0 ? (
                <>
                  <Text style={styles.label}>Asignar a</Text>
                  {members.map((m) => {
                    const on = assigneeIds.has(m.userId);
                    return (
                      <Pressable
                        key={m.userId}
                        onPress={() => toggleAssignee(m.userId)}
                        style={[inset(10), styles.memberRow]}
                        disabled={creating}
                      >
                        <Text style={styles.memberName} numberOfLines={1}>
                          {m.name}
                        </Text>
                        <Text style={styles.memberOn}>{on ? "Quitar" : "Añadir"}</Text>
                      </Pressable>
                    );
                  })}
                </>
              ) : null}
            </ScrollView>

            {createModalError ? (
              <Text style={styles.modalErr} accessibilityRole="alert">
                {createModalError}
              </Text>
            ) : null}

            <View style={styles.modalRow}>
              <Pressable
                onPress={() => {
                  setCreateOpen(false);
                  resetCreateForm();
                }}
                style={[raised(12), styles.modalBtn]}
                disabled={creating}
              >
                <Text style={styles.modalBtnDark}>Cancelar</Text>
              </Pressable>
              <Pressable
                onPress={() => void submitCreate()}
                disabled={creating || !newTitle.trim()}
                style={[
                  raisedAccent(12),
                  styles.modalBtn,
                  (creating || !newTitle.trim()) && styles.disabled,
                ]}
              >
                <Text style={styles.modalBtnLight}>{creating ? "…" : "Crear tarea"}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
