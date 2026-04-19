import { useMemo, useState } from "react";
import {
  LayoutAnimation,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  UIManager,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

import type { SpaceMemberDto } from "@/lib/api/dto";
import type { AssigneeFilterMode } from "@/lib/tasks/filter-tasks";
import type { NeuPalette } from "@/theme/neumorphism";

type NeuSurfaceFn = (radius?: number) => import("react-native").ViewStyle;

type Props = {
  palette: NeuPalette;
  raised: NeuSurfaceFn;
  inset: NeuSurfaceFn;
  members: SpaceMemberDto[];
  currentUserId: string | null;
  showCompleted: boolean;
  onShowCompletedChange: (value: boolean) => void;
  assigneeMode: AssigneeFilterMode;
  selectedUserIds: ReadonlySet<string>;
  onSetAll: () => void;
  onSetMe: () => void;
  onToggleMember: (userId: string) => void;
};

function shortName(name: string): string {
  const t = name.trim();
  if (t.length <= 14) return t;
  return `${t.slice(0, 12)}…`;
}

function countActiveFilters(
  showCompleted: boolean,
  assigneeMode: AssigneeFilterMode,
  selectedUserIds: ReadonlySet<string>,
): number {
  let n = 0;
  if (showCompleted) n += 1;
  if (assigneeMode === "me") n += 1;
  if (assigneeMode === "users" && selectedUserIds.size > 0) n += 1;
  return n;
}

function createStyles(p: NeuPalette, expanded: boolean) {
  const titleSize = expanded ? 11 : 9;
  const iconBoxSize = expanded ? 34 : 28;
  const iconGlyph = expanded ? 18 : 15;
  return StyleSheet.create({
    root: {
      width: "100%",
      marginBottom: 10,
      marginTop: 10,
    },
    card: {
      paddingHorizontal: expanded ? 12 : 8,
      paddingVertical: expanded ? 12 : 5,
      gap: expanded ? 10 : 0,
    },
    headerRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: expanded ? 10 : 6,
      minHeight: expanded ? 44 : 32,
    },
    iconBox: {
      width: iconBoxSize,
      height: iconBoxSize,
      borderRadius: 10,
      alignItems: "center",
      justifyContent: "center",
    },
    titleBlock: {
      flex: 1,
      minWidth: 0,
    },
    toolbarTitle: {
      fontSize: titleSize,
      fontWeight: "700",
      letterSpacing: expanded ? 0.55 : 0.35,
      color: p.textMuted,
      textTransform: "uppercase",
    },
    badge: {
      paddingHorizontal: expanded ? 8 : 6,
      paddingVertical: expanded ? 4 : 2,
      borderRadius: 999,
      maxWidth: "42%",
    },
    badgeTxt: {
      fontSize: expanded ? 11 : 9,
      fontWeight: "700",
    },
    chevron: { marginLeft: 2 },
    sectionLabel: {
      fontSize: 10,
      fontWeight: "600",
      color: p.textMuted,
      marginBottom: 6,
      textTransform: "uppercase",
      letterSpacing: 0.4,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 12,
    },
    rowLabel: { fontSize: 13, fontWeight: "600", color: p.text, flexShrink: 1 },
    chipsScroll: { flexGrow: 0 },
    chipsContent: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 2 },
    chip: {
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 999,
    },
    chipTxt: { fontSize: 12, fontWeight: "600" },
  });
}

