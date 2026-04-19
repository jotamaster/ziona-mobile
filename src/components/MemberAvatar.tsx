import { useEffect, useMemo, useState } from "react";
import { Image, StyleSheet, Text, View } from "react-native";

import { useNeuTheme } from "@/context/ThemeContext";

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

type MemberAvatarProps = {
  name: string;
  imageUrl: string | null;
  /** Diámetro del círculo en px */
  size?: number;
};

export function MemberAvatar({ name, imageUrl, size = 32 }: MemberAvatarProps) {
  const { palette } = useNeuTheme();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [imageUrl]);

  const showPhoto = Boolean(imageUrl?.trim()) && !failed;
  const fontSize = Math.max(10, Math.round(size * 0.35));

  const ring = useMemo(
    () => ({
      borderColor: palette.variant === "dark" ? "rgba(255,255,255,0.1)" : palette.borderSoft,
      backgroundColor: palette.insetWell,
    }),
    [palette],
  );

  return (
    <View
      style={[
        styles.wrap,
        ring,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
        },
      ]}
      accessibilityLabel={name}
    >
      {showPhoto ? (
        <Image
          source={{ uri: imageUrl! }}
          style={[styles.img, { width: size, height: size, borderRadius: size / 2 }]}
          onError={() => setFailed(true)}
          accessibilityIgnoresInvertColors
        />
      ) : (
        <Text style={[styles.initials, { fontSize, color: palette.accent }]} accessibilityElementsHidden>
          {initials(name)}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: StyleSheet.hairlineWidth,
  },
  img: { resizeMode: "cover" },
  initials: { fontWeight: "700" },
});
