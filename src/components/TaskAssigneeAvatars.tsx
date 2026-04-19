import { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";

import { MemberAvatar } from "@/components/MemberAvatar";
import { useNeuTheme } from "@/context/ThemeContext";
import type { SpaceMemberDto, TaskDto } from "@/lib/api/dto";

type Props = {
  assignees: TaskDto["assignees"];
  members: SpaceMemberDto[];
  size?: number;
};

function displayForAssignee(
  members: SpaceMemberDto[],
  assignee: TaskDto["assignees"][number],
): { name: string; imageUrl: string | null } {
  const m = members.find((x) => x.userId === assignee.userId);
  return {
    name: m?.name ?? assignee.user.name,
    imageUrl: m?.imageUrl ?? null,
  };
}

/** Hasta 4 avatares en solapamiento; +N si hay más (paridad con zionaweb SpaceTasksSection). */
export function TaskAssigneeAvatars({ assignees, members, size = 28 }: Props) {
  const { palette } = useNeuTheme();
  const shown = useMemo(() => assignees.slice(0, 4), [assignees]);
  const rest = assignees.length - shown.length;

  if (assignees.length === 0) {
    return (
      <Text style={[styles.unassigned, { color: palette.textMuted }]} numberOfLines={1}>
        Sin asignar
      </Text>
    );
  }

  return (
    <View style={styles.row} accessibilityLabel="Personas asignadas">
      <View style={styles.stack}>
        {shown.map((a, i) => {
          const { name, imageUrl } = displayForAssignee(members, a);
          return (
            <View key={a.id} style={[styles.avatarWrap, i > 0 && { marginLeft: -8 }]}>
              <MemberAvatar name={name} imageUrl={imageUrl} size={size} />
            </View>
          );
        })}
      </View>
      {rest > 0 ? (
        <Text style={[styles.rest, { color: palette.textMuted }]} accessibilityLabel={`${rest} más`}>
          +{rest}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", justifyContent: "flex-end", maxWidth: "42%" },
  stack: { flexDirection: "row", alignItems: "center" },
  avatarWrap: {},
  rest: { marginLeft: 6, fontSize: 11, fontWeight: "600", fontVariant: ["tabular-nums"] },
  unassigned: { fontSize: 11, textAlign: "right" },
});