export function TaskListFilters({
  palette,
  raised,
  inset,
  members,
  currentUserId,
  showCompleted,
  onShowCompletedChange,
  assigneeMode,
  selectedUserIds,
  onSetAll,
  onSetMe,
  onToggleMember,
}: Props) {
  const [expanded, setExpanded] = useState(false);
  const styles = useMemo(() => createStyles(palette, expanded), [palette, expanded]);

  const meAvailable = Boolean(currentUserId);
  const showPeople = members.length > 0;
  const activeCount = useMemo(
    () => countActiveFilters(showCompleted, assigneeMode, selectedUserIds),
    [showCompleted, assigneeMode, selectedUserIds],
  );

  const toggleExpanded = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpanded((e) => !e);
  };

  const badgeBg =
    palette.variant === "dark" ? "rgba(16,185,129,0.22)" : "rgba(16,185,129,0.18)";
  const badgeFg =
    palette.variant === "dark" ? "rgba(167,243,208,0.95)" : "rgba(6,95,70,0.95)";

  return (
    <View style={styles.root}>
      <View style={[raised(14), styles.card]}>
        <Pressable
          onPress={toggleExpanded}
          accessibilityRole="button"
          accessibilityState={{ expanded }}
          accessibilityLabel={expanded ? "Contraer filtros" : "Expandir filtros"}
          hitSlop={{ top: 6, bottom: 6, left: 2, right: 2 }}
          style={styles.headerRow}
        >
          <View style={[inset(10), styles.iconBox]}>
            <Ionicons
              name="filter"
              size={expanded ? 18 : 15}
              color={palette.textMuted}
            />
          </View>
          <View style={styles.titleBlock}>
            <Text style={styles.toolbarTitle} numberOfLines={1}>
              Filtros
            </Text>
          </View>
          {activeCount > 0 ? (
            <View style={[styles.badge, { backgroundColor: badgeBg }]}>
              <Text style={[styles.badgeTxt, { color: badgeFg }]} numberOfLines={1}>
                {activeCount} activo{activeCount === 1 ? "" : "s"}
              </Text>
            </View>
          ) : null}
          <Ionicons
            name={expanded ? "chevron-up" : "chevron-down"}
            size={expanded ? 20 : 17}
            color={palette.textMuted}
            style={styles.chevron}
          />
        </Pressable>

        {expanded ? (
          <>
            <Text style={styles.sectionLabel}>Lista</Text>
            <View style={styles.row}>
              <Text style={styles.rowLabel}>Mostrar completadas</Text>
              <Switch
                value={showCompleted}
                onValueChange={onShowCompletedChange}
                trackColor={{ false: palette.insetWell, true: palette.accentMuted }}
                thumbColor={showCompleted ? palette.textOnAccent : palette.surfaceElevated}
                ios_backgroundColor={palette.insetWell}
              />
            </View>

            {showPeople ? (
              <>
                <Text style={[styles.sectionLabel, { marginTop: 4 }]}>Asignación</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={styles.chipsScroll}
                  contentContainerStyle={styles.chipsContent}
                >
                  <Pressable
                    onPress={onSetAll}
                    style={({ pressed }) => [
                      assigneeMode === "all"
                        ? [inset(999), { backgroundColor: palette.surfaceElevated }]
                        : raised(999),
                      styles.chip,
                      pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] },
                    ]}
                  >
                    <Text style={[styles.chipTxt, { color: palette.text }]}>Todas</Text>
                  </Pressable>

                  <Pressable
                    onPress={onSetMe}
                    disabled={!meAvailable}
                    style={({ pressed }) => [
                      assigneeMode === "me"
                        ? [inset(999), { backgroundColor: palette.surfaceElevated }]
                        : raised(999),
                      styles.chip,
                      !meAvailable && { opacity: 0.45 },
                      pressed && meAvailable && { opacity: 0.9, transform: [{ scale: 0.98 }] },
                    ]}
                  >
                    <Text
                      style={[styles.chipTxt, { color: meAvailable ? palette.text : palette.textMuted }]}
                    >
                      Mías
                    </Text>
                  </Pressable>

                  {members.map((m) => {
                    const selected = assigneeMode === "users" && selectedUserIds.has(m.userId);
                    return (
                      <Pressable
                        key={m.userId}
                        onPress={() => onToggleMember(m.userId)}
                        style={({ pressed }) => [
                          selected ? [inset(999), { backgroundColor: palette.surfaceElevated }] : raised(999),
                          styles.chip,
                          pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] },
                        ]}
                      >
                        <Text style={[styles.chipTxt, { color: palette.text }]} numberOfLines={1}>
                          {shortName(m.name)}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </>
            ) : null}
          </>
        ) : null}
      </View>
    </View>
  );
}
