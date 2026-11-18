import React, { useEffect, useMemo, useState } from "react";
import {
  AlertButton,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { ThemeColors, useTheme } from "@/constants/theme";
import {
  installWebAlertPolyfill,
  registerWebAlertListener,
  WebAlertPayload,
} from "@/lib/webAlertPolyfill";

export function WebAlertHost() {
  const { colors, isLight } = useTheme();
  const s = useMemo(() => createStyles(colors, isLight), [colors, isLight]);
  const [queue, setQueue] = useState<WebAlertPayload[]>([]);

  useEffect(() => {
    if (Platform.OS !== "web") return;
    installWebAlertPolyfill();
    registerWebAlertListener((payload) => {
      setQueue((prev) => [...prev, payload]);
    });
    return () => {
      registerWebAlertListener(null);
    };
  }, []);

  const current = queue[0] || null;

  useEffect(() => {
    if (Platform.OS !== "web" || !current || typeof window === "undefined") {
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        const cancelBtn = current.buttons?.find((b) => b.style === "cancel");
        setQueue((prev) => prev.slice(1));
        cancelBtn?.onPress?.();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [current]);

  if (Platform.OS !== "web" || !current) return null;

  const buttons: AlertButton[] =
    current.buttons && current.buttons.length > 0
      ? current.buttons
      : [{ text: "OK" }];

  const handlePress = (btn: AlertButton) => {
    setQueue((prev) => prev.slice(1));
    btn.onPress?.();
  };

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      onRequestClose={() => {
        const cancelBtn = buttons.find((b) => b.style === "cancel");
        setQueue((prev) => prev.slice(1));
        cancelBtn?.onPress?.();
      }}
    >
      <View style={s.backdrop}>
        <View
          style={s.dialog}
          accessibilityRole="alert"
          accessibilityLabel={current.title}
        >
          <Text style={s.title}>{current.title}</Text>
          {current.message ? (
            <Text style={s.message}>{current.message}</Text>
          ) : null}

          <View style={s.actions}>
            {buttons.map((btn, index) => {
              const isDestructive = btn.style === "destructive";
              const isCancel = btn.style === "cancel";
              return (
                <Pressable
                  key={`${btn.text || "ok"}-${index}`}
                  onPress={() => handlePress(btn)}
                  accessibilityRole="button"
                  accessibilityLabel={btn.text || "OK"}
                  style={({ pressed }) => [
                    s.btn,
                    isCancel
                      ? s.btnCancel
                      : isDestructive
                      ? s.btnDestructive
                      : s.btnPrimary,
                    pressed && s.btnPressed,
                  ]}
                >
                  <Text
                    style={[
                      s.btnText,
                      isCancel
                        ? s.btnTextCancel
                        : isDestructive
                        ? s.btnTextDestructive
                        : s.btnTextPrimary,
                    ]}
                  >
                    {btn.text || "OK"}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const createStyles = (colors: ThemeColors, isLight: boolean) =>
  StyleSheet.create({
    backdrop: {
      flex: 1,
      backgroundColor: "rgba(2, 6, 23, 0.72)",
      justifyContent: "center",
      alignItems: "center",
      padding: 20,
    },
    dialog: {
      width: "100%",
      maxWidth: 420,
      backgroundColor: colors.card,
      borderRadius: 18,
      padding: 22,
      borderWidth: 1,
      borderColor: colors.border,
    },
    title: {
      fontSize: 17,
      fontWeight: "800",
      color: colors.text,
      marginBottom: 8,
    },
    message: {
      fontSize: 14,
      lineHeight: 20,
      color: colors.secondary,
      marginBottom: 18,
    },
    actions: {
      flexDirection: "row",
      justifyContent: "flex-end",
      flexWrap: "wrap",
      gap: 10,
      marginTop: 4,
    },
    btn: {
      paddingHorizontal: 16,
      paddingVertical: 10,
      borderRadius: 10,
      minWidth: 84,
      alignItems: "center",
      justifyContent: "center",
    },
    btnPrimary: {
      backgroundColor: colors.primary,
    },
    btnDestructive: {
      backgroundColor: colors.red,
    },
    btnCancel: {
      backgroundColor: isLight ? "#E2E8F0" : "#1E293B",
      borderWidth: 1,
      borderColor: colors.border,
    },
    btnPressed: {
      opacity: 0.82,
    },
    btnText: {
      fontSize: 13,
      fontWeight: "700",
    },
    btnTextPrimary: {
      color: "#FFFFFF",
    },
    btnTextDestructive: {
      color: "#FFFFFF",
    },
    btnTextCancel: {
      color: colors.text,
    },
  });

