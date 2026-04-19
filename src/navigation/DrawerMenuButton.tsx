import { Ionicons } from "@expo/vector-icons";
import { Pressable } from "react-native";

import { useNeuTheme } from "@/context/ThemeContext";

type Props = { onPress: () => void };

export function DrawerMenuButton({ onPress }: Props) {
  const { palette } = useNeuTheme();
  return (
    <Pressable
      onPress={onPress}
      hitSlop={12}
      accessibilityRole="button"
      accessibilityLabel="Abrir menú"
      style={({ pressed }) => ({
        paddingHorizontal: 14,
        paddingVertical: 8,
        opacity: pressed ? 0.72 : 1,
      })}
    >
      <Ionicons name="menu-outline" size={26} color={palette.text} />
    </Pressable>
  );
}
